/* DPCRIS prototype · Grand Final scenario, requirements matrix (ToR traceability) and guides. */
"use strict";
(() => {
  const { esc } = U; const { PAGES, ACT, toast, render, table } = UI;
  const added = (t) => { const k = DB.PK[t], ids = new Set((DB.st.add[t] || []).map((r) => r[k])); return DB.all(t).filter((r) => ids.has(r[k])); };
  const audit = (re) => DB.st.audit.some((a) => re.test(a.action + " " + (a.reason || "")) && !/^MACRA dataset/.test(a.source || ""));
  const hist = () => Object.values(DB.st.misc.alertHist || {}).flat();

  // ---------- Grand Final scenario (ToR, 14 steps). Each step has links and a live check. ----------
  const GF = [
    { n: 1, l: "1, 2", t: "An agent registers a parcel offline in the field app and generates a parcel ID and label.",
      how: ["Open the field app and sign in as an agent (first sign-in sets a 6-digit PIN).", "Switch the phone to Offline, then register a parcel. The app checks every field and shows the tariff from its offline copy.", "Show the QR label. The record waits in the encrypted outbox."],
      go: [["#/capture", "Field app"]], ok: () => added("Parcels").some((p) => /^F/.test(p.parcel_id)) || Object.keys(localStorage).some((k) => k.startsWith("dpcris2-dev-") && /"meta":\[\{/.test(localStorage.getItem(k) || "")) },
    { n: 2, l: "1, 2, 5", t: "The field app reconnects. The record syncs once and appears in the MACRA dashboard.",
      how: ["Switch back Online. Sync runs on its own (or press Sync now). Press Replay to send the same record again: it is accepted once only.", "Open the command centre or the parcel evidence page and find the new F… parcel."],
      go: [["#/capture/sync", "Sync screen"], ["#/command", "Command centre"]], ok: () => added("Parcels").some((p) => /^F/.test(p.parcel_id)) },
    { n: 3, l: "3, 2", t: "Two existing operator systems submit records in different formats. Both are validated and mapped to the same schema.",
      how: ["On Parcel movement, run onboarding for System A (JSON API, OP0001) and System B (CSV, OP0002).", "Send each sample. Run the mapping consistency check: both formats give the same DPCRIS record. Run BAD001 to BAD005: each is rejected with a reason."],
      go: [["#/movement", "Parcel movement and integration"]], ok: () => ["OP0001", "OP0002"].every((o) => added("Integration_Jobs").some((j) => j.operator_id === o && j.accepted_count > 0)) },
    { n: 4, l: "2, 3, 4, 5", t: "Operator A marks the parcel as arrived at the collection point. Sender and receiver both get alerts.",
      how: ["In the field app (agent of Demo Operator A), scan the parcel and record Arrived at collection point.", "Open Message gateways: one notice to the sender and one to the receiver, on the channel each chose, plus in-app. A person without consent gets nothing."],
      go: [["#/capture/scan", "Scan"], ["#/messages", "Message gateways"]], ok: () => added("Notifications").filter((x) => /Arrived/.test(x.event_type)).length >= 2 },
    { n: 5, l: "4", t: "The receiver verifies their identity and asks the chatbot. It answers correctly, and refuses someone else's parcel.",
      how: ["Open the customer app. Sign in with the receiver's phone and the one-time code (shown as a simulated SMS).", "Ask \"Where is my parcel?\" in English or Chichewa, then ask about P0002 (someone else's parcel): it refuses."],
      go: [["#/customer", "Customer app"]], ok: () => (DB.st.misc.chatLog || []).some((c) => /Answered/.test(c.outcome)) && (DB.st.misc.chatLog || []).some((c) => /Refused/.test(c.outcome)) },
    { n: 6, l: "2, 5", t: "A second parcel runs about 2 hours late against a 10-hour standard. The AI starts a trace and logs it.",
      how: ["P0003 is Express (10-hour standard), due 11:00 CAT. Press +3h on the clock: it becomes 2 hours late, a minor delay.", "The engine sends an automatic trace to the operator and logs it under AI audit. You can override it."],
      go: [["#/command/parcel/P0003", "P0003 evidence"], ["#/intel", "AI audit log"]], ok: () => DB.st.aiLog.some((a) => a.entity_id === "P0003" && /trace/i.test(a.action)) },
    { n: 7, l: "5", t: "A third parcel is seriously delayed. The officer gets email and app alerts, acknowledges on the phone and assigns it. The command centre updates.",
      how: ["P0005 (7 hours late, missing scan) or P0002 (12 hours late) raises a serious-delay alert to the officer by email and in-app.", "Open the officer mobile app, acknowledge and assign the alert. Keep the command centre open in a second tab: it updates without reload."],
      go: [["#/officer", "Officer mobile app"], ["#/command", "Command centre"]], ok: () => hist().some((h) => h.channel === "Mobile app" && h.action === "ack") && hist().some((h) => h.action === "assign") },
    { n: 8, l: "5", t: "The officer records a corrective action. The dashboard shows before-and-after performance and a regional comparison.",
      how: ["In the command centre, record a corrective action for the operator.", "Corrective actions show baseline and review on-time rates (CA0002, CA0004, CA0006 improved in MACRA's data). Use Compare to set two districts against the 85% target."],
      go: [["#/command", "Command centre"]], ok: () => added("Corrective_Actions").length > 0 },
    { n: 9, l: "5", t: "The officer exports the evidence for one parcel.",
      how: ["Open a parcel's evidence page and export JSON or PDF. The pack carries a SHA-256 fingerprint and the export is audited."],
      go: [["#/command/parcel/P0005", "P0005 evidence"]], ok: () => audit(/Evidence exported/) },
    { n: 10, l: "2, 3, X", t: "Operator A cannot see Operator B's data. Show the audit log and walk through the Security Plan.",
      how: ["On Security plan, run the access tests (ACL001 to ACL003 and BAD004). Every cross-operator read and write is refused and logged.", "Verify the audit chain, then tamper with a copy to show it is detected."],
      go: [["#/security", "Security plan"], ["#/operator", "Operator admin"]], ok: () => DB.st.audit.some((a) => /access test/.test(a.action + " " + (a.reason || "")) && a.outcome === "Denied") },
    { n: 11, l: "2, 3, 5", t: "Sync licence, renewal and fee records from the mock licensing system. Show source authority, expiry reminders and a failed-interface warning.",
      how: ["On Operator authorisation, press Sync. LIC0003 shows expired, LIC0004 suspended, LIC0005 stale (unverified).", "Simulate an outage and sync again: stale-data warning and alert. Restore and replay: no duplicate."],
      go: [["#/authorise", "Operator authorisation"]], ok: () => audit(/Licensing sync/) },
    { n: 12, l: "2, 3, 5", t: "Reconcile parcel revenue, declared revenue and fees. Detect tariff and revenue exceptions and assign an officer review.",
      how: ["On Tariff submission and analysis, open revenue reconciliation: OP0002 under-declares 1 parcel and MWK 5,000. P0017 is overcharged and P0019 undercharged.", "Press Open case on an exception and assign it to an officer."],
      go: [["#/tariffs", "Tariffs and revenue"], ["#/intel", "Cases"]], ok: () => added("Cases").length > 0 },
    { n: 13, l: "2, 3, 4, 5", t: "Submit a complaint, get the operator's response, escalate to MACRA, resolve and capture feedback.",
      how: ["Customer app: submit a complaint. Operator admin: respond (the customer sees it). Customer: escalate to MACRA.", "MACRA officer resolves it on Regulatory intelligence. Customer rates the resolution. The shared history and metrics update."],
      go: [["#/customer", "Customer app"], ["#/operator", "Operator admin"], ["#/intel", "Regulatory intelligence"]], ok: () => added("Complaints").some((c) => /Resolved|Closed/.test(c.status)) },
    { n: 14, l: "2, 3, 4, 5", t: "Trigger renewal, fee and complaint notices and export an integrated report covering all eight areas.",
      how: ["Move the clock +1 day: renewal reminders, fee overdue notices and complaint escalations are sent once each.", "On Regulatory intelligence, export the integrated report (CSV)."],
      go: [["#/messages", "Message gateways"], ["#/intel", "Regulatory intelligence"]], ok: () => audit(/Integrated report exported/) },
  ];
  PAGES.demo = () => {
    const done = GF.filter((s) => { try { return s.ok(); } catch (e) { return false; } });
    return `<h1>Grand Final scenario</h1><p class="mut">MACRA's 14-step live demonstration (ToR, Grand Final Demonstration), run on MACRA's dummy dataset. Each step links to the screens to use and shows a live check of the system state. Open a second tab on the command centre to show live updates.</p>
      <div class="row"><b>${done.length} of 14 steps shown in this browser</b><span class="sp"></span><button class="btn" data-act="resetAll">Reset to MACRA's test pack</button></div>
      ${GF.map((s) => { let ok = false; try { ok = s.ok(); } catch (e) { /* not yet */ } return `<div class="card gf"><div class="row"><span class="b ${ok ? "ok" : ""}">${ok ? "✓ Shown" : "Step " + s.n}</span><b>${s.n}. ${esc(s.t)}</b><span class="sp"></span><span class="xs mut">Layers ${esc(s.l)}</span></div>
        <ol class="sm">${s.how.map((h) => `<li>${esc(h)}</li>`).join("")}</ol><div class="row">${s.go.map(([h, t]) => `<a class="btn s" href="${h}">${esc(t)}</a>`).join("")}</div></div>`; }).join("")}`;
  };

  // ---------- Requirements matrix: every ToR requirement mapped to a screen and its acceptance evidence ----------
  // Status: Met = demonstrable in this prototype; Partly = shown in simulation, production work still needed; Gap = not possible in a browser prototype.
  const R = [
    ["P1-01", "Secure agent login and idle lock", "capture", "Met", "Personal agent accounts tied to one operator; PIN stored as PBKDF2 hash; wrong PIN refused and logged; locks after RULE_IDLE minutes."],
    ["P1-02", "Parcel registration (minimum data set)", "capture/new", "Met", "Cannot save with a required field missing (shared validator with Layer 2)."],
    ["P1-03", "Contacts with consent", "capture/new", "Met", "Phone, email and WhatsApp for both parties, with separate yes/no consent stored on the record."],
    ["P1-04", "Origin and destination district", "capture/new", "Met", "Both required, picked from the fixed district list grouped by region."],
    ["P1-05", "Tariff display and charge", "capture/new", "Met", "Tariff from the Layer 2 table (cached for offline use); charge recorded; mismatch flagged."],
    ["P1-06", "Parcel ID and QR label", "capture", "Met", "Unique F-series ID and QR label, attached to the item at registration; scanning gives the same ID."],
    ["P1-07", "Scan to update", "capture/scan", "Met", "Camera (BarcodeDetector or jsQR), photo upload or typed ID. The label is scanned at every service unit; each scan records the unit and updates the sender, receiver and sending unit."],
    ["P1-08", "Status events", "capture/scan", "Met", "Registered, Dispatched, In transit, Arrived, Collected, in order."],
    ["P1-09", "Offline-first operation", "capture", "Met", "Register, scan and update with the network off (installable web app)."],
    ["P1-10", "Automatic sync", "capture/sync", "Met", "Ordered sync with back-off; replay accepted once only (idempotency keys)."],
    ["P1-11", "Sync status", "capture/sync", "Met", "Waiting, uploaded and failed shown per record."],
    ["P1-12", "Input checks", "capture/new", "Met", "Phone, email and required fields checked with clear messages."],
    ["P1-13", "Device data protection", "capture", "Partly", "Outbox encrypted with AES-256-GCM (key from PIN); disabled agents cannot sign in. Native secure storage needs the Android build."],
    ["P1-14", "My records", "capture/mine", "Met", "Search own recent parcels by ID or receiver name."],
    ["P1-15", "In-app help", "capture", "Met", "Help prompts on register, scan and update screens."],
    ["P1-16", "Custody exceptions and proof", "capture/scan", "Met", "Failed delivery, return, authorised cancellation, collection with code or ID proof."],
    ["P2-01", "Ingestion API", "api", "Met", "POST /v1/parcels and /v1/events; same record twice stores once."],
    ["P2-02", "Central data store", "api", "Partly", "Data dictionary and schema for every table; browser storage stands in for the server database."],
    ["P2-03", "Multi-tenant separation", "security", "Met", "ACL001 to ACL003 and BAD004 refused and logged."],
    ["P2-04", "Roles and access control", "security", "Met", "Five roles: MACRA administrator, MACRA officer, operator administrator, agent, customer."],
    ["P2-05", "Tariff rules", "tariffs", "Met", "Approved tariff table; wrong charge flagged (P0017 over, P0019 under)."],
    ["P2-06", "Service standards", "settings", "Met", "Standard 48h and Express 10h editable; new parcels use the new target."],
    ["P2-07", "Delivery-time tracking", "command", "Met", "On time, at risk, delayed with hours and minutes; moves with the clock."],
    ["P2-08", "Explainable risk score", "intel", "Met", "Parcel and operator scores list their reasons (RULE_SCORE weights)."],
    ["P2-09", "Event engine", "messages", "Met", "Arrival, collection, at risk, delay, uncollected, missing scan; each raised once."],
    ["P2-10", "Configuration without code", "settings", "Met", "Versioned rules changed by the MACRA administrator only."],
    ["P2-11", "Audit log", "security", "Met", "SHA-256 hash chain; tampering detected."],
    ["P2-12", "Security controls", "security", "Partly", "Controls and tests shown; TLS and encryption at rest depend on the production host."],
    ["P2-13", "Consent and retention", "customer/consent", "Met", "Withdraw consent: alerts stop (P0009, P0010). Retention job anonymises closed parcels."],
    ["P2-14", "Documented API", "api", "Met", "OpenAPI 3 download and try-it console."],
    ["P2-15", "Shared deployment", "movement", "Met", "Six operators' data in one platform with separation."],
    ["P2-16", "Load handling", "security", "Partly", "In-browser 10,000-record load test with no lost records; a server load test is still needed."],
    ["P2-17", "Licensing and renewal status", "authorise", "Met", "Source-linked snapshots; LIC0003 expired, LIC0004 suspended, LIC0005 stale."],
    ["P2-18", "Fee management", "authorise", "Met", "Paid and unpaid assessments reconciled (OP0003, OP0004 unpaid)."],
    ["P2-19", "Revenue assurance", "tariffs", "Met", "Revenue reconciliation matches MACRA's sheet 18 of 18; OP0002 under-declaration found."],
    ["P2-20", "Tariff versioning", "tariffs", "Met", "Effective-dated tariffs; approval closes the old version."],
    ["P2-21", "Compliance risk", "intel", "Met", "Operator risk combines licence, fee, delay, tariff and complaint indicators; matches MACRA's Risk_Scores 6 of 6."],
    ["P2-22", "Shared case services", "intel", "Met", "Trace and complaint ownership, status and history shared by consumer, operator and MACRA."],
    ["P3-01", "Connector framework", "movement", "Met", "API and file routes with the mock datasets."],
    ["P3-02", "Format mapping", "movement", "Met", "Operator_Format_A and Operator_Format_B map to the same record."],
    ["P3-03", "Validation and error reports", "movement", "Met", "BAD001 to BAD005 rejected with a reason and listed."],
    ["P3-04", "Operator API keys", "operator", "Met", "Own key per operator, revocable, rate-limited (RULE_RATE)."],
    ["P3-06", "Two existing operator integrations", "movement", "Met", "System A (JSON API) and System B (CSV) submit successfully."],
    ["P3-07", "Operator data separation", "security", "Met", "Operator A key cannot read or alter Operator B records."],
    ["P3-09", "Onboarding workflow", "movement", "Met", "Register, key, test call, validate sample, approve."],
    ["P3-10", "Integration monitor", "movement", "Met", "Last successful update per operator; stopping a feed raises an alert."],
    ["P3-11", "One integration standard", "api", "Met", "Same schema, IDs, validation and API contract for all sources."],
    ["P3-12", "Integration kit", "api", "Met", "OpenAPI, sample data and setup guide in one download; see the integration guide."],
    ["P3-13", "MACRA licensing interface", "authorise", "Met", "Mock connector with outage, retry, stale status and duplicate-free replay."],
    ["P3-14", "Financial integration", "tariffs", "Met", "Valid and invalid declaration and payment imports with reasons."],
    ["P4-01", "Arrival alert", "messages", "Met", "Sender and receiver notified on arrival."],
    ["P4-02", "Collection alert", "messages", "Met", "Both notified on collection."],
    ["P4-03", "Channels", "messages", "Partly", "SMS, WhatsApp, email and in-app simulated; real gateways need contracts."],
    ["P4-04", "Delivery log and retry", "messages", "Met", "Gateway outage leaves Retrying; retry delivers once."],
    ["P4-05", "Consent respected", "messages", "Met", "No alert without consent; suppression logged."],
    ["P4-06", "Identity check", "customer", "Met", "One-time code; wrong code shows nothing; no account enumeration."],
    ["P4-07", "AI chatbot", "customer/chat", "Met", "Rule-based assistant in English and Chichewa, answers from the record."],
    ["P4-08", "Chatbot safety", "customer/chat", "Met", "Refuses other people's parcels and injection attempts; says when it does not know."],
    ["P4-09", "Android and iOS apps", "customer", "Partly", "Android app provided (APK wrapping the same code) and installable web app; native Android and iOS builds not made yet."],
    ["P4-10", "Weak connections", "customer", "Met", "Offline mode shows the last cached status."],
    ["P4-11", "Consent management", "customer/consent", "Met", "Withdraw and restore consent in the app."],
    ["P4-12", "Minimum data", "customer", "Met", "Other party's phone and email masked."],
    ["P4-13", "Consumer complaint interface", "customer/cases", "Met", "Parcel and non-parcel complaints (CMP0048) with evidence fingerprint."],
    ["P4-14", "Consumer satisfaction", "customer", "Met", "Delivery and complaint ratings kept separately."],
    ["P5-01", "Violation detection", "command", "Met", "Delay, missing scan, uncollected, tariff, licence, fee, complaint, repeated failure."],
    ["P5-02", "Configurable thresholds", "settings", "Met", "RULE_DELAY, RULE_NEAR, RULE_RENEW and others change behaviour live."],
    ["P5-03", "Automatic AI trace", "intel", "Met", "Minor delay starts a logged trace (P0001, P0003)."],
    ["P5-04", "Escalation for serious delays", "command", "Met", "Serious delay alerts an officer (P0002, P0005)."],
    ["P5-05", "Officer alerts", "officer", "Met", "Email and in-app."],
    ["P5-06", "Acknowledge, assign, escalate", "officer", "Met", "From phone or command centre; unacknowledged alerts escalate after RULE_ACK hours."],
    ["P5-07", "Command centre display", "command/wall", "Met", "Wall mode updates without reload."],
    ["P5-08", "Mobile access", "officer", "Partly", "Officer phone app with second factor; web app, not native."],
    ["P5-09", "KPI dashboard", "command", "Met", "Figures match MACRA's KPI_By_Operator 6 of 6."],
    ["P5-10", "Performance against standards", "command", "Met", "Missed 85% target shown clearly."],
    ["P5-11", "Comparison over time and region", "command", "Met", "Two districts and two months side by side."],
    ["P5-12", "Corrective action tracking", "command", "Met", "Before and after on-time rate (CA0002, CA0004, CA0006 improved)."],
    ["P5-13", "Parcel evidence", "command", "Met", "JSON or PDF pack with SHA-256 fingerprint."],
    ["P5-14", "Report export", "command", "Met", "CSV and PDF exports match the screen."],
    ["P5-15", "AI audit and override", "intel", "Met", "Every AI action logged with rule version; override recorded."],
    ["P5-16", "Integrated analytics", "intel", "Met", "Integrated report across the eight areas; reference check against MACRA's sheets."],
    ["P5-17", "Shared notifications", "messages", "Met", "Renewal, fee, complaint and parcel notices through one service, deduplicated."],
    ["P5-18", "Regulatory case review", "intel", "Met", "Seeded exceptions investigated, assigned and closed with no automated penalty."],
    ["X-01", "System Security Plan", "security", "Partly", "Controls table with live tests; the full SSP document is still to be written."],
    ["X-02", "Secure sign-in everywhere", "security", "Met", "No shared or default passwords; MFA for MACRA and operator admins."],
    ["X-03", "Encryption", "security", "Partly", "Device outbox encrypted; HTTPS on GitHub Pages; server encryption at rest needs the production host."],
    ["X-04", "Audit trail", "security", "Met", "All sensitive actions logged in the hash chain."],
    ["X-05", "Common data record", "api", "Met", "One Minimum Parcel Data Set across all layers."],
    ["X-06", "Source code", "guide", "Met", "Public repository; runs from any static web server."],
    ["X-07", "Documents", "guide", "Partly", "Demo guide, API and data dictionary done; architecture document and DPIA still to write."],
    ["X-08", "Operator user guides", "guide", "Met", "Quick-start, agent guide and integration guide."],
    ["X-09", "Demo data", "", "Met", "MACRA's dummy dataset loaded unchanged, with two simulated operator systems."],
    ["X-10", "Recovery and handover", "settings", "Partly", "Backup and restore of the full state; handover pack still to prepare."],
  ];
  const GAPS = [
    ["Native apps", "P4-09 and P5-08 ask for Android and iOS apps. This prototype is an installable web app. An Android app is provided as an APK wrapper of the same code; a native build and iOS (which needs a Mac build and an Apple developer account) are still to do."],
    ["Server back end", "The store runs in the browser. A hosted API, database, TLS and encryption at rest are needed for P2-02, P2-12, P2-16 and X-03, plus a real 10,000-record server load test."],
    ["Live multi-device sync", "Live updates work between tabs of one browser. Across phones and PCs they need the server back end."],
    ["Documents", "The full System Security Plan (X-01), architecture document, DPIA and handover pack (X-07, X-10) still have to be written."],
    ["Data fields not in the dataset", "Operator ownership and fleet, from the Track 1 workflow operator profile, are not in MACRA's dummy data. They show as \"not in dataset\"."],
    ["Submission format", "Proposals go by email to ict4development@macra.mw by 10 January 2027, 10:00. The ToR scores Functionality 25, Innovation 20, Technical 15, Compliance logic 15, Security 15, Presentation 10."],
    ["Intellectual property", "IP in the winning system passes to MACRA."],
  ];
  PAGES.trace = () => {
    const c = { Met: 0, Partly: 0, Gap: 0 }; R.forEach((r) => c[r[3]]++);
    let ref = null; try { ref = E.referenceCheck().rows; } catch (e) { /* engine may not expose */ }
    return `<h1>Requirements matrix</h1><p class="mut">Every functional requirement in MACRA's Terms of Reference (Layers 1 to 5 and cross-cutting X-01 to X-10), the screen that shows it and the acceptance evidence. The ToR has no P3-05 or P3-08.</p>
      <div class="grid g4">${UI.kpi("Requirements", R.length)}${UI.kpi("Met in prototype", c.Met, "", "ok")}${UI.kpi("Partly (simulated)", c.Partly, "", "warn")}${UI.kpi("Gap", c.Gap, "", "bad")}</div>
      ${ref ? `<div class="card"><h3>Reference check against MACRA's calculated sheets</h3>${table([["MACRA sheet", (r) => esc(r[0])], ["Matching rows", (r) => `${r[1]} of ${r[2]}`], ["Result", (r) => U.badge(r[1] === r[2] ? "Exact match" : "Differs", r[1] === r[2] ? "ok" : "bad")]], ref)}</div>` : ""}
      <div class="row noprint"><button class="btn" data-act="traceCsv">Download matrix (CSV)</button></div>
      <div class="card">${table([["ID", (r) => `<b>${r[0]}</b>`], ["Requirement", (r) => esc(r[1])], ["Screen", (r) => (r[2] ? `<a href="#/${r[2]}">#/${esc(r[2])}</a>` : "Dataset")], ["Status", (r) => U.badge(r[3], { Met: "ok", Partly: "warn", Gap: "bad" }[r[3]])], ["Acceptance evidence", (r) => `<span class="sm">${esc(r[4])}</span>`]], R)}</div>
      <div class="card"><h3>What the prototype cannot yet meet, and other ToR points</h3>${table([["Area", (g) => `<b>${esc(g[0])}</b>`], ["Note", (g) => `<span class="sm">${esc(g[1])}</span>`]], GAPS)}</div>`;
  };
  ACT.traceCsv = () => U.download("dpcris-requirements-matrix.csv", U.toCsv(R.map((r) => ({ id: r[0], requirement: r[1], screen: r[2] ? "#/" + r[2] : "dataset", status: r[3], evidence: r[4] }))));

  // ---------- Guides (X-08 operator user guides, P3-12 integration kit guide) ----------
  const G = {
    quick: ["Quick-start", [
      ["What this is", "A working prototype of DPCRIS for MACRA's Track 1 call, built on MACRA's dummy dataset (17 Nov 2026, 10:00 CAT). All names, numbers and messages are synthetic. Nothing is sent outside the browser."],
      ["Follow the workflow", "The numbered tabs follow MACRA's Track 1 workflow: 1 Operator authorisation, 2 Tariff submission and analysis, 3 Service delivery, 4 Parcel movement, 5 Customer experience, 6 Performance monitoring, 7 Regulatory intelligence."],
      ["Sign in", "There are no default passwords. The first time you use an account you set its secret: a 6-digit PIN for agents, a passphrase of 8 or more characters for MACRA and operator staff. MACRA and operator staff then enter a one-time code, which appears on screen as a simulated email."],
      ["Move time", "The clock starts at the dataset time and runs. Use +1h, +3h and +1 day to make delays, reminders and escalations happen. Reset time returns to 10:00."],
      ["Start again", "Rules and settings, Reset, returns exactly to MACRA's test pack. Backup and Restore save or load the whole state as a file."],
    ]],
    agent: ["Agent guide (field app)", [
      ["Sign in", "Open Service delivery. Choose your account and enter your PIN. The app locks after a short idle time; enter the PIN again to continue."],
      ["Register a parcel", "Press New parcel. Fill in sender and receiver (phone, email, WhatsApp, and yes or no for alerts), districts, service and weight. The tariff appears; record the charge. Save to get the parcel ID and QR label."],
      ["Update a parcel", "Attach the QR label to the item at registration. Every service unit that handles the item presses Scan (camera, photo of the label, or typed ID) and records the event: Dispatched, In transit (also when the item passes through your unit), Arrived at collection point, or Collected. Each scan records your unit and sends an update to the sender, the receiver and the sending unit. The sending unit sees these in the Unit tab."],
      ["Hand over", "At collection, enter the receiver's collection code, or record the ID document they showed."],
      ["Exceptions", "Record a failed delivery with the reason, a return, or a cancellation (needs an authoriser). Correct a mistake with Correction; the original stays in the history."],
      ["Working offline", "Everything works offline. Records wait in the encrypted outbox and upload in order when the network returns. The Sync screen shows waiting, uploaded and failed records."],
    ]],
    officer: ["MACRA officer guide", [
      ["Daily start", "Open Performance monitoring. Check new alerts, open traces and the KPI tiles. Hover over ⓘ for each definition."],
      ["Handle an alert", "Acknowledge it, assign it to a colleague, escalate it or resolve it with a note. You can do the same from the officer mobile app. Unacknowledged alerts escalate on their own."],
      ["Corrective action", "Record the action, the owner and the due date. When later data arrives, verify it: the before-and-after on-time rate shows if it worked."],
      ["Evidence and reports", "Open any parcel for its full history and export the evidence pack. Export KPIs and the integrated report as CSV or PDF."],
      ["Licensing and revenue", "Use Operator authorisation to sync licences and fees, and Tariff submission to review tariffs and reconcile revenue. Open a case for each exception; no penalty is applied automatically."],
    ]],
    integration: ["Integration onboarding guide (operators)", [
      ["1. Register", "MACRA registers your system on Parcel movement: name, format (JSON API or CSV file) and contact."],
      ["2. Get a key", "Your operator administrator issues an API key on Operator admin. It is shown once; store it safely. MACRA keeps only its hash. Revoke it at any time."],
      ["3. Map your fields", "Download the integration kit on API, schema and kit. It has the OpenAPI file, the Minimum Parcel Data Set, error codes and sample records. Map your own field names to it (see Format A and Format B examples)."],
      ["4. Test", "Send the sample records to the test endpoint. Rejected records come back with an error code such as INVALID_DISTRICT or REQUIRED_CONSENT."],
      ["5. Go live", "MACRA approves the feed. The integration monitor then shows your last successful update; stopped feeds raise an alert."],
      ["Rules", "Send each record once with its own ID; repeats are recognised and not stored twice. Calls are limited per minute. Your key can only read and write your own records."],
    ]],
  };
  PAGES.guide = (k = "quick") => {
    const g = G[k] || G.quick;
    return `<h1>Guides and help</h1><div class="row noprint">${Object.entries(G).map(([id, x]) => `<a class="btn s ${id === k ? "p" : ""}" href="#/guide/${id}">${esc(x[0])}</a>`).join("")}<span class="sp"></span><button class="btn s" onclick="print()">Print</button></div>
      <div class="card"><h2>${esc(g[0])}</h2>${g[1].map(([h, t]) => `<h3>${esc(h)}</h3><p>${esc(t)}</p>`).join("")}</div>
      <p class="xs mut">Prototype for MACRA's 2026 Digital Innovation Challenge, Track 1 (Digital Postal and Courier Regulatory Information System).</p>`;
  };
  // ---------- Mobile launcher (start screen of the Android app) ----------
  PAGES.m = () => `<h1>DPCRIS mobile apps</h1><p class="mut sm">One install, four role apps. Each person signs in with their own account. Data is MACRA's synthetic dummy dataset.</p>
    <div class="launch">
      <a href="#/capture"><span>📦</span><b>Agent field app</b><small>Register parcels offline, QR labels, scan, hand over, sync</small></a>
      <a href="#/customer"><span>📱</span><b>Customer app</b><small>Track parcels, alerts, chatbot, complaints, consent</small></a>
      <a href="#/officer"><span>🛡</span><b>MACRA officer app</b><small>Alerts: acknowledge, assign, escalate; KPIs</small></a>
      <a href="#/operator"><span>🏢</span><b>Operator admin</b><small>Agents, API keys, trace replies, complaint responses</small></a>
      <a href="#/demo"><span>🏁</span><b>Grand Final scenario</b><small>MACRA's 14 demo steps with live checks</small></a>
      <a href="#/"><span>🖥</span><b>Full MACRA system</b><small>All 7 workflow stages (best on a tablet or PC)</small></a>
    </div>
    <p class="xs mut" style="margin-top:12px">${window.DPCApp ? "Android app: exports are saved to Downloads; PDF uses the Android print service." : "Also available as an Android app (APK)."} Data stays on this device.</p>`;
  window.DOCS = { GF, R, GAPS };
})();
