<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Admin-Token');
header('Access-Control-Max-Age: 86400');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$action = (string) ($_GET['action'] ?? 'bootstrap');

function api_input(): array
{
    static $data = null;
    if ($data !== null) {
        return $data;
    }
    $data = $_POST;
    $raw = file_get_contents('php://input');
    if ($raw !== false && trim($raw) !== '') {
        $json = json_decode($raw, true);
        if (is_array($json)) {
            $data = array_merge($data, $json);
        }
    }
    return $data;
}

function input(string $key, $default = '')
{
    $data = api_input();
    return $data[$key] ?? $default;
}

function users_by_ids(array $ids): array
{
    $ids = array_values(array_unique(array_filter(array_map('intval', $ids))));
    if (!$ids) {
        return [];
    }
    $in = implode(',', array_fill(0, count($ids), '?'));
    $stmt = db()->prepare('SELECT * FROM users WHERE id IN (' . $in . ')');
    $stmt->execute($ids);
    $map = [];
    foreach ($stmt->fetchAll() as $row) {
        $map[(int) $row['id']] = $row;
    }
    return $map;
}

function api_post(array $row, array $likedIds = []): array
{
    $images = json_decode((string) ($row['images'] ?? '[]'), true);
    if (!is_array($images)) {
        $images = [];
    }
    return [
        'id' => (int) $row['id'],
        'content' => (string) $row['content'],
        'images' => array_map('asset_url', $images),
        'createdAt' => format_dt($row['created_at'] ?? null),
        'ipProvince' => (string) $row['ip_province'],
        'views' => (int) $row['views'],
        'commentCount' => (int) $row['comment_count'],
        'likes' => (int) $row['likes'],
        'liked' => in_array((int) $row['id'], $likedIds, true),
        'board' => ['id' => (int) $row['board_id'], 'name' => (string) $row['board_name']],
        'author' => public_user(user_from_join($row)),
    ];
}

function api_comment(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'postId' => (int) $row['post_id'],
        'author' => public_user(user_from_join($row)),
        'content' => (string) $row['content'],
        'createdAt' => format_dt($row['created_at'] ?? null),
        'ipProvince' => (string) $row['ip_province'],
        'likes' => 0,
        'replyTo' => $row['reply_to'] !== '' ? (string) $row['reply_to'] : null,
    ];
}

