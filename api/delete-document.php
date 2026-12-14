<?php
/* POST {doc_type} → removes the customer's own document (not allowed once it is verified) */
require __DIR__ . '/../includes/bootstrap.php';
require_method('POST');
$userId = require_login();

$type = (string)(json_body()['doc_type'] ?? '');
$db = db();
$st = $db->prepare('SELECT id, stored_name, status FROM documents WHERE user_id = ? AND doc_type = ?');
$st->execute([$userId, $type]);
$doc = $st->fetch();
if (!$doc) json_out(['ok' => true]);
if ($doc['status'] === 'Verified') fail('A verified document can\'t be removed.', 409);

@unlink(UPLOAD_DIR . '/' . $userId . '/' . $doc['stored_name']);
$db->prepare('DELETE FROM documents WHERE id = ?')->execute([$doc['id']]);
json_out(['ok' => true]);
