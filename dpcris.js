// DPCRIS readiness layer for the Malawi Postal Services prototype.
// Adds the functions in MACRA's Digital Postal and Courier Regulatory Information System call
// (MACRA/ICT4D/DPCRIS/2026/12/01) that the MPC model did not yet cover. Shared by the web system
// and the MPS Wallet app. All operators other than MPC, all parcels and all figures are sample data.

// ---------- Small helpers (prefixed so they never clash with app globals) ----------
function dpSha256(str) {
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  const bytes = Array.from(unescape(encodeURIComponent(str)), (c) => c.charCodeAt(0));
  const l = bytes.length * 8; bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const r = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < bytes.length; o += 64) {
    const w = []; for (let i = 0; i < 16; i++) w[i] = (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) { const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) { const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0; }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
}
const dpEsc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dpMwk = (n) => "MWK " + Math.round(n).toLocaleString("en-US");
const dpDay = (d) => new Date(d).toISOString().slice(0, 10);
const dpStamp = (d) => new Date(d || Date.now()).toISOString().slice(0, 16).replace("T", " ");

// Code 39 barcode as SVG (parcel labels).
function dpBarcode(text, h = 54) {
  const P = { "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn", "4": "nnnwwnnnw", "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw", "8": "wnnwnnwnn", "9": "nnwwnnwnn", A: "wnnnnwnnw", B: "nnwnnwnnw", C: "wnwnnwnnn", D: "nnnnwwnnw", E: "wnnnwwnnn", F: "nnwnwwnnn", G: "nnnnnwwnw", H: "wnnnnwwnn", I: "nnwnnwwnn", J: "nnnnwwwnn", K: "wnnnnnnww", L: "nnwnnnnww", M: "wnwnnnnwn", N: "nnnnwnnww", O: "wnnnwnnwn", P: "nnwnwnnwn", Q: "nnnnnnwww", R: "wnnnnnwwn", S: "nnwnnnwwn", T: "nnnnwnwwn", U: "wwnnnnnnw", V: "nwwnnnnnw", W: "wwwnnnnnn", X: "nwnnwnnnw", Y: "wwnnwnnnn", Z: "nwwnwnnnn", "-": "nwnnnnwnw", "*": "nwnnwnwnn" };
  let x = 0; const bars = [];
  for (const ch of ("*" + String(text).toUpperCase().replace(/[^0-9A-Z-]/g, "") + "*")) {
    [...P[ch]].forEach((s, i) => { const wd = s === "w" ? 3 : 1; if (i % 2 === 0) bars.push(`<rect x="${x}" y="0" width="${wd}" height="${h}"/>`); x += wd; }); x += 1;
  }
  return `<svg class="dp-bar" viewBox="0 0 ${x} ${h}" preserveAspectRatio="none" shape-rendering="crispEdges" aria-label="Barcode ${dpEsc(text)}">${bars.join("")}</svg>`;
}
// Demo QR-style matrix (pattern from a hash; a production label uses a real QR encoder).
function dpQr(text) {
  let h = parseInt(dpSha256(text).slice(0, 8), 16); const n = 25, cells = [];
  const F = [[0, 0], [n - 7, 0], [0, n - 7]];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (F.some(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7)) continue; h = (h * 1103515245 + 12345) >>> 0; if ((h >> 16) & 1) cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`); }
  return `<svg class="dp-qr" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" aria-label="QR code">${F.map(([x, y]) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`).join("")}${cells.join("")}</svg>`;
}

// ---------- Reference data ----------
const DP_STATES = ["Registered", "Dispatched", "In transit", "Arrived", "Collected"];
const DP_OPERATORS = [
  { id: "MPC", name: "Malawi Postal Services", kind: "Public postal operator", lic: "MACRA/PO/001" },
  { id: "LKX", name: "Lakeshore Express (sample)", kind: "Courier", lic: "MACRA/CR/014" },
  { id: "SHV", name: "Shire Valley Couriers (sample)", kind: "Courier", lic: "MACRA/CR/022" },
  { id: "NYK", name: "Nyika Freight and Parcels (sample)", kind: "Courier", lic: "MACRA/CR/031" },
  { id: "ZSW", name: "Zomba Swift Delivery (sample)", kind: "Courier", lic: "MACRA/CR/047" },
];
// Mock MACRA licensing register (what the licensing connector returns).
const DP_LICENCE_REGISTER = {
  MPC: { status: "Valid", expires: "2028-03-31", fee: "Paid 2026/27" },
  LKX: { status: "Valid", expires: "2027-06-30", fee: "Paid 2026/27" },
  SHV: { status: "Expired", expires: "2026-11-30", fee: "Renewal fee outstanding" },
  NYK: { status: "Suspended", expires: "2027-09-30", fee: "Suspended 02 Dec 2026 pending audit" },
  ZSW: { status: "Valid", expires: "2027-01-15", fee: "Paid 2026/27" },
};
const DP_SERVICES = ["Standard", "Express", "Registered letter", "International EMS"];
const DP_BANDS = [["A", "up to 0.5 kg", 0.5], ["B", "0.5 to 2 kg", 2], ["C", "2 to 5 kg", 5], ["D", "5 to 10 kg", 10], ["E", "10 to 30 kg", 30]];
// Effective-dated tariffs (MWK by service and weight band). The tariff due is the version in force on the capture date.
const DP_TARIFFS = [
  { v: "T-2025-07", from: "2025-07-01", to: "2026-06-30", rates: { Standard: [1800, 2200, 3500, 5600, 9800], Express: [3200, 3900, 5800, 8800, 14500], "Registered letter": [1500, 2100, 0, 0, 0], "International EMS": [22000, 34000, 52000, 81000, 140000] } },
  { v: "T-2026-07", from: "2026-07-01", to: null, rates: { Standard: [2000, 2500, 3900, 6200, 10800], Express: [3500, 4300, 6400, 9700, 16000], "Registered letter": [1700, 2400, 0, 0, 0], "International EMS": [24000, 37000, 57000, 89000, 154000] } },
];
// Service standards: delivery commitment in days by route type and service.
const DP_STANDARDS = {
  "Same district": { Standard: 2, Express: 1, "Registered letter": 2, "International EMS": 2 },
  "Same region": { Standard: 3, Express: 2, "Registered letter": 3, "International EMS": 3 },
  "Cross region": { Standard: 4, Express: 2, "Registered letter": 4, "International EMS": 4 },
  International: { Standard: 14, Express: 7, "Registered letter": 14, "International EMS": 8 },
};
const DP_ROLES = {
  officer: { label: "MACRA officer", sees: "All operators", mfa: true },
  operator: { label: "Operator admin", sees: "Own operator only", mfa: true },
  agent: { label: "Counter or courier agent", sees: "Own operator, capture only", mfa: false },
  consumer: { label: "Consumer", sees: "Own parcels after an ID check", mfa: false },
};
const DP_RETENTION = [
  ["Sender and receiver names and phone numbers", "Anonymised 60 days after collection", "Data Protection Act 2024: keep no longer than needed"],
  ["Lifecycle events, route, tariff, revenue", "Kept 7 years, without personal data", "Revenue assurance and audit"],
  ["Complaint evidence files", "Kept 2 years after the complaint closes", "Consumer protection cases"],
  ["Audit log", "Kept 7 years, never edited", "Tamper evidence"],
  ["Notification consent records", "Kept while the account is open plus 1 year", "Proof of consent"],
];
const DP_REGION_OF = (d) => Object.keys(REGIONS).find((r) => REGIONS[r].includes(d));
const dpRouteType = (o, d) => (/\(\w\w\)$/.test(o) || /\(\w\w\)$/.test(d)) ? "International" : o === d ? "Same district" : DP_REGION_OF(o) === DP_REGION_OF(d) ? "Same region" : "Cross region";
const dpBand = (kg) => (DP_BANDS.find((b) => kg <= b[2]) || DP_BANDS[DP_BANDS.length - 1])[0];
function dpTariffFor(date) { const d = dpDay(date); return DP_TARIFFS.find((t) => d >= t.from && (!t.to || d <= t.to)) || DP_TARIFFS[DP_TARIFFS.length - 1]; }
function dpTariffDue(service, band, date) { const t = dpTariffFor(date); const i = DP_BANDS.findIndex((b) => b[0] === band); const r = t.rates[service][i] || t.rates[service].filter(Boolean).slice(-1)[0]; return { version: t.v, due: r }; }

