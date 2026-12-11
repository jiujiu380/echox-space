<?php
declare(strict_types=1);

function e($value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

function base_url(): string
{
    global $CONFIG;
    return rtrim((string) ($CONFIG['app_url'] ?? ''), '/');
}

function asset_url(?string $path): string
{
    $path = trim((string) $path);
    if ($path === '') {
        return '';
    }
    if (preg_match('#^https?://#i', $path)) {
        return $path;
    }
    return base_url() . '/' . ltrim($path, '/');
}

function format_dt(?string $value): ?string
{
    if (!$value) {
        return null;
    }
    $ts = strtotime($value);
    return $ts ? date('c', $ts) : null;
}

function settings_all(): array
{
    static $cache = null;
    if ($cache === null) {
        $cache = [];
        foreach (db()->query('SELECT k, v FROM settings') as $row) {
            $cache[$row['k']] = $row['v'];
        }
    }
    return $cache;
}

function setting(string $key, string $default = ''): string
{
    $all = settings_all();
    return array_key_exists($key, $all) ? (string) $all[$key] : $default;
}

function setting_bool(string $key, bool $default = false): bool
{
    $value = setting($key, $default ? '1' : '0');
    return $value === '1' || $value === 'true';
}

function set_setting(string $key, string $value): void
{
    $stmt = db()->prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)');
    $stmt->execute([$key, $value]);
}

function role_title(string $role): string
{
    return [
        'admin' => '管理员',
        'reviewer' => '审核员',
        'vip' => '权益用户',
        'user' => '普通用户',
    ][$role] ?? '普通用户';
}

function public_user(array $row): array
{
    $created = $row['created_at'] ?? date('Y-m-d H:i:s');
    return [
        'id' => (int) ($row['id'] ?? ($row['user_id'] ?? 0)),
        'uid' => (string) ($row['uid'] ?? ''),
        'name' => (string) ($row['nickname'] ?? ''),
        'avatar' => asset_url($row['avatar'] ?? ''),
        'level' => (int) ($row['level'] ?? 1),
        'role' => (string) ($row['role'] ?? 'user'),
        'title' => ($row['title'] ?? '') !== '' ? (string) $row['title'] : role_title((string) ($row['role'] ?? 'user')),
        'vipUntil' => !empty($row['vip_until']) ? date('Y-m-d', strtotime((string) $row['vip_until'])) : null,
        'coins' => (int) ($row['coins'] ?? 0),
        'joinedAt' => date('Y-m-d', strtotime((string) $created)),
        'bio' => (string) ($row['bio'] ?? ''),
        'inviteCode' => (string) ($row['invite_code'] ?? ''),
    ];
}

function public_me(array $row): array
{
    $data = public_user($row);
    $data['email'] = (string) ($row['email'] ?? '');
    $data['phone'] = (string) ($row['phone'] ?? '');
    return $data;
}

function user_from_join(array $row): array
{
    return [
        'id' => (int) ($row['user_id'] ?? 0),
        'uid' => (string) ($row['uid'] ?? ''),
        'nickname' => (string) ($row['nickname'] ?? ''),
        'avatar' => (string) ($row['avatar'] ?? ''),
        'level' => (int) ($row['level'] ?? 1),
        'role' => (string) ($row['role'] ?? 'user'),
        'title' => (string) ($row['title'] ?? ''),
        'vip_until' => $row['vip_until'] ?? null,
        'coins' => (int) ($row['coins'] ?? 0),
        'bio' => (string) ($row['bio'] ?? ''),
        'invite_code' => (string) ($row['invite_code'] ?? ''),
        'created_at' => (string) ($row['user_created_at'] ?? date('Y-m-d H:i:s')),
    ];
}

function public_source(array $row): array
{
    $shots = json_decode((string) ($row['screenshots'] ?? '[]'), true);
    if (!is_array($shots)) {
        $shots = [];
    }
    $tags = array_values(array_filter(array_map('trim', explode(',', (string) ($row['tags'] ?? '')))));
    $w = max(1, (int) ($row['cover_w'] ?? 900));
    $h = max(1, (int) ($row['cover_h'] ?? 1000));
    return [
        'id' => (int) $row['id'],
        'title' => (string) $row['title'],
        'cover' => asset_url($row['cover'] ?? ''),
        'coverAspect' => round($w / $h, 4),
        'author' => public_user(user_from_join($row)),
        'createdAt' => format_dt($row['created_at'] ?? null),
        'ipProvince' => (string) ($row['ip_province'] ?? '未知'),
        'downloads' => (int) ($row['downloads'] ?? 0),
        'description' => (string) ($row['description'] ?? ''),
        'version' => (string) ($row['version'] ?? '1.0.0'),
        'size' => (string) ($row['size_label'] ?? ''),
        'tags' => $tags,
        'screenshots' => array_map('asset_url', $shots),
        'downloadUrl' => (string) ($row['download_url'] ?? ''),
        'status' => (string) ($row['status'] ?? 'published'),
    ];
}

