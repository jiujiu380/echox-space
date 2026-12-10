<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function admin_logged_in(): ?array
{
    static $admin = null;
    static $loaded = false;
    if ($loaded) {
        return $admin;
    }
    $loaded = true;
    $id = (int) ($_SESSION['admin_id'] ?? 0);
    if ($id <= 0) {
        return null;
    }
    $stmt = db()->prepare('SELECT * FROM admin_users WHERE id = ? AND status = 1 LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    $admin = $row ?: null;
    return $admin;
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(24));
    }
    return $_SESSION['csrf'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="_csrf" value="' . e(csrf_token()) . '">';
}

function csrf_verify(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
        return;
    }
    $token = (string) ($_POST['_csrf'] ?? '');
    if ($token === '' || !hash_equals(csrf_token(), $token)) {
        http_response_code(419);
        exit('页面已过期，请刷新后重试。');
    }
}

function flash(string $message, string $type = 'ok'): void
{
    $_SESSION['flash'][] = ['message' => $message, 'type' => $type];
}

function take_flash(): array
{
    $items = $_SESSION['flash'] ?? [];
    unset($_SESSION['flash']);
    return is_array($items) ? $items : [];
}

function qs(array $extra = []): string
{
    $query = array_merge($_GET, $extra);
    foreach ($query as $key => $value) {
        if ($value === '' || $value === null) {
            unset($query[$key]);
        }
    }
    $str = http_build_query($query);
    return $str === '' ? '' : '?' . $str;
}

function admin_url(string $page): string
{
    return $page;
}

function audit_log(string $action, string $detail): void
{
    global $ADMIN;
    $adminId = (int) ($ADMIN['id'] ?? 0);
    db()->prepare('INSERT INTO audit_logs (admin_id, action, detail, ip) VALUES (?, ?, ?, ?)')
        ->execute([$adminId, $action, mb_substr($detail, 0, 500), (string) ($_SERVER['REMOTE_ADDR'] ?? '')]);
}

function admin_pending_list(int $limit = 40): array
{
    $items = [];
    $postStmt = db()->query('SELECT p.id, p.content, p.created_at, p.user_id FROM posts p WHERE p.status = "pending" ORDER BY p.created_at ASC LIMIT ' . $limit);
    foreach ($postStmt->fetchAll() as $row) {
        $text = trim((string) $row['content']);
        $items[] = [
            'type' => 'post',
            'id' => (int) $row['id'],
            'title' => mb_substr(preg_split('/\R/', $text)[0] ?? $text, 0, 44),
            'excerpt' => mb_substr($text, 0, 160),
            'user_id' => (int) $row['user_id'],
            'created_at' => (string) $row['created_at'],
        ];
    }
    $sourceStmt = db()->query('SELECT id, title, description, created_at, user_id FROM sources WHERE status = "pending" ORDER BY created_at ASC LIMIT ' . $limit);
    foreach ($sourceStmt->fetchAll() as $row) {
        $items[] = [
            'type' => 'source',
            'id' => (int) $row['id'],
            'title' => (string) $row['title'],
            'excerpt' => mb_substr((string) $row['description'], 0, 160),
            'user_id' => (int) $row['user_id'],
            'created_at' => (string) $row['created_at'],
        ];
    }
    $appStmt = db()->query('SELECT id, name, description, created_at, user_id FROM apps WHERE status = "pending" ORDER BY created_at ASC LIMIT ' . $limit);
    foreach ($appStmt->fetchAll() as $row) {
        $items[] = [
            'type' => 'app',
            'id' => (int) $row['id'],
            'title' => (string) $row['name'],
            'excerpt' => mb_substr((string) $row['description'], 0, 160),
            'user_id' => (int) $row['user_id'],
            'created_at' => (string) $row['created_at'],
        ];
    }
    $userIds = array_values(array_unique(array_column($items, 'user_id')));
    $users = [];
    if ($userIds) {
        $in = implode(',', array_fill(0, count($userIds), '?'));
        $stmt = db()->prepare('SELECT id, nickname, uid, avatar, level, role FROM users WHERE id IN (' . $in . ')');
        $stmt->execute($userIds);
        foreach ($stmt->fetchAll() as $user) {
            $users[(int) $user['id']] = $user;
        }
    }
    foreach ($items as &$item) {
        $user = $users[$item['user_id']] ?? null;
        $item['author'] = $user ? [
            'name' => (string) $user['nickname'],
            'uid' => (string) $user['uid'],
            'avatar' => asset_url($user['avatar']),
        ] : ['name' => '已注销用户', 'uid' => '00000000', 'avatar' => ''];
        unset($item['user_id']);
    }
    usort($items, static fn ($a, $b) => strcmp($b['created_at'], $a['created_at']));
    return array_slice($items, 0, $limit);
}

function require_admin_role(string ...$roles): void
{
    $admin = admin_logged_in();
    if (!$admin) {
        http_response_code(403);
        exit('无权访问');
    }
    if (!in_array($admin['role'], $roles, true)) {
        http_response_code(403);
        exit('当前身份无权访问该页面');
    }
}
