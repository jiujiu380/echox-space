<?php
declare(strict_types=1);

require_once __DIR__ . '/guard.php';
require_once __DIR__ . '/layout.php';

$isAdmin = $ADMIN['role'] === 'admin';
$pending = admin_pending_list(8);

$stats = [
    'users' => (int) db()->query('SELECT COUNT(*) FROM users WHERE status = 1')->fetchColumn(),
    'posts' => (int) db()->query('SELECT COUNT(*) FROM posts WHERE status = "published"')->fetchColumn(),
    'sources' => (int) db()->query('SELECT COUNT(*) FROM sources WHERE status = "published"')->fetchColumn(),
    'apps' => (int) db()->query('SELECT COUNT(*) FROM apps WHERE status = "published"')->fetchColumn(),
    'pending' => (int) db()->query('SELECT COUNT(*) FROM posts WHERE status = "pending"')->fetchColumn()
        + (int) db()->query('SELECT COUNT(*) FROM sources WHERE status = "pending"')->fetchColumn()
        + (int) db()->query('SELECT COUNT(*) FROM apps WHERE status = "pending"')->fetchColumn(),
    'downloads' => (int) db()->query('SELECT COUNT(*) FROM downloads')->fetchColumn(),
    'coins' => (int) db()->query('SELECT COALESCE(SUM(coins), 0) FROM users')->fetchColumn(),
    'comments' => (int) db()->query('SELECT COUNT(*) FROM comments WHERE status = 1')->fetchColumn(),
];

$daily = [];
for ($i = 6; $i >= 0; $i--) {
    $daily[date('m-d', strtotime('-' . $i . ' day'))] = 0;
}
$stmt = db()->query('SELECT DATE_FORMAT(created_at, "%m-%d") AS d, COUNT(*) AS c FROM posts WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY d');
foreach ($stmt->fetchAll() as $row) {
    if (isset($daily[$row['d']])) {
        $daily[$row['d']] = (int) $row['c'];
    }
}
$maxDaily = max(1, max($daily));

$recentUsers = $isAdmin ? db()->query('SELECT * FROM users ORDER BY id DESC LIMIT 5')->fetchAll() : [];
$recentDownloads = $isAdmin ? db()->query('SELECT d.*, u.nickname FROM downloads d LEFT JOIN users u ON u.id = d.user_id ORDER BY d.id DESC LIMIT 5')->fetchAll() : [];

render_header($isAdmin ? '仪表盘' : '审核概览', date('Y 年 n 月 j 日') . ' · ' . ($isAdmin ? '欢迎回来，' . $ADMIN['username'] : '当前身份：审核员'));
?>
<?php if (!$isAdmin): ?>
  <div class="note" style="margin-bottom:16px">审核员账号仅可查看与处理审核内容，站点配置与用户管理不可见。</div>
<?php endif; ?>

<?php if ($isAdmin): ?>
<div class="stats">
  <div class="stat">
    <div class="stat-icon"><?= admin_icon('users', 17) ?></div>
    <div class="stat-value"><?= number_format($stats['users']) ?></div>
    <div class="stat-label">注册回响者</div>
    <div class="stat-trend">+ 今日持续生长</div>
  </div>
  <div class="stat">
    <div class="stat-icon" style="background:#f3efff;color:#7c5cff"><?= admin_icon('message', 17) ?></div>
    <div class="stat-value"><?= number_format($stats['posts']) ?></div>
    <div class="stat-label">已发布帖子 · <?= number_format($stats['comments']) ?> 条评论</div>
    <div class="stat-trend" style="color:#7c5cff">广场正在回响</div>
  </div>
  <div class="stat">
    <div class="stat-icon" style="background:#e7f7f1;color:#0f9f6e"><?= admin_icon('box', 17) ?></div>
    <div class="stat-value"><?= number_format($stats['sources']) ?></div>
    <div class="stat-label">源码作品 · <?= number_format($stats['apps']) ?> 个应用</div>
    <div class="stat-trend" style="color:#0f9f6e"><?= number_format($stats['downloads']) ?> 次下载</div>
  </div>
  <div class="stat">
    <div class="stat-icon" style="background:#fff5e2;color:#b7791f"><?= admin_icon('shield', 17) ?></div>
    <div class="stat-value"><?= number_format($stats['pending']) ?></div>
    <div class="stat-label">待审核内容</div>
    <div class="stat-trend" style="color:#b7791f"><?= $stats['pending'] ? '需要你处理' : '队列已清空' ?></div>
  </div>
</div>
<?php else: ?>
<div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr))">
  <div class="stat">
    <div class="stat-icon" style="background:#fff5e2;color:#b7791f"><?= admin_icon('shield', 17) ?></div>
    <div class="stat-value"><?= number_format($stats['pending']) ?></div>
    <div class="stat-label">待审核内容</div>
    <div class="stat-trend" style="color:#b7791f"><?= $stats['pending'] ? '需要你处理' : '队列已清空' ?></div>
  </div>
  <div class="stat">
    <div class="stat-icon"><?= admin_icon('check', 17) ?></div>
    <div class="stat-value"><?= number_format($stats['posts'] + $stats['sources']) ?></div>
    <div class="stat-label">已通过内容</div>
    <div class="stat-trend">感谢你的认真</div>
  </div>
