<?php
declare(strict_types=1);

function admin_icon(string $name, int $size = 18): string
{
    $paths = [
        'home' => '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
        'shield' => '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
        'file' => '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
        'box' => '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.3 7L12 12l8.7-5M12 22V12"/>',
        'grid' => '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
        'image' => '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
        'layout' => '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
        'users' => '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
        'gift' => '<rect x="2" y="7" width="20" height="5" rx="1"/><path d="M4 12v9h16v-9M12 7v14M12 7c-2 0-4-1-4-3a2 2 0 0 1 4 0c0 2 0 3 0 3zM12 7c2 0 4-1 4-3a2 2 0 0 0-4 0c0 2 0 3 0 3z"/>',
        'megaphone' => '<path d="M3 11l18-7-4 16-5-6-9-3z"/><path d="M11 14l-2 7"/>',
        'message' => '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.9-.8L3 21l1.7-4.6A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/>',
        'settings' => '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
        'ticket' => '<path d="M3 9a2 2 0 0 0 2-2 2 2 0 0 1 2-2h10a2 2 0 0 1 2 2 2 2 0 0 0 2 2v6a2 2 0 0 0-2 2 2 2 0 0 1-2 2H7a2 2 0 0 1-2-2 2 2 0 0 0-2-2z"/><path d="M13 5v14"/>',
        'logout' => '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
        'plus' => '<path d="M12 5v14M5 12h14"/>',
        'check' => '<path d="M20 6L9 17l-5-5"/>',
        'x' => '<path d="M18 6L6 18M6 6l12 12"/>',
        'edit' => '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/>',
        'trash' => '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
        'search' => '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
        'external' => '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14L21 3"/>',
        'eye' => '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
        'trend' => '<path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
        'coin' => '<circle cx="12" cy="12" r="9"/><path d="M9 9h6M9 12h6M12 9v7"/>',
        'star' => '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
        'menu' => '<path d="M3 12h18M3 6h18M3 18h18"/>',
    ];
    $path = $paths[$name] ?? $paths['file'];
    return '<svg class="i" width="' . $size . '" height="' . $size . '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' . $path . '</svg>';
}

function admin_nav(): array
{
    return [
        ['group' => '概览', 'items' => [
            ['index.php', '仪表盘', 'home'],
            ['audit.php', '审核队列', 'shield'],
        ]],
        ['group' => '内容', 'items' => [
            ['posts.php', '帖子管理', 'message'],
            ['comments.php', '评论管理', 'message'],
            ['boards.php', '板块管理', 'file'],
            ['sources.php', '源码空间', 'box'],
            ['apps.php', '应用市场', 'grid'],
        ]],
        ['group' => '站点', 'items' => [
            ['banners.php', '首页横幅', 'image'],
            ['quick-buttons.php', '快捷按钮', 'layout'],
            ['notices.php', '公告通知', 'megaphone'],
        ]],
        ['group' => '社区', 'items' => [
            ['vip-plans.php', '会员套餐', 'star'],
            ['users.php', '用户管理', 'users'],
            ['redeem.php', '卡密兑换', 'gift'],
            ['tickets.php', '工单反馈', 'ticket'],
        ]],
        ['group' => '系统', 'items' => [
            ['settings.php', '站点设置', 'settings'],
            ['admins.php', '管理员', 'shield'],
        ]],
    ];
}

