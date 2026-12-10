<?php
declare(strict_types=1);

require_once __DIR__ . '/guard.php';
require_admin_role('admin');

$notice = '';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    csrf_verify();
    $act = (string) ($_POST['act'] ?? '');
    $id = (int) ($_POST['id'] ?? 0);
    if ($act === 'save') {
        $name = trim((string) ($_POST['name'] ?? ''));
        $price = (float) ($_POST['price'] ?? 0);
        $origin = trim((string) ($_POST['origin_price'] ?? ''));
        $days = max(1, (int) ($_POST['days'] ?? 30));
        $badge = trim((string) ($_POST['badge'] ?? ''));
        $popular = isset($_POST['popular']) ? 1 : 0;
        $sort = (int) ($_POST['sort'] ?? 0);
        $active = isset($_POST['active']) ? 1 : 0;
        if ($name === '' || $price <= 0) {
            $notice = '请填写套餐名称与价格';
        } else {
            $originValue = $origin === '' ? null : (float) $origin;
            if ($id > 0) {
                db()->prepare('UPDATE vip_plans SET name = ?, price = ?, origin_price = ?, days = ?, badge = ?, popular = ?, sort = ?, active = ? WHERE id = ?')
                    ->execute([$name, $price, $originValue, $days, $badge, $popular, $sort, $active, $id]);
                audit_log('update_vip_plan', '编辑会员套餐 #' . $id . ' ' . $name);
                flash('套餐已更新', 'ok');
            } else {
                db()->prepare('INSERT INTO vip_plans (name, price, origin_price, days, badge, popular, sort, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
                    ->execute([$name, $price, $originValue, $days, $badge, $popular, $sort, $active]);
                audit_log('create_vip_plan', '新增会员套餐 ' . $name);
                flash('套餐已创建', 'ok');
            }
            header('Location: vip-plans.php');
            exit;
        }
    } elseif ($act === 'toggle') {
        db()->prepare('UPDATE vip_plans SET active = IF(active = 1, 0, 1) WHERE id = ?')->execute([$id]);
        flash('套餐状态已切换', 'ok');
        header('Location: vip-plans.php');
        exit;
    } elseif ($act === 'delete') {
        db()->prepare('DELETE FROM vip_plans WHERE id = ?')->execute([$id]);
        audit_log('delete_vip_plan', '删除会员套餐 #' . $id);
        flash('套餐已删除', 'warn');
        header('Location: vip-plans.php');
        exit;
    } elseif ($act === 'paid' && $id > 0) {
        $stmt = db()->prepare('SELECT * FROM vip_orders WHERE id = ?');
        $stmt->execute([$id]);
        $order = $stmt->fetch();
        if ($order && $order['status'] !== 'paid') {
            $stmt = db()->prepare('SELECT * FROM vip_plans WHERE id = ?');
            $stmt->execute([(int) $order['plan_id']]);
            $plan = $stmt->fetch();
            if ($plan) {
                db()->prepare('UPDATE vip_orders SET status = "paid", paid_at = NOW() WHERE id = ?')->execute([$id]);
                db()->prepare('UPDATE users SET vip_until = DATE_ADD(GREATEST(COALESCE(vip_until, NOW()), NOW()), INTERVAL ? DAY), role = IF(role = "user", "vip", role) WHERE id = ?')->execute([(int) $plan['days'], (int) $order['user_id']]);
                notify((int) $order['user_id'], 'system', '会员开通成功', $plan['name'] . ' 已生效，有效期 ' . $plan['days'] . ' 天。');
                audit_log('confirm_vip_order', '确认会员订单 #' . $id);
                flash('订单已确认，会员已生效', 'ok');
            }
        }
        header('Location: vip-plans.php');
        exit;
    }
}

$editId = (int) ($_GET['edit'] ?? 0);
$edit = null;
if ($editId > 0) {
    $stmt = db()->prepare('SELECT * FROM vip_plans WHERE id = ?');
    $stmt->execute([$editId]);
    $edit = $stmt->fetch() ?: null;
}
$plans = db()->query('SELECT * FROM vip_plans ORDER BY sort ASC, id ASC')->fetchAll();
$orders = db()->query('SELECT o.*, u.nickname, u.uid, p.name AS plan_name FROM vip_orders o LEFT JOIN users u ON u.id = o.user_id LEFT JOIN vip_plans p ON p.id = o.plan_id ORDER BY o.id DESC LIMIT 30')->fetchAll();

