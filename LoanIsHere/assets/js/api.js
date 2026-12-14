/* =========================================================
   LoanIsHere — connection to the PHP backend (api/ folder)
   - OTP login (send / verify)
   - restores the customer's account from the server on page load
   - saves every change to the server (debounced)
   - uploads and deletes documents
   If the api/ folder is missing, the site keeps working in
   browser-only demo mode.
   ========================================================= */
const API = (() => {
  const BASE = "api/";
  let csrf = "";
  let authed = false;
  let timer = null;
  let queued = null;

  async function call(path, { method = "GET", body = null, form = null } = {}) {
    const headers = { "X-Requested-With": "LoanIsHere" };
    if (csrf) headers["X-CSRF-Token"] = csrf;
    if (body) headers["Content-Type"] = "application/json";
    try {
      const res = await fetch(BASE + path, {
        method, headers, credentials: "same-origin",
        body: form || (body ? JSON.stringify(body) : null)
      });
      let data = {};
      try { data = await res.json(); } catch (e) { data = { ok: false, error: "Server sent an invalid reply" }; }
      if (data.csrf) csrf = data.csrf;
      if (res.status === 401) authed = false;
      return Object.assign({ ok: res.ok }, data, { status: res.status });
    } catch (e) {
      return { ok: false, offline: true, error: "Can't reach the server. Check your internet and try again." };
    }
  }

  // Strip fields the server doesn't need from the account snapshot
  function snapshot(U) {
    const copy = JSON.parse(JSON.stringify(U));
    delete copy.loggedIn;
    return copy;
  }

  async function flush() {
    timer = null;
    if (!queued || !authed) return;
    const data = queued; queued = null;
    const r = await call("sync.php", { method: "POST", body: { account: data } });
    if (!r.ok && !r.offline && r.status !== 401) console.warn("Sync failed:", r.error);
    if (r.offline) { queued = queued || data; timer = setTimeout(flush, 5000); }
  }

  return {
    devOtp: "",
    demoMode: false,
    get authed() { return authed; },

    /** Called once on page load. Returns the account, null if logged out, "offline", or undefined if there is no backend. */
    async restore() {
      const r = await call("me.php");
      if (r.status === 404) return undefined;          // api/ folder not uploaded
      if (r.offline) return "offline";
      authed = !!r.loggedIn;
      return r.loggedIn ? (r.account || { phone: r.phone }) : null;
    },

    async sendOtp(phone) {
      const r = await call("send-otp.php", { method: "POST", body: { phone } });
      this.devOtp = r.dev_otp || "";
      if (r.status === 404) this.demoMode = true;
      return r;
    },

    async verifyOtp(phone, otp) {
      const r = await call("verify-otp.php", { method: "POST", body: { phone, otp } });
      if (r.ok) authed = true;
      return r;
    },

    /** Debounced save of the whole account to the server */
    sync(U) {
      if (!authed || !U || !U.loggedIn) return;
      queued = snapshot(U);
      clearTimeout(timer);
      timer = setTimeout(flush, 800);
    },

    async upload(docType, file) {
      const form = new FormData();
      form.append("doc_type", docType);
      form.append("file", file);
      return call("upload.php", { method: "POST", form });
    },

    async removeDoc(docType) {
      return call("delete-document.php", { method: "POST", body: { doc_type: docType } });
    },

    async logout() {
      if (queued) await flush();
      await call("logout.php", { method: "POST", body: {} });
      authed = false; csrf = "";
    }
  };
})();
