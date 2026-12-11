<?php
declare(strict_types=1);

require_once __DIR__ . '/guard.php';
require_admin_role('admin');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    csrf_verify();
    $id = (int) ($_POST['id'] ?? 0);
    $act = (string) ($_POST['act'] ?? '');
    if ($act === 'save') {
        try {
            $content = trim((string) ($_POST['content'] ?? ''));
            $boardId = (int) ($_POST['board_id'] ?? 0);
            $userId = (int) ($_POST['user_id'] ?? 0);
            $status = in_array($_POST['status'] ?? '', ['published', 'pending', 'rejected'], true) ? (string) $_POST['status'] : 'published';
            $pinned = isset($_POST['is_pinned']) ? 1 : 0;
            if ($content === '') throw new RuntimeException('帖子内容不能为空');
            if ($boardId <= 0) throw new RuntimeException('请选择板块');
            if ($userId <= 0) throw new RuntimeException('请选择作者');
            $images = [];
            $lines = trim((string) ($_POST['images_text'] ?? ''));
            if ($lines !== '') {
                foreach (preg_split('/\R/', $lines) as $line) {
                    $line = trim($line);
                    if ($line !== '') $images[] = $line;
                }
            }
            $uploaded = upload_images($_FILES['images_files'] ?? [], 'uploads/posts');
            $images = array_values(array_unique(array_merge($images, $uploaded)));
            if ($id > 0) {
                $stmt = db()->prepare('UPDATE posts SET user_id = ?, board_id = ?, content = ?, images = ?, status = ?, is_pinned = ? WHERE id = ?');
                $stmt->execute([$userId, $boardId, $content, json_encode($images, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $status, $pinned, $id]);
                audit_log('update_post', '编辑帖子 #' . $id);
                flash('帖子已更新', 'ok');
            } else {
                $stmt = db()->prepare('INSERT INTO posts (user_id, board_id, content, images, status, is_pinned, ip_province, created_at) VALUES (?, ?, ?, ?, ?, ?, "后台", NOW())');
                $stmt->execute([$userId, $boardId, $content, json_encode($images, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $status, $pinned]);
                $newId = (int) db()->lastInsertId();
                audit_log('create_post', '新增帖子 #' . $newId);
                flash('帖子已创建', 'ok');
            }
            header('Location: posts.php' . qs());
            exit;
        } catch (Throwable $e) {
            flash($e->getMessage(), 'error');
            header('Location: posts.php' . ($id > 0 ? '?edit=' . $id : '?new=1'));
            exit;
        }
    }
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
$users = db()->query('SELECT id, nickname, uid FROM users WHERE status = 1 ORDER BY id ASC LIMIT 300')->fetchAll();
$edit = null;
$editId = (int) ($_GET['edit'] ?? 0);
if ($editId > 0) {
    $stmt = db()->prepare('SELECT * FROM posts WHERE id = ?');
    $stmt->execute([$editId]);
    $edit = $stmt->fetch() ?: null;
}
$showEditor = isset($_GET['new']) || $edit !== null;
$existingImages = $edit ? json_decode((string) $edit['images'], true) : [];
if (!is_array($existingImages)) $existingImages = [];

require_once __DIR__ . '/layout.php';
render_header('帖子管理', '共 ' . number_format($total) . ' 条帖子 · 新增、编辑、审核、置顶与清理');
?>
<div class="page-head">
  <div><h2>帖子与图片</h2><p>帖子的正文、图片、所属板块和作者都在这里维护，App 会实时读取。</p></div>
  <div class="page-actions">
    <a class="btn btn-ghost btn-sm" href="audit.php">审核队列</a>
    <a class="btn btn-primary btn-sm" href="posts.php?new=1"><?= admin_icon('plus', 14) ?> 新增帖子</a>
  </div>
</div>

<?php if ($showEditor): ?>
  <div class="card" id="editor" style="margin-bottom:16px">
    <div class="card-head">
      <div><h3><?= $edit ? '编辑帖子 #' . (int) $edit['id'] : '新增帖子' ?></h3><p>支持多图上传，图片会保存到 gly/uploads/posts</p></div>
      <a class="btn btn-ghost btn-xs" href="posts.php">关闭</a>
    </div>
    <form method="post" enctype="multipart/form-data">
      <?= csrf_field() ?>
      <input type="hidden" name="act" value="save">
      <input type="hidden" name="id" value="<?= (int) ($edit['id'] ?? 0) ?>">
      <div class="form-grid">
        <div class="field"><label>作者</label>
          <select name="user_id">
            <?php foreach ($users as $user): ?>
              <option value="<?= (int) $user['id'] ?>" <?= (int) ($edit['user_id'] ?? 0) === (int) $user['id'] ? 'selected' : '' ?>><?= e($user['nickname']) ?> · UID <?= e($user['uid']) ?></option>
            <?php endforeach; ?>
          </select>
        </div>
        <div class="field"><label>板块</label>
          <select name="board_id">
            <?php foreach ($boards as $item): ?>
              <option value="<?= (int) $item['id'] ?>" <?= (int) ($edit['board_id'] ?? 0) === (int) $item['id'] ? 'selected' : '' ?>><?= e($item['name']) ?></option>
            <?php endforeach; ?>
          </select>
        </div>
        <div class="field full"><label>正文</label><textarea name="content" style="min-height:150px" required><?= e($edit['content'] ?? '') ?></textarea></div>
        <div class="field full">
          <label>图片</label>
          <?php if ($existingImages): ?>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
              <?php foreach ($existingImages as $img): ?><img src="<?= e(asset_url($img)) ?>" style="width:72px;height:72px;object-fit:cover;border:1px solid var(--line)" alt=""><?php endforeach; ?>
            </div>
          <?php endif; ?>
          <input type="file" name="images_files[]" accept="image/*" multiple>
          <textarea name="images_text" style="min-height:64px;margin-top:7px" placeholder="也可以每行填写一个图片地址"><?= e(implode("\n", $existingImages)) ?></textarea>
          <div class="help">删除已有图片：从上面的文本框中删掉对应行。上传的新图片会追加。</div>
        </div>
        <div class="field"><label>状态</label>
          <select name="status">
            <?php foreach (['published' => '已发布', 'pending' => '待审核', 'rejected' => '已驳回'] as $key => $label): ?>
              <option value="<?= e($key) ?>" <?= ($edit['status'] ?? 'published') === $key ? 'selected' : '' ?>><?= e($label) ?></option>
            <?php endforeach; ?>
          </select>
        </div>
        <div class="field" style="display:flex;align-items:flex-end;padding-bottom:9px"><label class="check"><input type="checkbox" name="is_pinned" <?= !empty($edit['is_pinned']) ? 'checked' : '' ?>> 置顶帖子</label></div>
      </div>
      <div class="form-actions"><button class="btn btn-primary" type="submit"><?= $edit ? '保存修改' : '发布帖子' ?></button></div>
    </form>
  </div>
<?php endif; ?>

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
          <td style="max-width:360px">
            <?php if ((int) $row['is_pinned']): ?><span class="badge badge-gold" style="margin-right:5px">置顶</span><?php endif; ?>
            <span class="cell-title" style="display:inline"><?= e(mb_substr(trim((string) $row['content']), 0, 28)) ?><?= mb_strlen((string) $row['content']) > 28 ? '…' : '' ?></span>
            <div class="cell-sub">#<?= (int) $row['id'] ?> · <?= e($row['ip_province']) ?> · <?= count(json_decode((string) $row['images'], true) ?: []) ?> 张图</div>
            <dialog id="post-<?= (int) $row['id'] ?>" style="border:0;padding:0;max-width:620px;width:92%;box-shadow:0 30px 80px rgba(4,12,24,.3)">
              <div style="padding:22px">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
                  <span class="badge badge-brand">帖子 #<?= (int) $row['id'] ?></span>
                  <?= status_badge((string) $row['status']) ?>
                  <?php if ($row['reject_reason']): ?><span class="small muted">驳回原因：<?= e($row['reject_reason']) ?></span><?php endif; ?>
                </div>
                <div style="max-height:50vh;overflow:auto;white-space:pre-wrap;font-size:12.5px;line-height:1.85"><?= e($row['content']) ?></div>
                <?php $images = json_decode((string) $row['images'], true); if (is_array($images) && $images): ?>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px">
                    <?php foreach ($images as $img): ?><a href="<?= e(asset_url($img)) ?>" target="_blank"><img src="<?= e(asset_url($img)) ?>" style="width:96px;height:96px;object-fit:cover;border:1px solid var(--line)" alt=""></a><?php endforeach; ?>
                  </div>
                <?php endif; ?>
                <div style="display:flex;justify-content:flex-end;margin-top:16px"><button class="btn btn-ghost btn-sm" type="button" onclick="this.closest('dialog').close()">关闭</button></div>
              </div>
            </dialog>
          </td>
          <td><div class="cell-title" style="font-size:11.5px"><?= e($row['nickname']) ?></div><div class="cell-sub">UID <?= e($row['uid']) ?></div></td>
          <td><?= e($row['board_name'] ?? '—') ?></td>
          <td><?= status_badge((string) $row['status']) ?></td>
          <td><span class="small muted"><?= number_format((int) $row['views']) ?> 浏览 · <?= number_format((int) $row['likes']) ?> 赞 · <?= number_format((int) $row['comment_count']) ?> 评</span></td>
          <td><span class="small muted"><?= e(date('m-d H:i', strtotime((string) $row['created_at']))) ?></span></td>
          <td>
            <div class="row-actions">
              <button class="btn btn-ghost btn-xs" type="button" onclick="document.getElementById('post-<?= (int) $row['id'] ?>').showModal()">查看</button>
              <a class="btn btn-soft btn-xs" href="posts.php?edit=<?= (int) $row['id'] ?>">编辑</a>
              <?php if ($row['status'] !== 'published'): ?>
                <form method="post" style="display:inline"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="published"><button class="btn btn-ok btn-xs" type="submit">发布</button></form>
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
