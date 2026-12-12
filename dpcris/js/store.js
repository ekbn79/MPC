/* DPCRIS prototype · Layer 2 data store.
   Base records come from MACRA's dummy dataset (MACRA_DATA, read-only).
   Every change is kept as an addition or a patch, so the seeded dataset is never altered
   and "Reset" returns exactly to MACRA's test pack. */
"use strict";
const DB = (() => {
  const KEY = "dpcris2-state";
  const AS_OF = Date.parse("2026-11-17T08:00:00Z"); // dataset "as of": 17 Nov 2026 10:00 CAT
  const PK = {};
  const base = {};
  for (const [name, t] of Object.entries(MACRA_DATA)) {
    PK[name] = t.c[0];
    base[name] = t.r.map((r) => Object.fromEntries(t.c.map((c, i) => [c, r[i]])));
  }
  // Supplementary demo accounts. The dataset has agents and officers only; the ToR (P2-04) needs five roles.
  const SUPP_USERS = [
    { user_id: "ADM001", operator_id: null, branch_id: null, display_name: "Demo MACRA Administrator", role: "MACRA administrator", account_status: "Active", mfa_enabled: true, supplementary: true },
    ...["OP0001", "OP0002", "OP0003", "OP0004", "OP0005", "OP0006"].map((op, i) => ({ user_id: "OPA000" + (i + 1), operator_id: op, branch_id: null, display_name: "Demo Operator Admin " + "ABCDEF"[i], role: "Operator administrator", account_status: "Active", mfa_enabled: true, supplementary: true })),
  ];
  base.Users = base.Users.concat(SUPP_USERS);
  // Workflow tables the dataset does not carry (Track 1 figures 2 and 3, case review).
  Object.assign(PK, { Applications: "application_id", Tariff_Submissions: "submission_id", Inspections: "inspection_id", Cases: "case_id" });
  // Rules the ToR needs that the dataset does not carry (labelled as proposed defaults, editable by MACRA).
  const SUPP_RULES = [
    { rule_id: "RULE_ACK", rule_area: "Alert acknowledgement", definition: "Unacknowledged officer alert escalates after this many hours", value: 4, unit: "hours", version: "v1", supplementary: true },
    { rule_id: "RULE_UNCOLLECTED", rule_area: "Uncollected", definition: "Arrived at collection point and not collected within this many hours", value: 12, unit: "hours", version: "v1", supplementary: true },
    { rule_id: "RULE_MISSING", rule_area: "Missing scan", definition: "A custody step is missing from the required sequence (Registered, Dispatched, In transit, Arrived, Collected)", value: 1, unit: "steps", version: "v1", supplementary: true },
    { rule_id: "RULE_REPEAT", rule_area: "Repeated failures", definition: "Open violations for one operator at or above this count raise an operator alert", value: 3, unit: "violations", version: "v1", supplementary: true },
    { rule_id: "RULE_TARIFF", rule_area: "Tariff", definition: "Charge differing from the approved effective-dated tariff by more than this amount is a mismatch", value: 0, unit: "MWK", version: "v1", supplementary: true },
    { rule_id: "RULE_RETENTION", rule_area: "Retention", definition: "Personal data on closed parcels is anonymised after this many days", value: 60, unit: "days", version: "v1", supplementary: true },
    { rule_id: "RULE_IDLE", rule_area: "Device lock", definition: "Field app locks after this many minutes without activity", value: 2, unit: "minutes", version: "v1", supplementary: true },
    { rule_id: "RULE_RATE", rule_area: "API rate limit", definition: "Maximum API calls per key per minute", value: 30, unit: "calls/min", version: "v1", supplementary: true },
  ];
  base.Rules = base.Rules.concat(SUPP_RULES);

  let st = null, cache = {}, ver = 0;
  const blank = () => ({ v: 2, add: {}, patch: {}, seq: {}, dedupe: {}, audit: [], creds: {}, clock: { at: AS_OF, setAt: Date.now(), run: true }, gw: { SMS: "up", WhatsApp: "up", Email: "up", "In-app": "up" }, licOutage: false, feeds: {}, keys: [], rate: {}, aiLog: [], events: [], ruleHist: [], sync: { lastLicSync: "2026-11-17T08:00:00Z" }, misc: {} });
  function load() {
    try { st = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { st = null; }
    if (!st || st.v !== 2) { st = blank(); seedAudit(); save(true); }
    cache = {}; ver++;
  }
  let saveTimer = null;
  function save(now) {
    cache = {}; ver++;
    const write = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { console.warn("Storage full", e); } bus && bus.postMessage({ t: "changed", from: TAB }); };
    if (now) write(); else { clearTimeout(saveTimer); saveTimer = setTimeout(write, 30); }
  }
  const TAB = Math.random().toString(36).slice(2);
  let bus = null, listeners = [];
  try { bus = new BroadcastChannel("dpcris2"); bus.onmessage = (m) => { if (m.data && m.data.from !== TAB) { load(); listeners.forEach((f) => f()); } }; } catch (e) { /* older browser */ }
  window.addEventListener("storage", (e) => { if (e.key === KEY) { load(); listeners.forEach((f) => f()); } });
  const onChange = (f) => listeners.push(f);

  // ---- Tables ----
  function all(t) {
    if (cache[t]) return cache[t];
    const p = st.patch[t] || {}, k = PK[t] || "id";
    const rows = (base[t] || []).map((r) => (p[r[k]] ? { ...r, ...p[r[k]] } : r)).concat((st.add[t] || []).map((r) => (p[r[k]] ? { ...r, ...p[r[k]] } : r)));
    return (cache[t] = rows);
  }
  const idx = {};
  function get(t, id) {
    const key = t + ":" + ver;
    if (!idx[key]) { for (const kk in idx) if (kk.startsWith(t + ":")) delete idx[kk]; const k = PK[t]; idx[key] = new Map(all(t).map((r) => [r[k], r])); }
    return idx[key].get(id);
  }
  function insert(t, row) { (st.add[t] = st.add[t] || []).push(row); save(); return row; }
  function patch(t, id, fields) { st.patch[t] = st.patch[t] || {}; st.patch[t][id] = { ...(st.patch[t][id] || {}), ...fields }; save(); }
  function nextId(t, prefix, width = 4) {
    if (!st.seq[t]) {
      let max = 0; const k = PK[t];
      for (const r of all(t)) { const m = String(r[k] || "").match(new RegExp("^" + prefix + "(\\d+)$")); if (m) max = Math.max(max, +m[1]); }
      st.seq[t] = max;
    }
    st.seq[t]++;
    return prefix + String(st.seq[t]).padStart(width, "0");
  }
  // De-duplication keys (events, notifications, alerts, ingest).
  const seen = (k) => !!st.dedupe[k];
  const mark = (k, v = 1) => { st.dedupe[k] = v; };

  // ---- Simulated clock (runs in real time from the dataset's "as of" moment) ----
  function now() { const c = st.clock; return c.run ? c.at + (Date.now() - c.setAt) : c.at; }
  function setClock(ms) { st.clock = { at: ms, setAt: Date.now(), run: st.clock.run }; save(true); }
  const nowIso = () => U.iso(now());

  // ---- Rules (configurable, versioned) ----
  function rule(id) { return all("Rules").find((r) => r.rule_id === id) || {}; }
  const rv = (id) => +rule(id).value;
  function setRule(id, value, by) {
    const r = rule(id); const old = r.value; const n = +String(r.version || "v1").replace(/\D/g, "") + 1;
    patch("Rules", id, { value: +value, version: "v" + n });
    st.ruleHist.push({ rule_id: id, from: old, to: +value, version: "v" + n, by, at: nowIso() });
    return "v" + n;
  }

  // ---- Tamper-evident audit log: each entry carries the SHA-256 of the previous one ----
  function seedAudit() {
    st.audit = [];
    for (const a of base.Audit_Log) appendAudit({ actor: a.actor_id, operator_id: a.operator_id, action: a.action, entity_type: a.entity_type, entity_id: a.entity_id, outcome: a.outcome, reason: a.reason, at: a.occurred_at, source: "MACRA dataset " + a.audit_id }, true);
  }
  function appendAudit(e, noSave) {
    const prev = st.audit.length ? st.audit[st.audit.length - 1].hash : "GENESIS";
    const row = { seq: st.audit.length + 1, at: e.at || nowIso(), actor: e.actor || "system", role: e.role || "", operator_id: e.operator_id || null, action: e.action, entity_type: e.entity_type || "", entity_id: e.entity_id || "", outcome: e.outcome || "Success", reason: e.reason || "", source: e.source || "DPCRIS", prev };
    row.hash = U.sha256(prev + "|" + JSON.stringify([row.seq, row.at, row.actor, row.role, row.operator_id, row.action, row.entity_type, row.entity_id, row.outcome, row.reason]));
    st.audit.push(row);
    if (!noSave) save();
    return row;
  }
  function verifyAudit(rows) {
    rows = rows || st.audit; let prev = "GENESIS";
    for (const r of rows) {
      const h = U.sha256(prev + "|" + JSON.stringify([r.seq, r.at, r.actor, r.role, r.operator_id, r.action, r.entity_type, r.entity_id, r.outcome, r.reason]));
      if (r.prev !== prev || r.hash !== h) return { ok: false, at: r.seq };
      prev = r.hash;
    }
    return { ok: true, n: rows.length, head: prev };
  }

  // ---- Sessions: one per app slot, per browser tab ----
  const SLOTS = ["agent", "macra", "opadmin", "customer"];
  function session(slot) { try { const s = JSON.parse(sessionStorage.getItem("dpcris2-s-" + slot)); return s && s.exp > Date.now() ? s : null; } catch (e) { return null; } }
  function setSession(slot, s) { if (s) sessionStorage.setItem("dpcris2-s-" + slot, JSON.stringify({ ...s, exp: Date.now() + 8 * 3600e3 })); else sessionStorage.removeItem("dpcris2-s-" + slot); }

  function reset() { localStorage.removeItem(KEY); Object.keys(localStorage).filter((k) => k.startsWith("dpcris2-dev-")).forEach((k) => localStorage.removeItem(k)); SLOTS.forEach((s) => setSession(s, null)); load(); bus && bus.postMessage({ t: "changed", from: TAB }); }
  function exportState() { return JSON.stringify({ format: "dpcris-backup-v1", exported_at: nowIso(), dataset: "MACRA DPCRIS dummy dataset v1", state: st }); }
  function importState(text) {
    const o = JSON.parse(text); if (o.format !== "dpcris-backup-v1") throw new Error("Not a DPCRIS backup file");
    st = o.state; save(true); load(); return true;
  }

  load();
  return { all, get, insert, patch, nextId, seen, mark, now, nowIso, setClock, rule, rv, setRule, appendAudit, verifyAudit, session, setSession, reset, exportState, importState, onChange, save, AS_OF, PK, base, get st() { return st; }, SUPP_USERS };
})();
