// DPCRIS prototype portal: Malawi Postal Services' response to MACRA call MACRA/ICT4D/DPCRIS/2026/12/01.
// Organised by the call's five layers and judging criteria. Screens come from the shared DPCRIS module.

const DPC_FUNCS = [
  // [no, function, layer, route, how to demo]
  [1, "Offline-first agent capture with background sync, retries and no duplicates", 1, "#/capture", "Go offline, register a parcel and mark it Dispatched; go online and sync; press Resend to see the duplicate ignored"],
  [2, "Parcel QR and barcode labels, and scanning", 1, "#/capture", "Register a parcel: the label shows a barcode and QR code; type or photograph a barcode to update it"],
  [3, "Multi-operator isolation (each operator sees only its own data; MACRA sees all)", 2, "#/engine/parcels", "Switch to Operator admin for LKX: only LKX parcels remain"],
  [4, "Compliance processing: licence and fee snapshots, effective-dated tariffs, revenue assurance", 2, "#/engine/compliance", "See tariff versions, overcharge and under-declared findings and the revenue gap per operator"],
  [5, "Service standards engine by route and service (on time, at risk, delayed)", 2, "#/engine/standards", "See commitments by route and the open parcels ranked by days over"],
  [6, "Versioned API and validated CSV import in the Minimum Parcel Data Set", 3, "#/bridge/feed", "Export MPDS CSV/JSON and the OpenAPI stub; validate the sample CSV (2 rows rejected with reasons)"],
  [7, "Mock connector to the MACRA licensing system (valid, expired, suspended; no duplicates)", 3, "#/bridge/licences", "Check NYK twice: suspended, and the second answer comes from cache"],
  [8, "SMS, WhatsApp and email notices on arrival and collection, with consent per channel", 4, "#/consumer/MW482100731", "Verify, then see notices sent and change channel preferences (logged)"],
  [9, "Identity-verified chatbot, English and Chichewa", 4, "#/consumer", "Ask the bot about LKX482101444: it asks for the code first; try a question in Chichewa"],
  [10, "Consumer tracking, complaints with evidence uploads and satisfaction scores (Android now, iOS planned)", 4, "#/consumer/MW482100731", "Verify with the demo code, file a complaint with a photo, rate a collected parcel; the MPS Wallet app has the same on Android"],
  [11, "Command centre: sector KPIs, operator trends, violations, complaint evidence export", 5, "#/command/overview", "Filter national → region → district → post office; export complaints with evidence fingerprints"],
  [12, "Explainable AI alerting: auto-trace, escalation to officers, every AI action logged, human override", 5, "#/command/alerts", "Open 'Facts used' on an alert and override it with a reason; the override shows in the audit log"],
  [13, "Security baseline: RBAC, MFA, tamper-evident audit log, rate limiting, encryption, retention and anonymisation", "All", "#/security", "Verify the hash chain, simulate tampering, undo it, and run the retention job"],
];
const DPC_CRITERIA = [
  ["Full system functionality", 25, "All five layers working end to end on one data set: capture → engine → API → consumer → command centre", "#/"],
  ["Security, privacy and reliability", 20, "RBAC, MFA, hash-chained audit log, identity gate, rate limiting, consent records, retention job, idempotent sync", "#/security"],
  ["Compliance logic and intelligent alerting", 15, "Effective-dated tariffs, licence snapshots, revenue assurance, explainable risk-scored alerts with override", "#/command/alerts"],
  ["UX and interface design", 15, "Plain-language screens, mobile-first consumer app, offline agent flow, bilingual chatbot", "#/consumer"],
  ["Integration and documentation", 15, "API v1 with OpenAPI stub, MPDS CSV/JSON, validated import, licensing connector, Word demo guide", "#/bridge/feed"],
  ["Code quality and live demonstration", 10, "Public repository, live demo site and Android APK, automated build", "#/guide"],
];
const DPC_LAYERS = {
  capture: { n: 1, name: "Field capture", req: ["Secure Android app for operator agents", "Parcel, sender and receiver details with notification consent", "QR and barcode generation and scanning", "Offline-first lifecycle events with background sync, retries and no duplicates"], fns: [1, 2] },
  engine: { n: 2, name: "Core engine", req: ["Multi-tenant: each operator isolated, MACRA sees all", "Licence and fee snapshots, revenue assurance, effective-dated tariffs", "Service standards by route and service"], fns: [3, 4, 5], tabs: [["parcels", "Parcels by operator"], ["compliance", "Tariffs and compliance"], ["standards", "Service standards"]] },
  bridge: { n: 3, name: "API bridge", req: ["Versioned APIs and validated CSV imports mapped to one schema", "Mock connector to the MACRA licensing system"], fns: [6, 7], tabs: [["feed", "API and data set"], ["licences", "Licensing connector"]] },
  consumer: { n: 4, name: "Consumer connect", req: ["SMS, WhatsApp or email alerts on arrival and collection", "Identity-verified chatbot, English required, Chichewa desirable", "Consumer apps: tracking, consent preferences, complaints with evidence, satisfaction scores"], fns: [8, 9, 10] },
  command: { n: 5, name: "Regulatory command centre", req: ["Sector KPIs, operator trends, violations, complaint evidence exports", "Explainable AI alerting with logged actions and human override"], fns: [11, 12], tabs: [["overview", "Sector overview"], ["alerts", "AI alerts"], ["complaints", "Complaints"]] },
};

