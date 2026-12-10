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
        db()->prepare('DELETE FROM quick_buttons WHERE id = ?')->execute([$id]);
        audit_log('delete_button', '删除快捷按钮 #' . $id);
        flash('快捷按钮已删除', 'warn');
        header('Location: quick-buttons.php');
        exit;
    }
    if ($act === 'toggle' && $id > 0) {
        db()->prepare('UPDATE quick_buttons SET visible = IF(visible = 1, 0, 1) WHERE id = ?')->execute([$id]);
        flash('显示状态已切换', 'ok');
        header('Location: quick-buttons.php');
        exit;
    }
    if ($act === 'save') {
        $label = trim((string) ($_POST['label'] ?? ''));
        $icon = trim((string) ($_POST['icon'] ?? 'radio'));
        $link = trim((string) ($_POST['link'] ?? ''));
        $size = max(10, min(16, (int) ($_POST['text_size'] ?? 12)));
        $tint = trim((string) ($_POST['tint'] ?? '#2E8BFF'));
        $sort = (int) ($_POST['sort'] ?? 0);
        $visible = isset($_POST['visible']) ? 1 : 0;
        if ($label === '') {
            $notice = '请填写按钮文字';
        } else {
            if ($id > 0) {
                db()->prepare('UPDATE quick_buttons SET label = ?, icon = ?, link = ?, text_size = ?, tint = ?, sort = ?, visible = ? WHERE id = ?')
                    ->execute([$label, $icon, $link, $size, $tint, $sort, $visible, $id]);
                audit_log('update_button', '编辑快捷按钮 #' . $id . ' ' . $label);
                flash('快捷按钮已更新', 'ok');
            } else {
                db()->prepare('INSERT INTO quick_buttons (label, icon, link, text_size, tint, sort, visible) VALUES (?, ?, ?, ?, ?, ?, ?)')
                    ->execute([$label, $icon, $link, $size, $tint, $sort, $visible]);
                audit_log('create_button', '新增快捷按钮 ' . $label);
                flash('快捷按钮已添加', 'ok');
            }
            header('Location: quick-buttons.php');
            exit;
        }
    }
}

$editId = (int) ($_GET['edit'] ?? 0);
$edit = null;
if ($editId > 0) {
    $stmt = db()->prepare('SELECT * FROM quick_buttons WHERE id = ?');
    $stmt->execute([$editId]);
    $edit = $stmt->fetch() ?: null;
}
$rows = db()->query('SELECT * FROM quick_buttons ORDER BY sort ASC, id ASC')->fetchAll();

require_once __DIR__ . '/layout.php';
render_header('快捷按钮', '首页横幅下方的四个方形入口');
?>
<div class="split" style="grid-template-columns:minmax(0,1fr) 380px;align-items:start">
  <div class="card">
    <div class="card-head"><div><h3>按钮列表</h3><p>文字、图标、链接与字号都可以单独设置</p></div><span class="badge badge-brand"><?= count(array_filter($rows, static fn ($r) => (int) $r['visible'] === 1)) ?> 个显示中</span></div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>按钮</th><th>图标</th><th>跳转</th><th>字号</th><th>排序</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
        <?php if (!$rows): ?><tr><td colspan="7"><div class="empty"><strong>还没有快捷按钮</strong><p>在右侧添加一个。</p></div></td></tr><?php endif; ?>
        <?php foreach ($rows as $row): ?>
          <tr>
            <td><span class="badge" style="background:<?= e($row['tint']) ?>18;color:<?= e($row['tint']) ?>;font-size:11px;padding:7px 10px"><?= e($row['label']) ?></span></td>
            <td><span class="code"><?= e($row['icon']) ?></span></td>
            <td><span class="small muted truncate"><?= $row['link'] !== '' ? e($row['link']) : '—' ?></span></td>
            <td><span class="small muted"><?= (int) $row['text_size'] ?>px</span></td>
            <td><span class="small muted"><?= (int) $row['sort'] ?></span></td>
            <td><span class="badge badge-<?= $row['visible'] ? 'ok' : 'muted' ?>"><?= $row['visible'] ? '显示' : '隐藏' ?></span></td>
            <td>
              <div class="row-actions">
                <a class="btn btn-ghost btn-xs" href="quick-buttons.php?edit=<?= (int) $row['id'] ?>">编辑</a>
                <form method="post"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="toggle"><button class="btn btn-soft btn-xs"><?= $row['visible'] ? '隐藏' : '显示' ?></button></form>
                <form method="post" onsubmit="return confirm('确定删除这个按钮吗？')"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $row['id'] ?>"><input type="hidden" name="act" value="delete"><button class="btn btn-danger btn-xs">删除</button></form>
              </div>
            </td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    </div>
    <div class="note" style="margin-top:14px">图标名称使用 Ionicons，例如 radio、cube、grid、calendar、gift、star、heart。App 会实时同步这些修改。</div>
  </div>

  <div class="card" id="editor">
    <div class="card-head">
      <div><h3><?= $edit ? '编辑按钮' : '新增按钮' ?></h3><p>首页四个方形入口之一</p></div>
      <?php if ($edit): ?><a class="btn btn-ghost btn-xs" href="quick-buttons.php">取消</a><?php endif; ?>
    </div>
    <?php if ($notice !== ''): ?><div class="flash flash-error" style="margin-bottom:12px"><?= e($notice) ?></div><?php endif; ?>
    <form method="post">
      <?= csrf_field() ?>
      <input type="hidden" name="act" value="save">
      <input type="hidden" name="id" value="<?= (int) ($edit['id'] ?? 0) ?>">
      <div class="field" style="margin-bottom:12px"><label>按钮文字</label><input type="text" name="label" value="<?= e($edit['label'] ?? '') ?>" maxlength="20" required></div>
      <div class="field" style="margin-bottom:12px"><label>Ionicons 图标名</label><input type="text" name="icon" value="<?= e($edit['icon'] ?? 'radio') ?>" placeholder="radio"><div class="help">可在 Ionicons 官网查找名称，如 cube、grid、calendar。</div></div>
      <div class="field" style="margin-bottom:12px"><label>跳转链接</label><input type="text" name="link" value="<?= e($edit['link'] ?? '') ?>" placeholder="/resources 或 https://..."></div>
      <div class="form-grid">
        <div class="field"><label>文字大小</label><input type="number" name="text_size" min="10" max="16" value="<?= (int) ($edit['text_size'] ?? 12) ?>"></div>
        <div class="field"><label>主题色</label><input type="color" name="tint" value="<?= e($edit['tint'] ?? '#2E8BFF') ?>"></div>
        <div class="field"><label>排序</label><input type="number" name="sort" value="<?= (int) ($edit['sort'] ?? 0) ?>"></div>
        <div class="field" style="display:flex;align-items:flex-end;padding-bottom:9px"><label class="check"><input type="checkbox" name="visible" <?= ($edit['visible'] ?? 1) ? 'checked' : '' ?>> 立即显示</label></div>
      </div>
      <div class="form-actions"><button class="btn btn-primary" type="submit"><?= $edit ? '保存修改' : '添加按钮' ?></button></div>
    </form>
  </div>
</div>
<?php render_footer(); ?>
