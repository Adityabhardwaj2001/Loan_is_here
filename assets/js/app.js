/* =========================================================
   LoanIsHere — website logic
   Theme (auto/light/dark), hero animation, calculator,
   scroll reveal, mobile menu, apply flow and free credit score check.
   ========================================================= */

/* ---------- Config: replace sample values with real product terms ---------- */
const CONFIG = {
  ratePerDay: 1.0,         // % interest per day (sample)
  feePct: 5,               // processing fee, % of loan amount (sample)
  gstPct: 18,              // GST on processing fee
  minAmt: 5000,
  maxAmt: 100000,
  approvedLimit: 40000,    // sample approved limit on the offer screen
  lender: "[NBFC PARTNER NAME]",
  darkFrom: 19,            // auto theme: dark from 7 PM
  lightFrom: 6             // auto theme: light from 6 AM
};
const LOGO = { light: "assets/img/logo.png", dark: "assets/img/logo-dark.png" };

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const fmt = n => Math.round(n).toLocaleString("en-IN");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
};
function calc(a, d) {
  const interest = a * CONFIG.ratePerDay / 100 * d;
  const fee = a * CONFIG.feePct / 100;
  const gst = fee * CONFIG.gstPct / 100;
  const net = a - fee - gst;
  const total = a + interest;
  const apr = ((interest + fee + gst) / net) * (365 / d) * 100;
  return { interest, fee, gst, net, total, apr };
}
function repayDate(days) {
  const d = new Date(); d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
$$("[data-lender]").forEach(el => { el.textContent = CONFIG.lender; });

/* ---------- Theme ---------- */
let themeMode = store.get("lih-theme") || "auto";
const autoDark = () => { const h = new Date().getHours(); return h >= CONFIG.darkFrom || h < CONFIG.lightFrom; };
const isDark = () => themeMode === "dark" || (themeMode === "auto" && autoDark());
function fmtHour(h) { return (h % 12 || 12) + (h < 12 ? " AM" : " PM"); }
function applyTheme() {
  const dark = isDark();
  document.body.classList.toggle("dark", dark);
  document.documentElement.classList.remove("pre-dark");
  $$("[data-logo]").forEach(img => { img.src = dark ? LOGO.dark : LOGO.light; });
  $$("[data-theme]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.theme === themeMode)));
  $('meta[name="theme-color"]').setAttribute("content", dark ? "#070B1F" : "#0B2A63");
  const note = $("#theme-note");
  if (note) note.textContent = themeMode === "auto"
    ? (dark ? `Night mode · switches to light at ${fmtHour(CONFIG.lightFrom)}` : `Day mode · switches to dark at ${fmtHour(CONFIG.darkFrom)}`)
    : "Short-term payday loans · 100% digital";
}
function setTheme(m) { themeMode = m; store.set("lih-theme", m); applyTheme(); }
applyTheme();
setInterval(() => { if (themeMode === "auto") applyTheme(); }, 60000);

/* ---------- Mobile menu ---------- */
const menuBtn = $(".menu-btn"), menu = $("#mobile-menu");
menuBtn.addEventListener("click", () => {
  const open = !menu.classList.contains("open");
  menu.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
});
$$("#mobile-menu a").forEach(a => a.addEventListener("click", () => { menu.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }));

/* ---------- Hero phone animation ---------- */
(function heroAnim() {
  const mock = $("#mock"), amt = $("#mock-amt"), fill = $("#mock-fill"), knob = $("#mock-knob"), btn = $("#mock-btn");
  const steps = $$(".mock-step", mock);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    amt.textContent = "₹50,000"; fill.style.width = "100%"; knob.style.left = "100%"; steps.forEach(s => s.classList.add("on")); return;
  }
  let t = 0;
  setInterval(() => {
    t = (t + 1) % 90;
    const p = Math.min(1, t / 25), e = p * p * (3 - 2 * p);
    amt.textContent = "₹" + fmt(Math.round((5000 + e * 45000) / 500) * 500);
    fill.style.width = (e * 100) + "%"; knob.style.left = (e * 100) + "%";
    steps.forEach((s, k) => s.classList.toggle("on", t >= 30 + k * 7));
    const done = t >= 56;
    mock.classList.toggle("done", done);
    btn.textContent = done ? "View my loan" : "Apply Now";
  }, 80);
})();

/* ---------- Landing calculator ---------- */
const home = { amt: 25000, days: 30 };
function updateCalc() {
  const c = calc(home.amt, home.days);
  $("#o-amt").textContent = "₹" + fmt(home.amt);
  $("#o-days").textContent = home.days + " days";
  $("#o-rate").textContent = `Interest @ ${CONFIG.ratePerDay}%/day`;
  $("#o-int").textContent = "₹" + fmt(c.interest);
  $("#o-apr").textContent = c.apr.toFixed(0) + "%";
  $("#o-total").textContent = "₹" + fmt(c.total);
  $("#calc-cta").textContent = "Apply for ₹" + fmt(home.amt);
}
$("#c-amt").addEventListener("input", e => { home.amt = Number(e.target.value); updateCalc(); });
$("#c-days").addEventListener("input", e => { home.days = Number(e.target.value); updateCalc(); });
updateCalc();

/* ---------- Scroll reveal + mobile sticky bar ---------- */
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(entries => entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: 0.12 });
  $$(".reveal").forEach(el => io.observe(el));
} else { $$(".reveal").forEach(el => el.classList.add("in")); }
const bar = $("#mobile-apply");
window.addEventListener("scroll", () => bar.classList.toggle("show", window.scrollY > 520), { passive: true });


/* =========================================================
   CUSTOMER ACCOUNT + LOAN JOURNEY
   1. Mobile number + OTP  → profile is created
   2. Profile: personal, work, emails (OTP), references, bank (penny drop)
   3. Apply: CIBIL fetch → FOIR-based min/max → choose amount → KFS + e-sign → approved
   4. "My profile" dashboard shows all details and the approved loan
   NOTE: OTPs, bureau pull and penny drop are simulated here. Call real APIs from your backend.
   ========================================================= */

/* ---------- Eligibility rules (edit to match credit policy) ---------- */
const RULES = {
  minScore: 650,            // below this CIBIL score the application is declined
  foirByScore: [            // max FOIR allowed by CIBIL band
    { min: 750, foir: 0.50 },
    { min: 700, foir: 0.45 },
    { min: 650, foir: 0.35 }
  ],
  maxSalaryMultiple: 0.6,   // loan can't exceed 60% of net monthly salary
  minSalary: 15000,         // minimum net monthly salary
  minAge: 21, maxAge: 55,
  minDays: 7                // if salary is less than 7 days away, repay on the following salary date
};
const DEMO_EMAIL_OTP = "123456";
const STORE_KEY = "lih-account-v1";
const IFSC_BANKS = { HDFC: "HDFC Bank", ICIC: "ICICI Bank", SBIN: "State Bank of India", UTIB: "Axis Bank", KKBK: "Kotak Mahindra Bank", PUNB: "Punjab National Bank", BARB: "Bank of Baroda", CNRB: "Canara Bank", UBIN: "Union Bank of India", IDIB: "Indian Bank", YESB: "Yes Bank", INDB: "IndusInd Bank", IDFB: "IDFC FIRST Bank", AUBL: "AU Small Finance Bank", FDRL: "Federal Bank" };
const STATES = ["Andhra Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Other"];

/* ---------- Account state (saved in the browser for this demo; use your backend in production) ---------- */
function freshAccount() {
  return {
    loggedIn: false, phone: "",
    personal: { name: "", pan: "", dob: "", gender: "", address: "", city: "", state: "", pincode: "", residence: "" },
    work: { type: "Salaried", company: "", designation: "", experience: "", salary: "", salaryDay: "1", officeCity: "", emi: "" },
    email: { personal: "", personalVerified: false, official: "", officialVerified: false },
    refs: [{ name: "", relation: "", phone: "" }, { name: "", relation: "", phone: "" }],
    bank: { holder: "", acc: "", acc2: "", ifsc: "", type: "Salary", verified: false, nameMatched: "" },
    bureau: { score: null, fetchedOn: null },
    selfie: null, activity: [], loan: null, history: [],
    app: null, docs: {}, messages: [], letters: []
  };
}
function loadAccount() {
  try { const s = JSON.parse(localStorage.getItem(STORE_KEY)); if (s && s.personal) return Object.assign(freshAccount(), s); } catch (e) {}
  return freshAccount();
}
let U = loadAccount();
const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(U)); } catch (e) {} API.sync(U); };

/* ---------- Screen state ---------- */
const V = {
  screen: "mobile", after: null, consent: false, otp: ["", "", "", "", "", ""], resend: 30, justCreated: false,
  tried: {}, emailOtp: { personal: { sent: false, code: "", err: "" }, official: { sent: false, code: "", err: "" } },
  loading: false, loadStage: 0, bureauConsent: false, penny: "idle",
  amt: 0, kfsRead: false, mandate: "upi", signed: false, toast: "",
  tab: "overview", stream: null, camErr: "", faceChecking: false, selfieImg: null,
  pay: { mode: "full", custom: "", method: "upi", upi: "" }, lastTxn: null
};
let animNext = true, resendTimer = null, lastFocus = null;

/* ---------- Helpers ---------- */
const get = path => path.split(".").reduce((o, k) => (o == null ? o : o[k]), { U, V });
const set = (path, val) => { const ks = path.split("."), last = ks.pop(); ks.reduce((o, k) => o[k], { U, V })[last] = val; };
const ageOf = dob => { if (!dob) return 0; const d = new Date(dob), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
const maskPan = p => p && p.length === 10 ? "XXXXX" + p.slice(5) : p;
const maskAcc = a => a ? "XXXX " + a.slice(-4) : "";
const fmtDate = d => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const PAN_RE = /^[A-Z]{5}\d{4}[A-Z]$/, IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/, EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i, MOB_RE = /^[6-9]\d{9}$/;
const FREE_MAIL = /@(gmail|yahoo|outlook|hotmail|rediffmail|icloud|live|protonmail)\./i;
const band = s => s >= 750 ? ["Excellent", "#16A06A"] : s >= 700 ? ["Good", "#3B82F6"] : s >= 650 ? ["Fair", "#D97706"] : ["Low", "#E8590C"];
const bankName = ifsc => IFSC_BANKS[(ifsc || "").slice(0, 4)] || (IFSC_RE.test(ifsc || "") ? "Bank verified by IFSC" : "");

/* Next salary date and days until it */
function nextSalary() {
  const day = Number(U.work.salaryDay) || 1, now = new Date(); now.setHours(0, 0, 0, 0);
  const make = (y, m) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()));
  let d = make(now.getFullYear(), now.getMonth());
  while ((d - now) / 864e5 < RULES.minDays) d = make(d.getFullYear(), d.getMonth() + 1);
  return { date: d, days: Math.round((d - now) / 864e5) };
}
/* Demo bureau score from PAN (replace with the real CIBIL response). PAN starting ZZZZZ simulates a low score. */
function demoScore(pan) {
  if (/^ZZZZZ/.test(pan)) return 612;
  let h = 0; for (const c of pan) h = (h * 31 + c.charCodeAt(0)) % 997;
  return 690 + (h % 130);
}
/* FOIR-based eligibility */
function eligibility() {
  const score = U.bureau.score, salary = Number(U.work.salary) || 0, emi = Number(U.work.emi) || 0;
  const rule = RULES.foirByScore.find(r => score >= r.min);
  const { days, date } = nextSalary();
  if (!rule || score < RULES.minScore) return { ok: false, reason: `Your credit score (${score}) is below our minimum of ${RULES.minScore}.`, score, salary, emi, days, date };
  const maxObligation = salary * rule.foir;
  const available = Math.max(0, maxObligation - emi);
  const byFoir = available / (1 + CONFIG.ratePerDay / 100 * days);
  const bySalary = salary * RULES.maxSalaryMultiple;
  const max = Math.floor(Math.min(byFoir, bySalary, CONFIG.maxAmt) / 1000) * 1000;
  const min = CONFIG.minAmt;
  if (max < min) return { ok: false, reason: `Your existing EMIs leave too little room under the ${Math.round(rule.foir * 100)}% FOIR limit for a new loan right now.`, score, salary, emi, foir: rule.foir, maxObligation, available, days, date };
  return { ok: true, score, salary, emi, foir: rule.foir, maxObligation, available, byFoir, bySalary, min, max, days, date };
}

/* ---------- Completion checks ---------- */
function errs(section) {
  const e = {}, p = U.personal, w = U.work, b = U.bank;
  if (section === "personal") {
    if (p.name.trim().length < 3) e.name = "Enter your full name as per PAN";
    if (!PAN_RE.test(p.pan)) e.pan = "Enter a valid PAN, e.g. ABCDE1234F";
    const a = ageOf(p.dob); if (!p.dob || a < RULES.minAge || a > RULES.maxAge) e.dob = `Age must be ${RULES.minAge}–${RULES.maxAge} years`;
    if (!p.gender) e.gender = "Select gender";
    if (p.address.trim().length < 8) e.address = "Enter your full current address";
    if (!p.city.trim()) e.city = "Enter city";
    if (!p.state) e.state = "Select state";
    if (!/^\d{6}$/.test(p.pincode)) e.pincode = "Enter a 6-digit pincode";
    if (!p.residence) e.residence = "Select residence type";
  }
  if (section === "work") {
    if (!w.company.trim()) e.company = "Enter your company name";
    if (!w.designation.trim()) e.designation = "Enter your designation";
    if (!w.experience) e.experience = "Select experience";
    if ((Number(w.salary) || 0) < RULES.minSalary) e.salary = `Minimum net salary is ₹${fmt(RULES.minSalary)}`;
    if (!w.officeCity.trim()) e.officeCity = "Enter office city";
  }
  if (section === "email") {
    if (!U.email.personalVerified) e.personal = "Verify your personal email";
    if (!U.email.officialVerified) e.official = "Verify your official email";
  }
  if (section === "refs") {
    U.refs.forEach((r, i) => {
      if (r.name.trim().length < 3) e["name" + i] = "Enter full name";
      if (!r.relation) e["relation" + i] = "Select relation";
      if (!MOB_RE.test(r.phone)) e["phone" + i] = "Enter a valid 10-digit mobile";
      else if (r.phone === U.phone) e["phone" + i] = "Can't be your own number";
    });
    if (MOB_RE.test(U.refs[0].phone) && U.refs[0].phone === U.refs[1].phone) e.phone1 = "Use two different numbers";
  }
  if (section === "bank") {
    if (b.holder.trim().length < 3) e.holder = "Enter account holder name";
    if (!/^\d{9,18}$/.test(b.acc)) e.acc = "Enter a valid account number";
    if (b.acc2 !== b.acc || !b.acc2) e.acc2 = "Account numbers don't match";
    if (!IFSC_RE.test(b.ifsc)) e.ifsc = "Enter a valid IFSC, e.g. HDFC0001234";
    if (!b.verified) e.verify = "Verify your bank account";
  }
  if (section === "selfie" && !(U.selfie && U.selfie.matched)) e.selfie = "Complete face verification";
  return e;
}
const done = s => Object.keys(errs(s)).length === 0;
const PROFILE_STEPS = [
  { id: "personal", name: "Personal details" },
  { id: "work", name: "Work & salary" },
  { id: "email", name: "Verify emails" },
  { id: "refs", name: "References" },
  { id: "bank", name: "Bank account" },
  { id: "selfie", name: "Selfie verification" }
];
const APPLY_STEPS = [{ id: "bureau", name: "Credit check" }, { id: "offer", name: "Choose amount & apply" }, { id: "review", name: "Sign & get money" }];
const ORDER = ["personal", "work", "email", "refs", "bank", "selfie", "bureau", "offer", "review", "approved"];
const profileDone = () => PROFILE_STEPS.every(s => done(s.id));
const firstIncomplete = () => (PROFILE_STEPS.find(s => !done(s.id)) || { id: "bureau" }).id;
const locked = () => U.loan && U.loan.status === "Active";

