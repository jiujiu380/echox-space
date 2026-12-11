<?php
declare(strict_types=1);

require_once __DIR__ . '/guard.php';
require_admin_role('admin');

$notice = '';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    csrf_verify();
    $act = (string) ($_POST['act'] ?? '');
    $id = (int) ($_POST['id'] ?? 0);
    if ($act === 'delete' && $id > 0) {
        db()->prepare('DELETE FROM sources WHERE id = ?')->execute([$id]);
        audit_log('delete_source', '删除源码 #' . $id);
        flash('源码已删除', 'warn');
        header('Location: sources.php' . qs());
        exit;
    }
    if ($act === 'save') {
        try {
            $title = trim((string) ($_POST['title'] ?? ''));
            if ($title === '') {
                throw new RuntimeException('请填写源码标题');
            }
            $userId = (int) ($_POST['user_id'] ?? 0);
            if ($userId <= 0) {
                $userId = (int) (db()->query('SELECT id FROM users WHERE role = "admin" ORDER BY id ASC LIMIT 1')->fetchColumn() ?: 0);
            }
            if ($userId <= 0) {
                throw new RuntimeException('站点还没有可用的作者账号，请先在用户管理中创建');
            }
            $cover = trim((string) ($_POST['cover_url'] ?? ''));
            if (!empty($_FILES['cover']['name'])) {
                $cover = upload_image($_FILES['cover']);
            }
            if ($id > 0) {
                $stmt = db()->prepare('SELECT * FROM sources WHERE id = ?');
                $stmt->execute([$id]);
                $old = $stmt->fetch();
                if ($old && $cover === '') {
                    $cover = (string) $old['cover'];
                }
            }
            if ($cover === '') {
                throw new RuntimeException('请上传封面或填写封面地址');
            }
            $shotsRaw = trim((string) ($_POST['screenshots'] ?? ''));
            $shots = $shotsRaw === '' ? [] : array_values(array_filter(array_map('trim', preg_split('/\R/', $shotsRaw))));
            $shots = array_values(array_unique(array_merge($shots, upload_images($_FILES['screenshots_files'] ?? [], 'uploads/sources'))));
            $status = in_array($_POST['status'] ?? '', ['published', 'pending', 'rejected'], true) ? (string) $_POST['status'] : 'published';
            $payload = [
                $userId,
                $title,
                $cover,
                max(1, (int) ($_POST['cover_w'] ?? 900)),
                max(1, (int) ($_POST['cover_h'] ?? 1000)),
                trim((string) ($_POST['description'] ?? '')),
                trim((string) ($_POST['version'] ?? '1.0.0')),
                trim((string) ($_POST['size_label'] ?? '')),
                trim((string) ($_POST['tags'] ?? '')),
                json_encode($shots, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                trim((string) ($_POST['download_url'] ?? '')),
                $status,
            ];
            if ($id > 0) {
                $sql = 'UPDATE sources SET user_id = ?, title = ?, cover = ?, cover_w = ?, cover_h = ?, description = ?, version = ?, size_label = ?, tags = ?, screenshots = ?, download_url = ?, status = ? WHERE id = ?';
                $payload[] = $id;
                db()->prepare($sql)->execute($payload);
                audit_log('update_source', '编辑源码 #' . $id . ' ' . $title);
                flash('源码已更新', 'ok');
            } else {
                $sql = 'INSERT INTO sources (user_id, title, cover, cover_w, cover_h, description, version, size_label, tags, screenshots, download_url, status, ip_province, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "后台", NOW())';
                db()->prepare($sql)->execute($payload);
                $newId = (int) db()->lastInsertId();
                audit_log('create_source', '新增源码 #' . $newId . ' ' . $title);
                flash('源码已创建', 'ok');
            }
            header('Location: sources.php' . qs());
            exit;
        } catch (Throwable $e) {
            $notice = $e->getMessage();
        }
    } elseif (in_array($act, ['published', 'pending', 'rejected'], true) && $id > 0) {
        db()->prepare('UPDATE sources SET status = ? WHERE id = ?')->execute([$act, $id]);
        audit_log('status_source', '源码 #' . $id . ' → ' . $act);
        flash('状态已更新', 'ok');
        header('Location: sources.php' . qs());
        exit;
    }
}

