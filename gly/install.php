<?php
declare(strict_types=1);

$configFile = __DIR__ . '/config.php';
$installed = is_file($configFile);
$errors = [];
$success = false;
$adminUser = '';

if (!$installed && ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $dbHost = trim((string) ($_POST['db_host'] ?? '127.0.0.1'));
    $dbPort = (int) ($_POST['db_port'] ?? 3306);
    $dbName = trim((string) ($_POST['db_name'] ?? 'echox'));
    $dbUser = trim((string) ($_POST['db_user'] ?? 'root'));
    $dbPass = (string) ($_POST['db_pass'] ?? '');
    $siteName = trim((string) ($_POST['site_name'] ?? '回声空间'));
    $siteUrl = rtrim(trim((string) ($_POST['site_url'] ?? '')), '/');
    $adminUser = trim((string) ($_POST['admin_user'] ?? 'admin'));
    $adminEmail = trim((string) ($_POST['admin_email'] ?? ''));
    $adminPass = (string) ($_POST['admin_pass'] ?? '');
    $adminPass2 = (string) ($_POST['admin_pass2'] ?? '');
    $adminKey = trim((string) ($_POST['admin_key'] ?? ''));

    if ($dbHost === '') $errors[] = '请填写数据库地址';
    if (!preg_match('/^[A-Za-z0-9_]+$/', $dbName)) $errors[] = '数据库名只能包含字母、数字与下划线';
    if ($dbUser === '') $errors[] = '请填写数据库用户名';
    if ($siteUrl === '' || !preg_match('#^https?://#i', $siteUrl)) $errors[] = '站点地址需要以 http:// 或 https:// 开头';
    if ($adminUser === '') $errors[] = '请填写后台管理员用户名';
    if (!filter_var($adminEmail, FILTER_VALIDATE_EMAIL)) $errors[] = '请填写有效的管理员邮箱';
    if (strlen($adminPass) < 8) $errors[] = '管理员密码至少 8 位';
    if ($adminPass !== $adminPass2) $errors[] = '两次输入的管理员密码不一致';
    if (strlen($adminKey) < 6) $errors[] = '管理密钥至少 6 位（App 管理中心会用到）';

    if (!$errors) {
        try {
            $serverDsn = 'mysql:host=' . $dbHost . ';port=' . $dbPort . ';charset=utf8mb4';
            $pdo = new PDO($serverDsn, $dbUser, $dbPass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            ]);
            $pdo->exec('CREATE DATABASE IF NOT EXISTS ' . $dbName . ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
            $pdo->exec('USE ' . $dbName);

            $sql = file_get_contents(__DIR__ . '/schema.sql');
            if ($sql === false) {
                throw new RuntimeException('schema.sql 读取失败');
            }
            foreach (preg_split('/;\s*\n/', $sql) as $statement) {
                $statement = trim($statement);
                if ($statement !== '' && !str_starts_with($statement, '--')) {
                    $pdo->exec($statement);
                }
            }

            $now = date('Y-m-d H:i:s');
            $hash = password_hash($adminPass, PASSWORD_DEFAULT);
            $keyHash = password_hash($adminKey, PASSWORD_DEFAULT);

            $stmt = $pdo->prepare('INSERT INTO admin_users (username, password_hash, email, role, created_at) VALUES (?, ?, ?, ?, ?)');
            $stmt->execute([$adminUser, $hash, $adminEmail, 'admin', $now]);

            $uid = (string) random_int(10000000, 99999999);
            $invite = strtoupper(substr(bin2hex(random_bytes(6)), 0, 8));
            $stmt = $pdo->prepare('INSERT INTO users (uid, nickname, email, password_hash, level, role, title, invite_code, created_at) VALUES (?, ?, ?, ?, 9, ?, ?, ?, ?)');
            $stmt->execute([$uid, '站长', $adminEmail, $hash, 'admin', '管理员', $invite, $now]);
            $adminId = (int) $pdo->lastInsertId();

            $settings = [
                'site_name' => $siteName,
                'slogan' => '让每一次表达，都有回响',
                'banner_visible' => '1',
                'banner_interval' => '5',
                'quick_text_size' => '12',
                'vip_price_text' => '39.9',
                'customer_service' => '回声空间小助手',
                'service_link' => $siteUrl . '/support',
                'mail_from' => 'no-reply@' . (parse_url($siteUrl, PHP_URL_HOST) ?: 'localhost'),
                'email_debug' => '0',
                'admin_key_hash' => $keyHash,
                'checkin_reward' => '5',
                'checkin_bonus' => '20',
                'invite_reward' => '50',
                'invitee_reward' => '20',
                'ip_api_enabled' => '1',
                'ip_api_url' => 'https://ipapi.co/{ip}/region/',
                'withdraw_rate' => '0.01',
                'redeem_tips' => json_encode([
                    '每个兑换码仅可使用一次，兑换后不可撤销。',
                    '请在有效期内完成兑换，过期卡密将自动失效。',
                    '如遇兑换异常，请保留兑换凭证并联系客服。',
                    '禁止通过非官方渠道购买或倒卖卡密。',
                ], JSON_UNESCAPED_UNICODE),
            ];
            $stmt = $pdo->prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)');
            foreach ($settings as $k => $v) {
                $stmt->execute([$k, $v]);
            }

            $boards = [
                ['回声广场', 'square', '想到什么就说什么'],
                ['设计随笔', 'design', '关于界面、体验与审美'],
                ['源码空间', 'source', '作品、源码与技术分享'],
                ['产品反馈', 'feedback', '一起把回声空间做得更好'],
                ['生活切片', 'life', '日常里值得留下的瞬间'],
            ];
            $stmt = $pdo->prepare('INSERT INTO boards (name, slug, description, sort) VALUES (?, ?, ?, ?)');
            foreach ($boards as $i => $board) {
                $stmt->execute([$board[0], $board[1], $board[2], $i]);
            }

            $stmt = $pdo->prepare('INSERT INTO vip_plans (name, price, origin_price, days, badge, popular, sort, active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)');
            $stmt->execute(['月度会员', 12.00, null, 30, '轻量体验', 0, 1]);
            $stmt->execute(['季度会员', 28.00, 40.00, 90, '省 12 元', 0, 2]);
            $stmt->execute(['年度会员', 39.90, 144.00, 365, '最受欢迎', 1, 3]);

            $stmt = $pdo->prepare('INSERT INTO banners (image, title, subtitle, link, show_text, visible, sort) VALUES (?, ?, ?, ?, ?, 1, ?)');
            $stmt->execute(['assets/banners/banner-1.png', '让每一次表达，都有回响', '回声空间 3.0 · 新的广场，新的相遇', $siteUrl . '/announcement', 1, 1]);
            $stmt->execute(['assets/banners/banner-2.png', '源码空间开放投稿', '分享你的作品，被更多人看见', $siteUrl . '/sources', 1, 2]);
            $stmt->execute(['assets/banners/banner-3.png', '年度会员 39.9 元', '解锁专属配色与完整权益', $siteUrl . '/vip', 1, 3]);

            $stmt = $pdo->prepare('INSERT INTO quick_buttons (label, icon, link, text_size, tint, sort, visible) VALUES (?, ?, ?, ?, ?, ?, 1)');
            $stmt->execute(['回声空间', 'radio', $siteUrl . '/about', 12, '#2E8BFF', 1]);
            $stmt->execute(['源码空间', 'cube', '/resources', 12, '#7C5CFF', 2]);
            $stmt->execute(['应用市场', 'grid', '/resources?tab=apps', 12, '#12A47A', 3]);
            $stmt->execute(['每日签到', 'calendar', '/checkin', 12, '#E08A2E', 4]);

            $welcome = "欢迎来到回声空间。\n\n这里是一个安静的地方：你可以分享作品、写下想法，也可以只是看看别人今天在做什么。\n\n我们相信，认真表达的东西，总会被另一个人听见。";
            $stmt = $pdo->prepare('INSERT INTO posts (user_id, board_id, content, status, ip_province, created_at) VALUES (?, 1, ?, ?, ?, ?)');
            $stmt->execute([$adminId, $welcome, 'published', '本机', $now]);

            $stmt = $pdo->prepare('INSERT INTO notifications (user_id, kind, title, body, is_read) VALUES (0, ?, ?, ?, 0)');
            $stmt->execute(['notice', '欢迎来到回声空间', '新的广场已经准备好，去发布第一条属于你的回声吧。']);

            $config = [
                'db' => [
                    'host' => $dbHost,
                    'port' => $dbPort,
                    'name' => $dbName,
                    'user' => $dbUser,
                    'pass' => $dbPass,
                ],
                'app_url' => $siteUrl,
                'timezone' => 'Asia/Shanghai',
                'debug' => false,
                'mail' => [
                    'from' => $settings['mail_from'],
                    'name' => $siteName,
                ],
            ];
            $content = "<?php\n// 回声空间 · 站点配置（安装时自动生成，请勿泄露）\nreturn " . var_export($config, true) . ";\n";
            if (file_put_contents($configFile, $content) === false) {
                throw new RuntimeException('config.php 写入失败，请检查目录权限');
            }
            @file_put_contents(__DIR__ . '/install.lock', date('c'));
            $success = true;
        } catch (Throwable $e) {
            $errors[] = '安装失败：' . $e->getMessage();
        }
    }
}