/* ---------- UI building blocks ---------- */
const ic = {
  back: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  tick: (c = "#fff", s = 14) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>`,
  lock: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>',
  bolt: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
  bank: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18M5 10v9h14v-9M12 3l9 5H3z"/></svg>',
  edit: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>'
};
const secure = t => `<div class="secure">${ic.lock}${t}</div>`;
const verifiedTag = () => `<span class="vtag">${ic.tick("currentColor", 11)} Verified</span>`;
function fld(path, label, o = {}) {
  const id = "f-" + path.replace(/\./g, "-"), v = get(path) ?? "", shown = !!V.tried[V.screen];
  const err = o.err && shown ? `<span class="hint err">${o.err}</span>` : (o.hint ? `<span class="hint">${o.hint}</span>` : "");
  const attrs = `id="${id}" data-bind="${path}" ${o.readonly ? "readonly" : ""} ${o.inputmode ? `inputmode="${o.inputmode}"` : ""} ${o.maxlength ? `maxlength="${o.maxlength}"` : ""} ${o.autocomplete ? `autocomplete="${o.autocomplete}"` : ""} ${o.err && shown ? 'aria-invalid="true"' : ""}`;
  const control = o.options
    ? `<select class="input" ${attrs}><option value="" ${v ? "" : "selected"} disabled>Select</option>${o.options.map(x => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>`
    : `<input class="input" type="${o.type || "text"}" ${attrs} placeholder="${esc(o.placeholder || "")}" value="${esc(v)}" ${o.upper ? 'style="text-transform:uppercase;letter-spacing:1px"' : ""}>`;
  return `<div class="field ${o.full ? "full" : ""}"><label class="label" for="${id}">${label}${o.badge || ""}</label>${control}${err}</div>`;
}
function head(title, sub) { return `<h1 class="h2">${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ""}`; }
function loadingList(items) {
  return `<div style="display:flex;flex-direction:column;gap:8px">${items.map((t, i) => {
    const c = V.loadStage > i ? "ok" : V.loadStage === i ? "wait" : "todo";
    return `<div class="status"><span class="dot ${c}">${c === "ok" ? ic.tick() : ""}</span><div>${t}</div></div>`;
  }).join("")}</div>`;
}
function gauge(score, animate) {
  const pct = (score - 300) / 600, len = 282.7, [label, color] = band(score);
  return `<div class="gauge" role="img" aria-label="Credit score ${score} out of 900, ${label}">
    <svg viewBox="0 0 220 128" aria-hidden="true">
      <defs><linearGradient id="gg${animate ? "a" : "s"}" x1="0" x2="1"><stop offset="0" stop-color="#E8590C"/><stop offset=".45" stop-color="#F59E0B"/><stop offset=".75" stop-color="#3B82F6"/><stop offset="1" stop-color="#16A06A"/></linearGradient></defs>
      <path d="M20 112 A90 90 0 0 1 200 112" fill="none" stroke="var(--soft)" stroke-width="16" stroke-linecap="round"/>
      <path class="gauge-arc" d="M20 112 A90 90 0 0 1 200 112" fill="none" stroke="url(#gg${animate ? "a" : "s"})" stroke-width="16" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${animate ? len : len * (1 - pct)}" data-target="${len * (1 - pct)}"/>
    </svg>
    <div class="gauge-num"><b class="pop" data-count="${score}">${animate ? 300 : score}</b><span style="color:${color}">${label}</span></div>
    <div class="gauge-ends"><span>300</span><span>900</span></div></div>`;
}
function runGauge(root) {
  const arc = $(".gauge-arc", root), num = $("[data-count]", root);
  if (!arc || arc.dataset.ran) return; arc.dataset.ran = 1;
  requestAnimationFrame(() => { arc.style.strokeDashoffset = arc.dataset.target; });
  const target = Number(num.dataset.count), t0 = performance.now();
  (function tick(t) { const p = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - p, 3); num.textContent = Math.round(300 + e * (target - 300)); if (p < 1) requestAnimationFrame(tick); })(t0);
}

/* ---------- Screens ---------- */
const S = {};

S.mobile = () => ({
  body: `${head(V.after === "score" ? "Check your credit score — free" : "Login or sign up", "Enter your mobile number. We'll send an OTP to verify it and create your LoanIsHere profile.")}
    <div class="field"><label class="label" for="f-phone">Mobile number</label>
      <div style="display:flex;gap:8px"><span class="input" style="flex:none;width:68px;display:grid;place-items:center;font-weight:600">+91</span>
      <input class="input" id="f-phone" inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="10-digit number" value="${esc(U.phone)}" data-bind="U.phone"></div>
      <span class="hint">Use the number linked to your Aadhaar and bank account.</span></div>
    <label class="check"><input type="checkbox" data-bind="V.consent" ${V.consent ? "checked" : ""}><span>I agree to the <a href="#terms">Terms</a> and <a href="#privacy">Privacy Policy</a>, and allow LoanIsHere to contact me about my account.</span></label>
    ${secure("Your number is never shared without consent")}`,
  cta: `${V.otpErr ? `<p class="hint err" style="text-align:center;margin-bottom:10px">${esc(V.otpErr)}</p>` : ""}<button type="button" class="btn block" data-go-otp ${MOB_RE.test(U.phone) && V.consent && !V.otpBusy ? "" : "disabled"}>${V.otpBusy ? "Sending OTP…" : "Get OTP"}</button>`
});

S.otp = () => ({
  body: `${head("Enter the 6-digit OTP", `Sent to +91 ${esc(U.phone.slice(0, 5))} ${esc(U.phone.slice(5))}. <button type="button" class="linkbtn" data-to="mobile">Change</button>`)}
    <div class="otp" role="group" aria-label="One-time password">${V.otp.map((d, i) => `<input class="input" id="otp-d${i}" inputmode="numeric" autocomplete="${i === 0 ? "one-time-code" : "off"}" maxlength="1" aria-label="Digit ${i + 1}" value="${esc(d)}" data-otp="${i}">`).join("")}</div>
    <p class="hint" id="resend" style="text-align:center">${resendText()}</p>
    ${V.otpErr ? `<p class="hint err" style="text-align:center">${esc(V.otpErr)}</p>` : ""}
    ${API.devOtp ? `<button type="button" class="btn2" data-demo-otp>Auto-fill test code</button>` : ""}`,
  cta: `<button type="button" class="btn block" data-verify-otp ${V.otp.every(Boolean) && !V.otpBusy ? "" : "disabled"}>${V.otpBusy ? "Verifying…" : "Verify &amp; create profile"}</button>`
});

S.personal = () => {
  const e = errs("personal");
  return {
    body: `${V.justCreated ? `<div class="toast">${ic.tick("currentColor", 14)} Profile created for +91 ${esc(U.phone)}</div>` : ""}
      ${head("Personal details", "Fill these exactly as on your PAN card.")}
      <div class="form-grid">
        ${fld("U.personal.name", "Full name as per PAN", { err: e.name, autocomplete: "name", full: true })}
        ${fld("U.personal.pan", "PAN number", { err: e.pan, maxlength: 10, upper: true, placeholder: "ABCDE1234F" })}
        ${fld("U.personal.dob", "Date of birth", { err: e.dob, type: "date" })}
        ${fld("U.personal.gender", "Gender", { err: e.gender, options: ["Male", "Female", "Other"] })}
        <div class="field"><label class="label" for="f-mob">Mobile number${verifiedTag()}</label><input class="input" id="f-mob" value="+91 ${esc(U.phone)}" readonly></div>
        ${fld("U.personal.address", "Current address (house, street, area)", { err: e.address, autocomplete: "street-address", full: true })}
        ${fld("U.personal.city", "City", { err: e.city })}
        ${fld("U.personal.state", "State", { err: e.state, options: STATES })}
        ${fld("U.personal.pincode", "Pincode", { err: e.pincode, inputmode: "numeric", maxlength: 6 })}
        ${fld("U.personal.residence", "Residence type", { err: e.residence, options: ["Owned", "Rented", "Living with family", "Company provided", "PG / Hostel"] })}
      </div>
      <button type="button" class="btn2" data-demo="personal">Fill demo details</button>`,
    cta: `<button type="button" class="btn block" data-save="personal">Save &amp; continue</button>`
  };
};

S.work = () => {
  const e = errs("work");
  return {
    body: `${head("Work &amp; salary", "We use your salary to work out how much you can borrow safely.")}
      <div class="form-grid">
        ${fld("U.work.type", "Employment type", { options: ["Salaried"], hint: "Payday loans are for salaried employees" })}
        ${fld("U.work.company", "Company name", { err: e.company, autocomplete: "organization" })}
        ${fld("U.work.designation", "Designation", { err: e.designation, autocomplete: "organization-title" })}
        ${fld("U.work.experience", "Experience in current company", { err: e.experience, options: ["Less than 6 months", "6–12 months", "1–3 years", "3+ years"] })}
        ${fld("U.work.salary", "Net monthly salary (₹)", { err: e.salary, inputmode: "numeric", placeholder: "In-hand, after deductions" })}
        ${fld("U.work.salaryDay", "Salary credit date", { options: Array.from({ length: 31 }, (_, i) => String(i + 1)) })}
        ${fld("U.work.officeCity", "Office city", { err: e.officeCity })}
        ${fld("U.work.emi", "Existing EMIs per month (₹)", { inputmode: "numeric", placeholder: "0 if none", hint: "Total of all current loan EMIs" })}
      </div>
      <button type="button" class="btn2" data-demo="work">Fill demo details</button>`,
    cta: `<button type="button" class="btn block" data-save="work">Save &amp; continue</button>`
  };
};

function emailBlock(kind) {
  const isOff = kind === "official", key = isOff ? "official" : "personal", st = V.emailOtp[key];
  const verified = U.email[key + "Verified"], val = U.email[key];
  const valid = EMAIL_RE.test(val), warn = isOff && valid && FREE_MAIL.test(val);
  return `<div class="panel glass email-box" style="box-shadow:none">
    <div class="field"><label class="label" for="f-U-email-${key}">${isOff ? "Official (work) email" : "Personal email"}${verified ? verifiedTag() : ""}</label>
      <div class="inline">
        <input class="input" type="email" id="f-U-email-${key}" data-bind="U.email.${key}" value="${esc(val)}" placeholder="${isOff ? "name@yourcompany.com" : "name@gmail.com"}" ${verified ? "readonly" : ""} autocomplete="${isOff ? "work email" : "email"}">
        ${verified ? `<button type="button" class="btn2 small" data-email-change="${key}">Change</button>` : `<button type="button" class="btn2 small" data-email-send="${key}" ${valid ? "" : "disabled"}>${st.sent ? "Resend" : "Send OTP"}</button>`}
      </div>
      ${warn ? '<span class="hint" style="color:#B45309">This looks like a personal email. Please use your company email.</span>' : ""}
      ${!verified && V.tried.email ? `<span class="hint err">Verify this email to continue</span>` : ""}
    </div>
    ${st.sent && !verified ? `<div class="field"><label class="label" for="f-otp-${key}">OTP sent to ${esc(val)}</label>
      <div class="inline"><input class="input" id="f-otp-${key}" inputmode="numeric" maxlength="6" placeholder="6-digit OTP" value="${esc(st.code)}" data-email-code="${key}">
      <button type="button" class="btn small" data-email-verify="${key}" ${st.code.length === 6 ? "" : "disabled"}>Verify</button></div>
      <span class="hint ${st.err ? "err" : ""}">${st.err || `Demo OTP: ${DEMO_EMAIL_OTP}`}</span></div>` : ""}
  </div>`;
}
S.email = () => ({
  body: `${head("Verify your emails", "We send your loan documents to your personal email and use your official email to confirm your employment.")}
    ${emailBlock("personal")}${emailBlock("official")}`,
  cta: `<button type="button" class="btn block" data-save="email">Save &amp; continue</button>`
});

S.refs = () => {
  const e = errs("refs");
  const one = i => `<div class="panel glass" style="box-shadow:none"><b class="ref-title">Reference ${i + 1}</b>
    <div class="form-grid">
      ${fld(`U.refs.${i}.name`, "Full name", { err: e["name" + i] })}
      ${fld(`U.refs.${i}.relation`, "Relation", { err: e["relation" + i], options: ["Father", "Mother", "Spouse", "Brother", "Sister", "Friend", "Colleague", "Relative"] })}
      ${fld(`U.refs.${i}.phone`, "Mobile number", { err: e["phone" + i], inputmode: "numeric", maxlength: 10, full: true })}
    </div></div>`;
  return {
    body: `${head("References", "Add two people who know you. We'll only contact them if we can't reach you.")}${one(0)}${one(1)}
      <button type="button" class="btn2" data-demo="refs">Fill demo details</button>`,
    cta: `<button type="button" class="btn block" data-save="refs">Save &amp; continue</button>`
  };
};

S.bank = () => {
  const e = errs("bank"), b = U.bank, bn = bankName(b.ifsc);
  const canVerify = !e.holder && !e.acc && !e.acc2 && !e.ifsc;
  return {
    body: `${head("Bank account", "Your loan is sent to this account and repaid from it. Use the account where your salary comes.")}
      <div class="form-grid">
        ${fld("U.bank.holder", "Account holder name", { err: e.holder, full: true })}
        ${fld("U.bank.acc", "Account number", { err: e.acc, inputmode: "numeric", maxlength: 18, type: b.verified ? "text" : "password" })}
        ${fld("U.bank.acc2", "Confirm account number", { err: e.acc2, inputmode: "numeric", maxlength: 18 })}
        ${fld("U.bank.ifsc", "IFSC code", { err: e.ifsc, maxlength: 11, upper: true, placeholder: "HDFC0001234", hint: bn })}
        ${fld("U.bank.type", "Account type", { options: ["Salary", "Savings"] })}
      </div>
      <div class="panel glass" style="box-shadow:none;display:flex;flex-direction:column;gap:10px">
        ${b.verified
          ? `<div class="status"><span class="dot ok">${ic.tick()}</span><div>Account verified<small>₹1 credited · Name at bank: ${esc(b.nameMatched)}</small></div></div>`
          : V.penny === "checking"
            ? `<div class="status"><span class="dot wait"></span><div>Verifying account…<small>Sending ₹1 to check the name at your bank</small></div></div>`
            : `<p class="sub" style="font-size:14px">We'll send ₹1 to this account to confirm it belongs to you.</p>
               <button type="button" class="btn2" data-penny ${canVerify ? "" : "disabled"}>Verify account with ₹1</button>
               ${V.tried.bank && e.verify ? `<span class="hint err">${e.verify}</span>` : ""}`}
      </div>
      <button type="button" class="btn2" data-demo="bank">Fill demo details</button>`,
    cta: `<button type="button" class="btn block" data-save="bank">Save &amp; continue</button>`
  };
};

S.bureau = () => {
  if (V.loading) return { body: `${head("Checking your eligibility…", "This takes a few seconds. Checking your own report doesn't lower your score.")}${loadingList(["Profile verified", "Fetching your CIBIL report", "Calculating FOIR from your salary", "Preparing your offer"])}`, cta: `<button type="button" class="btn block" disabled>Please wait…</button>` };
  const have = U.bureau.score && (Date.now() - new Date(U.bureau.fetchedOn)) < 30 * 864e5;
  return {
    body: `${head("Apply for a loan — free", "Your profile is complete. We'll check your CIBIL report and salary to show the amount you can borrow.")}
      <div class="panel glass summary" style="box-shadow:none">
        <div class="row"><span>Name</span><b>${esc(U.personal.name)}</b></div>
        <div class="row"><span>PAN</span><b>${esc(maskPan(U.personal.pan))}</b></div>
        <div class="row"><span>Net monthly salary</span><b>₹${fmt(U.work.salary)}</b></div>
        <div class="row"><span>Existing EMIs</span><b>₹${fmt(Number(U.work.emi) || 0)}</b></div>
        <div class="row"><span>Next salary date</span><b>${fmtDate(nextSalary().date)}</b></div>
      </div>
      ${have ? `<p class="sub" style="font-size:14px">Using your credit report fetched on ${fmtDate(U.bureau.fetchedOn)}.</p>` :
      `<label class="check consent-box"><input type="checkbox" data-bind="V.bureauConsent" ${V.bureauConsent ? "checked" : ""}><span><b>Credit report consent.</b> I authorise LoanIsHere and ${CONFIG.lender} to fetch my credit report from TransUnion CIBIL to assess this loan application.</span></label>`}`,
    cta: `<button type="button" class="btn block" data-check ${have || V.bureauConsent ? "" : "disabled"}>Check my eligibility</button>`
  };
};

S.offer = () => {
  const el = eligibility();
  if (!el.ok) return {
    body: `${head("We can't offer a loan right now")}<div class="panel glass" style="box-shadow:none">${gauge(el.score, false)}</div>
      <div class="panel glass" style="box-shadow:none"><p class="sub">${el.reason}</p><p class="sub" style="margin-top:8px">You can apply again after 30 days. Paying EMIs on time and reducing card usage can improve your score.</p></div>`,
    cta: `<button type="button" class="btn block" data-to="dashboard">Go to my profile</button>`
  };
  V.amt = Math.min(Math.max(V.amt || el.max, el.min), el.max);
  const c = calc(V.amt, el.days);
  return {
    body: `<div class="offer-hero"><span>Congratulations! You're eligible for</span><b>₹${fmt(el.min)} – ₹${fmt(el.max)}</b><span>Lender: ${CONFIG.lender} · CIBIL ${el.score}</span></div>
      <details class="panel glass" style="box-shadow:none"><summary style="font-size:15px">How we worked this out (FOIR)</summary>
        <div style="margin-top:10px">
        <div class="row"><span>Net monthly salary</span><b>₹${fmt(el.salary)}</b></div>
        <div class="row"><span>FOIR limit for CIBIL ${el.score}</span><b>${Math.round(el.foir * 100)}%</b></div>
        <div class="row"><span>Max monthly obligations</span><b>₹${fmt(el.maxObligation)}</b></div>
        <div class="row"><span>Existing EMIs</span><b>− ₹${fmt(el.emi)}</b></div>
        <div class="row"><span>Available for this loan</span><b>₹${fmt(el.available)}</b></div>
        <div class="row"><span>Max by salary (${Math.round(RULES.maxSalaryMultiple * 100)}%)</span><b>₹${fmt(el.bySalary)}</b></div>
        <p class="fine" style="margin-top:8px">FOIR = all monthly loan repayments ÷ net monthly income. Your total repayment must fit within the limit.</p></div></details>
      <div class="panel glass" style="display:flex;flex-direction:column;gap:6px;box-shadow:none">
        <div class="slider-head"><label for="f-amt">Select loan amount</label><output data-live="amt" style="font-size:24px">₹${fmt(V.amt)}</output></div>
        <input id="f-amt" type="range" min="${el.min}" max="${el.max}" step="500" value="${V.amt}" data-bind="V.amt">
        <div class="range-ends"><span>Min ₹${fmt(el.min)}</span><span>Max ₹${fmt(el.max)}</span></div>
      </div>
      <div class="panel glass" data-live="kfs" style="box-shadow:none">
        <div class="row"><span>Loan amount</span><b>₹${fmt(V.amt)}</b></div>
        <div class="row"><span>Processing fee (${CONFIG.feePct}%) + GST</span><b>− ₹${fmt(c.fee + c.gst)}</b></div>
        <div class="row"><span><b>Amount credited to your bank</b></span><b style="color:var(--ok)">₹${fmt(c.net)}</b></div>
        <div class="row"><span>Interest (${CONFIG.ratePerDay}%/day × ${el.days} days)</span><b>₹${fmt(c.interest)}</b></div>
        <div class="row"><span><b>Repay on ${fmtDate(el.date)}</b></span><b style="font-size:17px">₹${fmt(c.total)}</b></div>
        <div class="row"><span>APR</span><b>${c.apr.toFixed(1)}%</b></div>
      </div>`,
    cta: `<button type="button" class="btn block" data-apply-submit data-live="cta">Apply for ₹${fmt(V.amt)}</button>`
  };
};

S.review = () => {
  const el = eligibility(), c = calc(V.amt, el.days);
  return {
    body: `${head("Review &amp; sign", "Read the Key Fact Statement, set up repayment and e-sign.")}
      <div class="panel glass kfs" style="box-shadow:none"><b class="ref-title">Key Fact Statement</b>
        <div class="row"><span>Lender</span><b>${CONFIG.lender}</b></div>
        <div class="row"><span>Loan amount</span><b>₹${fmt(V.amt)}</b></div>
        <div class="row"><span>Processing fee + GST</span><b>₹${fmt(c.fee + c.gst)}</b></div>
        <div class="row"><span>Net disbursal</span><b>₹${fmt(c.net)}</b></div>
        <div class="row"><span>Interest</span><b>${CONFIG.ratePerDay}% per day · ₹${fmt(c.interest)}</b></div>
        <div class="row"><span>Total repayment</span><b>₹${fmt(c.total)}</b></div>
        <div class="row"><span>Due date</span><b>${fmtDate(el.date)} (${el.days} days)</b></div>
        <div class="row"><span>APR</span><b>${c.apr.toFixed(1)}%</b></div>
        <div class="row"><span>Penal charges</span><b>[PENAL CHARGE]</b></div>
        <div class="row"><span>Cooling-off period</span><b>[X] days</b></div>
        <p class="fine" style="margin-top:8px"><a href="#kfs-pdf" style="color:var(--accent);font-weight:600">Download full KFS (PDF)</a></p>
      </div>
      <label class="check"><input type="checkbox" data-bind="V.kfsRead" ${V.kfsRead ? "checked" : ""}><span>I have read and understood the Key Fact Statement, including the APR and all charges.</span></label>
      <b class="ref-title">Repayment method</b>
      <button type="button" class="opt" data-mandate="upi" aria-pressed="${V.mandate === "upi"}"><span class="ic" style="background:#F7871F">${ic.bolt}</span><span><b>UPI AutoPay</b><small>Approve once in your UPI app</small></span></button>
      <button type="button" class="opt" data-mandate="enach" aria-pressed="${V.mandate === "enach"}"><span class="ic" style="background:#3B82F6">${ic.bank}</span><span><b>e-NACH</b><small>Auto-debit from ${esc(bankName(U.bank.ifsc) || "your bank")} ${esc(maskAcc(U.bank.acc))}</small></span></button>
      <div class="panel glass" style="box-shadow:none;display:flex;flex-direction:column;gap:10px">
        <b class="ref-title">Loan agreement</b>
        ${V.signed ? `<div class="status"><span class="dot ok">${ic.tick()}</span><div>Agreement e-signed<small>Aadhaar OTP · ${fmtDate(new Date())}</small></div></div>` : `<button type="button" class="btn2" data-sign ${V.kfsRead ? "" : "disabled"}>e-Sign with Aadhaar OTP</button>`}
      </div>`,
    cta: `<button type="button" class="btn block" data-submit ${V.kfsRead && V.signed ? "" : "disabled"}>Submit &amp; get money</button>`
  };
};

S.approved = () => ({
  body: `<div class="big-ok"><div>${ic.tick("#fff", 44)}</div></div>
    <h1 class="h2" style="text-align:center">Money on its way!</h1>
    <p class="sub" style="text-align:center">₹${fmt(U.loan.net)} is being sent to ${esc(bankName(U.bank.ifsc) || "your bank")} ${esc(maskAcc(U.bank.acc))}. All details are saved in your profile.</p>
    <div class="panel glass" style="box-shadow:none">
      <div class="row"><span>Loan ID</span><b>${U.loan.id}</b></div>
      <div class="row"><span>Approved amount</span><b>₹${fmt(U.loan.amount)}</b></div>
      <div class="row"><span>Repay</span><b>₹${fmt(U.loan.total)} on ${fmtDate(U.loan.due)}</b></div>
    </div>`,
  cta: `<button type="button" class="btn block" data-to="dashboard">Go to my profile</button>`
});

S.score = () => {
  if (V.loading) return { body: `${head("Fetching your credit report…", "This is a soft enquiry and won't affect your score.")}${loadingList(["Mobile verified", "Matching your PAN", "Fetching report from TransUnion CIBIL", "Preparing insights"])}`, cta: `<button type="button" class="btn block" disabled>Please wait…</button>` };
  if (U.bureau.score) return {
    body: `${head("Your credit score")}<div class="panel glass" style="box-shadow:none">${gauge(U.bureau.score, true)}<p class="fine" style="text-align:center">TransUnion CIBIL · fetched ${fmtDate(U.bureau.fetchedOn)}</p></div>
      <div class="panel glass" style="box-shadow:none;font-size:14px;line-height:1.6;color:var(--muted)"><b style="color:var(--head)">Tips to improve</b><br>Pay every EMI and card bill on time · Keep card usage under 30% of the limit · Avoid many loan applications in a short time.</div>`,
    cta: profileDone() ? `<button type="button" class="btn block" data-apply-now>Check my loan eligibility</button>` : `<button type="button" class="btn block" data-to="${firstIncomplete()}">Complete profile to apply</button>`
  };
  return {
    body: `${head("Check your credit score — free", "We'll fetch your CIBIL report using your PAN. It doesn't affect your score.")}
      <div class="panel glass" style="box-shadow:none"><div class="row"><span>Name</span><b>${esc(U.personal.name)}</b></div><div class="row"><span>PAN</span><b>${esc(maskPan(U.personal.pan))}</b></div><div class="row"><span>Mobile</span><b>+91 ${esc(U.phone)}</b></div></div>
      <label class="check consent-box"><input type="checkbox" data-bind="V.bureauConsent" ${V.bureauConsent ? "checked" : ""}><span><b>Credit report consent.</b> I authorise LoanIsHere to fetch my credit report from TransUnion CIBIL to show me my score.</span></label>`,
    cta: `<button type="button" class="btn block" data-fetch-score ${V.bureauConsent ? "" : "disabled"}>Show my score</button>`
  };
};

/* ---------- Selfie / face verification ---------- */
function stopCam() { if (V.stream) { V.stream.getTracks().forEach(t => t.stop()); V.stream = null; } }
async function startCam() {
  V.camErr = "";
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("unsupported");
    V.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } }, audio: false });
  } catch (e) {
    V.camErr = e && e.name === "NotAllowedError" ? "Camera permission was denied. Allow camera access in your browser, or upload a photo instead." : "We couldn't open your camera. You can upload a clear photo of your face instead.";
  }
  renderApp();
}
function squareJpeg(src, mirror) {
  const c = document.createElement("canvas"), size = 360, w = src.videoWidth || src.naturalWidth, h = src.videoHeight || src.naturalHeight, s = Math.min(w, h);
  c.width = c.height = size; const x = c.getContext("2d");
  if (mirror) { x.translate(size, 0); x.scale(-1, 1); }
  x.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, size, size);
  return c.toDataURL("image/jpeg", 0.82);
}
function checkFace(img) {
  stopCam(); V.selfieImg = img; V.faceChecking = true; renderApp();
  setTimeout(() => {   // Simulated face match + liveness. Replace with your face-match API on the backend.
    U.selfie = { img, matched: true, match: 94 + Math.floor(Math.random() * 5), at: new Date().toISOString() };
    V.faceChecking = false; V.selfieImg = null; log("Selfie verified (face match)"); save();
    if (V.screen === "selfie") renderApp();
  }, 1800);
}
S.selfie = () => {
  const tips = `<ul class="tips"><li>Face the camera in good light</li><li>Remove glasses, cap or mask</li><li>Keep your face inside the oval</li></ul>`;
  let stage;
  if (V.faceChecking) stage = `<div class="selfie-frame"><img src="${V.selfieImg}" alt="Your selfie"><div class="oval"></div><div class="scan"></div></div>
      <div class="status"><span class="dot wait"></span><div>Matching your face…<small>Comparing with your KYC photo and checking liveness</small></div></div>`;
  else if (U.selfie && U.selfie.matched) stage = `<div class="selfie-frame done"><img src="${U.selfie.img}" alt="Your verified selfie"><div class="oval ok"></div></div>
      <div class="status"><span class="dot ok">${ic.tick()}</span><div>Face verified · ${U.selfie.match}% match<small>Liveness check passed · ${fmtDate(U.selfie.at)}</small></div></div>
      <button type="button" class="btn2" data-cam-retake>Retake selfie</button>`;
  else if (V.stream) stage = `<div class="selfie-frame live"><video id="cam" autoplay playsinline muted></video><div class="oval"></div></div>
      <p class="hint" style="text-align:center">Look straight at the camera, then tap Capture.</p>
      <div class="inline"><button type="button" class="btn2" data-cam-cancel>Cancel</button><button type="button" class="btn" data-cam-capture style="flex:1">Capture</button></div>`;
  else stage = `<div class="selfie-frame empty"><svg aria-hidden="true" width="84" height="84" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="4"/><path d="M4 21a8 8 0 0116 0"/></svg><div class="oval"></div></div>
      ${V.camErr ? `<p class="hint err">${V.camErr}</p>` : ""}
      <button type="button" class="btn" data-cam-start>Open camera</button>
      <label class="btn2 upload-btn">Upload a photo instead<input type="file" accept="image/*" capture="user" data-selfie-file class="sr-only"></label>`;
  return {
    body: `${head("Take a selfie", "We match your face with your KYC photo to confirm it's really you. It takes 10 seconds.")}
      ${stage}${U.selfie && U.selfie.matched ? "" : tips}
      ${V.tried.selfie && !(U.selfie && U.selfie.matched) ? '<span class="hint err">Complete face verification to continue</span>' : ""}
      ${secure("Your photo is encrypted and used only for verification")}`,
    cta: `<button type="button" class="btn block" data-save="selfie" ${V.faceChecking ? "disabled" : ""}>Save &amp; continue</button>`
  };
};

/* ---------- Loan maths after disbursal ---------- */
function loanStatus(L) {
  const day = 864e5, today = new Date(); today.setHours(0, 0, 0, 0);
  const start = new Date(L.approvedOn); start.setHours(0, 0, 0, 0);
  const used = Math.min(L.days, Math.max(1, Math.round((today - start) / day)));
  const paid = (L.payments || []).reduce((a, p) => a + p.amount, 0);
  const dueToday = Math.max(0, Math.round(L.amount + L.amount * CONFIG.ratePerDay / 100 * used - paid));
  const dueAtMaturity = Math.max(0, Math.round(L.total - paid));
  const daysLeft = Math.ceil((new Date(L.due) - today) / day);
  return { used, paid, dueToday, dueAtMaturity, save: Math.max(0, dueAtMaturity - dueToday), daysLeft };
}
function log(text) { U.activity = U.activity || []; U.activity.push({ text, at: new Date().toISOString() }); }

/* ---------- Pay loan ---------- */
S.pay = () => {
  const L = U.loan, st = loanStatus(L), P = V.pay;
  const amount = P.mode === "full" ? st.dueToday : Number(P.custom) || 0;
  const partErr = P.mode === "part" && (amount < 500 || amount >= st.dueToday) ? `Enter between ₹500 and ₹${fmt(st.dueToday - 1)}` : "";
  const upiErr = P.method === "upi" && !/^[\w.\-]{2,}@[a-z]{2,}$/i.test(P.upi) ? "Enter a valid UPI ID, e.g. name@okbank" : "";
  const ok = amount > 0 && !partErr && !upiErr;
  const m = (id, title, sub, color, icon) => `<button type="button" class="opt" data-pay-method="${id}" aria-pressed="${P.method === id}"><span class="ic" style="background:${color}">${icon}</span><span><b>${title}</b><small>${sub}</small></span></button>`;
  return {
    body: `${head("Pay your loan", `Loan ${L.id} · due ${fmtDate(L.due)}`)}
      <div class="pay-choices">
        <button type="button" class="pay-choice ${P.mode === "full" ? "on" : ""}" data-pay-mode="full" aria-pressed="${P.mode === "full"}">
          <small>Close loan today</small><b>₹${fmt(st.dueToday)}</b>${st.save > 0 ? `<span class="pill">Save ₹${fmt(st.save)} interest</span>` : ""}</button>
        <button type="button" class="pay-choice ${P.mode === "part" ? "on" : ""}" data-pay-mode="part" aria-pressed="${P.mode === "part"}">
          <small>Part payment</small><b>Any amount</b><span class="muted" style="font-size:12px">Reduces what you owe</span></button>
      </div>
      ${P.mode === "part" ? fld("V.pay.custom", "Amount to pay (₹)", { inputmode: "numeric", placeholder: "e.g. 5000", err: partErr }) : ""}
      ${P.mode === "part" && partErr && P.custom ? `<span class="hint err">${partErr}</span>` : ""}
      <b class="ref-title">Pay using</b>
      ${m("upi", "UPI", "Pay from any UPI app", "#16A06A", '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>')}
      ${P.method === "upi" ? fld("V.pay.upi", "Your UPI ID", { placeholder: "name@okbank", err: P.upi ? upiErr : "" }) + (P.upi && upiErr ? `<span class="hint err">${upiErr}</span>` : "") : ""}
      ${m("card", "Debit card", "Visa, Mastercard, RuPay", "#3B82F6", '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/></svg>')}
      ${m("netbanking", "Net banking", "All major banks", "#A855F7", ic.bank)}
      ${P.method !== "upi" ? `<p class="fine">You'll complete the payment on our secure payment partner's page. We never see your card or banking password.</p>` : ""}
      ${secure("Payments go directly to " + CONFIG.lender + "'s account")}`,
    cta: `<button type="button" class="btn block" data-pay-submit ${ok ? "" : "disabled"}>Pay ₹${fmt(amount)}</button>`
  };
};
S.payProcessing = () => ({ body: `${head("Processing your payment…", "Please don't close this window.")}${loadingList(["Connecting to secure payment gateway", "Waiting for confirmation", "Updating your loan"])}`, cta: "" });
S.paid = () => {
  const T = V.lastTxn, L = U.loan, closed = L.status === "Closed", st = loanStatus(L);
  return {
    body: `<div class="big-ok"><div>${ic.tick("#fff", 44)}</div></div>
      <h1 class="h2" style="text-align:center">Payment successful</h1>
      <p class="sub" style="text-align:center">${closed ? "Your loan is fully repaid and closed. Your No Objection Certificate is ready in Documents." : `₹${fmt(st.dueAtMaturity)} is still due on ${fmtDate(L.due)}.`}</p>
      <div class="panel glass receipt" style="box-shadow:none">
        <div class="row"><span>Amount paid</span><b>₹${fmt(T.amount)}</b></div>
        <div class="row"><span>Transaction ID</span><b>${T.id}</b></div>
        <div class="row"><span>Paid via</span><b>${T.method}</b></div>
        <div class="row"><span>Date &amp; time</span><b>${new Date(T.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</b></div>
        <div class="row"><span>Loan</span><b>${L.id} · ${L.status}</b></div>
      </div>`,
    cta: `<button type="button" class="btn block" data-to="dashboard">Back to my profile</button>`
  };
};

/* ---------- Profile dashboard ---------- */
const DI = {
  pay: '<path d="M3 7h18v12H3z"/><path d="M3 11h18M7 15h4"/>',
  score: '<path d="M4 18a8 8 0 1116 0"/><path d="M12 18l4-6"/>',
  apply: '<path d="M12 5v14M5 12h14"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
  doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M10 12h5M10 16h5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 014.5 1.5c0 1.5-2 2-2 3.5M12 17.5v.5"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>'
};
const dIcon = (k, s = 22, c = "currentColor") => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${DI[k]}</svg>`;
function ring(pct, label, sub) {
  const r = 46, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, pct)));
  return `<div class="ring"><svg viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="${r}" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="9"/>
    <circle cx="55" cy="55" r="${r}" fill="none" stroke="#FDBA74" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 55 55)"/></svg>
    <div><b>${label}</b><small>${sub}</small></div></div>`;
}
S._legacyDash = (only) => {
  const p = U.personal, w = U.work, L = U.loan, tab = V.tab || "overview";
  const first = (p.name || "there").split(" ")[0];
  const initials = (p.name || "?").split(" ").map(x => x[0]).join("").slice(0, 2).toUpperCase();
  const pct = Math.round(PROFILE_STEPS.filter(s => done(s.id)).length / PROFILE_STEPS.length * 100);
  const active = L && L.status === "Active", st = active ? loanStatus(L) : null;
  const r = (k, v, stack) => `<div class="row ${stack ? "stack" : ""}"><span>${k}</span><b>${v || "—"}</b></div>`;

  const loanHero = active ? `<div class="loan-card">
      <div class="loan-top"><span>Loan ${L.id}</span><span class="status-chip">${st.daysLeft < 0 ? "Overdue" : "Active"}</span></div>
      <div class="loan-main">
        ${ring(1 - st.daysLeft / L.days, st.daysLeft >= 0 ? st.daysLeft : 0, st.daysLeft === 1 ? "day left" : "days left")}
        <div class="loan-due"><small>Amount due on ${fmtDate(L.due)}</small><b>₹${fmt(st.dueAtMaturity)}</b>
          <span>Pay today to close: <strong>₹${fmt(st.dueToday)}</strong>${st.save > 0 ? ` · save ₹${fmt(st.save)}` : ""}</span></div>
      </div>
      <div class="loan-grid">
        <div><small>Approved</small><b>₹${fmt(L.amount)}</b></div>
        <div><small>Credited to bank</small><b>₹${fmt(L.net)}</b></div>
        <div><small>Total repayment</small><b>₹${fmt(L.total)}</b></div>
        <div><small>Paid so far</small><b>₹${fmt(st.paid)}</b></div>
      </div>
      <div class="loan-actions"><button type="button" class="btn-white small" data-pay-open>Pay now</button>
        <button type="button" class="ghost-white" data-tab="loan">View details</button>
        <button type="button" class="ghost-white" data-tab="docs">Documents</button></div>
    </div>`
    : `<div class="loan-card empty"><div><b>${L ? "Loan repaid — well done!" : "No active loan"}</b>
        <p>${profileDone() ? (U.bureau.score ? "You're all set. See how much you can borrow today." : "Your profile is complete. Check how much you can borrow.") : `Your profile is ${pct}% complete. Finish it to apply.`}</p></div>
        <button type="button" class="btn-white small" ${profileDone() ? "data-apply-now" : `data-to="${firstIncomplete()}"`}>${profileDone() ? "Apply for loan — free" : "Complete profile"}</button></div>`;

  const tile = (icon, title, sub, attrs, color, disabled) => `<button type="button" class="tile glass" ${disabled ? "disabled" : attrs}>
      <span class="tile-ic" style="background:${color}">${dIcon(icon, 22, "#fff")}</span><span class="tile-t"><b>${title}</b><small>${sub}</small></span>${disabled ? dIcon("lock", 16) : dIcon("chev", 18)}</button>`;
  const tiles = `<div class="tiles">
      ${tile("pay", "Pay loan", active ? `₹${fmt(st.dueToday)} to close today` : "No dues", "data-pay-open", "#F7871F", !active)}
      ${tile("score", "Credit score", U.bureau.score ? `${U.bureau.score} · ${band(U.bureau.score)[0]}` : "Check for free", done("personal") ? 'data-to="score"' : 'data-to="personal"', "#16A06A")}
      ${tile("apply", "Apply for loan", active ? "One loan at a time" : "Check eligibility", "data-apply-now", "#3B82F6", active)}
      ${tile("user", "My details", `${pct}% complete`, 'data-tab="profile"', "#A855F7")}
      ${tile("doc", "Documents", "KFS, agreement, receipts", 'data-tab="docs"', "#0EA5E9")}
      ${tile("help", "Help & support", "Call, WhatsApp, email", 'data-tab="help"', "#EC4899")}
    </div>`;

  const checklist = `<div class="dcard glass"><div class="dcard-h"><b>Profile checklist</b><span class="muted" style="margin-left:auto;font-size:13px">${pct}%</span></div>
      <div class="track" style="margin-bottom:8px"><i style="width:${pct}%"></i></div>
      ${PROFILE_STEPS.map(s => `<button type="button" class="check-row" ${locked() ? "disabled" : `data-to="${s.id}"`}><span class="dot ${done(s.id) ? "ok" : "todo"}">${done(s.id) ? ic.tick("#fff", 12) : ""}</span>${s.name}${locked() ? "" : dIcon("chev", 16)}</button>`).join("")}
    </div>`;
  const scoreCard = `<button type="button" class="dcard glass score-mini clickable" ${done("personal") ? 'data-to="score"' : 'data-to="personal"'}>
      <div class="dcard-h"><b>Credit score</b>${dIcon("chev", 18)}</div>
      ${U.bureau.score ? `${gauge(U.bureau.score, false)}<p class="fine" style="text-align:center">TransUnion CIBIL · ${fmtDate(U.bureau.fetchedOn)}</p>`
        : `<p class="sub" style="font-size:14px">${done("personal") ? "See your CIBIL score for free. It won't affect your score." : "Add your PAN in personal details to check your score."}</p>`}
    </button>`;
  const acts = (U.activity || []).slice(-6).reverse();
  const activity = `<div class="dcard glass"><div class="dcard-h"><b>Recent activity</b></div>
      ${acts.length ? `<div class="tl">${acts.map(a => `<div><span class="dot ok">${ic.tick("#fff", 11)}</span><span><b>${esc(a.text)}</b><small>${new Date(a.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</small></span></div>`).join("")}</div>` : '<p class="sub" style="font-size:14px">Your activity will show here.</p>'}</div>`;

  const sec = (id, title, rows) => `<div class="dcard glass ${locked() || appOpen() ? "" : "clickable"}" ${locked() || appOpen() ? "" : `data-card-to="${id}" role="button" tabindex="0" aria-label="Edit ${title}"`}>
      <div class="dcard-h"><b>${title}</b>${done(id) ? verifiedTag() : `<span class="vtag warn">Incomplete</span>`}${locked() || appOpen() ? `<span class="muted" style="margin-left:auto">${dIcon("lock", 16)}</span>` : `<span class="edit">${ic.edit} Edit</span>`}</div>${rows}</div>`;

  const views = {
    overview: `${loanHero}${tiles}<div class="dash-grid">${scoreCard}${checklist}${activity}</div>`,
    loan: L ? `<div class="dash-grid two">
        <div class="dcard glass"><div class="dcard-h"><b>Loan ${L.id}</b><span class="vtag ${L.status === "Active" ? "" : ""}">${L.status}</span></div>
          ${r("Lender", L.lender)}${r("Approved on", fmtDate(L.approvedOn))}${r("Approved amount", "₹" + fmt(L.amount))}${r("Processing fee + GST", "₹" + fmt(L.fee + L.gst))}${r("Credited to bank", "₹" + fmt(L.net))}
          ${r("Interest", `${CONFIG.ratePerDay}% per day · ₹${fmt(L.interest)}`)}${r("Total repayment", "₹" + fmt(L.total))}${r("Due date", fmtDate(L.due))}${r("APR", L.apr.toFixed(1) + "%")}${r("Repayment method", L.mandate === "upi" ? "UPI AutoPay" : "e-NACH")}
          ${active ? `<button type="button" class="btn block" data-pay-open style="margin-top:12px">Pay ₹${fmt(st.dueToday)} and close</button>` : ""}</div>
        <div class="dcard glass"><div class="dcard-h"><b>Payments</b></div>
          ${(L.payments || []).length ? L.payments.slice().reverse().map(x => r(`${fmtDate(x.at)} · ${x.method}`, `₹${fmt(x.amount)}<br><small class="muted">${x.id}</small>`)).join("") : '<p class="sub" style="font-size:14px">No payments yet.</p>'}
          <div class="dcard-h" style="margin-top:16px"><b>Loan history</b></div>
          ${U.history.slice().reverse().map(h => r(`${h.id} · ${fmtDate(h.approvedOn)}`, `₹${fmt(h.amount)} · ${h.status}`)).join("")}</div></div>`
      : `<div class="dcard glass"><p class="sub">You haven't taken a loan yet.</p></div>`,
    profile: `<div class="dash-grid">
        ${sec("personal", "Personal details", r("Name", esc(p.name)) + r("PAN", esc(maskPan(p.pan))) + r("Date of birth", p.dob ? fmtDate(p.dob) : "") + r("Gender", esc(p.gender)) + r("Mobile", "+91 " + esc(U.phone)) + r("Address", esc([p.address, p.city, p.state, p.pincode].filter(Boolean).join(", ")), true) + r("Residence", esc(p.residence)))}
        ${sec("work", "Work &amp; salary", r("Company", esc(w.company)) + r("Designation", esc(w.designation)) + r("Experience", esc(w.experience)) + r("Net salary", w.salary ? "₹" + fmt(w.salary) : "") + r("Salary date", w.salaryDay ? "Day " + w.salaryDay + " of every month" : "") + r("Existing EMIs", "₹" + fmt(Number(w.emi) || 0)))}
        ${sec("email", "Emails", r("Personal", esc(U.email.personal), true) + r("Official", esc(U.email.official), true))}
        ${sec("bank", "Bank account", r("Bank", esc(bankName(U.bank.ifsc))) + r("Account", esc(maskAcc(U.bank.acc))) + r("IFSC", esc(U.bank.ifsc)) + r("Holder", esc(U.bank.holder)))}
        ${sec("refs", "References", U.refs.map((x, i) => r(`Reference ${i + 1}`, x.name ? `${esc(x.name)} (${esc(x.relation)})<br>${esc(x.phone)}` : "")).join(""))}
        ${sec("selfie", "Selfie verification", U.selfie && U.selfie.matched ? `<div class="selfie-mini"><img src="${U.selfie.img}" alt="Your verified selfie"><span><b>Face verified</b><small>${U.selfie.match}% match · ${fmtDate(U.selfie.at)}</small></span></div>` : '<p class="sub" style="font-size:14px">Not done yet.</p>')}
      </div>${locked() || appOpen() ? `<p class="fine" style="text-align:center">Details are locked while an application or loan is active. Contact support to change them.</p>` : ""}`,
    docs: `<div class="dcard glass">${[
        ["Key Fact Statement (KFS)", !!L], ["Loan agreement", !!L], ["Sanction letter", !!L],
        ...((L && L.payments) || []).map(x => [`Payment receipt · ${x.id}`, true]),
        ["No Objection Certificate (NOC)", !!L && L.status === "Closed"]
      ].map(([n, ok]) => `<div class="doc-row"><span class="doc-ic">${dIcon("doc", 20)}</span><span>${n}<small>${ok ? "PDF" : "Available after loan " + (n.startsWith("No") ? "closure" : "approval")}</small></span>
        ${ok ? `<a href="#download" class="btn2 small" data-dl>Download</a>` : `<span class="muted">${dIcon("lock", 16)}</span>`}</div>`).join("")}</div>`,
    help: `<div class="dash-grid two"><div class="dcard glass"><div class="dcard-h"><b>Contact us</b></div>${r("Phone", "[SUPPORT NUMBER]")}${r("WhatsApp", "[WHATSAPP NUMBER]")}${r("Email", "[SUPPORT EMAIL]")}${r("Hours", "Mon–Sat, 9 AM – 7 PM [CONFIRM]")}</div>
        <div class="dcard glass"><div class="dcard-h"><b>Grievance Officer</b></div>${r("Name", "[OFFICER NAME]")}${r("Email", "[EMAIL]")}${r("Phone", "[PHONE]")}<p class="fine" style="margin-top:8px">If not resolved in 30 days, you can complain to the RBI Ombudsman at cms.rbi.org.in.</p></div></div>`
  };
  if (only) return views[only];
  const tabs = [["overview", "Overview"], ["loan", "My loan"], ["profile", "My details"], ["docs", "Documents"], ["help", "Help"]];
  return {
    wide: true,
    body: `<div class="dash-head">
        <div class="who">${U.selfie && U.selfie.img ? `<img class="avatar-lg" src="${U.selfie.img}" alt="">` : `<span class="avatar-lg">${esc(initials)}</span>`}
          <div><h1 class="h2">Hi, ${esc(first)}</h1><p class="sub">+91 ${esc(U.phone)} ${verifiedTag()}</p></div></div>
        <button type="button" class="btn2 small" data-logout>Log out</button></div>
      <div class="tabs" role="tablist" aria-label="Profile sections">${tabs.map(([id, n]) => `<button type="button" role="tab" aria-selected="${tab === id}" data-tab="${id}">${n}</button>`).join("")}</div>
      <div class="tab-body" role="tabpanel">${views[tab]}</div>`,
    cta: ""
  };
};

S._profileBody = () => S._legacyDash("profile");
S._helpBody = () => S._legacyDash("help");

/* =========================================================
   CUSTOMER PORTAL (after login)
   Application lifecycle:
   Documents pending → Under review → Approved → (KFS + e-sign) → Disbursed → Closed
   ========================================================= */

/* Required documents. Edit to match your credit policy. */
function monthLabel(back) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - back); return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }); }
const DOCS = [
  { id: "salary1", name: `Salary slip – ${monthLabel(1)}`, group: "Income", req: true, accept: ".pdf,image/*" },
  { id: "salary2", name: `Salary slip – ${monthLabel(2)}`, group: "Income", req: true, accept: ".pdf,image/*" },
  { id: "salary3", name: `Salary slip – ${monthLabel(3)}`, group: "Income", req: true, accept: ".pdf,image/*" },
  { id: "bank", name: "Bank statement – last 3 months", group: "Income", req: true, accept: ".pdf", note: "PDF from your bank or net banking. Add the password if it's protected." },
  { id: "pan", name: "PAN card", group: "Identity", req: true, accept: ".pdf,image/*" },
  { id: "aadhaarF", name: "Aadhaar card – front", group: "Identity", req: true, accept: ".pdf,image/*" },
  { id: "aadhaarB", name: "Aadhaar card – back", group: "Identity", req: true, accept: ".pdf,image/*" },
  { id: "address", name: "Current address proof", group: "Other", req: false, accept: ".pdf,image/*", note: "Only if your current address is different from Aadhaar (rent agreement, utility bill)." },
  { id: "empId", name: "Company ID card", group: "Other", req: false, accept: ".pdf,image/*" }
];
const MAX_MB = 5;
const SITE_LINK = "loanishere.in/login";   // [REPLACE with your real login URL]

