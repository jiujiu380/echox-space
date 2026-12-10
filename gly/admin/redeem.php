<?php
declare(strict_types=1);

require_once __DIR__ . '/guard.php';
require_admin_role('admin');

$notice = '';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    csrf_verify();
    $act = (string) ($_POST['act'] ?? '');
    $id = (int) ($_POST['id'] ?? 0);
    if ($act === 'generate') {
        $qty = max(1, min(200, (int) ($_POST['quantity'] ?? 1)));
        $type = in_array($_POST['reward_type'] ?? '', ['coins', 'vip', 'level'], true) ? (string) $_POST['reward_type'] : 'coins';
        $value = max(0, (int) ($_POST['reward_value'] ?? 0));
        $maxUses = max(1, (int) ($_POST['max_uses'] ?? 1));
        $days = max(0, (int) ($_POST['expires_days'] ?? 0));
        $label = trim((string) ($_POST['reward_label'] ?? ''));
        if ($value <= 0) {
            $notice = '奖励数值需要大于 0';
        } else {
            $expires = $days > 0 ? date('Y-m-d H:i:s', strtotime('+' . $days . ' days')) : null;
            $stmt = db()->prepare('INSERT INTO redeem_codes (code, reward_type, reward_value, reward_label, max_uses, expires_at) VALUES (?, ?, ?, ?, ?, ?)');
            $created = 0;
            for ($i = 0; $i < $qty; $i++) {
                do {
                    $code = 'ECHOXKM' . sprintf('%08d', random_int(0, 99999999));
                    $check = db()->prepare('SELECT 1 FROM redeem_codes WHERE code = ?');
                    $check->execute([$code]);
                } while ($check->fetchColumn());
                $stmt->execute([$code, $type, $value, $label, $maxUses, $expires]);
                $created++;
            }
            audit_log('generate_codes', '生成卡密 ' . $created . ' 张 · ' . $type . ' ' . $value);
            flash('已生成 ' . $created . ' 张卡密', 'ok');
            header('Location: redeem.php');
            exit;
        }
    } elseif ($act === 'toggle' && $id > 0) {
        db()->prepare('UPDATE redeem_codes SET status = IF(status = 1, 0, 1) WHERE id = ?')->execute([$id]);
        flash('卡密状态已切换', 'ok');
        header('Location: redeem.php');
        exit;
    } elseif ($act === 'delete' && $id > 0) {
        db()->prepare('DELETE FROM redeem_codes WHERE id = ?')->execute([$id]);
        audit_log('delete_code', '删除卡密 #' . $id);
        flash('卡密已删除', 'warn');
        header('Location: redeem.php');
        exit;
    }
}

$q = trim((string) ($_GET['q'] ?? ''));
$page = max(1, (int) ($_GET['page'] ?? 1));
$per = 20;
$where = ['1 = 1'];
$params = [];
if ($q !== '') {
    $where[] = 'code LIKE ?';
    $params[] = '%' . strtoupper($q) . '%';
}
$whereSql = implode(' AND ', $where);
$stmt = db()->prepare('SELECT COUNT(*) FROM redeem_codes WHERE ' . $whereSql);
$stmt->execute($params);
$total = (int) $stmt->fetchColumn();
$pages = max(1, (int) ceil($total / $per));
$stmt = db()->prepare('SELECT * FROM redeem_codes WHERE ' . $whereSql . ' ORDER BY id DESC LIMIT ' . $per . ' OFFSET ' . (($page - 1) * $per));
$stmt->execute($params);
$rows = $stmt->fetchAll();
$records = db()->query('SELECT r.*, u.nickname, u.uid FROM redeem_records r LEFT JOIN users u ON u.id = r.user_id ORDER BY r.id DESC LIMIT 25')->fetchAll();
$stats = [
    'total' => (int) db()->query('SELECT COUNT(*) FROM redeem_codes')->fetchColumn(),
    'used' => (int) db()->query('SELECT COALESCE(SUM(used_count), 0) FROM redeem_codes')->fetchColumn(),
    'active' => (int) db()->query('SELECT COUNT(*) FROM redeem_codes WHERE status = 1 AND (expires_at IS NULL OR expires_at > NOW())')->fetchColumn(),
];

require_once __DIR__ . '/layout.php';
render_header('卡密兑换', '生成卡密、查看兑换凭证与使用情况');
?>
<div class="stats" style="margin-bottom:16px">
  <div class="stat"><div class="stat-value"><?= number_format($stats['total']) ?></div><div class="stat-label">累计生成</div></div>
  <div class="stat"><div class="stat-value"><?= number_format($stats['used']) ?></div><div class="stat-label">已兑换次数</div></div>
  <div class="stat"><div class="stat-value"><?= number_format($stats['active']) ?></div><div class="stat-label">当前可用</div></div>
  <div class="stat"><div class="stat-value"><?= count($records) ?></div><div class="stat-label">最近兑换记录</div></div>
</div>

