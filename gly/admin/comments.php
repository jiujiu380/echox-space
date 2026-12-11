<?php
declare(strict_types=1);

require_once __DIR__ . '/guard.php';
require_admin_role('admin');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    csrf_verify();
    $id = (int) ($_POST['id'] ?? 0);
    $act = (string) ($_POST['act'] ?? '');
    if ($id > 0) {
        $stmt = db()->prepare('SELECT * FROM comments WHERE id = ?');
        $stmt->execute([(int) $id]);
        $comment = $stmt->fetch();
        if ($comment) {
            if ($act === 'delete') {
                db()->prepare('DELETE FROM comments WHERE id = ?')->execute([(int) $id]);
                if ((int) $comment['status'] === 1) {
                    db()->prepare('UPDATE posts SET comment_count = GREATEST(0, comment_count - 1) WHERE id = ?')->execute([(int) $comment['post_id']]);
                }
                audit_log('delete_comment', '删除评论 #' . $id);
                flash('评论已删除', 'warn');
            } elseif ($act === 'hide') {
                db()->prepare('UPDATE comments SET status = 0 WHERE id = ?')->execute([(int) $id]);
                if ((int) $comment['status'] === 1) {
                    db()->prepare('UPDATE posts SET comment_count = GREATEST(0, comment_count - 1) WHERE id = ?')->execute([(int) $comment['post_id']]);
                }
                flash('评论已隐藏，App 端不再展示', 'warn');
            } elseif ($act === 'show') {
                db()->prepare('UPDATE comments SET status = 1 WHERE id = ?')->execute([(int) $id]);
                if ((int) $comment['status'] === 0) {
                    db()->prepare('UPDATE posts SET comment_count = comment_count + 1 WHERE id = ?')->execute([(int) $comment['post_id']]);
                }
                flash('评论已恢复展示', 'ok');
            }
        }
    }
    header('Location: comments.php' . qs());
    exit;
}

$q = trim((string) ($_GET['q'] ?? ''));
$status = (string) ($_GET['status'] ?? '');
$where = ['1 = 1'];
$params = [];
if ($q !== '') {
    $where[] = '(c.content LIKE ? OR u.nickname LIKE ?)';
    $params[] = '%' . $q . '%';
    $params[] = '%' . $q . '%';
}
if ($status === 'visible') {
    $where[] = 'c.status = 1';
} elseif ($status === 'hidden') {
    $where[] = 'c.status = 0';
}
$whereSql = implode(' AND ', $where);
$stmt = db()->prepare('SELECT c.*, u.nickname, u.uid, p.content AS post_content FROM comments c INNER JOIN users u ON u.id = c.user_id INNER JOIN posts p ON p.id = c.post_id WHERE ' . $whereSql . ' ORDER BY c.id DESC LIMIT 150');
$stmt->execute($params);
$rows = $stmt->fetchAll();

require_once __DIR__ . '/layout.php';
render_header('评论管理', '查看、隐藏或删除 App 端帖子评论');
?>
<div class="page-head">
  <div><h2>全部评论</h2><p>评论会出现在对应帖子详情页；隐藏后 App 端不可见。</p></div>
  <a class="btn btn-ghost btn-sm" href="posts.php">帖子管理</a>
</div>
<div class="filters">
  <form method="get">
    <input type="text" name="q" value="<?= e($q) ?>" placeholder="搜索评论或用户">
    <select name="status">
      <option value="">全部状态</option>
      <option value="visible" <?= $status === 'visible' ? 'selected' : '' ?>>展示中</option>
      <option value="hidden" <?= $status === 'hidden' ? 'selected' : '' ?>>已隐藏</option>
    </select>
    <button class="btn btn-primary btn-sm" type="submit">筛选</button>
  </form>
</div>
<div class="card" style="padding:10px 14px 4px">
  <div class="table-wrap">
    <table>
      <thead><tr><th>评论</th><th>作者</th><th>所属帖子</th><th>状态</th><th>时间</th><th>操作</th></tr></thead>
      <tbody>
      <?php if (!$rows): ?><tr><td colspan="6"><div class="empty"><strong>没有评论</strong><p>App 端的新评论会实时出现在这里。</p></div></td></tr><?php endif; ?>
      <?php foreach ($rows as $row): ?>
        <tr>
          <td style="max-width:430px"><div class="cell-title" style="font-size:11.5px;white-space:pre-wrap"><?= e($row['content']) ?></div><div class="cell-sub">#<?= (int) $row['id'] ?> · <?= e($row['ip_province']) ?></div></td>
          <td><div class="cell-title" style="font-size:11px"><?= e($row['nickname']) ?></div><div class="cell-sub">UID <?= e($row['uid']) ?></div></td>
          <td><a class="small" href="posts.php?q=<?= urlencode(mb_substr((string) $row['post_content'], 0, 20)) ?>">#<?= (int) $row['post_id'] ?> <?= e(mb_substr(trim((string) $row['post_content']), 0, 24)) ?></a></td>
          <td><span class="badge badge-<?= $row['status'] ? 'ok' : 'muted' ?>"><?= $row['status'] ? '展示中' : '已隐藏' ?></span></td>
          <td><span class="small muted"><?= e(date('m-d H:i', strtotime((string) $row['created_at']))) ?></span></td>
          <td>
            <div class="row-actions">
              <form method="post"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="<?= $row['status'] ? 'hide' : 'show' ?>"><button class="btn btn-soft btn-xs"><?= $row['status'] ? '隐藏' : '恢复' ?></button></form>
              <form method="post" onsubmit="return confirm('确定删除这条评论吗？')"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="delete"><button class="btn btn-danger btn-xs">删除</button></form>
            </div>
          </td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>
<?php render_footer(); ?>
