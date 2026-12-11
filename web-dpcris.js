// Web additions for MACRA DPCRIS readiness: agent capture, regulatory command centre and
// identity-gated tracking. Loaded after web-insights.js; wraps existing views without replacing them.

const dpState = (p) => `<span class="badge ${p.state >= 4 ? "ok" : ""}">${DP_STATES[p.state]}</span>`;
const dpStd = (s) => `<span class="badge ${s.status === "On time" ? "ok" : s.status === "At risk" ? "warnb" : "bad"}">${s.status}</span>`;
const dpOpName = (id) => (DP_OPERATORS.find((o) => o.id === id) || { name: id }).name;
const dpSev = (s) => `<span class="badge ${s === "Serious" ? "bad" : "warnb"}">${s}</span>`;
let dpTrackOk = {}; // parcels verified in this browser session
let dpAgentSel = null;
let dpGeo; try { dpGeo = JSON.parse(localStorage.getItem("mps-geo-v1")) || {}; } catch (e) { dpGeo = {}; }
const dpSetGeo = (g) => { dpGeo = g; try { localStorage.setItem("mps-geo-v1", JSON.stringify(g)); } catch (e) {} };

function dpLabel(p) {
  return `<div class="dp-label card"><div class="row between"><b>📮 ${dpEsc(dpOpName(p.op))}</b><span class="mono small">${p.service} · band ${p.band}</span></div>
    <div class="row" style="gap:14px;align-items:center"><div style="flex:1">${dpBarcode(p.id)}<div class="mono" style="text-align:center;letter-spacing:2px">${p.id}</div></div><div style="width:92px">${dpQr(p.id + "|" + p.op + "|" + p.dest)}</div></div>
    <div class="grid two tight small"><div><span class="muted">From</span><br>${dpEsc(p.origin)}</div><div><span class="muted">To</span><br><b>${dpEsc(p.dest)}</b></div><div><span class="muted">Licence</span><br>${p.licence.ref} (${p.licence.status})</div><div><span class="muted">Tariff</span><br>${dpMwk(p.tariffApplied)} · ${p.tariffVersion}</div></div></div>`;
}

function dpSessionBar() {
  const s = DP.st.session;
  return `<form class="card dp-session" id="dpSess"><div class="row" style="align-items:end;flex-wrap:wrap;gap:10px">
    <label style="margin:0">Signed in as<select name="role">${Object.entries(DP_ROLES).filter(([k]) => k !== "consumer").map(([k, r]) => `<option value="${k}" ${s.role === k ? "selected" : ""}>${r.label}</option>`).join("")}</select></label>
    <label style="margin:0">Operator<select name="op"><option value="ALL" ${s.op === "ALL" ? "selected" : ""}>All (MACRA)</option>${DP_OPERATORS.map((o) => `<option value="${o.id}" ${s.op === o.id ? "selected" : ""}>${o.id} · ${dpEsc(o.name)}</option>`).join("")}</select></label>
    <button class="btn small">Switch</button>
    <span class="small muted">Access: <b>${DP_ROLES[s.role].sees}</b>${DP_ROLES[s.role].mfa ? ` · MFA ${s.mfa ? "✔ passed" : "required"}` : ""}</span></div></form>`;
}
function dpMfaGate() {
  const s = DP.st.session;
  if (!DP_ROLES[s.role].mfa || s.mfa) return "";
  return `<form class="card warn" id="dpMfa"><h3>🔐 Second factor required</h3><p class="small">${DP_ROLES[s.role].label}s sign in with a password and a one-time code from their authenticator app. Demo code: <b class="mono">246810</b></p>
    <div class="row"><input name="code" inputmode="numeric" placeholder="6-digit code" style="max-width:180px;margin:0"><button class="btn primary">Verify</button></div></form>`;
}

