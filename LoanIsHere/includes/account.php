<?php
declare(strict_types=1);

/*
 * Reading and saving a customer's account.
 *
 * The website keeps the whole customer state in one object (personal details, work,
 * bank, application, loans, payments...). We store:
 *   1. a full copy in account_snapshots, so the customer sees the same dashboard on any device
 *   2. the important fields in proper tables (user_profiles, loans, ...), so you can
 *      search, report and work on them in phpMyAdmin or an admin panel.
 *
 * IMPORTANT: application status, approvals, CIBIL scores and payments still come from
 * the browser's demo logic. Before real money moves, these decisions must be made on
 * the server (credit team / admin panel / bureau + payment-gateway APIs), not in the browser.
 */

const SNAPSHOT_MAX_BYTES = 3 * 1024 * 1024;

function load_account(int $userId): ?array {
    $db = db();
    $st = $db->prepare('SELECT data FROM account_snapshots WHERE user_id = ?');
    $st->execute([$userId]);
    $stored = (string)$st->fetchColumn();
    // Snapshot is encrypted because it contains PAN and bank numbers
    $json = str_starts_with($stored, 'enc:') ? decrypt_value(base64_decode(substr($stored, 4))) : $stored;
    $account = $json ? json_decode((string)$json, true) : null;
    if (!is_array($account)) return null;

    // Document status set on the server (e.g. "Verified" by your team) wins over the browser copy
    $st = $db->prepare('SELECT id, doc_type, status FROM documents WHERE user_id = ?');
    $st->execute([$userId]);
    $serverDocs = [];
    foreach ($st->fetchAll() as $d) $serverDocs[$d['doc_type']] = $d;
    $docs = is_array($account['docs'] ?? null) ? $account['docs'] : [];
    foreach ($docs as $type => $info) {
        if (!isset($serverDocs[$type])) { unset($docs[$type]); continue; }   // file is gone on the server
        $docs[$type]['status'] = $serverDocs[$type]['status'];
        $docs[$type]['fileId'] = (int)$serverDocs[$type]['id'];
    }
    $account['docs'] = (object)$docs;
    unset($account['loggedIn']);
    return $account;
}