require_once __DIR__ . '/layout.php';
render_header('会员套餐', '价格、权益时长与订单确认');
?>
<div class="split" style="grid-template-columns:minmax(0,1fr) 380px;align-items:start">
  <div>
    <div class="card">
      <div class="card-head"><div><h3>套餐列表</h3><p>App 会员页会实时展示</p></div><a class="btn btn-ghost btn-sm" href="vip-plans.php#editor">新增套餐</a></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>套餐</th><th>价格</th><th>时长</th><th>标记</th><th>排序</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
          <?php if (!$plans): ?><tr><td colspan="7"><div class="empty"><strong>还没有套餐</strong><p>先在右侧创建。</p></div></td></tr><?php endif; ?>
          <?php foreach ($plans as $plan): ?>
            <tr>
              <td><div class="cell-title"><?= e($plan['name']) ?></div><div class="cell-sub">#<?= (int) $plan['id'] ?></div></td>
              <td><span class="strong">¥<?= e(rtrim(rtrim(number_format((float) $plan['price'], 2, '.', ''), '0'), '.')) ?></span><?php if ($plan['origin_price']): ?> <span class="small muted" style="text-decoration:line-through">¥<?= e($plan['origin_price']) ?></span><?php endif; ?></td>
              <td><span class="small"><?= (int) $plan['days'] ?> 天</span></td>
              <td><span class="badge badge-gold"><?= e($plan['badge'] ?: '—') ?></span></td>
              <td><span class="small muted"><?= (int) $plan['sort'] ?></span></td>
              <td><span class="badge badge-<?= $plan['active'] ? 'ok' : 'muted' ?>"><?= $plan['active'] ? '上架' : '下架' ?></span></td>
              <td>
                <div class="row-actions">
                  <a class="btn btn-ghost btn-xs" href="vip-plans.php?edit=<?= (int) $plan['id'] ?>#editor">编辑</a>
                  <form method="post"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $plan['id'] ?>"><input type="hidden" name="act" value="toggle"><button class="btn btn-soft btn-xs"><?= $plan['active'] ? '下架' : '上架' ?></button></form>
                  <form method="post" onsubmit="return confirm('确定删除该套餐吗？')"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $plan['id'] ?>"><input type="hidden" name="act" value="delete"><button class="btn btn-danger btn-xs">删除</button></form>
                </div>
              </td>
            </tr>
          <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><div><h3>会员订单</h3><p>用户提交开通后，可在这里人工确认</p></div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>用户</th><th>套餐</th><th>金额</th><th>状态</th><th>提交时间</th><th>操作</th></tr></thead>
          <tbody>
          <?php if (!$orders): ?><tr><td colspan="6"><div class="empty"><p>还没有会员订单。</p></div></td></tr><?php endif; ?>
          <?php foreach ($orders as $order): ?>
            <tr>
              <td><div class="cell-title" style="font-size:11.5px"><?= e($order['nickname'] ?? '已注销') ?></div><div class="cell-sub">UID <?= e($order['uid'] ?? '') ?></div></td>
              <td><span class="small"><?= e($order['plan_name'] ?? '已删除套餐') ?></span></td>
              <td><span class="small">¥<?= e($order['amount']) ?></span></td>
              <td><span class="badge badge-<?= $order['status'] === 'paid' ? 'ok' : ($order['status'] === 'pending' ? 'warn' : 'muted') ?>"><?= $order['status'] === 'paid' ? '已支付' : ($order['status'] === 'pending' ? '待确认' : '已取消') ?></span></td>
              <td><span class="small muted"><?= e(date('m-d H:i', strtotime((string) $order['created_at']))) ?></span></td>
              <td><?php if ($order['status'] === 'pending'): ?><form method="post"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $order['id'] ?>"><input type="hidden" name="act" value="paid"><button class="btn btn-ok btn-xs">确认已支付</button></form><?php else: ?><span class="small muted">—</span><?php endif; ?></td>
            </tr>
          <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    </div>
  </div>

  <div class="card" id="editor">
    <div class="card-head"><div><h3><?= $edit ? '编辑套餐' : '新增套餐' ?></h3><p>价格与权益说明</p></div><?php if ($edit): ?><a class="btn btn-ghost btn-xs" href="vip-plans.php">取消</a><?php endif; ?></div>
    <?php if ($notice !== ''): ?><div class="flash flash-error" style="margin-bottom:12px"><?= e($notice) ?></div><?php endif; ?>
    <form method="post">
      <?= csrf_field() ?>
      <input type="hidden" name="act" value="save">
      <input type="hidden" name="id" value="<?= (int) ($edit['id'] ?? 0) ?>">
      <div class="field" style="margin-bottom:12px"><label>套餐名称</label><input type="text" name="name" value="<?= e($edit['name'] ?? '') ?>" required></div>
      <div class="form-grid">
        <div class="field"><label>价格</label><input type="number" step="0.01" name="price" value="<?= e($edit['price'] ?? '') ?>" required></div>
        <div class="field"><label>原价（可选）</label><input type="number" step="0.01" name="origin_price" value="<?= e($edit['origin_price'] ?? '') ?>"></div>
        <div class="field"><label>天数</label><input type="number" name="days" value="<?= (int) ($edit['days'] ?? 30) ?>"></div>
        <div class="field"><label>角标</label><input type="text" name="badge" value="<?= e($edit['badge'] ?? '') ?>" placeholder="最受欢迎"></div>
        <div class="field"><label>排序</label><input type="number" name="sort" value="<?= (int) ($edit['sort'] ?? 0) ?>"></div>
        <div class="field" style="display:flex;align-items:flex-end;padding-bottom:9px">
          <label class="check"><input type="checkbox" name="popular" <?= ($edit['popular'] ?? 0) ? 'checked' : '' ?>> 推荐</label>
          <label class="check"><input type="checkbox" name="active" <?= ($edit['active'] ?? 1) ? 'checked' : '' ?>> 上架</label>
        </div>
      </div>
      <div class="form-actions"><button class="btn btn-primary" type="submit"><?= $edit ? '保存修改' : '创建套餐' ?></button></div>
    </form>
    <div class="note" style="margin-top:14px">会员权益对比文案在 App 内固定展示，套餐价格与时长由这里控制。</div>
  </div>
</div>
<?php render_footer(); ?>