$editId = (int) ($_GET['edit'] ?? 0);
$edit = null;
if ($editId > 0) {
    $stmt = db()->prepare('SELECT * FROM sources WHERE id = ?');
    $stmt->execute([$editId]);
    $edit = $stmt->fetch() ?: null;
}
$q = trim((string) ($_GET['q'] ?? ''));
$status = (string) ($_GET['status'] ?? '');
$page = max(1, (int) ($_GET['page'] ?? 1));
$per = 15;
$where = ['1 = 1'];
$params = [];
if ($q !== '') {
    $where[] = '(s.title LIKE ? OR u.nickname LIKE ?)';
    $params[] = '%' . $q . '%';
    $params[] = '%' . $q . '%';
}
if (in_array($status, ['published', 'pending', 'rejected'], true)) {
    $where[] = 's.status = ?';
    $params[] = $status;
}
$whereSql = implode(' AND ', $where);
$stmt = db()->prepare('SELECT COUNT(*) FROM sources s INNER JOIN users u ON u.id = s.user_id WHERE ' . $whereSql);
$stmt->execute($params);
$total = (int) $stmt->fetchColumn();
$pages = max(1, (int) ceil($total / $per));
$stmt = db()->prepare('SELECT s.*, u.nickname, u.uid FROM sources s INNER JOIN users u ON u.id = s.user_id WHERE ' . $whereSql . ' ORDER BY s.id DESC LIMIT ' . $per . ' OFFSET ' . (($page - 1) * $per));
$stmt->execute($params);
$rows = $stmt->fetchAll();
$users = db()->query('SELECT id, nickname, uid, role FROM users WHERE status = 1 ORDER BY id ASC LIMIT 200')->fetchAll();

