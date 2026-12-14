<?php
/* POST {account} → saves the customer's whole account (snapshot + database tables) */
require __DIR__ . '/../includes/bootstrap.php';
require __DIR__ . '/../includes/account.php';
require_method('POST');
$userId = require_login();

$account = json_body()['account'] ?? null;
if (!is_array($account)) fail('Nothing to save.');

save_account($userId, (string)$_SESSION['phone'], $account);
json_out(['ok' => true, 'saved_at' => date('c')]);