// ---------- Store ----------
const DP = (() => {
  const KEY = "mps-dpcris-v1";
  const DAY = 86400000;
  let st;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const FIRST = ["Chikondi", "Mphatso", "Thokozani", "Grace", "Kondwani", "Tiwonge", "Limbani", "Chisomo", "Madalitso", "Yamikani", "Esther", "Peter", "Takondwa", "Alinafe", "Blessings", "Ruth"];
  const SUR = ["Banda", "Phiri", "Mwale", "Chirwa", "Kumwenda", "Nyirenda", "Gondwe", "Mbewe", "Kachale", "Tembo", "Msiska", "Chilima", "Mkandawire", "Zulu"];
  const person = (r) => { const f = FIRST[Math.floor(r() * FIRST.length)], s = SUR[Math.floor(r() * SUR.length)]; return { name: f + " " + s, phone: "+265 99" + (1000000 + Math.floor(r() * 8999999)), wallet: f.toLowerCase() + "@" + s.toLowerCase() + ".mw" }; };
  const evId = () => "EV-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();

  function makeParcel(o) {
    const band = dpBand(o.weight), td = dpTariffDue(o.service, band, o.created);
    const lic = DP_LICENCE_REGISTER[o.op];
    return {
      id: o.id, op: o.op, service: o.service, origin: o.origin, dest: o.dest, route: dpRouteType(o.origin, o.dest), weight: o.weight, band,
      tariffVersion: td.version, tariffDue: td.due, tariffApplied: o.applied != null ? o.applied : td.due, revenue: o.applied != null ? o.applied : td.due,
      sender: o.sender, receiver: o.receiver, created: o.created,
      licence: { status: lic.status, ref: DP_OPERATORS.find((x) => x.id === o.op).lic, at: dpStamp(o.created) },
      consent: o.consent || { sms: true, whatsapp: false, email: true },
      events: (o.events || []).map((e) => ({ id: evId(), ...e })), notices: [], state: (o.events || []).length - 1, anonymised: false, rating: null,
    };
  }

  function dpSeedNotify(p) { if (p.state >= 3) notify(p, DP_STATES[p.state]); return p; }
  function seed() {
    const r = rng(20261211), now = Date.now(), parcels = [];
    const opW = [["MPC", 0.42], ["LKX", 0.2], ["SHV", 0.12], ["NYK", 0.1], ["ZSW", 0.16]];
    const pickOp = () => { let x = r(), a = 0; for (const [id, w] of opW) { a += w; if (x <= a) return id; } return "MPC"; };
    const places = DISTRICTS.concat(["Johannesburg (ZA)", "Lusaka (ZM)", "Dar es Salaam (TZ)"]);
    for (let i = 0; i < 96; i++) {
      const op = pickOp(), service = r() < 0.55 ? "Standard" : r() < 0.7 ? "Express" : r() < 0.8 ? "Registered letter" : "International EMS";
      const origin = DISTRICTS[Math.floor(r() * DISTRICTS.length)];
      const dest = service === "International EMS" ? places[DISTRICTS.length + Math.floor(r() * 3)] : r() < 0.25 ? origin : DISTRICTS[Math.floor(r() * DISTRICTS.length)];
      const old = i < 6; // a few old, collected parcels for the retention job
      const stuck = !old && r() < (op === "NYK" || op === "SHV" ? 0.3 : 0.1);
      const ageDays = old ? 70 + Math.floor(r() * 60) : r() * 6.5;
      const weight = service === "Registered letter" ? +(0.05 + r() * 0.4).toFixed(2) : +(0.2 + r() * (r() < 0.8 ? 5 : 25)).toFixed(1);
      const std = DP_STANDARDS[dpRouteType(origin, dest)][service];
      const slow = op === "NYK" || op === "SHV" ? 1.7 : op === "MPC" ? 1.05 : 0.95;
      const step = (std * slow * (0.55 + r() * 0.95)) / 4; // days per lifecycle step
      const age2 = stuck ? std + 0.3 + r() * 3 : ageDays, created = now - age2 * DAY;
      let reached = old ? 4 : Math.min(4, Math.floor(age2 / step));
      if (stuck) { reached = Math.min(2, Math.max(1, reached)); }
      const events = []; const by = op === "MPC" ? "Counter " + origin : op + " agent";
      for (let s = 0; s <= reached; s++) events.push({ state: DP_STATES[s], at: created + s * step * DAY, by, office: s >= 3 ? dest : origin });
      events.forEach((e) => { if (e.at > now) e.at = now - Math.floor(r() * 3600000); });
      const td = dpTariffDue(service, dpBand(weight), created).due;
      const odd = r(); const applied = odd < 0.06 ? Math.round(td * (1.2 + r() * 0.3) / 50) * 50 : odd < 0.1 ? Math.round(td * 0.75 / 50) * 50 : td;
      const id = (op === "MPC" ? "MW" : op) + (482101000 + i * 37);
      const np = makeParcel({ id, op, service, origin, dest, weight, created, applied, sender: person(r), receiver: person(r), events, consent: { sms: true, whatsapp: r() < 0.5, email: r() < 0.7 } });
      if (np.state >= 3 && r() < 0.92) notify(np, DP_STATES[np.state]);
      parcels.push(np);
    }
    // MPC's existing demo parcels, carried into the DPCRIS data set.
    const map = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 3, 5: 4 };
    (typeof SEED_PARCELS !== "undefined" ? SEED_PARCELS : []).forEach((sp) => {
      const created = new Date(sp.created).getTime(), to = sp.to.replace(/ \(.*\)$/, ""), dest = DISTRICTS.includes(to) ? to : sp.to;
      const ev = []; for (let s = 0; s <= map[sp.step]; s++) ev.push({ state: DP_STATES[s], at: Math.min(now, created + s * 0.8 * DAY), by: "Counter " + sp.from, office: s >= 3 ? dest : sp.from });
      parcels.unshift(dpSeedNotify(makeParcel({ id: sp.id, op: "MPC", service: /Document/.test(sp.type) ? "Registered letter" : /Cross/.test(sp.type) ? "International EMS" : "Standard", origin: sp.from, dest, weight: sp.weight, created, sender: { name: "Mulanje Smallholder Tea Coop", phone: "+265 99 555 0101", wallet: "sales@shop-mulanje.post.mw" }, receiver: { name: "Chikondi Mwale", phone: "+265 99 123 4567", wallet: "chikondi@mwale.mw" }, events: ev })));
    });
    return { v: 1, parcels, outbox: [], applied: [], syncLog: [], online: true, alerts: {}, overrides: {}, complaints: [], audit: [], session: { role: "officer", op: "ALL", mfa: false }, licCache: {}, consentLog: [], imports: [], bucket: { tokens: 5, at: Date.now() }, retentionRun: null, chat: {} };
  }
  try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) { st = null; }
  if (!st || st.v !== 1) { st = seed(); }

  // ----- Tamper-evident audit log (SHA-256 hash chain) -----
  function audit(actor, role, action, detail) {
    const prev = st.audit.length ? st.audit[st.audit.length - 1].hash : "0".repeat(64);
    const e = { seq: st.audit.length + 1, t: dpStamp(), actor, role, action, detail: String(detail) };
    e.prev = prev; e.hash = dpSha256(prev + "|" + e.seq + "|" + e.t + "|" + e.actor + "|" + e.role + "|" + e.action + "|" + e.detail);
    st.audit.push(e); if (st.audit.length > 800) st.audit = st.audit.slice(-800); save(); return e;
  }
  function verifyAudit() {
    let prev = st.audit.length ? st.audit[0].prev : "";
    for (const e of st.audit) {
      const h = dpSha256(e.prev + "|" + e.seq + "|" + e.t + "|" + e.actor + "|" + e.role + "|" + e.action + "|" + e.detail);
      if (e.prev !== prev || h !== e.hash) return { ok: false, at: e.seq, entries: st.audit.length };
      prev = e.hash;
    }
    return { ok: true, entries: st.audit.length };
  }
  if (!st.audit.length) { audit("system", "system", "DPCRIS data set loaded", st.parcels.length + " sample parcels from 5 operators"); }

  // ----- Session, roles and operator isolation -----
  const who = () => (st.session.role === "officer" ? "officer.banda@macra.mw" : st.session.role === "operator" ? "admin@" + st.session.op.toLowerCase() + ".mw" : st.session.role === "agent" ? "agent@" + st.session.op.toLowerCase() + ".mw" : "consumer");
  function scope(list) { const s = st.session; return s.role === "officer" ? list : list.filter((p) => p.op === s.op); }

  // ----- Service standards -----
  function standard(p, now = Date.now()) {
    const days = DP_STANDARDS[p.route][p.service], due = p.created + days * DAY;
    const done = p.state >= 3 ? p.events[3].at : null;
    const elapsed = ((done || now) - p.created) / DAY;
    const status = done ? (done <= due ? "On time" : "Late") : elapsed > days ? "Delayed" : elapsed > days * 0.75 ? "At risk" : "On time";
    return { days, due, elapsed, status, over: Math.max(0, elapsed - days) };
  }
  // ----- Compliance checks -----
  function compliance(p) {
    const issues = [];
    const diff = p.tariffApplied - p.tariffDue, pct = p.tariffDue ? diff / p.tariffDue : 0;
    if (pct > 0.05) issues.push({ rule: "Overcharge", sev: "Serious", why: `Charged ${dpMwk(p.tariffApplied)} against ${dpMwk(p.tariffDue)} due under ${p.tariffVersion} (${Math.round(pct * 100)}% over)` });
    if (pct < -0.05) issues.push({ rule: "Under-declared revenue", sev: "Minor", why: `Charged ${dpMwk(p.tariffApplied)}, tariff ${p.tariffVersion} sets ${dpMwk(p.tariffDue)} (${Math.round(-pct * 100)}% under); revenue may be under-reported` });
    if (p.licence.status !== "Valid") issues.push({ rule: "Unlicensed operation", sev: "Serious", why: `Licence ${p.licence.ref} was ${p.licence.status.toLowerCase()} when the parcel was captured (${p.licence.at})` });
    return issues;
  }
  // ----- Explainable alerting -----
  const TRACE_LIMIT = 0.5; // days over the standard before an automatic trace
  const ESCALATE_LIMIT = 2; // days over before escalation to an officer
  function alerts() {
    const out = [];
    st.parcels.forEach((p) => {
      if (p.anonymised) return;
      const s = standard(p), list = [];
      if (s.status === "Delayed" && s.over >= TRACE_LIMIT) {
        const serious = s.over >= ESCALATE_LIMIT;
        list.push({ rule: serious ? "Serious delay" : "Minor delay", sev: serious ? "Serious" : "Minor", why: `${s.elapsed.toFixed(1)} days since capture against a ${s.days}-day standard for ${p.service}, ${p.route.toLowerCase()} (${s.over.toFixed(1)} days over; trace at ${TRACE_LIMIT}, escalate at ${ESCALATE_LIMIT})` });
      }
      compliance(p).filter((c) => c.rule !== "Unlicensed operation").forEach((c) => list.push(c));
      if (p.state >= 3 && !p.notices.length && (p.consent.sms || p.consent.email || p.consent.whatsapp) && Date.now() - p.events[3].at > 6 * 3600000) list.push({ rule: "Arrival notice not sent", sev: "Minor", why: `Arrived ${dpStamp(p.events[3].at)} and the receiver consented to notices, but none is logged after 6 hours` });
      list.forEach((a) => {
        const id = "AL-" + dpSha256(p.id + a.rule).slice(0, 6).toUpperCase();
        const score = Math.min(99, (a.sev === "Serious" ? 70 : 35) + Math.round((s.over || 0) * 6) + (p.service === "Express" ? 5 : 0));
        const action = a.sev === "Serious" ? "Escalated to a MACRA officer by email and app" : a.rule.includes("delay") ? "Automatic trace request sent to " + p.op : "Operator asked to correct within 48 hours";
        const ov = st.overrides[id];
        out.push({ id, parcel: p.id, op: p.op, ...a, score, action, status: ov ? "Overridden" : a.sev === "Serious" ? "Escalated" : "Auto-handled", override: ov || null, factors: [["Days over standard", (s.over || 0).toFixed(1)], ["Service", p.service], ["Route", p.route], ["Operator licence", p.licence.status], ["Tariff gap", dpMwk(p.tariffApplied - p.tariffDue)]] });
        if (!st.alerts[id]) { st.alerts[id] = Date.now(); audit("DPCRIS AI", "ai", "Alert " + id + ": " + action, a.rule + " on " + p.id + ". Reason: " + a.why); }
      });
    });
    DP_OPERATORS.forEach((o) => {
      const lic = DP_LICENCE_REGISTER[o.id]; if (lic.status === "Valid") return;
      const n = st.parcels.filter((p) => p.op === o.id && p.state < 4).length, id = "AL-LIC-" + o.id, ov = st.overrides[id];
      out.push({ id, parcel: n + " open parcels", op: o.id, rule: "Unlicensed operation", sev: "Serious", why: `${o.name} licence ${o.lic} is ${lic.status.toLowerCase()} (${lic.fee}) but the operator captured ${n} parcels still moving`, score: 95, action: "Escalated to a MACRA officer by email and app", status: ov ? "Overridden" : "Escalated", override: ov || null, factors: [["Licence status", lic.status], ["Licence expiry", lic.expires], ["Open parcels", n]] });
      if (!st.alerts[id]) { st.alerts[id] = Date.now(); audit("DPCRIS AI", "ai", "Alert " + id + ": escalated", o.id + " operating with a " + lic.status.toLowerCase() + " licence"); }
    });
    return out.sort((a, b) => b.score - a.score);
  }
  function override(id, decision, reason) { st.overrides[id] = { decision, reason, by: who(), at: dpStamp() }; audit(who(), st.session.role, "Human override of " + id, decision + ": " + reason); save(); }

  // ----- Licensing connector (mock MACRA licensing system) -----
  function licenceCheck(op) {
    const c = st.licCache[op];
    if (c && Date.now() - c.t < 60000) { return { ...c.r, cached: true }; } // de-duplicated: one call per operator per minute
    const reg = DP_LICENCE_REGISTER[op], o = DP_OPERATORS.find((x) => x.id === op);
    const r = { op, name: o.name, ref: o.lic, status: reg.status, expires: reg.expires, fee: reg.fee, checked: dpStamp() };
    st.licCache[op] = { t: Date.now(), r }; audit("licensing-connector", "system", "Licence check " + op, r.ref + " → " + r.status); save(); return r;
  }

  // ----- Offline-first capture with idempotent sync -----
  function capture(ev) { // ev: {type:'register'|'event', parcel?, id?, state?, office}
    const e = { ...ev, eid: evId(), at: Date.now(), tries: 0, by: who() };
    if (st.online) { applyEvent(e); st.syncLog.unshift({ t: dpStamp(), eid: e.eid, msg: "Sent at once (online)" }); }
    else { st.outbox.push(e); st.syncLog.unshift({ t: dpStamp(), eid: e.eid, msg: "Saved on device (offline)" }); }
    save(); return e;
  }
  function applyEvent(e) {
    if (st.applied.includes(e.eid)) return "duplicate";
    if (e.type === "register") { st.parcels.unshift(e.parcel); audit(e.by, "agent", "Parcel registered", e.parcel.id + " " + e.parcel.origin + " → " + e.parcel.dest + " · " + dpMwk(e.parcel.tariffApplied) + " (" + e.parcel.tariffVersion + ")"); }
    else {
      const p = st.parcels.find((x) => x.id === e.id); if (!p) return "unknown";
      const idx = DP_STATES.indexOf(e.state); if (idx <= p.state) return "stale";
      for (let s = p.state + 1; s <= idx; s++) p.events.push({ id: e.eid + (s < idx ? "-" + s : ""), state: DP_STATES[s], at: e.at, by: e.by, office: e.office || (s >= 3 ? p.dest : p.origin) });
      p.state = idx; audit(e.by, "agent", "Lifecycle event", p.id + " → " + e.state);
      if (idx >= 3) notify(p, DP_STATES[idx]);
    }
    st.applied.push(e.eid); if (st.applied.length > 2000) st.applied = st.applied.slice(-2000); return "applied";
  }
  function sync(failRate = 0.35) {
    const res = { sent: 0, retry: 0, dup: 0 };
    let blocked = false; // keep order: later events wait behind a failed one
    st.outbox = st.outbox.filter((e) => {
      if (blocked) return true;
      e.tries++;
      if (Math.random() < failRate && e.tries < 4) { blocked = true; res.retry++; st.syncLog.unshift({ t: dpStamp(), eid: e.eid, msg: `Network error, retry ${e.tries} in ${2 ** e.tries} s` }); return true; }
      const r = applyEvent(e); if (r === "duplicate") res.dup++; else res.sent++;
      st.syncLog.unshift({ t: dpStamp(), eid: e.eid, msg: r === "duplicate" ? "Server already had it: duplicate ignored" : "Synced (" + r + ")" }); return false;
    });
    st.syncLog = st.syncLog.slice(0, 60); save(); return res;
  }
  function resendLast() { const last = st.applied[st.applied.length - 1]; if (!last) return null; st.syncLog.unshift({ t: dpStamp(), eid: last, msg: "Re-sent by the device: duplicate ignored (same event ID)" }); save(); return last; }
  function newParcel(f) {
    const op = f.op || (st.session.op === "ALL" ? "MPC" : st.session.op), lic = licenceCheck(op), created = Date.now();
    const id = (op === "MPC" ? "MW" : op) + (482200000 + Math.floor(Math.random() * 99999));
    const p = makeParcel({ id, op, service: f.service, origin: f.origin, dest: f.dest, weight: +f.weight, created, applied: f.applied ? +f.applied : null, sender: { name: f.sname, phone: f.sphone, wallet: f.swallet || "" }, receiver: { name: f.rname, phone: f.rphone, wallet: f.rwallet || "" }, consent: { sms: !!f.csms, whatsapp: !!f.cwa, email: !!f.cemail }, events: [{ state: "Registered", at: created, by: who(), office: f.origin }] });
    p.licence = { status: lic.status, ref: lic.ref, at: lic.checked };
    st.consentLog.unshift({ t: dpStamp(), parcel: id, who: f.rname, sms: !!f.csms, whatsapp: !!f.cwa, email: !!f.cemail, by: "Captured at counter" });
    capture({ type: "register", parcel: p }); return p;
  }

  // ----- Notifications with consent per channel -----
  function notify(p, state) {
    [["Sender", p.sender], ["Receiver", p.receiver]].forEach(([who2, c]) => {
      if (p.consent.sms) p.notices.push({ t: dpStamp(), ch: "SMS", to: who2 + " " + c.phone, msg: `${p.id} ${state.toLowerCase()} at ${p.dest}` });
      if (p.consent.whatsapp) p.notices.push({ t: dpStamp(), ch: "WhatsApp", to: who2 + " " + c.phone, msg: `${p.id} ${state.toLowerCase()} at ${p.dest}` });
      if (p.consent.email && c.wallet) p.notices.push({ t: dpStamp(), ch: "Email", to: who2 + " " + c.wallet, msg: `${p.id} ${state.toLowerCase()}` });
    });
    if (!p.consent.sms && !p.consent.whatsapp && !p.consent.email) p.notices.push({ t: dpStamp(), ch: "None", to: "-", msg: "No consent given; no notice sent" });
  }
  function setConsent(id, c, by) { const p = st.parcels.find((x) => x.id === id); if (!p) return; p.consent = c; st.consentLog.unshift({ t: dpStamp(), parcel: id, who: by, ...c, by: "Consumer preference" }); audit(by, "consumer", "Consent changed", id + " sms=" + c.sms + " whatsapp=" + c.whatsapp + " email=" + c.email); save(); }

  // ----- Identity gate, OTP and rate limiting -----
  function rateOk() {
    const b = st.bucket, now = Date.now(); b.tokens = Math.min(5, b.tokens + ((now - b.at) / 60000) * 5); b.at = now;
    if (b.tokens < 1) { save(); return { ok: false, wait: Math.ceil(((1 - b.tokens) / 5) * 60) }; }
    b.tokens -= 1; save(); return { ok: true, left: Math.floor(b.tokens) };
  }
  function otpFor(id) { const p = st.parcels.find((x) => x.id === id); if (!p) return null; const code = String(100000 + (parseInt(dpSha256(id + dpDay(Date.now())).slice(0, 6), 16) % 899999)); return { code, phone: p.receiver.phone.replace(/\d(?=(?:\D*\d){3})/g, "•") }; }
  function verify(id, method, value) {
    const p = st.parcels.find((x) => x.id === id); if (!p) return false;
    const ok = method === "wallet" ? [p.receiver.wallet, p.sender.wallet].includes(String(value).trim().toLowerCase()) : otpFor(id).code === String(value).trim();
    audit(ok ? (method === "wallet" ? value : "otp-user") : "unknown", "consumer", ok ? "Identity verified for tracking" : "Failed identity check", id + " by " + method); return ok;
  }
  const mask = (s) => String(s).replace(/\d(?=(?:\D*\d){3})/g, "•");

  // ----- Complaints, evidence and satisfaction -----
  function complain(c) { const x = { id: "CMP-" + (7100 + st.complaints.length), at: dpStamp(), status: "Open", ...c }; st.complaints.unshift(x); audit(c.by || "consumer", "consumer", "Complaint filed", x.id + " on " + c.parcel + " (" + c.category + "), " + (c.evidence || []).length + " evidence file(s)"); save(); return x; }
  function rate(id, stars, by) { const p = st.parcels.find((x) => x.id === id); if (p) { p.rating = stars; audit(by || "consumer", "consumer", "Satisfaction score", id + " rated " + stars + "/5"); save(); } }

  // ----- Retention and anonymisation -----
  function runRetention() {
    let n = 0; const cut = Date.now() - 60 * DAY;
    st.parcels.forEach((p) => { if (!p.anonymised && p.state >= 4 && p.events[4].at < cut) { p.sender = { name: "[anonymised]", phone: "[anonymised]", wallet: "" }; p.receiver = { name: "[anonymised]", phone: "[anonymised]", wallet: "" }; p.anonymised = true; n++; } });
    st.retentionRun = { t: dpStamp(), n }; audit("retention-job", "system", "Retention and anonymisation run", n + " parcel(s) anonymised (contacts older than 60 days after collection)"); save(); return n;
  }

  // ----- Section 168 regulator feed: DPCRIS Minimum Parcel Data Set -----
  const MPDS = ["parcel_id", "operator_id", "licence_ref", "licence_status", "service", "origin", "destination", "route_type", "weight_kg", "weight_band", "tariff_version", "tariff_due_mwk", "tariff_applied_mwk", "revenue_mwk", "state", "registered_at", "last_event_at", "standard_days", "standard_status", "sender_contact", "receiver_contact", "notification_status"];
  function mpdsRow(p) {
    const s = standard(p), last = p.events[p.events.length - 1];
    return [p.id, p.op, p.licence.ref, p.licence.status, p.service, p.origin, p.dest, p.route, p.weight, p.band, p.tariffVersion, p.tariffDue, p.tariffApplied, p.revenue, DP_STATES[p.state], dpStamp(p.created), dpStamp(last.at), s.days, s.status, p.anonymised ? "[anonymised]" : mask(p.sender.phone), p.anonymised ? "[anonymised]" : mask(p.receiver.phone), p.notices.length ? p.notices.map((n) => n.ch).filter((v, i, a) => a.indexOf(v) === i).join("+") + " sent" : p.state >= 3 ? "pending" : "not due"];
  }
  function importCsv(text, op) {
    const lines = String(text).trim().split(/\r?\n/).filter(Boolean); const head = (lines.shift() || "").split(",").map((h) => h.trim());
    const need = ["parcel_id", "service", "origin", "destination", "weight_kg", "tariff_applied_mwk", "state"];
    const missing = need.filter((n) => !head.includes(n)); if (missing.length) return { ok: 0, bad: [[0, "Missing columns: " + missing.join(", ")]] };
    const res = { ok: 0, bad: [] };
    lines.forEach((ln, i) => {
      const v = ln.split(","), g = (k) => (v[head.indexOf(k)] || "").trim(), errs = [];
      if (!/^[A-Z]{2,3}\d{6,}$/.test(g("parcel_id"))) errs.push("parcel_id format");
      if (st.parcels.some((p) => p.id === g("parcel_id"))) errs.push("duplicate parcel_id");
      if (!DP_SERVICES.includes(g("service"))) errs.push("unknown service");
      if (!DISTRICTS.includes(g("origin"))) errs.push("unknown origin district");
      if (!DISTRICTS.includes(g("destination")) && !/\(\w\w\)$/.test(g("destination"))) errs.push("unknown destination");
      if (!(+g("weight_kg") > 0 && +g("weight_kg") <= 30)) errs.push("weight_kg out of range");
      if (!(+g("tariff_applied_mwk") >= 0)) errs.push("tariff not a number");
      if (!DP_STATES.includes(g("state"))) errs.push("state not in DPCRIS lifecycle");
      if (errs.length) return res.bad.push([i + 2, errs.join("; ")]);
      const created = Date.now() - 86400000, idx = DP_STATES.indexOf(g("state"));
      const p = makeParcel({ id: g("parcel_id"), op, service: g("service"), origin: g("origin"), dest: g("destination"), weight: +g("weight_kg"), created, applied: +g("tariff_applied_mwk"), sender: { name: "Imported", phone: "+265 88 000 0000", wallet: "" }, receiver: { name: "Imported", phone: "+265 88 000 0000", wallet: "" }, events: DP_STATES.slice(0, idx + 1).map((s, k) => ({ state: s, at: created + k * 3600000, by: "CSV import", office: g("origin") })) });
      p.licence = { status: DP_LICENCE_REGISTER[op].status, ref: DP_OPERATORS.find((x) => x.id === op).lic, at: dpStamp() };
      st.parcels.unshift(p); res.ok++;
    });
    st.imports.unshift({ t: dpStamp(), op, ok: res.ok, bad: res.bad.length }); audit(who(), st.session.role, "CSV import (API v1 schema)", op + ": " + res.ok + " accepted, " + res.bad.length + " rejected"); save(); return res;
  }

  // ----- Consumer helper for the app: parcels addressed to a wallet -----
  function ensureFor(email, name, phone, district) {
    if (st.parcels.some((p) => p.receiver.wallet === email && p.id.startsWith("MW4823"))) return;
    const r = rng(email.length * 7919), now = Date.now();
    [["Lilongwe", "Standard", 2.4, 4, 3.2], ["Blantyre", "Express", 0.8, 3, 1.1], ["Johannesburg (ZA)", "International EMS", 3.5, 2, 6]].forEach(([o, sv, w, stt, age], i) => {
      const created = now - age * DAY, ev = []; for (let s = 0; s <= stt; s++) ev.push({ state: DP_STATES[s], at: created + s * (age * DAY) / (stt + 1), by: "Counter " + o.split(" ")[0], office: s >= 3 ? district : o });
      const p = makeParcel({ id: "MW4823" + (10000 + Math.floor(r() * 89999)) + i, op: i === 1 ? "LKX" : "MPC", service: sv, origin: o, dest: district, weight: w, created, sender: person(r), receiver: { name, phone, wallet: email }, events: ev, consent: { sms: true, whatsapp: true, email: true } });
      if (stt >= 3) notify(p, DP_STATES[stt]); st.parcels.unshift(p);
    });
    save();
  }

  // ----- Identity-gated, bilingual tracking chatbot -----
  const NY = /\b(moni|muli bwanji|phukusi|katundu|lili kuti|zikomo|chonde|ndikufuna|ndalama)\b/i;
  function chat(text, identity) {
    const t = String(text), onlyCode = /^\s*\d{6}\s*$/.test(t), ny = NY.test(t) || (onlyCode && st.chat.lang === "ny"); if (!onlyCode) st.chat.lang = ny ? "ny" : "en";
    const say = (en, chi) => (ny ? chi : en);
    const m = t.match(/\b([A-Z]{2,3}\d{6,}(?:MW)?)\b/i), otp = t.match(/\b\d{6}\b/);
    if (st.chat.pending && otp) {
      const id = st.chat.pending; if (!verify(id, "otp", otp[0])) return say("That code is not right. Try again, or visit a post office with your ID.", "Nambala imeneyo siyolondola. Yesaninso, kapena pitani ku positi ofesi ndi chiphaso chanu.");
      st.chat.pending = null; st.chat.ok = st.chat.ok || []; st.chat.ok.push(id); save(); return status(id, ny);
    }
    if (m) {
      const id = m[1].toUpperCase(), p = st.parcels.find((x) => x.id === id);
      if (!p) return say(`I can't find ${id}. Check the number on your receipt.`, `Sindikupeza ${id}. Onani nambala pa risiti yanu.`);
      const rl = rateOk(); if (!rl.ok) return say(`Too many lookups. Please wait ${rl.wait} seconds.`, `Mwafunsa kambirimbiri. Dikirani masekondi ${rl.wait}.`);
      if ((identity && [p.receiver.wallet, p.sender.wallet].includes(identity)) || (st.chat.ok || []).includes(id)) { audit(identity || "otp-user", "consumer", "Chatbot tracking answer", id); return status(id, ny); }
      st.chat.pending = id; save(); const o = otpFor(id);
      return say(`To protect the receiver's privacy I need to check it's you. I've sent a 6-digit code to ${o.phone}. Type it here. (Demo code: ${o.code})`, `Kuti titeteze zinsinsi, ndikufunika kutsimikiza kuti ndinu amene. Tatumiza nambala ya manambala 6 ku ${o.phone}. Ilembeni apa. (Nambala ya chiyeso: ${o.code})`);
    }
    if (ny) return "Moni! Ndingakuthandizeni kudziwa komwe kuli phukusi lanu. Lembani nambala ya phukusi, mwachitsanzo MW482100731.";
    return null;
  }
  function status(id, ny) {
    const p = st.parcels.find((x) => x.id === id), s = standard(p), last = p.events[p.events.length - 1];
    const NYS = { Registered: "Lalembetsedwa", Dispatched: "Latumizidwa", "In transit": "Lili panjira", Arrived: "Lafika", Collected: "Latengedwa" };
    return ny ? `${id}: ${NYS[DP_STATES[p.state]]} (${last.office}, ${dpStamp(last.at)}). Muyezo wa masiku ${s.days}.` : `${id}: ${DP_STATES[p.state]} at ${last.office} (${dpStamp(last.at)}). Standard ${s.days} days, ${s.status.toLowerCase()}.`;
  }

  function reset() { localStorage.removeItem(KEY); st = seed(); audit("system", "system", "DPCRIS data set loaded", st.parcels.length + " sample parcels from 5 operators"); save(); }
  save();
  return {
    get st() { return st; }, save, audit, verifyAudit, scope, standard, compliance, alerts, override, licenceCheck, capture, sync, resendLast, newParcel, notify, setConsent,
    rateOk, otpFor, verify, mask, complain, rate, runRetention, MPDS, mpdsRow, importCsv, ensureFor, chat, reset, who,
    tamper() { if (st.audit.length > 3 && !st.tampered) { st.tampered = st.audit[2].detail; st.audit[2].detail += " (edited)"; save(); } },
    untamper() { if (st.tampered != null) { st.audit[2].detail = st.tampered; st.tampered = null; save(); } },
    setSession(s) { st.session = { ...st.session, ...s }; audit(who(), st.session.role, "Signed in", DP_ROLES[st.session.role].label + (st.session.role === "officer" ? "" : " · " + st.session.op) + (st.session.mfa ? " · MFA passed" : "")); save(); },
    setOnline(v) { st.online = v; st.syncLog.unshift({ t: dpStamp(), eid: "-", msg: v ? "Device back online" : "Device offline: events will queue" }); save(); },
    find: (id) => st.parcels.find((p) => p.id === String(id).trim().toUpperCase()),
  };
})();

