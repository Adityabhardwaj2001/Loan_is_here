# LoanIsHere — project structure

```
loanishere/                         GitHub repo root = Hostinger public_html
│
├── index.html                      Website page (HTML only; loads the CSS and JS below)
├── .htaccess                       Blocks includes/ uploads/ database/, security headers, caching
├── .gitignore                      Keeps includes/config.php and uploads/* out of GitHub
├── README.md                       Setup guide for Hostinger
├── STRUCTURE.md                    This file
│
├── assets/                         PUBLIC — everything the browser downloads
│   ├── css/
│   │   └── style.css               All website styles, light + dark theme
│   ├── js/
│   │   ├── api.js                  Connection to the backend: OTP login, auto-save, uploads, logout
│   │   └── app.js                  Website logic: calculator, profile steps, apply flow, dashboard
│   ├── img/
│   │   ├── logo.png                Logo for light theme (also favicon)
│   │   ├── logo-dark.png           Logo for dark theme
│   │   └── video-poster.jpg        First frame of the hero video
│   └── media/
│       └── hero-video.mp4          Hero section video
│
├── api/                            PUBLIC endpoints (JSON in, JSON out)
│   ├── send-otp.php                POST {phone}            → sends 6-digit login OTP (rate-limited)
│   ├── verify-otp.php              POST {phone, otp}       → logs in / creates customer, returns saved account
│   ├── me.php                      GET                     → {loggedIn, account} for this browser
│   ├── sync.php                    POST {account}          → saves the whole account (login required)
│   ├── upload.php                  POST form {doc_type, file} → stores a KYC document (PDF/JPG/PNG, max 5 MB)
│   ├── delete-document.php         POST {doc_type}         → removes a document (not if Verified)
│   ├── document.php                GET ?type=pan           → customer views own file
│   └── logout.php                  POST                    → ends the session
│
├── includes/                       PRIVATE — blocked from the browser
│   ├── config.sample.php           Template for settings
│   ├── config.php                  Real settings (DB password, app_key) — create on server only
│   ├── bootstrap.php               Loaded by every api/ file: config, errors, session
│   ├── helpers.php                 db(), json_out(), CSRF check, validation, AES-256 encryption
│   ├── account.php                 load_account() / save_account(): snapshot + all tables
│   └── sms.php                     send_otp_sms() — plug in your SMS provider here
│
├── database/                       PRIVATE
│   └── schema.sql                  Creates all 13 tables — import once in phpMyAdmin
│
└── uploads/                        PRIVATE — customer documents
    ├── .htaccess                   Denies all browser access
    └── <user_id>/                  One folder per customer, created automatically
        └── pan-3f9a1c….pdf         Random file names; original name kept in the database
```

## How a request flows

```
Browser (assets/js/app.js)
   │  every change calls save()
   ▼
assets/js/api.js  ──POST api/sync.php──►  includes/account.php
                                           ├─ account_snapshots (full copy, encrypted)
                                           ├─ user_profiles, bank_accounts, user_references
                                           ├─ loan_applications, loans, loan_payments
                                           └─ activity_log, messages, service_requests
```

## Database tables

| Table | One row per | Key columns |
|---|---|---|
| users | customer | phone (unique), status active/blocked, last_login_at |
| user_profiles | customer | name, PAN (encrypted + last 4), DOB, address, salary, salary day, emails, CIBIL score, selfie match |
| bank_accounts | customer | holder, account no. (encrypted + last 4), IFSC, verified |
| user_references | reference | name, relation, phone |
| loan_applications | application | lead_id, amount, status, applied/approved dates |
| loans | loan | loan_code, amount, fee, GST, net disbursal, interest, total, APR, due date, status |
| loan_payments | payment | txn_id, loan, amount, method, paid_at |
| documents | document | doc_type, original name, stored file, size, status Uploaded/Verified/Rejected |
| activity_log | event | what the customer did and when |
| messages | SMS/WhatsApp notice | text, channels, read |
| service_requests | request | NOC, statement etc., status |
| account_snapshots | customer | full dashboard state (encrypted JSON) so it shows the same on any device |
| otp_codes | OTP sent | phone, hashed code, expiry, attempts |

## Security built in
- OTP stored only as a hash; 5-minute expiry; 5 wrong tries max; 5 OTPs per number per hour, 20 per IP per hour
- Session cookie: HttpOnly, SameSite=Lax, Secure on HTTPS; new session ID after login
- Every POST needs the `X-Requested-With: LoanIsHere` header and the CSRF token
- PAN, bank account number and the account snapshot are AES-256-GCM encrypted with `app_key`
- A customer can only read or write their own rows; application/loan IDs owned by someone else are refused and logged
- Uploads: real file type checked (not just the name), random file names, folder blocked from the web
- All SQL uses prepared statements
