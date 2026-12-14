-- =========================================================
-- LoanIsHere — MySQL / MariaDB schema
-- Import in Hostinger: hPanel → Databases → phpMyAdmin →
-- select your database → Import → choose this file → Go
-- =========================================================

SET NAMES utf8mb4;
SET time_zone = '+05:30';

-- ---------- Customers ----------
CREATE TABLE IF NOT EXISTS users (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  phone           CHAR(10)     NOT NULL,
  status          ENUM('active','blocked') NOT NULL DEFAULT 'active',
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at   DATETIME     NULL,
  last_login_ip   VARCHAR(45)  NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Personal, work, email and credit details (one row per customer)
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id                  INT UNSIGNED NOT NULL,
  full_name                VARCHAR(120) NULL,
  pan_encrypted            VARBINARY(255) NULL,      -- AES-256 encrypted, see includes/helpers.php
  pan_last4                CHAR(4)      NULL,
  dob                      DATE         NULL,
  gender                   VARCHAR(20)  NULL,
  address                  VARCHAR(255) NULL,
  city                     VARCHAR(80)  NULL,
  state                    VARCHAR(60)  NULL,
  pincode                  CHAR(6)      NULL,
  residence_type           VARCHAR(40)  NULL,
  employment_type          VARCHAR(40)  NULL,
  company                  VARCHAR(150) NULL,
  designation              VARCHAR(100) NULL,
  experience               VARCHAR(40)  NULL,
  net_salary               DECIMAL(12,2) NULL,
  salary_day               TINYINT UNSIGNED NULL,
  office_city              VARCHAR(80)  NULL,
  existing_emi             DECIMAL(12,2) NULL,
  personal_email           VARCHAR(150) NULL,
  personal_email_verified  TINYINT(1)   NOT NULL DEFAULT 0,
  official_email           VARCHAR(150) NULL,
  official_email_verified  TINYINT(1)   NOT NULL DEFAULT 0,
  cibil_score              SMALLINT UNSIGNED NULL,
  cibil_fetched_at         DATETIME     NULL,
  selfie_match_pct         TINYINT UNSIGNED NULL,
  selfie_verified_at       DATETIME     NULL,
  updated_at               DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bank_accounts (
  user_id               INT UNSIGNED NOT NULL,
  holder_name           VARCHAR(120) NULL,
  account_encrypted     VARBINARY(255) NULL,         -- AES-256 encrypted
  account_last4         CHAR(4)      NULL,
  ifsc                  CHAR(11)     NULL,
  account_type          VARCHAR(30)  NULL,
  verified              TINYINT(1)   NOT NULL DEFAULT 0,
  name_matched          VARCHAR(120) NULL,
  updated_at            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_bank_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_references (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  position   TINYINT UNSIGNED NOT NULL,
  name       VARCHAR(120) NULL,
  relation   VARCHAR(40)  NULL,
  phone      CHAR(10)     NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_ref (user_id, position),
  CONSTRAINT fk_refs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Applications, loans, payments ----------
CREATE TABLE IF NOT EXISTS loan_applications (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  lead_id       VARCHAR(20)  NOT NULL,
  user_id       INT UNSIGNED NOT NULL,
  amount        DECIMAL(12,2) NOT NULL,
  status        VARCHAR(30)  NOT NULL,                -- Documents pending / Under review / Approved / Disbursed / Rejected
  applied_on    DATETIME     NULL,
  review_at     DATETIME     NULL,
  approved_at   DATETIME     NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lead (lead_id),
  KEY idx_app_user (user_id),
  KEY idx_app_status (status),
  CONSTRAINT fk_app_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS loans (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  loan_code     VARCHAR(30)  NOT NULL,
  user_id       INT UNSIGNED NOT NULL,
  lender        VARCHAR(120) NULL,
  amount        DECIMAL(12,2) NOT NULL,
  processing_fee DECIMAL(12,2) NULL,
  gst           DECIMAL(12,2) NULL,
  net_disbursal DECIMAL(12,2) NULL,
  interest      DECIMAL(12,2) NULL,
  total_repay   DECIMAL(12,2) NULL,
  apr           DECIMAL(8,2)  NULL,
  tenure_days   SMALLINT UNSIGNED NULL,
  due_date      DATETIME     NULL,
  status        VARCHAR(30)  NOT NULL,                -- Active / Closed / Overdue
  approved_on   DATETIME     NULL,
  closed_on     DATETIME     NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_loan_code (loan_code),
  KEY idx_loan_user (user_id),
  KEY idx_loan_status (status),
  CONSTRAINT fk_loan_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS loan_payments (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  txn_id      VARCHAR(40)  NOT NULL,
  loan_id     INT UNSIGNED NOT NULL,
  user_id     INT UNSIGNED NOT NULL,
  amount      DECIMAL(12,2) NOT NULL,
  method      VARCHAR(40)  NULL,
  paid_at     DATETIME     NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_txn (txn_id),
  KEY idx_pay_loan (loan_id),
  CONSTRAINT fk_pay_loan FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE CASCADE,
  CONSTRAINT fk_pay_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- KYC documents (files are stored in /uploads, outside public access) ----------
CREATE TABLE IF NOT EXISTS documents (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id        INT UNSIGNED NOT NULL,
  doc_type       VARCHAR(40)  NOT NULL,               -- pan, aadhaarFront, payslip1, bankStatement ...
  original_name  VARCHAR(255) NOT NULL,
  stored_name    VARCHAR(100) NOT NULL,
  mime_type      VARCHAR(80)  NOT NULL,
  size_bytes     INT UNSIGNED NOT NULL,
  status         ENUM('Uploaded','Verified','Rejected') NOT NULL DEFAULT 'Uploaded',
  uploaded_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_doc (user_id, doc_type),
  CONSTRAINT fk_doc_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Activity, messages, service requests ----------
CREATE TABLE IF NOT EXISTS activity_log (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  happened_at DATETIME     NOT NULL,
  text        VARCHAR(500) NOT NULL,
  text_hash   CHAR(40)     NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_activity (user_id, happened_at, text_hash),
  CONSTRAINT fk_act_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS messages (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  sent_at     DATETIME     NOT NULL,
  channels    VARCHAR(80)  NULL,
  text        TEXT         NOT NULL,
  text_hash   CHAR(40)     NOT NULL,
  is_read     TINYINT(1)   NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_msg (user_id, sent_at, text_hash),
  CONSTRAINT fk_msg_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS service_requests (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       INT UNSIGNED NOT NULL,
  request_type  VARCHAR(80)  NOT NULL,                -- NOC, statement, etc.
  requested_at  DATETIME     NOT NULL,
  status        VARCHAR(30)  NOT NULL DEFAULT 'Open',
  PRIMARY KEY (id),
  UNIQUE KEY uq_req (user_id, request_type, requested_at),
  CONSTRAINT fk_req_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Full copy of the customer's dashboard state, so they see the same screens on any device
CREATE TABLE IF NOT EXISTS account_snapshots (
  user_id     INT UNSIGNED NOT NULL,
  data        LONGTEXT     NOT NULL,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_snap_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Login OTPs ----------
CREATE TABLE IF NOT EXISTS otp_codes (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  phone       CHAR(10)     NOT NULL,
  code_hash   VARCHAR(255) NOT NULL,                  -- password_hash() of the OTP, never the OTP itself
  expires_at  DATETIME     NOT NULL,
  attempts    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  used        TINYINT(1)   NOT NULL DEFAULT 0,
  ip          VARCHAR(45)  NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_otp_phone (phone, created_at),
  KEY idx_otp_ip (ip, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
