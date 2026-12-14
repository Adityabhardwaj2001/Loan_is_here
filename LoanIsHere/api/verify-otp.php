<?php
/* POST {phone, otp} → checks the OTP, creates the customer if new, starts the session */
require __DIR__ . '/../includes/bootstrap.php';
require __DIR__ . '/../includes/account.php';
require_method('POST');

$body  = json_body();
$phone = preg_replace('/\D/', '', (string)($body['phone'] ?? ''));
$otp   = preg_replace('/\D/', '', (string)($body['otp'] ?? ''));
if (!valid_phone($phone) || strlen($otp) !== 6) fail('Enter the 6-digit OTP.');

$db = db();
$st = $db->prepare('SELECT id, code_hash, attempts FROM otp_codes
                    WHERE phone = ? AND used = 0 AND expires_at > NOW()
                    ORDER BY id DESC LIMIT 1');
$st->execute([$phone]);
$row = $st->fetch();
if (!$row) fail('This OTP has expired. Tap "Resend OTP" to get a new one.');
if ((int)$row['attempts'] >= (int)cfg('otp_max_attempts', 5)) {
    $db->prepare('UPDATE otp_codes SET used = 1 WHERE id = ?')->execute([$row['id']]);
    fail('Too many wrong attempts. Tap "Resend OTP" to get a new one.', 429);
}
if (!password_verify($otp, $row['code_hash'])) {
    $db->prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?')->execute([$row['id']]);
    $left = (int)cfg('otp_max_attempts', 5) - (int)$row['attempts'] - 1;
    fail($left > 0 ? "Wrong OTP. $left attempt" . ($left > 1 ? 's' : '') . ' left.' : 'Wrong OTP. Tap "Resend OTP" to get a new one.');
}
$db->prepare('UPDATE otp_codes SET used = 1 WHERE id = ?')->execute([$row['id']]);

// Find or create the customer
$st = $db->prepare('SELECT id, status FROM users WHERE phone = ?');
$st->execute([$phone]);
$user = $st->fetch();
if ($user && $user['status'] === 'blocked') fail('This number is blocked. Please contact support.', 403);
if (!$user) {
    $db->prepare('INSERT INTO users (phone) VALUES (?)')->execute([$phone]);
    $userId = (int)$db->lastInsertId();
    $isNew = true;
} else {
    $userId = (int)$user['id'];
    $isNew = false;
}
$db->prepare('UPDATE users SET last_login_at = NOW(), last_login_ip = ? WHERE id = ?')->execute([client_ip(), $userId]);

session_regenerate_id(true);
$_SESSION['user_id'] = $userId;
$_SESSION['phone']   = $phone;
$_SESSION['csrf']    = bin2hex(random_bytes(16));

json_out(['ok' => true, 'new' => $isNew, 'account' => load_account($userId)]);
