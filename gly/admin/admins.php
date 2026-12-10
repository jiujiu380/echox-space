<?php
declare(strict_types=1);

require_once __DIR__ . '/guard.php';
require_admin_role('admin');

$notice = '';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    csrf_verify();
    $act = (string) ($_POST['act'] ?? '');
    $id = (int) ($_POST['id'] ?? 0);
    if ($act === 'create') {
        $username = trim((string) ($_POST['username'] ?? ''));
        $email = trim((string) ($_POST['email'] ?? ''));
        $password = (string) ($_POST['password'] ?? '');
        $role = in_array($_POST['role'] ?? '', ['admin', 'reviewer'], true) ? (string) $_POST['role'] : 'reviewer';
        if ($username === '' || strlen($password) < 8) {
            $notice = '请填写用户名，密码至少 8 位';
        } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $notice = '邮箱格式不正确';
        } else {
            $stmt = db()->prepare('SELECT 1 FROM admin_users WHERE username = ? LIMIT 1');
            $stmt->execute([$username]);
            if ($stmt->fetchColumn()) {
                $notice = '用户名已存在';
            } else {
                db()->prepare('INSERT INTO admin_users (username, password_hash, email, role) VALUES (?, ?, ?, ?)')->execute([$username, password_hash($password, PASSWORD_DEFAULT), $email, $role]);
                audit_log('create_admin', '新增管理员 ' . $username . ' (' . $role . ')');
                flash('管理员已创建', 'ok');
                header('Location: admins.php');
                exit;
            }
        }
    } elseif ($act === 'password') {
        $password = (string) ($_POST['password'] ?? '');
        if ($id > 0 && strlen($password) >= 8) {
            db()->prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?')->execute([password_hash($password, PASSWORD_DEFAULT), $id]);
            audit_log('reset_admin_password', '重置管理员 #' . $id . ' 密码');
            flash('密码已重置', 'ok');
            header('Location: admins.php');
            exit;
        }
        $notice = '密码至少 8 位';
    } elseif ($act === 'toggle') {
        if ($id > 0 && $id !== (int) $ADMIN['id']) {
            db()->prepare('UPDATE admin_users SET status = IF(status = 1, 0, 1) WHERE id = ?')->execute([$id]);
            flash('账号状态已切换', 'ok');
            header('Location: admins.php');
            exit;
        }
    } elseif ($act === 'delete') {
        if ($id > 0 && $id !== (int) $ADMIN['id']) {
            $count = (int) db()->query('SELECT COUNT(*) FROM admin_users WHERE role = "admin" AND status = 1')->fetchColumn();
            $stmt = db()->prepare('SELECT role FROM admin_users WHERE id = ?');
            $stmt->execute([$id]);
            $targetRole = (string) $stmt->fetchColumn();
            if ($count <= 1 && $targetRole === 'admin') {
                flash('至少要保留一个可用管理员', 'error');
            } else {
                db()->prepare('DELETE FROM admin_users WHERE id = ?')->execute([$id]);
                audit_log('delete_admin', '删除管理员 #' . $id);
                flash('管理员已删除', 'warn');
            }
            header('Location: admins.php');
            exit;
        }
    }
}

$rows = db()->query('SELECT * FROM admin_users ORDER BY id ASC')->fetchAll();
require_once __DIR__ . '/layout.php';
render_header('管理员', '网页后台账号与审核权限');
?>
<div class="split" style="grid-template-columns:minmax(0,1fr) 380px;align-items:start">
  <div class="card">
    <div class="card-head"><div><h3>后台账号</h3><p>共 <?= count($rows) ?> 个</p></div></div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>账号</th><th>身份</th><th>最近登录</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
        <?php foreach ($rows as $row): ?>
          <tr>
            <td><div class="cell-title"><?= e($row['username']) ?></div><div class="cell-sub"><?= e($row['email']) ?></div></td>
            <td><span class="badge badge-<?= $row['role'] === 'admin' ? 'admin' : 'reviewer' ?>"><?= $row['role'] === 'admin' ? '管理员' : '审核员' ?></span></td>
            <td><span class="small muted"><?= $row['last_login'] ? e(date('Y-m-d H:i', strtotime((string) $row['last_login']))) : '从未登录' ?></span></td>
            <td><span class="badge badge-<?= $row['status'] ? 'ok' : 'muted' ?>"><?= $row['status'] ? '正常' : '停用' ?></span></td>
            <td>
              <div class="row-actions">
                <form method="post" class="inline-form" onsubmit="return confirm('重置该账号密码？')">
                  <?= csrf_field() ?><input type="hidden" name="act" value="password"><input type="hidden" name="id" value="<?= (int) $row['id'] ?>">
                  <input type="password" name="password" placeholder="新密码" style="width:96px;min-height:28px;height:28px;font-size:10px">
                  <button class="btn btn-ghost btn-xs">重置</button>
                </form>
                <?php if ((int) $row['id'] !== (int) $ADMIN['id']): ?>
                  <form method="post"><?= csrf_field() ?><input type="hidden" name="act" value="toggle"><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><button class="btn btn-soft btn-xs"><?= $row['status'] ? '停用' : '启用' ?></button></form>
                  <form method="post" onsubmit="return confirm('确定删除该管理员？')"><?= csrf_field() ?><input type="hidden" name="act" value="delete"><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><button class="btn btn-danger btn-xs">删除</button></form>
                <?php else: ?><span class="badge badge-gold">当前账号</span><?php endif; ?>
              </div>
            </td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    </div>
    <div class="note" style="margin-top:14px">这里只管理网页后台账号。App 内的管理员/审核员身份，请在「用户管理」中设置用户的 role。</div>
  </div>

  <div class="card">
    <div class="card-head"><div><h3>新增管理员</h3><p>审核员只能访问审核队列</p></div></div>
    <?php if ($notice !== ''): ?><div class="flash flash-error" style="margin-bottom:12px"><?= e($notice) ?></div><?php endif; ?>
    <form method="post">
      <?= csrf_field() ?>
      <input type="hidden" name="act" value="create">
      <div class="field" style="margin-bottom:12px"><label>用户名</label><input type="text" name="username" required></div>
      <div class="field" style="margin-bottom:12px"><label>邮箱</label><input type="email" name="email" required></div>
      <div class="field" style="margin-bottom:12px"><label>密码</label><input type="password" name="password" required><div class="help">至少 8 位</div></div>
      <div class="field" style="margin-bottom:12px"><label>身份</label>
        <select name="role"><option value="reviewer">审核员</option><option value="admin">管理员</option></select>
      </div>
      <div class="form-actions"><button class="btn btn-primary" type="submit">创建账号</button></div>
    </form>
  </div>
</div>
<?php render_footer(); ?>
