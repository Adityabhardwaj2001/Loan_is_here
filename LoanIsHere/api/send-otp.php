<?php
/* POST {phone} → creates a 6-digit OTP, stores its hash, sends it by SMS */
require __DIR__ . '/../includes/bootstrap.php';
require_method('POST');

$phone = preg_replace('/\D/', '', (string)(json_body()['phone'] ?? ''));
if (!valid_phone($phone)) fail('Enter a valid 10-digit mobile number.');

$db = db();
$ip = client_ip();

// Rate limits: per number and per IP, over the last hour
$st = $db->prepare('SELECT COUNT(*) FROM otp_codes WHERE phone = ? AND created_at > (NOW() - INTERVAL 1 HOUR)');
$st->execute([$phone]);
if ((int)$st->fetchColumn() >= (int)cfg('otp_max_per_hour', 5)) fail('Too many OTP requests. Please try again after an hour.', 429);

$st = $db->prepare('SELECT COUNT(*) FROM otp_codes WHERE ip = ? AND created_at > (NOW() - INTERVAL 1 HOUR)');
$st->execute([$ip]);
if ((int)$st->fetchColumn() >= (int)cfg('otp_max_per_ip_hour', 20)) fail('Too many OTP requests from this network. Please try later.', 429);

// Blocked customers can't log in
$st = $db->prepare("SELECT status FROM users WHERE phone = ?");
$st->execute([$phone]);
if ($st->fetchColumn() === 'blocked') fail('This number is blocked. Please contact support.', 403);

$otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

// Older unused codes for this number stop working
$db->prepare('UPDATE otp_codes SET used = 1 WHERE phone = ? AND used = 0')->execute([$phone]);
$db->prepare('INSERT INTO otp_codes (phone, code_hash, expires_at, ip) VALUES (?, ?, NOW() + INTERVAL ? MINUTE, ?)')
   ->execute([$phone, password_hash($otp, PASSWORD_DEFAULT), (int)cfg('otp_ttl_minutes', 5), $ip]);

if (!send_otp_sms($phone, $otp)) fail("Couldn't send the OTP right now. Please try again in a minute.", 502);

$out = ['ok' => true, 'message' => 'OTP sent'];
if (cfg('dev_mode')) $out['dev_otp'] = $otp;   // test mode only
json_out($out);