</div>
<?php endif; ?>

<div class="split" style="margin-top:16px">
  <div>
    <div class="card">
      <div class="card-head">
        <div><h3>待审核队列</h3><p>按照提交时间排序，先到先审</p></div>
        <a class="link" href="audit.php">全部 <?= number_format($stats['pending']) ?> <?= admin_icon('external', 12) ?></a>
      </div>
      <?php if ($pending): ?>
        <div class="list">
          <?php foreach ($pending as $item): ?>
            <div class="list-item">
              <span class="badge badge-<?= $item['type'] === 'post' ? 'brand' : ($item['type'] === 'source' ? 'gold' : 'ok') ?>" style="margin-top:2px"><?= $item['type'] === 'post' ? '帖子' : ($item['type'] === 'source' ? '源码' : '应用') ?></span>
              <div style="flex:1;min-width:0">
                <strong><?= e($item['title']) ?></strong>
                <small><?= e($item['author']['name']) ?> · <?= e(date('m-d H:i', strtotime($item['created_at']))) ?> · <?= e(mb_substr($item['excerpt'], 0, 52)) ?></small>
              </div>
              <a class="btn btn-soft btn-xs" href="audit.php?type=<?= e($item['type']) ?>">去审核</a>
            </div>
          <?php endforeach; ?>
        </div>
      <?php else: ?>
        <div class="empty"><?= admin_icon('check', 26) ?><strong>审核队列已清空</strong><p>所有内容都已处理完毕，辛苦啦。</p></div>
      <?php endif; ?>
    </div>

    <?php if ($isAdmin): ?>
    <div class="card">
      <div class="card-head">
        <div><h3>最近 7 天发帖</h3><p>看看社区正在怎样呼吸</p></div>
        <span class="badge badge-brand"><?= array_sum($daily) ?> 条</span>
      </div>
      <div class="bars">
        <?php foreach ($daily as $count): ?>
          <div class="bar" style="height:<?= max(3, (int) round($count / $maxDaily * 100)) ?>%" title="<?= $count ?> 条"></div>
        <?php endforeach; ?>
      </div>
      <div class="bar-labels">
        <?php foreach (array_keys($daily) as $label): ?><span><?= e($label) ?></span><?php endforeach; ?>
      </div>
    </div>
    <?php endif; ?>
  </div>

  <div>
    <div class="card">
      <div class="card-head"><div><h3>快捷操作</h3><p>常用的几个入口</p></div></div>
      <div style="display:grid;gap:8px">
        <a class="nav-item" style="background:var(--surface-alt);color:var(--ink);box-shadow:none" href="audit.php"><?= admin_icon('shield', 16) ?> 审核队列 <span style="margin-left:auto" class="badge badge-warn"><?= $stats['pending'] ?></span></a>
        <?php if ($isAdmin): ?>
          <a class="nav-item" style="background:var(--surface-alt);color:var(--ink);box-shadow:none" href="banners.php"><?= admin_icon('image', 16) ?> 更换首页横幅</a>
          <a class="nav-item" style="background:var(--surface-alt);color:var(--ink);box-shadow:none" href="quick-buttons.php"><?= admin_icon('layout', 16) ?> 编辑快捷按钮</a>
          <a class="nav-item" style="background:var(--surface-alt);color:var(--ink);box-shadow:none" href="notices.php"><?= admin_icon('megaphone', 16) ?> 发布公告</a>
          <a class="nav-item" style="background:var(--surface-alt);color:var(--ink);box-shadow:none" href="redeem.php"><?= admin_icon('gift', 16) ?> 生成卡密</a>
        <?php endif; ?>
      </div>
    </div>

    <?php if ($isAdmin): ?>
    <div class="card">
      <div class="card-head"><div><h3>最近加入</h3><p>新的回响者</p></div><a class="link" href="users.php">用户管理 <?= admin_icon('external', 12) ?></a></div>
      <?php if ($recentUsers): ?>
        <div class="list">
          <?php foreach ($recentUsers as $row): ?>
            <div class="list-item" style="align-items:center">
              <span class="avatar-sm" style="width:30px;height:30px;font-size:11px"><?= e(mb_substr((string) $row['nickname'], 0, 1)) ?></span>
              <div style="flex:1"><strong><?= e($row['nickname']) ?></strong><small>UID <?= e($row['uid']) ?> · <?= e(role_title((string) $row['role'])) ?></small></div>
              <span class="small muted"><?= e(date('m-d', strtotime((string) $row['created_at']))) ?></span>
            </div>
          <?php endforeach; ?>
        </div>
      <?php else: ?>
        <div class="empty"><p>还没有用户</p></div>
      <?php endif; ?>
    </div>

    <div class="card">
      <div class="card-head"><div><h3>社区资产</h3><p>回声币与下载</p></div></div>
      <div class="kv"><span>流通中的回声币</span><strong><?= number_format($stats['coins']) ?></strong></div>
      <div class="kv"><span>累计下载</span><strong><?= number_format($stats['downloads']) ?></strong></div>
      <div class="kv"><span>评论总数</span><strong><?= number_format($stats['comments']) ?></strong></div>
    </div>
    <?php endif; ?>
  </div>
</div>
<?php render_footer(); ?>
