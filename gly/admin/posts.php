<?php
declare(strict_types=1);

require_once __DIR__ . '/guard.php';
require_admin_role('admin');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    csrf_verify();
    $id = (int) ($_POST['id'] ?? 0);
    $act = (string) ($_POST['act'] ?? '');
    $stmt = db()->prepare('SELECT * FROM posts WHERE id = ?');
    $stmt->execute([$id]);
    $post = $stmt->fetch();
    if ($post && $id > 0) {
        if ($act === 'delete') {
            db()->prepare('DELETE FROM posts WHERE id = ?')->execute([$id]);
            db()->prepare('DELETE FROM post_likes WHERE post_id = ?')->execute([$id]);
            db()->prepare('DELETE FROM comments WHERE post_id = ?')->execute([$id]);
            audit_log('delete_post', '删除帖子 #' . $id);
            flash('帖子已删除', 'warn');
        } elseif (in_array($act, ['published', 'pending', 'rejected'], true)) {
            db()->prepare('UPDATE posts SET status = ? WHERE id = ?')->execute([$act, $id]);
            audit_log('status_post', '帖子 #' . $id . ' → ' . $act);
            flash('帖子状态已更新为：' . $act, 'ok');
        } elseif ($act === 'pin') {
            db()->prepare('UPDATE posts SET is_pinned = IF(is_pinned = 1, 0, 1) WHERE id = ?')->execute([$id]);
            flash('置顶状态已切换', 'ok');
        } elseif ($act === 'views') {
            db()->prepare('UPDATE posts SET views = views + 1 WHERE id = ?')->execute([$id]);
            flash('浏览量 +1', 'ok');
        }
    }
    header('Location: posts.php' . qs());
    exit;
}

$status = (string) ($_GET['status'] ?? '');
$q = trim((string) ($_GET['q'] ?? ''));
$board = (int) ($_GET['board'] ?? 0);
$page = max(1, (int) ($_GET['page'] ?? 1));
$per = 20;
$where = ['1 = 1'];
$params = [];
if (in_array($status, ['published', 'pending', 'rejected'], true)) {
    $where[] = 'p.status = ?';
    $params[] = $status;
}
if ($q !== '') {
    $where[] = '(p.content LIKE ? OR u.nickname LIKE ?)';
    $params[] = '%' . $q . '%';
    $params[] = '%' . $q . '%';
}
if ($board > 0) {
    $where[] = 'p.board_id = ?';
    $params[] = $board;
}
$whereSql = implode(' AND ', $where);
$stmt = db()->prepare('SELECT COUNT(*) FROM posts p INNER JOIN users u ON u.id = p.user_id WHERE ' . $whereSql);
$stmt->execute($params);
$total = (int) $stmt->fetchColumn();
$pages = max(1, (int) ceil($total / $per));
$page = min($page, $pages);
$stmt = db()->prepare('SELECT p.*, u.nickname, u.uid, u.avatar, u.role, b.name AS board_name FROM posts p INNER JOIN users u ON u.id = p.user_id LEFT JOIN boards b ON b.id = p.board_id WHERE ' . $whereSql . ' ORDER BY p.is_pinned DESC, p.id DESC LIMIT ' . $per . ' OFFSET ' . (($page - 1) * $per));
$stmt->execute($params);
$rows = $stmt->fetchAll();
$boards = db()->query('SELECT * FROM boards ORDER BY sort ASC, id ASC')->fetchAll();

require_once __DIR__ . '/layout.php';
render_header('帖子管理', '共 ' . number_format($total) . ' 条帖子 · 审核、置顶与清理');
?>
<div class="filters">
  <form method="get">
    <input type="text" name="q" value="<?= e($q) ?>" placeholder="搜索内容或作者">
    <select name="status">
      <option value="">全部状态</option>
      <?php foreach (['published' => '已发布', 'pending' => '待审核', 'rejected' => '已驳回'] as $key => $label): ?>
        <option value="<?= e($key) ?>" <?= $status === $key ? 'selected' : '' ?>><?= e($label) ?></option>
      <?php endforeach; ?>
    </select>
    <select name="board">
      <option value="0">全部板块</option>
      <?php foreach ($boards as $item): ?>
        <option value="<?= (int) $item['id'] ?>" <?= $board === (int) $item['id'] ? 'selected' : '' ?>><?= e($item['name']) ?></option>
      <?php endforeach; ?>
    </select>
    <button class="btn btn-primary btn-sm" type="submit">筛选</button>
    <?php if ($q !== '' || $status !== '' || $board > 0): ?><a class="btn btn-ghost btn-sm" href="posts.php">重置</a><?php endif; ?>
  </form>
  <a class="btn btn-ghost btn-sm" href="audit.php">审核队列</a>