U.docs = U.docs || {}; U.messages = U.messages || []; U.letters = U.letters || []; U.app = U.app || null;

function notify(text, channels = ["SMS", "WhatsApp"]) {
  // Demo only: in production, send through your SMS / WhatsApp / email provider from the backend (DLT-approved templates for SMS).
  U.messages.push({ text, channels, at: new Date().toISOString(), read: false });
  V.toast = `Message sent to +91 ${U.phone} via ${channels.join(" & ")}`;
  clearTimeout(V.toastT); V.toastT = setTimeout(() => { V.toast = ""; if (V.screen === "dashboard") renderApp(); }, 4500);
}
const reqDocs = () => DOCS.filter(d => d.req);
const docsReady = () => reqDocs().every(d => U.docs[d.id]);
const appOpen = () => U.app && ["Documents pending", "Under review", "Approved"].includes(U.app.status);
function tickStatus() {
  if (U.app && U.app.status === "Under review" && Date.now() - new Date(U.app.reviewAt) > 6000) {   // Simulated credit approval
    U.app.status = "Approved"; U.app.approvedAt = new Date().toISOString();
    Object.values(U.docs).forEach(x => { x.status = "Verified"; });
    log(`Application ${U.app.leadId} approved`);
    notify(`Good news, ${U.personal.name.split(" ")[0]}! Your LoanIsHere loan of Rs ${fmt(U.app.amount)} is approved. Sign your agreement to get the money: ${SITE_LINK}`, ["SMS", "WhatsApp", "Email"]);
    save(); return true;
  }
  return false;
}
setInterval(() => { if (tickStatus() && !$("#apply").hidden && V.screen === "dashboard") renderApp(); }, 1500);

