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
        db()->prepare('DELETE FROM apps WHERE id = ?')->execute([$id]);
        audit_log('delete_app', '删除应用 #' . $id);
        flash('应用已删除', 'warn');
        header('Location: apps.php' . qs());
        exit;
    }
    if ($act === 'save') {
        try {
            $name = trim((string) ($_POST['name'] ?? ''));
            if ($name === '') {
                throw new RuntimeException('请填写应用名称');
            }
            $icon = trim((string) ($_POST['icon_url'] ?? ''));
            if (!empty($_FILES['icon']['name'])) {
                $icon = upload_image($_FILES['icon']);
            }
            if ($id > 0) {
                $stmt = db()->prepare('SELECT * FROM apps WHERE id = ?');
                $stmt->execute([$id]);
                $old = $stmt->fetch();
                if ($old && $icon === '') {
                    $icon = (string) $old['icon'];
                }
            }
            $shotsRaw = trim((string) ($_POST['screenshots'] ?? ''));
            $shots = $shotsRaw === '' ? [] : array_values(array_filter(array_map('trim', preg_split('/\R/', $shotsRaw))));
            $shots = array_values(array_unique(array_merge($shots, upload_images($_FILES['screenshots_files'] ?? [], 'uploads/apps'))));
            $status = in_array($_POST['status'] ?? '', ['published', 'pending', 'rejected'], true) ? (string) $_POST['status'] : 'published';
            $userId = (int) ($_POST['user_id'] ?? 0);
            if ($userId <= 0) {
                $userId = (int) (db()->query('SELECT id FROM users WHERE role = "admin" ORDER BY id ASC LIMIT 1')->fetchColumn() ?: 0);
            }
            $payload = [
                $userId,
                $name,
                $icon,
                trim((string) ($_POST['color'] ?? '#2E8BFF')),
                trim((string) ($_POST['category'] ?? '')),
                trim((string) ($_POST['version'] ?? '1.0.0')),
                trim((string) ($_POST['size_label'] ?? '')),
                max(0, min(5, (float) ($_POST['rating'] ?? 5))),
                trim((string) ($_POST['description'] ?? '')),
                json_encode($shots, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                trim((string) ($_POST['download_url'] ?? '')),
                $status,
            ];
            if ($id > 0) {
                $sql = 'UPDATE apps SET user_id = ?, name = ?, icon = ?, color = ?, category = ?, version = ?, size_label = ?, rating = ?, description = ?, screenshots = ?, download_url = ?, status = ? WHERE id = ?';
                $payload[] = $id;
                db()->prepare($sql)->execute($payload);
                audit_log('update_app', '编辑应用 #' . $id . ' ' . $name);
                flash('应用已更新', 'ok');
            } else {
                $sql = 'INSERT INTO apps (user_id, name, icon, color, category, version, size_label, rating, description, screenshots, download_url, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())';
                db()->prepare($sql)->execute($payload);
                $newId = (int) db()->lastInsertId();
                audit_log('create_app', '新增应用 #' . $newId . ' ' . $name);
                flash('应用已创建', 'ok');
            }
            header('Location: apps.php' . qs());
            exit;
        } catch (Throwable $e) {
            $notice = $e->getMessage();
        }
    } elseif (in_array($act, ['published', 'pending', 'rejected'], true) && $id > 0) {
        db()->prepare('UPDATE apps SET status = ? WHERE id = ?')->execute([$act, $id]);
        audit_log('status_app', '应用 #' . $id . ' → ' . $act);
        flash('状态已更新', 'ok');
        header('Location: apps.php' . qs());
        exit;
    }
}

