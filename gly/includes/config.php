<?php
declare(strict_types=1);

define('GLY_ROOT', dirname(__DIR__));
$configFile = GLY_ROOT . '/config.php';

if (!is_file($configFile)) {
    if (PHP_SAPI !== 'cli') {
        header('Location: install.php');
        exit;
    }
    fwrite(STDERR, "gly is not installed.\n");
    exit(1);
}

$CONFIG = require $configFile;
date_default_timezone_set($CONFIG['timezone'] ?? 'Asia/Shanghai');

if (!empty($CONFIG['debug'])) {
    ini_set('display_errors', '1');
    error_reporting(E_ALL);
} else {
    ini_set('display_errors', '0');
}

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/functions.php';