function public_app(array $row): array
{
    $shots = json_decode((string) ($row['screenshots'] ?? '[]'), true);
    if (!is_array($shots)) {
        $shots = [];
    }
    return [
        'id' => (int) $row['id'],
        'name' => (string) $row['name'],
        'icon' => asset_url($row['icon'] ?? ''),
        'color' => (string) ($row['color'] ?? '#2E8BFF'),
        'category' => (string) ($row['category'] ?? ''),
        'version' => (string) ($row['version'] ?? '1.0.0'),
        'size' => (string) ($row['size_label'] ?? ''),
        'downloads' => (int) ($row['downloads'] ?? 0),
        'rating' => (float) ($row['rating'] ?? 5),
        'description' => (string) ($row['description'] ?? ''),
        'screenshots' => array_map('asset_url', $shots),
        'downloadUrl' => (string) ($row['download_url'] ?? ''),
    ];
}

function client_ip(): string
{
    return (string) ($_SERVER['REMOTE_ADDR'] ?? '127.0.0.1');
}

function ip_location(string $ip): string
{
    if ($ip === '' || $ip === '127.0.0.1' || $ip === '::1' || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.')) {
        return '本机';
    }
    $stmt = db()->prepare('SELECT province FROM ip_locations WHERE ip = ? LIMIT 1');
    $stmt->execute([$ip]);
    $cached = $stmt->fetchColumn();
    if ($cached) {
        return (string) $cached;
    }
    $province = '未知';
    if (setting_bool('ip_api_enabled', true)) {
        $url = str_replace('{ip}', rawurlencode($ip), setting('ip_api_url', 'https://ipapi.co/{ip}/region/'));
        $raw = false;
        if (function_exists('curl_init')) {
            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 2,
                CURLOPT_CONNECTTIMEOUT => 2,
                CURLOPT_USERAGENT => 'EchoSpace/1.0',
            ]);
            $raw = curl_exec($ch);
            curl_close($ch);
        } else {
            $ctx = stream_context_create(['http' => ['timeout' => 2]]);
            $raw = @file_get_contents($url, false, $ctx);
        }
        if (is_string($raw) && $raw !== '') {
            $text = trim($raw);
            $map = [
                'Guangdong' => '广东', 'Zhejiang' => '浙江', 'Jiangsu' => '江苏', 'Shanghai' => '上海',
                'Beijing' => '北京', 'Sichuan' => '四川', 'Hubei' => '湖北', 'Fujian' => '福建',
                'Hunan' => '湖南', 'Henan' => '河南', 'Shandong' => '山东', 'Anhui' => '安徽',
                'Chongqing' => '重庆', 'Tianjin' => '天津', 'Shaanxi' => '陕西', 'Liaoning' => '辽宁',
                'Jiangxi' => '江西', 'Guangxi' => '广西', 'Yunnan' => '云南', 'Guizhou' => '贵州',
                'Hebei' => '河北', 'Shanxi' => '山西', 'Jilin' => '吉林', 'Heilongjiang' => '黑龙江',
                'Gansu' => '甘肃', 'Hainan' => '海南', 'Xinjiang' => '新疆', 'Inner Mongolia' => '内蒙古',
                'Ningxia' => '宁夏', 'Qinghai' => '青海', 'Tibet' => '西藏', 'Hong Kong' => '香港',
                'Macau' => '澳门', 'Taiwan' => '台湾',
            ];
            $province = $map[$text] ?? (preg_match('/[\x{4e00}-\x{9fa5}]/u', $text) ? $text : '未知');
        }
    }
    $stmt = db()->prepare('INSERT INTO ip_locations (ip, province) VALUES (?, ?) ON DUPLICATE KEY UPDATE province = VALUES(province), updated_at = NOW()');
    $stmt->execute([$ip, $province]);
    return $province;
}

function random_code(int $length, string $prefix = ''): string
{
    $chars = '0123456789';
    $out = '';
    for ($i = 0; $i < $length; $i++) {
        $out .= $chars[random_int(0, strlen($chars) - 1)];
    }
    return $prefix . $out;
}

function random_letters(int $length): string
{
    $chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $out = '';
    for ($i = 0; $i < $length; $i++) {
        $out .= $chars[random_int(0, strlen($chars) - 1)];
    }
    return $out;
}

function unique_uid(): string
{
    do {
        $uid = sprintf('%08d', random_int(10000000, 99999999));
        $stmt = db()->prepare('SELECT 1 FROM users WHERE uid = ? LIMIT 1');
        $stmt->execute([$uid]);
    } while ($stmt->fetchColumn());
    return $uid;
}

function unique_invite_code(): string
{
    do {
        $code = random_letters(8);
        $stmt = db()->prepare('SELECT 1 FROM users WHERE invite_code = ? LIMIT 1');
        $stmt->execute([$code]);
    } while ($stmt->fetchColumn());
    return $code;
}

function notify(int $userId, string $kind, string $title, string $body, string $link = '', ?int $fromUserId = null): void
{
    $stmt = db()->prepare('INSERT INTO notifications (user_id, kind, title, body, link, from_user_id) VALUES (?, ?, ?, ?, ?, ?)');
    $stmt->execute([$userId, $kind, $title, $body, $link, $fromUserId]);
}

