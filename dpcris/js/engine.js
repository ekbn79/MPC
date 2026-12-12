/* DPCRIS prototype · Layer 2 business services, Layer 3 connectors and the shared event/alert engine.
   All logic runs on MACRA's dummy dataset (store.js). Rules come from the Rules table and are versioned. */
"use strict";
const E = (() => {
  const H = U.H;
  const LIFE = ["Registered", "Dispatched", "In transit", "Arrived at collection point", "Collected"];
  const EXC = ["Failed delivery", "Returned", "Cancelled"];
  const CLOSED = ["Collected", "Returned", "Cancelled"];
  const STATUSES = LIFE.concat(EXC);
  const DISTRICTS = ["Chitipa", "Karonga", "Likoma", "Mzimba", "Mzuzu", "Nkhata Bay", "Rumphi", "Dedza", "Dowa", "Kasungu", "Lilongwe", "Mchinji", "Nkhotakota", "Ntcheu", "Ntchisi", "Salima", "Balaka", "Blantyre", "Chikwawa", "Chiradzulu", "Machinga", "Mangochi", "Mulanje", "Mwanza", "Neno", "Nsanje", "Phalombe", "Thyolo", "Zomba"];
  const REGION = { Northern: ["Chitipa", "Karonga", "Likoma", "Mzimba", "Mzuzu", "Nkhata Bay", "Rumphi"], Central: ["Dedza", "Dowa", "Kasungu", "Lilongwe", "Mchinji", "Nkhotakota", "Ntcheu", "Ntchisi", "Salima"], Southern: ["Balaka", "Blantyre", "Chikwawa", "Chiradzulu", "Machinga", "Mangochi", "Mulanje", "Mwanza", "Neno", "Nsanje", "Phalombe", "Thyolo", "Zomba"] };
  const regionOf = (d) => Object.keys(REGION).find((r) => REGION[r].includes(d)) || "—";
  const ALERT_LABEL = { MINOR_DELAY: "Minor delay", SERIOUS_DELAY: "Serious delay", AT_RISK: "At risk", UNCOLLECTED: "Not collected", MISSING_SCAN: "Missing scan" };
  const alertLabel = (t) => ALERT_LABEL[t] || t;
  const OFFICERS = () => DB.all("Users").filter((u) => /MACRA/.test(u.role));

  // ---------- lookups ----------
  const op = (id) => DB.get("Operators", id) || { operator_id: id, operator_name: id };
  const opName = (id) => (op(id).operator_name || id);
  const licenceOf = (opid) => DB.all("Licences").find((l) => l.operator_id === opid);
  const contact = (id) => DB.get("Contacts", id);
  const events = (pid) => DB.all("Parcel_Events").filter((e) => e.parcel_id === pid).sort((a, b) => a.occurred_at.localeCompare(b.occurred_at) || STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status));
  const eventsBy = () => { const m = new Map(); for (const e of DB.all("Parcel_Events")) { if (!m.has(e.parcel_id)) m.set(e.parcel_id, []); m.get(e.parcel_id).push(e); } return m; };
  const consentFor = (cid, pid) => DB.all("Consents").filter((c) => c.contact_id === cid && c.parcel_id === pid).sort((a, b) => (b.recorded_at || "").localeCompare(a.recorded_at || ""))[0];
  const branch = (id) => DB.get("Branches", id);
  function collectionPoint(p) {
    if (p.collection_point) return p.collection_point;
    const b = DB.all("Branches").find((x) => x.operator_id === p.operator_id && x.district === p.destination_district);
    return b ? `${b.branch_name} (${b.district})` : `${p.destination_district} collection point`;
  }

  // ---------- tariffs and standards ----------
  function tariffFor(opid, service, weight, at) {
    return DB.all("Tariffs").filter((t) => t.operator_id === opid && t.service_type === service && /approved/i.test(t.approval_status || "") && weight > t.weight_min_exclusive_kg && weight <= t.weight_max_inclusive_kg && t.effective_from <= at && (!t.effective_to || t.effective_to >= at)).sort((a, b) => b.version - a.version)[0] || null;
  }
  function tariffCheck(p) {
    const t = tariffFor(p.operator_id, p.service_type, +p.chargeable_weight_kg, p.registered_at);
    if (!t) return { tariff: null, expected: null, variance: null, mismatch: true, reason: "No approved tariff for this service, weight and date" };
    const v = Math.round(+p.charge_mwk - t.approved_charge_mwk), tol = DB.rv("RULE_TARIFF") || 0;
    return { tariff: t, expected: t.approved_charge_mwk, variance: v, mismatch: Math.abs(v) > tol, reason: v > tol ? `Overcharge: charged ${U.mwk(p.charge_mwk)}, approved ${U.mwk(t.approved_charge_mwk)} (${t.tariff_id} v${t.version})` : v < -tol ? `Undercharge: charged ${U.mwk(p.charge_mwk)}, approved ${U.mwk(t.approved_charge_mwk)} (${t.tariff_id} v${t.version})` : "Matches approved tariff" };
  }
  function standardFor(service, origin, dest, at) {
    const all = DB.all("Service_Standards").filter((s) => s.service_type === service && s.effective_from <= at);
    const route = all.filter((s) => s.route_class === `${origin} → ${dest}`).sort((a, b) => b.effective_from.localeCompare(a.effective_from))[0];
    return route || all.filter((s) => s.route_class === "Domestic").sort((a, b) => b.effective_from.localeCompare(a.effective_from))[0] || null;
  }

  // ---------- delivery-time tracking (P2-07) ----------
  function delay(p, at) {
    at = at || DB.now();
    if (CLOSED.includes(p.current_status)) {
      if (p.current_status === "Collected") { const late = (Date.parse(p.collected_at) - Date.parse(p.promised_at)) / H; return { state: late > 0 ? "Collected late" : "Collected on time", hours: late, closed: true }; }
      return { state: "Closed exception", hours: 0, closed: true };
    }
    const late = (at - Date.parse(p.promised_at)) / H;
    if (late > 0) return { state: late <= DB.rv("RULE_DELAY") ? "Minor delay" : "Serious delay", hours: late, closed: false, late: true };
    if (-late <= DB.rv("RULE_NEAR")) return { state: "At risk", hours: late, closed: false };
    return { state: "On time", hours: late, closed: false };
  }
  function missingSteps(p, evs) {
    evs = evs || events(p.parcel_id);
    const have = new Set(evs.map((e) => e.status)); const cur = LIFE.indexOf(p.current_status);
    if (cur < 0) return [];
    return LIFE.slice(0, cur).filter((s) => !have.has(s));
  }
  function uncollectedHours(p, evs) {
    if (p.current_status !== "Arrived at collection point") return 0;
    const a = (evs || events(p.parcel_id)).filter((e) => e.status === "Arrived at collection point").pop();
    return a ? (DB.now() - Date.parse(a.occurred_at)) / H : 0;
  }

  // ---------- parcel risk score (explainable) ----------
  function parcelRisk(p) {
    const d = delay(p), t = tariffCheck(p), miss = missingSteps(p), unc = uncollectedHours(p);
    const parts = [];
    if (d.state === "Serious delay") parts.push(["Serious delay", 40, `${U.hm(d.hours)} late (rule RULE_DELAY ${DB.rule("RULE_DELAY").version}: serious above ${DB.rv("RULE_DELAY")} h)`]);
    else if (d.state === "Minor delay") parts.push(["Minor delay", 20, `${U.hm(d.hours)} late (within ${DB.rv("RULE_DELAY")} h)`]);
    else if (d.state === "At risk") parts.push(["At risk", 10, `${U.hm(-d.hours)} left (RULE_NEAR: ${DB.rv("RULE_NEAR")} h)`]);
    if (miss.length) parts.push(["Missing scan", 20, "Missing: " + miss.join(", ")]);
    if (t.mismatch) parts.push(["Tariff mismatch", 20, t.reason]);
    if (unc > DB.rv("RULE_UNCOLLECTED")) parts.push(["Not collected", 10, `${U.hm(unc)} at collection point (RULE_UNCOLLECTED: ${DB.rv("RULE_UNCOLLECTED")} h)`]);
    const lic = licenceOf(p.operator_id);
    if (lic && lic.licence_status !== "Active") parts.push(["Operator licence", 10, `Licence ${lic.licence_id} is ${lic.licence_status}${/Stale/.test(lic.data_freshness || "") ? " (data stale: verify)" : ""}`]);
    return { score: Math.min(100, parts.reduce((s, x) => s + x[1], 0)), parts };
  }

  // ---------- operator risk score (RULE_SCORE, P2-21) ----------
  const W = () => { const m = String(DB.rule("RULE_SCORE").definition || "").match(/(\d+) licence \+ (\d+) fee \+ (\d+) delay \+ (\d+) tariff \+ (\d+) complaint/); return m ? { licence: +m[1], fee: +m[2], delay: +m[3], tariff: +m[4], complaint: +m[5] } : { licence: 30, fee: 20, delay: 20, tariff: 15, complaint: 15 }; };
  function operatorRisk(opid) {
    const w = W(), lic = licenceOf(opid), parts = [];
    const licBad = lic && lic.licence_status !== "Active";
    parts.push(["Licence", licBad ? w.licence : 0, lic ? `${lic.licence_id} ${lic.licence_status}; renewal ${lic.renewal_status}; source ${lic.authoritative_source}, synced ${U.cat(lic.last_successful_sync)}` : "No licence snapshot"]);
    const fees = feeRows().filter((f) => f.operator_id === opid && f.outstanding_mwk > 0);
    parts.push(["Fees", fees.length ? w.fee : 0, fees.length ? `${fees.length} assessment(s) outstanding: ${U.mwk(fees.reduce((s, f) => s + f.outstanding_mwk, 0))}` : "No outstanding fees"]);
    const delayed = DB.all("Parcels").filter((p) => p.operator_id === opid && delay(p).late);
    parts.push(["Delays", delayed.length ? w.delay : 0, delayed.length ? `${delayed.length} open parcel(s) late: ${delayed.map((p) => p.parcel_id).join(", ")}` : "No open parcel late"]);
    const tex = DB.all("Exceptions").filter((x) => x.operator_id === opid && x.status !== "Closed");
    parts.push(["Tariff", tex.length ? w.tariff : 0, `${tex.length} open tariff exception(s)`]);
    const oc = DB.all("Complaints").filter((c) => c.operator_id === opid && c.status !== "Closed");
    parts.push(["Complaints", oc.length ? w.complaint : 0, `${oc.length} open complaint(s)`]);
    const score = parts.reduce((s, x) => s + x[1], 0);
    const quality = lic && /Stale/.test(lic.data_freshness || "") ? "Licensing data stale; verify before action" : "Current test inputs";
    return { operator_id: opid, score, band: score >= 60 ? "High" : score >= 30 ? "Medium" : "Low", parts, quality, rule: "RULE_SCORE " + DB.rule("RULE_SCORE").version };
  }

  // ---------- fees and revenue (P2-18, P2-19) ----------
  function feeRows() {
    const pays = DB.all("Fee_Payments");
    return DB.all("Fee_Assessments").map((a) => {
      const paid = pays.filter((p) => p.assessment_id === a.assessment_id).reduce((s, p) => s + +p.amount_mwk, 0);
      const out = Math.max(0, a.assessed_mwk - paid);
      return { ...a, paid_mwk: paid, outstanding_mwk: out, payment_status: out <= 0 ? "Paid" : paid > 0 ? "Part paid" : "Unpaid", overdue: out > 0 && Date.parse(a.due_at) < DB.now() };
    });
  }
  function revenueRows() {
    const parcels = DB.all("Parcels");
    return DB.all("Revenue_Declarations").map((d) => {
      const ps = parcels.filter((p) => p.operator_id === d.operator_id && U.period(p.registered_at) === d.period);
      const exp = ps.reduce((s, p) => s + (tariffCheck(p).expected || 0), 0), rec = ps.reduce((s, p) => s + +p.charge_mwk, 0);
      return { declaration_id: d.declaration_id, operator_id: d.operator_id, period: d.period, recorded_parcels: ps.length, expected_tariff_revenue_mwk: exp, recorded_charges_mwk: rec, declared_parcels: d.declared_parcels, declared_revenue_mwk: d.declared_revenue_mwk, volume_variance: d.declared_parcels - ps.length, declared_less_recorded_mwk: d.declared_revenue_mwk - rec, charged_less_expected_mwk: rec - exp, provisional: d.period === "2026-11" };
    });
  }

  // ---------- KPIs (P5-09) with filters ----------
  function filterParcels(f = {}) {
    return DB.all("Parcels").filter((p) => (!f.operator || p.operator_id === f.operator) && (!f.service || p.service_type === f.service) && (!f.period || U.period(p.registered_at) === f.period) && (!f.district || p.origin_district === f.district || p.destination_district === f.district) && (!f.region || regionOf(p.destination_district) === f.region || regionOf(p.origin_district) === f.region));
  }
  function kpis(f = {}) {
    const ps = filterParcels(f);
    const col = ps.filter((p) => p.current_status === "Collected");
    const onT = col.filter((p) => p.collected_at <= p.promised_at);
    const hrs = col.map((p) => (Date.parse(p.collected_at) - Date.parse(p.registered_at)) / H);
    const open = ps.filter((p) => !CLOSED.includes(p.current_status));
    const delayed = open.filter((p) => delay(p).late);
    const ids = new Set(ps.map((p) => p.parcel_id));
    const al = DB.all("Alerts").filter((a) => (!f.operator || a.operator_id === f.operator) && (!a.parcel_id || ids.has(a.parcel_id) || !f.district));
    const tv = ps.filter((p) => tariffCheck(p).mismatch);
    return { parcels: ps.length, collected: col.length, onTime: onT.length, onTimeRate: col.length ? onT.length / col.length : null, avgHours: hrs.length ? hrs.reduce((a, b) => a + b, 0) / hrs.length : null, open: open.length, delayed: delayed.length, alertsOpen: al.filter((a) => !/Resolved|Closed/.test(a.status)).length, alertsResolved: al.filter((a) => /Resolved|Closed/.test(a.status)).length, tariffViolations: tv.length, revenue: ps.reduce((s, p) => s + +p.charge_mwk, 0) };
  }
  function kpiByOperator() {
    return DB.all("Operators").map((o) => {
      const k = kpis({ operator: o.operator_id });
      const sat = DB.all("Satisfaction").filter((s) => s.operator_id === o.operator_id);
      return { operator_id: o.operator_id, parcels: k.parcels, collected: k.collected, on_time_collected: k.onTime, on_time_rate: k.onTimeRate, tariff_mismatches: k.tariffViolations, open_complaints: DB.all("Complaints").filter((c) => c.operator_id === o.operator_id && c.status !== "Closed").length, satisfaction_responses: sat.length, mean_rating: sat.length ? sat.reduce((s, x) => s + +x.rating_1_to_5, 0) / sat.length : null, recorded_revenue_mwk: k.revenue };
    });
  }
  function onTimeRate(opid, period) {
    const col = DB.all("Parcels").filter((p) => p.operator_id === opid && U.period(p.registered_at) === period && p.current_status === "Collected");
    return col.length ? col.filter((p) => p.collected_at <= p.promised_at).length / col.length : null;
  }
  // Reference check: recompute MACRA's calculated sheets and compare (P5-09, P5-16).
  function referenceCheck() {
    const at0 = DB.AS_OF, out = [];
    const close = (a, b) => (a == null && b == null) || Math.abs((+a || 0) - (+b || 0)) < 1e-6;
    // Parcel_Calculations at the dataset's "as of" time
    let pc = 0, pcBad = [];
    for (const r of DB.base.Parcel_Calculations) {
      const p = DB.base.Parcels.find((x) => x.parcel_id === r.parcel_id); const t = tariffCheck(p);
      const ok = close(t.expected, r.expected_charge_mwk) && close(t.variance, r.tariff_variance_mwk) && (r.on_time_collected ? p.collected_at <= p.promised_at : !(p.current_status === "Collected" && p.collected_at <= p.promised_at));
      ok ? pc++ : pcBad.push(r.parcel_id);
    }
    out.push(["Parcel_Calculations (expected charge, variance, on-time)", pc, DB.base.Parcel_Calculations.length, pcBad.slice(0, 5)]);
    const rr = revenueRowsAt(DB.base.Parcels); let rv = 0, rvBad = [];
    for (const r of DB.base.Revenue_Reconciliation) { const m = rr.find((x) => x.declaration_id === r.declaration_id); const ok = m && ["recorded_parcels", "expected_tariff_revenue_mwk", "recorded_charges_mwk", "volume_variance", "declared_less_recorded_mwk", "charged_less_expected_mwk"].every((k) => close(m[k], r[k])); ok ? rv++ : rvBad.push(r.declaration_id); }
    out.push(["Revenue_Reconciliation", rv, DB.base.Revenue_Reconciliation.length, rvBad.slice(0, 5)]);
    let fr = 0; const frBad = [];
    const pays = DB.base.Fee_Payments;
    for (const r of DB.base.Fee_Reconciliation) { const a = DB.base.Fee_Assessments.find((x) => x.assessment_id === r.assessment_id); const paid = pays.filter((p) => p.assessment_id === r.assessment_id).reduce((s, p) => s + p.amount_mwk, 0); const ok = close(a.assessed_mwk, r.assessed_mwk) && close(paid, r.paid_mwk) && close(Math.max(0, a.assessed_mwk - paid), r.outstanding_mwk); ok ? fr++ : frBad.push(r.assessment_id); }
    out.push(["Fee_Reconciliation", fr, DB.base.Fee_Reconciliation.length, frBad]);
    let kb = 0; const kbBad = [];
    const kk = kpiByOperatorBase();
    for (const r of DB.base.KPI_By_Operator) { const m = kk.find((x) => x.operator_id === r.operator_id); const ok = ["parcels", "collected", "on_time_collected", "on_time_rate", "tariff_mismatches", "open_complaints", "satisfaction_responses", "mean_rating", "recorded_revenue_mwk"].every((k) => close(m[k], r[k])); ok ? kb++ : kbBad.push(r.operator_id); }
    out.push(["KPI_By_Operator", kb, DB.base.KPI_By_Operator.length, kbBad]);
    let rs = 0; const rsBad = [];
    for (const r of DB.base.Risk_Scores) { const m = riskAtBase(r.operator_id); const ok = m.total === r.total_score && m.band === r.risk_band; ok ? rs++ : rsBad.push(r.operator_id + " " + m.total + "≠" + r.total_score); }
    out.push(["Risk_Scores (RULE_SCORE v1)", rs, DB.base.Risk_Scores.length, rsBad]);
    return { rows: out, at: at0 };
  }
  function revenueRowsAt(parcels) {
    return DB.base.Revenue_Declarations.map((d) => {
      const ps = parcels.filter((p) => p.operator_id === d.operator_id && U.period(p.registered_at) === d.period);
      const exp = ps.reduce((s, p) => s + (tariffCheck(p).expected || 0), 0), rec = ps.reduce((s, p) => s + +p.charge_mwk, 0);
      return { declaration_id: d.declaration_id, recorded_parcels: ps.length, expected_tariff_revenue_mwk: exp, recorded_charges_mwk: rec, volume_variance: d.declared_parcels - ps.length, declared_less_recorded_mwk: d.declared_revenue_mwk - rec, charged_less_expected_mwk: rec - exp };
    });
  }
  function kpiByOperatorBase() {
    const P = DB.base.Parcels;
    return DB.base.Operators.map((o) => {
      const ps = P.filter((p) => p.operator_id === o.operator_id), col = ps.filter((p) => p.current_status === "Collected"), on = col.filter((p) => p.collected_at <= p.promised_at);
      const sat = DB.base.Satisfaction.filter((s) => s.operator_id === o.operator_id);
      return { operator_id: o.operator_id, parcels: ps.length, collected: col.length, on_time_collected: on.length, on_time_rate: col.length ? on.length / col.length : null, tariff_mismatches: ps.filter((p) => tariffCheck(p).mismatch).length, open_complaints: DB.base.Complaints.filter((c) => c.operator_id === o.operator_id && c.status !== "Closed").length, satisfaction_responses: sat.length, mean_rating: sat.length ? sat.reduce((s, x) => s + x.rating_1_to_5, 0) / sat.length : null, recorded_revenue_mwk: ps.reduce((s, p) => s + p.charge_mwk, 0) };
    });
  }
  function riskAtBase(opid) {
    const w = { licence: 30, fee: 20, delay: 20, tariff: 15, complaint: 15 };
    const lic = DB.base.Licences.find((l) => l.operator_id === opid);
    const pays = DB.base.Fee_Payments;
    const fees = DB.base.Fee_Assessments.filter((a) => a.operator_id === opid && a.assessed_mwk - pays.filter((p) => p.assessment_id === a.assessment_id).reduce((s, p) => s + p.amount_mwk, 0) > 0);
    const late = DB.base.Parcels.filter((p) => p.operator_id === opid && !CLOSED.includes(p.current_status) && DB.AS_OF > Date.parse(p.promised_at));
    const tex = DB.base.Exceptions.filter((x) => x.operator_id === opid && x.status !== "Closed");
    const oc = DB.base.Complaints.filter((c) => c.operator_id === opid && c.status !== "Closed");
    const total = (lic.licence_status !== "Active" ? w.licence : 0) + (fees.length ? w.fee : 0) + (late.length ? w.delay : 0) + (tex.length ? w.tariff : 0) + (oc.length ? w.complaint : 0);
    return { total, band: total >= 60 ? "High" : total >= 30 ? "Medium" : "Low" };
  }

  // ---------- notification engine (P4-01..05, P5-17) ----------
  function consentOk(cid, pid, at) {
    const c = consentFor(cid, pid);
    if (!c || !c.consented) return { ok: false, c, why: "No consent recorded" };
    if (c.withdrawn_at && c.withdrawn_at <= at) return { ok: false, c, why: "Consent withdrawn " + U.cat(c.withdrawn_at) };
    return { ok: true, c };
  }
  function notify(n) {
    // n: {event_type, operator_id, parcel_id, complaint_id, recipient_id, channel, message, consumer, consent_id}
    const at = DB.nowIso();
    const dk = n.dedupe || [n.parcel_id || n.complaint_id || n.alert_id || n.operator_id, n.event_type, n.recipient_id, n.channel].join(":");
    if (DB.seen("N:" + dk)) return null;
    DB.mark("N:" + dk);
    const id = DB.nextId("Notifications", "NOT");
    const row = { notification_id: id, operator_id: n.operator_id || null, parcel_id: n.parcel_id || null, complaint_id: n.complaint_id || null, event_type: n.event_type, recipient_id: n.recipient_id, channel: n.channel, created_at: at, delivery_status: "Queued", attempt_count: 0, deduplication_key: dk, consent_id: n.consent_id || null, message: n.message || "", alert_id: n.alert_id || null };
    if (n.suppressed) { row.delivery_status = "Suppressed - no consent"; DB.insert("Notifications", row); return row; }
    DB.insert("Notifications", row);
    attempt(row);
    return row;
  }
  function attempt(row) {
    const up = DB.st.gw[row.channel] !== "down";
    const n = (row.attempt_count || 0) + 1;
    DB.insert("Delivery_Attempts", { attempt_id: DB.nextId("Delivery_Attempts", "ATT"), notification_id: row.notification_id, attempt_number: n, attempted_at: DB.nowIso(), result: up ? "Delivered" : "Failed", error_code: up ? null : "SIMULATED_TIMEOUT" });
    DB.patch("Notifications", row.notification_id, { attempt_count: n, delivery_status: up ? (n > 1 ? "Retried and delivered" : "Delivered") : "Retrying" });
  }
  function retryPending() {
    let k = 0;
    for (const r of DB.all("Notifications")) if (r.delivery_status === "Retrying" && DB.st.gw[r.channel] !== "down") { attempt(r); k++; }
    return k;
  }
  function parcelNotice(p, type) {
    const cp = collectionPoint(p), at = DB.nowIso();
    const msg = type === "Arrived at collection point"
      ? `${opName(p.operator_id)}: parcel ${p.parcel_id} has arrived at ${cp}. Receiver collects with an ID${p.collection_code ? " and collection code" : ""}. Help: operator or MACRA.`
      : `${opName(p.operator_id)}: parcel ${p.parcel_id} was collected at ${cp} on ${U.cat(at)}.`;
    for (const [role, cid] of [["Sender", p.sender_contact_id], ["Receiver", p.receiver_contact_id]]) {
      if (!cid) continue;
      const ck = consentOk(cid, p.parcel_id, at);
      const ch = (ck.c && ck.c.preferred_channel) || "SMS";
      notify({ event_type: type, operator_id: p.operator_id, parcel_id: p.parcel_id, recipient_id: cid, channel: ch, consent_id: ck.c && ck.c.consent_id, message: role === "Receiver" && type === "Arrived at collection point" && p.collection_code ? msg + ` Code: ${p.collection_code}.` : msg, suppressed: !ck.ok });
      // Every consumer notice is also shown in the app inbox (Layer 4) when consent allows.
      if (ck.ok) notify({ event_type: type, operator_id: p.operator_id, parcel_id: p.parcel_id, recipient_id: cid, channel: "In-app", consent_id: ck.c.consent_id, message: msg });
    }
  }

  // Each QR scan at a service unit updates the sender, the receiver and the sending (origin) unit.
  const unitName = (bid) => { const b = bid && branch(bid); return b ? `${b.branch_name} (${b.district})` : null; };
  function scanNotice(p, ev, unitOnly) {
    const where = unitName(ev.branch_id) || ev.district || "a service unit", at = ev.occurred_at || DB.nowIso();
    const msg = ev.status === "Registered"
      ? `${opName(p.operator_id)}: parcel ${p.parcel_id} registered at ${where}, ${p.origin_district} to ${p.destination_district}. Track it with this ID; you will get an update at every scan.`
      : `${opName(p.operator_id)}: parcel ${p.parcel_id} scanned at ${where}: ${ev.status}${ev.reason ? " (" + ev.reason + ")" : ""}, ${U.cat(at)}.`;
    const dk = (who, ch) => `SCAN:${ev.event_id}:${who}:${ch}`;
    if (!unitOnly) for (const [role, cid] of [["Sender", p.sender_contact_id], ["Receiver", p.receiver_contact_id]]) {
      if (!cid) continue;
      const ck = consentOk(cid, p.parcel_id, at), ch = (ck.c && ck.c.preferred_channel) || "SMS";
      notify({ event_type: "Scan update: " + ev.status, operator_id: p.operator_id, parcel_id: p.parcel_id, recipient_id: cid, channel: ch, consent_id: ck.c && ck.c.consent_id, message: msg, suppressed: !ck.ok, dedupe: dk(cid, ch) });
      if (ck.ok) notify({ event_type: "Scan update: " + ev.status, operator_id: p.operator_id, parcel_id: p.parcel_id, recipient_id: cid, channel: "In-app", consent_id: ck.c.consent_id, message: msg, dedupe: dk(cid, "In-app") });
    }
    // The sending unit hears about scans made elsewhere (its own scans are already on its screen).
    if (p.branch_id && p.branch_id !== ev.branch_id) notify({ event_type: "Unit update: " + ev.status, operator_id: p.operator_id, parcel_id: p.parcel_id, recipient_id: p.branch_id, channel: "Unit inbox", message: `Sent from your unit: ${msg}`, dedupe: dk(p.branch_id, "Unit inbox") });
  }

  // ---------- alerts, AI traces and escalation (Layer 5) ----------
  function raiseAlert(a) {
    const key = "A:" + a.alert_type + ":" + (a.parcel_id || a.complaint_id || a.operator_id);
    if (DB.seen(key)) return null;
    DB.mark(key);
    const at = DB.nowIso();
    const row = { alert_id: DB.nextId("Alerts", "AL"), operator_id: a.operator_id, parcel_id: a.parcel_id || null, complaint_id: a.complaint_id || null, alert_type: a.alert_type, severity: a.severity, created_at: at, status: "Open", owner_user_id: a.owner || "OFF001", acknowledgement_due_at: U.iso(DB.now() + DB.rv("RULE_ACK") * H), acknowledged_at: null, recommended_action: a.action, what: a.what, rule_id: a.rule_id, rule_version: a.rule_id ? DB.rule(a.rule_id).version : null, facts: a.facts || [], needs_human: !!a.needs_human, escalation_level: 0, source: "DPCRIS engine" };
    DB.insert("Alerts", row);
    DB.st.events.push({ event_id: "EVT" + DB.st.events.length, type: "alert." + a.alert_type, entity: row.alert_id, at, to: ["Layer 5"] });
    if (a.notifyOfficer !== false) officerNotice(row);
    return row;
  }
  function officerNotice(al, toUser) {
    const users = toUser ? [toUser] : [al.owner_user_id || "OFF001"];
    const msg = `[${al.severity}] ${alertLabel(al.alert_type)} · ${al.parcel_id ? "Parcel " + al.parcel_id + " · " : ""}${opName(al.operator_id)} (${al.operator_id}). What happened: ${al.what || alertLabel(al.alert_type)}. Action needed: ${al.recommended_action}.`;
    for (const u of users) for (const ch of ["Email", "In-app"]) notify({ event_type: "Officer alert", alert_id: al.alert_id, operator_id: al.operator_id, parcel_id: al.parcel_id, recipient_id: u, channel: ch, message: msg, dedupe: [al.alert_id, al.escalation_level || 0, u, ch].join(":") });
  }
  function aiLog(x) { const row = { ai_id: "AI" + String(DB.st.aiLog.length + 1).padStart(4, "0"), at: DB.nowIso(), ...x, overridden: false }; DB.st.aiLog.push(row); DB.appendAudit({ actor: "AI engine", role: "Automated", operator_id: x.operator_id, action: "AI: " + x.action, entity_type: x.entity_type, entity_id: x.entity_id, reason: x.rule_id + " " + x.rule_version }); return row; }
  function aiTrace(p, d) {
    if (DB.seen("TRACE:" + p.parcel_id)) return null;
    DB.mark("TRACE:" + p.parcel_id);
    const facts = [`Service: ${p.service_type}; promise ${U.cat(p.promised_at)} (standard ${p.standard_id})`, `Now ${U.cat(DB.now())}: ${U.hm(d.hours)} late`, `Rule RULE_DELAY ${DB.rule("RULE_DELAY").version}: minor if late up to ${DB.rv("RULE_DELAY")} h`, `Last scan: ${(events(p.parcel_id).pop() || {}).status} ${U.cat((events(p.parcel_id).pop() || {}).occurred_at)}`];
    const ai = aiLog({ action: "Automatic trace (minor delay)", rule_id: "RULE_DELAY", rule_version: DB.rule("RULE_DELAY").version, entity_type: "Parcel", entity_id: p.parcel_id, operator_id: p.operator_id, facts, outcome: "Trace request sent to operator" });
    const tr = { trace_id: DB.nextId("Traces", "TR"), parcel_id: p.parcel_id, operator_id: p.operator_id, opened_at: DB.nowIso(), initiator: "AI", status: "Open", channel: "Operator messaging adapter", request_text: `Automatic trace: ${p.parcel_id} is ${U.hm(d.hours)} late against its ${p.service_type} promise. Confirm last scan, location and expected collection time.`, closed_at: null, human_override: false, trigger_rule: "RULE_DELAY", ai_id: ai.ai_id, reply: null };
    DB.insert("Traces", tr);
    notify({ event_type: "Trace request", operator_id: p.operator_id, parcel_id: p.parcel_id, recipient_id: p.operator_id, channel: "Operator API", message: tr.request_text, dedupe: tr.trace_id + ":req" });
    return tr;
  }
  function traceReply(trace_id, text, actor) {
    const t = DB.get("Traces", trace_id); if (!t) throw new Error("Unknown trace");
    DB.patch("Traces", trace_id, { reply: text, replied_at: DB.nowIso(), status: "Reply received" });
    DB.appendAudit({ actor, role: "Operator system", operator_id: t.operator_id, action: "Trace reply recorded", entity_type: "Trace", entity_id: trace_id, reason: text.slice(0, 80) });
  }
  function override(kind, id, reason, actor) {
    // Officer overrides or stops an AI action (P5-15).
    if (kind === "trace") {
      const t = DB.get("Traces", id); DB.patch("Traces", id, { status: "Stopped by officer", human_override: true, override_reason: reason, override_by: actor, closed_at: DB.nowIso() });
      const a = DB.st.aiLog.find((x) => x.ai_id === t.ai_id); if (a) Object.assign(a, { overridden: true, override_by: actor, override_reason: reason, override_at: DB.nowIso() });
      DB.appendAudit({ actor, role: "MACRA officer", operator_id: t.operator_id, action: "Override AI trace", entity_type: "Trace", entity_id: id, reason });
    } else if (kind === "ai") {
      const a = DB.st.aiLog.find((x) => x.ai_id === id); Object.assign(a, { overridden: true, override_by: actor, override_reason: reason, override_at: DB.nowIso() });
      DB.appendAudit({ actor, role: "MACRA officer", operator_id: a.operator_id, action: "Override AI action", entity_type: a.entity_type, entity_id: a.entity_id, reason });
    }
    DB.save();
  }
  function alertAction(id, action, actor, extra = {}) {
    const a = DB.get("Alerts", id); if (!a) throw new Error("Unknown alert");
    const at = DB.nowIso(), f = {};
    if (action === "ack") Object.assign(f, { status: a.status === "Open" || a.status === "Escalated" ? "Acknowledged" : a.status, acknowledged_at: a.acknowledged_at || at, ack_by: actor });
    if (action === "assign") Object.assign(f, { status: "Assigned", owner_user_id: extra.to, acknowledged_at: a.acknowledged_at || at });
    if (action === "escalate") Object.assign(f, { status: "Escalated", escalation_level: (a.escalation_level || 0) + 1, owner_user_id: extra.to || "OFF002" });
    if (action === "resolve") Object.assign(f, { status: "Resolved", resolved_at: at, resolution: extra.note || "", acknowledged_at: a.acknowledged_at || at });
    DB.patch("Alerts", id, { ...f, ["last_action_" + action]: at, last_channel: extra.channel || "Command centre" });
    const hist = DB.st.misc.alertHist = DB.st.misc.alertHist || {};
    (hist[id] = hist[id] || []).push({ at, actor, action, channel: extra.channel || "Command centre", to: extra.to || "", note: extra.note || "" });
    DB.appendAudit({ actor, role: "MACRA officer", operator_id: a.operator_id, action: "Alert " + action + (extra.to ? " → " + extra.to : ""), entity_type: "Alert", entity_id: id, reason: (extra.channel || "Command centre") + (extra.note ? ": " + extra.note : "") });
    if (action === "assign" || action === "escalate") officerNotice({ ...a, ...f }, f.owner_user_id);
    DB.save(true);
  }

  // ---------- monitor (runs on load, on clock changes and every few seconds) ----------
  function initSeeds() {
    if (DB.st.misc.seeded) return;
    for (const a of DB.base.Alerts) DB.mark("A:" + a.alert_type + ":" + (a.parcel_id || a.complaint_id || a.operator_id));
    for (const t of DB.base.Traces) DB.mark("TRACE:" + t.parcel_id);
    for (const n of DB.base.Notifications) DB.mark("N:" + n.deduplication_key);
    for (const e of DB.base.Parcel_Events) DB.mark("I:" + e.idempotency_key);
    DB.st.licFail = { OP0005: true }; // dataset JOBLIC: OP0005 licensing interface timeout
    DB.st.misc.seeded = true; DB.save(true);
  }
  function scan() {
    initSeeds();
    const now = DB.now(), nowI = DB.nowIso(), evm = eventsBy();
    let changes = 0;
    for (const p of DB.all("Parcels")) {
      if (CLOSED.includes(p.current_status)) continue;
      const d = delay(p, now), evs = (evm.get(p.parcel_id) || []).sort((a, b) => a.occurred_at.localeCompare(b.occurred_at));
      const lastScan = evs[evs.length - 1];
      const base = [`Promise ${U.cat(p.promised_at)} (${p.service_type}, standard ${p.standard_id})`, `Last scan: ${lastScan ? lastScan.status + " " + U.cat(lastScan.occurred_at) + " in " + lastScan.district : "none"}`];
      if (d.state === "At risk") changes += !!raiseAlert({ alert_type: "AT_RISK", severity: "Medium", operator_id: p.operator_id, parcel_id: p.parcel_id, what: `${U.hm(-d.hours)} left before the promised time`, action: "Monitor; prompt operator to dispatch", rule_id: "RULE_NEAR", facts: base, notifyOfficer: false });
      if (d.state === "Minor delay") {
        changes += !!aiTrace(p, d);
        changes += !!raiseAlert({ alert_type: "MINOR_DELAY", severity: "Medium", operator_id: p.operator_id, parcel_id: p.parcel_id, what: `${U.hm(d.hours)} late; automatic trace started`, action: "No action unless the trace fails; you may override the AI trace", rule_id: "RULE_DELAY", facts: base, notifyOfficer: false });
      }
      if (d.state === "Serious delay") {
        const al = raiseAlert({ alert_type: "SERIOUS_DELAY", severity: "High", operator_id: p.operator_id, parcel_id: p.parcel_id, what: `${U.hm(d.hours)} late (serious: over ${DB.rv("RULE_DELAY")} h)`, action: "Officer to investigate, contact operator and decide next step", rule_id: "RULE_DELAY", facts: base, needs_human: true });
        if (al) { changes++; aiLog({ action: "Escalated serious delay to officer", rule_id: "RULE_DELAY", rule_version: DB.rule("RULE_DELAY").version, entity_type: "Parcel", entity_id: p.parcel_id, operator_id: p.operator_id, facts: base.concat([`${U.hm(d.hours)} late > ${DB.rv("RULE_DELAY")} h`]), outcome: "Alert " + al.alert_id + " sent to " + al.owner_user_id + " by email and app" }); }
      }
      const miss = missingSteps(p, evs);
      if (miss.length) changes += !!raiseAlert({ alert_type: "MISSING_SCAN", severity: "High", operator_id: p.operator_id, parcel_id: p.parcel_id, what: "Missing custody scan: " + miss.join(", "), action: "Trace and verify custody events", rule_id: "RULE_MISSING", facts: base });
      const unc = uncollectedHours(p, evs);
      if (unc > DB.rv("RULE_UNCOLLECTED")) changes += !!raiseAlert({ alert_type: "UNCOLLECTED", severity: "Medium", operator_id: p.operator_id, parcel_id: p.parcel_id, what: `At collection point for ${U.hm(unc)}`, action: "Operator to remind receiver; check collection point", rule_id: "RULE_UNCOLLECTED", facts: base });
    }
    // Operator-level checks: licences, fees, complaints, repeated failures
    for (const o of DB.all("Operators")) {
      const lic = licenceOf(o.operator_id);
      if (lic) {
        if (lic.licence_status === "Expired") changes += !!raiseAlert({ alert_type: "Licence expired", severity: "High", operator_id: o.operator_id, what: `${lic.licence_id} expired ${U.day(lic.valid_until)} (source: ${lic.authoritative_source})`, action: "Officer review against the licensing system before any action", rule_id: "RULE_RENEW" });
        if (lic.licence_status === "Suspended") changes += !!raiseAlert({ alert_type: "Licence suspended", severity: "Medium", operator_id: o.operator_id, what: `${lic.licence_id} suspended in the licensing system`, action: "Verify source evidence before regulatory action", rule_id: "RULE_RENEW" });
        const days = (Date.parse(lic.valid_until) - now) / (24 * H);
        if (lic.licence_status === "Active" && days >= 0 && days <= DB.rv("RULE_RENEW")) {
          if (!DB.seen("REN:" + lic.licence_id)) { DB.mark("REN:" + lic.licence_id); notify({ event_type: "Renewal reminder", operator_id: o.operator_id, recipient_id: o.operator_id, channel: "Email", message: `${lic.licence_id} expires ${U.day(lic.valid_until)} (${Math.ceil(days)} days). Submit renewal through the licensing interface.`, dedupe: "REN:" + lic.licence_id + ":" + U.day(lic.valid_until) }); changes++; }
        }
      }
      for (const f of feeRows().filter((x) => x.operator_id === o.operator_id && x.overdue)) {
        if (!DB.seen("FEE:" + f.assessment_id)) { DB.mark("FEE:" + f.assessment_id); notify({ event_type: "Fee overdue notice", operator_id: o.operator_id, recipient_id: o.operator_id, channel: "Email", message: `${f.assessment_id} (${f.period}) ${U.mwk(f.outstanding_mwk)} outstanding, due ${U.day(f.due_at)}. Ref ${f.external_reference}.`, dedupe: "FEE:" + f.assessment_id }); changes++; }
      }
      if (feeRows().some((x) => x.operator_id === o.operator_id && x.overdue)) changes += !!raiseAlert({ alert_type: "Fee overdue", severity: "High", operator_id: o.operator_id, what: "Regulatory fee assessment unpaid after due date", action: "Verify source evidence before regulatory action", rule_id: "RULE_LEVY" });
      for (const c of DB.all("Complaints").filter((c) => c.operator_id === o.operator_id && c.status !== "Closed" && c.response_due_at < nowI)) {
        if (!DB.seen("CESC:" + c.complaint_id)) {
          DB.mark("CESC:" + c.complaint_id);
          if (c.escalation_level !== "MACRA") { DB.patch("Complaints", c.complaint_id, { escalation_level: "MACRA" }); complaintHist(c.complaint_id, "System", "Escalated", `Response deadline ${U.cat(c.response_due_at)} passed`, "MACRA case system"); }
          changes++;
        }
      }
      if (DB.all("Complaints").some((c) => c.operator_id === o.operator_id && c.status !== "Closed" && c.response_due_at < nowI)) changes += !!raiseAlert({ alert_type: "Complaint overdue", severity: "Medium", operator_id: o.operator_id, what: "Complaint(s) past the response deadline", action: "Follow up with the operator; consider escalation", rule_id: "RULE_COMPLAINT" });
      const openV = DB.all("Alerts").filter((a) => a.operator_id === o.operator_id && !/Resolved|Closed/.test(a.status) && a.alert_type !== "Repeated failures").length;
      if (openV >= DB.rv("RULE_REPEAT")) changes += !!raiseAlert({ alert_type: "Repeated failures", severity: "High", operator_id: o.operator_id, what: `${openV} open violations for one operator`, action: "Consider inspection and corrective action", rule_id: "RULE_REPEAT", facts: [`Threshold ${DB.rv("RULE_REPEAT")} (RULE_REPEAT ${DB.rule("RULE_REPEAT").version})`] });
    }
    // Unacknowledged alerts escalate once per level (P5-02, P5-06)
    for (const a of DB.all("Alerts")) {
      if (a.status === "Open" && !a.acknowledged_at && a.acknowledgement_due_at && Date.parse(a.acknowledgement_due_at) < now && !DB.seen("ESC:" + a.alert_id)) {
        DB.mark("ESC:" + a.alert_id);
        const lvl = (a.escalation_level || 0) + 1;
        DB.patch("Alerts", a.alert_id, { status: "Escalated", escalation_level: lvl, owner_user_id: "OFF002", escalated_at: nowI });
        const hist = DB.st.misc.alertHist = DB.st.misc.alertHist || {};
        (hist[a.alert_id] = hist[a.alert_id] || []).push({ at: nowI, actor: "System", action: "escalate", channel: "Rule RULE_ACK", to: "OFF002", note: "Not acknowledged within " + DB.rv("RULE_ACK") + " h" });
        DB.appendAudit({ actor: "System", role: "Automated", operator_id: a.operator_id, action: "Escalate unacknowledged alert", entity_type: "Alert", entity_id: a.alert_id, reason: "RULE_ACK " + DB.rule("RULE_ACK").version });
        officerNotice({ ...a, escalation_level: lvl }, "OFF002");
        changes++;
      }
    }
    changes += retryPending();
    if (changes) DB.save();
    return changes;
  }

  // ---------- Layer 2 ingestion (P2-01) with validation shared by API and CSV (P3-03) ----------
  const PHONE = /^(\+?265|0)[1-9]\d{7,8}$|^TEST-PHONE-[A-Z0-9-]+$/;
  const WA = /^(\+?265|0)[1-9]\d{7,8}$|^TEST-WHATSAPP-[A-Z0-9-]+$/;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function validateParcel(r, ctx) {
    const errs = [];
    if (!r.parcel_id) errs.push(["REQUIRED_PARCEL_ID", "Parcel identifier is missing"]);
    if (!r.operator_id) errs.push(["REQUIRED_OPERATOR", "Operator is missing"]);
    if (ctx.operator_id && r.operator_id && r.operator_id !== ctx.operator_id) errs.push(["TENANT_MISMATCH", `Credentials for ${ctx.operator_id} cannot write ${r.operator_id} records`]);
    if (!["Standard", "Express"].includes(r.service_type)) errs.push(["UNKNOWN_SERVICE", `Service "${r.service_type || ""}" is not Standard or Express`]);
    const w = +r.chargeable_weight_kg;
    if (!(w > 0)) errs.push(["INVALID_WEIGHT", "Weight must be greater than 0 kg"]);
    if (!DISTRICTS.includes(r.origin_district)) errs.push(["INVALID_DISTRICT", "Origin district is not on the district list"]);
    if (!DISTRICTS.includes(r.destination_district)) errs.push(["INVALID_DISTRICT", "Destination district is not on the district list"]);
    if (!(+r.charge_mwk >= 0) || r.charge_mwk === "" || r.charge_mwk == null) errs.push(["INVALID_CHARGE", "Charge must be a number in MWK"]);
    if (!r.registered_at || isNaN(Date.parse(r.registered_at))) errs.push(["INVALID_TIMESTAMP", "Registration time is missing or invalid"]);
    if (ctx.requireContacts) {
      for (const who of ["sender", "receiver"]) {
        const c = r[who] || {};
        if (!c.name) errs.push(["REQUIRED_" + who.toUpperCase(), `${who} name is required`]);
        if (!PHONE.test(c.phone || "")) errs.push(["INVALID_PHONE", `${who} phone must be a Malawi number such as 0991234567 or +265991234567`]);
        if (c.email && !EMAIL.test(c.email)) errs.push(["INVALID_EMAIL", `${who} email is not valid`]);
        if (c.whatsapp && !WA.test(c.whatsapp)) errs.push(["INVALID_WHATSAPP", `${who} WhatsApp number is not valid`]);
        if (typeof c.consent !== "boolean") errs.push(["REQUIRED_CONSENT", `${who} alert consent (yes or no) is required`]);
        if (c.consent && c.channel === "Email" && !c.email) errs.push(["CHANNEL_MISSING", `${who} chose email alerts but gave no email`]);
        if (c.consent && c.channel === "WhatsApp" && !c.whatsapp) errs.push(["CHANNEL_MISSING", `${who} chose WhatsApp alerts but gave no WhatsApp number`]);
      }
    }
    return errs;
  }
  function ingestParcel(r, ctx) {
    // ctx: {actor, role, operator_id, source, key_id, requireContacts}
    const errs = validateParcel(r, ctx);
    if (errs.length) { rejectLog(r.parcel_id, ctx, errs); return { status: "rejected", errors: errs }; }
    const ik = r.parcel_id + ":Registered";
    if (DB.seen("I:" + ik) || DB.get("Parcels", r.parcel_id)) { DB.appendAudit({ actor: ctx.actor, role: ctx.role, operator_id: r.operator_id, action: "Duplicate submission acknowledged", entity_type: "Parcel", entity_id: r.parcel_id, reason: "Idempotency key " + ik }); return { status: "duplicate", parcel_id: r.parcel_id }; }
    DB.mark("I:" + ik);
    const std = standardFor(r.service_type, r.origin_district, r.destination_district, r.registered_at);
    const tar = tariffFor(r.operator_id, r.service_type, +r.chargeable_weight_kg, r.registered_at);
    let sc = null, rc = null;
    if (r.sender) { sc = addContact(r.sender, "Sender"); rc = addContact(r.receiver, "Receiver"); }
    const p = { parcel_id: r.parcel_id, operator_id: r.operator_id, agent_user_id: r.agent_user_id || null, branch_id: r.branch_id || null, service_type: r.service_type, origin_district: r.origin_district, destination_district: r.destination_district, registered_at: r.registered_at, actual_weight_kg: +(r.actual_weight_kg || r.chargeable_weight_kg), chargeable_weight_kg: +r.chargeable_weight_kg, pieces: +(r.pieces || 1), sender_contact_id: sc, receiver_contact_id: rc, tariff_id: tar ? tar.tariff_id : null, charge_mwk: +r.charge_mwk, standard_id: std ? std.standard_id : null, promised_at: std ? U.iso(Date.parse(r.registered_at) + std.target_hours * H) : null, current_status: "Registered", collected_at: null, collector_name: null, qr_value: "QR:" + r.parcel_id, proof_reference: null, captured_offline: !!r.captured_offline, synced_at: DB.nowIso(), sync_status: "Synced", test_case: "LIVE", collection_point: r.collection_point || null, collection_code: r.collection_code || null, source: ctx.source, source_record_id: r.source_record_id || null, schema_version: "v1" };
    DB.insert("Parcels", p);
    if (r.sender) {
      for (const [who, cid] of [["sender", sc], ["receiver", rc]]) DB.insert("Consents", { consent_id: DB.nextId("Consents", "CNS"), contact_id: cid, parcel_id: p.parcel_id, consented: !!r[who].consent, purpose: "Service updates", preferred_channel: r[who].channel || "SMS", recorded_at: r.registered_at, withdrawn_at: null });
    }
    const regEv = insertEvent({ parcel_id: p.parcel_id, operator_id: p.operator_id, status: "Registered", occurred_at: r.registered_at, user_id: r.agent_user_id || null, district: r.origin_district, source: ctx.source, idempotency_key: ik, branch_id: r.branch_id || null, scan: r.qr_value ? "QR label issued" : null });
    if (r.sender) scanNotice(p, regEv);
    const t = tariffCheck(p);
    if (t.mismatch) {
      DB.insert("Exceptions", { exception_id: DB.nextId("Exceptions", "EX"), operator_id: p.operator_id, parcel_id: p.parcel_id, exception_type: "Tariff mismatch", variance: t.variance, unit: "MWK", status: "Open", owner_user_id: "OFF001", detected_at: DB.nowIso(), rule_id: "RULE_TARIFF", reason: t.reason });
      raiseAlert({ alert_type: "Tariff mismatch", severity: "Medium", operator_id: p.operator_id, parcel_id: p.parcel_id, what: t.reason, action: "Verify the charge with the operator; record outcome", rule_id: "RULE_TARIFF", facts: [`Tariff ${t.tariff ? t.tariff.tariff_id + " v" + t.tariff.version + " effective " + U.day(t.tariff.effective_from) : "none"}`, `Weight ${p.chargeable_weight_kg} kg, ${p.service_type}`] });
    }
    DB.appendAudit({ actor: ctx.actor, role: ctx.role, operator_id: p.operator_id, action: "Parcel ingested", entity_type: "Parcel", entity_id: p.parcel_id, reason: ctx.source + (ctx.key_id ? " key " + ctx.key_id : "") });
    return { status: "created", parcel_id: p.parcel_id, promised_at: p.promised_at, tariff: t };
  }
  function addContact(c, role) {
    const id = DB.nextId("Contacts", "CON");
    DB.insert("Contacts", { contact_id: id, name: c.name, phone_token: c.phone, email: c.email || null, whatsapp_token: c.whatsapp || null, address: c.address || null, role });
    return id;
  }
  function insertEvent(e) {
    const row = { event_id: DB.nextId("Parcel_Events", "EV"), parcel_id: e.parcel_id, operator_id: e.operator_id, status: e.status, occurred_at: e.occurred_at, user_id: e.user_id || null, district: e.district || null, collector_name: e.collector_name || null, reason: e.reason || null, source: e.source || "DPCRIS", received_at: DB.nowIso(), idempotency_key: e.idempotency_key, correction_of: e.correction_of || null, proof: e.proof || null, out_of_order: !!e.out_of_order, branch_id: e.branch_id || null, scan: e.scan || null };
    DB.insert("Parcel_Events", row);
    return row;
  }
  function ingestEvent(e, ctx) {
    const errs = [];
    const p = DB.get("Parcels", e.parcel_id);
    if (!p) errs.push(["UNKNOWN_PARCEL", "No parcel " + (e.parcel_id || "(blank)")]);
    else if (ctx.operator_id && p.operator_id !== ctx.operator_id) errs.push(["TENANT_MISMATCH", `Credentials for ${ctx.operator_id} cannot update ${p.operator_id} parcels`]);
    if (!STATUSES.includes(e.status)) errs.push(["UNKNOWN_STATUS", "Status must be one of: " + STATUSES.join(", ")]);
    if (e.status === "Collected" && !e.collector_name) errs.push(["REQUIRED_COLLECTOR", "Collector's name is required"]);
    if (EXC.includes(e.status) && !e.reason) errs.push(["REQUIRED_REASON", "A reason is required for " + e.status]);
    if (!e.occurred_at || isNaN(Date.parse(e.occurred_at))) errs.push(["INVALID_TIMESTAMP", "Event time is missing or invalid"]);
    if (errs.length) { rejectLog(e.parcel_id, ctx, errs); return { status: "rejected", errors: errs }; }
    const ik = e.idempotency_key || `${e.parcel_id}:${e.status}`;
    if (DB.seen("I:" + ik)) return { status: "duplicate", idempotency_key: ik };
    DB.mark("I:" + ik);
    const evs = events(p.parcel_id);
    const last = evs[evs.length - 1];
    const ooo = last && e.occurred_at < last.occurred_at;
    const evRow = insertEvent({ ...e, operator_id: p.operator_id, source: ctx.source, idempotency_key: ik, out_of_order: ooo });
    // Current status = latest event by time (late-arriving offline events keep the right order).
    const all = events(p.parcel_id).filter((x) => !x.superseded);
    const cur = all[all.length - 1];
    const f = { current_status: cur.status };
    if (e.status === "Collected") Object.assign(f, { collected_at: e.occurred_at, collector_name: e.collector_name, proof_reference: e.proof || null });
    DB.patch("Parcels", p.parcel_id, f);
    if (ooo) DB.appendAudit({ actor: ctx.actor, role: ctx.role, operator_id: p.operator_id, action: "Out-of-order event accepted and re-ordered", entity_type: "Parcel", entity_id: p.parcel_id, reason: e.status + " at " + e.occurred_at });
    if (e.status === "Arrived at collection point" || e.status === "Collected") {
      DB.st.events.push({ event_id: "EVT" + DB.st.events.length, type: "parcel." + e.status, entity: p.parcel_id, at: DB.nowIso(), to: ["Layer 4", "Layer 5"] });
      parcelNotice({ ...p, ...f }, e.status);
      scanNotice({ ...p, ...f }, evRow, true);
    } else if (!e.correction_of) scanNotice({ ...p, ...f }, evRow);
    // A scan closes any open AI trace for the parcel and records the outcome.
    for (const t of DB.all("Traces").filter((t) => t.parcel_id === p.parcel_id && t.status === "Open")) DB.patch("Traces", t.trace_id, { status: "Closed by scan", closed_at: DB.nowIso(), reply: (t.reply ? t.reply + " · " : "") + `Scan received: ${e.status} ${U.cat(e.occurred_at)}` });
    DB.appendAudit({ actor: ctx.actor, role: ctx.role, operator_id: p.operator_id, action: "Status event: " + e.status, entity_type: "Parcel", entity_id: p.parcel_id, reason: ctx.source });
    return { status: "created", parcel_id: p.parcel_id, current_status: f.current_status, out_of_order: ooo };
  }
  function rejectLog(ref, ctx, errs) {
    const r = DB.st.misc.rejects = DB.st.misc.rejects || [];
    r.push({ at: DB.nowIso(), ref: ref || "(blank)", operator_id: ctx.operator_id || null, source: ctx.source, errors: errs });
    DB.appendAudit({ actor: ctx.actor, role: ctx.role, operator_id: ctx.operator_id, action: "Record rejected", entity_type: "Parcel", entity_id: ref || "", outcome: "Rejected", reason: errs.map((e) => e[0]).join(", ") });
  }

  // ---------- Layer 3: operator formats, keys, rate limits (P3-01..14) ----------
  const FORMAT_A = { label: "Format A · JSON API (existing operator system A)", map: (r) => ({ parcel_id: r.consignment_no, operator_id: r.operator_code, registered_at: r.booking_timestamp, chargeable_weight_kg: r.weight_kg, actual_weight_kg: r.weight_kg, service_type: r.service_name, origin_district: r.origin, destination_district: r.destination, charge_mwk: r.charge_mwk, source_status: r.delivery_status, source_record_id: r.source_row_id }) };
  const FORMAT_B = { label: "Format B · CSV upload (existing operator system B)", map: (r) => ({ parcel_id: r.waybill, operator_id: r.tenant_ref, registered_at: r.created_at, chargeable_weight_kg: r.mass_grams === "" || r.mass_grams == null ? "" : +r.mass_grams / 1000, actual_weight_kg: +r.mass_grams / 1000, service_type: { STD: "Standard", EXP: "Express" }[r.product_code] || r.product_code, origin_district: r.from_district, destination_district: r.to_district, charge_mwk: r.amount_paid, source_status: r.state, source_record_id: r.source_row_id }) };
  function issueKey(opid, actor) {
    const secret = "dpk_" + opid.toLowerCase() + "_" + U.token(20);
    const k = { key_id: "KEY" + String(DB.st.keys.length + 1).padStart(3, "0"), operator_id: opid, prefix: secret.slice(0, 12), hash: U.sha256(secret), status: "Active", created_at: DB.nowIso(), created_by: actor };
    DB.st.keys.push(k);
    DB.appendAudit({ actor, role: "Operator administrator", operator_id: opid, action: "API key issued", entity_type: "API key", entity_id: k.key_id });
    DB.save(true);
    return { ...k, secret };
  }
  function revokeKey(key_id, actor) {
    const k = DB.st.keys.find((x) => x.key_id === key_id); k.status = "Revoked"; k.revoked_at = DB.nowIso();
    DB.appendAudit({ actor, role: "Operator administrator", operator_id: k.operator_id, action: "API key revoked", entity_type: "API key", entity_id: key_id }); DB.save(true);
  }
  function auth(secret) {
    if (!secret) return { error: [401, "MISSING_KEY", "Send the operator API key in the X-API-Key header"] };
    const h = U.sha256(secret); const k = DB.st.keys.find((x) => x.hash === h);
    if (!k) return { error: [401, "INVALID_KEY", "API key not recognised"] };
    if (k.status !== "Active") return { error: [401, "KEY_REVOKED", "API key " + k.key_id + " was revoked"] };
    const min = Math.floor(Date.now() / 60000), b = DB.st.rate[k.key_id] || { min, n: 0 };
    if (b.min !== min) { b.min = min; b.n = 0; }
    b.n++; DB.st.rate[k.key_id] = b;
    if (b.n > DB.rv("RULE_RATE")) return { error: [429, "RATE_LIMITED", `More than ${DB.rv("RULE_RATE")} calls a minute for ${k.key_id}`] };
    return { key: k };
  }
  function api(method, path, body, secret) {
    // In-browser stand-in for the versioned REST API (/v1). Same validation as CSV import.
    const a = auth(secret); if (a.error) { DB.save(); return { http: a.error[0], error: a.error[1], message: a.error[2] }; }
    const k = a.key, ctx = { actor: k.key_id, role: "Operator system", operator_id: k.operator_id, source: "Operator API " + k.key_id, key_id: k.key_id };
    feedSeen(k.operator_id, path);
    let m;
    if (method === "POST" && path === "/v1/parcels") {
      const recs = Array.isArray(body) ? body : [body];
      const res = recs.map((r) => { const x = r.consignment_no !== undefined ? FORMAT_A.map(r) : r.waybill !== undefined ? FORMAT_B.map(r) : r; return { ref: x.parcel_id || null, ...ingestParcel(x, ctx) }; });
      job(k.operator_id, "Operator API", recs.length, res.filter((r) => r.status !== "rejected").length, res.filter((r) => r.status === "rejected").length);
      return { http: res.some((r) => r.status === "rejected") ? 207 : 200, results: res };
    }
    if (method === "POST" && (m = path.match(/^\/v1\/parcels\/([^/]+)\/events$/))) { const r = ingestEvent({ ...body, parcel_id: decodeURIComponent(m[1]) }, ctx); return { http: r.status === "rejected" ? 422 : 200, ...r }; }
    if (method === "GET" && (m = path.match(/^\/v1\/parcels\/([^/]+)$/))) {
      const p = DB.get("Parcels", decodeURIComponent(m[1]));
      if (!p || p.operator_id !== k.operator_id) { DB.appendAudit({ actor: k.key_id, role: "Operator system", operator_id: k.operator_id, action: "Read parcel", entity_type: "Parcel", entity_id: m[1], outcome: "Denied", reason: p ? "TENANT_MISMATCH" : "NOT_FOUND" }); return { http: 404, error: "NOT_FOUND", message: "No such parcel for this operator" }; }
      return { http: 200, parcel: publicParcel(p), events: events(p.parcel_id).map((e) => ({ status: e.status, occurred_at: e.occurred_at, district: e.district })) };
    }
    if (method === "POST" && (m = path.match(/^\/v1\/traces\/([^/]+)\/reply$/))) { const t = DB.get("Traces", m[1]); if (!t || t.operator_id !== k.operator_id) return { http: 404, error: "NOT_FOUND" }; traceReply(m[1], body.text || "", k.key_id); return { http: 200, trace_id: m[1], status: "Reply received" }; }
    if (method === "POST" && (m = path.match(/^\/v1\/complaints\/([^/]+)\/responses$/))) { const c = DB.get("Complaints", m[1]); if (!c || c.operator_id !== k.operator_id) return { http: 404, error: "NOT_FOUND" }; complaintAct(m[1], "respond", { actor: k.key_id, role: "Operator system", text: body.text || "" }); return { http: 200, complaint_id: m[1], status: DB.get("Complaints", m[1]).status }; }
    if (method === "POST" && path === "/v1/declarations") { const r = importDeclarations([body], ctx); return { http: r.rejected.length ? 422 : 200, ...r }; }
    return { http: 404, error: "NO_ROUTE", message: method + " " + path + " is not part of API v1" };
  }
  function publicParcel(p) { const { collection_code, ...rest } = p; return rest; }
  function feedSeen(opid, what) { DB.st.feeds[opid] = { ...(DB.st.feeds[opid] || {}), last: DB.nowIso(), what }; }
  function job(opid, type, n, ok, bad, fmt) {
    const id = "JOB" + String(DB.all("Integration_Jobs").length + 1).padStart(4, "0");
    DB.insert("Integration_Jobs", { job_id: id, operator_id: opid, interface_type: type, source_format: fmt || type, schema_version: "v1", started_at: DB.nowIso(), submitted_count: n, accepted_count: ok, rejected_count: bad, status: bad && !ok ? "Failed" : bad ? "Partly accepted" : "Succeeded", error_code: bad ? "VALIDATION" : null });
    return id;
  }
  function importRows(rows, fmt, ctx) {
    const res = rows.map((r) => ({ ref: r.consignment_no || r.waybill || r.parcel_id || null, ...ingestParcel(fmt.map(r), ctx) }));
    job(ctx.operator_id, "CSV import", rows.length, res.filter((r) => r.status !== "rejected").length, res.filter((r) => r.status === "rejected").length, fmt.label.split(" · ")[0]);
    feedSeen(ctx.operator_id, "CSV");
    return res;
  }

  // ---------- financial imports (P3-14) ----------
  function importDeclarations(rows, ctx) {
    const acc = [], rej = [];
    for (const r of rows) {
      const e = [];
      if (ctx.operator_id && r.operator_id !== ctx.operator_id) e.push(["TENANT_MISMATCH", "Operator does not match credentials"]);
      if (!/^\d{4}-\d{2}$/.test(r.period || "")) e.push(["INVALID_PERIOD", "Period must be YYYY-MM"]);
      if (!(+r.declared_parcels >= 0) || r.declared_parcels === "") e.push(["INVALID_COUNT", "Declared parcels must be 0 or more"]);
      if (!(+r.declared_revenue_mwk >= 0) || r.declared_revenue_mwk === "") e.push(["INVALID_AMOUNT", "Declared revenue must be 0 or more"]);
      if (DB.all("Revenue_Declarations").some((d) => d.operator_id === r.operator_id && d.period === r.period)) e.push(["DUPLICATE_DECLARATION", "A return for this operator and period already exists"]);
      if (e.length) { rej.push({ ref: r.operator_id + " " + r.period, errors: e }); continue; }
      const id = DB.nextId("Revenue_Declarations", "DEC");
      DB.insert("Revenue_Declarations", { declaration_id: id, operator_id: r.operator_id, period: r.period, declared_parcels: +r.declared_parcels, declared_revenue_mwk: +r.declared_revenue_mwk, submitted_at: DB.nowIso(), source: ctx.source || "Validated import" });
      acc.push(id);
    }
    DB.appendAudit({ actor: ctx.actor, role: ctx.role, operator_id: ctx.operator_id, action: "Revenue declarations imported", entity_type: "Import", entity_id: acc.join(" "), outcome: rej.length ? "Partial" : "Success", reason: rej.length + " rejected" });
    return { accepted: acc, rejected: rej };
  }
  function importPayments(rows, ctx) {
    const acc = [], rej = [];
    for (const r of rows) {
      const e = []; const a = DB.get("Fee_Assessments", r.assessment_id);
      if (!a) e.push(["UNKNOWN_ASSESSMENT", "No assessment " + (r.assessment_id || "(blank)")]);
      else if (a.operator_id !== r.operator_id) e.push(["TENANT_MISMATCH", "Assessment belongs to another operator"]);
      if (!(+r.amount_mwk > 0)) e.push(["INVALID_AMOUNT", "Amount must be greater than 0"]);
      if (!r.receipt_reference) e.push(["REQUIRED_RECEIPT", "Receipt reference is required"]);
      else if (DB.all("Fee_Payments").some((p) => p.receipt_reference === r.receipt_reference)) e.push(["DUPLICATE_RECEIPT", "Receipt already recorded (replay ignored)"]);
      if (e.length) { rej.push({ ref: r.receipt_reference || r.assessment_id, errors: e }); continue; }
      const id = DB.nextId("Fee_Payments", "PAY");
      DB.insert("Fee_Payments", { payment_id: id, assessment_id: r.assessment_id, operator_id: r.operator_id, paid_at: r.paid_at || DB.nowIso(), amount_mwk: +r.amount_mwk, currency: "MWK", receipt_reference: r.receipt_reference, source: ctx.source || "Authorised financial import" });
      acc.push(id);
    }
    DB.appendAudit({ actor: ctx.actor, role: ctx.role, action: "Fee payments imported", entity_type: "Import", entity_id: acc.join(" "), outcome: rej.length ? "Partial" : "Success", reason: rej.length + " rejected" });
    return { accepted: acc, rejected: rej };
  }

  // ---------- mock MACRA licensing system and connector (P2-17, P3-13) ----------
  function mockLic() {
    const s = DB.st;
    if (!s.misc.mock) {
      s.misc.mock = { version: 1, licences: DB.base.Licences.map((l) => ({ licence_id: l.licence_id, source_operator_id: l.source_operator_id, licence_category: l.licence_category, valid_from: l.valid_from, valid_until: l.valid_until, licence_status: l.licence_status === "Unverified" ? "Active" : l.licence_status, renewal_status: l.renewal_status === "Unverified" ? "Not due" : l.renewal_status, conditions: l.conditions, rev: 1 })), renewals: DB.base.Renewals.map((r) => ({ ...r })), log: [] };
    }
    return s.misc.mock;
  }
  function mockEdit(licence_id, fields, actor) {
    const m = mockLic(), l = m.licences.find((x) => x.licence_id === licence_id);
    Object.assign(l, fields); l.rev++; m.version++;
    m.log.push({ at: DB.nowIso(), licence_id, fields, actor });
    DB.save(true);
  }
  function licSync(actor) {
    const m = mockLic(), at = DB.nowIso(), res = [];
    for (const ext of m.licences) {
      const snap = DB.all("Licences").find((l) => l.licence_id === ext.licence_id);
      const opid = snap.operator_id;
      if (DB.st.licOutage || (DB.st.licFail || {})[opid]) {
        DB.patch("Licences", snap.licence_id, { data_freshness: "Stale - interface failure", verification: "Unverified", failed_at: at });
        res.push({ licence_id: ext.licence_id, operator_id: opid, result: "Failed", note: "SIMULATED_TIMEOUT · last good data kept; marked unverified (not proof of unlicensed operation)" });
        continue;
      }
      const changed = snap.src_rev !== ext.rev || snap.licence_status !== ext.licence_status || snap.valid_until !== ext.valid_until || snap.renewal_status !== ext.renewal_status;
      DB.patch("Licences", snap.licence_id, { licence_status: ext.licence_status, renewal_status: ext.renewal_status, valid_until: ext.valid_until, valid_from: ext.valid_from, licence_category: ext.licence_category, conditions: ext.conditions, last_successful_sync: at, data_freshness: "Current", verification: "Verified", src_rev: ext.rev });
      res.push({ licence_id: ext.licence_id, operator_id: opid, result: changed ? "Updated" : "No change (replay safe)" });
    }
    DB.st.sync.lastLicSync = at;
    const failed = res.filter((r) => r.result === "Failed").length;
    DB.insert("Integration_Jobs", { job_id: "JOBLIC" + String(DB.all("Integration_Jobs").length + 1).padStart(3, "0"), operator_id: "ALL", interface_type: "Licensing", source_format: "Mock licensing JSON", schema_version: "v1", started_at: at, submitted_count: res.length, accepted_count: res.length - failed, rejected_count: failed, status: failed ? (failed === res.length ? "Failed" : "Partly failed") : "Succeeded", error_code: failed ? "SIMULATED_TIMEOUT" : null });
    for (const r of res.filter((r) => r.result === "Failed")) raiseAlert({ alert_type: "Licensing sync failure", severity: "High", operator_id: r.operator_id, what: "Licensing interface did not answer; snapshot is stale and unverified", action: "Verify source evidence before regulatory action", rule_id: "RULE_RENEW" });
    DB.appendAudit({ actor, role: "MACRA officer", action: "Licensing sync", entity_type: "Interface", entity_id: "Mock licensing system v" + m.version, outcome: failed ? "Partial" : "Success", reason: res.map((r) => r.licence_id + ":" + r.result.split(" ")[0]).join(" ") });
    return res;
  }

  // ---------- complaints and satisfaction (P2-22, P4-13, P4-14) ----------
  function complaintHist(id, actor, action, details, channel) {
    DB.insert("Complaint_History", { history_id: DB.nextId("Complaint_History", "HIS"), complaint_id: id, action_at: DB.nowIso(), actor, action, details, response_channel: channel || null });
  }
  const C_ALLOWED = { respond: ["Operator system"], assign: ["MACRA officer", "MACRA administrator"], escalate: ["MACRA officer", "MACRA administrator", "Customer"], resolve: ["MACRA officer", "MACRA administrator"], reopen: ["Customer", "MACRA officer"], note: ["MACRA officer", "MACRA administrator"] };
  function complaintNew(c, actor) {
    const id = DB.nextId("Complaints", "CMP"), at = DB.nowIso();
    const p = c.parcel_id ? DB.get("Parcels", c.parcel_id) : null;
    const row = { complaint_id: id, operator_id: p ? p.operator_id : c.operator_id, parcel_id: p ? p.parcel_id : null, contact_id: c.contact_id, category: c.category, received_at: at, response_due_at: U.iso(DB.now() + DB.rv("RULE_COMPLAINT") * H), status: "Open", assigned_officer: "OFF001", closed_at: null, resolution: null, escalation_level: "Operator", evidence_reference: (c.evidence || []).map((e) => e.sha256.slice(0, 16)).join(" ") || null, description: c.description, evidence: c.evidence || [] };
    DB.insert("Complaints", row);
    complaintHist(id, "Consumer", "Submitted", c.description || "Complaint recorded", "Consumer app");
    notify({ event_type: "Complaint acknowledgement", complaint_id: id, operator_id: row.operator_id, recipient_id: c.contact_id, channel: "In-app", message: `Complaint ${id} received. ${opName(row.operator_id)} must respond by ${U.cat(row.response_due_at)}.` });
    notify({ event_type: "Complaint forwarded", complaint_id: id, operator_id: row.operator_id, recipient_id: row.operator_id, channel: "Operator API", message: `New complaint ${id} (${c.category})${row.parcel_id ? " for parcel " + row.parcel_id : ""}. Respond via POST /v1/complaints/${id}/responses.` });
    DB.appendAudit({ actor, role: "Customer", operator_id: row.operator_id, action: "Complaint submitted", entity_type: "Complaint", entity_id: id });
    return row;
  }
  function complaintAct(id, action, o) {
    const c = DB.get("Complaints", id);
    if (!C_ALLOWED[action] || !C_ALLOWED[action].includes(o.role)) { DB.appendAudit({ actor: o.actor, role: o.role, operator_id: c.operator_id, action: "Complaint " + action, entity_type: "Complaint", entity_id: id, outcome: "Denied", reason: "Role not allowed" }); throw new Error(`${o.role} cannot ${action} a complaint`); }
    const f = {}, at = DB.nowIso();
    if (action === "respond") { if (c.status === "Closed") throw new Error("Case is closed"); f.status = "Investigating"; complaintHist(id, "Operator", "Responded", o.text, "Operator messaging adapter (API)"); }
    if (action === "assign") { f.assigned_officer = o.to; complaintHist(id, o.actor, "Assigned", "To " + o.to, "MACRA case system"); }
    if (action === "escalate") { f.escalation_level = "MACRA"; complaintHist(id, o.actor, "Escalated", o.text || "Escalated to MACRA", o.role === "Customer" ? "Consumer app" : "MACRA case system"); }
    if (action === "resolve") { f.status = "Closed"; f.closed_at = at; f.resolution = o.text; complaintHist(id, o.actor, "Closed", o.text, "MACRA case system"); }
    if (action === "reopen") { if (c.status !== "Closed") throw new Error("Only a closed case can be reopened"); f.status = "Open"; f.closed_at = null; f.reopened = (c.reopened || 0) + 1; f.response_due_at = U.iso(DB.now() + DB.rv("RULE_COMPLAINT") * H); DB.mark("CESC:" + id + ":r" + f.reopened); complaintHist(id, o.actor, "Reopened", o.text || "Reopened", o.role === "Customer" ? "Consumer app" : "MACRA case system"); }
    if (action === "note") complaintHist(id, o.actor, "Note", o.text, "MACRA case system");
    DB.patch("Complaints", id, f);
    if (["respond", "resolve", "reopen", "escalate"].includes(action) && c.contact_id) notify({ event_type: "Complaint update", complaint_id: id, operator_id: c.operator_id, recipient_id: c.contact_id, channel: "In-app", message: `Complaint ${id}: ${action === "respond" ? "the operator responded" : action === "resolve" ? "resolved: " + o.text : action === "reopen" ? "reopened" : "escalated to MACRA"}.`, dedupe: id + ":" + action + ":" + DB.all("Complaint_History").length });
    DB.appendAudit({ actor: o.actor, role: o.role, operator_id: c.operator_id, action: "Complaint " + action, entity_type: "Complaint", entity_id: id, reason: (o.text || o.to || "").slice(0, 80) });
    return DB.get("Complaints", id);
  }
  function rate(s) {
    const key = `SAT:${s.survey_type}:${s.complaint_id || s.parcel_id}:${s.contact_id}`;
    if (DB.seen(key) || DB.all("Satisfaction").some((x) => x.survey_type === s.survey_type && x.contact_id === s.contact_id && (s.survey_type === "Delivery" ? x.parcel_id === s.parcel_id : x.complaint_id === s.complaint_id))) return { status: "duplicate" };
    DB.mark(key);
    const row = { survey_id: DB.nextId("Satisfaction", "SUR"), operator_id: s.operator_id, parcel_id: s.parcel_id || null, complaint_id: s.complaint_id || null, contact_id: s.contact_id, survey_type: s.survey_type, submitted_at: DB.nowIso(), rating_1_to_5: +s.rating, feedback: s.feedback || "" };
    DB.insert("Satisfaction", row);
    return { status: "created", row };
  }
  function satisfaction(f = {}) {
    const rows = DB.all("Satisfaction").filter((s) => !f.operator || s.operator_id === f.operator);
    const by = (t) => { const r = rows.filter((s) => s.survey_type === t); return { n: r.length, mean: r.length ? r.reduce((a, b) => a + +b.rating_1_to_5, 0) / r.length : null }; };
    const deliveredCollected = DB.all("Parcels").filter((p) => p.current_status === "Collected" && (!f.operator || p.operator_id === f.operator)).length;
    const closed = DB.all("Complaints").filter((c) => c.status === "Closed" && (!f.operator || c.operator_id === f.operator)).length;
    const d = by("Delivery"), c = by("Complaint resolution");
    return { delivery: { ...d, rate: deliveredCollected ? d.n / deliveredCollected : null, base: deliveredCollected }, complaint: { ...c, rate: closed ? c.n / closed : null, base: closed } };
  }

  // ---------- consent and retention (P2-13, P4-11) ----------
  function setConsent(consent_id, on, actor, channel) {
    const c = DB.get("Consents", consent_id), at = DB.nowIso();
    DB.patch("Consents", consent_id, on ? { consented: true, withdrawn_at: null, recorded_at: at, preferred_channel: channel || c.preferred_channel } : { withdrawn_at: at });
    DB.appendAudit({ actor, role: "Customer", operator_id: null, action: on ? "Consent given" : "Consent withdrawn", entity_type: "Consent", entity_id: consent_id, reason: c.parcel_id + (channel ? " via " + channel : "") });
  }
  function runRetention(actor) {
    const days = DB.rv("RULE_RETENTION"), cut = DB.now() - days * 24 * H, done = [];
    const ps = DB.all("Parcels").filter((p) => CLOSED.includes(p.current_status) && Date.parse(p.collected_at || p.promised_at) < cut);
    for (const p of ps) for (const cid of [p.sender_contact_id, p.receiver_contact_id]) {
      const c = cid && DB.get("Contacts", cid); if (!c || c.anonymised) continue;
      // Keep the contact only if a newer open parcel still needs it.
      const busy = DB.all("Parcels").some((q) => (q.sender_contact_id === cid || q.receiver_contact_id === cid) && !CLOSED.includes(q.current_status));
      if (busy) continue;
      DB.patch("Contacts", cid, { name: "Anonymised " + U.sha256(cid).slice(0, 6), phone_token: null, email: null, whatsapp_token: null, address: null, anonymised: DB.nowIso() });
      done.push(cid);
    }
    DB.appendAudit({ actor, role: "MACRA administrator", action: "Retention job", entity_type: "Contacts", entity_id: done.length + " anonymised", reason: `Closed parcels older than ${days} days (RULE_RETENTION ${DB.rule("RULE_RETENTION").version})` });
    return { anonymised: done.length, parcels: ps.length, days };
  }

  // ---------- corrective actions (P5-12) ----------
  function correctiveRows() {
    return DB.all("Corrective_Actions").map((c) => {
      const b = onTimeRate(c.operator_id, c.baseline_period), r = onTimeRate(c.operator_id, c.review_period);
      const outcome = r == null || b == null ? "Awaiting data" : r > b + 1e-9 ? "Improved" : r < b - 1e-9 ? "Worse" : "No change";
      return { ...c, baseline_calc: b, review_calc: r, outcome };
    });
  }

  // ---------- unlicensed or expired-licence activity (desirable) ----------
  function licenceActivity() {
    const out = [];
    for (const l of DB.all("Licences")) {
      const ps = DB.all("Parcels").filter((p) => p.operator_id === l.operator_id && (l.licence_status === "Expired" ? p.registered_at > l.valid_until : l.licence_status === "Suspended" || l.verification === "Unverified" || /Stale/.test(l.data_freshness || "")));
      if (!ps.length || l.licence_status === "Active" && !/Stale/.test(l.data_freshness || "")) continue;
      out.push({ licence: l, parcels: ps, kind: /Stale/.test(l.data_freshness || "") || l.licence_status === "Unverified" ? "Data-quality warning (unverified)" : l.licence_status === "Expired" ? "Activity after licence expiry" : "Activity while suspended" });
    }
    return out;
  }

  // ---------- evidence pack (P5-13) ----------
  function evidence(pid, actor) {
    const p = DB.get("Parcels", pid);
    const pack = {
      generated_at: DB.nowIso(), generated_by: actor, dataset: "MACRA DPCRIS dummy dataset v1 (synthetic)",
      parcel: publicParcel(p), route: { origin: p.origin_district, destination: p.destination_district, collection_point: collectionPoint(p) },
      tariff_check: (({ tariff, ...x }) => ({ ...x, tariff_id: tariff && tariff.tariff_id, tariff_version: tariff && tariff.version }))(tariffCheck(p)),
      delivery: delay(p), risk: parcelRisk(p),
      events: events(pid), notifications: DB.all("Notifications").filter((n) => n.parcel_id === pid).map((n) => ({ ...n, attempts: DB.all("Delivery_Attempts").filter((a) => a.notification_id === n.notification_id) })),
      alerts: DB.all("Alerts").filter((a) => a.parcel_id === pid).map((a) => ({ ...a, history: (DB.st.misc.alertHist || {})[a.alert_id] || [] })),
      traces: DB.all("Traces").filter((t) => t.parcel_id === pid), ai_actions: DB.st.aiLog.filter((a) => a.entity_id === pid),
      complaints: DB.all("Complaints").filter((c) => c.parcel_id === pid).map((c) => ({ ...c, history: DB.all("Complaint_History").filter((h) => h.complaint_id === c.complaint_id) })),
      audit: DB.st.audit.filter((a) => a.entity_id === pid),
    };
    pack.fingerprint_sha256 = U.sha256(JSON.stringify(pack));
    DB.appendAudit({ actor, role: "MACRA officer", operator_id: p.operator_id, action: "Evidence exported", entity_type: "Parcel", entity_id: pid, reason: "SHA-256 " + pack.fingerprint_sha256.slice(0, 16) });
    return pack;
  }

  // ---------- access control (P2-03, P2-04) ----------
  const ROLE_CAN = {
    "MACRA administrator": ["read:all", "config", "officer", "export", "users"],
    "MACRA officer": ["read:all", "officer", "export"],
    "Operator administrator": ["read:own", "opadmin", "keys", "agents"],
    "Operator agent": ["read:own-agent", "capture"],
    Customer: ["read:self"],
  };
  const can = (role, perm) => (ROLE_CAN[role] || []).includes(perm);
  function canRead(user, p) {
    if (!user) return false;
    if (can(user.role, "read:all")) return true;
    if (user.role === "Operator administrator") return p.operator_id === user.operator_id;
    if (user.role === "Operator agent") return p.operator_id === user.operator_id;
    if (user.role === "Customer") { const ids = user.contact_ids || [user.contact_id]; return ids.includes(p.sender_contact_id) || ids.includes(p.receiver_contact_id); }
    return false;
  }
  function readParcel(user, pid, via) {
    const p = DB.get("Parcels", pid);
    const ok = p && canRead(user, p);
    DB.appendAudit({ actor: user ? user.user_id || user.contact_id : "anonymous", role: user ? user.role : "", operator_id: p ? p.operator_id : null, action: "Read parcel" + (via ? " (" + via + ")" : ""), entity_type: "Parcel", entity_id: pid, outcome: ok ? "Allowed" : "Denied", reason: ok ? "" : p ? "TENANT_MISMATCH" : "NOT_FOUND" });
    return ok ? p : null;
  }
  function runAccessTests() {
    const rows = [];
    const user = (id) => DB.get("Users", id);
    for (const t of DB.base.Access_Tests) {
      let actor = user(t.actor_id);
      if (!actor && t.actor_id.startsWith("CON")) actor = { role: "Customer", contact_id: t.actor_id, user_id: t.actor_id };
      const target = DB.all("Parcels").find((p) => p.operator_id === t.requested_operator_id && (actor.role !== "Customer" || true));
      const got = readParcel(actor, target.parcel_id, "access test " + t.test_id);
      rows.push({ id: t.test_id, actor: t.actor_id + " (" + actor.role + ")", request: `${t.requested_action}: ${target.parcel_id} of ${t.requested_operator_id}`, expected: t.expected_result, actual: got ? "Allowed" : "Denied" });
    }
    // BAD004 cross-operator write through the ingest route
    const r = ingestEvent({ parcel_id: "P0002", status: "In transit", occurred_at: DB.nowIso(), user_id: "USR0001" }, { actor: "USR0001", role: "Operator agent", operator_id: "OP0001", source: "access test BAD004" });
    rows.push({ id: "BAD004", actor: "USR0001 (Operator agent, OP0001)", request: "Write status event to P0002 of OP0002", expected: "Deny TENANT_MISMATCH", actual: r.status === "rejected" ? "Deny " + r.errors[0][0] : "Allowed" });
    return rows;
  }

  return { unitName, scanNotice, LIFE, EXC, CLOSED, STATUSES, DISTRICTS, REGION, regionOf, alertLabel, OFFICERS, op, opName, licenceOf, contact, events, consentFor, branch, collectionPoint, tariffFor, tariffCheck, standardFor, delay, missingSteps, uncollectedHours, parcelRisk, operatorRisk, feeRows, revenueRows, filterParcels, kpis, kpiByOperator, onTimeRate, referenceCheck, consentOk, notify, retryPending, parcelNotice, raiseAlert, aiLog, aiTrace, traceReply, override, alertAction, scan, validateParcel, ingestParcel, ingestEvent, FORMAT_A, FORMAT_B, issueKey, revokeKey, api, importRows, importDeclarations, importPayments, job, mockLic, mockEdit, licSync, complaintNew, complaintAct, complaintHist, rate, satisfaction, setConsent, runRetention, correctiveRows, licenceActivity, evidence, can, canRead, readParcel, runAccessTests, publicParcel, feedSeen };
})();