function render_header(string $title, string $subtitle = ''): void
{
    global $ADMIN;
    $page = basename($_SERVER['PHP_SELF'] ?? 'index.php');
    $nav = admin_nav();
    $isReviewer = ($ADMIN['role'] ?? 'admin') === 'reviewer';
    $siteName = setting('site_name', '回声空间');
    $logo = is_file(GLY_ROOT . '/assets/logo-dark.png') ? '../assets/logo-dark.png' : '';
    ?>
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title><?= e($title) ?> · <?= e($siteName) ?> 管理后台</title>
<link rel="stylesheet" href="assets/admin.css?v=1">
</head>
<body>
<div class="shell">
  <aside class="sidebar">
    <a class="brand" href="index.php">
      <?php if ($logo): ?><img src="<?= e($logo) ?>" alt="<?= e($siteName) ?>"><?php else: ?><strong><?= e($siteName) ?></strong><?php endif; ?>
      <span class="brand-tag">ADMIN</span>
    </a>
    <div class="sidebar-site">
      <span class="dot"></span>
      <div>
        <strong><?= e($siteName) ?></strong>
        <small>让每一次表达都有回响</small>
      </div>
    </div>
    <nav class="nav">
      <?php foreach ($nav as $group): ?>
        <?php
        $visible = false;
        foreach ($group['items'] as $item) {
            if (!$isReviewer || $item[0] === 'index.php' || $item[0] === 'audit.php') {
                $visible = true;
            }
        }
        if (!$visible) {
            continue;
        }
        ?>
        <div class="nav-group"><?= e($group['group']) ?></div>
        <?php foreach ($group['items'] as $item): ?>
          <?php if ($isReviewer && !in_array($item[0], ['index.php', 'audit.php'], true)) { continue; } ?>
          <a class="nav-item <?= $page === $item[0] ? 'active' : '' ?>" href="<?= e($item[0]) ?>">
            <?= admin_icon($item[2], 17) ?>
            <span><?= e($item[1]) ?></span>
          </a>
        <?php endforeach; ?>
      <?php endforeach; ?>
    </nav>
    <div class="sidebar-foot">
      <a href="logout.php"><?= admin_icon('logout', 16) ?> 退出登录</a>
      <small>v1.0 · PHP <?= PHP_VERSION ?></small>
    </div>
  </aside>

  <main class="main">
    <header class="topbar">
      <div class="topbar-title">
        <button type="button" class="icon-btn menu-btn" data-menu><?= admin_icon('menu', 18) ?></button>
        <div>
          <h1><?= e($title) ?></h1>
          <?php if ($subtitle !== ''): ?><p><?= e($subtitle) ?></p><?php endif; ?>
        </div>
      </div>
      <div class="topbar-actions">
        <a class="btn btn-ghost btn-sm" href="<?= e(base_url()) ?>" target="_blank" rel="noopener"><?= admin_icon('external', 14) ?> 查看前台</a>
        <div class="who">
          <span class="avatar-sm"><?= e(mb_substr((string) $ADMIN['username'], 0, 1)) ?></span>
          <div><strong><?= e($ADMIN['username']) ?></strong><small><?= $ADMIN['role'] === 'admin' ? '管理员' : '审核员' ?></small></div>
        </div>
      </div>
    </header>
    <div class="content">
      <?php foreach (take_flash() as $item): ?>
        <div class="flash flash-<?= e($item['type']) ?>">
          <?= admin_icon($item['type'] === 'ok' ? 'check' : 'x', 16) ?>
          <span><?= e($item['message']) ?></span>
        </div>
      <?php endforeach; ?>
<?php
}

function render_footer(): void
{
    ?>
    </div>
    <footer class="admin-footer">回声空间 ECHO SPACE · 管理后台</footer>
  </main>
</div>
<script src="assets/admin.js?v=1"></script>
</body>
</html>
<?php
}

function render_pager(int $page, int $pages): void
{
    if ($pages < 2) {
        return;
    }
    echo '<div class="pager">';
    if ($page > 1) {
        echo '<a href="' . e(qs(['page' => $page - 1])) . '">上一页</a>';
    } else {
        echo '<span class="disabled">上一页</span>';
    }
    $start = max(1, $page - 2);
    $end = min($pages, $page + 2);
    if ($start > 1) {
        echo '<a href="' . e(qs(['page' => 1])) . '">1</a>';
        if ($start > 2) echo '<span class="disabled">…</span>';
    }
    for ($i = $start; $i <= $end; $i++) {
        echo $i === $page ? '<span class="active">' . $i . '</span>' : '<a href="' . e(qs(['page' => $i])) . '">' . $i . '</a>';
    }
    if ($end < $pages) {
        if ($end < $pages - 1) echo '<span class="disabled">…</span>';
        echo '<a href="' . e(qs(['page' => $pages])) . '">' . $pages . '</a>';
    }
    if ($page < $pages) {
        echo '<a href="' . e(qs(['page' => $page + 1])) . '">下一页</a>';
    } else {
        echo '<span class="disabled">下一页</span>';
    }
    echo '</div>';
}

function status_badge(string $status): string
{
    $map = [
        'published' => ['已发布', 'ok'],
        'pending' => ['待审核', 'warn'],
        'rejected' => ['已驳回', 'bad'],
        'open' => ['待处理', 'warn'],
        'replied' => ['已回复', 'ok'],
        'closed' => ['已关闭', 'muted'],
        'paid' => ['已支付', 'ok'],
    ];
    [$label, $tone] = $map[$status] ?? [$status, 'muted'];
    return '<span class="badge badge-' . $tone . '">' . e($label) . '</span>';
}
