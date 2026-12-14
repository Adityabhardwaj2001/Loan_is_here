<?php
/* POST multipart {doc_type, file} → stores a KYC document in /uploads (not web-accessible) */
require __DIR__ . '/../includes/bootstrap.php';
require_method('POST');
$userId = require_login();

const DOC_TYPES = ['salary1', 'salary2', 'salary3', 'bank', 'pan', 'aadhaarF', 'aadhaarB', 'address', 'empId'];
const ALLOWED   = ['application/pdf' => 'pdf', 'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/heic' => 'heic', 'image/heif' => 'heif'];

$type = (string)($_POST['doc_type'] ?? '');
if (!in_array($type, DOC_TYPES, true)) fail('Unknown document type.');

$f = $_FILES['file'] ?? null;
if (!$f || ($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    $tooBig = in_array($f['error'] ?? 0, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true);
    fail($tooBig ? 'File is too large.' : 'Upload failed. Please try again.');
}
$maxMb = (int)cfg('upload_max_mb', 5);
if ($f['size'] > $maxMb * 1048576) fail("File is too large. Max $maxMb MB.");

// Trust the file's real content, not its name
$mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) ?: '';
if (!isset(ALLOWED[$mime])) fail('Upload a PDF, JPG or PNG.');
if ($type === 'bank' && $mime !== 'application/pdf') fail('Please upload a PDF file.');   // same rule as the website

$dir = UPLOAD_DIR . '/' . $userId;
if (!is_dir($dir) && !mkdir($dir, 0750, true)) throw new RuntimeException('Cannot create upload folder');

$stored = $type . '-' . bin2hex(random_bytes(8)) . '.' . ALLOWED[$mime];
if (!move_uploaded_file($f['tmp_name'], "$dir/$stored")) throw new RuntimeException('move_uploaded_file failed');
chmod("$dir/$stored", 0640);

$db = db();
// Replace an earlier file of the same type
$st = $db->prepare('SELECT stored_name FROM documents WHERE user_id = ? AND doc_type = ?');
$st->execute([$userId, $type]);
if ($old = $st->fetchColumn()) @unlink("$dir/$old");

$db->prepare('INSERT INTO documents (user_id, doc_type, original_name, stored_name, mime_type, size_bytes, status, uploaded_at)
              VALUES (?, ?, ?, ?, ?, ?, "Uploaded", NOW())
              ON DUPLICATE KEY UPDATE original_name = VALUES(original_name), stored_name = VALUES(stored_name),
                mime_type = VALUES(mime_type), size_bytes = VALUES(size_bytes), status = "Uploaded", uploaded_at = NOW()')
   ->execute([$userId, $type, mb_substr(basename((string)$f['name']), 0, 255), $stored, $mime, (int)$f['size']]);

$st = $db->prepare('SELECT id, uploaded_at FROM documents WHERE user_id = ? AND doc_type = ?');
$st->execute([$userId, $type]);
$row = $st->fetch();
json_out(['ok' => true, 'id' => (int)$row['id'], 'uploaded_at' => date('c', strtotime($row['uploaded_at']))]);