// Bilingual, identity-gated tracking in the existing help chatbot (wraps botAnswer, keeps its answers).
if (typeof botAnswer === "function") {
  const dpBaseBot = botAnswer;
  botAnswer = function (text) { return DP.chat(text, typeof DP_CHAT_IDENTITY !== "undefined" ? DP_CHAT_IDENTITY : null) || dpBaseBot(text); };
}
var DP_CHAT_IDENTITY = null;

// ---------- Geography: national → region → district → post office unit (added 11 Dec 2026) ----------
// Sample list of post office units per district: the main office plus known towns. A live system loads MPC's register of offices.
const DP_TOWNS = {
  Lilongwe: ["Lilongwe City Centre", "Lilongwe Old Town", "Kanengo", "Area 25"], Blantyre: ["Blantyre", "Limbe", "Ndirande"], Mzimba: ["Mzuzu", "Mzimba Boma", "Ekwendeni", "Embangweni"],
  Zomba: ["Zomba", "Domasi"], Mangochi: ["Mangochi", "Monkey Bay"], Kasungu: ["Kasungu", "Santhe"], Nkhotakota: ["Nkhotakota", "Dwangwa"], Salima: ["Salima", "Senga Bay"],
  Karonga: ["Karonga", "Chilumba"], Thyolo: ["Thyolo", "Luchenza"], Mulanje: ["Mulanje", "Chitakale"], Ntcheu: ["Ntcheu", "Lizulu"], Dedza: ["Dedza", "Mua"], Machinga: ["Liwonde", "Machinga Boma"], Rumphi: ["Rumphi", "Bolero"],
};
const POST_UNITS = {};
DISTRICTS.forEach((d) => { POST_UNITS[d] = (DP_TOWNS[d] || [d]).map((t, i) => (i === 0 ? t + " main post office" : t + " post office")).concat([d + " agency counter"]); });
const GEO = {
  regionOf: (d) => DP_REGION_OF(d),
  unitOf(district, key) { const u = POST_UNITS[district]; if (!u) return district; return u[parseInt(dpSha256(String(key)).slice(0, 4), 16) % u.length]; },
  // f = {region, district, unit}; empty fields mean "all"
  match(f, district, unit) { if (!f || (!f.region && !f.district && !f.unit)) return true; if (!district || !POST_UNITS[district]) return false; if (f.region && GEO.regionOf(district) !== f.region) return false; if (f.district && district !== f.district) return false; if (f.unit && unit !== f.unit) return false; return true; },
  parcel(f, p) { return GEO.match(f, p.origin, GEO.unitOf(p.origin, p.id + "o")) || GEO.match(f, p.dest, GEO.unitOf(p.dest, p.id + "d")); },
  label(f) { return !f || (!f.region && !f.district && !f.unit) ? "All of Malawi" : f.unit || f.district || f.region + " Region"; },
  level(f) { return !f || (!f.region && !f.district && !f.unit) ? "National" : f.unit ? "Post office" : f.district ? "District" : "Region"; },
  // Cascading filter: National → Region → District → Post office
  bar(id, f, cls) {
    f = f || {}; const ds = f.region ? REGIONS[f.region] : DISTRICTS;
    return `<form class="geo-bar ${cls || ""}" id="${id}"><span class="geo-lvl">📍 ${GEO.level(f)}: <b>${dpEsc(GEO.label(f))}</b></span>
      <select name="region" aria-label="Region"><option value="">National (all regions)</option>${Object.keys(REGIONS).map((r) => `<option ${f.region === r ? "selected" : ""}>${r}</option>`).join("")}</select>
      <select name="district" aria-label="District"><option value="">All districts${f.region ? " in " + f.region : ""}</option>${(f.region ? [[f.region, ds]] : Object.entries(REGIONS)).map(([r, list]) => `<optgroup label="${r} Region">${list.map((d) => `<option ${f.district === d ? "selected" : ""}>${d}</option>`).join("")}</optgroup>`).join("")}</select>
      <select name="unit" aria-label="Post office" ${f.district ? "" : "disabled"}><option value="">${f.district ? "All post offices in " + dpEsc(f.district) : "Post office (pick a district)"}</option>${f.district ? POST_UNITS[f.district].map((u) => `<option ${f.unit === u ? "selected" : ""}>${dpEsc(u)}</option>`).join("") : ""}</select>
      ${f.region || f.district ? `<button type="button" class="geo-clear" data-geoclear="${id}">Reset to national</button>` : ""}</form>`;
  },
  // Read a change on a bar: changing a higher level clears the levels below it
  read(form, prev, changed) {
    const fd = new FormData(form), n = { region: fd.get("region") || "", district: fd.get("district") || "", unit: fd.get("unit") || "" };
    if (changed === "region") { n.district = ""; n.unit = ""; }
    if (changed === "district") { n.unit = ""; if (n.district) n.region = GEO.regionOf(n.district); }
    return n;
  },
  wire(root, id, get, set, rerender) {
    const form = root.querySelector("#" + id); if (!form) return;
    form.addEventListener("submit", (e) => e.preventDefault());
    form.querySelectorAll("select").forEach((s) => s.addEventListener("change", () => { set(GEO.read(form, get(), s.name)); rerender(); }));
    const c = root.querySelector(`[data-geoclear="${id}"]`); if (c) c.addEventListener("click", () => { set({ region: "", district: "", unit: "" }); rerender(); });
  },
  // Group any plain district dropdown by region (Northern, Central, Southern), keeping other options.
  groupSelects(root) {
    (root || document).querySelectorAll("select:not([data-geo-grouped])").forEach((sel) => {
      const opts = Array.from(sel.children).filter((o) => o.tagName === "OPTION");
      const dist = opts.filter((o) => DISTRICTS.includes(o.value || o.textContent));
      if (dist.length < 20) return;
      sel.setAttribute("data-geo-grouped", "1"); const val = sel.value;
      Object.entries(REGIONS).forEach(([r, list]) => { const g = document.createElement("optgroup"); g.label = r + " Region"; list.forEach((d) => { const o = dist.find((x) => (x.value || x.textContent) === d); if (o) g.appendChild(o); }); sel.appendChild(g); });
      const rest = opts.filter((o) => !dist.includes(o) && o.parentNode === sel && o.value !== "" && !/^All/.test(o.textContent));
      if (rest.length) { const g = document.createElement("optgroup"); g.label = "International"; rest.forEach((o) => g.appendChild(o)); sel.appendChild(g); }
      sel.value = val;
    });
  },
};
// Demand forecast scoped to a region, district or post office. Products follow their district shop;
// services are estimated as a share of the national volume (same trend) until local models are trained.
GEO.demand = function (f) {
  if (typeof DEMAND === "undefined") return [];
  if (GEO.level(f) === "National") return DEMAND.rows;
  const share = f.unit ? 1 / (DISTRICTS.length * POST_UNITS[f.district].length) : f.district ? 1 / DISTRICTS.length : REGIONS[f.region].length / DISTRICTS.length;
  return DEMAND.rows.filter((r) => r.kind !== "Product" || GEO.match(f.unit ? { district: f.district } : f, r.district)).map((r) => {
    if (r.kind === "Product") return r;
    const k = (v) => Math.max(1, Math.round(v * share));
    return { ...r, hist: r.hist.map(k), fc: r.fc.map(k), last4: k(r.last4), next4: k(r.next4), district: "est. share of national" };
  });
};
GEO.withDemand = function (f, fn) {
  if (typeof DEMAND === "undefined" || GEO.level(f) === "National") return fn();
  const keep = { rows: DEMAND.rows, high: DEMAND.high, low: DEMAND.low }, rows = GEO.demand(f);
  DEMAND.rows = rows;
  DEMAND.high = (kind) => rows.filter((r) => r.demand === "High" && (!kind || r.kind === kind)).sort((x, y) => y.growth - x.growth);
  DEMAND.low = (kind) => rows.filter((r) => r.demand === "Low" && (!kind || r.kind === kind)).sort((x, y) => x.growth - y.growth);
  try { return fn(); } finally { Object.assign(DEMAND, keep); }
};
