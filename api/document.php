<?php
/* GET ?type=pan → shows the logged-in customer their own uploaded file */
require __DIR__ . '/../includes/bootstrap.php';
$userId = require_login();

$st = db()->prepare('SELECT original_name, stored_name, mime_type FROM documents WHERE user_id = ? AND doc_type = ?');
$st->execute([$userId, (string)($_GET['type'] ?? '')]);
$doc = $st->fetch();
$path = $doc ? UPLOAD_DIR . '/' . $userId . '/' . $doc['stored_name'] : '';
if (!$doc || !is_file($path)) fail('File not found.', 404);

header_remove('Content-Type');
header('Content-Type: ' . $doc['mime_type']);
header('Content-Length: ' . filesize($path));
header('Content-Disposition: inline; filename="' . str_replace('"', '', $doc['original_name']) . '"');
readfile($path);