function save_account(int $userId, string $phone, array $a): void {
    $a['phone'] = $phone;            // the logged-in number always wins
    $a['ownerPhone'] = $phone;
    unset($a['loggedIn']);

    $json = json_encode($a, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false || strlen($json) > SNAPSHOT_MAX_BYTES) fail('Account data is too large to save.', 413);

    $db = db();
    $db->beginTransaction();
    try {
        $db->prepare('INSERT INTO account_snapshots (user_id, data) VALUES (?, ?)
                      ON DUPLICATE KEY UPDATE data = VALUES(data)')->execute([$userId, 'enc:' . base64_encode(encrypt_value($json))]);
        save_profile($db, $userId, $a);
        save_bank($db, $userId, (array)($a['bank'] ?? []));
        save_references($db, $userId, (array)($a['refs'] ?? []));
        save_application($db, $userId, $a['app'] ?? null);
        save_loans($db, $userId, $a);
        save_log_rows($db, $userId, $a);
        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        throw $e;
    }
}

function save_profile(PDO $db, int $userId, array $a): void {
    $p  = (array)($a['personal'] ?? []);
    $w  = (array)($a['work'] ?? []);
    $e  = (array)($a['email'] ?? []);
    $b  = (array)($a['bureau'] ?? []);
    $s  = is_array($a['selfie'] ?? null) ? $a['selfie'] : [];
    $pan = strtoupper((string)($p['pan'] ?? ''));
    $pan = preg_match('/^[A-Z]{5}\d{4}[A-Z]$/', $pan) ? $pan : null;
    $score = isset($b['score']) && is_numeric($b['score']) ? max(300, min(900, (int)$b['score'])) : null;

    $sql = 'INSERT INTO user_profiles (user_id, full_name, pan_encrypted, pan_last4, dob, gender, address, city, state, pincode,
              residence_type, employment_type, company, designation, experience, net_salary, salary_day, office_city, existing_emi,
              personal_email, personal_email_verified, official_email, official_email_verified, cibil_score, cibil_fetched_at,
              selfie_match_pct, selfie_verified_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            ON DUPLICATE KEY UPDATE full_name=VALUES(full_name), pan_encrypted=VALUES(pan_encrypted), pan_last4=VALUES(pan_last4),
              dob=VALUES(dob), gender=VALUES(gender), address=VALUES(address), city=VALUES(city), state=VALUES(state),
              pincode=VALUES(pincode), residence_type=VALUES(residence_type), employment_type=VALUES(employment_type),
              company=VALUES(company), designation=VALUES(designation), experience=VALUES(experience), net_salary=VALUES(net_salary),
              salary_day=VALUES(salary_day), office_city=VALUES(office_city), existing_emi=VALUES(existing_emi),
              personal_email=VALUES(personal_email), personal_email_verified=VALUES(personal_email_verified),
              official_email=VALUES(official_email), official_email_verified=VALUES(official_email_verified),
              cibil_score=VALUES(cibil_score), cibil_fetched_at=VALUES(cibil_fetched_at),
              selfie_match_pct=VALUES(selfie_match_pct), selfie_verified_at=VALUES(selfie_verified_at)';
    $pin = preg_replace('/\D/', '', (string)($p['pincode'] ?? ''));
    $day = (int)($w['salaryDay'] ?? 0);
    $db->prepare($sql)->execute([
        $userId,
        str_or_null($p['name'] ?? null, 120),
        encrypt_value($pan), $pan ? substr($pan, -4) : null,
        date_or_null($p['dob'] ?? null),
        str_or_null($p['gender'] ?? null, 20),
        str_or_null($p['address'] ?? null, 255),
        str_or_null($p['city'] ?? null, 80),
        str_or_null($p['state'] ?? null, 60),
        strlen($pin) === 6 ? $pin : null,
        str_or_null($p['residence'] ?? null, 40),
        str_or_null($w['type'] ?? null, 40),
        str_or_null($w['company'] ?? null, 150),
        str_or_null($w['designation'] ?? null, 100),
        str_or_null($w['experience'] ?? null, 40),
        num_or_null($w['salary'] ?? null),
        ($day >= 1 && $day <= 31) ? $day : null,
        str_or_null($w['officeCity'] ?? null, 80),
        num_or_null($w['emi'] ?? null),
        filter_var($e['personal'] ?? '', FILTER_VALIDATE_EMAIL) ?: null,
        !empty($e['personalVerified']) ? 1 : 0,
        filter_var($e['official'] ?? '', FILTER_VALIDATE_EMAIL) ?: null,
        !empty($e['officialVerified']) ? 1 : 0,
        $score,
        dt_or_null($b['fetchedOn'] ?? null),
        isset($s['match']) && is_numeric($s['match']) ? max(0, min(100, (int)$s['match'])) : null,
        !empty($s['matched']) ? dt_or_null($s['at'] ?? null) : null,
    ]);
}

function save_bank(PDO $db, int $userId, array $b): void {
    $acc  = preg_replace('/\D/', '', (string)($b['acc'] ?? ''));
    $ifsc = strtoupper((string)($b['ifsc'] ?? ''));
    $db->prepare('INSERT INTO bank_accounts (user_id, holder_name, account_encrypted, account_last4, ifsc, account_type, verified, name_matched)
                  VALUES (?,?,?,?,?,?,?,?)
                  ON DUPLICATE KEY UPDATE holder_name=VALUES(holder_name), account_encrypted=VALUES(account_encrypted),
                    account_last4=VALUES(account_last4), ifsc=VALUES(ifsc), account_type=VALUES(account_type),
                    verified=VALUES(verified), name_matched=VALUES(name_matched)')
       ->execute([
           $userId,
           str_or_null($b['holder'] ?? null, 120),
           $acc !== '' ? encrypt_value($acc) : null,
           $acc !== '' ? substr($acc, -4) : null,
           preg_match('/^[A-Z]{4}0[A-Z0-9]{6}$/', $ifsc) ? $ifsc : null,
           str_or_null($b['type'] ?? null, 30),
           !empty($b['verified']) ? 1 : 0,
           str_or_null($b['nameMatched'] ?? null, 120),
       ]);
}

function save_references(PDO $db, int $userId, array $refs): void {
    $st = $db->prepare('INSERT INTO user_references (user_id, position, name, relation, phone) VALUES (?,?,?,?,?)
                        ON DUPLICATE KEY UPDATE name=VALUES(name), relation=VALUES(relation), phone=VALUES(phone)');
    foreach (array_slice(array_values($refs), 0, 5) as $i => $r) {
        if (!is_array($r)) continue;
        $ph = preg_replace('/\D/', '', (string)($r['phone'] ?? ''));
        $st->execute([$userId, $i + 1, str_or_null($r['name'] ?? null, 120), str_or_null($r['relation'] ?? null, 40), valid_phone($ph) ? $ph : null]);
    }
}

/** true if the code is free or already belongs to this customer */
function owned_or_free(PDO $db, string $table, string $col, string $code, int $userId): bool {
    $st = $db->prepare("SELECT user_id FROM $table WHERE $col = ?");
    $st->execute([$code]);
    $owner = $st->fetchColumn();
    if ($owner !== false && (int)$owner !== $userId) {
        error_log("[LoanIsHere] user $userId tried to write $table.$col=$code owned by user $owner");
        return false;
    }
    return true;
}

function save_application(PDO $db, int $userId, $app): void {
    if (!is_array($app)) return;
    $lead = preg_replace('/[^A-Za-z0-9-]/', '', (string)($app['leadId'] ?? ''));
    $amount = num_or_null($app['amount'] ?? null);
    if ($lead === '' || $amount === null || !owned_or_free($db, 'loan_applications', 'lead_id', $lead, $userId)) return;
    $db->prepare('INSERT INTO loan_applications (lead_id, user_id, amount, status, applied_on, review_at, approved_at)
                  VALUES (?,?,?,?,?,?,?)
                  ON DUPLICATE KEY UPDATE amount=VALUES(amount), status=VALUES(status), review_at=VALUES(review_at), approved_at=VALUES(approved_at)')
       ->execute([$lead, $userId, $amount, str_or_null($app['status'] ?? 'Documents pending', 30) ?? 'Documents pending',
                  dt_or_null($app['appliedOn'] ?? null), dt_or_null($app['reviewAt'] ?? null), dt_or_null($app['approvedAt'] ?? null)]);
}

function save_loans(PDO $db, int $userId, array $a): void {
    // Current loan has full details; history has a summary of older ones
    $loans = [];
    foreach ((array)($a['history'] ?? []) as $h) if (is_array($h) && !empty($h['id'])) $loans[(string)$h['id']] = $h;
    if (is_array($a['loan'] ?? null) && !empty($a['loan']['id'])) {
        $id = (string)$a['loan']['id'];
        $loans[$id] = array_merge($loans[$id] ?? [], $a['loan']);
    }

    $up = $db->prepare('INSERT INTO loans (loan_code, user_id, lender, amount, processing_fee, gst, net_disbursal, interest, total_repay, apr,
                          tenure_days, due_date, status, approved_on, closed_on)
                        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                        ON DUPLICATE KEY UPDATE lender=COALESCE(VALUES(lender), lender), amount=VALUES(amount),
                          processing_fee=COALESCE(VALUES(processing_fee), processing_fee), gst=COALESCE(VALUES(gst), gst),
                          net_disbursal=COALESCE(VALUES(net_disbursal), net_disbursal), interest=COALESCE(VALUES(interest), interest),
                          total_repay=COALESCE(VALUES(total_repay), total_repay), apr=COALESCE(VALUES(apr), apr),
                          tenure_days=COALESCE(VALUES(tenure_days), tenure_days), due_date=COALESCE(VALUES(due_date), due_date),
                          status=VALUES(status), approved_on=COALESCE(VALUES(approved_on), approved_on), closed_on=VALUES(closed_on)');
    $pay = $db->prepare('INSERT IGNORE INTO loan_payments (txn_id, loan_id, user_id, amount, method, paid_at) VALUES (?,?,?,?,?,?)');
    $idOf = $db->prepare('SELECT id FROM loans WHERE loan_code = ?');

    foreach ($loans as $code => $L) {
        $code = preg_replace('/[^A-Za-z0-9-]/', '', $code);
        $amount = num_or_null($L['amount'] ?? null);
        if ($code === '' || $amount === null || !owned_or_free($db, 'loans', 'loan_code', $code, $userId)) continue;
        $up->execute([
            $code, $userId, str_or_null($L['lender'] ?? null, 120), $amount,
            num_or_null($L['fee'] ?? null), num_or_null($L['gst'] ?? null), num_or_null($L['net'] ?? null),
            num_or_null($L['interest'] ?? null), num_or_null($L['total'] ?? null),
            isset($L['apr']) && is_numeric($L['apr']) ? round((float)$L['apr'], 2) : null,
            isset($L['days']) && is_numeric($L['days']) ? (int)$L['days'] : null,
            dt_or_null($L['due'] ?? null), str_or_null($L['status'] ?? 'Active', 30) ?? 'Active',
            dt_or_null($L['approvedOn'] ?? null), dt_or_null($L['closedOn'] ?? null),
        ]);
        $idOf->execute([$code]);
        $loanId = (int)$idOf->fetchColumn();
        foreach ((array)($L['payments'] ?? []) as $p) {
            if (!is_array($p) || empty($p['id']) || num_or_null($p['amount'] ?? null) === null) continue;
            $txn = preg_replace('/[^A-Za-z0-9-]/', '', (string)$p['id']);
            $pay->execute([$txn, $loanId, $userId, num_or_null($p['amount']), str_or_null($p['method'] ?? null, 40), dt_or_null($p['at'] ?? null)]);
        }
    }
}

function save_log_rows(PDO $db, int $userId, array $a): void {
    $act = $db->prepare('INSERT IGNORE INTO activity_log (user_id, happened_at, text, text_hash) VALUES (?,?,?,?)');
    foreach (array_slice((array)($a['activity'] ?? []), -200) as $r) {
        $at = dt_or_null($r['at'] ?? null); $t = str_or_null($r['text'] ?? null, 500);
        if ($at && $t) $act->execute([$userId, $at, $t, sha1($t)]);
    }

    $msg = $db->prepare('INSERT INTO messages (user_id, sent_at, channels, text, text_hash, is_read) VALUES (?,?,?,?,?,?)
                         ON DUPLICATE KEY UPDATE is_read = VALUES(is_read)');
    foreach (array_slice((array)($a['messages'] ?? []), -200) as $m) {
        $at = dt_or_null($m['at'] ?? null); $t = str_or_null($m['text'] ?? null, 2000);
        if (!$at || !$t) continue;
        $ch = is_array($m['channels'] ?? null) ? mb_substr(implode(', ', array_map('strval', $m['channels'])), 0, 80) : null;
        $msg->execute([$userId, $at, $ch, $t, sha1($t), !empty($m['read']) ? 1 : 0]);
    }

    $req = $db->prepare('INSERT IGNORE INTO service_requests (user_id, request_type, requested_at) VALUES (?,?,?)');
    foreach (array_slice((array)($a['letters'] ?? []), -100) as $l) {
        $at = dt_or_null($l['at'] ?? null); $t = str_or_null($l['type'] ?? null, 80);
        if ($at && $t) $req->execute([$userId, $t, $at]);
    }
}
