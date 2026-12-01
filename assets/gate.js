/* ==========================================================
   GATE: asks for the student code and the class password,
   unlocks the site key, decrypts the content in the browser,
   then starts the app.
   Nothing readable is stored on the server. Content, images
   and audio are AES-256-GCM encrypted with the site key. Each
   student code has its own copy of the site key, encrypted
   with a key made from (password + code) by PBKDF2-SHA-256.
   ========================================================== */
(function () {
  "use strict";
  const KEY_STORE = "mt-site-login";
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const tob64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const gate = document.getElementById("gate");
  const form = document.getElementById("gate-form");
  const input = document.getElementById("gate-pw");
  const codeIn = document.getElementById("gate-code");
  const remember = document.getElementById("gate-remember");
  const msg = document.getElementById("gate-msg");
  let bundle = null, k_ = null;

  async function load() {
    const r = await fetch("data/site.enc?v=" + (window.MT_DATA_V || Date.now()), { cache: "no-cache" });
    if (!r.ok) throw new Error("Could not load the site data.");
    bundle = await r.json();
  }

  // (password, code) → slot key + slot id, exactly as the build makes them
  async function deriveSlot(pw, code) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw + "|" + code), "PBKDF2", false, ["deriveBits"]);
    const d = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: b64(bundle.salt), iterations: bundle.iter, hash: "SHA-256" }, base, 384));
    return { wk: d.slice(0, 32), id: tob64(d.slice(32, 48)) };
  }
  // Slot → site key (or an error if the code / password is wrong)
  async function unlock(wkRaw, id) {
    const slot = (bundle.slots || []).find(s => s.id === id);
    if (!slot) throw new Error("no slot");
    const wk = await crypto.subtle.importKey("raw", wkRaw, { name: "AES-GCM" }, false, ["decrypt"]);
    const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(slot.iv) }, wk, b64(slot.k));
    return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["decrypt"]);
  }

  async function open(k) {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(bundle.iv) }, k, b64(bundle.ct));
    return new TextDecoder().decode(pt);
  }

  function start(code, student) {
    window.MT_STUDENT = student;
    // Run the decrypted content scripts, then load the app.
    const s = document.createElement("script");
    s.src = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    s.onload = () => {
      const a = document.createElement("script");
      a.src = "assets/app.js?v=" + (window.MT_DATA_V || "");
      document.body.appendChild(a);
    };
    document.body.appendChild(s);
    gate.remove();
    document.documentElement.classList.remove("locked");
  }

  /* Encrypted assets (audio, images): the app calls this to get a usable URL */
  window.MT_ASSET = async function (src, mime) {
    try {
      const r = await fetch(src + ".enc");
      if (!r.ok) return null;
      const buf = new Uint8Array(await r.arrayBuffer());
      const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(0, 12) }, k_, buf.slice(12));
      return URL.createObjectURL(new Blob([pt], { type: mime }));
    } catch (e) { return null; }
  };
  window.MT_AUDIO = src => window.MT_ASSET(src, "audio/mpeg");

  async function tryStored() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY_STORE) || "null"); } catch (e) { }
    try { localStorage.removeItem("mt-site-key"); } catch (e) { }  // old password-only login
    if (!saved || saved.salt !== bundle.salt) return false;
    try {
      const k = await unlock(b64(saved.wk), saved.id);
      const code = await open(k);
      k_ = k; start(code, saved.code); return true;
    } catch (e) {
      // Code removed or password changed: sign in again
      try { localStorage.removeItem(KEY_STORE); } catch (x) { }
      if (saved.code) codeIn.value = saved.code;
      return false;
    }
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    msg.textContent = "Checking…";
    form.querySelector("button").disabled = true;
    const student = codeIn.value.trim().toLowerCase();
    try {
      const { wk, id } = await deriveSlot(input.value.trim(), student);
      const k = await unlock(wk, id);
      const code = await open(k);
      k_ = k;
      if (remember.checked) {
        try { localStorage.setItem(KEY_STORE, JSON.stringify({ salt: bundle.salt, code: student, id, wk: tob64(wk) })); } catch (x) { }
      }
      start(code, student);
    } catch (err) {
      msg.textContent = "That code or password is not right. Check both and try again.";
      form.querySelector("button").disabled = false;
      input.select();
    }
  });

  // Sign out (used by the app)
  window.MT_SIGNOUT = () => { try { localStorage.removeItem(KEY_STORE); localStorage.removeItem("mt-site-key"); } catch (e) { } location.reload(); };

  (async () => {
    try {
      await load();
      if (!(await tryStored())) { gate.hidden = false; (codeIn.value ? input : codeIn).focus(); }
    } catch (e) {
      gate.hidden = false;
      msg.textContent = "The site could not load. Check your connection and refresh.";
    }
  })();
})();
