<?php
/* Loaded by every file in api/. Sets up config, database, session and JSON helpers. */
declare(strict_types=1);

error_reporting(E_ALL);
ini_set('display_errors', '0');
ini_set('log_errors', '1');
date_default_timezone_set('Asia/Kolkata');

const ROOT_DIR   = __DIR__ . '/..';
const UPLOAD_DIR = ROOT_DIR . '/uploads';

$configFile = __DIR__ . '/config.php';
if (!is_file($configFile)) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'Server not configured: copy includes/config.sample.php to includes/config.php']);
    exit;
}
$CONFIG = require $configFile;

require __DIR__ . '/helpers.php';
require __DIR__ . '/sms.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('Referrer-Policy: same-origin');

set_exception_handler(function (Throwable $e) {
    error_log('[LoanIsHere] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    json_out(['ok' => false, 'error' => 'Something went wrong on our side. Please try again.'], 500);
});

start_session();