</div>

<div class="card" style="padding:10px 14px 4px">
  <div class="table-wrap">
    <table>
      <thead><tr><th>帖子</th><th>作者</th><th>板块</th><th>状态</th><th>数据</th><th>时间</th><th>操作</th></tr></thead>
      <tbody>
      <?php if (!$rows): ?>
        <tr><td colspan="7"><div class="empty"><strong>没有找到帖子</strong><p>换个筛选条件试试。</p></div></td></tr>
      <?php endif; ?>
      <?php foreach ($rows as $row): ?>
        <tr>
          <td style="max-width:340px">
            <?php if ((int) $row['is_pinned']): ?><span class="badge badge-gold" style="margin-right:5px">置顶</span><?php endif; ?>
            <span class="cell-title" style="display:inline"><?= e(mb_substr(trim((string) $row['content']), 0, 28)) ?><?= mb_strlen((string) $row['content']) > 28 ? '…' : '' ?></span>
            <div class="cell-sub">#<?= (int) $row['id'] ?> · <?= e($row['ip_province']) ?></div>
            <dialog id="post-<?= (int) $row['id'] ?>" style="border:0;border-radius:16px;padding:0;max-width:560px;width:92%;box-shadow:0 30px 80px rgba(4,12,24,.3)">
              <div style="padding:22px">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
                  <span class="badge badge-brand">帖子 #<?= (int) $row['id'] ?></span>
                  <span class="badge badge-<?= $row['status'] === 'published' ? 'ok' : ($row['status'] === 'pending' ? 'warn' : 'bad') ?>"><?= e($row['status']) ?></span>
                  <?php if ($row['reject_reason']): ?><span class="small muted">驳回原因：<?= e($row['reject_reason']) ?></span><?php endif; ?>
                </div>
                <div style="max-height:50vh;overflow:auto;white-space:pre-wrap;font-size:12.5px;line-height:1.85"><?= e($row['content']) ?></div>
                <?php $images = json_decode((string) $row['images'], true); if (is_array($images) && $images): ?>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
                    <?php foreach ($images as $img): ?><img src="<?= e(asset_url($img)) ?>" style="width:90px;height:90px;object-fit:cover;border-radius:9px" alt=""><?php endforeach; ?>
                  </div>
                <?php endif; ?>
                <div style="display:flex;justify-content:flex-end;margin-top:16px"><button class="btn btn-ghost btn-sm" type="button" onclick="this.closest('dialog').close()">关闭</button></div>
              </div>
            </dialog>
          </td>
          <td>
            <div class="cell-user">
              <div><div class="cell-title" style="font-size:11.5px"><?= e($row['nickname']) ?></div><div class="cell-sub">UID <?= e($row['uid']) ?></div></div>
            </div>
          </td>
          <td><?= e($row['board_name'] ?? '—') ?></td>
          <td><?= status_badge((string) $row['status']) ?></td>
          <td><span class="small muted"><?= number_format((int) $row['views']) ?> 浏览 · <?= number_format((int) $row['likes']) ?> 赞 · <?= number_format((int) $row['comment_count']) ?> 评</span></td>
          <td><span class="small muted"><?= e(date('m-d H:i', strtotime((string) $row['created_at']))) ?></span></td>
          <td>
            <div class="row-actions">
              <button class="btn btn-ghost btn-xs" type="button" onclick="document.getElementById('post-<?= (int) $row['id'] ?>').showModal()">查看</button>
              <?php if ($row['status'] !== 'published'): ?>
                <form method="post" style="display:inline"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="published"><button class="btn btn-ok btn-xs" type="submit">发布</button></form>
              <?php endif; ?>
              <?php if ($row['status'] !== 'rejected'): ?>
                <form method="post" style="display:inline"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="rejected"><button class="btn btn-danger btn-xs" type="submit">驳回</button></form>
              <?php endif; ?>
              <form method="post" style="display:inline"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="pin"><button class="btn btn-ghost btn-xs" type="submit"><?= (int) $row['is_pinned'] ? '取消置顶' : '置顶' ?></button></form>
              <form method="post" style="display:inline" onsubmit="return confirm('删除后不可恢复，确定删除这条帖子吗？')"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="delete"><button class="btn btn-ghost btn-xs" type="submit">删除</button></form>
            </div>
          </td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </div>
  <?php render_pager($page, $pages); ?>
</div>
<?php render_footer(); ?>