// ----- Agent capture (Layer 1) -----
views.agent = () => {
  const s = DP.st, sess = s.session, op = sess.op === "ALL" ? "MPC" : sess.op;
  const mine = s.parcels.filter((p) => p.op === op && p.state < 4 && GEO.parcel(dpGeo, p)).slice(0, 12);
  const sel = dpAgentSel && (DP.find(dpAgentSel) || (s.outbox.find((e) => e.parcel && e.parcel.id === dpAgentSel) || {}).parcel);
  return `<h1>Counter and courier capture</h1>
  <p class="lead">The agent app for post office clerks and couriers (DPCRIS Layer 1). It records every parcel and each step (registered, dispatched, in transit, arrived, collected) even with no signal, keeps events on the device and syncs them later with retries. Each event has its own ID, so a resend is never counted twice.</p>
  <div class="grid four kpis">
    ${kpi("Operator", op, dpEsc(dpOpName(op)))}
    ${kpi("Connection", s.online ? "🟢 Online" : "🔴 Offline", s.online ? "events sent at once" : "events kept on the device")}
    ${kpi("Waiting to sync", s.outbox.length, "in the device outbox")}
    ${kpi("Open parcels", s.parcels.filter((p) => p.op === op && p.state < 4).length, "registered, not yet collected")}
  </div>
  <div class="row" style="margin-bottom:12px"><button class="btn ${s.online ? "" : "primary"}" data-dp="online">${s.online ? "Go offline (simulate no signal)" : "Back online"}</button><button class="btn primary" data-dp="sync" ${s.outbox.length && s.online ? "" : "disabled"}>Sync now (${s.outbox.length})</button><button class="btn" data-dp="resend">Resend last event (duplicate test)</button></div>
  <div class="grid two">
  <form class="card" id="dpReg"><h3>Register a parcel</h3><div class="grid two tight">
    <label>Service<select name="service">${DP_SERVICES.map((v) => `<option>${v}</option>`).join("")}</select></label>
    <label>Weight (kg)<input name="weight" type="number" step="0.1" min="0.05" max="30" value="1.5" required></label>
    <label>Origin<select name="origin">${DISTRICTS.map((d) => `<option ${d === "Mulanje" ? "selected" : ""}>${d}</option>`).join("")}</select></label>
    <label>Destination<select name="dest">${DISTRICTS.concat(["Johannesburg (ZA)", "Lusaka (ZM)", "Dar es Salaam (TZ)"]).map((d) => `<option ${d === "Lilongwe" ? "selected" : ""}>${d}</option>`).join("")}</select></label>
    <label>Sender name<input name="sname" required value="Tiwonge Gondwe"></label><label>Sender phone<input name="sphone" required value="+265 99 210 4411"></label>
    <label>Receiver name<input name="rname" required value="Grace Chirwa"></label><label>Receiver phone<input name="rphone" required value="+265 88 731 2290"></label>
    <label>Receiver wallet address (optional)<input name="rwallet" value="grace@chirwa.mw"></label><label>Amount charged (MWK, blank = tariff)<input name="applied" type="number" min="0" placeholder="auto"></label>
  </div>
  <p class="small"><b>Receiver consents to notices by</b> <label class="check" style="display:inline"><input type="checkbox" name="csms" checked> SMS</label> <label class="check" style="display:inline"><input type="checkbox" name="cwa"> WhatsApp</label> <label class="check" style="display:inline"><input type="checkbox" name="cemail" checked> Email</label></p>
  <p class="small muted">The licence is checked with the MACRA licensing connector and the tariff in force today is applied; both are stored on the parcel as a snapshot.</p>
  <button class="btn primary">Register and print label</button></form>
  <div>${sel ? dpLabel(sel) + `<button class="btn small" onclick="window.print()">Print label</button>` : `<div class="card muted">The label with barcode and QR code appears here after you register a parcel or scan one.</div>`}
  <form class="card" id="dpScan"><h3>Scan or update a parcel</h3><div class="row"><input name="id" placeholder="Scan or type a parcel ID" value="${sel ? sel.id : ""}" style="flex:1;margin:0"><label class="btn small" style="margin:0">📷 Photo<input type="file" accept="image/*" capture="environment" id="dpCam" hidden></label></div>
    <div class="row" style="margin-top:8px">${DP_STATES.slice(1).map((st2) => `<button class="btn small" name="state" value="${st2}">${st2}</button>`).join("")}</div>
    <p class="small muted">The photo option reads a barcode with the phone camera where the browser supports it; otherwise type the ID.</p></form></div></div>
  <h2 class="section-title">Open parcels for ${op}</h2>${GEO.bar("geoAgent", dpGeo)}
  <div class="table-wrap"><table><thead><tr><th>Parcel</th><th>Route</th><th>Service</th><th>State</th><th>Standard</th><th></th></tr></thead><tbody>
  ${mine.map((p) => `<tr><td class="mono">${p.id}</td><td>${dpEsc(p.origin)} → ${dpEsc(p.dest)}</td><td>${p.service}</td><td>${dpState(p)}</td><td>${dpStd(DP.standard(p))}</td><td><button class="btn small" data-dpsel="${p.id}">Select</button></td></tr>`).join("")}</tbody></table></div>
  <h2 class="section-title">Device outbox and sync log</h2>
  <div class="grid two"><div class="card"><h3>Outbox (${s.outbox.length})</h3>${s.outbox.length ? `<ul class="mini">${s.outbox.map((e) => `<li><span class="mono small">${e.eid}</span><span>${e.type === "register" ? "Register " + e.parcel.id : e.id + " → " + e.state} · tries ${e.tries}</span></li>`).join("")}</ul>` : `<p class="muted small">Empty. Go offline and capture events to see them queue.</p>`}
  <p class="small muted">On the Android agent app the outbox sits in encrypted storage (Android Keystore, AES-256). This browser demo keeps sample data in local storage.</p></div>
  <div class="card"><h3>Sync log</h3><ul class="mini">${s.syncLog.slice(0, 10).map((l) => `<li><span class="small muted">${l.t}</span><span class="small">${dpEsc(l.msg)} <span class="mono muted">${l.eid}</span></span></li>`).join("") || `<li class="muted small">Nothing yet</li>`}</ul></div></div>`;
};