/* ---------- Applied screen (right after choosing the amount) ---------- */
S.applied = () => {
  const m = U.messages[U.messages.length - 1];
  return {
    body: `<div class="big-ok"><div>${ic.tick("#fff", 44)}</div></div>
      <h1 class="h2" style="text-align:center">Your loan application is submitted!</h1>
      <p class="sub" style="text-align:center">Application ID <b style="color:var(--head)">${U.app.leadId}</b> for ₹${fmt(U.app.amount)}. Just upload your documents to complete it.</p>
      <div class="msg-preview"><div class="msg-head">${dIcon("chat", 16)} SMS &amp; WhatsApp sent to +91 ${esc(U.phone)}</div><div class="bubble">${esc(m.text)}</div></div>
      <div class="panel glass" style="box-shadow:none"><b class="ref-title">Documents you'll need</b>
        <ul class="tips">${reqDocs().map(d => `<li>${d.name}</li>`).join("")}</ul></div>`,
    cta: `<button type="button" class="btn block" data-tab="docs">Upload documents now</button>`
  };
};

/* ---------- Document upload helpers ---------- */
function fileSize(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB"; }
function makeThumb(file) {
  return new Promise(res => {
    if (!file.type.startsWith("image/")) return res(null);
    const img = new Image();
    img.onload = () => { const c = document.createElement("canvas"), s = 96, r = Math.min(s / img.width, s / img.height); c.width = img.width * r; c.height = img.height * r; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", .7)); URL.revokeObjectURL(img.src); };
    img.onerror = () => res(null); img.src = URL.createObjectURL(file);
  });
}
async function takeFile(id, file) {
  const spec = DOCS.find(d => d.id === id); V.docErr = V.docErr || {};
  const okType = spec.accept.split(",").some(a => a === "image/*" ? file.type.startsWith("image/") : file.name.toLowerCase().endsWith(a));
  if (!okType) { V.docErr[id] = spec.accept === ".pdf" ? "Please upload a PDF file" : "Upload a PDF, JPG or PNG"; renderApp(); return; }
  if (file.size > MAX_MB * 1048576) { V.docErr[id] = `File is too large. Max ${MAX_MB} MB`; renderApp(); return; }
  V.docErr[id] = ""; V.uploading = id; renderApp();
  const thumb = await makeThumb(file);
  if (API.demoMode) {   // no backend: keep the file only in this browser
    U.docs[id] = { name: file.name, size: file.size, type: file.type, thumb, at: new Date().toISOString(), status: "Uploaded" };
    V.uploading = null; save(); renderApp(); return;
  }
  const r = await API.upload(id, file);
  V.uploading = null;
  if (!r.ok) { V.docErr[id] = r.error || "Upload failed. Please try again."; renderApp(); return; }
  U.docs[id] = { name: file.name, size: file.size, type: file.type, thumb, at: r.uploaded_at || new Date().toISOString(), status: "Uploaded", fileId: r.id };
  save(); renderApp();
}

/* ---------- Portal pages ---------- */
const PNAV = [
  ["home", "Dashboard", "grid"], ["summary", "Account summary", "bars"], ["payment", "Payment", "pay"], ["letters", "Request letter", "send"],
  ["apply", "Apply for loan", "apply"], ["docs", "Documents", "doc"], ["profile", "My profile", "user"], ["messages", "Messages", "chat"], ["help", "Help & support", "help"]
];
Object.assign(DI, {
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  bars: '<path d="M6 20V10M12 20V4M18 20v-7"/>',
  send: '<path d="M4 12l16-8-6 16-2-7z"/>',
  chat: '<path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M9 13l2 2 4-4"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>'
});
const statusColor = s => ({ "Documents pending": "#F59E0B", "Under review": "#3B82F6", "Approved": "#16A06A", "Disbursed": "#16A06A", "Active": "#16A06A", "Closed": "#64748B", "Repaid": "#64748B" }[s] || "#64748B");

function stageTrack() {
  const st = ["Applied", "Documents", "Review", "Approved", "Disbursed"];
  const idx = !U.app ? -1 : { "Documents pending": 1, "Under review": 2, "Approved": 3, "Disbursed": 5 }[U.app.status] ?? 0;
  return `<div class="stages">${st.map((s, i) => `<div class="stage ${i < idx ? "done" : i === idx ? "cur" : ""}"><span class="dot ${i < idx ? "ok" : ""}">${i < idx ? ic.tick("#fff", 11) : i + 1}</span><small>${s}</small></div>`).join("")}</div>`;
}
function nextStep() {
  if (U.app && U.app.status === "Documents pending") {
    const n = reqDocs().filter(d => !U.docs[d.id]).length;
    return `<div class="next-card warn"><div><b>Upload your documents</b><p>Your application ${U.app.leadId} is submitted. ${n ? `${n} document${n > 1 ? "s" : ""} left to upload.` : "All set — submit them for review."}</p></div><button type="button" class="btn small" data-tab="docs">${n ? "Upload now" : "Submit documents"}</button></div>`;
  }
  if (U.app && U.app.status === "Under review") return `<div class="next-card info"><div><b>We're reviewing your documents</b><p>This usually takes [X] minutes [CONFIRM]. We'll message you as soon as it's done.</p></div><span class="dot wait"></span></div>`;
  if (U.app && U.app.status === "Approved") return `<div class="next-card ok"><div><b>Your loan is approved!</b><p>Sign the agreement and set up repayment to receive ₹${fmt(calc(U.app.amount, nextSalary().days).net)} in your bank.</p></div><button type="button" class="btn small" data-sign-app>Review &amp; sign</button></div>`;
  if (!profileDone()) return `<div class="next-card warn"><div><b>Complete your profile</b><p>Finish your details to apply for a loan.</p></div><button type="button" class="btn small" data-to="${firstIncomplete()}">Continue</button></div>`;
  if (!locked()) return `<div class="next-card"><div><b>Need money before salary day?</b><p>Check your eligibility in under a minute. It's free.</p></div><button type="button" class="btn small" data-apply-now>Apply for loan</button></div>`;
  return "";
}

function pageHome() {
  const L = U.loan, active = L && L.status === "Active", st = active ? loanStatus(L) : null;
  const leadId = U.app ? U.app.leadId : "—";
  const amount = active ? L.amount : U.app ? U.app.amount : 0;
  const status = active ? "Loan active" : U.app ? U.app.status : (L ? "Loan closed" : profileDone() ? "Profile complete" : "Profile incomplete");
  const stat = (label, value, icon, attrs) => `<button type="button" class="stat-card" ${attrs}><span><small>${label}</small><b>${value}</b></span><span class="stat-ic">${dIcon(icon, 26, "#fff")}</span></button>`;
  const loanHero = active ? `<div class="loan-card">
      <div class="loan-top"><span>Loan ${L.id}</span><span class="status-chip">${st.daysLeft < 0 ? "Overdue" : "Active"}</span></div>
      <div class="loan-main">${ring(1 - st.daysLeft / L.days, Math.max(0, st.daysLeft), st.daysLeft === 1 ? "day left" : "days left")}
        <div class="loan-due"><small>Amount due on ${fmtDate(L.due)}</small><b>₹${fmt(st.dueAtMaturity)}</b><span>Pay today to close: <strong>₹${fmt(st.dueToday)}</strong>${st.save > 0 ? ` · save ₹${fmt(st.save)}` : ""}</span></div></div>
      <div class="loan-grid"><div><small>Approved</small><b>₹${fmt(L.amount)}</b></div><div><small>Credited to bank</small><b>₹${fmt(L.net)}</b></div><div><small>Total repayment</small><b>₹${fmt(L.total)}</b></div><div><small>Paid so far</small><b>₹${fmt(st.paid)}</b></div></div>
      <div class="loan-actions"><button type="button" class="btn-white small" data-pay-open>Pay now</button><button type="button" class="ghost-white" data-tab="summary">Account summary</button></div></div>` : "";
  const acts = (U.activity || []).slice(-5).reverse();
  return `<div class="stat-row">
      ${stat("Active lead ID", leadId, "box", 'data-tab="summary"')}
      ${stat(active ? "Loan amount" : "Applied for loan", amount ? "₹" + fmt(amount) : "—", "layers", 'data-tab="apply"')}
      ${stat("Status", status, "brief", U.app && U.app.status === "Documents pending" ? 'data-tab="docs"' : 'data-tab="summary"')}
    </div>
    ${U.app && U.app.status !== "Disbursed" ? `<div class="pcard glass">${stageTrack()}</div>` : ""}
    ${nextStep()}${loanHero}
    <div class="dash-grid">
      <button type="button" class="dcard glass score-mini clickable" ${done("personal") ? 'data-to="score"' : 'data-tab="profile"'}><div class="dcard-h"><b>Credit score</b>${dIcon("chev", 18)}</div>
        ${U.bureau.score ? `${gauge(U.bureau.score, false)}<p class="fine" style="text-align:center">TransUnion CIBIL · ${fmtDate(U.bureau.fetchedOn)}</p>` : `<p class="sub" style="font-size:14px">${done("personal") ? "Check your CIBIL score for free." : "Add your PAN to check your score."}</p>`}</button>
      <div class="dcard glass"><div class="dcard-h"><b>Profile checklist</b></div>
        ${PROFILE_STEPS.map(s => `<button type="button" class="check-row" ${locked() || appOpen() ? "disabled" : `data-to="${s.id}"`}><span class="dot ${done(s.id) ? "ok" : "todo"}">${done(s.id) ? ic.tick("#fff", 12) : ""}</span>${s.name}${locked() || appOpen() ? "" : dIcon("chev", 16)}</button>`).join("")}</div>
      <div class="dcard glass"><div class="dcard-h"><b>Recent activity</b></div>
        ${acts.length ? `<div class="tl">${acts.map(a => `<div><span class="dot ok">${ic.tick("#fff", 11)}</span><span><b>${esc(a.text)}</b><small>${new Date(a.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</small></span></div>`).join("")}</div>` : '<p class="sub" style="font-size:14px">Nothing yet.</p>'}</div>
    </div>`;
}
function pageDocs() {
  const groups = ["Income", "Identity", "Other"], pending = U.app && U.app.status === "Documents pending";
  const lockedDocs = U.app && ["Under review", "Approved", "Disbursed"].includes(U.app.status);
  const n = reqDocs().filter(d => U.docs[d.id]).length, total = reqDocs().length;
  const slot = d => {
    const f = U.docs[d.id], err = (V.docErr || {})[d.id], busy = V.uploading === d.id;
    return `<div class="upload-slot ${f ? "has" : ""}" data-drop="${d.id}">
      <div class="us-ic">${f && f.thumb ? `<img src="${f.thumb}" alt="">` : dIcon(f ? "doc" : "upload", 22)}</div>
      <div class="us-t"><b>${d.name}${d.req ? "" : ' <span class="muted" style="font-weight:500">(optional)</span>'}</b>
        <small>${busy ? "Uploading…" : f ? `${esc(f.name)} · ${fileSize(f.size)}` : (d.note || (d.accept === ".pdf" ? "PDF, up to 5 MB" : "PDF, JPG or PNG, up to 5 MB"))}</small>
        ${d.id === "bank" && f && !lockedDocs ? `<input class="input pw" id="f-bankpw" type="password" placeholder="PDF password (if any)" data-bind="V.bankPw" value="${esc(V.bankPw || "")}" aria-label="Bank statement PDF password">` : ""}
        ${err ? `<small class="err">${err}</small>` : ""}</div>
      <div class="us-a">${f ? `<span class="vtag" style="background:${statusColor(f.status === "Verified" ? "Approved" : f.status === "Under review" ? "Under review" : "Approved")}22;color:${f.status === "Under review" ? "#2563EB" : "var(--ok)"}">${f.status}</span>` : ""}
        ${lockedDocs ? "" : `<label class="btn2 small up-btn">${f ? "Replace" : "Upload"}<input type="file" class="sr-only" accept="${d.accept}" data-doc="${d.id}"></label>
        ${f ? `<button type="button" class="iconbtn" data-doc-remove="${d.id}" aria-label="Remove ${d.name}">${dIcon("x", 16)}</button>` : ""}`}</div>
    </div>`;
  };
  return `<div class="pcard glass">
      <div class="doc-progress"><div><b>${n} of ${total} required documents uploaded</b><small>${pending ? "Upload all required documents, then submit them for review." : lockedDocs ? "Your documents are submitted. You can't change them during review." : "Upload now to make your next application faster."}</small></div>
        <div class="track"><i style="width:${n / total * 100}%"></i></div></div>
      ${groups.map(g => `<h3 class="doc-group">${g === "Income" ? "Income documents" : g === "Identity" ? "Identity documents" : "Other documents"}</h3>${DOCS.filter(d => d.group === g).map(slot).join("")}`).join("")}
      ${pending ? `<button type="button" class="btn block" data-docs-submit ${docsReady() ? "" : "disabled"} style="margin-top:8px">Submit documents for review</button>` : ""}
      <p class="fine" style="margin-top:6px">${ic.lock} Files are encrypted and used only to assess your loan.</p></div>`;
}
function pageSummary() {
  const L = U.loan, day = 864e5;
  const loans = U.history.map(h => (L && h.id === L.id) ? L : h).slice().reverse();
  const chip = st => `<span class="tchip" style="background:${statusColor(st)}1f;color:${statusColor(st)}">${st}</span>`;
  const money = n => n == null ? "—" : "₹" + fmt(n);
  const paidOf = x => (x.payments || []).reduce((a, p) => a + p.amount, 0);
  const outstanding = x => x.status === "Active" ? loanStatus(x).dueToday : 0;

  /* 1. All loans */
  const loansTable = `<div class="dcard glass"><div class="dcard-h"><b>My loans</b><span class="muted" style="margin-left:auto;font-size:13px">${loans.length} loan${loans.length === 1 ? "" : "s"}</span></div>
    ${loans.length ? `<div class="table-wrap"><table class="dtable">
      <thead><tr><th>Loan ID</th><th>Disbursed on</th><th class="amt">Loan amount</th><th class="amt">Total repayment</th><th>Due date</th><th class="amt">Paid</th><th class="amt">Outstanding</th><th>Status</th></tr></thead>
      <tbody>${loans.map(x => `<tr><td><b>${x.id}</b></td><td>${fmtDate(x.approvedOn)}</td><td class="amt">${money(x.amount)}</td><td class="amt">${money(x.total)}</td>
        <td>${x.due ? fmtDate(x.due) : "—"}</td><td class="amt">${money(paidOf(x))}</td><td class="amt"><b>${money(outstanding(x))}</b></td><td>${chip(x.status === "Closed" ? "Repaid" : x.status)}</td></tr>`).join("")}</tbody>
    </table></div>` : '<p class="sub" style="font-size:14px">No loans yet.</p>'}</div>`;

  /* 2. Current loan breakup */
  let breakup = "", ledger = "";
  if (L) {
    const st = loanStatus(L), closed = L.status === "Closed";
    const paid = paidOf(L);
    const interestCharged = closed ? Math.max(0, paid - L.amount) : Math.round(L.amount * CONFIG.ratePerDay / 100 * st.used);
    const rows = [
      ["Loan amount (sanctioned)", L.amount], ["Processing fee", -L.fee], ["GST on processing fee", -L.gst], ["Amount credited to bank", L.net, "strong"],
      ["Interest rate", `${CONFIG.ratePerDay}% per day`], ["Tenure", `${L.days} days`], ["Interest for full tenure", L.interest], ["Total repayment on due date", L.total, "strong"],
      ["APR", L.apr.toFixed(1) + "%"], ["Due date", fmtDate(L.due)], ["Repayment method", L.mandate === "upi" ? "UPI AutoPay" : "e-NACH"],
      [closed ? "Interest charged" : `Interest till today (${st.used} day${st.used > 1 ? "s" : ""})`, interestCharged], ["Paid so far", paid],
      [closed ? "Outstanding" : "Outstanding today (to close now)", closed ? 0 : st.dueToday, "strong"]
    ];
    breakup = `<div class="dcard glass"><div class="dcard-h"><b>Loan ${L.id} · breakup</b>${chip(closed ? "Repaid" : L.status)}</div>
      <div class="table-wrap"><table class="dtable kv"><thead><tr><th>Particulars</th><th class="amt">Amount / value</th></tr></thead>
      <tbody>${rows.map(([k, v, cls]) => `<tr class="${cls || ""}"><td>${k}</td><td class="amt">${typeof v === "number" ? (v < 0 ? "− ₹" + fmt(-v) : "₹" + fmt(v)) : v}</td></tr>`).join("")}</tbody></table></div>
      ${L.status === "Active" ? `<button type="button" class="btn block" data-pay-open style="margin-top:14px">Pay ₹${fmt(st.dueToday)} and close</button>` : ""}</div>`;

    /* 3. Statement (ledger) */
    const ev = [{ at: L.approvedOn, desc: "Loan disbursed", sub: `₹${fmt(L.net)} credited after fee + GST of ₹${fmt(L.fee + L.gst)}`, dr: L.amount }];
    const endAt = closed ? L.closedOn : new Date().toISOString();
    (L.payments || []).forEach(p => ev.push({ at: p.at, desc: "Payment received", sub: `${p.method} · ${p.id}`, cr: p.amount }));
    if (interestCharged) ev.push({ at: endAt, desc: closed ? "Interest charged" : "Interest accrued till today", sub: `${CONFIG.ratePerDay}% per day`, dr: interestCharged, order: 1 });
    ev.sort((a, b) => new Date(a.at) - new Date(b.at) || (b.order || 0) - (a.order || 0));
    let bal = 0;
    ledger = `<div class="dcard glass"><div class="dcard-h"><b>Loan statement</b><span class="muted" style="margin-left:auto;font-size:13px">${fmtDate(L.approvedOn)} – ${fmtDate(endAt)}</span></div>
      <div class="table-wrap"><table class="dtable">
      <thead><tr><th>Date</th><th>Description</th><th class="amt">Debit</th><th class="amt">Credit</th><th class="amt">Balance</th></tr></thead>
      <tbody>${ev.map(x => { bal += (x.dr || 0) - (x.cr || 0); return `<tr><td>${fmtDate(x.at)}</td><td><b>${x.desc}</b><small>${esc(x.sub)}</small></td><td class="amt">${x.dr ? "₹" + fmt(x.dr) : ""}</td><td class="amt credit">${x.cr ? "₹" + fmt(x.cr) : ""}</td><td class="amt"><b>₹${fmt(Math.max(0, bal))}</b></td></tr>`; }).join("")}</tbody>
      <tfoot><tr><td colspan="4">Closing balance</td><td class="amt">₹${fmt(Math.max(0, bal))}</td></tr></tfoot></table></div>
      <div class="table-actions"><button type="button" class="btn2 small" data-letter="Loan statement">Email this statement</button></div></div>`;
  }

  /* 4. Applications */
  const appTable = U.app ? `<div class="dcard glass"><div class="dcard-h"><b>Applications</b></div><div class="table-wrap"><table class="dtable">
      <thead><tr><th>Application ID</th><th>Applied on</th><th class="amt">Amount</th><th>Approved on</th><th>Status</th></tr></thead>
      <tbody><tr><td><b>${U.app.leadId}</b></td><td>${fmtDate(U.app.appliedOn)}</td><td class="amt">₹${fmt(U.app.amount)}</td><td>${U.app.approvedAt ? fmtDate(U.app.approvedAt) : "—"}</td><td>${chip(U.app.status)}</td></tr></tbody></table></div></div>` : "";

  const empty = !L && !U.app ? `<div class="next-card"><div><b>No loans yet</b><p>Apply in a few minutes. It's free to check.</p></div><button type="button" class="btn small" data-apply-now>Apply for loan</button></div>` : "";
  return `${empty}${loansTable}${ledger}${breakup}${appTable}`;
}
function pagePayment() {
  const L = U.loan, active = L && L.status === "Active", st = active ? loanStatus(L) : null;
  const pays = (U.loan && U.loan.payments) || [];
  return `${active ? `<div class="next-card ok"><div><b>₹${fmt(st.dueToday)} to close your loan today</b><p>Or pay ₹${fmt(st.dueAtMaturity)} on ${fmtDate(L.due)}. Part payments are allowed.</p></div><button type="button" class="btn small" data-pay-open>Pay now</button></div>` : `<div class="next-card"><div><b>No payment due</b><p>You don't have an active loan.</p></div></div>`}
    <div class="dcard glass"><div class="dcard-h"><b>Payment history</b></div>${pays.length ? pays.slice().reverse().map(x => `<div class="row"><span>${fmtDate(x.at)} · ${esc(x.method)}<br><small class="muted">${x.id}</small></span><b>₹${fmt(x.amount)}</b></div>`).join("") : '<p class="sub" style="font-size:14px">No payments yet.</p>'}</div>`;
}
function pageLetters() {
  const L = U.loan, types = [
    ["Loan statement", "Full details of your loan and payments", !!L],
    ["No Objection Certificate (NOC)", "Issued after your loan is fully repaid", !!L && L.status === "Closed"],
    ["Foreclosure letter", "Amount needed to close your loan early", !!L && L.status === "Active"],
    ["Interest certificate", "Interest paid during the financial year", !!L]
  ];
  return `<div class="dcard glass"><div class="dcard-h"><b>Request a letter</b></div>
      ${types.map(([n, d, ok]) => `<div class="doc-row"><span class="doc-ic">${dIcon("send", 18)}</span><span>${n}<small>${ok ? d : "Not available for your account yet"}</small></span>
        ${ok ? `<button type="button" class="btn2 small" data-letter="${n}">Request</button>` : `<span class="muted">${dIcon("lock", 16)}</span>`}</div>`).join("")}</div>
    <div class="dcard glass"><div class="dcard-h"><b>Your requests</b></div>${U.letters.length ? U.letters.slice().reverse().map(l => `<div class="row"><span>${esc(l.type)}<br><small class="muted">${fmtDate(l.at)}</small></span><b>Sent to ${esc(U.email.personal || "your email")}</b></div>`).join("") : '<p class="sub" style="font-size:14px">No requests yet.</p>'}</div>`;
}
function pageMessages() {
  const list = U.messages.slice().reverse();
  return `<div class="dcard glass"><div class="dcard-h"><b>Messages sent to you</b></div>
    ${list.length ? list.map(m => `<div class="msg"><div class="msg-meta">${m.channels.map(c => `<span class="chan">${c}</span>`).join("")}<small>${new Date(m.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</small></div><div class="bubble">${esc(m.text)}</div></div>`).join("") : '<p class="sub" style="font-size:14px">No messages yet.</p>'}</div>`;
}
function pageApply() {
  if (locked()) return `<div class="next-card"><div><b>You have an active loan</b><p>Repay it to apply again. On-time repayment can increase your next limit.</p></div><button type="button" class="btn small" data-pay-open>Pay now</button></div>`;
  if (appOpen()) return `<div class="next-card warn"><div><b>Application ${U.app.leadId} is in progress</b><p>Status: ${U.app.status}.</p></div><button type="button" class="btn small" data-tab="${U.app.status === "Documents pending" ? "docs" : "home"}">View</button></div>`;
  return `<div class="next-card"><div><b>${profileDone() ? "Check your loan eligibility" : "Complete your profile first"}</b><p>${profileDone() ? "We'll check your CIBIL score and salary and show your loan range." : "A few details are missing before you can apply."}</p></div>
    <button type="button" class="btn small" ${profileDone() ? "data-apply-now" : `data-to="${firstIncomplete()}"`}>${profileDone() ? "Check eligibility" : "Complete profile"}</button></div>`;
}

S.dashboard = () => {
  tickStatus();
  if (V.tab === "overview") V.tab = "home";
  if (V.tab === "loan") V.tab = "summary";
  const tab = V.tab || "home", p = U.personal, first = (p.name || "Customer").split(" ")[0];
  if (tab === "messages" && U.messages.some(m => !m.read)) { U.messages.forEach(m => { m.read = true; }); save(); }
  const unread = U.messages.filter(m => !m.read).length;
  const title = (PNAV.find(x => x[0] === tab) || PNAV[0])[1];
  const prof = S._profileBody ? S._profileBody() : "";
  const pages = { home: pageHome, summary: pageSummary, payment: pagePayment, letters: pageLetters, apply: pageApply, docs: pageDocs, profile: () => prof, messages: pageMessages, help: () => S._helpBody() };
  const avatar = U.selfie && U.selfie.img ? `<img class="avatar-sm" src="${U.selfie.img}" alt="">` : `<span class="avatar-sm">${esc((p.name || "C").slice(0, 1).toUpperCase())}</span>`;
  return {
    portal: true,
    body: `<div class="portal ${V.navOpen ? "nav-open" : ""}">
      <nav class="pnav glass" aria-label="Account">
        <div class="pnav-user">${avatar}<span><b>${esc(p.name || "Customer")}</b><small>+91 ${esc(U.phone)}</small></span></div>
        ${PNAV.map(([id, n, icn]) => `<button type="button" class="pnav-item ${tab === id ? "on" : ""}" data-tab="${id}" ${tab === id ? 'aria-current="page"' : ""}>${dIcon(icn, 20)}<span>${n}</span>${id === "messages" && unread ? `<em>${unread}</em>` : id === "docs" && U.app && U.app.status === "Documents pending" ? "<em>!</em>" : ""}</button>`).join("")}
        <button type="button" class="pnav-item out" data-logout>${dIcon("out", 20)}<span>Log out</span></button>
      </nav>
      <div class="pscrim" data-nav-close></div>
      <section class="pmain">
        <div class="ptop">
          <button type="button" class="iconbtn pmenu" data-nav-toggle aria-label="Open menu">${dIcon("menu", 20)}</button>
          <div class="crumb"><h1 class="h2">${title}</h1><small>LoanIsHere <span aria-hidden="true">›</span> ${title}</small></div>
          <button type="button" class="iconbtn bell" data-tab="messages" aria-label="Messages${unread ? `, ${unread} unread` : ""}">${dIcon("bell", 20)}${unread ? `<em>${unread}</em>` : ""}</button>
          <span class="hi">${avatar}<span>Hi, ${esc(first)}</span></span>
        </div>
        ${V.toast ? `<div class="toast" role="status">${ic.tick("currentColor", 14)} ${esc(V.toast)}</div>` : ""}
        <div class="tab-body ${animNext ? "anim" : ""}">${pages[tab] ? pages[tab]() : pageHome()}</div>
        <p class="fine" style="text-align:center;margin-top:8px">© 2026 LoanIsHere · Loans by ${CONFIG.lender}</p>
      </section></div>`,
    cta: ""
  };
};

/* ---------- Sidebar ---------- */
function renderSide() {
  const cur = V.screen, idxApply = ["bureau", "offer", "review", "approved"].indexOf(cur);
  const item = (s, isDone, isCur) => `<button type="button" class="sstep ${isDone ? "done" : ""} ${isCur ? "cur" : ""}" ${s.id && U.loggedIn && !locked() ? `data-to="${s.id}"` : "disabled"}><span class="n">${isDone ? ic.tick("#fff", 12) : s.n}</span>${s.name}</button>`;
  $("#apply-side").innerHTML = `<h2>${U.loggedIn ? "Your profile" : "Get started"}</h2>
    ${item({ name: "Verify mobile", n: 1 }, U.loggedIn, cur === "mobile" || cur === "otp")}
    ${PROFILE_STEPS.map((s, i) => item({ ...s, n: i + 2 }, U.loggedIn && done(s.id), cur === s.id)).join("")}
    <div class="side-sep">Apply</div>
    ${APPLY_STEPS.map((s, i) => item({ name: s.name, n: i + 2 + PROFILE_STEPS.length }, idxApply > i || !!locked(), cur === s.id)).join("")}
    ${U.loggedIn ? `<button type="button" class="btn2 small" data-to="dashboard" style="margin-top:12px">My profile</button>` : ""}`;
}
function progressBar() {
  if (!ORDER.includes(V.screen) || V.screen === "approved") return "";
  const i = ORDER.indexOf(V.screen) + 1, total = ORDER.length;
  const name = (PROFILE_STEPS.concat(APPLY_STEPS).find(s => s.id === V.screen) || {}).name || "";
  return `<div class="progress"><div class="meta"><span>Step ${i + 1} of ${total}</span><span>${name}</span></div><div class="track"><i style="width:${(i + 1) / total * 100}%"></i></div></div>`;
}
function backTarget() {
  const s = V.screen;
  if (s === "otp") return "mobile";
  if (["mobile", "dashboard", "approved", "paid", "payProcessing", "applied"].includes(s)) return null;
  if (s === "score" || s === "pay" || (s === "review" && U.app && U.app.status === "Approved")) return U.loggedIn ? "dashboard" : null;
  const i = ORDER.indexOf(s);
  return i > 0 ? ORDER[i - 1] : (U.loggedIn ? "dashboard" : null);
}

/* ---------- Render ---------- */
function resendText() { return V.resend > 0 ? `Resend OTP in 0:${String(V.resend).padStart(2, "0")}` : `<button type="button" class="linkbtn" data-resend>Resend OTP</button>`; }
function startResend() {
  clearInterval(resendTimer); V.resend = 30;
  resendTimer = setInterval(() => { V.resend = Math.max(0, V.resend - 1); const el = $("#resend"); if (el) el.innerHTML = resendText(); if (!V.resend) clearInterval(resendTimer); }, 1000);
}
function renderApp(keepFocus) {
  const main = $("#apply-main"), act = document.activeElement;
  const live = keepFocus && act && main.contains(act) && act.id ? act : null;
  const out = S[V.screen](), bt = backTarget(), wasAnim = animNext;
  $("#apply").classList.toggle("wide", !!out.wide || !!out.portal); $("#apply").classList.toggle("portal-mode", !!out.portal);
  main.classList.toggle("anim", animNext);
  const tmp = document.createElement("div");
  tmp.innerHTML = `${bt ? `<button type="button" class="backbtn" data-to="${bt}">${ic.back}Back</button>` : ""}${progressBar()}<div class="apply-body">${out.body}</div>${out.cta ? `<div class="apply-cta">${out.cta}</div>` : ""}`;
  /* Keep the field the user is typing in as the same element, so the cursor never jumps */
  if (live) {
    const twin = tmp.querySelector("#" + CSS.escape(live.id));
    if (twin) {
      ["aria-invalid", "readonly", "disabled"].forEach(a => twin.hasAttribute(a) ? live.setAttribute(a, twin.getAttribute(a)) : live.removeAttribute(a));
      const want = twin.getAttribute("value");
      if (want !== null && live.value !== want) {
        let pos = null; try { pos = live.selectionStart; } catch (e) {}
        live.value = want;
        try { if (pos != null) live.setSelectionRange(Math.min(pos, want.length), Math.min(pos, want.length)); } catch (e) {}
      }
      twin.replaceWith(live);
    }
  }
  main.replaceChildren(...tmp.childNodes);
  renderSide();
  $$(".gauge", main).forEach(g => { if ($(".gauge-arc", g).getAttribute("stroke-dashoffset") === "282.7") runGauge(g); });
  if (wasAnim) { $("#apply-wrap").scrollTop = 0; animNext = false; const h = $(".h2", main); if (h && !keepFocus) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); } }
  if (live && document.activeElement !== live) live.focus({ preventScroll: true });
  const cam = $("#cam", main); if (cam && V.stream && cam.srcObject !== V.stream) { cam.srcObject = V.stream; cam.play().catch(() => {}); }
  updateHeader();
}
function patchLive() {
  const tmp = document.createElement("div"), out = S[V.screen]();
  tmp.innerHTML = out.body + out.cta;
  $$("[data-live]", tmp).forEach(n => { const el = $(`#apply-main [data-live="${n.dataset.live}"]`); if (el) el.innerHTML = n.innerHTML; });
}
function go(screen) {
  if ((locked() || appOpen()) && PROFILE_STEPS.some(s => s.id === screen)) screen = "dashboard";
  if (screen !== "selfie") stopCam();
  V.screen = screen; V.justCreated = V.justCreated && screen === "personal"; animNext = true;
  if (screen === "otp") startResend();
  renderApp();
  history.replaceState(null, "", "#account");
}
function stages(n, after) {
  V.loading = true; V.loadStage = 0; renderApp();
  for (let i = 1; i <= n; i++) setTimeout(() => { V.loadStage = i; if (!$("#apply").hidden) renderApp(); }, 650 * i);
  setTimeout(() => { V.loading = false; after(); }, 650 * n + 250);
}
function fetchBureau() { U.bureau = { score: demoScore(U.personal.pan), fetchedOn: new Date().toISOString() }; log(`CIBIL score fetched: ${U.bureau.score}`); save(); }
function openApp(intent) {
  lastFocus = document.activeElement;
  $("#apply").hidden = false; document.body.classList.add("lock");
  menu.classList.remove("open");
  if (!U.loggedIn) { V.after = intent; go("mobile"); return; }
  if (intent === "score") { go(done("personal") ? "score" : "personal"); V.after = "score"; return; }
  if (intent === "account" || locked()) { V.tab = "home"; go("dashboard"); return; }
  if (appOpen()) { V.tab = U.app.status === "Documents pending" ? "docs" : "home"; go("dashboard"); return; }
  go(profileDone() ? "bureau" : firstIncomplete());
}
function closeApp() {
  stopCam();
  $("#apply").hidden = true; document.body.classList.remove("lock");
  history.replaceState(null, "", location.pathname + location.search);
  if (lastFocus) lastFocus.focus();
}
function updateHeader() {
  $$("[data-open-login] .lbl").forEach(b => { b.textContent = U.loggedIn ? "My account" : "Customer login"; });
}

/* ---------- Demo data (for testing only — remove in production) ---------- */
const DEMO = {
  personal: () => Object.assign(U.personal, { name: "Rahul Sharma", pan: "ABCDE1234F", dob: "1996-05-14", gender: "Male", address: "Flat 12B, Tower 3, Sector 62", city: "Noida", state: "Uttar Pradesh", pincode: "201309", residence: "Rented" }),
  work: () => Object.assign(U.work, { company: "Acme Technologies Pvt Ltd", designation: "Senior Analyst", experience: "1–3 years", salary: "45000", salaryDay: "1", officeCity: "Noida", emi: "4000" }),
  refs: () => { U.refs = [{ name: "Suresh Sharma", relation: "Father", phone: "9811122233" }, { name: "Amit Verma", relation: "Colleague", phone: "9899988877" }]; },
  bank: () => Object.assign(U.bank, { holder: U.personal.name || "Rahul Sharma", acc: "50100234567890", acc2: "50100234567890", ifsc: "HDFC0001234", type: "Salary" })
};

/* ---------- Events ---------- */
document.addEventListener("click", e => {
  const t = e.target.closest("button, a");
  if (!t || t.disabled) return;
  const d = t.dataset;
  if (d.theme) setTheme(d.theme);
  else if (t.hasAttribute("data-toggle-theme")) setTheme(isDark() ? "light" : "dark");
  else if (t.hasAttribute("data-open-apply")) { e.preventDefault(); openApp(U.loggedIn && t.closest(".nav-right, #mobile-apply") ? "account" : "apply"); }
  else if (t.hasAttribute("data-open-score")) { e.preventDefault(); openApp("score"); }
  else if (t.hasAttribute("data-open-score-inner")) go("score");
  else if (t.hasAttribute("data-close-apply")) closeApp();
  else if (d.to) go(d.to);
  else if (d.tab) { V.tab = d.tab; V.navOpen = false; if (V.screen !== "dashboard") go("dashboard"); else { animNext = true; renderApp(); $("#apply-wrap").scrollTop = 0; } }
  else if (t.hasAttribute("data-nav-toggle")) { V.navOpen = !V.navOpen; renderApp(); }
  else if (t.hasAttribute("data-open-login")) { e.preventDefault(); openApp("account"); }
  else if (t.hasAttribute("data-apply-submit")) {
    const leadId = String(Date.now()).slice(-6) + Math.floor(100 + Math.random() * 900);   // 9 digits, unique per customer
    U.app = { leadId, amount: V.amt, appliedOn: new Date().toISOString(), status: "Documents pending" };
    log(`Applied for ₹${fmt(V.amt)} · ID ${leadId}`);
    notify(`Dear ${U.personal.name.split(" ")[0]}, your LoanIsHere loan application ${leadId} for Rs ${fmt(V.amt)} has been received. Just upload your documents to complete it: ${SITE_LINK}`);
    save(); go("applied");
  }
  else if (d.docRemove) { if (!API.demoMode) API.removeDoc(d.docRemove); delete U.docs[d.docRemove]; save(); renderApp(); }
  else if (t.hasAttribute("data-docs-submit")) {
    U.app.status = "Under review"; U.app.reviewAt = new Date().toISOString();
    Object.values(U.docs).forEach(x => { x.status = "Under review"; });
    log("Documents submitted for review");
    notify(`We've received your documents for application ${U.app.leadId}. Our team is reviewing them and will update you shortly. - LoanIsHere`);
    save(); V.tab = "home"; animNext = true; renderApp();
  }
  else if (t.hasAttribute("data-sign-app")) { V.amt = U.app.amount; V.kfsRead = false; V.signed = false; go("review"); }
  else if (d.letter) {
    U.letters.push({ type: d.letter, at: new Date().toISOString() }); log(`${d.letter} requested`);
    notify(`Your ${d.letter} request is received. It will be emailed to ${U.email.personal || "your registered email"} within [X] hours. - LoanIsHere`, ["Email", "SMS"]);
    save(); renderApp();
  }
  else if (t.hasAttribute("data-cam-start")) startCam();
  else if (t.hasAttribute("data-cam-cancel")) { stopCam(); renderApp(); }
  else if (t.hasAttribute("data-cam-capture")) { const v = $("#cam"); if (v && v.videoWidth) checkFace(squareJpeg(v, true)); }
  else if (t.hasAttribute("data-cam-retake")) { U.selfie = null; save(); startCam(); }
  else if (t.hasAttribute("data-pay-open")) { V.pay = { mode: "full", custom: "", method: "upi", upi: V.pay.upi || "" }; go("pay"); }
  else if (d.payMode) { V.pay.mode = d.payMode; renderApp(); }
  else if (d.payMethod) { V.pay.method = d.payMethod; renderApp(); }
  else if (t.hasAttribute("data-pay-submit")) {
    const L = U.loan, stt = loanStatus(L), amount = V.pay.mode === "full" ? stt.dueToday : Number(V.pay.custom);
    const method = { upi: "UPI · " + V.pay.upi, card: "Debit card", netbanking: "Net banking" }[V.pay.method];
    go("payProcessing"); V.loadStage = 0;
    [1, 2, 3].forEach(n => setTimeout(() => { V.loadStage = n; if (V.screen === "payProcessing") renderApp(); }, 700 * n));
    setTimeout(() => {   // Simulated payment. Use your payment gateway's webhook to confirm real payments.
      const tx = { id: "TXN" + Date.now().toString().slice(-10), amount, method, at: new Date().toISOString() };
      L.payments = L.payments || []; L.payments.push(tx);
      if (V.pay.mode === "full") { L.status = "Closed"; L.closedOn = tx.at; const h = U.history.find(x => x.id === L.id); if (h) Object.assign(h, JSON.parse(JSON.stringify(L))); log(`Loan ${L.id} repaid in full`); }
      else log(`Part payment of ₹${fmt(amount)} received`);
      notify(`Payment of Rs ${fmt(amount)} received for loan ${L.id}. Txn ${tx.id}. ${L.status === "Closed" ? "Your loan is closed. Thank you! " : ""}- LoanIsHere`);
      V.lastTxn = tx; save(); go("paid");
    }, 2600);
  }
  else if (t.hasAttribute("data-dl")) { e.preventDefault(); t.textContent = "Demo file"; }
  else if (t.hasAttribute("data-go-otp")) {
    V.otp = ["", "", "", "", "", ""]; V.otpErr = ""; V.otpBusy = true; renderApp();
    API.sendOtp(U.phone).then(r => {
      V.otpBusy = false;
      if (r.ok) { go("otp"); return; }
      if (API.demoMode) { API.devOtp = "482915"; go("otp"); return; }   // no backend: browser-only demo
      V.otpErr = r.error || "Couldn't send the OTP. Please try again."; renderApp();
    });
  }
  else if (t.hasAttribute("data-resend")) { V.otpErr = ""; if (!API.demoMode) API.sendOtp(U.phone).then(r => { if (!r.ok) { V.otpErr = r.error || "Couldn't resend the OTP."; renderApp(); } }); startResend(); }
  else if (t.hasAttribute("data-demo-otp")) { V.otp = (API.devOtp || "").split("").slice(0, 6); renderApp(); }
  else if (t.hasAttribute("data-verify-otp")) {
    const finish = serverAccount => {
      const ph = U.phone;
      if (serverAccount) { U = Object.assign(freshAccount(), serverAccount); U.phone = ph; U.ownerPhone = ph; }
      else if (U.ownerPhone && U.ownerPhone !== U.phone) { U = freshAccount(); U.phone = ph; }
      U.ownerPhone = U.phone;
      const isNew = !U.personal.name;
      U.loggedIn = true; if (isNew) log("Profile created"); save(); V.justCreated = isNew;
      if (V.after === "score" && done("personal")) go("score");
      else if (locked()) go("dashboard");
      else go(profileDone() ? (V.after === "score" ? "score" : "bureau") : firstIncomplete());
      V.justCreated = isNew; if (isNew && V.screen === "personal") renderApp();
    };
    if (API.demoMode) { finish(null); return; }
    V.otpErr = ""; V.otpBusy = true; renderApp();
    API.verifyOtp(U.phone, V.otp.join("")).then(r => {
      V.otpBusy = false;
      if (!r.ok) { V.otpErr = r.error || "Wrong OTP. Please try again."; V.otp = ["", "", "", "", "", ""]; renderApp(); return; }
      finish(r.account || null);
    });
  }
  else if (d.demo) { DEMO[d.demo](); if (d.demo === "bank") { U.bank.verified = false; } save(); renderApp(); }
  else if (d.save) {
    V.tried[d.save] = true;
    if (!done(d.save)) { renderApp(); const f = $("#apply-main [aria-invalid=true], #apply-main .hint.err"); if (f) f.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    save(); V.justCreated = false;
    if (d.save === "personal" && V.after === "score") { V.after = null; go("score"); return; }
    const ids = PROFILE_STEPS.map(x => x.id), from = ids.indexOf(d.save);
    const next = ids.slice(from + 1).concat(ids.slice(0, from)).find(id => !done(id));
    go(next || "bureau");
  }
  else if (d.emailSend) { V.emailOtp[d.emailSend] = { sent: true, code: "", err: "" }; renderApp(); const f = $(`#f-otp-${d.emailSend}`); if (f) f.focus(); }
  else if (d.emailVerify) {
    const st = V.emailOtp[d.emailVerify];
    if (st.code === DEMO_EMAIL_OTP) { U.email[d.emailVerify + "Verified"] = true; st.sent = false; save(); }
    else st.err = "Incorrect OTP. Please try again.";
    renderApp();
  }
  else if (d.emailChange) { U.email[d.emailChange + "Verified"] = false; save(); renderApp(); }
  else if (t.hasAttribute("data-penny")) {
    V.penny = "checking"; renderApp();
    setTimeout(() => { U.bank.verified = true; U.bank.nameMatched = (U.bank.holder || U.personal.name).toUpperCase(); V.penny = "idle"; save(); if (V.screen === "bank") renderApp(); }, 1600);
  }
  else if (t.hasAttribute("data-check")) {
    const have = U.bureau.score && (Date.now() - new Date(U.bureau.fetchedOn)) < 30 * 864e5;
    stages(4, () => { if (!have) fetchBureau(); V.amt = 0; go("offer"); });
  }
  else if (t.hasAttribute("data-fetch-score")) stages(4, () => { fetchBureau(); animNext = true; renderApp(); });
  else if (t.hasAttribute("data-apply-now")) { if (appOpen()) { V.tab = "docs"; go("dashboard"); } else go(profileDone() ? "bureau" : firstIncomplete()); }
  else if (d.mandate) { V.mandate = d.mandate; renderApp(); }
  else if (t.hasAttribute("data-sign")) { V.signed = true; renderApp(); }
  else if (t.hasAttribute("data-submit")) {
    const el = eligibility(), c = calc(V.amt, el.days);
    if (U.loan) { const prev = U.history.find(x => x.id === U.loan.id); if (prev) Object.assign(prev, JSON.parse(JSON.stringify(U.loan)), { status: U.loan.status === "Closed" ? "Closed" : U.loan.status }); }
    const id = "LIH" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + String(Date.now()).slice(-5) + Math.floor(10 + Math.random() * 90);
    U.loan = { id, status: "Active", lender: CONFIG.lender, amount: V.amt, fee: c.fee, gst: c.gst, net: c.net, interest: c.interest, total: c.total, apr: c.apr, days: el.days, due: el.date.toISOString(), approvedOn: new Date().toISOString(), mandate: V.mandate };
    U.history.push({ id, amount: V.amt, approvedOn: U.loan.approvedOn, status: "Active", net: c.net, total: c.total, due: el.date.toISOString() });
    U.loan.payments = []; log(`Agreement signed · loan ${id}`); log(`₹${fmt(c.net)} credited to bank`);
    if (U.app) U.app.status = "Disbursed";
    notify(`Rs ${fmt(c.net)} has been credited to your account ${maskAcc(U.bank.acc)}. Repay Rs ${fmt(c.total)} by ${fmtDate(el.date)}. Loan ID ${id}. - LoanIsHere`, ["SMS", "WhatsApp", "Email"]);
    save(); V.kfsRead = false; V.signed = false; go("approved");
  }
  else if (t.hasAttribute("data-logout")) { API.logout(); U.loggedIn = false; V.navOpen = false; save(); closeApp(); updateHeader(); }
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.dataset && t.dataset.doc && t.files && t.files[0]) { takeFile(t.dataset.doc, t.files[0]); t.value = ""; return; }
  if (t.hasAttribute && t.hasAttribute("data-selfie-file") && t.files && t.files[0]) {
    const img = new Image(); img.onload = () => checkFace(squareJpeg(img, false)); img.src = URL.createObjectURL(t.files[0]);
  }
});
document.addEventListener("input", e => {
  const t = e.target;
  if (t.hasAttribute("data-selfie-file") || t.dataset.doc) return;
  if (!$("#apply-main").contains(t)) return;
  if (t.dataset.bind) {
    const p = t.dataset.bind;
    let v = t.type === "checkbox" ? t.checked : t.value;
    if (t.type === "range") { set(p, Number(v)); patchLive(); return; }
    if (/phone$|pincode$|salary$|emi$|acc2?$|custom$/.test(p)) v = v.replace(/\D/g, "").slice(0, /phone$/.test(p) ? 10 : /pincode$/.test(p) ? 6 : 18);
    if (/pan$|ifsc$/.test(p)) v = v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, /pan$/.test(p) ? 10 : 11);
    if (p.startsWith("U.bank.") && p !== "U.bank.type") U.bank.verified = false;
    set(p, v);
    if (p.startsWith("U.") && p !== "U.phone") save();
    renderApp(true);
  } else if (t.dataset.emailCode) {
    V.emailOtp[t.dataset.emailCode].code = t.value.replace(/\D/g, "").slice(0, 6); V.emailOtp[t.dataset.emailCode].err = "";
    renderApp(true);
  } else if (t.dataset.otp != null) {
    const i = Number(t.dataset.otp), digits = t.value.replace(/\D/g, "");
    if (digits.length > 1) digits.slice(0, 6 - i).split("").forEach((dg, k) => { V.otp[i + k] = dg; }); else V.otp[i] = digits;
    renderApp(true);
    if (digits) { const n = $(`[data-otp="${Math.min(5, i + Math.max(1, digits.length))}"]`); if (n) n.focus(); }
  }
});
document.addEventListener("click", e => { if (e.target.closest("[data-nav-close]")) { V.navOpen = false; renderApp(); } });
document.addEventListener("dragover", e => { const z = e.target.closest && e.target.closest("[data-drop]"); if (z) { e.preventDefault(); z.classList.add("drag"); } });
document.addEventListener("dragleave", e => { const z = e.target.closest && e.target.closest("[data-drop]"); if (z) z.classList.remove("drag"); });
document.addEventListener("drop", e => { const z = e.target.closest && e.target.closest("[data-drop]"); if (z && e.dataTransfer.files[0] && !(U.app && ["Under review", "Approved", "Disbursed"].includes(U.app.status))) { e.preventDefault(); takeFile(z.dataset.drop, e.dataTransfer.files[0]); } });
document.addEventListener("click", e => { const c = e.target.closest("[data-card-to]"); if (c && !e.target.closest("button, a")) go(c.dataset.cardTo); });
document.addEventListener("keydown", e => {
  const t = e.target;
  if ((e.key === "Enter" || e.key === " ") && t.dataset && t.dataset.cardTo) { e.preventDefault(); go(t.dataset.cardTo); return; }
  if (e.key === "Escape" && !$("#apply").hidden) closeApp();
  if (t.dataset && t.dataset.otp != null && e.key === "Backspace" && !t.value && Number(t.dataset.otp) > 0) $(`[data-otp="${Number(t.dataset.otp) - 1}"]`).focus();
});

/* Landing page sample score gauge */
(function () {
  const box = $("#score-preview"); if (!box) return;
  box.innerHTML = gauge(762, true);
  if ("IntersectionObserver" in window) { const io = new IntersectionObserver(en => { if (en[0].isIntersecting) { runGauge(box); io.disconnect(); } }, { threshold: .4 }); io.observe(box); } else runGauge(box);
})();
updateHeader();
if (/^#(apply|account)/.test(location.hash)) openApp(U.loggedIn ? "account" : "apply");
else if (/^#credit-score/.test(location.hash)) openApp("score");

/* ---------- Load the customer's saved account from the server ---------- */
API.restore().then(acct => {
  if (acct === undefined) { API.demoMode = true; return; }          // no backend found → browser-only demo
  if (acct === "offline") return;                                  // keep what this browser has
  if (acct) {
    const ph = acct.phone || U.phone;
    U = Object.assign(freshAccount(), acct); U.phone = ph; U.ownerPhone = ph; U.loggedIn = true;
  } else if (U.loggedIn) {
    U = freshAccount();                                              // server session ended → log out here too
  }
  try { localStorage.setItem(STORE_KEY, JSON.stringify(U)); } catch (e) {}
  updateHeader();
  if (!$("#apply").hidden) { if (U.loggedIn) { V.tab = "home"; go("dashboard"); } else go("mobile"); }
});