function posts_query(int $limit, int $offset = 0): array
{
    $stmt = db()->prepare('SELECT p.*, b.name AS board_name, u.uid, u.nickname, u.avatar, u.level, u.role, u.title, u.vip_until, u.coins, u.bio, u.invite_code, u.created_at AS user_created_at
        FROM posts p
        INNER JOIN users u ON u.id = p.user_id
        INNER JOIN boards b ON b.id = p.board_id
        WHERE p.status = "published" AND b.status = 1
        ORDER BY p.is_pinned DESC, p.created_at DESC
        LIMIT ' . $limit . ' OFFSET ' . $offset);
    $stmt->execute();
    return $stmt->fetchAll();
}

function liked_post_ids(?array $user): array
{
    if (!$user) {
        return [];
    }
    $stmt = db()->prepare('SELECT post_id FROM post_likes WHERE user_id = ?');
    $stmt->execute([(int) $user['id']]);
    return array_map('intval', array_column($stmt->fetchAll(), 'post_id'));
}

function notification_rows(?array $user, int $limit = 50): array
{
    $userId = $user ? (int) $user['id'] : 0;
    $sql = 'SELECT n.*, (CASE WHEN n.user_id = 0 THEN (r.user_id IS NOT NULL) ELSE n.is_read END) AS read_flag
        FROM notifications n
        LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = ?
        WHERE (n.user_id = 0 OR n.user_id = ?)
        ORDER BY n.created_at DESC, n.id DESC LIMIT ' . $limit;
    $stmt = db()->prepare($sql);
    $stmt->execute([$userId, $userId]);
    return $stmt->fetchAll();
}

function message_groups(?array $user): array
{
    $meta = [
        'notice' => ['公告', '站点动态与版本更新', 'megaphone', '#2E8BFF'],
        'interact' => ['互动', '点赞、评论与提及', 'heart', '#E5484D'],
        'system' => ['系统', '账号与安全通知', 'settings', '#12A47A'],
        'audit' => ['审核', '投稿与内容的审核结果', 'shield-checkmark', '#E08A2E'],
        'dm' => ['私信', '与其他回响者的对话', 'chatbubble-ellipses', '#7C5CFF'],
    ];
    $rows = notification_rows($user, 100);
    $out = [];
    foreach ($meta as $kind => $info) {
        $items = array_values(array_filter($rows, static fn ($row) => $row['kind'] === $kind));
        $unread = 0;
        foreach ($items as $item) {
            if (!(int) $item['read_flag']) {
                $unread++;
            }
        }
        $latest = $items[0] ?? null;
        $out[] = [
            'kind' => $kind,
            'title' => $info[0],
            'hint' => $info[1],
            'icon' => $info[2],
            'tint' => $info[3],
            'unread' => $unread,
            'preview' => $latest ? (string) $latest['body'] : '暂时没有新的消息',
            'updatedAt' => $latest ? format_dt($latest['created_at']) : format_dt(date('Y-m-d H:i:s')),
        ];
    }
    return $out;
}

function checkin_payload(array $user): array
{
    $today = date('Y-m-d');
    $base = max(1, (int) setting('checkin_reward', '5'));
    $bonus = max(0, (int) setting('checkin_bonus', '20'));
    $last = $user['last_checkin'] ? (string) $user['last_checkin'] : null;
    $todayChecked = $last === $today;
    $streak = (int) $user['checkin_streak'];
    if ($last === null) {
        $streak = 0;
    } elseif ($last !== $today && $last !== date('Y-m-d', strtotime('-1 day'))) {
        $streak = 0;
    }
    $nextStreak = $todayChecked ? $streak : $streak + 1;
    $reward = $base + ($nextStreak % 7 === 0 ? $bonus : 0);

    $stmt = db()->prepare('SELECT date, reward FROM checkins WHERE user_id = ? AND date >= ? ORDER BY date ASC');
    $stmt->execute([(int) $user['id'], date('Y-m-d', strtotime('-6 days'))]);
    $done = [];
    foreach ($stmt->fetchAll() as $row) {
        $done[(string) $row['date']] = (int) $row['reward'];
    }
    $days = [];
    $labels = ['日', '一', '二', '三', '四', '五', '六'];
    for ($i = 6; $i >= 0; $i--) {
        $date = date('Y-m-d', strtotime('-' . $i . ' day'));
        $days[] = [
            'date' => date('m-d', strtotime($date)),
            'label' => $labels[(int) date('w', strtotime($date))],
            'done' => isset($done[$date]),
            'reward' => $done[$date] ?? $base,
        ];
    }
    $stmt = db()->prepare('SELECT COUNT(*) FROM checkins WHERE user_id = ? AND DATE_FORMAT(date, "%Y-%m") = DATE_FORMAT(NOW(), "%Y-%m")');
    $stmt->execute([(int) $user['id']]);
    $monthCount = (int) $stmt->fetchColumn();

    return [
        'streak' => $streak,
        'todayChecked' => $todayChecked,
        'todayReward' => $reward,
        'totalCoins' => (int) $user['coins'],
        'monthCount' => $monthCount,
        'days' => $days,
        'rules' => [
            '每日签到可获得 ' . $base . ' 回声币，连续签到第 7 天起奖励提升。',
            '断签后连续天数重新计算，已获得的回声币不会扣除。',
            '连续签到满 30 天可额外获得 ' . ($bonus * 2) . ' 回声币与限定徽章。',
            '签到奖励由管理员在后台配置，以实际到账为准。',
        ],
    ];
}

function vip_payload(array $user): array
{
    $plans = db()->query('SELECT * FROM vip_plans WHERE active = 1 ORDER BY sort ASC, id ASC')->fetchAll();
    $until = $user['vip_until'] ? strtotime((string) $user['vip_until']) : 0;
    $active = $until > time() || $user['role'] === 'vip';
    return [
        'active' => $active,
        'until' => $user['vip_until'] ? date('Y-m-d', $until) : null,
        'plans' => array_map(static fn ($p) => [
            'id' => (int) $p['id'],
            'name' => (string) $p['name'],
            'price' => (float) $p['price'],
            'origin' => $p['origin_price'] !== null ? (float) $p['origin_price'] : null,
            'days' => (int) $p['days'],
            'badge' => (string) $p['badge'],
            'popular' => (bool) $p['popular'],
        ], $plans),
        'benefits' => [
            ['title' => '专属配色', 'desc' => '解锁 VIP 主题与动态头像框', 'free' => '—', 'vip' => '全部'],
            ['title' => '回声币加成', 'desc' => '签到、互动获得的回声币提升', 'free' => '1×', 'vip' => '1.5×'],
            ['title' => '投稿优先复核', 'desc' => '源码与应用审核排队优先', 'free' => '—', 'vip' => '优先'],
            ['title' => '个人主页装饰', 'desc' => '自定义主页背景与签名样式', 'free' => '基础', 'vip' => '完整'],
            ['title' => '下载加速', 'desc' => '资源下载使用专属通道', 'free' => '—', 'vip' => '专属'],
        ],
    ];
}

function wallet_payload(array $user): array
{
    $stmt = db()->prepare('SELECT * FROM coin_logs WHERE user_id = ? ORDER BY id DESC LIMIT 30');
    $stmt->execute([(int) $user['id']]);
    $logs = [];
    foreach ($stmt->fetchAll() as $row) {
        $logs[] = [
            'id' => (int) $row['id'],
            'title' => (string) $row['title'],
            'amount' => (int) $row['amount'],
            'createdAt' => format_dt($row['created_at']),
            'type' => (string) $row['type'],
        ];
    }
    return [
        'balance' => (int) $user['coins'],
        'withdrawable' => (int) $user['coins'],
        'logs' => $logs,
    ];
}

function invite_payload(array $user): array
{
    $stmt = db()->prepare('SELECT i.*, u.uid, u.nickname, u.avatar, u.level, u.role, u.title, u.vip_until, u.coins, u.bio, u.invite_code, u.created_at
        FROM invites i INNER JOIN users u ON u.id = i.invitee_id WHERE i.inviter_id = ? ORDER BY i.id DESC LIMIT 50');
    $stmt->execute([(int) $user['id']]);
    $invited = [];
    $coins = 0;
    foreach ($stmt->fetchAll() as $row) {
        $coins += (int) $row['reward'];
        $invited[] = [
            'user' => public_user($row),
            'joinedAt' => format_dt($row['created_at']),
            'reward' => (int) $row['reward'],
        ];
    }
    return [
        'code' => (string) $user['invite_code'],
        'link' => base_url() . '/invite/' . $user['invite_code'],
        'total' => count($invited),
        'coins' => $coins,
        'rules' => [
            '好友通过你的链接或邀请码注册，并在 7 天内完成首次签到，视为有效邀请。',
            '每成功邀请 1 位好友，你可获得 ' . (int) setting('invite_reward', '50') . ' 回声币，好友获得 ' . (int) setting('invitee_reward', '20') . ' 回声币。',
            '邀请满 5 人额外奖励 100 回声币，满 20 人解锁限定邀请徽章。',
            '同一设备或同一实名信息重复注册，不计入邀请奖励。',
        ],
        'invited' => $invited,
    ];
}

function redeem_records(array $user): array
{
    $stmt = db()->prepare('SELECT r.*, u.nickname FROM redeem_records r INNER JOIN users u ON u.id = r.user_id WHERE r.user_id = ? ORDER BY r.id DESC LIMIT 20');
    $stmt->execute([(int) $user['id']]);
    $out = [];
    foreach ($stmt->fetchAll() as $row) {
        $out[] = [
            'id' => (int) $row['id'],
            'code' => (string) $row['code'],
            'proof' => (string) $row['proof'],
            'reward' => (string) $row['reward'],
            'createdAt' => format_dt($row['created_at']),
            'user' => (string) $row['nickname'],
        ];
    }
    return $out;
}

function api_bootstrap(): array
{
    $user = current_user();
    $userId = $user ? (int) $user['id'] : 0;

    $banners = [];
    foreach (db()->query('SELECT * FROM banners WHERE visible = 1 ORDER BY sort ASC, id DESC')->fetchAll() as $row) {
        $banners[] = [
            'id' => (int) $row['id'],
            'image' => asset_url($row['image']),
            'title' => (string) $row['title'],
            'subtitle' => (string) $row['subtitle'],
            'link' => (string) $row['link'],
            'showText' => (bool) $row['show_text'],
        ];
    }

    $boards = [];
    foreach (db()->query('SELECT * FROM boards WHERE status = 1 ORDER BY sort ASC, id ASC')->fetchAll() as $row) {
        $boards[] = ['id' => (int) $row['id'], 'name' => (string) $row['name']];
    }

    $quick = [];
    foreach (db()->query('SELECT * FROM quick_buttons WHERE visible = 1 ORDER BY sort ASC, id ASC')->fetchAll() as $row) {
        $quick[] = [
            'id' => (int) $row['id'],
            'label' => (string) $row['label'],
            'icon' => (string) $row['icon'],
            'link' => (string) $row['link'],
            'size' => (int) $row['text_size'],
            'tint' => (string) $row['tint'],
        ];
    }

    $liked = liked_post_ids($user);
    $posts = [];
    foreach (posts_query(20) as $row) {
        $posts[] = api_post($row, $liked);
    }

    $sources = [];
    $stmt = db()->query('SELECT s.*, u.uid, u.nickname, u.avatar, u.level, u.role, u.title, u.vip_until, u.coins, u.bio, u.invite_code, u.created_at AS user_created_at
        FROM sources s INNER JOIN users u ON u.id = s.user_id WHERE s.status = "published" ORDER BY s.id DESC LIMIT 30');
    foreach ($stmt->fetchAll() as $row) {
        $sources[] = public_source($row);
    }

    $apps = [];
    $appStmt = db()->query('SELECT a.*, u.uid, u.nickname, u.avatar, u.level, u.role, u.title, u.vip_until, u.coins, u.bio, u.invite_code, u.created_at AS user_created_at
        FROM apps a LEFT JOIN users u ON u.id = a.user_id WHERE a.status = "published" ORDER BY a.id DESC LIMIT 30');
    foreach ($appStmt->fetchAll() as $row) {
        $apps[] = public_app($row);
    }

    $notifications = [];
    $fromIds = [];
    foreach (notification_rows($user, 50) as $row) {
        if (!empty($row['from_user_id'])) {
            $fromIds[] = (int) $row['from_user_id'];
        }
    }
    $fromUsers = users_by_ids($fromIds);
    foreach (notification_rows($user, 50) as $row) {
        $notifications[] = [
            'id' => (int) $row['id'],
            'kind' => (string) $row['kind'],
            'title' => (string) $row['title'],
            'body' => (string) $row['body'],
            'createdAt' => format_dt($row['created_at']),
            'read' => (bool) $row['read_flag'],
            'from' => !empty($row['from_user_id']) && isset($fromUsers[(int) $row['from_user_id']]) ? public_user($fromUsers[(int) $row['from_user_id']]) : null,
            'link' => (string) $row['link'],
        ];
    }

    $adminStats = null;
    $uploads = ['sources' => 0, 'apps' => 0, 'posts' => 0];
    $pending = [];
    $downloads = [];
    $redeemList = [];
    if ($user) {
        foreach (['sources' => 'sources', 'apps' => 'apps', 'posts' => 'posts'] as $key => $table) {
            $stmt = db()->prepare('SELECT COUNT(*) FROM ' . $table . ' WHERE user_id = ?');
            $stmt->execute([$userId]);
            $uploads[$key] = (int) $stmt->fetchColumn();
        }
        if (in_array($user['role'], ['admin', 'reviewer'], true)) {
            $pending = admin_pending_items();
            $adminStats = [
                'users' => (int) db()->query('SELECT COUNT(*) FROM users WHERE status = 1')->fetchColumn(),
                'posts' => (int) db()->query('SELECT COUNT(*) FROM posts WHERE status = "published"')->fetchColumn(),
                'sources' => (int) db()->query('SELECT COUNT(*) FROM sources WHERE status = "published"')->fetchColumn(),
                'apps' => (int) db()->query('SELECT COUNT(*) FROM apps WHERE status = "published"')->fetchColumn(),
                'downloads' => (int) db()->query('SELECT COUNT(*) FROM downloads')->fetchColumn(),
                'pending' => count($pending),
            ];
        }
        $stmt = db()->prepare('SELECT * FROM downloads WHERE user_id = ? ORDER BY id DESC LIMIT 50');
        $stmt->execute([$userId]);
        $downloadRows = $stmt->fetchAll();
        $downloadSourceIds = [];
        $downloadAppIds = [];
        foreach ($downloadRows as $row) {
            if ($row['item_type'] === 'source') $downloadSourceIds[] = (int) $row['item_id'];
            else $downloadAppIds[] = (int) $row['item_id'];
        }
        $downloadItems = [];
        if ($downloadSourceIds) {
            $in = implode(',', array_fill(0, count($downloadSourceIds), '?'));
            $q = db()->prepare('SELECT id, status, download_url FROM sources WHERE id IN (' . $in . ')');
            $q->execute($downloadSourceIds);
            foreach ($q->fetchAll() as $item) $downloadItems['source:' . $item['id']] = $item;
        }
        if ($downloadAppIds) {
            $in = implode(',', array_fill(0, count($downloadAppIds), '?'));
            $q = db()->prepare('SELECT id, status, download_url FROM apps WHERE id IN (' . $in . ')');
            $q->execute($downloadAppIds);
            foreach ($q->fetchAll() as $item) $downloadItems['app:' . $item['id']] = $item;
        }
        foreach ($downloadRows as $row) {
            $key = $row['item_type'] . ':' . $row['item_id'];
            $item = $downloadItems[$key] ?? null;
            $downloads[] = [
                'id' => (int) $row['id'],
                'type' => (string) $row['item_type'],
                'itemId' => (int) $row['item_id'],
                'title' => (string) $row['title'],
                'createdAt' => format_dt($row['created_at']),
                'downloadUrl' => isset($item['download_url']) ? (string) $item['download_url'] : '',
                'removed' => !$item || $item['status'] !== 'published',
            ];
        }
        $redeemList = redeem_records($user);
    }

    $config = [
        'name' => setting('site_name', '回声空间'),
        'slogan' => setting('slogan', '让每一次表达，都有回响'),
        'bannerVisible' => setting_bool('banner_visible', true),
        'bannerInterval' => max(2, (int) setting('banner_interval', '5')),
        'quickTextSize' => (int) setting('quick_text_size', '12'),
        'vipPrice' => setting('vip_price_text', '39.9'),
        'customerService' => setting('customer_service', '回声空间小助手'),
        'serviceLink' => setting('service_link', ''),
        'redeemTips' => json_decode(setting('redeem_tips', '[]'), true) ?: [],
    ];

    $wallet = $user ? wallet_payload($user) : ['balance' => 0, 'withdrawable' => 0, 'logs' => []];
    $checkin = $user ? checkin_payload($user) : [
        'streak' => 0,
        'todayChecked' => false,
        'todayReward' => (int) setting('checkin_reward', '5'),
        'totalCoins' => 0,
        'monthCount' => 0,
        'days' => [],
        'rules' => [],
    ];

    return [
        'banners' => $banners,
        'boards' => $boards,
        'quickButtons' => $quick,
        'posts' => $posts,
        'sources' => $sources,
        'apps' => $apps,
        'messages' => message_groups($user),
        'notifications' => $notifications,
        'user' => $user ? public_me($user) : null,
        'vip' => $user ? vip_payload($user) : vip_payload(['vip_until' => null, 'role' => 'user']),
        'wallet' => $wallet,
        'checkin' => $checkin,
        'invite' => $user ? invite_payload($user) : ['code' => '', 'link' => '', 'total' => 0, 'coins' => 0, 'rules' => [], 'invited' => []],
        'uploads' => $uploads,
        'downloads' => $downloads,
        'pending' => $pending,
        'adminStats' => $adminStats,
        'redeemRecords' => $redeemList,
        'config' => $config,
    ];
}

function admin_pending_items(): array
{
    $items = [];
    $stmt = db()->query('SELECT p.id, p.content, p.created_at, p.user_id FROM posts p WHERE p.status = "pending" ORDER BY p.created_at ASC LIMIT 30');
    foreach ($stmt->fetchAll() as $row) {
        $items[] = [
            'id' => (int) $row['id'],
            'type' => 'post',
            'title' => mb_substr(trim((string) $row['content']), 0, 40),
            'authorId' => (int) $row['user_id'],
            'createdAt' => format_dt($row['created_at']),
            'excerpt' => mb_substr((string) $row['content'], 0, 140),
        ];
    }
    $stmt = db()->query('SELECT id, title, description, created_at, user_id FROM sources WHERE status = "pending" ORDER BY created_at ASC LIMIT 30');
    foreach ($stmt->fetchAll() as $row) {
        $items[] = [
            'id' => (int) $row['id'],
            'type' => 'source',
            'title' => (string) $row['title'],
            'authorId' => (int) $row['user_id'],
            'createdAt' => format_dt($row['created_at']),
            'excerpt' => mb_substr((string) $row['description'], 0, 140),
        ];
    }
    $stmt = db()->query('SELECT id, name, description, created_at, user_id FROM apps WHERE status = "pending" ORDER BY created_at ASC LIMIT 30');
    foreach ($stmt->fetchAll() as $row) {
        $items[] = [
            'id' => (int) $row['id'],
            'type' => 'app',
            'title' => (string) $row['name'],
            'authorId' => (int) $row['user_id'],
            'createdAt' => format_dt($row['created_at']),
            'excerpt' => mb_substr((string) $row['description'], 0, 140),
        ];
    }
    $authors = users_by_ids(array_column($items, 'authorId'));
    foreach ($items as &$item) {
        $item['author'] = isset($authors[$item['authorId']]) ? public_user($authors[$item['authorId']]) : public_user([
            'id' => 0, 'uid' => '00000000', 'nickname' => '已注销用户', 'level' => 1, 'role' => 'user', 'created_at' => date('Y-m-d H:i:s'),
        ]);
        unset($item['authorId']);
    }
    usort($items, static fn ($a, $b) => strcmp((string) $b['createdAt'], (string) $a['createdAt']));
    return $items;
}

function app_admin_session(array $user): ?array
{
    $token = (string) ($_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '');
    if ($token === '') {
        return null;
    }
    $stmt = db()->prepare('SELECT * FROM admin_sessions WHERE token = ? AND admin_id = ? AND kind = "app" AND expires_at > NOW() LIMIT 1');
    $stmt->execute([$token, (int) $user['id']]);
    return $stmt->fetch() ?: null;
}

try {
    switch ($action) {
        case 'bootstrap':
            json_out(api_bootstrap());

        case 'createPost': {
            $user = require_user();
            $content = trim((string) input('content'));
            $boardId = (int) input('boardId');
            $images = input('images', []);
            if ($content === '' || mb_strlen($content) > 5000) json_out(null, 400, '帖子内容需要 1-5000 个字');
            if ($boardId <= 0) json_out(null, 400, '请选择板块');
            $stmt = db()->prepare('SELECT id FROM boards WHERE id = ? AND status = 1 LIMIT 1');
            $stmt->execute([$boardId]);
            if (!$stmt->fetchColumn()) json_out(null, 404, '板块不存在或已隐藏');
            if (!is_array($images)) $images = [];
            $images = array_slice($images, 0, 6);
            $paths = [];
            foreach ($images as $data) {
                if (is_string($data) && $data !== '') $paths[] = save_data_image($data, 'uploads/posts');
            }
            $province = ip_location(client_ip());
            $stmt = db()->prepare('INSERT INTO posts (user_id, board_id, content, images, status, ip_province, created_at) VALUES (?, ?, ?, ?, "pending", ?, NOW())');
            $stmt->execute([(int) $user['id'], $boardId, $content, json_encode($paths, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $province]);
            $id = (int) db()->lastInsertId();
            notify((int) $user['id'], 'audit', '帖子已提交审核', '「' . mb_substr($content, 0, 40) . '」已提交，审核通过后会出现在广场。');
            json_out(['ok' => true, 'id' => $id]);
        }

        case 'createSource': {
            $user = require_user();
            $title = trim((string) input('title'));
            $description = trim((string) input('description'));
            $version = trim((string) input('version', '1.0.0'));
            $sizeLabel = trim((string) input('size', ''));
            $tags = trim((string) input('tags', ''));
            $downloadUrl = trim((string) input('downloadUrl', ''));
            $cover = (string) input('cover', '');
            $shots = input('screenshots', []);
            if ($title === '') json_out(null, 400, '请填写源码标题');
            if ($cover === '') json_out(null, 400, '请上传封面');
            if (!is_array($shots)) $shots = [];
            $coverPath = save_data_image($cover, 'uploads/sources');
            $shotPaths = [];
            foreach (array_slice($shots, 0, 6) as $data) {
                if (is_string($data) && $data !== '') $shotPaths[] = save_data_image($data, 'uploads/sources');
            }
            $province = ip_location(client_ip());
            $stmt = db()->prepare('INSERT INTO sources (user_id, title, cover, cover_w, cover_h, description, version, size_label, tags, screenshots, download_url, status, ip_province, created_at) VALUES (?, ?, ?, 900, 1000, ?, ?, ?, ?, ?, ?, "pending", ?, NOW())');
            $stmt->execute([(int) $user['id'], $title, $coverPath, $description, $version, $sizeLabel, $tags, json_encode($shotPaths, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $downloadUrl, $province]);
            $id = (int) db()->lastInsertId();
            notify((int) $user['id'], 'audit', '源码已提交审核', '「' . $title . '」已提交，审核通过后会出现在源码空间。');
            json_out(['ok' => true, 'id' => $id]);
        }

        case 'createApp': {
            $user = require_user();
            $name = trim((string) input('name'));
            $category = trim((string) input('category'));
            $version = trim((string) input('version', '1.0.0'));
            $sizeLabel = trim((string) input('size', ''));
            $description = trim((string) input('description'));
            $downloadUrl = trim((string) input('downloadUrl', ''));
            $color = trim((string) input('color', '#2E8BFF'));
            $icon = (string) input('icon', '');
            $shots = input('screenshots', []);
            if ($name === '') json_out(null, 400, '请填写应用名称');
            if ($category === '') json_out(null, 400, '请选择应用分类');
            if (!is_array($shots)) $shots = [];
            $iconPath = $icon !== '' ? save_data_image($icon, 'uploads/apps') : '';
            $shotPaths = [];
            foreach (array_slice($shots, 0, 6) as $data) {
                if (is_string($data) && $data !== '') $shotPaths[] = save_data_image($data, 'uploads/apps');
            }
            $stmt = db()->prepare('INSERT INTO apps (user_id, name, icon, color, category, version, size_label, downloads, rating, description, screenshots, download_url, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 5.0, ?, ?, ?, "pending", NOW())');
            $stmt->execute([(int) $user['id'], $name, $iconPath, $color, $category, $version, $sizeLabel, $description, json_encode($shotPaths, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $downloadUrl]);
            $id = (int) db()->lastInsertId();
            notify((int) $user['id'], 'audit', '应用已提交审核', '「' . $name . '」已提交，审核通过后会上架应用市场。');
            json_out(['ok' => true, 'id' => $id]);
        }


        case 'login': {
            $account = trim((string) input('account'));
            $password = (string) input('password');
            if ($account === '' || $password === '') {
                json_out(null, 400, '请输入账号与密码');
            }
            $stmt = db()->prepare('SELECT * FROM users WHERE email = ? OR nickname = ? ORDER BY id ASC LIMIT 1');
            $stmt->execute([$account, $account]);
            $user = $stmt->fetch();
            if (!$user || !password_verify($password, (string) $user['password_hash'])) {
                json_out(null, 401, '账号或密码不正确');
            }
            if ((int) $user['status'] !== 1) {
                json_out(null, 403, '该账号已被停用');
            }
            $token = bin2hex(random_bytes(32));
            $stmt = db()->prepare('INSERT INTO user_tokens (user_id, token, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))');
            $stmt->execute([(int) $user['id'], $token]);
            db()->prepare('UPDATE users SET last_login = NOW() WHERE id = ?')->execute([(int) $user['id']]);
            json_out(['token' => $token, 'user' => public_me($user)]);
        }

        case 'register': {
            $email = trim((string) input('account'));
            $password = (string) input('password');
            $nickname = trim((string) input('nickname'));
            $invite = strtoupper(trim((string) input('invite', '')));
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) json_out(null, 400, '邮箱格式不正确');
            if (mb_strlen($nickname) < 2 || mb_strlen($nickname) > 16) json_out(null, 400, '昵称需要 2-16 个字符');
            if (strlen($password) < 6) json_out(null, 400, '密码至少 6 位');
            $stmt = db()->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
            $stmt->execute([$email]);
            if ($stmt->fetchColumn()) json_out(null, 409, '该邮箱已注册');
            $uid = unique_uid();
            $code = unique_invite_code();
            $hash = password_hash($password, PASSWORD_DEFAULT);
            $inviter = null;
            if ($invite !== '') {
                $stmt = db()->prepare('SELECT * FROM users WHERE invite_code = ? LIMIT 1');
                $stmt->execute([$invite]);
                $inviter = $stmt->fetch() ?: null;
            }
            db()->beginTransaction();
            try {
                $stmt = db()->prepare('INSERT INTO users (uid, nickname, email, password_hash, role, invite_code, invited_by, created_at) VALUES (?, ?, ?, ?, "user", ?, ?, NOW())');
                $stmt->execute([$uid, $nickname, $email, $hash, $code, $inviter ? (int) $inviter['id'] : null]);
                $newId = (int) db()->lastInsertId();
                if ($inviter) {
                    $rewardInviter = (int) setting('invite_reward', '50');
                    $rewardInvitee = (int) setting('invitee_reward', '20');
                    db()->prepare('INSERT INTO invites (inviter_id, invitee_id, reward) VALUES (?, ?, ?)')->execute([(int) $inviter['id'], $newId, $rewardInviter]);
                    db()->prepare('UPDATE users SET coins = coins + ? WHERE id = ?')->execute([$rewardInviter, (int) $inviter['id']]);
                    db()->prepare('INSERT INTO coin_logs (user_id, amount, title, type) VALUES (?, ?, ?, "earn")')->execute([(int) $inviter['id'], $rewardInviter, '邀请好友 ' . $nickname]);
                    db()->prepare('UPDATE users SET coins = coins + ? WHERE id = ?')->execute([$rewardInvitee, $newId]);
                    db()->prepare('INSERT INTO coin_logs (user_id, amount, title, type) VALUES (?, ?, ?, "earn")')->execute([$newId, $rewardInvitee, '接受好友邀请']);
                    notify((int) $inviter['id'], 'system', '邀请成功', $nickname . ' 通过你的邀请码加入了回声空间，+' . $rewardInviter . ' 回声币。');
                }
                db()->commit();
            } catch (Throwable $e) {
                db()->rollBack();
                throw $e;
            }
            $stmt = db()->prepare('SELECT * FROM users WHERE id = ?');
            $stmt->execute([$newId]);
            $user = $stmt->fetch();
            $token = bin2hex(random_bytes(32));
            db()->prepare('INSERT INTO user_tokens (user_id, token, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))')->execute([$newId, $token]);
            json_out(['token' => $token, 'user' => public_me($user)]);
        }

        case 'sendCode': {
            $email = trim((string) input('email'));
            $purpose = (string) input('purpose', 'admin');
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) json_out(null, 400, '邮箱格式不正确');
            $user = current_user();
            if ($purpose === 'admin') {
                if (!$user) json_out(null, 401, '请先登录');
                if (strcasecmp((string) $user['email'], $email) !== 0) json_out(null, 403, '邮箱与当前管理员账号不一致');
                if (!in_array($user['role'], ['admin', 'reviewer'], true)) json_out(null, 403, '当前账号没有管理权限');
            }
            $stmt = db()->prepare('SELECT created_at FROM email_codes WHERE email = ? AND purpose = ? ORDER BY id DESC LIMIT 1');
            $stmt->execute([$email, $purpose]);
            $last = $stmt->fetchColumn();
            if ($last && strtotime((string) $last) > time() - 60) {
                json_out(null, 429, '发送过于频繁，请 60 秒后再试');
            }
            $code = (string) random_int(100000, 999999);
            db()->prepare('INSERT INTO email_codes (email, code, purpose, expires_at) VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE))')->execute([$email, $code, $purpose]);
            send_email_code($email, $purpose, $code);
            $payload = ['ok' => true];
            if (setting_bool('email_debug', false)) {
                $payload['debugCode'] = $code;
            }
            json_out($payload);
        }

        case 'captcha': {
            $purpose = (string) ($_GET['purpose'] ?? 'admin');
            $code = random_letters(6);
            $token = bin2hex(random_bytes(16));
            db()->prepare('INSERT INTO captchas (token, code, purpose, expires_at) VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))')->execute([$token, $code, $purpose]);
            $width = 138;
            $height = 48;
            $img = imagecreatetruecolor($width, $height);
            $bg = imagecolorallocate($img, 247, 249, 253);
            imagefilledrectangle($img, 0, 0, $width, $height, $bg);
            for ($i = 0; $i < 5; $i++) {
                $color = imagecolorallocate($img, random_int(180, 230), random_int(200, 235), random_int(235, 255));
                imageline($img, random_int(0, 40), random_int(0, $height), random_int(100, 138), random_int(0, $height), $color);
            }
            $colors = [[19, 52, 92], [46, 139, 255], [15, 98, 214], [11, 26, 46]];
            for ($i = 0; $i < 6; $i++) {
                $rgb = $colors[$i % count($colors)];
                $color = imagecolorallocate($img, $rgb[0], $rgb[1], $rgb[2]);
                imagestring($img, 5, 14 + $i * 19, random_int(12, 22), $code[$i], $color);
            }
            ob_start();
            imagepng($img);
            $binary = (string) ob_get_clean();
            imagedestroy($img);
            json_out(['token' => $token, 'image' => 'data:image/png;base64,' . base64_encode($binary)]);
        }

        case 'post': {
            $id = (int) ($_GET['id'] ?? 0);
            $stmt = db()->prepare('SELECT p.*, b.name AS board_name, u.uid, u.nickname, u.avatar, u.level, u.role, u.title, u.vip_until, u.coins, u.bio, u.invite_code, u.created_at AS user_created_at
                FROM posts p INNER JOIN users u ON u.id = p.user_id INNER JOIN boards b ON b.id = p.board_id
                WHERE p.id = ? AND p.status = "published" LIMIT 1');
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if (!$row) json_out(null, 404, '帖子不存在或未通过审核');
            db()->prepare('UPDATE posts SET views = views + 1 WHERE id = ?')->execute([$id]);
            $user = current_user();
            $liked = liked_post_ids($user);
            $comments = [];
            $stmt = db()->prepare('SELECT c.*, u.uid, u.nickname, u.avatar, u.level, u.role, u.title, u.vip_until, u.coins, u.bio, u.invite_code, u.created_at AS user_created_at
                FROM comments c INNER JOIN users u ON u.id = c.user_id WHERE c.post_id = ? AND c.status = 1 ORDER BY c.id ASC LIMIT 100');
            $stmt->execute([$id]);
            foreach ($stmt->fetchAll() as $comment) {
                $comments[] = api_comment($comment);
            }
            $row['views'] = (int) $row['views'] + 1;
            json_out(['post' => api_post($row, $liked), 'comments' => $comments]);
        }

        case 'likePost': {
            $user = require_user();
            $id = (int) input('id');
            $stmt = db()->prepare('SELECT * FROM posts WHERE id = ? AND status = "published" LIMIT 1');
            $stmt->execute([$id]);
            $post = $stmt->fetch();
            if (!$post) json_out(null, 404, '帖子不存在');
            $stmt = db()->prepare('SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?');
            $stmt->execute([$id, (int) $user['id']]);
            $exists = (bool) $stmt->fetchColumn();
            if ($exists) {
                db()->prepare('DELETE FROM post_likes WHERE post_id = ? AND user_id = ?')->execute([$id, (int) $user['id']]);
                db()->prepare('UPDATE posts SET likes = GREATEST(0, likes - 1) WHERE id = ?')->execute([$id]);
            } else {
                db()->prepare('INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)')->execute([$id, (int) $user['id']]);
                db()->prepare('UPDATE posts SET likes = likes + 1 WHERE id = ?')->execute([$id]);
                if ((int) $post['user_id'] !== (int) $user['id']) {
                    notify((int) $post['user_id'], 'interact', $user['nickname'] . ' 赞了你的帖子', mb_substr((string) $post['content'], 0, 60), '', (int) $user['id']);
                }
            }
            $stmt = db()->prepare('SELECT likes FROM posts WHERE id = ?');
            $stmt->execute([$id]);
            json_out(['liked' => !$exists, 'likes' => (int) $stmt->fetchColumn()]);
        }

        case 'addComment': {
            $user = require_user();
            $id = (int) input('id');
            $content = trim((string) input('content'));
            if ($content === '' || mb_strlen($content) > 500) json_out(null, 400, '评论内容需要 1-500 个字');
            $stmt = db()->prepare('SELECT * FROM posts WHERE id = ? AND status = "published" LIMIT 1');
            $stmt->execute([$id]);
            $post = $stmt->fetch();
            if (!$post) json_out(null, 404, '帖子不存在');
            $province = ip_location(client_ip());
            $stmt = db()->prepare('INSERT INTO comments (post_id, user_id, content, ip_province) VALUES (?, ?, ?, ?)');
            $stmt->execute([$id, (int) $user['id'], $content, $province]);
            $commentId = (int) db()->lastInsertId();
            db()->prepare('UPDATE posts SET comment_count = comment_count + 1 WHERE id = ?')->execute([$id]);
            if ((int) $post['user_id'] !== (int) $user['id']) {
                notify((int) $post['user_id'], 'interact', $user['nickname'] . ' 评论了你的帖子', mb_substr($content, 0, 60), '', (int) $user['id']);
            }
            $stmt = db()->prepare('SELECT c.*, u.uid, u.nickname, u.avatar, u.level, u.role, u.title, u.vip_until, u.coins, u.bio, u.invite_code, u.created_at AS user_created_at
                FROM comments c INNER JOIN users u ON u.id = c.user_id WHERE c.id = ?');
            $stmt->execute([$commentId]);
            json_out(['comment' => api_comment($stmt->fetch())]);
        }

        case 'source': {
            $id = (int) ($_GET['id'] ?? 0);
            $stmt = db()->prepare('SELECT s.*, u.uid, u.nickname, u.avatar, u.level, u.role, u.title, u.vip_until, u.coins, u.bio, u.invite_code, u.created_at AS user_created_at
                FROM sources s INNER JOIN users u ON u.id = s.user_id WHERE s.id = ? LIMIT 1');
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if (!$row || $row['status'] !== 'published') json_out(null, 404, '资源不存在或已下架');
            json_out(['source' => public_source($row)]);
        }

        case 'app': {
            $id = (int) ($_GET['id'] ?? 0);
            $stmt = db()->prepare('SELECT * FROM apps WHERE id = ? LIMIT 1');
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if (!$row || $row['status'] !== 'published') json_out(null, 404, '应用不存在或已下架');
            json_out(['app' => public_app($row)]);
        }

        case 'download': {
            $user = require_user();
            $id = (int) input('id');
            $type = (string) input('type');
            if (!in_array($type, ['source', 'app'], true)) json_out(null, 400, '下载类型不正确');
            $table = $type === 'source' ? 'sources' : 'apps';
            $stmt = db()->prepare('SELECT * FROM ' . $table . ' WHERE id = ? AND status = "published" LIMIT 1');
            $stmt->execute([$id]);
            $item = $stmt->fetch();
            if (!$item) json_out(null, 404, '资源已下架或删除');
            db()->prepare('UPDATE ' . $table . ' SET downloads = downloads + 1 WHERE id = ?')->execute([$id]);
            $title = $type === 'source' ? (string) $item['title'] : (string) $item['name'];
            db()->prepare('INSERT INTO downloads (user_id, item_type, item_id, title) VALUES (?, ?, ?, ?)')->execute([(int) $user['id'], $type, $id, $title]);
            json_out(['url' => (string) $item['download_url']]);
        }

        case 'checkin': {
            $user = require_user();
            $today = date('Y-m-d');
            if ((string) $user['last_checkin'] === $today) {
                json_out(null, 409, '今天已经签到过了');
            }
            $yesterday = date('Y-m-d', strtotime('-1 day'));
            $streak = ((string) $user['last_checkin'] === $yesterday) ? (int) $user['checkin_streak'] + 1 : 1;
            $reward = max(1, (int) setting('checkin_reward', '5')) + ($streak % 7 === 0 ? max(0, (int) setting('checkin_bonus', '20')) : 0);
            db()->beginTransaction();
            try {
                $stmt = db()->prepare('UPDATE users SET coins = coins + ?, last_checkin = ?, checkin_streak = ? WHERE id = ?');
                $stmt->execute([$reward, $today, $streak, (int) $user['id']]);
                db()->prepare('INSERT INTO checkins (user_id, date, reward, streak) VALUES (?, ?, ?, ?)')->execute([(int) $user['id'], $today, $reward, $streak]);
                db()->prepare('INSERT INTO coin_logs (user_id, amount, title, type) VALUES (?, ?, "签到奖励", "earn")')->execute([(int) $user['id'], $reward]);
                db()->commit();
            } catch (Throwable $e) {
                db()->rollBack();
                throw $e;
            }
            $stmt = db()->prepare('SELECT coins FROM users WHERE id = ?');
            $stmt->execute([(int) $user['id']]);
            json_out(['reward' => $reward, 'streak' => $streak, 'coins' => (int) $stmt->fetchColumn()]);
        }

        case 'redeem': {
            $user = require_user();
            $code = strtoupper(trim((string) input('code')));
            if ($code === '') json_out(null, 400, '请输入兑换码');
            $stmt = db()->prepare('SELECT * FROM redeem_codes WHERE code = ? LIMIT 1');
            $stmt->execute([$code]);
            $row = $stmt->fetch();
            if (!$row || (int) $row['status'] !== 1) json_out(null, 404, '兑换码无效');
            if ($row['expires_at'] && strtotime((string) $row['expires_at']) < time()) json_out(null, 410, '兑换码已过期');
            if ((int) $row['used_count'] >= (int) $row['max_uses']) json_out(null, 409, '兑换码已被使用完');
            $stmt = db()->prepare('SELECT 1 FROM redeem_records WHERE code_id = ? AND user_id = ?');
            $stmt->execute([(int) $row['id'], (int) $user['id']]);
            if ($stmt->fetchColumn()) json_out(null, 409, '你已经使用过这个兑换码');

            $label = (string) $row['reward_label'];
            $coins = (int) $user['coins'];
            db()->beginTransaction();
            try {
                if ($row['reward_type'] === 'coins') {
                    $amount = (int) $row['reward_value'];
                    db()->prepare('UPDATE users SET coins = coins + ? WHERE id = ?')->execute([$amount, (int) $user['id']]);
                    db()->prepare('INSERT INTO coin_logs (user_id, amount, title, type) VALUES (?, ?, "卡密兑换", "earn")')->execute([(int) $user['id'], $amount]);
                    $coins += $amount;
                    $label = $label !== '' ? $label : ('回声币 × ' . $amount);
                } elseif ($row['reward_type'] === 'vip') {
                    $days = max(1, (int) $row['reward_value']);
                    $stmt = db()->prepare('UPDATE users SET vip_until = DATE_ADD(GREATEST(COALESCE(vip_until, NOW()), NOW()), INTERVAL ? DAY), role = IF(role = "user", "vip", role) WHERE id = ?');
                    $stmt->execute([$days, (int) $user['id']]);
                    $label = $label !== '' ? $label : ('会员 × ' . $days . ' 天');
                } else {
                    $level = max(1, (int) $row['reward_value']);
                    db()->prepare('UPDATE users SET level = level + ? WHERE id = ?')->execute([$level, (int) $user['id']]);
                    $label = $label !== '' ? $label : ('等级 +' . $level);
                }
                $proof = 'ECHOXKM' . sprintf('%08d', random_int(0, 99999999));
                db()->prepare('INSERT INTO redeem_records (code_id, user_id, code, proof, reward) VALUES (?, ?, ?, ?, ?)')->execute([(int) $row['id'], (int) $user['id'], $code, $proof, $label]);
                db()->prepare('UPDATE redeem_codes SET used_count = used_count + 1 WHERE id = ?')->execute([(int) $row['id']]);
                db()->commit();
            } catch (Throwable $e) {
                db()->rollBack();
                throw $e;
            }
            notify((int) $user['id'], 'system', '兑换成功', $label . ' 已到账，兑换凭证请妥善保存。');
            json_out(['reward' => $label, 'coins' => $coins, 'proof' => $proof]);
        }

        case 'ranking': {
            $type = (string) ($_GET['type'] ?? 'source');
            $unit = ['source' => '个源码', 'post' => '篇帖子', 'level' => '级', 'coin' => '回声币'][$type] ?? '次';
            if ($type === 'source') {
                $sql = 'SELECT u.*, COUNT(s.id) AS score FROM users u LEFT JOIN sources s ON s.user_id = u.id AND s.status = "published" WHERE u.status = 1 GROUP BY u.id ORDER BY score DESC, u.level DESC LIMIT 20';
            } elseif ($type === 'post') {
                $sql = 'SELECT u.*, COUNT(p.id) AS score FROM users u LEFT JOIN posts p ON p.user_id = u.id AND p.status = "published" WHERE u.status = 1 GROUP BY u.id ORDER BY score DESC, u.level DESC LIMIT 20';
            } elseif ($type === 'level') {
                $sql = 'SELECT u.*, u.level AS score FROM users u WHERE u.status = 1 ORDER BY u.level DESC, u.coins DESC LIMIT 20';
            } else {
                $sql = 'SELECT u.*, u.coins AS score FROM users u WHERE u.status = 1 ORDER BY u.coins DESC LIMIT 20';
            }
            $rows = db()->query($sql)->fetchAll();
            $out = [];
            foreach ($rows as $index => $row) {
                $out[] = ['rank' => $index + 1, 'user' => public_user($row), 'value' => (int) $row['score'], 'unit' => $unit];
            }
            json_out($out);
        }

        case 'notifications': {
            $user = require_user();
            $kind = (string) ($_GET['kind'] ?? '');
            $items = [];
            foreach (notification_rows($user, 100) as $row) {
                if ($kind !== '' && $row['kind'] !== $kind) continue;
                $items[] = [
                    'id' => (int) $row['id'],
                    'kind' => (string) $row['kind'],
                    'title' => (string) $row['title'],
                    'body' => (string) $row['body'],
                    'createdAt' => format_dt($row['created_at']),
                    'read' => (bool) $row['read_flag'],
                    'link' => (string) $row['link'],
                ];
            }
            json_out($items);
        }

        case 'markRead': {
            $user = require_user();
            $kind = (string) input('kind');
            db()->prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND kind = ?')->execute([(int) $user['id'], $kind]);
            $stmt = db()->prepare('INSERT IGNORE INTO notification_reads (user_id, notification_id) SELECT ?, id FROM notifications WHERE user_id = 0 AND kind = ?');
            $stmt->execute([(int) $user['id'], $kind]);
            json_out(['ok' => true]);
        }

        case 'updateProfile': {
            $user = require_user();
            $nickname = trim((string) input('nickname', $user['nickname']));
            $bio = trim((string) input('bio', $user['bio']));
            $phone = trim((string) input('phone', $user['phone'] ?? ''));
            if (mb_strlen($nickname) < 2 || mb_strlen($nickname) > 16) json_out(null, 400, '昵称需要 2-16 个字符');
            if ($phone !== '' && !preg_match('/^[0-9+\-\s]{6,20}$/', $phone)) json_out(null, 400, '手机号格式不正确');
            $avatar = trim((string) input('avatar', $user['avatar']));
            if (str_starts_with($avatar, 'data:') && !preg_match('#^data:image/(jpeg|png|webp);base64,#i', $avatar, $match)) {
                json_out(null, 400, '头像格式不支持，请选择 JPG、PNG 或 WebP 图片');
            }
            if (preg_match('#^data:image/(jpeg|png|webp);base64,#i', $avatar, $match)) {
                $binary = base64_decode(substr($avatar, strpos($avatar, ',') + 1), true);
                if ($binary === false || strlen($binary) < 100) json_out(null, 400, '头像数据不完整');
                if (strlen($binary) > 2 * 1024 * 1024) json_out(null, 400, '头像不能超过 2MB');
                $ext = strtolower($match[1]) === 'jpeg' ? 'jpg' : strtolower($match[1]);
                $relativeDir = 'uploads/avatars/' . date('Ym');
                $dir = GLY_ROOT . '/' . $relativeDir;
                if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
                    json_out(null, 500, '头像目录不可写');
                }
                $name = 'u' . (int) $user['id'] . '-' . bin2hex(random_bytes(5)) . '.' . $ext;
                if (file_put_contents($dir . '/' . $name, $binary) === false) {
                    json_out(null, 500, '头像保存失败');
                }
                $avatar = $relativeDir . '/' . $name;
            } elseif ($avatar !== '' && mb_strlen($avatar) > 240) {
                json_out(null, 400, '头像地址过长');
            }
            db()->prepare('UPDATE users SET nickname = ?, bio = ?, phone = ?, avatar = ? WHERE id = ?')->execute([$nickname, mb_substr($bio, 0, 200), $phone, $avatar, (int) $user['id']]);
            $stmt = db()->prepare('SELECT * FROM users WHERE id = ?');
            $stmt->execute([(int) $user['id']]);
            json_out(['user' => public_me($stmt->fetch())]);
        }

        case 'vipOrder': {
            $user = require_user();
            $planId = (int) input('planId');
            $stmt = db()->prepare('SELECT * FROM vip_plans WHERE id = ? AND active = 1');
            $stmt->execute([$planId]);
            $plan = $stmt->fetch();
            if (!$plan) json_out(null, 404, '套餐不存在');
            db()->prepare('INSERT INTO vip_orders (user_id, plan_id, amount) VALUES (?, ?, ?)')->execute([(int) $user['id'], $planId, $plan['price']]);
            json_out(['ok' => true, 'orderId' => (int) db()->lastInsertId(), 'payUrl' => null]);
        }

        case 'withdraw': {
            $user = require_user();
            $amount = (int) input('amount');
            $channel = mb_substr(trim((string) input('channel', '微信')), 0, 20);
            if ($amount <= 0 || $amount > (int) $user['coins']) json_out(null, 400, '提现金额不正确');
            db()->beginTransaction();
            try {
                db()->prepare('UPDATE users SET coins = coins - ? WHERE id = ?')->execute([$amount, (int) $user['id']]);
                db()->prepare('INSERT INTO coin_logs (user_id, amount, title, type) VALUES (?, ?, ?, "withdraw")')->execute([(int) $user['id'], -$amount, '提现至' . $channel]);
                db()->commit();
            } catch (Throwable $e) {
                db()->rollBack();
                throw $e;
            }
            notify((int) $user['id'], 'system', '提现申请已提交', '提现 ' . $amount . ' 回声币至' . $channel . '，预计 1-3 个工作日处理。');
            json_out(['ok' => true]);
        }

        case 'ticketCreate': {
            $user = require_user();
            $subject = trim((string) input('subject'));
            $content = trim((string) input('content'));
            if ($subject === '' || $content === '') json_out(null, 400, '请填写工单标题与内容');
            db()->prepare('INSERT INTO tickets (user_id, subject, content) VALUES (?, ?, ?)')->execute([(int) $user['id'], mb_substr($subject, 0, 120), $content]);
            notify((int) $user['id'], 'system', '工单已提交', '我们会在 1-2 个工作日内处理：' . $subject);
            json_out(['ok' => true, 'id' => (int) db()->lastInsertId()]);
        }

        case 'tickets': {
            $user = require_user();
            $stmt = db()->prepare('SELECT * FROM tickets WHERE user_id = ? ORDER BY id DESC LIMIT 50');
            $stmt->execute([(int) $user['id']]);
            json_out($stmt->fetchAll());
        }

        case 'history': {
            $user = require_user();
            $stmt = db()->prepare('SELECT * FROM browse_history WHERE user_id = ? ORDER BY id DESC LIMIT 50');
            $stmt->execute([(int) $user['id']]);
            $rows = $stmt->fetchAll();
            $out = [];
            foreach ($rows as $row) {
                $out[] = [
                    'id' => (int) $row['id'],
                    'type' => (string) $row['item_type'],
                    'itemId' => (int) $row['item_id'],
                    'title' => (string) $row['title'],
                    'createdAt' => format_dt($row['created_at']),
                ];
            }
            json_out($out);
        }

        case 'addHistory': {
            $user = require_user();
            $type = (string) input('type');
            if (!in_array($type, ['post', 'source', 'app'], true)) json_out(null, 400, '类型不正确');
            $itemId = (int) input('itemId');
            $title = mb_substr((string) input('title'), 0, 160);
            db()->prepare('INSERT INTO browse_history (user_id, item_type, item_id, title) VALUES (?, ?, ?, ?)')->execute([(int) $user['id'], $type, $itemId, $title]);
            json_out(['ok' => true]);
        }

        case 'adminVerify': {
            $user = require_user();
            if (!in_array($user['role'], ['admin', 'reviewer'], true)) {
                json_out(null, 403, '当前账号没有管理权限');
            }
            $key = (string) input('key');
            $emailCode = trim((string) input('emailCode'));
            $captchaToken = (string) input('captchaToken');
            $captcha = strtoupper(trim((string) input('captcha')));
            $keyHash = setting('admin_key_hash');
            if ($keyHash === '' || !password_verify($key, $keyHash)) {
                json_out(null, 403, '管理密钥不正确');
            }
            $stmt = db()->prepare('SELECT * FROM email_codes WHERE email = ? AND purpose = "admin" AND code = ? AND used = 0 AND expires_at > NOW() ORDER BY id DESC LIMIT 1');
            $stmt->execute([(string) $user['email'], $emailCode]);
            $emailRow = $stmt->fetch();
            if (!$emailRow) json_out(null, 403, '邮箱验证码不正确或已过期');
            $stmt = db()->prepare('SELECT * FROM captchas WHERE token = ? AND purpose = "admin" AND code = ? AND used = 0 AND expires_at > NOW() LIMIT 1');
            $stmt->execute([$captchaToken, $captcha]);
            $captchaRow = $stmt->fetch();
            if (!$captchaRow) json_out(null, 403, '图形验证码不正确或已过期');
            db()->prepare('UPDATE email_codes SET used = 1 WHERE id = ?')->execute([(int) $emailRow['id']]);
            db()->prepare('UPDATE captchas SET used = 1 WHERE id = ?')->execute([(int) $captchaRow['id']]);
            $token = bin2hex(random_bytes(32));
            db()->prepare('INSERT INTO admin_sessions (token, admin_id, kind, expires_at) VALUES (?, ?, "app", DATE_ADD(NOW(), INTERVAL 2 HOUR))')->execute([$token, (int) $user['id']]);
            db()->prepare('INSERT INTO audit_logs (admin_id, action, detail, ip) VALUES (?, "app_login", ?, ?)')->execute([(int) $user['id'], 'App 管理中心验证通过', client_ip()]);
            json_out(['ok' => true, 'role' => (string) $user['role'], 'adminToken' => $token]);
        }

        case 'adminReview': {
            $user = require_user();
            if (!in_array($user['role'], ['admin', 'reviewer'], true)) json_out(null, 403, '没有审核权限');
            if (!app_admin_session($user)) json_out(null, 403, '管理中心会话已过期，请重新验证');
            $id = (int) input('id');
            $type = (string) input('type');
            $approve = (bool) input('approve', false);
            $reason = mb_substr(trim((string) input('reason', '')), 0, 180);
            $map = ['post' => 'posts', 'source' => 'sources', 'app' => 'apps'];
            if (!isset($map[$type])) json_out(null, 400, '类型不正确');
            $table = $map[$type];
            $stmt = db()->prepare('SELECT * FROM ' . $table . ' WHERE id = ? LIMIT 1');
            $stmt->execute([$id]);
            $item = $stmt->fetch();
            if (!$item) json_out(null, 404, '内容不存在');
            $status = $approve ? 'published' : 'rejected';
            if ($type === 'app') {
                db()->prepare('UPDATE apps SET status = ? WHERE id = ?')->execute([$status, $id]);
            } else {
                db()->prepare('UPDATE ' . $table . ' SET status = ?, reject_reason = ? WHERE id = ?')->execute([$status, $approve ? '' : $reason, $id]);
            }
            $title = $type === 'post' ? mb_substr((string) $item['content'], 0, 30) : (string) ($item['title'] ?? $item['name'] ?? '内容');
            notify((int) $item['user_id'], 'audit', $approve ? '投稿审核通过' : '投稿未通过审核', $title . ($approve ? ' 已通过审核并发布。' : ' 未通过审核。' . ($reason !== '' ? '原因：' . $reason : '')), '', (int) $user['id']);
            db()->prepare('INSERT INTO audit_logs (admin_id, action, detail, ip) VALUES (?, ?, ?, ?)')->execute([(int) $user['id'], $approve ? 'approve' : 'reject', $type . '#' . $id . ' ' . $title, client_ip()]);
            json_out(['ok' => true]);
        }

        case 'logout': {
            $token = bearer_token();
            if ($token !== '') {
                db()->prepare('DELETE FROM user_tokens WHERE token = ?')->execute([$token]);
            }
            json_out(['ok' => true]);
        }

        default:
            json_out(null, 404, '未知的接口：' . $action);
    }
} catch (Throwable $e) {
    if ($e instanceof RuntimeException) {
        json_out(null, 400, $e->getMessage());
    }
    if (!empty($CONFIG['debug'])) {
        json_out(null, 500, $e->getMessage() . ' @' . $e->getFile() . ':' . $e->getLine());
    }
    json_out(null, 500, '服务器开小差了，请稍后再试');
}
