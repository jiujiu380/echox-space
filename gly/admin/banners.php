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
        db()->prepare('DELETE FROM banners WHERE id = ?')->execute([$id]);
        audit_log('delete_banner', '删除横幅 #' . $id);
        flash('横幅已删除', 'warn');
        header('Location: banners.php');
        exit;
    }
    if ($act === 'toggle' && $id > 0) {
        db()->prepare('UPDATE banners SET visible = IF(visible = 1, 0, 1) WHERE id = ?')->execute([$id]);
        flash('显示状态已切换', 'ok');
        header('Location: banners.php');
        exit;
    }
    if ($act === 'save') {
        try {
            $image = trim((string) ($_POST['image_url'] ?? ''));
            if (!empty($_FILES['image']['name'])) {
                $image = upload_image($_FILES['image']);
            }
            if ($id > 0) {
                $stmt = db()->prepare('SELECT * FROM banners WHERE id = ?');
                $stmt->execute([$id]);
                $old = $stmt->fetch();
                if ($old && $image === '') {
                    $image = (string) $old['image'];
                }
            }
            if ($image === '') {
                throw new RuntimeException('请上传横幅图片或填写图片地址');
            }
            $title = trim((string) ($_POST['title'] ?? ''));
            $subtitle = trim((string) ($_POST['subtitle'] ?? ''));
            $link = trim((string) ($_POST['link'] ?? ''));
            $showText = isset($_POST['show_text']) ? 1 : 0;
            $visible = isset($_POST['visible']) ? 1 : 0;
            $sort = (int) ($_POST['sort'] ?? 0);
            if ($id > 0) {
                db()->prepare('UPDATE banners SET image = ?, title = ?, subtitle = ?, link = ?, show_text = ?, visible = ?, sort = ? WHERE id = ?')
                    ->execute([$image, $title, $subtitle, $link, $showText, $visible, $sort, $id]);
                audit_log('update_banner', '编辑横幅 #' . $id . ' ' . $title);
                flash('横幅已更新', 'ok');
            } else {
                db()->prepare('INSERT INTO banners (image, title, subtitle, link, show_text, visible, sort) VALUES (?, ?, ?, ?, ?, ?, ?)')
                    ->execute([$image, $title, $subtitle, $link, $showText, $visible, $sort]);
                audit_log('create_banner', '新增横幅 ' . $title);
                flash('横幅已添加', 'ok');
            }
            header('Location: banners.php');
            exit;
        } catch (Throwable $e) {
            $notice = $e->getMessage();
        }
    }
}

$editId = (int) ($_GET['edit'] ?? 0);
$edit = null;
if ($editId > 0) {
    $stmt = db()->prepare('SELECT * FROM banners WHERE id = ?');
    $stmt->execute([$editId]);
    $edit = $stmt->fetch() ?: null;
}
$rows = db()->query('SELECT * FROM banners ORDER BY sort ASC, id DESC')->fetchAll();