function dpcLayerHead(key) {
  const L = DPC_LAYERS[key];
  return `<div class="dpc-layer"><span class="dpc-n">Layer ${L.n}</span><h1>${L.name}</h1>
    <div class="grid two"><div><h3>What the call asks for</h3><ul class="dpc-req">${L.req.map((r) => `<li>${r}</li>`).join("")}</ul></div>
    <div><h3>Functions shown here</h3><ul class="dpc-req">${L.fns.map((n) => { const f = DPC_FUNCS[n - 1]; return `<li><b>F${f[0]}</b> ${f[1]}<div class="small muted">Demo: ${f[4]}</div></li>`; }).join("")}</ul></div></div></div>`;
}
function dpcRegulator(key, tab) {
  const L = DPC_LAYERS[key];
  tab = tab || L.tabs[0][0];
  const sub = `<div class="row dpc-sub">${L.tabs.map(([k, l]) => `<a class="btn small ${k === tab ? "primary" : ""}" href="#/${key}/${k}">${l}</a>`).join("")}</div>`;
  return dpcLayerHead(key) + views.regulator(tab).replace(/<h1>DPCRIS command centre<\/h1>\s*<p class="lead">[\s\S]*?<\/p>/, "").replace(/<div class="row dp-tabs"[\s\S]*?<\/div>/, sub);
}