$detected = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . rtrim(dirname($_SERVER['PHP_SELF'] ?? '/install.php'), '/\\');
$extensions = [
    'PDO MySQL' => extension_loaded('pdo_mysql'),
    'mbstring' => extension_loaded('mbstring'),
    'GD 图像' => extension_loaded('gd'),
    'fileinfo' => extension_loaded('fileinfo'),
];
?>
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>安装回声空间 · 管理后台</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;background:radial-gradient(900px 500px at 90% 0%,rgba(46,139,255,.18),transparent 60%),linear-gradient(160deg,#07111d,#0b1a2e 55%,#0d2036);color:#eaf2ff;padding:44px 22px}
a{color:#8fc1ff}
.wrap{max-width:1040px;margin:0 auto}
.brand{display:flex;align-items:center;gap:12px;margin-bottom:26px}
.brand img{height:32px}
.brand span{font-size:10px;letter-spacing:2px;color:rgba(201,215,234,.45);border:1px solid rgba(255,255,255,.12);padding:3px 7px;border-radius:4px}
.hero{display:flex;justify-content:space-between;gap:24px;align-items:flex-end;margin-bottom:26px}
h1{font-size:30px;margin:0 0 8px;letter-spacing:-.6px}
.hero p{margin:0;font-size:12px;line-height:1.8;color:rgba(214,231,252,.55);max-width:540px}
.exts{display:flex;gap:8px;flex-wrap:wrap}
.ext{font-size:10px;padding:5px 9px;border-radius:20px;border:1px solid rgba(255,255,255,.1);color:rgba(214,231,252,.6)}
.ext.ok{background:rgba(58,214,162,.09);border-color:rgba(58,214,162,.2);color:#7fe3bd}
.ext.bad{background:rgba(255,107,110,.08);border-color:rgba(255,107,110,.22);color:#ff9a9c}
.panel{background:rgba(255,255,255,.975);border-radius:22px;padding:30px;color:#0b1524;box-shadow:0 30px 80px rgba(0,0,0,.35)}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.full{grid-column:1/-1}
h2{font-size:15px;margin:0 0 14px;display:flex;align-items:center;gap:8px}
h2:before{content:"";width:3px;height:14px;border-radius:2px;background:#2e8bff}
label{display:block;font-size:10.5px;color:#5b6b81;margin-bottom:6px}
input{width:100%;height:42px;border:1px solid #e7ecf4;border-radius:10px;padding:0 12px;font-size:12.5px;color:#0b1524;outline:none;background:#fff}
input:focus{border-color:#2e8bff;box-shadow:0 0 0 3px rgba(46,139,255,.12)}
.help{font-size:9.5px;color:#8c9aae;margin-top:4px;line-height:1.6}
.section{margin-top:22px;padding-top:20px;border-top:1px solid #e7ecf4}
.errors{background:#fdecec;color:#b02a2e;border:1px solid #f7d2d2;border-radius:12px;padding:12px 14px;margin-bottom:18px;font-size:11px;line-height:1.7}
.errors ul{margin:0;padding-left:16px}
.btn{width:100%;height:48px;border:0;border-radius:12px;background:linear-gradient(135deg,#3d97ff,#0f62d6);color:#fff;font-size:14px;font-weight:600;cursor:pointer;margin-top:22px;box-shadow:0 12px 24px rgba(46,139,255,.26)}
.note{background:#eaf2ff;border:1px solid #d8e6ff;color:#24548f;font-size:10.5px;line-height:1.7;padding:12px 14px;border-radius:10px;margin-top:16px}
.success{text-align:center;padding:20px 14px}
.success .tick{width:62px;height:62px;border-radius:50%;background:#e7f7f1;color:#0f9f6e;display:grid;place-items:center;font-size:28px;margin:0 auto 16px}
.success h2{justify-content:center;font-size:22px}.success h2:before{display:none}
.cred{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:18px 0;text-align:left}
.cred div{background:#f7f9fd;border:1px solid #e7ecf4;border-radius:10px;padding:11px 13px;font-size:11px}
.cred span{display:block;color:#8c9aae;font-size:9.5px;margin-bottom:3px}
.warn{background:#fff5e2;border:1px solid #f3e3c3;color:#8a5b11;font-size:10.5px;line-height:1.7;padding:12px 14px;border-radius:10px;text-align:left;margin-top:14px}
@media(max-width:760px){.grid{grid-template-columns:1fr}.hero{flex-direction:column;align-items:flex-start}.panel{padding:22px}}
</style>
</head>
<body>
<div class="wrap">
  <div class="brand"><img src="assets/logo-dark.png" alt="EchoX"><span>INSTALLER</span></div>
  <div class="hero">
    <div>
      <h1><?= $installed ? '回声空间已经安装' : '安装回声空间管理后台' ?></h1>
      <p>PHP + MySQL 一体化的论坛服务端：App 接口、内容审核、会员与卡密都在这里。</p>
    </div>
    <div class="exts">
      <?php foreach ($extensions as $name => $ok): ?>
        <span class="ext <?= $ok ? 'ok' : 'bad' ?>"><?= $ok ? '✓' : '✕' ?> <?= htmlspecialchars($name) ?></span>
      <?php endforeach; ?>
    </div>
  </div>

  <div class="panel">
    <?php if ($installed): ?>
      <div class="success">
        <div class="tick">✓</div>
        <h2>安装程序已完成</h2>
        <p class="help">config.php 已存在。为了安全，请删除服务器上的 install.php。</p>
        <p style="margin-top:18px"><a href="admin/login.php" style="display:inline-block;padding:12px 22px;border-radius:10px;background:#0b1524;color:#fff;text-decoration:none;font-size:13px">进入管理后台</a></p>
      </div>
    <?php elseif ($success): ?>
      <div class="success">
        <div class="tick">✓</div>
        <h2>安装成功</h2>
        <p class="help">数据库与默认内容已创建。App 的「设置 → 服务器」填写下面的站点地址即可连接。</p>
        <div class="cred">
          <div><span>管理后台</span><a href="admin/login.php"><?= htmlspecialchars($siteUrl) ?>/admin/</a></div>
          <div><span>App 接口地址</span><?= htmlspecialchars($siteUrl) ?>/api/</div>
          <div><span>后台账号</span><?= htmlspecialchars($adminUser) ?></div>
          <div><span>后台密码</span>安装时设置的管理员密码</div>
          <div><span>App 管理员账号</span><?= htmlspecialchars($adminEmail) ?></div>
          <div><span>App 管理员密码</span>与后台密码相同</div>
        </div>
        <div class="warn">
          安全提示：立即删除 <strong>install.php</strong>；登录后台后到「站点设置」修改管理密钥与应用内管理密码；首次登录 App 请使用管理员邮箱，可在「用户管理」中修改身份与密码。
        </div>
        <p style="margin-top:18px"><a href="admin/login.php" style="display:inline-block;padding:12px 22px;border-radius:10px;background:#0b1524;color:#fff;text-decoration:none;font-size:13px">进入管理后台</a></p>
      </div>
    <?php else: ?>
      <?php if ($errors): ?>
        <div class="errors"><ul><?php foreach ($errors as $error): ?><li><?= htmlspecialchars($error) ?></li><?php endforeach; ?></ul></div>
      <?php endif; ?>
      <form method="post" autocomplete="off">
        <h2>数据库</h2>
        <div class="grid">
          <div><label>数据库地址</label><input type="text" name="db_host" value="<?= htmlspecialchars($_POST['db_host'] ?? '127.0.0.1') ?>" required></div>
          <div><label>端口</label><input type="number" name="db_port" value="<?= htmlspecialchars($_POST['db_port'] ?? '3306') ?>"></div>
          <div><label>数据库名</label><input type="text" name="db_name" value="<?= htmlspecialchars($_POST['db_name'] ?? 'echox') ?>" required></div>
          <div><label>数据库用户名</label><input type="text" name="db_user" value="<?= htmlspecialchars($_POST['db_user'] ?? 'root') ?>" required></div>
          <div class="full"><label>数据库密码</label><input type="password" name="db_pass" value=""><div class="help">数据库不存在时会自动创建（需要账号有 CREATE 权限）。</div></div>
        </div>

        <div class="section">
          <h2>站点</h2>
          <div class="grid">
            <div><label>站点名称</label><input type="text" name="site_name" value="<?= htmlspecialchars($_POST['site_name'] ?? '回声空间') ?>"></div>
            <div><label>站点地址</label><input type="url" name="site_url" value="<?= htmlspecialchars($_POST['site_url'] ?? $detected) ?>" required><div class="help">gly 文件夹的公开访问地址，不要带末尾斜杠。</div></div>
            <div class="full"><label>App 管理中心密钥</label><input type="text" name="admin_key" value="<?= htmlspecialchars($_POST['admin_key'] ?? '') ?>" required><div class="help">管理员/审核员在 App 里进入管理中心时填写，至少 6 位，可随时在后台修改。</div></div>
          </div>
        </div>

        <div class="section">
          <h2>管理员</h2>
          <div class="grid">
            <div><label>后台用户名</label><input type="text" name="admin_user" value="<?= htmlspecialchars($_POST['admin_user'] ?? 'admin') ?>" required></div>
            <div><label>管理员邮箱</label><input type="email" name="admin_email" value="<?= htmlspecialchars($_POST['admin_email'] ?? '') ?>" required><div class="help">同时用于 App 管理员登录与邮箱验证码。</div></div>
            <div><label>管理员密码</label><input type="password" name="admin_pass" required><div class="help">至少 8 位，后台与 App 初始密码相同。</div></div>
            <div><label>确认密码</label><input type="password" name="admin_pass2" required></div>
          </div>
        </div>

        <div class="note">安装会创建数据表、默认板块、三张首页横幅、四个快捷按钮与一条欢迎帖。所有数据都在你填写的数据库中。</div>
        <button class="btn" type="submit">开始安装</button>
      </form>
    <?php endif; ?>
  </div>
</div>
</body>
</html>
