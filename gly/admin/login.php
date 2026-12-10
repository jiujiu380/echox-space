<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

if (admin_logged_in()) {
    header('Location: index.php');
    exit;
}

$error = '';
$username = '';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    csrf_verify();
    $username = trim((string) ($_POST['username'] ?? ''));
    $password = (string) ($_POST['password'] ?? '');
    $attempts = (int) ($_SESSION['login_attempts'] ?? 0);
    if ($attempts >= 8) {
        $error = '尝试次数过多，请稍后再试。';
    } elseif ($username === '' || $password === '') {
        $error = '请输入用户名与密码';
    } else {
        $stmt = db()->prepare('SELECT * FROM admin_users WHERE (username = ? OR email = ?) AND status = 1 LIMIT 1');
        $stmt->execute([$username, $username]);
        $admin = $stmt->fetch();
        if ($admin && password_verify($password, (string) $admin['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['admin_id'] = (int) $admin['id'];
            $_SESSION['login_attempts'] = 0;
            db()->prepare('UPDATE admin_users SET last_login = NOW() WHERE id = ?')->execute([(int) $admin['id']]);
            $next = (string) ($_GET['next'] ?? 'index.php');
            if (!preg_match('/^[a-z-]+\.php$/', $next) || in_array($next, ['login.php', 'logout.php'], true)) {
                $next = 'index.php';
            }
            header('Location: ' . $next);
            exit;
        }
        $_SESSION['login_attempts'] = $attempts + 1;
        $error = '账号或密码不正确';
    }
}
$siteName = setting('site_name', '回声空间');
?>
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>登录 · <?= e($siteName) ?> 管理后台</title>
<link rel="stylesheet" href="assets/admin.css?v=1">
</head>
<body class="login-body">
  <section class="login-visual">
    <a class="brand" href="../index.php"><img src="../assets/logo-dark.png" alt="<?= e($siteName) ?>"></a>
    <div class="login-copy">
      <h1>让每一次表达，<br>都有回响。</h1>
      <p>回声空间管理后台。管理用户与身份、审核社区内容、配置首页横幅与快捷入口，也照看每一份被认真上传的作品。</p>
      <div class="login-meta">
        <div><strong><?= (int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn() ?></strong><span>回响者</span></div>
        <div><strong><?= (int) db()->query('SELECT COUNT(*) FROM posts')->fetchColumn() ?></strong><span>帖子</span></div>
        <div><strong><?= (int) db()->query('SELECT COUNT(*) FROM sources')->fetchColumn() ?></strong><span>源码</span></div>
      </div>
    </div>
    <div class="login-foot">ECHO SPACE · ADMIN CONSOLE · PHP <?= PHP_VERSION ?></div>
  </section>
  <section class="login-form-wrap">
    <div class="login-card">
      <img class="logo-light" src="../assets/logo-light.png" alt="<?= e($siteName) ?>">
      <h2>欢迎回来</h2>
      <p class="sub">登录 <?= e($siteName) ?> 管理后台</p>
      <?php if ($error !== ''): ?><div class="login-error"><?= e($error) ?></div><?php endif; ?>
      <form method="post" autocomplete="off">
        <?= csrf_field() ?>
        <div class="field">
          <label>管理员账号</label>
          <input type="text" name="username" value="<?= e($username) ?>" placeholder="用户名或邮箱" autofocus required>
        </div>
        <div class="field">
          <label>密码</label>
          <input type="password" name="password" placeholder="请输入密码" required>
        </div>
        <button class="btn btn-primary" type="submit">登录管理后台</button>
      </form>
      <div class="login-hint">仅限站点管理员与审核员 · 登录行为会被记录</div>
      <a class="login-back" href="<?= e(base_url()) ?>">← 返回 <?= e($siteName) ?></a>
    </div>
  </section>
</body>
</html>