require_once __DIR__ . '/layout.php';
render_header('源码空间', '管理源码作品、封面与下载地址');
?>
<div class="split" style="grid-template-columns:minmax(0,1fr) 390px;align-items:start">
  <div class="card">
    <div class="card-head">
      <div><h3>源码列表</h3><p>共 <?= number_format($total) ?> 份作品</p></div>
      <a class="btn btn-ghost btn-sm" href="sources.php?edit=0#editor">新增源码</a>
    </div>
    <div class="filters">
      <form method="get">
        <input type="text" name="q" value="<?= e($q) ?>" placeholder="搜索标题或作者">
        <select name="status">
          <option value="">全部状态</option>
          <?php foreach (['published' => '已发布', 'pending' => '待审核', 'rejected' => '已驳回'] as $key => $label): ?>
            <option value="<?= e($key) ?>" <?= $status === $key ? 'selected' : '' ?>><?= e($label) ?></option>
          <?php endforeach; ?>
        </select>
        <button class="btn btn-primary btn-sm" type="submit">筛选</button>
      </form>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>作品</th><th>作者</th><th>数据</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
        <?php if (!$rows): ?><tr><td colspan="5"><div class="empty"><strong>还没有源码</strong><p>在右侧表单上传第一份作品。</p></div></td></tr><?php endif; ?>
        <?php foreach ($rows as $row): ?>
          <tr>
            <td style="max-width:280px">
              <div class="cell-user">
                <img class="thumb" src="<?= e(asset_url($row['cover'])) ?>" alt="">
                <div>
                  <div class="cell-title"><?= e($row['title']) ?></div>
                  <div class="cell-sub">v<?= e($row['version']) ?> · <?= e($row['size_label']) ?> · #<?= (int) $row['id'] ?></div>
                </div>
              </div>
            </td>
            <td><div class="cell-title" style="font-size:11px"><?= e($row['nickname']) ?></div><div class="cell-sub">UID <?= e($row['uid']) ?></div></td>
            <td><span class="small muted"><?= number_format((int) $row['downloads']) ?> 下载</span></td>
            <td><?= status_badge((string) $row['status']) ?></td>
            <td>
              <div class="row-actions">
                <a class="btn btn-ghost btn-xs" href="sources.php?edit=<?= (int) $row['id'] ?>#editor">编辑</a>
                <?php if ($row['status'] !== 'published'): ?><form method="post"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="published"><button class="btn btn-ok btn-xs">发布</button></form><?php endif; ?>
                <form method="post" onsubmit="return confirm('确定删除这份源码吗？')"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="delete"><button class="btn btn-danger btn-xs">删除</button></form>
              </div>
            </td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    </div>
    <?php render_pager($page, $pages); ?>
  </div>

  <div class="card" id="editor">
    <div class="card-head">
      <div><h3><?= $edit ? '编辑源码' : '新增源码' ?></h3><p><?= $edit ? '#' . (int) $edit['id'] . ' · 修改后立即生效' : '上传一份值得被看见的作品' ?></p></div>
      <?php if ($edit): ?><a class="btn btn-ghost btn-xs" href="sources.php">取消</a><?php endif; ?>
    </div>
    <?php if ($notice !== ''): ?><div class="flash flash-error" style="margin-bottom:12px"><?= e($notice) ?></div><?php endif; ?>
    <form method="post" enctype="multipart/form-data">
      <?= csrf_field() ?>
      <input type="hidden" name="act" value="save">
      <input type="hidden" name="id" value="<?= (int) ($edit['id'] ?? 0) ?>">
      <div class="field" style="margin-bottom:12px"><label>标题</label><input type="text" name="title" value="<?= e($edit['title'] ?? '') ?>" required></div>
      <div class="field" style="margin-bottom:12px"><label>作者</label>
        <select name="user_id">
          <?php foreach ($users as $user): ?>
            <option value="<?= (int) $user['id'] ?>" <?= (int) ($edit['user_id'] ?? 0) === (int) $user['id'] ? 'selected' : '' ?>><?= e($user['nickname']) ?> · UID <?= e($user['uid']) ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div class="field" style="margin-bottom:12px">
        <label>封面</label>
        <?php if ($edit && $edit['cover']): ?><img class="preview-img" src="<?= e(asset_url($edit['cover'])) ?>" alt="" style="margin-bottom:7px"><?php endif; ?>
        <input type="file" name="cover" accept="image/*">
        <input type="text" name="cover_url" value="<?= e($edit['cover'] ?? '') ?>" placeholder="或填写图片地址" style="margin-top:6px">
      </div>
      <div class="form-grid">
        <div class="field"><label>封面宽</label><input type="number" name="cover_w" value="<?= (int) ($edit['cover_w'] ?? 900) ?>"></div>
        <div class="field"><label>封面高</label><input type="number" name="cover_h" value="<?= (int) ($edit['cover_h'] ?? 1000) ?>"></div>
        <div class="field"><label>版本</label><input type="text" name="version" value="<?= e($edit['version'] ?? '1.0.0') ?>"></div>
        <div class="field"><label>大小</label><input type="text" name="size_label" value="<?= e($edit['size_label'] ?? '') ?>" placeholder="8.6 MB"></div>
      </div>
      <div class="field" style="margin-top:12px"><label>标签（英文逗号分隔）</label><input type="text" name="tags" value="<?= e($edit['tags'] ?? '') ?>" placeholder="PHP, MySQL, 开源"></div>
      <div class="field" style="margin-top:12px"><label>简介</label><textarea name="description"><?= e($edit['description'] ?? '') ?></textarea></div>
      <div class="field" style="margin-top:12px"><label>下载地址</label><input type="text" name="download_url" value="<?= e($edit['download_url'] ?? '') ?>" placeholder="https://..."></div>
      <div class="field" style="margin-top:12px"><label>预览图</label>
        <?php $shots = json_decode((string) ($edit['screenshots'] ?? '[]'), true); if (is_array($shots) && $shots): ?>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:7px">
            <?php foreach ($shots as $shot): ?><img src="<?= e(asset_url($shot)) ?>" style="width:66px;height:66px;object-fit:cover;border:1px solid var(--line)" alt=""><?php endforeach; ?>
          </div>
        <?php endif; ?>
        <input type="file" name="screenshots_files[]" accept="image/*" multiple>
        <textarea name="screenshots" style="min-height:70px;margin-top:7px" placeholder="每行一个图片地址"><?= e(is_array($shots) ? implode("\n", $shots) : '') ?></textarea>
        <div class="help">上传的新图片会追加到列表；删除图片请删掉对应行。</div>
      </div>
      <div class="field" style="margin-top:12px"><label>状态</label>
        <select name="status">
          <?php foreach (['published' => '已发布', 'pending' => '待审核', 'rejected' => '已驳回'] as $key => $label): ?>
            <option value="<?= e($key) ?>" <?= ($edit['status'] ?? 'published') === $key ? 'selected' : '' ?>><?= e($label) ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div class="form-actions"><button class="btn btn-primary" type="submit"><?= $edit ? '保存修改' : '创建源码' ?></button></div>
    </form>
  </div>
</div>
<?php render_footer(); ?>
