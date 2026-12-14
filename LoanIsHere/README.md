# LoanIsHere — website + PHP/MySQL backend (Hostinger)

Customer login (mobile OTP), profile, application, documents and loans are now saved in a
MySQL database instead of only in the visitor's browser.

## Folder structure

Poora structure, har file ka kaam, API aur database tables: **STRUCTURE.md** dekhein.

## Setup on Hostinger (one time)

### 1. Database banayein
1. hPanel → **Databases → Management**
2. Database name, username, password daalein → **Create**
3. Teeno cheezein note kar lein (Hostinger inke aage `u123456789_` laga deta hai)

### 2. Tables banayein
1. Usi page par database ke saamne **Enter phpMyAdmin**
2. Upar **Import** tab → `database/schema.sql` chunein → **Go**
3. Left side mein 13 tables dikhengi (users, loans, documents ...)

### 3. Code GitHub par daalein
Is poore folder ko apne repo (`data492/LoanIsHere`) mein upload karein.
Purani `index.html` replace ho jaayegi. `includes/config.php` repo mein **nahi** jaana chahiye.

### 4. Hostinger par deploy karein
hPanel → **Advanced → GIT → Deploy**. (Pehli baar `public_html` khaali hona chahiye.)

### 5. config.php banayein (sirf server par)
1. hPanel → **File Manager** → `public_html/includes/`
2. `config.sample.php` par right-click → **Copy** → naam `config.php`
3. `config.php` edit karein:
   - `db_name`, `db_user`, `db_pass` → Step 1 wali details
   - `app_key` → 64 hex characters. Kisi bhi computer par chalayein:
     `php -r "echo bin2hex(random_bytes(32));"`
     **Yeh key kabhi change ya delete mat karna** — iske bina saved PAN/bank numbers padhe nahi jaa sakte. Iski ek copy safe jagah rakhein.
4. Save

### 6. PHP version
hPanel → **Advanced → PHP Configuration** → PHP **8.1 ya usse upar**.

### 7. HTTPS
hPanel → **Security → SSL** → SSL install karein aur **Force HTTPS** on karein.

### 8. Test karein
Website kholein → **Customer login** → mobile number → **Get OTP** → **Auto-fill test code** → login.
phpMyAdmin mein `users` aur `user_profiles` table mein entry dikhegi.

## Live karne se pehle (zaroori)

| Kaam | Kahan |
|---|---|
| SMS provider (MSG91 / 2Factor etc.) lein, DLT template approve karwayein | `includes/sms.php`, `config.php` |
| `dev_mode` ko `false` karein — warna OTP screen par dikhta hai aur koi bhi kisi ka account khol sakta hai | `config.php` |
| "Fill demo details" buttons hatayein | `assets/js/app.js` (search `data-demo`) |
| Placeholders bharein: `[NBFC PARTNER NAME]`, `[REG NO]`, `[OFFICER NAME]`, `[EMAIL]`, `[PHONE]`, `[REGISTERED ADDRESS]`, `[SUPPORT NUMBER]`, `[CONFIRM]` | `index.html`, `assets/js/app.js` |
| Interest rate, fee, limits sahi karein | `CONFIG` aur `RULES` in `assets/js/app.js` |

### Abhi bhi demo (browser mein) chalne wali cheezein
Yeh sab data database mein save hota hai, lekin **faisla abhi browser karta hai**. Asli paisa dene se pehle inhe server par lana hoga:

- CIBIL score (abhi PAN se fake score banta hai) → bureau API (CIBIL/Experian) server se
- Loan approval (abhi 6 second baad apne aap approve) → credit team / admin panel
- Bank penny-drop, email OTP, selfie face-match → verification APIs
- Payments → payment gateway (Razorpay/Cashfree) + webhook

## Data kahan dekhein
phpMyAdmin mein:
- `users` — sab customers, last login
- `user_profiles` — naam, salary, CIBIL, emails (PAN encrypted, sirf last 4 dikhte hain)
- `bank_accounts` — IFSC, last 4 digits (account number encrypted)
- `loan_applications`, `loans`, `loan_payments`
- `documents` — kis customer ne kaunsa document upload kiya (files `uploads/<user_id>/` mein)
- `messages`, `activity_log`, `service_requests`

## Backup
- Database: phpMyAdmin → Export (ya hPanel → Backups)
- Documents: `public_html/uploads/` folder (yeh GitHub mein nahi hai)
- `includes/config.php` ki copy (khaaskar `app_key`)