$editId = (int) ($_GET['edit'] ?? 0);
$edit = null;
if ($editId > 0) {
    $stmt = db()->prepare('SELECT * FROM apps WHERE id = ?');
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
    $where[] = '(name LIKE ? OR category LIKE ?)';
    $params[] = '%' . $q . '%';
    $params[] = '%' . $q . '%';
}
if (in_array($status, ['published', 'pending', 'rejected'], true)) {
    $where[] = 'status = ?';
    $params[] = $status;
}
$whereSql = implode(' AND ', $where);
$stmt = db()->prepare('SELECT COUNT(*) FROM apps WHERE ' . $whereSql);
$stmt->execute($params);
$total = (int) $stmt->fetchColumn();
$pages = max(1, (int) ceil($total / $per));
$stmt = db()->prepare('SELECT * FROM apps WHERE ' . $whereSql . ' ORDER BY id DESC LIMIT ' . $per . ' OFFSET ' . (($page - 1) * $per));
$stmt->execute($params);
$rows = $stmt->fetchAll();
$users = db()->query('SELECT id, nickname, uid FROM users WHERE status = 1 ORDER BY id ASC LIMIT 200')->fetchAll();

require_once __DIR__ . '/layout.php';
render_header('应用市场', '上架应用、维护图标与版本信息');
?>
<div class="split" style="grid-template-columns:minmax(0,1fr) 390px;align-items:start">
  <div class="card">
    <div class="card-head">
      <div><h3>应用列表</h3><p>共 <?= number_format($total) ?> 个应用</p></div>
      <a class="btn btn-ghost btn-sm" href="apps.php#editor">新增应用</a>
    </div>
    <div class="filters">
      <form method="get">
        <input type="text" name="q" value="<?= e($q) ?>" placeholder="搜索应用名或分类">
        <select name="status">
          <option value="">全部状态</option>
          <?php foreach (['published' => '已上架', 'pending' => '待审核', 'rejected' => '已驳回'] as $key => $label): ?>
            <option value="<?= e($key) ?>" <?= $status === $key ? 'selected' : '' ?>><?= e($label) ?></option>
          <?php endforeach; ?>
        </select>
        <button class="btn btn-primary btn-sm" type="submit">筛选</button>
      </form>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>应用</th><th>分类</th><th>数据</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
        <?php if (!$rows): ?><tr><td colspan="5"><div class="empty"><strong>还没有应用</strong><p>用右侧表单上架第一个应用。</p></div></td></tr><?php endif; ?>
        <?php foreach ($rows as $row): ?>
          <tr>
            <td style="max-width:260px">
              <div class="cell-user">
                <?php if ($row['icon']): ?>
                  <img class="thumb" src="<?= e(asset_url($row['icon'])) ?>" alt="">
                <?php else: ?>
                  <span class="thumb" style="display:grid;place-items:center;background:<?= e($row['color']) ?>;color:#fff;font-weight:700"><?= e(mb_substr((string) $row['name'], 0, 1)) ?></span>
                <?php endif; ?>
                <div><div class="cell-title"><?= e($row['name']) ?></div><div class="cell-sub">v<?= e($row['version']) ?> · <?= e($row['size_label']) ?></div></div>
              </div>
            </td>
            <td><span class="small muted"><?= e($row['category']) ?></span></td>
            <td><span class="small muted"><?= number_format((int) $row['downloads']) ?> 下载 · <?= e($row['rating']) ?> 分</span></td>
            <td><?= status_badge((string) $row['status']) ?></td>
            <td>
              <div class="row-actions">
                <a class="btn btn-ghost btn-xs" href="apps.php?edit=<?= (int) $row['id'] ?>#editor">编辑</a>
                <?php if ($row['status'] !== 'published'): ?><form method="post"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="published"><button class="btn btn-ok btn-xs">上架</button></form><?php endif; ?>
                <form method="post" onsubmit="return confirm('确定删除这个应用吗？')"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="delete"><button class="btn btn-danger btn-xs">删除</button></form>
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
      <div><h3><?= $edit ? '编辑应用' : '新增应用' ?></h3><p><?= $edit ? '#' . (int) $edit['id'] . ' · 修改后立即同步' : '让一个好应用被更多人看见' ?></p></div>
      <?php if ($edit): ?><a class="btn btn-ghost btn-xs" href="apps.php">取消</a><?php endif; ?>
    </div>
    <?php if ($notice !== ''): ?><div class="flash flash-error" style="margin-bottom:12px"><?= e($notice) ?></div><?php endif; ?>
    <form method="post" enctype="multipart/form-data">
      <?= csrf_field() ?>
      <input type="hidden" name="act" value="save">
      <input type="hidden" name="id" value="<?= (int) ($edit['id'] ?? 0) ?>">
      <div class="field" style="margin-bottom:12px"><label>应用名称</label><input type="text" name="name" value="<?= e($edit['name'] ?? '') ?>" required></div>
      <div class="field" style="margin-bottom:12px"><label>开发者</label>
        <select name="user_id">
          <?php foreach ($users as $user): ?>
            <option value="<?= (int) $user['id'] ?>" <?= (int) ($edit['user_id'] ?? 0) === (int) $user['id'] ? 'selected' : '' ?>><?= e($user['nickname']) ?> · UID <?= e($user['uid']) ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div class="field" style="margin-bottom:12px">
        <label>图标</label>
        <?php if ($edit && $edit['icon']): ?><img class="preview-img" style="width:70px;height:70px;border-radius:14px" src="<?= e(asset_url($edit['icon'])) ?>" alt=""><?php endif; ?>
        <input type="file" name="icon" accept="image/*">
        <input type="text" name="icon_url" value="<?= e($edit['icon'] ?? '') ?>" placeholder="或填写图标地址" style="margin-top:6px">
      </div>
      <div class="form-grid">
        <div class="field"><label>主题色</label><input type="color" name="color" value="<?= e($edit['color'] ?? '#2E8BFF') ?>"></div>
        <div class="field"><label>分类</label><input type="text" name="category" value="<?= e($edit['category'] ?? '') ?>" placeholder="效率 · 工具"></div>
        <div class="field"><label>版本</label><input type="text" name="version" value="<?= e($edit['version'] ?? '1.0.0') ?>"></div>
        <div class="field"><label>大小</label><input type="text" name="size_label" value="<?= e($edit['size_label'] ?? '') ?>" placeholder="12.8 MB"></div>
        <div class="field"><label>评分</label><input type="number" step="0.1" min="0" max="5" name="rating" value="<?= e($edit['rating'] ?? '5.0') ?>"></div>
        <div class="field"><label>状态</label>
          <select name="status">
            <?php foreach (['published' => '已上架', 'pending' => '待审核', 'rejected' => '已驳回'] as $key => $label): ?>
              <option value="<?= e($key) ?>" <?= ($edit['status'] ?? 'published') === $key ? 'selected' : '' ?>><?= e($label) ?></option>
            <?php endforeach; ?>
          </select>
        </div>
      </div>
      <div class="field" style="margin-top:12px"><label>应用介绍</label><textarea name="description"><?= e($edit['description'] ?? '') ?></textarea></div>
      <div class="field" style="margin-top:12px"><label>下载地址</label><input type="text" name="download_url" value="<?= e($edit['download_url'] ?? '') ?>" placeholder="https://..."></div>
      <div class="field" style="margin-top:12px"><label>应用截图</label>
        <?php $shots = json_decode((string) ($edit['screenshots'] ?? '[]'), true); if (is_array($shots) && $shots): ?>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:7px">
            <?php foreach ($shots as $shot): ?><img src="<?= e(asset_url($shot)) ?>" style="width:58px;height:100px;object-fit:cover;border:1px solid var(--line)" alt=""><?php endforeach; ?>
          </div>
        <?php endif; ?>
        <input type="file" name="screenshots_files[]" accept="image/*" multiple>
        <textarea name="screenshots" style="min-height:70px;margin-top:7px" placeholder="每行一个图片地址"><?= e(is_array($shots) ? implode("\n", $shots) : '') ?></textarea>
        <div class="help">上传的新截图会追加到列表，App 应用详情会自动展示。</div>
      </div>
      <div class="form-actions"><button class="btn btn-primary" type="submit"><?= $edit ? '保存修改' : '创建应用' ?></button></div>
    </form>
  </div>
</div>
<?php render_footer(); ?>
