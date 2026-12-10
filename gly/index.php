<?php
declare(strict_types=1);
if (is_file(__DIR__ . '/config.php')) {
    header('Location: admin/');
} else {
    header('Location: install.php');
}
exit;