<div class="split" style="grid-template-columns:minmax(0,1fr) 370px;align-items:start">
  <div class="card">
    <div class="card-head"><div><h3>卡密列表</h3><p>共 <?= number_format($total) ?> 张</p></div></div>
    <div class="filters">
      <form method="get">
        <input type="text" name="q" value="<?= e($q) ?>" placeholder="搜索卡密">
        <button class="btn btn-primary btn-sm" type="submit">搜索</button>
      </form>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>卡密</th><th>奖励</th><th>使用</th><th>有效期</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
        <?php if (!$rows): ?><tr><td colspan="6"><div class="empty"><strong>还没有卡密</strong><p>在右侧生成第一批。</p></div></td></tr><?php endif; ?>
        <?php foreach ($rows as $row): ?>
          <?php
          $expired = $row['expires_at'] && strtotime((string) $row['expires_at']) < time();
          $usedUp = (int) $row['used_count'] >= (int) $row['max_uses'];
          $state = !$row['status'] ? '已停用' : ($expired ? '已过期' : ($usedUp ? '已用完' : '可用'));
          $tone = $state === '可用' ? 'ok' : ($state === '已停用' ? 'muted' : 'bad');
          ?>
          <tr>
            <td><span class="code" style="font-size:11px"><?= e($row['code']) ?></span></td>
            <td><span class="cell-title" style="font-size:11.5px"><?= e($row['reward_label'] ?: ($row['reward_type'] === 'coins' ? '回声币 × ' . $row['reward_value'] : ($row['reward_type'] === 'vip' ? '会员 × ' . $row['reward_value'] . ' 天' : '等级 +' . $row['reward_value']))) ?></span></td>
            <td><span class="small muted"><?= (int) $row['used_count'] ?> / <?= (int) $row['max_uses'] ?></span></td>
            <td><span class="small muted"><?= $row['expires_at'] ? e(date('Y-m-d', strtotime((string) $row['expires_at']))) : '长期' ?></span></td>
            <td><span class="badge badge-<?= $tone ?>"><?= e($state) ?></span></td>
            <td>
              <div class="row-actions">
                <button class="btn btn-ghost btn-xs" type="button" onclick="navigator.clipboard.writeText('<?= e($row['code']) ?>');this.textContent='已复制'">复制</button>
                <form method="post"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="toggle"><button class="btn btn-soft btn-xs"><?= $row['status'] ? '停用' : '启用' ?></button></form>
                <form method="post" onsubmit="return confirm('确定删除这张卡密吗？')"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="delete"><button class="btn btn-danger btn-xs">删除</button></form>
              </div>
            </td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    </div>
    <?php render_pager($page, $pages); ?>
  </div>

  <div class="card">
    <div class="card-head"><div><h3>生成卡密</h3><p>批量生成，立即可用</p></div></div>
    <?php if ($notice !== ''): ?><div class="flash flash-error" style="margin-bottom:12px"><?= e($notice) ?></div><?php endif; ?>
    <form method="post">
      <?= csrf_field() ?>
      <input type="hidden" name="act" value="generate">
      <div class="form-grid">
        <div class="field"><label>数量</label><input type="number" name="quantity" value="10" min="1" max="200"></div>
        <div class="field"><label>类型</label>
          <select name="reward_type">
            <option value="coins">回声币</option>
            <option value="vip">会员天数</option>
            <option value="level">等级</option>
          </select>
        </div>
        <div class="field"><label>数值</label><input type="number" name="reward_value" value="500" min="1"></div>
        <div class="field"><label>可用次数</label><input type="number" name="max_uses" value="1" min="1"></div>
        <div class="field"><label>有效天数</label><input type="number" name="expires_days" value="0" min="0"><div class="help">0 表示长期有效</div></div>
        <div class="field"><label>奖励说明</label><input type="text" name="reward_label" placeholder="回声币 × 500"></div>
      </div>
      <div class="form-actions"><button class="btn btn-primary" type="submit">生成卡密</button></div>
    </form>
    <div class="note" style="margin-top:14px">兑换凭证格式为 ECHOXKM + 8 位数字，用户可在 App「卡密兑换」中查看并使用。</div>
  </div>
</div>

<div class="card">
  <div class="card-head"><div><h3>最近兑换记录</h3><p>用于客服核对凭证</p></div><span class="badge badge-brand"><?= count($records) ?> 条</span></div>
  <div class="table-wrap">
    <table>
      <thead><tr><th>凭证</th><th>用户</th><th>卡密</th><th>奖励</th><th>时间</th></tr></thead>
      <tbody>
      <?php if (!$records): ?><tr><td colspan="5"><div class="empty"><p>还没有兑换记录。</p></div></td></tr><?php endif; ?>
      <?php foreach ($records as $row): ?>
        <tr>
          <td><span class="code"><?= e($row['proof']) ?></span></td>
          <td><span class="small"><?= e($row['nickname'] ?? '已注销') ?> · <?= e($row['uid'] ?? '') ?></span></td>
          <td><span class="small muted"><?= e($row['code']) ?></span></td>
          <td><span class="small"><?= e($row['reward']) ?></span></td>
          <td><span class="small muted"><?= e(date('Y-m-d H:i', strtotime((string) $row['created_at']))) ?></span></td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>
<?php render_footer(); ?>