const pages = {
  home() {
    const P = DP.st.parcels, A = DP.alerts();
    return `<section class="hero dpc-hero"><div><p class="eyebrow">Response to MACRA/ICT4D/DPCRIS/2026/12/01 · Malawi Postal Services</p>
      <h1>One regulatory view of every parcel, from counter to collection</h1>
      <p class="lead">A working prototype of the Digital Postal and Courier Regulatory Information System across all five layers. Agents capture parcels even offline, operators send the Minimum Parcel Data Set through a versioned API, consumers track safely after an identity check, and MACRA officers see compliance and service standards for every licensed operator, with explainable alerts.</p>
      <div class="row"><a class="btn primary" href="#/guide">Start the demo</a><a class="btn" href="#/command">Command centre</a><a class="btn" href="#/capture">Agent app</a><a class="btn" href="../../app/">📱 Consumer app</a></div></div>
      <div class="grid two dpc-stats">${kpi("Operators", DP_OPERATORS.length, "1 public, 4 sample couriers")}${kpi("Parcels", P.length, "Minimum Parcel Data Set")}${kpi("Open alerts", A.length, A.filter((a) => a.sev === "Serious").length + " escalated")}${kpi("Audit entries", DP.st.audit.length, DP.verifyAudit().ok ? "hash chain intact" : "chain broken")}</div></section>
    <h2 class="section-title">Five layers, one data set</h2>
    <div class="dpc-arch">${Object.entries(DPC_LAYERS).reverse().map(([k, L]) => `<a class="dpc-arch-l" href="#/${k}"><span class="dpc-n">Layer ${L.n}</span><b>${L.name}</b><small>${L.req[0]}</small><span class="dpc-f">${L.fns.map((n) => "F" + n).join(" · ")}</span></a>`).join("")}
      <div class="dpc-arch-l dpc-sec"><span class="dpc-n">Across all layers</span><b>Security and privacy baseline</b><small>RBAC · MFA · hash-chained audit log · rate limits · consent · retention</small><span class="dpc-f">F13</span></div></div>
    <h2 class="section-title">How it meets the judging criteria</h2>
    <div class="table-wrap"><table><thead><tr><th>Criterion</th><th class="r">Weight</th><th>What the prototype shows</th><th></th></tr></thead><tbody>${DPC_CRITERIA.map((c) => `<tr><td><b>${c[0]}</b></td><td class="r">${c[1]}%</td><td class="small">${c[2]}</td><td><a class="btn small" href="${c[3]}">See it</a></td></tr>`).join("")}</tbody></table></div>
    <h2 class="section-title">The 13 functions</h2>${dpcFuncTable()}
    <h2 class="section-title">Why Malawi Postal Services</h2>
    <div class="grid three">${[["🏤", "Ready-made network", "180 post offices and 154 agencies as capture points and collection points from day one, on the ESCOM fibre backbone."], ["🪪", "Verified identity", "The MPS Wallet address (name@surname.mw), checked with NRB, gives every receiver a verified contact for the identity gate."], ["📦", "Real parcel volumes", "MPC's 28 district e-commerce shops and government document deliveries supply live data for the pilot."]].map(([i, t, d]) => `<div class="card"><div style="font-size:28px">${i}</div><h3>${t}</h3><p class="small">${d}</p></div>`).join("")}</div>`;
  },
  capture() { return dpcLayerHead("capture") + views.agent(); },
  engine(t) { return dpcRegulator("engine", t); },
  bridge(t) { return dpcRegulator("bridge", t); },
  command(t) { return dpcRegulator("command", t); },
  consumer(param) {
    const html = views.track(param).replace('<h2 class="section-title">All orders</h2>', "");
    const mine = DP.st.parcels.filter((p) => p.state < 5).slice(0, 6);
    return dpcLayerHead("consumer") + `<div class="grid two"><div><h2 class="section-title">Track a parcel</h2>${html}
      <p class="small muted">Try <a href="#/consumer/MW482100731">MW482100731</a> (MPC) or <a href="#/consumer/LKX482101444">LKX482101444</a> (courier). The demo code appears on screen in place of an SMS.</p></div>
      <div><h2 class="section-title">Help chatbot</h2><div class="card dpc-chat"><div id="dpcLog" class="dpc-log"><div class="bot">Moni! Hello! Ask about a parcel by its number. I check it's you before I share details. Ndingathe kuyankha mu Chichewa.</div></div>
      <form id="dpcChat" class="row"><input name="q" placeholder="Where is LKX482101444?" autocomplete="off" style="flex:1;margin:0"><button class="btn primary">Send</button></form></div>
      <div class="card"><h3>📱 Consumer app</h3><p class="small">The MPS Wallet Android app shows the same parcels under Home → My parcels and alerts, with notice preferences, complaints with photos and ratings. Its wallet address is the identity check. iOS: planned.</p><div class="row"><a class="btn small primary" href="../../app/">Open the app</a><a class="btn small" href="https://github.com/ekbn79/MPC/releases/download/apk-latest/MPS-Wallet-prototype.apk">Download APK</a></div></div></div></div>`;
  },
  security() { return `<div class="dpc-layer"><span class="dpc-n">All layers</span><h1>Security and privacy baseline</h1><p class="lead">The controls the call scores at 20%, working in the prototype, with the production design for the rest. Officers and operator admins sign in with a second factor.</p></div>` + views.regulator("security").replace(/<h1>DPCRIS command centre<\/h1>\s*<p class="lead">[\s\S]*?<\/p>/, "").replace(/<div class="row dp-tabs"[\s\S]*?<\/div>/, ""); },
  regulator(t) { const m = { overview: "command", alerts: "command", complaints: "command", parcels: "engine", compliance: "engine", standards: "engine", feed: "bridge", licences: "bridge", security: "security" }; const k = m[t || "overview"]; setTimeout(() => { location.hash = k === "security" ? "#/security" : "#/" + k + "/" + (t || "overview"); }); return ""; },
  guide() {
    return `<h1>Demo guide</h1><p class="lead">A 15-minute walk-through for the judging panel. Every step works on the live site; data is sample data and resets from the Security page.</p>
    <div class="grid three">${kpi("Officer second factor", "246810", "MACRA officer and operator admin")}${kpi("Consumer code", "On screen", "stands in for the SMS")}${kpi("Sample parcels", "MW482100731", "LKX482101444 · NYK482103775")}</div>
    <h2 class="section-title">Script</h2><ol class="dpc-steps">${[
      ["Overview", "#/", "Five layers on one data set; criteria table."],
      ["Command centre", "#/command", "Enter 246810. Read the sector KPIs and the operator table: SHV expired and NYK suspended."],
      ["Filter", "#/command", "Pick Northern → Mzimba → Mzuzu main post office. KPIs and the post office table follow."],
      ["Explainable alerts", "#/command/alerts", "Open 'Facts used' on a serious delay; override one with a reason."],
      ["Operator isolation", "#/engine/parcels", "Switch to Operator admin · LKX, enter 246810: only LKX parcels show. Switch back to MACRA officer."],
      ["Compliance", "#/engine/compliance", "Two tariff versions with dates; overcharge findings; revenue gap per operator."],
      ["Service standards", "#/engine/standards", "Commitments by route and service; parcels ranked by days over."],
      ["Field capture offline", "#/capture", "Go offline, register a parcel (label with barcode and QR), mark it Dispatched, go online and sync, then Resend."],
      ["API bridge", "#/bridge/feed", "Export the MPDS CSV and OpenAPI stub; validate the sample CSV."],
      ["Licensing connector", "#/bridge/licences", "Check NYK twice: suspended, then answered from cache."],
      ["Consumer tracking", "#/consumer/MW482100731", "Enter the on-screen code; see notices, change consent, file a complaint with a photo."],
      ["Chatbot", "#/consumer", "Ask 'Where is LKX482101444?', give the code; then 'Moni, phukusi langa MW482100731 lili kuti?'"],
      ["Complaints export", "#/command/complaints", "Export complaints with SHA-256 evidence fingerprints."],
      ["Security", "#/security", "Verify chain → Simulate tampering → Verify (broken at #3) → Undo. Run the retention job."],
      ["Mobile", "../../app/", "In the MPS Wallet app: Home → My parcels and alerts, and Agent mode."],
    ].map(([t, h, d]) => `<li><a href="${h}"><b>${t}</b></a> · ${d}</li>`).join("")}</ol>
    <h2 class="section-title">Function to screen</h2>${dpcFuncTable()}
    <h2 class="section-title">Deliverables in the call</h2><div class="table-wrap"><table><thead><tr><th>Deliverable</th><th>Status in this prototype</th></tr></thead><tbody>${[
      ["Working five-layer system", "Live demo site and Android app on sample data; production back end to be built in the build phase"],
      ["Source code", "Public repository github.com/ekbn79/MPC (folder dpcris/ and shared dpcris.js)"],
      ["Architecture and schema documents", "Five-layer view on the Overview page; MPDS schema (22 fields) in the API bridge; Word demo guide"],
      ["OpenAPI kit", "OpenAPI 3.0 stub download in the API bridge"],
      ["System Security Plan", "Security baseline and retention rules on the Security page; full plan in the build phase"],
      ["Operator guides and handover pack", "Demo guide (this page and the Word version); full guides in the build phase"],
    ].map((r) => `<tr><td>${r[0]}</td><td class="small">${r[1]}</td></tr>`).join("")}</tbody></table></div>`;
  },
};
function dpcFuncTable() {
  return `<div class="table-wrap"><table><thead><tr><th>#</th><th>Function</th><th>Layer</th><th>Screen</th></tr></thead><tbody>${DPC_FUNCS.map((f) => `<tr><td><b>F${f[0]}</b></td><td>${f[1]}<div class="small muted">${f[4]}</div></td><td>${f[2]}</td><td><a class="btn small" href="${f[3]}">Open</a></td></tr>`).join("")}</tbody></table></div>`;
}

function render() {
  const [, route = "", param] = location.hash.split("/");
  const alias = { agent: "capture", track: "consumer", "": "home" };
  const r = alias[route] !== undefined ? alias[route] : route;
  const page = pages[r] || pages.home;
  const app = $("#app");
  app.innerHTML = page(param);
  document.querySelectorAll("nav a").forEach((a) => { const h = a.getAttribute("href"); a.classList.toggle("active", h === "#/" + r || (r === "home" && h === "#/")); });
  document.body.classList.remove("menu-open");
  extraBind(r === "consumer" ? "track" : r, app);
  const chat = $("#dpcChat", app);
  if (chat) chat.addEventListener("submit", (e) => { e.preventDefault(); const i = chat.querySelector("input"), q = i.value.trim(); if (!q) return; i.value = ""; const log = $("#dpcLog", app); const add = (c, t) => { const d = document.createElement("div"); d.className = c; d.textContent = t; log.appendChild(d); log.scrollTop = log.scrollHeight; }; add("me", q); add("bot", botAnswer(q)); });
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", render);
$("#menuBtn").addEventListener("click", () => document.body.classList.toggle("menu-open"));
render();