require_once __DIR__ . '/layout.php';
render_header('首页横幅', '幻灯片的内容、顺序与跳转都由这里决定');
?>
<div class="split" style="grid-template-columns:minmax(0,1fr) 380px;align-items:start">
  <div>
    <div class="card">
      <div class="card-head"><div><h3>幻灯片列表</h3><p>共 <?= count($rows) ?> 张 · 默认 5 秒切换</p></div><a class="btn btn-primary btn-sm" href="settings.php">切换时长</a></div>
      <?php if (!$rows): ?>
        <div class="empty"><strong>还没有横幅</strong><p>在右侧上传第一张。</p></div>
      <?php endif; ?>
      <div style="display:grid;gap:12px">
        <?php foreach ($rows as $row): ?>
          <div style="display:flex;gap:13px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:10px">
            <img src="<?= e(asset_url($row['image'])) ?>" alt="" style="width:148px;height:82px;object-fit:cover;border-radius:9px;background:var(--surface-alt)">
            <div style="flex:1;min-width:0">
              <div class="cell-title"><?= e($row['title'] ?: '（无标题）') ?></div>
              <div class="cell-sub"><?= e($row['subtitle'] ?: '无副标题') ?></div>
              <div class="cell-sub" style="margin-top:4px"><?= $row['link'] !== '' ? e($row['link']) : '未设置跳转' ?> · 排序 <?= (int) $row['sort'] ?></div>
            </div>
            <div style="display:flex;flex-direction:column;gap:5px;align-items:flex-end">
              <span class="badge badge-<?= $row['visible'] ? 'ok' : 'muted' ?>"><?= $row['visible'] ? '显示中' : '已隐藏' ?></span>
              <div class="row-actions">
                <a class="btn btn-ghost btn-xs" href="banners.php?edit=<?= (int) $row['id'] ?>">编辑</a>
                <form method="post"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="toggle"><button class="btn btn-soft btn-xs"><?= $row['visible'] ? '隐藏' : '显示' ?></button></form>
                <form method="post" onsubmit="return confirm('确定删除这张横幅吗？')"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="delete"><button class="btn btn-danger btn-xs">删除</button></form>
              </div>
            </div>
          </div>
        <?php endforeach; ?>
      </div>
    </div>
    <div class="note">建议尺寸 1200 × 640（约 1.85:1）。图片上的文字由 App 叠加，若关闭「显示文字」则只展示图片。</div>
  </div>

  <div class="card" id="editor">
    <div class="card-head">
      <div><h3><?= $edit ? '编辑横幅' : '新增横幅' ?></h3><p>图片、文字与跳转</p></div>
      <?php if ($edit): ?><a class="btn btn-ghost btn-xs" href="banners.php">取消</a><?php endif; ?>
    </div>
    <?php if ($notice !== ''): ?><div class="flash flash-error" style="margin-bottom:12px"><?= e($notice) ?></div><?php endif; ?>
    <form method="post" enctype="multipart/form-data">
      <?= csrf_field() ?>
      <input type="hidden" name="act" value="save">
      <input type="hidden" name="id" value="<?= (int) ($edit['id'] ?? 0) ?>">
      <div class="field" style="margin-bottom:12px">
        <label>图片</label>
        <?php if ($edit): ?><img class="preview-img" src="<?= e(asset_url($edit['image'])) ?>" alt=""><?php endif; ?>
        <input type="file" name="image" accept="image/*">
        <input type="text" name="image_url" value="<?= e($edit['image'] ?? '') ?>" placeholder="或填写图片地址" style="margin-top:6px">
      </div>
      <div class="field" style="margin-bottom:12px"><label>标题</label><input type="text" name="title" value="<?= e($edit['title'] ?? '') ?>" placeholder="让每一次表达，都有回响"></div>
      <div class="field" style="margin-bottom:12px"><label>副标题</label><input type="text" name="subtitle" value="<?= e($edit['subtitle'] ?? '') ?>" placeholder="回声空间 3.0 · 新的广场"></div>
      <div class="field" style="margin-bottom:12px"><label>跳转链接</label><input type="text" name="link" value="<?= e($edit['link'] ?? '') ?>" placeholder="https://... 或 /vip"><div class="help">支持站内路径（以 / 开头）与第三方链接。</div></div>
      <div class="form-grid">
        <div class="field"><label>排序</label><input type="number" name="sort" value="<?= (int) ($edit['sort'] ?? 0) ?>"></div>
        <div class="field" style="display:flex;align-items:flex-end;gap:6px;padding-bottom:8px">
          <label class="check"><input type="checkbox" name="show_text" <?= ($edit['show_text'] ?? 1) ? 'checked' : '' ?>> 显示文字</label>
          <label class="check"><input type="checkbox" name="visible" <?= ($edit['visible'] ?? 1) ? 'checked' : '' ?>> 立即显示</label>
        </div>
      </div>
      <div class="form-actions"><button class="btn btn-primary" type="submit"><?= $edit ? '保存修改' : '添加横幅' ?></button></div>
    </form>
  </div>
</div>
<?php render_footer(); ?>
