<?php
/* =========================================================
   LoanIsHere — settings
   1. Copy this file to config.php (same folder)
   2. Fill in your Hostinger database details
   3. Never commit config.php to GitHub (it is in .gitignore)
   ========================================================= */
return [
    // hPanel → Databases → Management (MySQL database, user, password)
    'db_host' => 'localhost',
    'db_name' => 'u123456789_loanishere',
    'db_user' => 'u123456789_lihuser',
    'db_pass' => 'CHANGE_ME',

    // 64 random hex characters. Generate one at the command line:
    //   php -r "echo bin2hex(random_bytes(32));"
    // Used to encrypt PAN and bank account numbers. Never change it after customers sign up.
    'app_key' => 'CHANGE_ME_TO_64_HEX_CHARACTERS',

    // true  = OTP is shown on screen ("Auto-fill test code"); for testing only
    // false = OTP goes only by SMS. MUST be false before real customers use the site.
    'dev_mode' => true,

    // SMS provider for login OTPs: 'none' (dev only) or 'msg91' — see includes/sms.php
    'sms_provider' => 'none',
    'msg91_authkey' => '',
    'msg91_template_id' => '',   // DLT-approved OTP template

    // Login rules
    'otp_ttl_minutes'      => 5,
    'otp_max_attempts'     => 5,
    'otp_max_per_hour'     => 5,    // per mobile number
    'otp_max_per_ip_hour'  => 20,
    'session_days'         => 7,

    // Uploads
    'upload_max_mb' => 5,
];
