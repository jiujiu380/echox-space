<?php
declare(strict_types=1);

require_once __DIR__ . '/guard.php';
require_admin_role('admin');

$notice = '';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    csrf_verify();
    $act = (string) ($_POST['act'] ?? '');
    if ($act === 'send') {
        $title = trim((string) ($_POST['title'] ?? ''));
        $body = trim((string) ($_POST['body'] ?? ''));
        $kind = in_array($_POST['kind'] ?? '', ['notice', 'system', 'interact', 'audit'], true) ? (string) $_POST['kind'] : 'notice';
        $link = trim((string) ($_POST['link'] ?? ''));
        if ($title === '' || $body === '') {
            $notice = '标题与内容不能为空';
        } else {
            db()->prepare('INSERT INTO notifications (user_id, kind, title, body, link) VALUES (0, ?, ?, ?, ?)')->execute([$kind, mb_substr($title, 0, 120), $body, $link]);
            audit_log('broadcast', '发布公告：' . $title);
            flash('公告已发布，所有用户可见', 'ok');
            header('Location: notices.php');
            exit;
        }
    } elseif ($act === 'delete') {
        $id = (int) ($_POST['id'] ?? 0);
        db()->prepare('DELETE FROM notifications WHERE id = ? AND user_id = 0')->execute([$id]);
        db()->prepare('DELETE FROM notification_reads WHERE notification_id = ?')->execute([$id]);
        flash('公告已删除', 'warn');
        header('Location: notices.php');
        exit;
    }
}

$rows = db()->query('SELECT n.*, (SELECT COUNT(*) FROM notification_reads r WHERE r.notification_id = n.id) AS reads FROM notifications n WHERE n.user_id = 0 ORDER BY n.id DESC LIMIT 30')->fetchAll();
require_once __DIR__ . '/layout.php';
render_header('公告通知', '发布后会出现在 App 的消息 → 公告中');
?>
<div class="split" style="grid-template-columns:minmax(0,1fr) 400px;align-items:start">
  <div class="card">
    <div class="card-head"><div><h3>已发布公告</h3><p>共 <?= count($rows) ?> 条</p></div></div>
    <?php if (!$rows): ?><div class="empty"><strong>还没有公告</strong><p>在右侧发布第一条。</p></div><?php endif; ?>
    <div class="list">
      <?php foreach ($rows as $row): ?>
        <div class="list-item" style="padding:13px 0">
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;gap:7px">
              <span class="badge badge-brand"><?= e($row['kind'] === 'notice' ? '公告' : $row['kind']) ?></span>
              <strong><?= e($row['title']) ?></strong>
            </div>
            <p class="small muted" style="margin-top:5px;line-height:1.7"><?= e($row['body']) ?></p>
            <div class="cell-sub" style="margin-top:6px"><?= e(date('Y-m-d H:i', strtotime((string) $row['created_at']))) ?> · <?= (int) $row['reads'] ?> 人已读</div>
          </div>
          <form method="post" onsubmit="return confirm('删除这条公告吗？')"><?= csrf_field() ?><input type="hidden" name="act" value="delete"><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><button class="btn btn-ghost btn-xs">删除</button></form>
        </div>
      <?php endforeach; ?>
    </div>
  </div>

  <div class="card">
    <div class="card-head"><div><h3>发布新公告</h3><p>所有用户都会收到</p></div></div>
    <?php if ($notice !== ''): ?><div class="flash flash-error" style="margin-bottom:12px"><?= e($notice) ?></div><?php endif; ?>
    <form method="post">
      <?= csrf_field() ?>
      <input type="hidden" name="act" value="send">
      <div class="field" style="margin-bottom:12px"><label>消息类型</label>
        <select name="kind">
          <option value="notice">公告</option>
          <option value="system">系统</option>
          <option value="interact">互动</option>
          <option value="audit">审核</option>
        </select>
      </div>
      <div class="field" style="margin-bottom:12px"><label>标题</label><input type="text" name="title" placeholder="回声空间 3.0 上线" maxlength="120" required></div>
      <div class="field" style="margin-bottom:12px"><label>内容</label><textarea name="body" placeholder="写一段想让所有人看到的话…" required></textarea></div>
      <div class="field"><label>跳转链接（可选）</label><input type="text" name="link" placeholder="https://... 或 /vip"></div>
      <div class="form-actions"><button class="btn btn-primary" type="submit">发布公告</button></div>
    </form>
  </div>
</div>
<?php render_footer(); ?>
