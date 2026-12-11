<?php
declare(strict_types=1);

require_once __DIR__ . '/guard.php';
require_admin_role('admin');

$notice = '';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    csrf_verify();
    $act = (string) ($_POST['act'] ?? '');
    $id = (int) ($_POST['id'] ?? 0);
    if ($act === 'save' && $id > 0) {
        $stmt = db()->prepare('SELECT * FROM users WHERE id = ?');
        $stmt->execute([$id]);
        $user = $stmt->fetch();
        if ($user) {
            $nickname = trim((string) ($_POST['nickname'] ?? $user['nickname']));
            $role = in_array($_POST['role'] ?? '', ['user', 'vip', 'reviewer', 'admin'], true) ? (string) $_POST['role'] : 'user';
            $level = max(1, min(99, (int) ($_POST['level'] ?? $user['level'])));
            $title = mb_substr(trim((string) ($_POST['title'] ?? '')), 0, 20);
            $coins = max(0, (int) ($_POST['coins'] ?? $user['coins']));
            $bio = mb_substr(trim((string) ($_POST['bio'] ?? '')), 0, 200);
            $phone = trim((string) ($_POST['phone'] ?? ''));
            $status = isset($_POST['status']) ? 1 : 0;
            $vipUntil = trim((string) ($_POST['vip_until'] ?? ''));
            $vipSql = $vipUntil !== '' ? $vipUntil . ' 23:59:59' : null;
            $password = (string) ($_POST['password'] ?? '');
            if (mb_strlen($nickname) < 2) {
                $notice = '昵称至少 2 个字符';
            } else {
                db()->prepare('UPDATE users SET nickname = ?, role = ?, level = ?, title = ?, coins = ?, bio = ?, phone = ?, status = ?, vip_until = ? WHERE id = ?')
                    ->execute([$nickname, $role, $level, $title, $coins, $bio, $phone, $status, $vipSql, $id]);
                if ($password !== '') {
                    db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($password, PASSWORD_DEFAULT), $id]);
                }
                audit_log('update_user', '编辑用户 #' . $id . ' ' . $nickname . ' → ' . $role);
                flash('用户资料已更新', 'ok');
                header('Location: users.php' . qs());
                exit;
            }
        }
    }
    if ($act === 'toggle' && $id > 0) {
        db()->prepare('UPDATE users SET status = IF(status = 1, 0, 1) WHERE id = ?')->execute([$id]);
        audit_log('toggle_user', '切换用户 #' . $id . ' 状态');
        flash('账号状态已切换', 'ok');
        header('Location: users.php' . qs());
        exit;
    }
}

