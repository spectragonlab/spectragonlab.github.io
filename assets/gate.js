/* ==========================================================
   GATE: asks for the class password, decrypts the site's
   content in the browser, then starts the app.
   Nothing readable is stored on the server: content and
   audio are AES-256-GCM encrypted with a key derived from
   the password (PBKDF2-SHA-256).
   ========================================================== */
(function () {
  "use strict";
  const KEY_STORE = "mt-site-key";
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const tob64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const gate = document.getElementById("gate");
  const form = document.getElementById("gate-form");
  const input = document.getElementById("gate-pw");
  const remember = document.getElementById("gate-remember");
  const msg = document.getElementById("gate-msg");
  let bundle = null, k_ = null;

  async function load() {
    const r = await fetch("data/site.enc", { cache: "no-cache" });
    if (!r.ok) throw new Error("Could not load the site data.");
    bundle = await r.json();
  }

  async function deriveKey(pw) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: b64(bundle.salt), iterations: bundle.iter, hash: "SHA-256" },
      base, { name: "AES-GCM", length: 256 }, true, ["decrypt"]);
  }

  async function open(k) {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(bundle.iv) }, k, b64(bundle.ct));
    return new TextDecoder().decode(pt);
  }

  function start(code) {
    // Run the decrypted content scripts, then load the app.
    const s = document.createElement("script");
    s.src = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    s.onload = () => {
      const a = document.createElement("script");
      a.src = "assets/app.js";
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
    if (!saved || saved.salt !== bundle.salt) return false;
    try {
      const k = await crypto.subtle.importKey("raw", b64(saved.key), { name: "AES-GCM" }, true, ["decrypt"]);
      const code = await open(k);
      k_ = k; start(code); return true;
    } catch (e) {
      try { localStorage.removeItem(KEY_STORE); } catch (x) { }
      return false;
    }
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    msg.textContent = "Checking…";
    form.querySelector("button").disabled = true;
    try {
      const k = await deriveKey(input.value.trim());
      const code = await open(k);
      k_ = k;
      if (remember.checked) {
        try { localStorage.setItem(KEY_STORE, JSON.stringify({ salt: bundle.salt, key: tob64(await crypto.subtle.exportKey("raw", k)) })); } catch (x) { }
      }
      start(code);
    } catch (err) {
      msg.textContent = "That password is not right. Try again.";
      form.querySelector("button").disabled = false;
      input.select();
    }
  });

  (async () => {
    try {
      await load();
      if (!(await tryStored())) { gate.hidden = false; input.focus(); }
    } catch (e) {
      gate.hidden = false;
      msg.textContent = "The site could not load. Check your connection and refresh.";
    }
  })();
})();