// ----- Regulatory command centre (Layers 2, 3 and 5) -----
const DP_TABS = [["overview", "Overview"], ["parcels", "Parcels"], ["alerts", "AI alerts"], ["compliance", "Tariffs and compliance"], ["licences", "Licences"], ["standards", "Service standards"], ["feed", "Regulator feed (s.168)"], ["complaints", "Complaints"], ["security", "Security and audit"]];
views.regulator = (tab) => {
  tab = tab || "overview";
  const gate = dpMfaGate();
  const head = `<h1>DPCRIS command centre</h1>
  <p class="lead">What MACRA's Digital Postal and Courier Regulatory Information System needs from every licensed operator, built into the MPC model so MPC is the first operator ready to connect. MACRA officers see all operators; each operator sees only its own data.</p>
  ${dpSessionBar()}`;
  if (gate) return head + gate;
  const P = DP.scope(DP.st.parcels).filter((p) => GEO.parcel(dpGeo, p)), inP = new Set(P.map((p) => p.id));
  const A = DP.alerts().filter((a) => (DP.st.session.role === "officer" || a.op === DP.st.session.op) && (inP.has(a.parcel) || (a.id.startsWith("AL-LIC-") && P.some((p) => p.op === a.op))));
  const nav = `<div class="row dp-tabs" style="margin-bottom:12px;flex-wrap:wrap">${DP_TABS.map(([k, l]) => `<a class="btn small ${k === tab ? "primary" : ""}" href="#/regulator/${k}">${l}</a>`).join("")}</div>`;
  return head + GEO.bar("geoReg", dpGeo) + nav + (DP_RTAB[tab] || DP_RTAB.overview)(P, A);
};
const DP_RTAB = {
  overview(P, A) {
    const ops = DP.st.session.role === "officer" ? DP_OPERATORS : DP_OPERATORS.filter((o) => o.id === DP.st.session.op);
    const std = P.map((p) => DP.standard(p)), done = std.filter((s) => s.status === "On time" || s.status === "Late");
    return `<div class="grid four kpis">
      ${kpi("Parcels in scope", P.length.toLocaleString(), ops.length + " operator(s)")}
      ${kpi("On time", Math.round((std.filter((s) => s.status === "On time").length / Math.max(1, std.length)) * 100) + "%", "against service standards")}
      ${kpi("Open alerts", A.length, A.filter((a) => a.sev === "Serious").length + " serious, escalated")}
      ${kpi("Revenue declared", dpMwk(P.reduce((a, p) => a + p.revenue, 0)), "sum of tariffs applied")}
    </div>
    <h2 class="section-title">Operators</h2><div class="table-wrap"><table><thead><tr><th>Operator</th><th>Licence</th><th class="r">Parcels</th><th class="r">On time</th><th class="r">Delayed</th><th class="r">Alerts</th><th class="r">Revenue</th><th class="r">Satisfaction</th></tr></thead><tbody>
    ${ops.map((o) => { const ps = P.filter((p) => p.op === o.id), ss = ps.map((p) => DP.standard(p)), rt = ps.filter((p) => p.rating), l = DP_LICENCE_REGISTER[o.id];
      return `<tr><td><b>${o.id}</b> ${dpEsc(o.name)}<div class="small muted">${o.kind}</div></td><td><span class="badge ${l.status === "Valid" ? "ok" : "bad"}">${l.status}</span></td><td class="r">${ps.length}</td><td class="r">${Math.round((ss.filter((s) => s.status === "On time").length / Math.max(1, ss.length)) * 100)}%</td><td class="r">${ss.filter((s) => s.status === "Delayed" || s.status === "Late").length}</td><td class="r">${A.filter((a) => a.op === o.id).length}</td><td class="r">${dpMwk(ps.reduce((a, p) => a + p.revenue, 0))}</td><td class="r">${rt.length ? (rt.reduce((a, p) => a + p.rating, 0) / rt.length).toFixed(1) + " ★" : "-"}</td></tr>`; }).join("")}</tbody></table></div>
    ${dpGeoTable(P, A)}
    <h2 class="section-title">Parcels by lifecycle state</h2><div class="card">${DP_STATES.map((s, i) => { const n = P.filter((p) => p.state === i).length; return `<div class="bar-row"><span style="width:110px">${s}</span><div class="bar" style="flex:1"><i style="width:${(n / Math.max(1, P.length)) * 100}%"></i></div><b style="width:40px;text-align:right">${n}</b></div>`; }).join("")}</div>
    <h2 class="section-title">Top alerts</h2>${dpAlertTable(A.slice(0, 6))}<p><a class="btn small" href="#/regulator/alerts">All alerts</a></p>`;
  },
  parcels(P) {
    return `<p class="small muted">Contacts are masked here. Full details need an identity check (consumers) or an officer role with a logged reason.</p>
    <div class="table-wrap"><table><thead><tr><th>Parcel</th><th>Operator</th><th>Route</th><th>Service · band</th><th>State</th><th>Standard</th><th class="r">Tariff applied</th><th>Receiver</th><th>Notices</th></tr></thead><tbody>
    ${P.slice(0, 120).map((p) => `<tr><td class="mono"><a href="#/track/${p.id}">${p.id}</a></td><td>${p.op}</td><td>${dpEsc(p.origin)} → ${dpEsc(p.dest)}<div class="small muted">${p.route}</div></td><td>${p.service} · ${p.band}</td><td>${dpState(p)}</td><td>${dpStd(DP.standard(p))}</td><td class="r">${dpMwk(p.tariffApplied)}</td><td class="small">${p.anonymised ? "[anonymised]" : dpEsc(DP.mask(p.receiver.phone))}</td><td class="small">${p.notices.length ? [...new Set(p.notices.map((n) => n.ch))].join(", ") : "-"}</td></tr>`).join("")}</tbody></table></div>`;
  },
  alerts(P, A) {
    return `<p class="lead" style="font-size:15px">The alert engine checks every parcel against the service standard, the tariff and the licence register. Minor delays past ${0.5} days trigger an automatic trace to the operator; serious cases (2+ days late, overcharging, unlicensed operation) go to a MACRA officer by email and in the app. Each alert shows the reasons and the facts it used, every AI action is written to the audit log, and an officer can override any decision.</p>
    ${dpAlertTable(A, true)}`;
  },
  compliance(P) {
    const issues = P.flatMap((p) => DP.compliance(p).map((c) => ({ p, ...c })));
    return `<h3>Tariffs in force (effective-dated)</h3>${DP_TARIFFS.map((t) => `<div class="card"><div class="row between"><b>${t.v}</b><span class="small muted">from ${t.from}${t.to ? " to " + t.to : " (current)"}</span></div><div class="table-wrap"><table><thead><tr><th>Service</th>${DP_BANDS.map((b) => `<th class="r">${b[0]} <span class="muted small">${b[1]}</span></th>`).join("")}</tr></thead><tbody>${DP_SERVICES.map((s) => `<tr><td>${s}</td>${t.rates[s].map((r) => `<td class="r">${r ? r.toLocaleString() : "-"}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>`).join("")}
    <p class="small muted">Each parcel stores the tariff version and licence status in force when it was captured, so a later price change or licence decision never rewrites history.</p>
    <h3>Compliance findings (${issues.length})</h3><div class="table-wrap"><table><thead><tr><th>Parcel</th><th>Operator</th><th>Rule</th><th>Severity</th><th>Why</th></tr></thead><tbody>
    ${issues.map((x) => `<tr><td class="mono">${x.p.id}</td><td>${x.p.op}</td><td>${x.rule}</td><td>${dpSev(x.sev)}</td><td class="small">${dpEsc(x.why)}</td></tr>`).join("") || `<tr><td colspan="5" class="muted">No findings</td></tr>`}</tbody></table></div>
    <h3>Revenue assurance</h3><div class="table-wrap"><table><thead><tr><th>Operator</th><th class="r">Tariff due</th><th class="r">Declared</th><th class="r">Gap</th></tr></thead><tbody>
    ${[...new Set(P.map((p) => p.op))].map((op) => { const ps = P.filter((p) => p.op === op), due = ps.reduce((a, p) => a + p.tariffDue, 0), dec = ps.reduce((a, p) => a + p.revenue, 0); return `<tr><td>${op}</td><td class="r">${dpMwk(due)}</td><td class="r">${dpMwk(dec)}</td><td class="r ${dec - due < 0 ? "neg" : dec - due > 0 ? "pos" : ""}">${dpMwk(dec - due)}</td></tr>`; }).join("")}</tbody></table></div>`;
  },
  licences() {
    const ops = DP.st.session.role === "officer" ? DP_OPERATORS : DP_OPERATORS.filter((o) => o.id === DP.st.session.op);
    return `<p class="lead" style="font-size:15px">A mock connector to MACRA's licensing system. It returns valid, expired or suspended, and repeat calls within a minute are answered from one cached record so no duplicate checks reach the licensing system.</p>
    <div class="table-wrap"><table><thead><tr><th>Operator</th><th>Licence</th><th>Status</th><th>Expires</th><th>Fee position</th><th></th></tr></thead><tbody>
    ${ops.map((o) => { const l = DP_LICENCE_REGISTER[o.id]; return `<tr><td>${dpEsc(o.name)}</td><td class="mono">${o.lic}</td><td><span class="badge ${l.status === "Valid" ? "ok" : "bad"}">${l.status}</span></td><td>${l.expires}</td><td class="small">${l.fee}</td><td><button class="btn small" data-dplic="${o.id}">Check now</button></td></tr>`; }).join("")}</tbody></table></div><div id="dpLicOut"></div>`;
  },
  standards(P) {
    const rows = P.filter((p) => p.state < 4).map((p) => ({ p, s: DP.standard(p) })).sort((a, b) => b.s.over - a.s.over);
    return `<h3>Delivery commitments (days)</h3><div class="table-wrap"><table><thead><tr><th>Route</th>${DP_SERVICES.map((s) => `<th class="r">${s}</th>`).join("")}</tr></thead><tbody>${Object.entries(DP_STANDARDS).map(([r, v]) => `<tr><td>${r}</td>${DP_SERVICES.map((s) => `<td class="r">${v[s]}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <div class="grid three kpis">${["On time", "At risk", "Delayed"].map((k) => kpi(k, rows.filter((r) => r.s.status === k).length, "parcels not yet collected")).join("")}</div>
    <div class="table-wrap"><table><thead><tr><th>Parcel</th><th>Operator</th><th>Route</th><th>Service</th><th class="r">Days elapsed</th><th class="r">Standard</th><th>Status</th></tr></thead><tbody>
    ${rows.slice(0, 60).map(({ p, s }) => `<tr><td class="mono">${p.id}</td><td>${p.op}</td><td>${p.route}</td><td>${p.service}</td><td class="r">${s.elapsed.toFixed(1)}</td><td class="r">${s.days}</td><td>${dpStd(s)}</td></tr>`).join("")}</tbody></table></div>`;
  },
  feed(P) {
    const op = DP.st.session.op === "ALL" ? "MPC" : DP.st.session.op;
    return `<p class="lead" style="font-size:15px">Section 168 of the Communications Act requires licensees to provide interface points. This is MPC's: a versioned API and CSV files in the DPCRIS Minimum Parcel Data Set, so any system MACRA picks can read MPC's parcels.</p>
    <div class="grid two"><div class="card"><h3>API v1 (sample)</h3><pre class="code small">GET  /dpcris/v1/parcels?operator=${op}&amp;since=2026-12-01
GET  /dpcris/v1/parcels/{parcel_id}/events
POST /dpcris/v1/events        (Idempotency-Key: event_id)
POST /dpcris/v1/imports/csv   (schema: mpds-1.0)
GET  /dpcris/v1/licences/{operator_id}
Auth: OAuth 2.0 client credentials + mTLS
Limits: 600 requests/min per operator</pre>
    <div class="row"><button class="btn small primary" data-dpx="mpds-csv">Export MPDS (CSV)</button><button class="btn small" data-dpx="mpds-json">Export MPDS (JSON)</button><button class="btn small" data-dpx="openapi">OpenAPI stub</button></div></div>
    <form class="card" id="dpImport"><h3>Validated CSV import</h3><p class="small muted">Rows are checked against the schema before they are accepted. Two rows below are wrong on purpose.</p>
    <textarea name="csv" rows="7" class="mono small" style="width:100%">parcel_id,service,origin,destination,weight_kg,tariff_applied_mwk,state
${op}48299${String(Date.now()).slice(-4)}1,Standard,Zomba,Lilongwe,2.2,3900,Dispatched
${op}48299${String(Date.now()).slice(-4)}2,Express,Blantyre,Mzimba,0.6,4300,In transit
${op}48299${String(Date.now()).slice(-4)}3,Overnight,Blantyre,Mzimba,0.6,4300,In transit
BADID,Standard,Zomba,Atlantis,45,abc,Lost</textarea><button class="btn primary">Validate and import</button><div id="dpImpOut"></div></form></div>
    <h3>Minimum Parcel Data Set: first rows</h3><div class="table-wrap"><table class="small"><thead><tr>${DP.MPDS.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${P.slice(0, 8).map((p) => `<tr>${DP.mpdsRow(p).map((v) => `<td>${dpEsc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  },
  complaints(P) {
    const C = DP.st.complaints.filter((c) => DP.st.session.role === "officer" || c.op === DP.st.session.op);
    const rated = P.filter((p) => p.rating);
    return `<div class="grid three kpis">${kpi("Complaints", C.length, C.filter((c) => c.status === "Open").length + " open")}${kpi("Evidence files", C.reduce((a, c) => a + (c.evidence || []).length, 0), "with SHA-256 fingerprints")}${kpi("Satisfaction", rated.length ? (rated.reduce((a, p) => a + p.rating, 0) / rated.length).toFixed(1) + " ★" : "-", rated.length + " ratings")}</div>
    <p><button class="btn small primary" data-dpx="complaints-csv">Export complaints and evidence list (CSV)</button></p>
    <div class="table-wrap"><table><thead><tr><th>Ref</th><th>Parcel</th><th>Operator</th><th>Category</th><th>Details</th><th>Evidence</th><th>Status</th></tr></thead><tbody>
    ${C.map((c) => `<tr><td>${c.id}<div class="small muted">${c.at}</div></td><td class="mono">${c.parcel}</td><td>${c.op}</td><td>${dpEsc(c.category)}</td><td class="small">${dpEsc(c.text)}</td><td class="small">${(c.evidence || []).map((e) => `📎 ${dpEsc(e.name)} <span class="muted mono">${e.hash.slice(0, 12)}…</span>`).join("<br>") || "-"}</td><td><span class="badge">${c.status}</span></td></tr>`).join("") || `<tr><td colspan="7" class="muted">No complaints yet. File one from the Track page or the app.</td></tr>`}</tbody></table></div>`;
  },
  security() {
    const v = DP.verifyAudit(), s = DP.st;
    const ctl = [["Role-based access on every endpoint", "✔ Shown", "Officer, operator admin, agent and consumer roles; operators see only their own data"], ["MFA for officers and operator admins", "✔ Shown", "One-time code at sign-in"], ["Tamper-evident audit log", "✔ Shown", "SHA-256 hash chain over logins, data changes and AI actions"], ["Rate limiting", "✔ Shown", "5 tracking lookups a minute per device; API limit per operator"], ["Identity check before personal parcel data", "✔ Shown", "Wallet address or one-time code to the receiver's phone"], ["Consent logged per channel", "✔ Shown", "SMS, WhatsApp and email, kept with each parcel"], ["Retention and anonymisation", "✔ Shown", "Scheduled job, rules below"], ["Encryption in transit and at rest", "Design", "TLS 1.3, mTLS for operator APIs, AES-256 at rest; on-device Android Keystore for the agent outbox"], ["Independent security assessment", "Planned", "Before production, as the DPCRIS call requires"]];
    return `<div class="grid three kpis">${kpi("Audit entries", v.entries, "hash-chained")}${kpi("Chain check", v.ok ? "✔ Intact" : "✖ Broken at #" + v.at, v.ok ? "no entry changed" : "an entry was edited")}${kpi("Last retention run", s.retentionRun ? s.retentionRun.n + " anonymised" : "Not run", s.retentionRun ? s.retentionRun.t : "")}</div>
    <div class="row" style="margin-bottom:12px"><button class="btn small primary" data-dp="verify">Verify chain</button>${s.tampered != null ? `<button class="btn small" data-dp="untamper">Undo the edit</button>` : `<button class="btn small" data-dp="tamper">Simulate tampering</button>`}<button class="btn small" data-dp="retention">Run retention job</button><button class="btn small" data-dpx="audit-csv">Export audit log</button></div>
    <h3>Security baseline</h3><div class="table-wrap"><table><thead><tr><th>Control</th><th>Prototype</th><th>How</th></tr></thead><tbody>${ctl.map((c) => `<tr><td>${c[0]}</td><td>${c[1]}</td><td class="small">${c[2]}</td></tr>`).join("")}</tbody></table></div>
    <h3>Retention rules</h3><div class="table-wrap"><table><thead><tr><th>Data</th><th>Rule</th><th>Reason</th></tr></thead><tbody>${DP_RETENTION.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="small">${r[2]}</td></tr>`).join("")}</tbody></table></div>
    <h3>Audit log (latest 40)</h3><div class="table-wrap"><table class="small"><thead><tr><th>#</th><th>Time</th><th>Actor</th><th>Role</th><th>Action</th><th>Detail</th><th>Hash</th></tr></thead><tbody>
    ${s.audit.slice(-40).reverse().map((e) => `<tr><td>${e.seq}</td><td>${e.t}</td><td>${dpEsc(e.actor)}</td><td>${e.role}</td><td>${dpEsc(e.action)}</td><td>${dpEsc(e.detail)}</td><td class="mono">${e.hash.slice(0, 10)}…</td></tr>`).join("")}</tbody></table></div>`;
  },
};
function dpAlertTable(A, full) {
  if (!A.length) return `<p class="muted">No alerts.</p>`;
  return `<div class="table-wrap"><table><thead><tr><th>Alert</th><th>Parcel</th><th>Rule</th><th>Severity</th><th class="r">Risk</th><th>Why (explanation)</th><th>AI action</th>${full ? "<th>Human override</th>" : ""}</tr></thead><tbody>
  ${A.map((a) => `<tr><td class="mono">${a.id}</td><td class="mono">${a.parcel}<div class="small muted">${a.op}</div></td><td>${a.rule}</td><td>${dpSev(a.sev)}</td><td class="r"><b>${a.score}</b></td><td class="small">${dpEsc(a.why)}${full ? `<details><summary class="small">Facts used</summary>${a.factors.map((f) => `${f[0]}: <b>${dpEsc(f[1])}</b>`).join("<br>")}</details>` : ""}</td><td class="small">${a.action}<div><span class="badge ${a.status === "Overridden" ? "" : a.status === "Escalated" ? "bad" : "ok"}">${a.status}</span></div></td>
  ${full ? `<td class="small">${a.override ? `${a.override.decision} by ${dpEsc(a.override.by)}: ${dpEsc(a.override.reason)}` : DP.st.session.role === "officer" ? `<form class="dpOv" data-id="${a.id}"><select name="d"><option>Dismiss</option><option>Downgrade to minor</option><option>Open investigation</option></select><input name="r" placeholder="Reason (required)" required style="margin:4px 0"><button class="btn small">Override</button></form>` : "Officers only"}</td>` : ""}</tr>`).join("")}</tbody></table></div>`;
}

// ----- Track: identity-gated DPCRIS view, consent, complaints and ratings (adds to the existing page) -----
const dpBaseTrack = views.track;
views.track = (param) => {
  const html = dpBaseTrack(param);
  const q = param ? decodeURIComponent(param).toUpperCase() : "";
  const p = q && DP.find(q);
  if (!p) return html.replace('<h2 class="section-title">All orders</h2>', `<p class="small muted">Courier parcels from any licensed operator can be tracked here too (DPCRIS IDs such as LKX482101444).</p><h2 class="section-title">All orders</h2>`);
  const ok = dpTrackOk[p.id], s = DP.standard(p), o = ok ? null : DP.otpFor(p.id);
  const block = `<div class="card"><div class="row between"><h3>📡 ${p.id} · ${dpEsc(dpOpName(p.op))}</h3>${dpStd(s)}</div>
    <div class="dp-steps">${DP_STATES.map((st2, i) => `<span class="${i <= p.state ? "done" : ""}">${i <= p.state ? "✔" : "○"} ${st2}${p.events[i] ? `<small class="muted"> ${dpStamp(p.events[i].at)}${ok ? " · " + dpEsc(p.events[i].office) : ""}</small>` : ""}</span>`).join(" ")}</div>
    <p class="small">${p.route} · ${p.service} · standard ${s.days} day(s) · licence ${p.licence.ref} (${p.licence.status})</p>
    ${ok ? `<div class="grid two tight small"><div><span class="muted">Sender</span><br>${dpEsc(p.sender.name)} · ${dpEsc(p.sender.phone)}</div><div><span class="muted">Receiver</span><br>${dpEsc(p.receiver.name)} · ${dpEsc(p.receiver.phone)}</div></div>
      <h3 style="margin-top:12px">Notices sent</h3><ul class="mini">${p.notices.map((n) => `<li><span>${n.ch} → ${dpEsc(n.to)}</span><span class="small muted">${n.t}</span></li>`).join("") || `<li class="muted small">None yet</li>`}</ul>
      <form id="dpConsent" data-id="${p.id}" class="row" style="margin-top:8px;flex-wrap:wrap"><b class="small">Send me notices by</b>${[["sms", "SMS"], ["whatsapp", "WhatsApp"], ["email", "Email"]].map(([k, l]) => `<label class="check" style="display:inline"><input type="checkbox" name="${k}" ${p.consent[k] ? "checked" : ""}> ${l}</label>`).join("")}<button class="btn small">Save preferences</button></form>
      <form id="dpComplain" data-id="${p.id}" class="card" style="margin-top:12px"><h3>Report a problem</h3><div class="grid two tight"><label>Problem<select name="category"><option>Delayed</option><option>Damaged</option><option>Lost</option><option>Overcharged</option><option>Rude service</option></select></label><label>Evidence (photos or receipt)<input type="file" name="ev" multiple accept="image/*,application/pdf"></label></div><label>What happened<textarea name="text" rows="2" required>The box was crushed on arrival.</textarea></label><button class="btn primary">Send complaint</button><span class="small muted"> Shared with ${p.op} and MACRA.</span></form>
      ${p.state >= 4 ? `<div class="row" style="margin-top:8px"><b class="small">Rate this delivery</b>${[1, 2, 3, 4, 5].map((n) => `<button class="btn small ${p.rating === n ? "primary" : ""}" data-dprate="${p.id}:${n}">${"★".repeat(n)}</button>`).join("")}</div>` : ""}`
    : `<form id="dpVerify" data-id="${p.id}" class="card warn"><b>Check it's you to see names, places and notices</b><p class="small">Enter your MPS Wallet address, or the 6-digit code sent to ${o.phone}. Demo code: <b class="mono">${o.code}</b></p><div class="row"><input name="v" placeholder="name@surname.mw or code" style="flex:1;margin:0"><button class="btn primary">Verify</button></div></form>`}
    <p class="small muted">Lookups are rate-limited to protect personal data. iOS app: planned.</p></div>`;
  return html.replace('<h2 class="section-title">All orders</h2>', block + '<h2 class="section-title">All orders</h2>');
};

// ----- Admin: link to the command centre (adds a card) -----
const dpBaseAdmin = views.admin;
views.admin = () => dpBaseAdmin().replace('<h2 class="section-title">Orders awaiting action</h2>', `<div class="card"><div class="row between"><div><h3>📡 MACRA DPCRIS readiness</h3><p class="small muted">Regulator feed, AI alerts, tariff checks, licences, service standards and the hash-chained audit log.</p></div><div class="row"><a class="btn small primary" href="#/regulator">Command centre</a><a class="btn small" href="#/agent">Agent capture</a></div></div></div><h2 class="section-title">Orders awaiting action</h2>`);

// ----- Bindings -----
async function dpFiles(input) {
  const out = [];
  for (const f of Array.from((input && input.files) || []).slice(0, 5)) {
    let hash = "";
    try { const buf = await f.arrayBuffer(); if (window.crypto && crypto.subtle) hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", buf))).map((b) => b.toString(16).padStart(2, "0")).join(""); } catch (e) {}
    out.push({ name: f.name, size: f.size, type: f.type, hash: hash || dpSha256(f.name + f.size + f.lastModified) });
  }
  return out;
}
const dpPrevBind = extraBind;
extraBind = function (route, app) {
  dpPrevBind(route, app);
  const f = (id, fn) => { const el = $(id, app); if (el) el.addEventListener("submit", (e) => { e.preventDefault(); fn(new FormData(el), el, e); }); };
  f("#dpSess", (fd) => { DP.setSession({ role: fd.get("role"), op: fd.get("role") === "officer" ? "ALL" : fd.get("op") === "ALL" ? "MPC" : fd.get("op"), mfa: false }); render(); });
  f("#dpMfa", (fd) => { if (fd.get("code").trim() === "246810") { DP.setSession({ mfa: true }); toast("Second factor accepted."); render(); } else { DP.audit(DP.who(), DP.st.session.role, "Failed MFA", "wrong code"); toast("Wrong code."); } });
  f("#dpReg", (fd) => { const p = DP.newParcel(Object.fromEntries(fd)); dpAgentSel = p.id; toast(DP.st.online ? `Registered ${p.id}. Licence ${p.licence.status}.` : `Saved ${p.id} on the device. It will sync when you are online.`); render(); });
  f("#dpScan", (fd, el, e) => { const id = fd.get("id").trim().toUpperCase(), stt = e.submitter && e.submitter.value; const p = DP.find(id); if (!p && !DP.st.outbox.some((x) => x.parcel && x.parcel.id === id)) return toast("No parcel " + id); dpAgentSel = id; if (stt) { DP.capture({ type: "event", id, state: stt }); toast(`${id}: ${stt} ${DP.st.online ? "recorded" : "saved offline"}`); } render(); });
  const cam = $("#dpCam", app); if (cam) cam.addEventListener("change", async () => { try { if (!("BarcodeDetector" in window)) throw 0; const bmp = await createImageBitmap(cam.files[0]); const r = await new BarcodeDetector().detect(bmp); if (!r.length) throw 0; $("#dpScan input[name=id]", app).value = r[0].rawValue; toast("Read " + r[0].rawValue); } catch (e) { toast("Could not read a barcode here. Type the ID."); } });
  app.querySelectorAll("[data-dpsel]").forEach((b) => b.addEventListener("click", () => { dpAgentSel = b.dataset.dpsel; render(); }));
  app.querySelectorAll("[data-dp]").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.dp;
    if (k === "online") DP.setOnline(!DP.st.online);
    if (k === "sync") { const r = DP.sync(); toast(`Synced ${r.sent}, retrying ${r.retry}, duplicates ignored ${r.dup}`); }
    if (k === "resend") { const id = DP.resendLast(); toast(id ? "Server ignored the duplicate " + id : "Nothing sent yet"); }
    if (k === "verify") { const v = DP.verifyAudit(); toast(v.ok ? `Chain intact: ${v.entries} entries` : `Chain broken at entry #${v.at}`); }
    if (k === "tamper") { DP.tamper(); toast("Entry #3 edited without re-hashing. Verify the chain."); }
    if (k === "untamper") { DP.untamper(); toast("Edit undone. Verify the chain again."); }
    if (k === "retention") toast(DP.runRetention() + " parcel(s) anonymised");
    render();
  }));
  app.querySelectorAll("[data-dplic]").forEach((b) => b.addEventListener("click", () => { const r = DP.licenceCheck(b.dataset.dplic); $("#dpLicOut", app).innerHTML = `<div class="card ${r.status === "Valid" ? "" : "warn"}"><b>${r.ref}</b> · ${dpEsc(r.name)}: <b>${r.status}</b> (expires ${r.expires}). Checked ${r.checked}${r.cached ? " · answered from cache, no duplicate call" : ""}.</div>`; }));
  app.querySelectorAll(".dpOv").forEach((el) => el.addEventListener("submit", (e) => { e.preventDefault(); const fd = new FormData(el); DP.override(el.dataset.id, fd.get("d"), fd.get("r")); toast("Override logged"); render(); }));
  f("#dpImport", (fd) => { const op = DP.st.session.op === "ALL" ? "MPC" : DP.st.session.op; const r = DP.importCsv(fd.get("csv"), op); $("#dpImpOut", app).innerHTML = `<p><b>${r.ok} accepted</b>, ${r.bad.length} rejected</p><ul class="mini">${r.bad.map((b) => `<li><span>Row ${b[0]}</span><span class="neg small">${dpEsc(b[1])}</span></li>`).join("")}</ul>`; });
  f("#dpVerify", (fd, el) => { const id = el.dataset.id, v = fd.get("v").trim(); const rl = DP.rateOk(); if (!rl.ok) return toast(`Too many attempts. Wait ${rl.wait} s.`); if (DP.verify(id, v.includes("@") ? "wallet" : "otp", v.toLowerCase())) { dpTrackOk[id] = true; toast("Verified"); render(); } else toast("That did not match. " + (rl.left != null ? rl.left + " tries left this minute." : "")); });
  f("#dpConsent", (fd, el) => { DP.setConsent(el.dataset.id, { sms: fd.get("sms") === "on", whatsapp: fd.get("whatsapp") === "on", email: fd.get("email") === "on" }, "web user"); toast("Preferences saved and logged"); });
  f("#dpComplain", async (fd, el) => { const p = DP.find(el.dataset.id); const ev = await dpFiles(el.querySelector("input[type=file]")); const c = DP.complain({ parcel: p.id, op: p.op, category: fd.get("category"), text: fd.get("text"), evidence: ev, by: "web user" }); toast(`Complaint ${c.id} sent with ${ev.length} file(s)`); render(); });
  app.querySelectorAll("[data-dprate]").forEach((b) => b.addEventListener("click", () => { const [id, n] = b.dataset.dprate.split(":"); DP.rate(id, +n, "web user"); toast("Thanks for rating"); render(); }));
  app.querySelectorAll("[data-dpx]").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.dpx, P = DP.scope(DP.st.parcels);
    if (k === "mpds-csv") downloadFile("dpcris-mpds-" + DP.st.session.op + ".csv", toCSV([DP.MPDS, ...P.map(DP.mpdsRow)]), "text/csv");
    if (k === "mpds-json") downloadFile("dpcris-mpds-" + DP.st.session.op + ".json", JSON.stringify({ schema: "mpds-1.0", api: "dpcris/v1", operator: DP.st.session.op, generated: dpStamp(), parcels: P.map((p) => Object.fromEntries(DP.MPDS.map((h, i) => [h, DP.mpdsRow(p)[i]]))) }, null, 2), "application/json");
    if (k === "openapi") downloadFile("dpcris-openapi-v1.yaml", `openapi: 3.0.3\ninfo: {title: MPC DPCRIS interface point (s.168), version: "1.0"}\npaths:\n  /dpcris/v1/parcels: {get: {summary: List parcels in the Minimum Parcel Data Set}}\n  /dpcris/v1/parcels/{parcel_id}/events: {get: {summary: Lifecycle events}}\n  /dpcris/v1/events: {post: {summary: Submit a lifecycle event, parameters: [{name: Idempotency-Key, in: header, required: true}]}}\n  /dpcris/v1/imports/csv: {post: {summary: Validated CSV import, schema mpds-1.0}}\n  /dpcris/v1/licences/{operator_id}: {get: {summary: Licence status from the MACRA licensing connector}}\ncomponents:\n  schemas:\n    Parcel:\n      type: object\n      properties: {${DP.MPDS.map((h) => h + ": {type: string}").join(", ")}}\n`, "text/yaml");
    if (k === "complaints-csv") downloadFile("dpcris-complaints.csv", toCSV([["ref", "filed", "parcel", "operator", "category", "details", "evidence_files", "evidence_sha256", "status"], ...DP.st.complaints.map((c) => [c.id, c.at, c.parcel, c.op, c.category, c.text, (c.evidence || []).map((e) => e.name).join(" | "), (c.evidence || []).map((e) => e.hash).join(" | "), c.status])]), "text/csv");
    if (k === "audit-csv") downloadFile("dpcris-audit-log.csv", toCSV([["seq", "time", "actor", "role", "action", "detail", "prev_hash", "hash"], ...DP.st.audit.map((e) => [e.seq, e.t, e.actor, e.role, e.action, e.detail, e.prev, e.hash])]), "text/csv");
    DP.audit(DP.who(), DP.st.session.role, "Export", k);
  }));
};

// ----- Geography: national, region, district and post office views (added 11 Dec 2026) -----
function dpGeoTable(P, A) {
  const f = dpGeo, lvl = GEO.level(f);
  const sum = (ps) => { const ss = ps.map((p) => DP.standard(p)); return { n: ps.length, on: Math.round((ss.filter((x) => x.status === "On time").length / Math.max(1, ss.length)) * 100), late: ss.filter((x) => x.status === "Delayed" || x.status === "Late").length, al: A.filter((a) => ps.some((p) => p.id === a.parcel)).length, rev: ps.reduce((a, p) => a + p.revenue, 0) }; };
  const row = (name, ps, link) => { const x = sum(ps); return `<tr><td>${link ? `<button class="link" data-geoset='${JSON.stringify(link)}'>${dpEsc(name)}</button>` : dpEsc(name)}</td><td class="r">${x.n}</td><td class="r">${x.on}%</td><td class="r">${x.late}</td><td class="r">${x.al}</td><td class="r">${dpMwk(x.rev)}</td></tr>`; };
  const touches = (p, d, u) => (p.origin === d && (!u || GEO.unitOf(p.origin, p.id + "o") === u)) || (p.dest === d && (!u || GEO.unitOf(p.dest, p.id + "d") === u));
  let body = "", title;
  if (lvl === "National") { title = "By region and district"; body = Object.entries(REGIONS).map(([r, ds]) => `<tr class="geo-region"><td colspan="6"><button class="link" data-geoset='${JSON.stringify({ region: r })}'><b>${r} Region</b></button></td></tr>` + row(r + " Region total", P.filter((p) => ds.includes(p.origin) || ds.includes(p.dest))) + ds.map((d) => row("↳ " + d, P.filter((p) => touches(p, d)), { region: r, district: d })).join("")).join(""); }
  else if (lvl === "Region") { title = "Districts in the " + f.region + " Region"; body = REGIONS[f.region].map((d) => row(d, P.filter((p) => touches(p, d)), { region: f.region, district: d })).join(""); }
  else { title = "Post offices in " + f.district; body = POST_UNITS[f.district].map((u) => row(u, P.filter((p) => touches(p, f.district, u)), { region: f.region, district: f.district, unit: u })).join(""); }
  return `<h2 class="section-title">${title}</h2><div class="table-wrap"><table><thead><tr><th>Area</th><th class="r">Parcels</th><th class="r">On time</th><th class="r">Delayed</th><th class="r">Alerts</th><th class="r">Revenue</th></tr></thead><tbody>${body}</tbody></table></div><p class="small muted">A parcel counts in an area when it is sent from or delivered to a post office there. Post office list is a sample; a live system loads MPC's register of offices.</p>`;
}
const dpBaseInsights = views.insights;
views.insights = () => GEO.withDemand(dpGeo, () => dpBaseInsights().replace('<div class="grid four kpis">', GEO.bar("geoIns", dpGeo) + (GEO.level(dpGeo) !== "National" ? `<p class="small muted">${dpEsc(GEO.label(dpGeo))}: products from the district shop${dpGeo.region && !dpGeo.district ? "s in this region" : ""}; service volumes are an estimated share of the national total until local models are trained.</p>` : "") + '<div class="grid four kpis">'));
const dpGeoPrevBind = extraBind;
extraBind = function (route, app) {
  dpGeoPrevBind(route, app);
  ["geoReg", "geoAgent", "geoIns"].forEach((id) => GEO.wire(app, id, () => dpGeo, dpSetGeo, render));
  app.querySelectorAll("[data-geoset]").forEach((b) => b.addEventListener("click", () => { const g = JSON.parse(b.dataset.geoset); dpSetGeo({ region: g.region || "", district: g.district || "", unit: g.unit || "" }); render(); }));
  GEO.groupSelects(app);
};