$q = trim((string) ($_GET['q'] ?? ''));
$role = (string) ($_GET['role'] ?? '');
$page = max(1, (int) ($_GET['page'] ?? 1));
$per = 18;
$where = ['1 = 1'];
$params = [];
if ($q !== '') {
    $where[] = '(nickname LIKE ? OR email LIKE ? OR uid LIKE ?)';
    $params[] = '%' . $q . '%';
    $params[] = '%' . $q . '%';
    $params[] = '%' . $q . '%';
}
if (in_array($role, ['user', 'vip', 'reviewer', 'admin'], true)) {
    $where[] = 'role = ?';
    $params[] = $role;
}
$whereSql = implode(' AND ', $where);
$stmt = db()->prepare('SELECT COUNT(*) FROM users WHERE ' . $whereSql);
$stmt->execute($params);
$total = (int) $stmt->fetchColumn();
$pages = max(1, (int) ceil($total / $per));
$stmt = db()->prepare('SELECT * FROM users WHERE ' . $whereSql . ' ORDER BY id DESC LIMIT ' . $per . ' OFFSET ' . (($page - 1) * $per));
$stmt->execute($params);
$rows = $stmt->fetchAll();
$editId = (int) ($_GET['edit'] ?? 0);
$edit = null;
if ($editId > 0) {
    $stmt = db()->prepare('SELECT * FROM users WHERE id = ?');
    $stmt->execute([$editId]);
    $edit = $stmt->fetch() ?: null;
}
$counts = [
    'all' => (int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn(),
    'vip' => (int) db()->query('SELECT COUNT(*) FROM users WHERE role = "vip" OR vip_until > NOW()')->fetchColumn(),
    'staff' => (int) db()->query('SELECT COUNT(*) FROM users WHERE role IN ("admin", "reviewer")')->fetchColumn(),
    'coins' => (int) db()->query('SELECT COALESCE(SUM(coins), 0) FROM users')->fetchColumn(),
];

require_once __DIR__ . '/layout.php';
render_header('用户管理', '身份、等级、会员与回声币都在这里设置');
?>
<div class="stats" style="margin-bottom:16px">
  <div class="stat"><div class="stat-value"><?= number_format($counts['all']) ?></div><div class="stat-label">全部用户</div></div>
  <div class="stat"><div class="stat-value"><?= number_format($counts['vip']) ?></div><div class="stat-label">权益用户</div></div>
  <div class="stat"><div class="stat-value"><?= number_format($counts['staff']) ?></div><div class="stat-label">管理员 / 审核员</div></div>
  <div class="stat"><div class="stat-value"><?= number_format($counts['coins']) ?></div><div class="stat-label">流通回声币</div></div>
</div>

<div class="split" style="grid-template-columns:minmax(0,1fr) 390px;align-items:start">
  <div class="card">
    <div class="card-head"><div><h3>用户列表</h3><p>共 <?= number_format($total) ?> 位回响者</p></div></div>
    <div class="filters">
      <form method="get">
        <input type="text" name="q" value="<?= e($q) ?>" placeholder="昵称 / 邮箱 / UID">
        <select name="role">
          <option value="">全部身份</option>
          <?php foreach (['user' => '普通用户', 'vip' => '权益用户', 'reviewer' => '审核员', 'admin' => '管理员'] as $key => $label): ?>
            <option value="<?= e($key) ?>" <?= $role === $key ? 'selected' : '' ?>><?= e($label) ?></option>
          <?php endforeach; ?>
        </select>
        <button class="btn btn-primary btn-sm" type="submit">筛选</button>
      </form>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>用户</th><th>身份</th><th>等级</th><th>回声币</th><th>加入时间</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
        <?php if (!$rows): ?><tr><td colspan="7"><div class="empty"><strong>没有找到用户</strong><p>试试其他关键词。</p></div></td></tr><?php endif; ?>
        <?php foreach ($rows as $row): ?>
          <tr>
            <td>
              <div class="cell-user">
                <span class="avatar-sm" style="width:34px;height:34px"><?= e(mb_substr((string) $row['nickname'], 0, 1)) ?></span>
                <div><div class="cell-title" style="font-size:11.5px"><?= e($row['nickname']) ?></div><div class="cell-sub">UID <?= e($row['uid']) ?> · <?= e($row['email']) ?><?= $row['phone'] ? ' · ' . e($row['phone']) : '' ?></div></div>
              </div>
            </td>
            <td><span class="badge badge-<?= $row['role'] === 'admin' ? 'admin' : ($row['role'] === 'reviewer' ? 'brand' : ($row['role'] === 'vip' ? 'gold' : 'muted')) ?>"><?= e(role_title((string) $row['role'])) ?></span></td>
            <td><span class="small">Lv.<?= (int) $row['level'] ?></span></td>
            <td><span class="small"><?= number_format((int) $row['coins']) ?></span></td>
            <td><span class="small muted"><?= e(date('Y-m-d', strtotime((string) $row['created_at']))) ?></span></td>
            <td><span class="badge badge-<?= $row['status'] ? 'ok' : 'bad' ?>"><?= $row['status'] ? '正常' : '停用' ?></span></td>
            <td>
              <div class="row-actions">
                <a class="btn btn-ghost btn-xs" href="users.php?edit=<?= (int) $row['id'] ?>">编辑</a>
                <form method="post"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="toggle"><button class="btn btn-soft btn-xs"><?= $row['status'] ? '停用' : '启用' ?></button></form>
              </div>
            </td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    </div>
    <?php render_pager($page, $pages); ?>
  </div>

  <div class="card" id="editor">
    <div class="card-head">
      <div><h3><?= $edit ? '编辑用户' : '选择一位用户' ?></h3><p><?= $edit ? 'UID ' . e($edit['uid']) . ' · ' . e($edit['email']) : '在左侧点击「编辑」' ?></p></div>
      <?php if ($edit): ?><a class="btn btn-ghost btn-xs" href="users.php">取消</a><?php endif; ?>
    </div>
    <?php if ($notice !== ''): ?><div class="flash flash-error" style="margin-bottom:12px"><?= e($notice) ?></div><?php endif; ?>
    <?php if ($edit): ?>
      <form method="post">
        <?= csrf_field() ?>
        <input type="hidden" name="act" value="save">
        <input type="hidden" name="id" value="<?= (int) $edit['id'] ?>">
        <div class="field" style="margin-bottom:12px"><label>昵称</label><input type="text" name="nickname" value="<?= e($edit['nickname']) ?>" required></div>
        <div class="form-grid">
          <div class="field"><label>身份</label>
            <select name="role">
              <?php foreach (['user' => '普通用户', 'vip' => '权益用户', 'reviewer' => '审核员', 'admin' => '管理员'] as $key => $label): ?>
                <option value="<?= e($key) ?>" <?= $edit['role'] === $key ? 'selected' : '' ?>><?= e($label) ?></option>
              <?php endforeach; ?>
            </select>
          </div>
          <div class="field"><label>等级</label><input type="number" name="level" min="1" max="99" value="<?= (int) $edit['level'] ?>"></div>
          <div class="field"><label>专属头衔</label><input type="text" name="title" value="<?= e($edit['title']) ?>" placeholder="留空显示身份名称"></div>
          <div class="field"><label>回声币</label><input type="number" name="coins" min="0" value="<?= (int) $edit['coins'] ?>"></div>
          <div class="field"><label>手机号</label><input type="text" name="phone" value="<?= e($edit['phone'] ?? '') ?>"></div>
          <div class="field"><label>会员到期</label><input type="date" name="vip_until" value="<?= $edit['vip_until'] ? date('Y-m-d', strtotime((string) $edit['vip_until'])) : '' ?>"></div>
          <div class="field"><label>重置密码</label><input type="text" name="password" placeholder="留空不修改"></div>
        </div>
        <div class="field" style="margin-top:12px"><label>个人简介</label><textarea name="bio" style="min-height:64px"><?= e($edit['bio']) ?></textarea></div>
        <label class="check" style="margin-top:12px"><input type="checkbox" name="status" <?= $edit['status'] ? 'checked' : '' ?>> 账号正常可用</label>
        <div class="form-actions"><button class="btn btn-primary" type="submit">保存用户</button></div>
      </form>
    <?php else: ?>
      <div class="empty"><?= admin_icon('users', 24) ?><strong>还没有选择用户</strong><p>点击左侧列表中的「编辑」。</p></div>
    <?php endif; ?>
  </div>
</div>
<?php render_footer(); ?>
