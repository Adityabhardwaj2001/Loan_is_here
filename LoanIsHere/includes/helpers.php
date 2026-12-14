<?php
declare(strict_types=1);

/* ---------- Config + database ---------- */
function cfg(string $key, $default = null) {
    global $CONFIG;
    return $CONFIG[$key] ?? $default;
}

function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . cfg('db_host') . ';dbname=' . cfg('db_name') . ';charset=utf8mb4';
        $pdo = new PDO($dsn, cfg('db_user'), cfg('db_pass'), [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
        $pdo->exec("SET time_zone = '+05:30'");
    }
    return $pdo;
}

/* ---------- Requests + responses ---------- */
function json_out(array $data, int $status = 200): void {
    http_response_code($status);
    if (!empty($_SESSION['csrf'])) $data['csrf'] = $_SESSION['csrf'];
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $status = 400): void {
    json_out(['ok' => false, 'error' => $message], $status);
}

function require_method(string $method): void {
    if ($_SERVER['REQUEST_METHOD'] !== $method) fail('Method not allowed', 405);
    if ($method === 'POST') check_csrf();
}

function json_body(): array {
    $raw = file_get_contents('php://input') ?: '';
    if (strlen($raw) > 4 * 1024 * 1024) fail('Request too large', 413);
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function client_ip(): string {
    return substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 45);
}

/* ---------- Session + CSRF ---------- */
function start_session(): void {
    $days = (int) cfg('session_days', 7);
    session_name('LIHSESS');
    session_set_cookie_params([
        'lifetime' => $days * 86400,
        'path'     => '/',
        'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    ini_set('session.gc_maxlifetime', (string)($days * 86400));
    ini_set('session.use_strict_mode', '1');
    session_start();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
}

function check_csrf(): void {
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $xrw  = $_SERVER['HTTP_X_REQUESTED_WITH'] ?? '';
    // A first request may not have the token yet; the custom header alone blocks cross-site form posts.
    if ($xrw !== 'LoanIsHere') fail('Bad request', 400);
    if ($sent !== '' && !hash_equals($_SESSION['csrf'] ?? '', $sent)) fail('Your session expired. Please refresh the page.', 419);
}

function current_user_id(): ?int {
    return isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : null;
}

function require_login(): int {
    $id = current_user_id();
    if (!$id) fail('Please log in again.', 401);
    return $id;
}

/* ---------- Validation ---------- */
function valid_phone(string $p): bool { return (bool) preg_match('/^[6-9]\d{9}$/', $p); }

function str_or_null($v, int $max = 255): ?string {
    if ($v === null) return null;
    $v = trim((string) $v);
    return $v === '' ? null : mb_substr($v, 0, $max);
}

function num_or_null($v): ?float {
    if ($v === null || $v === '') return null;
    $v = preg_replace('/[^\d.]/', '', (string) $v);
    return $v === '' ? null : (float) $v;
}

/** ISO date string from the browser → 'Y-m-d H:i:s' in IST, or null */
function dt_or_null($v): ?string {
    if (!$v || !is_string($v)) return null;
    try {
        $d = new DateTime($v);
        $d->setTimezone(new DateTimeZone('Asia/Kolkata'));
        return $d->format('Y-m-d H:i:s');
    } catch (Exception $e) { return null; }
}

function date_or_null($v): ?string {
    return (is_string($v) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $v)) ? $v : null;
}

/* ---------- Encryption for PAN and bank account numbers ---------- */
function app_key(): string {
    $hex = (string) cfg('app_key', '');
    if (!preg_match('/^[0-9a-f]{64}$/i', $hex)) throw new RuntimeException('app_key in config.php must be 64 hex characters');
    return hex2bin($hex);
}

function encrypt_value(?string $plain): ?string {
    if ($plain === null || $plain === '') return null;
    $iv = random_bytes(12);
    $tag = '';
    $cipher = openssl_encrypt($plain, 'aes-256-gcm', app_key(), OPENSSL_RAW_DATA, $iv, $tag);
    return $iv . $tag . $cipher;
}

function decrypt_value(?string $blob): ?string {
    if ($blob === null || strlen($blob) < 29) return null;
    $iv = substr($blob, 0, 12); $tag = substr($blob, 12, 16); $cipher = substr($blob, 28);
    $plain = openssl_decrypt($cipher, 'aes-256-gcm', app_key(), OPENSSL_RAW_DATA, $iv, $tag);
    return $plain === false ? null : $plain;
}
