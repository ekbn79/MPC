/* DPCRIS prototype · Layer 1 field capture app (POS-style, offline-first).
   Personal data on the device is kept in an AES-256-GCM box whose key is derived from the agent's PIN (PBKDF2).
   Only non-personal sync status sits in plain storage. Records reach Layer 2 only when synced. */
"use strict";
const FIELD = (() => {
  const { esc } = U; const { PAGES, ACT, FORM, toast, render } = UI;
  let key = null, mem = null, uidOpen = null, idleTimer = null, lastAct = Date.now();
  const devKey = (uid) => "dpcris2-dev-" + uid;
  const dev = (uid) => { try { return JSON.parse(localStorage.getItem(devKey(uid))) || null; } catch (e) { return null; } };
  const putDev = (uid, d) => localStorage.setItem(devKey(uid), JSON.stringify(d));
  async function unlock(uid, pin) {
    let d = dev(uid);
    if (!d) { d = { salt: U.b64(U.rand(16)), box: null, meta: [], online: true, fault: 0, seq: 0, tariffs: null, cachedAt: null }; putDev(uid, d); }
    key = await U.deviceKey(pin, d.salt); uidOpen = uid;
    mem = d.box ? await U.open(key, d.box) : { payloads: {}, cache: {} };
    // Cache the agent's tariff table and recent parcels for offline use (P1-05, P1-09).
    const u = DB.get("Users", uid);
    if (d.online !== false) {
      d.tariffs = DB.all("Tariffs").filter((t) => t.operator_id === u.operator_id).map(({ tariff_id, service_type, weight_min_exclusive_kg, weight_max_inclusive_kg, effective_from, effective_to, approved_charge_mwk, version, approval_status }) => ({ tariff_id, service_type, weight_min_exclusive_kg, weight_max_inclusive_kg, effective_from, effective_to, approved_charge_mwk, version, approval_status }));
      d.cachedAt = DB.nowIso();
      mem.cache = {};
      for (const p of DB.all("Parcels").filter((p) => p.operator_id === u.operator_id).slice(-150)) mem.cache[p.parcel_id] = cacheRow(p);
      putDev(uid, d); await persist();
    }
    bump();
  }
  const cacheRow = (p) => { const r = p.receiver_contact_id && E.contact(p.receiver_contact_id); return { parcel_id: p.parcel_id, status: p.current_status, service: p.service_type, dest: p.destination_district, origin: p.origin_district, receiver: r ? r.name : "", registered_at: p.registered_at, agent: p.agent_user_id, code: p.collection_code || null }; };
  async function persist() { if (!key) return; const d = dev(uidOpen); d.box = await U.seal(key, mem); putDev(uidOpen, d); }
  function lock(reason) { if (uidOpen) DB.appendAudit({ actor: uidOpen, role: "Operator agent", action: "Device locked", reason: reason || "Signed out" }); key = null; mem = null; uidOpen = null; }
  function bump() { lastAct = Date.now(); }
  ["click", "keydown", "touchstart"].forEach((e) => document.addEventListener(e, bump, true));
  setInterval(() => {
    if (!uidOpen) return;
    if (Date.now() - lastAct > DB.rv("RULE_IDLE") * 60e3) { DB.setSession("agent", null); lock("Idle for " + DB.rv("RULE_IDLE") + " min (RULE_IDLE)"); if (UI.route()[0] === "capture") { render(); toast("App locked after inactivity. Enter your PIN."); } }
  }, 5000);

  const agent = () => { const s = DB.session("agent"); return s && uidOpen === s.user_id && key ? DB.get("Users", s.user_id) : null; };
  const offlineTariff = (d, service, w, at) => (d.tariffs || []).filter((t) => t.service_type === service && w > t.weight_min_exclusive_kg && w <= t.weight_max_inclusive_kg && t.effective_from <= at && (!t.effective_to || t.effective_to >= at)).sort((a, b) => b.version - a.version)[0];

  // ---------- screens ----------
  const TABS = [["home", "Home"], ["new", "Register"], ["scan", "Scan"], ["mine", "My records"], ["sync", "Sync"], ["unit", "Unit"]];
  PAGES.capture = (tab = "home", arg) => {
    const s = DB.session("agent");
    if (s && !agent()) DB.setSession("agent", null);
    const u = agent();
    const side = `<div style="flex:1;min-width:280px"><div class="card"><h3>Layer 1 · Field capture (Track 1 workflow step 3: Service delivery)</h3>
      <p class="sm">A POS-style app for operator agents. It works without internet: records wait in an encrypted outbox and upload once, in order, when the network returns.</p>
      <ul class="sm"><li>P1-01 personal agent login, PIN, auto-lock after ${DB.rv("RULE_IDLE")} min idle</li><li>P1-02 to P1-05 minimum parcel data set, contacts with consent, district lists, tariff from Layer 2 (cached for offline)</li><li>P1-06/07 parcel ID with QR label; scan opens the parcel</li><li>P1-08 and P1-16 status events, failed delivery, return, cancellation, proof of collection, corrections</li><li>P1-09 to P1-11 offline-first, automatic sync with retry, sync status</li><li>P1-12 input checks · P1-13 encrypted device data, admin can disable an agent · P1-14 my records · P1-15 help</li></ul>
      <p class="xs mut">Demo agents come from the dataset's Users sheet (USR0001 to USR0012). Install on Android from the browser menu (Add to Home screen); a packaged APK is planned.</p></div>
      ${u ? deviceCard(u) : ""}</div>`;
    return `<h1>Field capture app</h1><div class="phone-wrap"><div class="phone"><div class="bar"><b>DPCRIS Agent</b>${u ? `<span class="net ${dev(u.user_id).online ? "on" : "off"}">${dev(u.user_id).online ? "Online" : "Offline"}</span>` : ""}</div>
      <div class="body">${u ? screen(u, tab, arg) : UI.gate("agent", "Agent sign-in")}</div>
      ${u ? `<div class="tabs">${TABS.map(([k, t]) => `<a href="#/capture/${k}" class="${tab === k ? "on" : ""}">${t}</a>`).join("")}</div>` : ""}</div>${side}</div>`;
  };
  function deviceCard(u) {
    const d = dev(u.user_id);
    return `<div class="card"><h3>What is stored on this device</h3><p class="xs">Encrypted outbox (AES-256-GCM, key from PIN via PBKDF2; never stored):</p><div class="mono" style="max-height:90px;overflow:auto;background:#f6f8fa;padding:6px;border-radius:6px">${esc((d.box && d.box.ct || "").slice(0, 400))}…</div>
      <p class="xs">Plain sync status only (no personal data): ${d.meta.length} item(s). Tariff table cached ${U.cat(d.cachedAt)}.</p></div>`;
  }
  function screen(u, tab, arg) {
    const d = dev(u.user_id), meta = d.meta;
    const head = `<div class="row xs mut" style="margin-bottom:6px">${esc(u.display_name)} · ${esc(E.opName(u.operator_id))} · ${esc((E.branch(u.branch_id) || {}).branch_name || "")}<span class="sp"></span><button class="btn s" data-act="signout" data-slot="agent">Lock</button></div>`;
    const cnt = (s) => meta.filter((m) => m.status === s).length;
    if (tab === "home") return head + `<div class="grid g3" style="grid-template-columns:1fr 1fr 1fr">${UI.kpi("Waiting", cnt("Waiting"))}${UI.kpi("Uploaded", cnt("Uploaded"), "", "ok")}${UI.kpi("Failed", cnt("Failed"), "", cnt("Failed") ? "bad" : "")}</div>
      <div class="card" style="margin-top:10px"><b>Network</b><p class="sm">${d.online ? "Online: records upload automatically." : "Offline: records are saved on the phone and upload later."}</p><button class="btn ${d.online ? "d" : "p"} big" data-act="fNet">${d.online ? "Switch network off (demo)" : "Switch network on"}</button></div>
      <a class="btn p big" href="#/capture/new" style="text-align:center">➕ Register a parcel</a><a class="btn big" href="#/capture/scan" style="text-align:center">📷 Scan a parcel</a>
      ${help("Start here", "Register every parcel at acceptance. Scan the label to record each step. If the network is off, keep working: the Sync tab shows what is waiting.")}`;
    if (tab === "new") return head + registerForm(u, d);
    if (tab === "label") return head + labelView(u, arg);
    if (tab === "scan") return head + scanView(u, d);
    if (tab === "parcel") return head + parcelView(u, d, decodeURIComponent(arg || ""));
    if (tab === "mine") return head + mineView(u, d, decodeURIComponent(arg || ""));
    if (tab === "sync") return head + syncView(u, d);
    if (tab === "unit") return head + unitView(u);
    return head;
  }
  const help = (t, body) => `<details class="help"><summary>❓ Help: ${esc(t)}</summary><p>${body}</p></details>`;
  const opts = (list, v) => list.map((x) => `<option ${x === v ? "selected" : ""}>${x}</option>`).join("");
  const distOpts = (v) => Object.entries(E.REGION).map(([r, ds]) => `<optgroup label="${r}">${ds.map((x) => `<option ${x === v ? "selected" : ""}>${x}</option>`).join("")}</optgroup>`).join("");
  function contactFields(who) {
    return `<fieldset style="border:1px solid var(--line);border-radius:8px;margin:8px 0;padding:6px 8px"><legend class="sm"><b>${who === "s" ? "Sender" : "Receiver"}</b></legend>
      <label>Name *</label><input name="${who}_name" required>
      <label>Phone *</label><input name="${who}_phone" inputmode="tel" placeholder="0991234567" required>
      <label>Email</label><input name="${who}_email" type="email" placeholder="optional">
      <label>WhatsApp number</label><input name="${who}_wa" inputmode="tel" placeholder="optional">
      <label>Parcel alerts? *</label><select name="${who}_consent" required><option value="">Ask the person</option><option value="yes">Yes, send alerts</option><option value="no">No alerts</option></select>
      <label>Alert channel</label><select name="${who}_ch"><option>SMS</option><option>WhatsApp</option><option>Email</option></select></fieldset>`;
  }
  function registerForm(u, d) {
    const b = E.branch(u.branch_id) || {};
    return `<h3>Register a parcel</h3>${help("Registering", "Fill every field marked *. Ask both people if they want alerts (yes or no) and how. The tariff appears from the approved table; record the charge you actually took. Save gives a parcel ID and a QR label.")}
      <form data-form="fReg" id="fReg"><div class="fg"><div><label>Service *</label><select name="service" data-chg="fTariff">${opts(["Standard", "Express"])}</select></div><div><label>Weight (kg) *</label><input name="weight" inputmode="decimal" value="1" data-chg="fTariff" required></div></div>
      <div class="fg"><div><label>Pieces</label><input name="pieces" inputmode="numeric" value="1"></div><div><label>Origin district *</label><select name="origin" required>${distOpts(b.district)}</select></div></div>
      <label>Destination district *</label><select name="dest" required data-chg="fTariff"><option value="">Choose</option>${distOpts("")}</select>
      ${contactFields("s")}${contactFields("r")}
      <div class="card" style="padding:8px" id="tarBox">${tariffBox(u, d, "Standard", 1)}</div>
      <label>Charge recorded (MWK) *</label><input name="charge" inputmode="numeric" required value="${(offlineTariff(d, "Standard", 1, DB.nowIso()) || {}).approved_charge_mwk || ""}">
      <div id="fErr" class="err"></div><button class="btn p big">Save parcel</button></form>`;
  }
  function tariffBox(u, d, svc, w) {
    const t = offlineTariff(d, svc, +w, DB.nowIso());
    return t ? `<div class="sm">Approved tariff <b>${U.mwk(t.approved_charge_mwk)}</b> · ${t.tariff_id} v${t.version} · ${svc}, up to ${t.weight_max_inclusive_kg} kg<div class="xs mut">From Layer 2 tariff table, cached ${U.cat(d.cachedAt)}${d.online ? "" : " (offline copy)"}</div></div>` : `<div class="sm err">No approved tariff for ${esc(svc)} at ${esc(w)} kg. Parcels over 5 kg are outside the test tariff.</div>`;
  }
  ACT.fTariff = () => { const f = document.getElementById("fReg"); const u = agent(); if (!f || !u) return; const d = dev(u.user_id); document.getElementById("tarBox").innerHTML = tariffBox(u, d, f.service.value, f.weight.value); const t = offlineTariff(d, f.service.value, +f.weight.value, DB.nowIso()); if (t) f.charge.value = t.approved_charge_mwk; };
  FORM.fReg = async (f) => {
    const u = agent(); if (!u) return render();
    const d = dev(u.user_id);
    const c = (w) => ({ name: f[w + "_name"].value.trim(), phone: f[w + "_phone"].value.replace(/\s/g, ""), email: f[w + "_email"].value.trim(), whatsapp: f[w + "_wa"].value.replace(/\s/g, ""), consent: f[w + "_consent"].value === "" ? undefined : f[w + "_consent"].value === "yes", channel: f[w + "_ch"].value });
    d.seq = (d.seq || 0) + 1;
    let pid; do { pid = "F" + String(+u.user_id.replace(/\D/g, "")).padStart(2, "0") + String(d.seq).padStart(4, "0"); if (DB.get("Parcels", pid) || mem.payloads[pid]) d.seq++; else break; } while (true);
    const dest = f.dest.value, b = DB.all("Branches").find((x) => x.operator_id === u.operator_id && x.district === dest);
    const rec = { parcel_id: pid, operator_id: u.operator_id, agent_user_id: u.user_id, branch_id: u.branch_id, service_type: f.service.value, chargeable_weight_kg: +f.weight.value, actual_weight_kg: +f.weight.value, pieces: +f.pieces.value || 1, origin_district: f.origin.value, destination_district: dest, collection_point: b ? `${b.branch_name} (${b.district})` : `${dest} collection point`, charge_mwk: f.charge.value === "" ? "" : +f.charge.value, registered_at: DB.nowIso(), qr_value: "QR:" + pid, sender: c("s"), receiver: c("r"), captured_offline: !d.online, collection_code: U.code6() };
    const errs = E.validateParcel(rec, { operator_id: u.operator_id, requireContacts: true });
    if (errs.length) { document.getElementById("fErr").innerHTML = errs.map((e) => "• " + esc(e[1])).join("<br>"); d.seq--; putDev(u.user_id, d); return; }
    putDev(u.user_id, d);
    await enqueue(u, "parcel", pid, rec);
    mem.cache[pid] = { parcel_id: pid, status: "Registered", service: rec.service_type, dest, origin: rec.origin_district, receiver: rec.receiver.name, registered_at: rec.registered_at, agent: u.user_id, code: rec.collection_code, local: true };
    await persist();
    location.hash = "#/capture/label/" + pid;
  };
  async function enqueue(u, kind, ref, payload) {
    const d = dev(u.user_id), qid = "Q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    d.meta.push({ qid, kind, ref, label: kind === "parcel" ? "New parcel" : payload.status, status: "Waiting", attempts: 0, created: DB.nowIso(), last_error: null, unitScan: kind === "event" && /:In transit:/.test(payload.idempotency_key || "") ? payload.branch_id : null });
    putDev(u.user_id, d); mem.payloads[qid] = payload; await persist();
    if (d.online) setTimeout(() => sync(u.user_id), 300);
  }
  function labelView(u, pid) {
    const c = mem.cache[pid] || {};
    return `<div class="label"><div class="sm"><b>${esc(E.opName(u.operator_id))}</b></div>${U.qrSvg("QR:" + pid, 5)}<div style="font-size:20px;font-weight:700;letter-spacing:1px">${esc(pid)}</div><div class="sm">${esc(c.origin)} → ${esc(c.dest)} · ${esc(c.service)}</div><div class="xs mut">Registered ${U.cat(c.registered_at)}</div></div>
      <p class="sm okc">Saved${dev(u.user_id).online ? " and queued for upload." : " on the phone. It will upload when the network returns."}</p>
      <div class="banner sm"><b>Attach this QR label to the item now.</b> It is scanned at every service unit on the way. Each scan updates the sender, the receiver and your unit (the sending unit).</div>
      <div class="row"><button class="btn p" data-act="fPrint">Print label / receipt</button><a class="btn" href="#/capture/parcel/${pid}">Open parcel</a><a class="btn" href="#/capture/new">Next parcel</a></div>`;
  }
  ACT.fPrint = () => window.print();
  function scanView(u, d) {
    return `<h3>Scan a parcel</h3>${help("Scanning", "Point the camera at the QR label, or upload a photo of it. You can also type the parcel ID. Scanning opens the parcel so you can record the next step, even offline.")}
      <div class="row"><button class="btn p" data-act="fCam">📷 Use camera</button><label class="btn" style="margin:0">🖼 Photo of label<input type="file" accept="image/*" capture="environment" data-chg="fImg" style="display:none"></label></div>
      <video id="fVid" playsinline style="width:100%;display:none;border-radius:8px;margin-top:8px"></video>
      <form data-form="fScan" style="margin-top:10px"><label>Or type the parcel ID</label><input name="code" placeholder="e.g. P0001 or F010001"><button class="btn big">Open</button></form>
      <p class="xs mut">Parcels in this phone's offline cache: ${Object.keys(mem.cache).length}</p>`;
  }
  const openCode = (raw) => { const isQr = /^QR:/i.test(String(raw || "")); const pid = String(raw || "").replace(/^QR:/i, "").trim().toUpperCase(); if (!pid) return; lastScan = { pid, how: isQr ? "QR scan" : "Typed ID", at: Date.now() }; location.hash = "#/capture/parcel/" + encodeURIComponent(pid); };
  let lastScan = null;
  const scanHow = (pid) => (lastScan && lastScan.pid === pid && Date.now() - lastScan.at < 10 * 60e3 ? lastScan.how : "Opened from list");
  FORM.fScan = (f) => openCode(f.code.value);
  ACT.fImg = async (el) => { const file = el.files[0]; if (!file) return; const t0 = performance.now(); const r = await U.decodeImage(file); if (!r) return toast("No QR code found in the photo."); toast(`Scanned ${esc(r)} in ${Math.round(performance.now() - t0)} ms`); openCode(r); };
  ACT.fCam = async () => {
    const v = document.getElementById("fVid");
    if (!navigator.mediaDevices) return toast("Camera not available here. Use a photo or type the ID.");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      v.srcObject = stream; v.style.display = "block"; await v.play();
      const det = "BarcodeDetector" in window ? new BarcodeDetector({ formats: ["qr_code"] }) : null;
      const c = document.createElement("canvas"), x = c.getContext("2d");
      const tick = async () => {
        if (!v.isConnected) return stream.getTracks().forEach((t) => t.stop());
        let val = null;
        if (det) { const r = await det.detect(v).catch(() => []); if (r[0]) val = r[0].rawValue; }
        else if (v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; x.drawImage(v, 0, 0); const d = x.getImageData(0, 0, c.width, c.height); const r = jsQR(d.data, d.width, d.height); if (r) val = r.data; }
        if (val) { stream.getTracks().forEach((t) => t.stop()); openCode(val); } else requestAnimationFrame(tick);
      };
      tick();
    } catch (e) { toast("Camera blocked: " + esc(e.message)); }
  };
  function localStatus(pid) {
    // Server status plus this phone's queued (not yet uploaded) events.
    const p = DB.get("Parcels", pid), c = mem.cache[pid];
    let st = p ? p.current_status : c ? c.status : null;
    const d = dev(uidOpen); const q = d.meta.filter((m) => m.ref === pid && m.kind === "event" && m.status !== "Uploaded");
    if (q.length) st = q[q.length - 1].label;
    return st;
  }
  function parcelView(u, d, pid) {
    const p = DB.get("Parcels", pid), c = mem.cache[pid];
    if (p && p.operator_id !== u.operator_id) { E.readParcel({ ...u }, pid, "field app scan"); return `<p class="err">Parcel ${esc(pid)} belongs to another operator. You cannot open it.</p>`; }
    if (!p && !c) return `<p class="err">Parcel ${esc(pid)} not found${d.online ? "" : " in the offline cache"}.</p><a class="btn" href="#/capture/scan">Back</a>`;
    const st = localStatus(pid), i = E.LIFE.indexOf(st);
    const next = i >= 0 && i < 4 ? E.LIFE[i + 1] : null;
    const evs = p ? E.events(pid) : [];
    const queued = d.meta.filter((m) => m.ref === pid && m.status !== "Uploaded");
    return `<h3>${esc(pid)}</h3><div class="sm">${esc((p || {}).origin_district || c.origin)} → ${esc((p || {}).destination_district || c.dest)} · ${esc((p || {}).service_type || c.service)} · Receiver: ${esc(c ? c.receiver : (E.contact(p.receiver_contact_id) || {}).name || "")}</div>
      <p>Status: <b>${esc(st)}</b>${queued.length ? ` <span class="b warn">${queued.length} change(s) waiting to upload</span>` : ""}</p>
      <div class="banner sm">You are at <b>${esc(E.unitName(u.branch_id) || "your unit")}</b>. Recording a scan here updates the sender, the receiver and the sending unit.</div>
      ${next && next !== "Collected" ? `<button class="btn p big" data-act="fEv" data-pid="${pid}" data-st="${next}">Record: ${next}</button>` : ""}
      ${(st === "Dispatched" || st === "In transit") && !(p && E.events(pid).some((e) => e.branch_id === u.branch_id && e.status === "In transit")) && !d.meta.some((m) => m.ref === pid && m.unitScan === u.branch_id) ? `<button class="btn big" data-act="fEv" data-pid="${pid}" data-st="In transit" data-unit="1">Scanned passing through this unit (in transit)</button>` : ""}
      ${next === "Collected" || st === "Arrived at collection point" ? `<form data-form="fCollect" data-pid="${pid}" class="card" style="padding:8px"><b>Record collection</b>${help("Recording a collection", "Check the collector's ID. Type their full name and the collection code the receiver got in their arrival alert. If they have no code, tick ID checked and write the ID type.")}
        <label>Collector's full name *</label><input name="who" required><label>Collection code from the alert</label><input name="code" inputmode="numeric" maxlength="6"><label><input type="checkbox" name="idok" style="width:auto"> ID document checked instead (write ID type below)</label><input name="idtype" placeholder="e.g. National ID"><button class="btn p big">Record: Collected</button></form>` : ""}
      ${!E.CLOSED.includes(st) ? `<details><summary>Exception: failed delivery, return or cancellation</summary><form data-form="fExc" data-pid="${pid}"><label>What happened</label><select name="st">${opts(E.EXC)}</select><label>Reason *</label><input name="reason" required placeholder="e.g. Receiver not at address"><label>Authorised by (cancellations)</label><input name="auth" placeholder="Supervisor name"><button class="btn d big">Record exception</button></form></details>` : ""}
      ${evs.length ? `<details><summary>Correct the last event</summary><form data-form="fFix" data-pid="${pid}"><p class="xs">History is never deleted. A correction is added on top and points to the original.</p><label>Correct status to</label><select name="st">${opts(E.STATUSES)}</select><label>Reason *</label><input name="reason" required><button class="btn big">Add correction</button></form></details>` : ""}
      <h3 style="margin-top:12px">History</h3><div class="tl">${evs.map((e) => `<div class="sm"><b>${esc(e.status)}</b>${e.correction_of ? " (correction)" : ""} · ${U.cat(e.occurred_at)} · ${esc(E.unitName(e.branch_id) || e.district || "")}${e.scan ? " · " + esc(e.scan) : ""}${e.collector_name ? " · " + esc(e.collector_name) : ""}${e.reason ? " · " + esc(e.reason) : ""}${e.out_of_order ? ' <span class="b warn">late upload, re-ordered</span>' : ""}</div>`).join("")}${queued.map((m) => `<div class="sm mut"><b>${esc(m.label)}</b> · waiting to upload</div>`).join("")}</div>`;
  }
  async function addEvent(u, pid, ev) {
    const d = dev(u.user_id), b = E.branch(u.branch_id) || {};
    const payload = { parcel_id: pid, status: ev.status, occurred_at: DB.nowIso(), user_id: u.user_id, district: ev.district || b.district, collector_name: ev.collector_name || null, reason: ev.reason || null, proof: ev.proof || null, correction_of: ev.correction_of || null, idempotency_key: ev.idem || `${pid}:${ev.status}`, branch_id: u.branch_id, scan: scanHow(pid) };
    await enqueue(u, "event", pid, payload);
    if (mem.cache[pid]) mem.cache[pid].status = ev.status;
    await persist();
    toast(`${esc(ev.status)} recorded for ${esc(pid)}${d.online ? "" : " (saved offline)"}`);
    render();
  }
  ACT.fEv = (el) => { const u = agent(); const st = el.dataset.st; const pid = el.dataset.pid; const ev = { status: st };
    if (el.dataset.unit) { const b = E.branch(u.branch_id) || {}; return addEvent(u, pid, { status: "In transit", district: b.district, idem: `${pid}:In transit:${u.branch_id}`, unitScan: u.branch_id }); } if (st === "Arrived at collection point") { const p = DB.get("Parcels", pid); ev.district = p ? p.destination_district : (mem.cache[pid] || {}).dest; } if (st === "In transit") { const p = DB.get("Parcels", pid); ev.district = p ? p.origin_district : undefined; } return addEvent(u, pid, ev); };
  FORM.fCollect = (f) => {
    const u = agent(), pid = f.dataset.pid, p = DB.get("Parcels", pid), c = mem.cache[pid] || {};
    const expect = (p && p.collection_code) || c.code;
    if (!f.who.value.trim()) return toast("Collector's name is required.");
    let proof;
    if (f.code.value) { if (expect && f.code.value !== expect) { DB.appendAudit({ actor: u.user_id, role: u.role, operator_id: u.operator_id, action: "Collection code check", entity_type: "Parcel", entity_id: pid, outcome: "Denied", reason: "Wrong code" }); return toast("Collection code does not match. Check ID instead."); } proof = "Collection code verified (hash " + U.sha256(pid + f.code.value).slice(0, 12) + ")"; }
    else if (f.idok.checked && f.idtype.value.trim()) proof = "ID checked: " + f.idtype.value.trim();
    else return toast("Enter the collection code, or tick ID checked and write the ID type.");
    return addEvent(u, pid, { status: "Collected", collector_name: f.who.value.trim(), proof, district: p ? p.destination_district : c.dest });
  };
  FORM.fExc = (f) => { const u = agent(); if (f.st.value === "Cancelled" && !f.auth.value.trim()) return toast("A cancellation needs the name of the person who authorised it."); return addEvent(u, f.dataset.pid, { status: f.st.value, reason: f.reason.value.trim() + (f.auth.value ? " · authorised by " + f.auth.value.trim() : "") }); };
  FORM.fFix = (f) => { const u = agent(); const pid = f.dataset.pid; const last = E.events(pid).pop(); return addEvent(u, pid, { status: f.st.value, reason: "Correction: " + f.reason.value.trim(), correction_of: last && last.event_id, idem: `${pid}:${f.st.value}:fix:${Date.now()}` }); };
  function mineView(u, d, q) {
    q = (q || "").toLowerCase();
    const rows = Object.values(mem.cache).filter((c) => c.agent === u.user_id || c.local).filter((c) => !q || c.parcel_id.toLowerCase().includes(q) || (c.receiver || "").toLowerCase().includes(q)).sort((a, b) => (b.registered_at || "").localeCompare(a.registered_at || "")).slice(0, 40);
    return `<h3>My records</h3><form data-form="fMine"><input name="q" value="${esc(q)}" placeholder="Search parcel ID or receiver name"></form>
      ${rows.map((c) => `<a href="#/capture/parcel/${c.parcel_id}" style="display:block;text-decoration:none;color:inherit;border-bottom:1px solid var(--line);padding:6px 0"><b>${esc(c.parcel_id)}</b> · ${esc(localStatus(c.parcel_id))}<div class="xs mut">${esc(c.receiver)} · ${esc(c.origin)} → ${esc(c.dest)} · ${U.cat(c.registered_at)}</div></a>`).join("") || '<p class="mut sm">No records.</p>'}`;
  }
  FORM.fMine = (f) => { location.hash = "#/capture/mine/" + encodeURIComponent(f.q.value); };
  function unitView(u) {
    const rows = DB.all("Notifications").filter((n) => n.recipient_id === u.branch_id).slice(-25).reverse();
    return `<h3>Unit inbox · ${esc(E.unitName(u.branch_id) || u.branch_id)}</h3>${help("Unit inbox", "Parcels sent from this unit are scanned at every service unit on the way. Each scan made elsewhere appears here, so the sending unit always knows where its parcels are.")}
      ${rows.length ? rows.map((n) => `<div class="card" style="padding:8px;margin:6px 0"><div class="xs mut">${U.cat(n.created_at)} · ${esc(n.parcel_id || "")}</div><div class="sm">${esc(n.message || n.event_type)}</div></div>`).join("") : '<p class="sm mut">No scans from other units yet. Updates appear here when parcels sent from this unit are scanned elsewhere.</p>'}`;
  }
  function syncView(u, d) {
    return `<h3>Sync status</h3>${help("If a sync fails", "Do nothing: failed uploads retry by themselves, in order, every few seconds. If items stay Failed for long, check the network, then press Sync now. Nothing is lost and nothing is sent twice.")}
      <div class="row"><button class="btn p" data-act="fSync">Sync now</button><button class="btn" data-act="fFault">${d.fault ? "Server errors on (" + d.fault + ")" : "Simulate 2 server errors"}</button><button class="btn" data-act="fReplay">Resend last upload</button></div>
      <div class="tw" style="margin-top:8px"><table><thead><tr><th>Item</th><th>Status</th><th>Tries</th></tr></thead><tbody>${d.meta.slice().reverse().map((m) => `<tr><td>${esc(m.ref)}<div class="xs mut">${esc(m.label)} · ${U.cat(m.created)}</div></td><td>${U.badge(m.status, { Uploaded: "ok", Waiting: "warn", Failed: "bad", Rejected: "bad" }[m.status])}${m.last_error ? '<div class="xs err">' + esc(m.last_error) + "</div>" : ""}${m.result ? '<div class="xs mut">' + esc(m.result) + "</div>" : ""}</td><td>${m.attempts}</td></tr>`).join("") || '<tr><td colspan="3" class="mut">Nothing yet.</td></tr>'}</tbody></table></div>`;
  }
  ACT.fNet = async () => { const u = agent(); const d = dev(u.user_id); d.online = !d.online; putDev(u.user_id, d); DB.appendAudit({ actor: u.user_id, role: u.role, operator_id: u.operator_id, action: "Device network " + (d.online ? "on" : "off") + " (demo)" }); if (d.online) await sync(u.user_id); render(); };
  ACT.fFault = () => { const u = agent(); const d = dev(u.user_id); d.fault = d.fault ? 0 : 2; putDev(u.user_id, d); render(); };
  ACT.fSync = async () => { const u = agent(); const r = await sync(u.user_id, true); toast(r); render(); };
  ACT.fReplay = () => {
    const u = agent(); const d = dev(u.user_id); const m = d.meta.filter((x) => x.status === "Uploaded").pop(); if (!m) return toast("Nothing uploaded yet.");
    const pl = mem.payloads[m.qid]; if (!pl) return toast("Payload already cleared from the device.");
    const ctx = { actor: u.user_id, role: "Operator agent", operator_id: u.operator_id, source: "Field app (replay)", requireContacts: true };
    const r = m.kind === "parcel" ? E.ingestParcel(pl, ctx) : E.ingestEvent(pl, ctx);
    toast(`Replayed ${esc(m.ref)}: server answered <b>${esc(r.status)}</b>${r.status === "duplicate" ? " (no new record stored)" : ""}`);
  };
  let syncing = false;
  async function sync(uid, manual) {
    if (syncing || !key || uid !== uidOpen) return "Locked";
    const d = dev(uid); if (!d.online) return "Offline: records stay on the phone.";
    syncing = true; let up = 0, fail = 0;
    const u = DB.get("Users", uid);
    if (u.account_status !== "Active") { syncing = false; return "Account disabled: upload refused."; }
    for (const m of d.meta) {
      if (m.status === "Uploaded" || m.status === "Rejected") continue;
      if (!manual && m.status === "Failed" && m.next && Date.now() < m.next) break; // back-off, keep order
      m.attempts++;
      if (d.fault > 0) { d.fault--; m.status = "Failed"; m.last_error = "Server error 503 (simulated)"; m.next = Date.now() + Math.min(30e3, 2000 * 2 ** m.attempts); fail++; break; }
      const pl = mem.payloads[m.qid];
      const ctx = { actor: uid, role: "Operator agent", operator_id: u.operator_id, source: pl.captured_offline || m.kind === "event" && !d.online ? "Offline field app" : "Field app", requireContacts: true };
      const r = m.kind === "parcel" ? E.ingestParcel(pl, ctx) : E.ingestEvent(pl, ctx);
      if (r.status === "rejected") { m.status = "Rejected"; m.last_error = r.errors.map((e) => e[1]).join("; "); fail++; continue; }
      m.status = "Uploaded"; m.result = r.status === "duplicate" ? "Server already had it (stored once)" : "Stored in Layer 2"; m.last_error = null; m.uploaded = DB.nowIso(); up++;
    }
    putDev(uid, d); syncing = false;
    if (up) { E.scan(); DB.save(true); }
    return up || fail ? `Sync: ${up} uploaded${fail ? ", " + fail + " failed (will retry)" : ""}` : "Nothing to upload.";
  }
  setInterval(async () => { if (uidOpen) { const d = dev(uidOpen); if (d.online && d.meta.some((m) => m.status === "Waiting" || m.status === "Failed")) { const r = await sync(uidOpen); if (/uploaded/.test(r) && UI.route()[0] === "capture") { render(true); toast(r); } } } }, 4000);
  return { unlock, lock, sync, dev };
})();
