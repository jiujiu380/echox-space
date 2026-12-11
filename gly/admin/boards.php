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
        $slug = trim((string) ($_POST['slug'] ?? ''));
        $description = trim((string) ($_POST['description'] ?? ''));
        $sort = (int) ($_POST['sort'] ?? 0);
        $status = isset($_POST['status']) ? 1 : 0;
        if ($name === '') {
            $notice = '板块名称不能为空';
        } else {
            if ($slug === '') $slug = 'board-' . ($id > 0 ? $id : time());
            if ($id > 0) {
                db()->prepare('UPDATE boards SET name = ?, slug = ?, description = ?, sort = ?, status = ? WHERE id = ?')
                    ->execute([$name, $slug, $description, $sort, $status, $id]);
                audit_log('update_board', '编辑板块 #' . $id . ' ' . $name);
                flash('板块已更新', 'ok');
            } else {
                db()->prepare('INSERT INTO boards (name, slug, description, sort, status) VALUES (?, ?, ?, ?, ?)')
                    ->execute([$name, $slug, $description, $sort, $status]);
                audit_log('create_board', '新增板块 ' . $name);
                flash('板块已创建', 'ok');
            }
            header('Location: boards.php');
            exit;
        }
    } elseif ($act === 'delete' && $id > 0) {
        $stmt = db()->prepare('SELECT COUNT(*) FROM posts WHERE board_id = ?');
        $stmt->execute([$id]);
        if ((int) $stmt->fetchColumn() > 0) {
            flash('该板块下还有帖子，请先移动或删除帖子', 'error');
        } else {
            db()->prepare('DELETE FROM boards WHERE id = ?')->execute([$id]);
            audit_log('delete_board', '删除板块 #' . $id);
            flash('板块已删除', 'warn');
        }
        header('Location: boards.php');
        exit;
    }
}

$editId = (int) ($_GET['edit'] ?? 0);
$edit = null;
if ($editId > 0) {
    $stmt = db()->prepare('SELECT * FROM boards WHERE id = ?');
    $stmt->execute([$editId]);
    $edit = $stmt->fetch() ?: null;
}
$rows = db()->query('SELECT b.*, (SELECT COUNT(*) FROM posts p WHERE p.board_id = b.id) AS post_count FROM boards b ORDER BY sort ASC, id ASC')->fetchAll();
require_once __DIR__ . '/layout.php';
render_header('板块管理', '帖子所属板块的名称、排序与显示状态');
?>
<div class="split" style="grid-template-columns:minmax(0,1fr) 370px;align-items:start">
  <div class="card">
    <div class="card-head"><div><h3>全部板块</h3><p>共 <?= count($rows) ?> 个 · App 帖子会显示板块名</p></div><a class="btn btn-ghost btn-sm" href="boards.php#editor">新增板块</a></div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>板块</th><th>标识</th><th>帖子数</th><th>排序</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
        <?php foreach ($rows as $row): ?>
          <tr>
            <td><div class="cell-title"><?= e($row['name']) ?></div><div class="cell-sub"><?= e($row['description']) ?></div></td>
            <td><span class="code"><?= e($row['slug']) ?></span></td>
            <td><span class="small muted"><?= (int) $row['post_count'] ?></span></td>
            <td><span class="small muted"><?= (int) $row['sort'] ?></span></td>
            <td><span class="badge badge-<?= $row['status'] ? 'ok' : 'muted' ?>"><?= $row['status'] ? '显示' : '隐藏' ?></span></td>
            <td>
              <div class="row-actions">
                <a class="btn btn-ghost btn-xs" href="boards.php?edit=<?= (int) $row['id'] ?>#editor">编辑</a>
                <form method="post" onsubmit="return confirm('确定删除该板块吗？')"><?= csrf_field() ?><input type="hidden" name="act" value="delete"><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><button class="btn btn-danger btn-xs">删除</button></form>
              </div>
            </td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </div>
  <div class="card" id="editor">
    <div class="card-head"><div><h3><?= $edit ? '编辑板块' : '新增板块' ?></h3><p>名称会直接显示在 App 帖子中</p></div><?php if ($edit): ?><a class="btn btn-ghost btn-xs" href="boards.php">取消</a><?php endif; ?></div>
    <?php if ($notice !== ''): ?><div class="flash flash-error" style="margin-bottom:12px"><?= e($notice) ?></div><?php endif; ?>
    <form method="post">
      <?= csrf_field() ?>
      <input type="hidden" name="act" value="save">
      <input type="hidden" name="id" value="<?= (int) ($edit['id'] ?? 0) ?>">
      <div class="field" style="margin-bottom:12px"><label>名称</label><input type="text" name="name" value="<?= e($edit['name'] ?? '') ?>" required></div>
      <div class="field" style="margin-bottom:12px"><label>标识</label><input type="text" name="slug" value="<?= e($edit['slug'] ?? '') ?>" placeholder="留空自动生成"></div>
      <div class="field" style="margin-bottom:12px"><label>描述</label><textarea name="description" style="min-height:70px"><?= e($edit['description'] ?? '') ?></textarea></div>
      <div class="form-grid">
        <div class="field"><label>排序</label><input type="number" name="sort" value="<?= (int) ($edit['sort'] ?? 0) ?>"></div>
        <div class="field" style="display:flex;align-items:flex-end;padding-bottom:9px"><label class="check"><input type="checkbox" name="status" <?= ($edit['status'] ?? 1) ? 'checked' : '' ?>> 在 App 中显示</label></div>
      </div>
      <div class="form-actions"><button class="btn btn-primary" type="submit"><?= $edit ? '保存修改' : '创建板块' ?></button></div>
    </form>
  </div>
</div>
<?php render_footer(); ?>
