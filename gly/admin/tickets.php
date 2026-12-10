<?php
declare(strict_types=1);

require_once __DIR__ . '/guard.php';
require_admin_role('admin');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    csrf_verify();
    $id = (int) ($_POST['id'] ?? 0);
    $act = (string) ($_POST['act'] ?? '');
    if ($id > 0) {
        $stmt = db()->prepare('SELECT * FROM tickets WHERE id = ?');
        $stmt->execute([$id]);
        $ticket = $stmt->fetch();
        if ($ticket) {
            if ($act === 'reply') {
                $reply = trim((string) ($_POST['reply'] ?? ''));
                if ($reply !== '') {
                    db()->prepare('UPDATE tickets SET reply = ?, status = "replied" WHERE id = ?')->execute([$reply, $id]);
                    notify((int) $ticket['user_id'], 'system', '工单已回复：' . $ticket['subject'], mb_substr($reply, 0, 120));
                    audit_log('reply_ticket', '回复工单 #' . $id);
                    flash('工单已回复', 'ok');
                }
            } elseif ($act === 'close') {
                db()->prepare('UPDATE tickets SET status = "closed" WHERE id = ?')->execute([$id]);
                flash('工单已关闭', 'warn');
            }
        }
    }
    header('Location: tickets.php' . qs());
    exit;
}

$status = (string) ($_GET['status'] ?? '');
$where = '1 = 1';
$params = [];
if (in_array($status, ['open', 'replied', 'closed'], true)) {
    $where = 't.status = ?';
    $params[] = $status;
}
$stmt = db()->prepare('SELECT t.*, u.nickname, u.uid, u.email FROM tickets t LEFT JOIN users u ON u.id = t.user_id WHERE ' . $where . ' ORDER BY t.id DESC LIMIT 100');
$stmt->execute($params);
$rows = $stmt->fetchAll();
require_once __DIR__ . '/layout.php';
render_header('工单反馈', '用户提交的兑换与账号问题');
?>
<div class="page-head">
  <div><h2>工单列表</h2><p>回复后会通过站内信通知用户。</p></div>
  <div class="tabs">
    <?php foreach (['' => '全部', 'open' => '待处理', 'replied' => '已回复', 'closed' => '已关闭'] as $key => $label): ?>
      <a class="<?= $status === $key ? 'active' : '' ?>" href="tickets.php?status=<?= e($key) ?>"><?= e($label) ?></a>
    <?php endforeach; ?>
  </div>
</div>
<?php if (!$rows): ?>
  <div class="card"><div class="empty"><?= admin_icon('ticket', 26) ?><strong>没有工单</strong><p>这里还很安静。</p></div></div>
<?php endif; ?>
<div style="display:grid;gap:12px">
  <?php foreach ($rows as $row): ?>
    <div class="card" style="padding:16px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="badge badge-<?= $row['status'] === 'open' ? 'warn' : ($row['status'] === 'replied' ? 'ok' : 'muted') ?>"><?= $row['status'] === 'open' ? '待处理' : ($row['status'] === 'replied' ? '已回复' : '已关闭') ?></span>
        <strong style="font-size:13px"><?= e($row['subject']) ?></strong>
        <span class="small muted"><?= e($row['nickname'] ?? '已注销') ?> · UID <?= e($row['uid'] ?? '') ?> · <?= e(date('Y-m-d H:i', strtotime((string) $row['created_at']))) ?></span>
      </div>
      <p class="small" style="margin-top:8px;line-height:1.8;color:var(--sub);white-space:pre-wrap"><?= e($row['content']) ?></p>
      <?php if ($row['reply']): ?>
        <div class="note" style="margin-top:10px"><strong>已回复：</strong><?= e($row['reply']) ?></div>
      <?php endif; ?>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn btn-soft btn-sm" type="button" onclick="document.getElementById('reply-<?= (int) $row['id'] ?>').showModal()"><?= admin_icon('message', 14) ?> 回复</button>
        <?php if ($row['status'] !== 'closed'): ?>
          <form method="post"><?= csrf_field() ?><input type="hidden" name="act" value="close"><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><button class="btn btn-ghost btn-sm">关闭工单</button></form>
        <?php endif; ?>
      </div>
      <dialog id="reply-<?= (int) $row['id'] ?>" style="border:0;border-radius:16px;padding:0;max-width:440px;width:92%;box-shadow:0 30px 80px rgba(4,12,24,.3)">
        <form method="post" style="padding:22px">
          <?= csrf_field() ?><input type="hidden" name="act" value="reply"><input type="hidden" name="id" value="<?= (int) $row['id'] ?>">
          <h3 style="font-size:16px">回复工单 #<?= (int) $row['id'] ?></h3>
          <p class="small muted" style="margin:6px 0 12px"><?= e($row['subject']) ?></p>
          <textarea name="reply" placeholder="写下处理结果…" required></textarea>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px">
            <button class="btn btn-ghost btn-sm" type="button" onclick="this.closest('dialog').close()">取消</button>
            <button class="btn btn-primary btn-sm" type="submit">发送回复</button>
          </div>
        </form>
      </dialog>
    </div>
  <?php endforeach; ?>
</div>
<?php render_footer(); ?>
