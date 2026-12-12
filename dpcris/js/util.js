/* DPCRIS prototype · shared helpers (no personal data here). */
"use strict";
const U = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const H = 3600e3;
  // Dataset timestamps are UTC; Malawi (CAT) is UTC+2.
  const cat = (iso, withZone = true) => {
    if (!iso) return "—";
    const t = typeof iso === "number" ? iso : Date.parse(iso);
    if (isNaN(t)) return "—";
    const d = new Date(t + 2 * H).toISOString();
    return `${d.slice(8, 10)} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+d.slice(5, 7) - 1]} ${d.slice(11, 16)}${withZone ? " CAT" : ""}`;
  };
  const day = (iso) => (iso ? cat(iso, false).slice(0, 6) + " " + new Date(Date.parse(iso) + 2 * H).getUTCFullYear() : "—");
  const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
  const mwk = (n) => (n == null || isNaN(n) ? "—" : "MWK " + Math.round(n).toLocaleString("en-US"));
  const num = (n, d = 0) => (n == null || isNaN(n) ? "—" : Number(n).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d }));
  const pct = (x, d = 1) => (x == null || isNaN(x) ? "—" : (x * 100).toFixed(d) + "%");
  const hm = (hours) => {
    if (hours == null || isNaN(hours)) return "—";
    const neg = hours < 0, m = Math.round(Math.abs(hours) * 60);
    return (neg ? "-" : "") + Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
  };
  const period = (iso) => (iso ? iso.slice(0, 7) : "");

  function sha256(str) {
    const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    const bytes = Array.from(unescape(encodeURIComponent(str)), (c) => c.charCodeAt(0));
    const l = bytes.length * 8; bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
    const Hh = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const r = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < bytes.length; o += 64) {
      const w = []; for (let i = 0; i < 16; i++) w[i] = (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3];
      for (let i = 16; i < 64; i++) { const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
      let [a, b, c, d, e, f, g, h] = Hh;
      for (let i = 0; i < 64; i++) { const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0; }
      Hh[0] = (Hh[0] + a) | 0; Hh[1] = (Hh[1] + b) | 0; Hh[2] = (Hh[2] + c) | 0; Hh[3] = (Hh[3] + d) | 0; Hh[4] = (Hh[4] + e) | 0; Hh[5] = (Hh[5] + f) | 0; Hh[6] = (Hh[6] + g) | 0; Hh[7] = (Hh[7] + h) | 0;
    }
    return Hh.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
  }

  // ---- WebCrypto: PBKDF2 credential hashes and AES-GCM device storage ----
  const te = new TextEncoder(), td = new TextDecoder();
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const rand = (n = 16) => crypto.getRandomValues(new Uint8Array(n));
  async function pbkdf2Bits(secret, saltB64, iter = 120000) {
    const k = await crypto.subtle.importKey("raw", te.encode(secret), "PBKDF2", false, ["deriveBits", "deriveKey"]);
    return crypto.subtle.deriveBits({ name: "PBKDF2", salt: unb64(saltB64), iterations: iter, hash: "SHA-256" }, k, 256);
  }
  async function hashSecret(secret, saltB64) {
    saltB64 = saltB64 || b64(rand());
    return { salt: saltB64, hash: b64(await pbkdf2Bits(secret, saltB64)), alg: "PBKDF2-SHA256-120k" };
  }
  async function deviceKey(secret, saltB64) {
    const k = await crypto.subtle.importKey("raw", te.encode(secret), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: unb64(saltB64), iterations: 120000, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function seal(key, obj) {
    const iv = rand(12);
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, te.encode(JSON.stringify(obj)));
    return { iv: b64(iv), ct: b64(ct), alg: "AES-256-GCM" };
  }
  async function open(key, box) {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(box.iv) }, key, unb64(box.ct));
    return JSON.parse(td.decode(pt));
  }
  const token = (n = 24) => Array.from(rand(n), (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
  const code6 = () => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));

  // ---- CSV ----
  function toCsv(rows, cols) {
    cols = cols || Object.keys(rows[0] || {});
    const q = (v) => { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return [cols.join(","), ...rows.map((r) => cols.map((c) => q(r[c])).join(","))].join("\n");
  }
  function parseCsv(text) {
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
      else cur += c;
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    const nonEmpty = rows.filter((r) => r.some((x) => x.trim() !== ""));
    const head = (nonEmpty.shift() || []).map((h) => h.trim());
    return nonEmpty.map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()])));
  }
  function download(name, text, type = "text/plain") {
    // Inside the Android app, files are saved to Downloads through the native bridge.
    if (window.DPCApp && DPCApp.save) { const r = DPCApp.save(name, String(text), type); if (typeof UI !== "undefined") UI.toast(r); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }

  // ---- QR (qrcode-generator, MIT) and decode (jsQR, Apache-2.0) ----
  function qrSvg(text, cell = 4) {
    if (typeof qrcode !== "function") return "";
    const q = qrcode(0, "M"); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: cell, margin: 2, scalable: true });
  }
  function decodeImage(file) {
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas"); const s = Math.min(1, 1000 / Math.max(img.width, img.height));
        c.width = img.width * s; c.height = img.height * s;
        const x = c.getContext("2d"); x.drawImage(img, 0, 0, c.width, c.height);
        const d = x.getImageData(0, 0, c.width, c.height);
        const r = typeof jsQR === "function" ? jsQR(d.data, d.width, d.height) : null;
        res(r ? r.data : null);
      };
      img.onerror = () => res(null);
      img.src = URL.createObjectURL(file);
    });
  }
  const fileHash = (file) => file.arrayBuffer().then((b) => crypto.subtle.digest("SHA-256", b)).then((h) => Array.from(new Uint8Array(h), (x) => x.toString(16).padStart(2, "0")).join(""));

  // Masks for minimum data on customer screens.
  const maskPhone = (p) => (p ? String(p).replace(/.(?=.{3})/g, "•") : "—");
  const maskEmail = (e) => (e ? String(e).replace(/^(.)(.*)(@.*)$/, (m, a, b, c) => a + "•".repeat(Math.max(2, b.length)) + c) : "—");
  const badge = (t, k = "") => `<span class="b ${k}">${esc(t)}</span>`;
  const sevBadge = (s) => badge(s, { Critical: "bad", High: "bad", Serious: "bad", Medium: "warn", Low: "ok", Info: "" }[s] || "");
  return { esc, cat, day, iso, mwk, num, pct, hm, period, sha256, hashSecret, deviceKey, seal, open, token, code6, toCsv, parseCsv, download, qrSvg, decodeImage, fileHash, maskPhone, maskEmail, badge, sevBadge, H, b64, rand };
})();
