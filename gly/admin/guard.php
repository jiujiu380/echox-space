<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$currentAdmin = admin_logged_in();
if (!$currentAdmin) {
    $next = basename($_SERVER['PHP_SELF'] ?? 'index.php');
    header('Location: login.php?next=' . urlencode($next));
    exit;
}
$ADMIN = $currentAdmin;
