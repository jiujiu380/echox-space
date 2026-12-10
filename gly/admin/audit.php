<?php
declare(strict_types=1);

require_once __DIR__ . '/guard.php';

$type = (string) ($_GET['type'] ?? 'all');
if (!in_array($type, ['all', 'post', 'source', 'app'], true)) {
    $type = 'all';
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    csrf_verify();
    $id = (int) ($_POST['id'] ?? 0);
    $itemType = (string) ($_POST['type'] ?? '');
    $decision = (string) ($_POST['decision'] ?? '');
    $reason = mb_substr(trim((string) ($_POST['reason'] ?? '')), 0, 180);
    $map = ['post' => 'posts', 'source' => 'sources', 'app' => 'apps'];
    if ($id > 0 && isset($map[$itemType]) && in_array($decision, ['approve', 'reject'], true)) {
        $table = $map[$itemType];
        $stmt = db()->prepare('SELECT * FROM ' . $table . ' WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $item = $stmt->fetch();
        if ($item) {
            $status = $decision === 'approve' ? 'published' : 'rejected';
            if ($itemType === 'app') {
                db()->prepare('UPDATE apps SET status = ? WHERE id = ?')->execute([$status, $id]);
            } else {
                db()->prepare('UPDATE ' . $table . ' SET status = ?, reject_reason = ? WHERE id = ?')->execute([$status, $decision === 'reject' ? $reason : '', $id]);
            }
            $title = $itemType === 'post' ? mb_substr(trim((string) $item['content']), 0, 30) : (string) ($item['title'] ?? $item['name'] ?? '内容');
            notify((int) $item['user_id'], 'audit', $decision === 'approve' ? '投稿审核通过' : '投稿未通过审核', $title . ($decision === 'approve' ? ' 已通过审核并发布。' : ' 未通过审核。' . ($reason !== '' ? '原因：' . $reason : '')), '', 0);
            audit_log($decision === 'approve' ? 'approve' : 'reject', $itemType . '#' . $id . ' ' . $title);
            flash($decision === 'approve' ? '已通过并发布：' . $title : '已驳回：' . $title, $decision === 'approve' ? 'ok' : 'warn');
        }
    }
    header('Location: audit.php' . qs(['type' => $type]));
    exit;
}

require_once __DIR__ . '/layout.php';
$items = admin_pending_list(60);
if ($type !== 'all') {
    $items = array_values(array_filter($items, static fn ($item) => $item['type'] === $type));
}
render_header('审核队列', '社区内容在发布前会经过这里 · 共 ' . count($items) . ' 条待处理');
?>
<div class="page-head">
  <div>
    <h2>待审核内容</h2>
    <p>通过即发布，驳回会向作者发送审核结果通知。</p>
  </div>
  <div class="tabs">
    <?php foreach (['all' => '全部', 'post' => '帖子', 'source' => '源码', 'app' => '应用'] as $key => $label): ?>
      <a class="<?= $type === $key ? 'active' : '' ?>" href="audit.php?type=<?= e($key) ?>"><?= e($label) ?></a>
    <?php endforeach; ?>
  </div>
</div>

<?php if (!$items): ?>
  <div class="card"><div class="empty"><?= admin_icon('check', 28) ?><strong>审核队列已清空</strong><p>所有内容都已处理完毕，去喝杯咖啡吧。</p></div></div>
<?php else: ?>
  <div style="display:grid;gap:14px">
    <?php foreach ($items as $item): ?>
      <div class="card" style="padding:16px">
        <div style="display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap">
          <span class="badge badge-<?= $item['type'] === 'post' ? 'brand' : ($item['type'] === 'source' ? 'gold' : 'ok') ?>"><?= $item['type'] === 'post' ? '帖子' : ($item['type'] === 'source' ? '源码' : '应用') ?></span>
          <div style="flex:1;min-width:220px">
            <div class="cell-title" style="font-size:13.5px"><?= e($item['title']) ?></div>
            <div class="cell-sub"><?= e($item['author']['name']) ?> · UID <?= e($item['author']['uid']) ?> · <?= e(date('Y-m-d H:i', strtotime($item['created_at']))) ?></div>
          </div>
          <div class="row-actions">
            <form method="post" style="display:inline">
              <?= csrf_field() ?>
              <input type="hidden" name="id" value="<?= (int) $item['id'] ?>">
              <input type="hidden" name="type" value="<?= e($item['type']) ?>">
              <input type="hidden" name="decision" value="approve">
              <button class="btn btn-ok btn-sm" type="submit"><?= admin_icon('check', 14) ?> 通过</button>
            </form>
            <button class="btn btn-danger btn-sm" type="button" onclick="document.getElementById('reject-<?= e($item['type']) ?>-<?= (int) $item['id'] ?>').showModal()"><?= admin_icon('x', 14) ?> 驳回</button>
          </div>
        </div>
        <p class="small muted" style="margin:10px 0 0;line-height:1.75"><?= e($item['excerpt']) ?></p>

        <dialog id="reject-<?= e($item['type']) ?>-<?= (int) $item['id'] ?>" style="border:0;border-radius:16px;padding:0;max-width:400px;width:92%;box-shadow:0 30px 80px rgba(4,12,24,.3)">
          <form method="post" style="padding:22px">
            <?= csrf_field() ?>
            <input type="hidden" name="id" value="<?= (int) $item['id'] ?>">
            <input type="hidden" name="type" value="<?= e($item['type']) ?>">
            <input type="hidden" name="decision" value="reject">
            <h3 style="font-size:16px">驳回「<?= e($item['title']) ?>」</h3>
            <p class="small muted" style="margin:8px 0 14px">原因会通过站内信发送给作者。</p>
            <textarea name="reason" placeholder="填写驳回原因（可选）" style="min-height:88px"></textarea>
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px">
              <button class="btn btn-ghost btn-sm" type="button" onclick="this.closest('dialog').close()">取消</button>
              <button class="btn btn-danger btn-sm" type="submit">确认驳回</button>
            </div>
          </form>
        </dialog>
      </div>
    <?php endforeach; ?>
  </div>
<?php endif; ?>
<?php render_footer(); ?>