function bearer_token(): string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (preg_match('/Bearer\s+([A-Za-z0-9]+)/i', $header, $matches)) {
        return $matches[1];
    }
    return (string) ($_GET['token'] ?? '');
}

function current_user(): ?array
{
    static $loaded = false;
    static $user = null;
    if ($loaded) {
        return $user;
    }
    $loaded = true;
    $token = bearer_token();
    if ($token === '') {
        return null;
    }
    $stmt = db()->prepare('SELECT u.* FROM users u INNER JOIN user_tokens t ON t.user_id = u.id WHERE t.token = ? AND t.expires_at > NOW() AND u.status = 1 LIMIT 1');
    $stmt->execute([$token]);
    $row = $stmt->fetch();
    $user = $row ?: null;
    return $user;
}

function require_user(): array
{
    $user = current_user();
    if (!$user) {
        json_out(null, 401, '请先登录');
    }
    return $user;
}

function json_out($data = null, int $code = 0, string $msg = 'ok'): void
{
    if (!headers_sent()) {
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode(['code' => $code, 'msg' => $msg, 'data' => $data], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function upload_image(array $file, string $subdir = 'uploads'): string
{
    if (!isset($file['tmp_name']) || !is_uploaded_file($file['tmp_name'])) {
        throw new RuntimeException('请选择要上传的图片');
    }
    if ($file['size'] > 5 * 1024 * 1024) {
        throw new RuntimeException('图片不能超过 5MB');
    }
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    $map = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
    if (!isset($map[$mime])) {
        throw new RuntimeException('仅支持 JPG、PNG、WebP 与 GIF');
    }
    $dir = GLY_ROOT . '/' . trim($subdir, '/') . '/' . date('Ym');
    if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
        throw new RuntimeException('上传目录不可写');
    }
    $name = date('d') . '-' . bin2hex(random_bytes(8)) . '.' . $map[$mime];
    $target = $dir . '/' . $name;
    if (!move_uploaded_file($file['tmp_name'], $target)) {
        throw new RuntimeException('图片保存失败');
    }
    return trim($subdir, '/') . '/' . date('Ym') . '/' . $name;
}

function save_data_image(string $data, string $subdir = 'uploads'): string
{
    if (!preg_match('#^data:image/(jpeg|png|webp);base64,#i', $data, $match)) {
        throw new RuntimeException('图片格式不支持，请选择 JPG、PNG 或 WebP');
    }
    $binary = base64_decode(substr($data, strpos($data, ',') + 1), true);
    if ($binary === false || strlen($binary) < 100) {
        throw new RuntimeException('图片数据不完整');
    }
    if (strlen($binary) > 4 * 1024 * 1024) {
        throw new RuntimeException('单张图片不能超过 4MB');
    }
    $ext = strtolower($match[1]) === 'jpeg' ? 'jpg' : strtolower($match[1]);
    $relativeDir = trim($subdir, '/') . '/' . date('Ym');
    $dir = GLY_ROOT . '/' . $relativeDir;
    if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
        throw new RuntimeException('图片目录不可写');
    }
    $name = date('d') . '-' . bin2hex(random_bytes(7)) . '.' . $ext;
    if (file_put_contents($dir . '/' . $name, $binary) === false) {
        throw new RuntimeException('图片保存失败');
    }
    return $relativeDir . '/' . $name;
}

function upload_images(array $files, string $subdir = 'uploads'): array
{
    $saved = [];
    if (!isset($files['name'])) {
        return $saved;
    }
    $names = is_array($files['name']) ? $files['name'] : [$files['name']];
    $tmpNames = is_array($files['tmp_name']) ? $files['tmp_name'] : [$files['tmp_name']];
    $errors = is_array($files['error']) ? $files['error'] : [$files['error']];
    $sizes = is_array($files['size']) ? $files['size'] : [$files['size']];
    foreach ($names as $index => $name) {
        if ((int) ($errors[$index] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE || $name === '') {
            continue;
        }
        $saved[] = upload_image([
            'name' => $name,
            'tmp_name' => $tmpNames[$index] ?? '',
            'error' => $errors[$index] ?? UPLOAD_ERR_NO_FILE,
            'size' => $sizes[$index] ?? 0,
        ], $subdir);
    }
    return $saved;
}

function send_email_code(string $email, string $purpose, string $code): bool
{
    $site = setting('site_name', '回声空间');
    $from = setting('mail_from', 'no-reply@' . (parse_url(base_url(), PHP_URL_HOST) ?: 'localhost'));
    $subject = '【' . $site . '】验证码 ' . $code;
    $body = "你好：\n\n你正在完成{$site}的身份验证，验证码为：" . $code . "\n\n验证码 10 分钟内有效。如非本人操作，请忽略本邮件。\n\n" . $site;
    $headers = 'From: ' . $site . ' <' . $from . ">\r\nContent-Type: text/plain; charset=UTF-8\r\n";
    return @mail($email, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers);
}

function paginate_params(int $defaultLimit = 20): array
{
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $limit = min(50, max(1, (int) ($_GET['limit'] ?? $defaultLimit)));
    return [$page, $limit, ($page - 1) * $limit];
}
