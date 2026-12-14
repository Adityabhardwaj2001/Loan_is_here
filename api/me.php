<?php
/* GET → is this browser logged in? If yes, returns the saved account */
require __DIR__ . '/../includes/bootstrap.php';
require __DIR__ . '/../includes/account.php';

$userId = current_user_id();
if (!$userId) json_out(['ok' => true, 'loggedIn' => false]);

$st = db()->prepare("SELECT phone, status FROM users WHERE id = ?");
$st->execute([$userId]);
$u = $st->fetch();
if (!$u || $u['status'] !== 'active') {
    $_SESSION = [];
    session_destroy();
    json_out(['ok' => true, 'loggedIn' => false]);
}
json_out(['ok' => true, 'loggedIn' => true, 'phone' => $u['phone'], 'account' => load_account($userId)]);
