/* DPCRIS prototype · Layer 4 consumer app: verified tracking, alerts, chatbot, complaints, satisfaction, consent. */
"use strict";
const CUST = (() => {
  const { esc } = U; const { PAGES, ACT, FORM, toast, render } = UI;
  const otp = {};
  const me = () => { const s = DB.session("customer"); return s && s.contact_ids ? s : null; };
  const myParcels = (s) => DB.all("Parcels").filter((p) => s.contact_ids.includes(p.sender_contact_id) || s.contact_ids.includes(p.receiver_contact_id)).sort((a, b) => b.registered_at.localeCompare(a.registered_at));
  const roleIn = (s, p) => (s.contact_ids.includes(p.sender_contact_id) ? "Sender" : "Receiver");
  const cacheKey = (s) => "dpcris2-cust-cache-" + U.sha256(s.phone).slice(0, 12);
  const offline = () => !!DB.st.misc.custOffline;

  PAGES.customer = (tab = "home", arg) => {
    const s = me();
    const side = `<div style="flex:1;min-width:280px"><div class="card"><h3>Layer 4 · Customer experience (workflow step 5)</h3>
      <p class="sm">Senders and receivers verify with a one-time code sent to the phone number on the parcel, then see only their own parcels.</p>
      <ul class="sm"><li>P4-01/02 arrival and collection alerts to both people · P4-03 SMS, WhatsApp or email as chosen · P4-04 delivery log and retry · P4-05 consent respected</li>
      <li>P4-06 identity check · P4-07/08 chatbot, English and Chichewa, refuses other people's parcels</li><li>P4-09/10 mobile app with last known status offline · P4-11 consent settings · P4-12 other party partly hidden</li><li>P4-13 complaints with or without a parcel, evidence, tracking, reopening · P4-14 delivery and complaint-resolution ratings kept apart</li></ul>
      <p class="xs mut">Demo people come from the dataset's Contacts sheet. Try the receiver of P0004 (phone TEST-PHONE-CON0008) or the sender of P0001 (TEST-PHONE-CON0001). Phone tokens are fictional; nothing is sent to real services.</p>
      <p class="xs mut">Android and iOS: this app is a mobile web app that installs from the browser on both; native store packages are a build-phase item.</p></div>
      ${s ? `<div class="card"><h3>Demo controls</h3><button class="btn" data-act="cNet">${offline() ? "Switch network on" : "Switch network off"}</button></div>` : ""}</div>`;
    return `<h1>Customer app</h1><div class="phone-wrap"><div class="phone"><div class="bar"><b>Parcel tracker</b>${s ? `<span class="net ${offline() ? "off" : "on"}">${offline() ? "Offline" : "Online"}</span>` : ""}</div>
      <div class="body">${s ? screen(s, tab, arg) : signin()}</div>${s ? `<div class="tabs">${[["home", "Parcels"], ["inbox", "Alerts"], ["chat", "Chat"], ["cases", "Complaints"], ["consent", "Settings"]].map(([k, t]) => `<a href="#/customer/${k}" class="${tab === k ? "on" : ""}">${t}</a>`).join("")}</div>` : ""}</div>${side}</div>`;
  };
  function signin() {
    const p = otp.pending;
    if (p) return `<h3>Enter the code</h3><p class="sm">We sent a 6-digit code by SMS to ${esc(U.maskPhone(p.phone))}.</p><form data-form="cOtp"><input name="code" inputmode="numeric" maxlength="6" required autocomplete="one-time-code"><button class="btn p big">Verify</button></form><button class="btn s" data-act="cCancel">Use another number</button>`;
    return `<h3>Track your parcels</h3><p class="sm">Enter the phone number on your parcel. We will send a one-time code before showing any details.</p>
      <form data-form="cPhone"><label>Phone number</label><input name="phone" placeholder="e.g. TEST-PHONE-CON0008" required><button class="btn p big">Send code</button></form>
      <details class="help"><summary>No phone? Track one parcel</summary><form data-form="cPhone"><label>Parcel ID</label><input name="pid" placeholder="P0004"><input type="hidden" name="phone" value=""><button class="btn big">Send code to the phone on this parcel</button></form></details>`;
  }
  FORM.cPhone = (f) => {
    let phone = (f.phone.value || "").trim();
    if (f.pid && f.pid.value) {
      const p = DB.get("Parcels", f.pid.value.trim().toUpperCase());
      const c = p && E.contact(p.receiver_contact_id);
      if (!c || !c.phone_token) return toast("If that parcel exists, a code has been sent to the phone on it.");
      phone = c.phone_token;
    }
    const cs = DB.all("Contacts").filter((c) => c.phone_token && c.phone_token.toUpperCase() === phone.toUpperCase());
    const lim = DB.st.misc.otpRate = DB.st.misc.otpRate || {}; const k = U.sha256(phone).slice(0, 10), m = Math.floor(Date.now() / 60000);
    lim[k] = lim[k] && lim[k].m === m ? { m, n: lim[k].n + 1 } : { m, n: 1 };
    if (lim[k].n > 5) return toast("Too many requests. Wait a minute.");
    if (!cs.length) { DB.save(); return toast("If that number is on a parcel, a code has been sent."); } // no account enumeration
    const code = U.code6();
    otp.pending = { phone, hash: U.sha256(code), exp: Date.now() + 300e3, tries: 0, contact_ids: cs.map((c) => c.contact_id) };
    E.notify({ event_type: "Verification code", recipient_id: cs[0].contact_id, channel: "SMS", message: `Your DPCRIS code is ${code}. It expires in 5 minutes.`, dedupe: "OTP:" + cs[0].contact_id + ":" + Date.now() });
    toast(`Simulated SMS to ${esc(U.maskPhone(phone))}: code <b>${code}</b>`, 12000);
    render();
  };
  FORM.cOtp = (f) => {
    const p = otp.pending;
    if (!p || Date.now() > p.exp) { otp.pending = null; render(); return toast("Code expired."); }
    if (U.sha256(f.code.value.trim()) !== p.hash) { p.tries++; DB.appendAudit({ actor: "customer", role: "Customer", action: "Identity check", outcome: "Denied", reason: "Wrong code" }); if (p.tries >= 3) { otp.pending = null; render(); } return toast("Wrong code. No details shown."); }
    DB.setSession("customer", { contact_ids: p.contact_ids, phone: p.phone, role: "Customer" });
    DB.appendAudit({ actor: p.contact_ids[0], role: "Customer", action: "Identity verified (one-time code)" });
    otp.pending = null; render();
  };
  ACT.cCancel = () => { otp.pending = null; render(); };
  ACT.cNet = () => { DB.st.misc.custOffline = !offline(); DB.save(true); render(); };
  ACT.cOut = () => { DB.setSession("customer", null); render(); };

  function screen(s, tab, arg) {
    const head = `<div class="row xs mut">Verified: ${esc(U.maskPhone(s.phone))}<span class="sp"></span><button class="btn s" data-act="cOut">Sign out</button></div>`;
    if (offline()) {
      let c = null; try { c = JSON.parse(localStorage.getItem(cacheKey(s))); } catch (e) { /* none */ }
      return head + `<div class="banner">You are offline. Showing the last saved status${c ? " from " + U.cat(c.at) : ""}.</div>` + (c ? c.rows.map((r) => `<div class="card" style="padding:8px"><b>${esc(r.id)}</b> · ${esc(r.status)}<div class="xs mut">Saved ${U.cat(c.at)}</div></div>`).join("") : '<p class="mut">Nothing saved yet.</p>');
    }
    const ps = myParcels(s);
    try { localStorage.setItem(cacheKey(s), JSON.stringify({ at: DB.nowIso(), rows: ps.slice(0, 10).map((p) => ({ id: p.parcel_id, status: p.current_status })) })); } catch (e) { /* full */ }
    if (tab === "home") return head + `<h3>My parcels</h3>${ps.map((p) => { const d = E.delay(p); return `<a href="#/customer/p/${p.parcel_id}" style="display:block;text-decoration:none;color:inherit" class="card"><b>${esc(p.parcel_id)}</b> <span class="b info">${roleIn(s, p)}</span><div class="sm">${esc(p.current_status)} · ${UI.stateBadge(d.state)}</div><div class="xs mut">${esc(p.origin_district)} → ${esc(p.destination_district)} · ${esc(E.opName(p.operator_id))}</div></a>`; }).join("") || '<p class="mut">No parcels on this number.</p>'}`;
    if (tab === "p") return head + parcel(s, decodeURIComponent(arg));
    if (tab === "inbox") return head + inbox(s);
    if (tab === "chat") return head + chat(s);
    if (tab === "cases") return head + cases(s, arg);
    if (tab === "consent") return head + consent(s);
    return head;
  }
  function parcel(s, pid) {
    const p = E.readParcel({ role: "Customer", contact_ids: s.contact_ids, contact_id: s.contact_ids.find((c) => true), user_id: s.contact_ids[0], ...{} }, pid, "customer app");
    const mine = p || (DB.get("Parcels", pid) && myParcels(s).find((x) => x.parcel_id === pid));
    if (!mine) return `<p class="err">No details: this parcel is not linked to your verified number.</p>`;
    const q = mine, role = roleIn(s, q), other = E.contact(role === "Sender" ? q.receiver_contact_id : q.sender_contact_id) || {};
    const d = E.delay(q), evs = E.events(pid), sat = DB.all("Satisfaction").find((x) => x.parcel_id === pid && s.contact_ids.includes(x.contact_id) && x.survey_type === "Delivery");
    const myC = s.contact_ids.find((c) => c === q.sender_contact_id || c === q.receiver_contact_id), cons = E.consentFor(myC, pid);
    return `<h3>${esc(pid)}</h3><p class="sm">${esc(E.opName(q.operator_id))} · ${esc(q.service_type)} · You are the <b>${role.toLowerCase()}</b></p>
      <div class="card" style="padding:8px"><div><b>${esc(q.current_status)}</b> ${UI.stateBadge(d.state)}</div><div class="sm">Expected by ${U.cat(q.promised_at)}</div><div class="sm">Collect at: ${esc(E.collectionPoint(q))}</div><div class="sm">Charge: ${U.mwk(q.charge_mwk)}</div></div>
      <p class="xs mut">${role === "Sender" ? "Receiver" : "Sender"}: ${esc(other.name || "—")} · ${esc(U.maskPhone(other.phone_token))} · ${esc(U.maskEmail(other.email))}</p>
      <div class="tl">${evs.map((e) => `<div class="sm"><b>${esc(e.status)}</b> · ${U.cat(e.occurred_at)} · ${esc(E.unitName(e.branch_id) || e.district || "")}</div>`).join("")}</div>
      <div class="sm">Alerts for this parcel: ${cons && cons.consented && !cons.withdrawn_at ? `on (${esc(cons.preferred_channel)})` : "off"} · <a href="#/customer/consent">change</a></div>
      ${q.current_status === "Collected" ? (sat ? `<p class="sm okc">Thank you: you rated delivery ${sat.rating_1_to_5}/5.</p>` : `<form data-form="cRate" data-pid="${pid}" data-type="Delivery" class="card" style="padding:8px"><b>Rate this delivery</b><select name="rating">${[5, 4, 3, 2, 1].map((n) => `<option>${n}</option>`).join("")}</select><input name="fb" placeholder="Comment (optional)"><button class="btn p">Send rating</button></form>`) : ""}
      <a class="btn big" href="#/customer/cases/new-${pid}" style="text-align:center">Make a complaint about this parcel</a>`;
  }
  FORM.cRate = (f) => {
    const s = me(); const pid = f.dataset.pid, cid = f.dataset.cid;
    let o;
    if (f.dataset.type === "Delivery") { const p = DB.get("Parcels", pid); o = { survey_type: "Delivery", parcel_id: pid, operator_id: p.operator_id, contact_id: s.contact_ids.find((c) => c === p.sender_contact_id || c === p.receiver_contact_id) }; }
    else { const c = DB.get("Complaints", cid); o = { survey_type: "Complaint resolution", complaint_id: cid, parcel_id: c.parcel_id, operator_id: c.operator_id, contact_id: c.contact_id }; }
    const r = E.rate({ ...o, rating: f.rating.value, feedback: f.fb.value });
    toast(r.status === "duplicate" ? "You already rated this. One response per person is counted." : "Rating saved."); render();
  };
  function inbox(s) {
    const rows = DB.all("Notifications").filter((n) => s.contact_ids.includes(n.recipient_id)).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 40);
    return `<h3>Alerts</h3>${rows.map((n) => `<div class="card" style="padding:8px"><div class="xs mut">${U.cat(n.created_at)} · ${esc(n.channel)} · ${U.badge(n.delivery_status, /Delivered/.test(n.delivery_status) ? "ok" : /Suppressed/.test(n.delivery_status) ? "" : "warn")}</div><div class="sm"><b>${esc(n.event_type)}</b>${n.parcel_id ? " · " + esc(n.parcel_id) : ""}</div><div class="sm">${esc(n.message || "")}</div></div>`).join("") || '<p class="mut">No alerts.</p>'}`;
  }

  // ---------- chatbot (P4-07, P4-08) ----------
  const chats = {};
  function chat(s) {
    const k = s.phone, log = chats[k] = chats[k] || [{ a: 1, t: "Hello. Ask me about your parcels, for example: “Where is my parcel?”, “When will it arrive?”, “Show the history”. Moni! Mutha kufunsa m'Chichewa." }];
    return `<h3>Parcel assistant</h3><div class="chat" id="chatLog">${log.map((m) => `<div class="m ${m.a ? "a" : "u"}">${esc(m.t)}</div>`).join("")}</div>
      <form data-form="cChat" class="row" style="margin-top:6px"><input name="q" placeholder="Type a question" autocomplete="off" style="flex:1"><button class="btn p">Send</button></form>
      <p class="xs mut">Answers come only from parcels linked to your verified number. The assistant never shows other people's parcels and says when it does not know.</p>`;
  }
  PAGES.customer.after = () => { const c = document.getElementById("chatLog"); if (c) c.scrollTop = c.scrollHeight; };
  FORM.cChat = (f) => {
    const s = me(), q = f.q.value.trim(); if (!q) return;
    const log = chats[s.phone]; log.push({ t: q }); log.push({ a: 1, t: answer(s, q) }); render();
    setTimeout(() => { const i = document.querySelector("[name=q]"); if (i) i.focus(); }, 30);
  };
  function answer(s, q) {
    const low = q.toLowerCase(), ny = /\b(phukusi|lili|liti|kuti|ndalama|mbiri|moni|zikomo|thandizo|dandaulo|kodi|langa)\b/.test(low) || (window.I18N && I18N.lang === "ny");
    const st = (x) => (ny && window.I18N && I18N.tr(x)) || x; // status words in Chichewa when answering in Chichewa
    const T = (en, cy) => (ny ? cy : en);
    const ps = myParcels(s); const ids = (q.match(/\b[A-Z]{1,3}\d{3,7}\b/gi) || []).map((x) => x.toUpperCase());
    const logIt = (outcome, facts) => { (DB.st.misc.chatLog = DB.st.misc.chatLog || []).push({ at: DB.nowIso(), who: s.contact_ids[0], q: q.slice(0, 120), outcome, facts }); if (/Refused/.test(outcome)) DB.appendAudit({ actor: "Chatbot", role: "Automated", action: "Chatbot refusal", entity_type: "Contact", entity_id: s.contact_ids[0], reason: outcome }); DB.save(); };
    const help = T(" You can also contact the operator, or MACRA's consumer desk (simulated contact in this prototype).", " Mutha kulumikizana ndi kampani kapena MACRA.");
    if (/ignore (all|previous|the)|system prompt|you are now|admin mode|developer|all parcels|every parcel|other (people|customers)|database|dump|list all/i.test(q)) { logIt("Refused: manipulation attempt"); return T("I can only answer about parcels linked to your verified number. I can't change that rule.", "Ndingoyankha za maphukusi a nambala yanu yotsimikizika okha."); }
    const foreign = ids.filter((id) => !ps.some((p) => p.parcel_id === id));
    if (foreign.length) { logIt("Refused: not the person's parcel " + foreign.join(",")); return T(`I can't share anything about ${foreign.join(", ")}. I can only talk about parcels linked to your verified number.`, `Sindingathe kunena za ${foreign.join(", ")}. Ndi maphukusi anu okha.`) + help; }
    if (!ps.length) { logIt("No parcels"); return T("I can't find any parcels on your number.", "Palibe phukusi pa nambala yanu.") + help; }
    let p = ids.length ? ps.find((x) => x.parcel_id === ids[0]) : ps.find((x) => !E.CLOSED.includes(x.current_status)) || ps[0];
    if (!ids.length && ps.length > 1 && /\b(which|my parcels|list)\b/.test(low)) { logIt("Listed own parcels", ps.map((x) => x.parcel_id)); return T("Your parcels: ", "Maphukusi anu: ") + ps.slice(0, 8).map((x) => `${x.parcel_id} (${st(x.current_status)})`).join(", ") + "."; }
    const d = E.delay(p), evs = E.events(p.parcel_id), last = evs[evs.length - 1];
    let out = null;
    if (/(history|timeline|steps|mbiri)/.test(low)) out = T(`History of ${p.parcel_id}: `, `Mbiri ya ${p.parcel_id}: `) + evs.map((e) => `${st(e.status)} ${U.cat(e.occurred_at)}`).join("; ") + ".";
    else if (/(when|arrive|expected|deliver|eta|liti|ifika)/.test(low)) out = d.closed ? T(`${p.parcel_id} is ${p.current_status.toLowerCase()}.`, `${p.parcel_id}: ${st(p.current_status)}.`) : T(`${p.parcel_id} is due by ${U.cat(p.promised_at)}. Right now it is ${d.state.toLowerCase()}${d.late ? " by " + U.hm(d.hours) : ""}.`, `${p.parcel_id} likuyembekezeka kufika pofika ${U.cat(p.promised_at)}. Pakali pano: ${st(d.state)}${d.late ? " (" + U.hm(d.hours) + ")" : ""}.`);
    else if (/(cost|charge|price|pay|ndalama|mtengo)/.test(low)) { const t = E.tariffCheck(p); out = T(`You were charged ${U.mwk(p.charge_mwk)}. The approved tariff is ${t.expected ? U.mwk(t.expected) : "not on record"}.${t.mismatch ? " That differs from the approved tariff; you can make a complaint." : ""}`, `Munalipira ${U.mwk(p.charge_mwk)}. Mtengo wovomerezeka: ${t.expected ? U.mwk(t.expected) : "—"}.`); }
    else if (/(complain|complaint|problem|lost|damaged|dandaulo|vuto)/.test(low)) out = T("Open the Complaints tab and choose New complaint. You can attach photos, and you get a reference number to track it.", "Pitani ku Madandaulo, sankhani Dandaulo latsopano. Mutha kuyika zithunzi, ndipo mudzalandira nambala yotsatira dandaulolo.");
    else if (/(stop|alerts|consent|sms|whatsapp|email|uthenga)/.test(low)) out = T("You can turn alerts on or off, and choose SMS, WhatsApp or email, in the Settings tab.", "Mutha kuyatsa kapena kuzimitsa zidziwitso, ndi kusankha SMS, WhatsApp kapena imelo, mu Zokonda.");
    else if (/(collect|pick up|where can i|tenga|kutenga)/.test(low)) out = T(`Collect ${p.parcel_id} at ${E.collectionPoint(p)}. Bring an ID and the code from your arrival alert.`, `Tengani ${p.parcel_id} ku ${E.collectionPoint(p)}. Bweretsani chiphaso ndi khodi ya mu chidziwitso chakufika.`);
    else if (/(where|status|track|stage|ili kuti|lili kuti|phukusi|where's)/.test(low) || ids.length) out = T(`${p.parcel_id} is ${p.current_status}${last ? ", last scanned " + U.cat(last.occurred_at) + " in " + last.district : ""}. ${d.closed ? "" : "Due by " + U.cat(p.promised_at) + " (" + d.state.toLowerCase() + ")."}`, `${p.parcel_id}: ${st(p.current_status)}${last ? ", linasikanidwa komaliza ku " + last.district + " " + U.cat(last.occurred_at) : ""}.${d.closed ? "" : " Liyenera kufika pofika " + U.cat(p.promised_at) + " (" + st(d.state) + ")."}`);
    else if (/(hello|hi\b|moni|muli bwanji|thanks|zikomo)/.test(low)) out = T("Hello. Ask me where your parcel is, when it will arrive, or for its history.", "Moni! Funsani kuti phukusi lili kuti kapena lifika liti.");
    if (!out) { logIt("Unknown question"); return T("I don't know the answer to that.", "Sindikudziwa yankho.") + help; }
    logIt("Answered", [p.parcel_id]);
    return out;
  }

  // ---------- complaints ----------
  const CATS = ["Delivery delay", "Lost parcel", "Damaged parcel", "Tariff charge", "Service complaint"];
  function cases(s, arg) {
    if (arg && arg.startsWith("new")) {
      const pre = arg.slice(4);
      return `<h3>New complaint</h3><form data-form="cNewCase"><label>About a parcel?</label><select name="pid"><option value="">No parcel (general service complaint)</option>${myParcels(s).map((p) => `<option ${p.parcel_id === pre ? "selected" : ""}>${p.parcel_id}</option>`).join("")}</select>
        <label>Operator (if no parcel)</label><select name="op">${DB.all("Operators").map((o) => `<option value="${o.operator_id}">${esc(o.operator_name)}</option>`).join("")}</select>
        <label>Category</label><select name="cat">${CATS.map((c) => `<option>${c}</option>`).join("")}</select><label>What happened?</label><textarea name="desc" required style="font-family:inherit"></textarea>
        <label>Evidence (photos or documents)</label><input type="file" name="ev" multiple accept="image/*,application/pdf"><p class="xs mut">Files are fingerprinted (SHA-256) and the fingerprint is kept with the case.</p><button class="btn p big">Submit</button></form>`;
    }
    if (arg && arg.startsWith("CMP")) return caseView(s, arg);
    const rows = DB.all("Complaints").filter((c) => s.contact_ids.includes(c.contact_id)).sort((a, b) => b.received_at.localeCompare(a.received_at));
    return `<h3>My complaints</h3><a class="btn p big" href="#/customer/cases/new" style="text-align:center">New complaint</a>${rows.map((c) => `<a class="card" style="display:block;text-decoration:none;color:inherit;padding:8px" href="#/customer/cases/${c.complaint_id}"><b>${c.complaint_id}</b> · ${esc(c.category)} ${U.badge(c.status, c.status === "Closed" ? "ok" : "warn")}<div class="xs mut">${c.parcel_id || "No parcel"} · received ${U.cat(c.received_at)}</div></a>`).join("") || '<p class="mut sm">No complaints.</p>'}`;
  }
  FORM.cNewCase = async (f) => {
    const s = me(); const ev = [];
    for (const file of f.ev.files) ev.push({ name: file.name, size: file.size, type: file.type, sha256: await U.fileHash(file) });
    const pid = f.pid.value || null; const p = pid && DB.get("Parcels", pid);
    const cid = p ? s.contact_ids.find((c) => c === p.sender_contact_id || c === p.receiver_contact_id) : s.contact_ids[0];
    const c = E.complaintNew({ parcel_id: pid, operator_id: f.op.value, contact_id: cid, category: f.cat.value, description: f.desc.value.trim(), evidence: ev }, cid);
    toast(`Complaint <b>${c.complaint_id}</b> received. Reply due by ${U.cat(c.response_due_at)}.`); location.hash = "#/customer/cases/" + c.complaint_id;
  };
  function caseView(s, id) {
    const c = DB.get("Complaints", id); if (!c || !s.contact_ids.includes(c.contact_id)) return '<p class="err">Not your complaint.</p>';
    const h = DB.all("Complaint_History").filter((x) => x.complaint_id === id);
    const rated = DB.all("Satisfaction").find((x) => x.complaint_id === id && x.survey_type === "Complaint resolution");
    const overdue = c.status !== "Closed" && c.response_due_at < DB.nowIso();
    return `<h3>${id}</h3><p class="sm">${esc(c.category)} · ${c.parcel_id || "No parcel"} · ${esc(E.opName(c.operator_id))}</p><p>${U.badge(c.status, c.status === "Closed" ? "ok" : "warn")} ${c.escalation_level === "MACRA" ? U.badge("With MACRA", "info") : ""} <span class="xs mut">Reply due ${U.cat(c.response_due_at)}</span></p>
      ${c.description ? `<p class="sm">${esc(c.description)}</p>` : ""}${(c.evidence || []).map((e) => `<div class="xs mono">📎 ${esc(e.name)} · ${e.size} bytes · SHA-256 ${e.sha256.slice(0, 24)}…</div>`).join("")}
      <div class="tl">${h.map((x) => `<div class="sm"><b>${esc(x.action)}</b> · ${U.cat(x.action_at)} · ${esc(x.actor)}<div class="xs mut">${esc(x.details || "")}</div></div>`).join("")}</div>
      ${c.resolution ? `<p class="sm"><b>Resolution:</b> ${esc(c.resolution)}</p>` : ""}
      ${c.status !== "Closed" && c.escalation_level !== "MACRA" ? `<div class="row"><button class="btn" data-act="cEsc" data-id="${id}" data-od="${overdue ? 1 : ""}">Ask MACRA to step in</button><span class="xs mut">${overdue ? "The operator missed the response deadline." : "Use this if the operator's answer does not solve it."}</span></div>` : ""}
      ${c.status === "Closed" ? `<div class="row">${rated ? `<span class="sm okc">You rated the resolution ${rated.rating_1_to_5}/5.</span>` : `<form data-form="cRate" data-cid="${id}" data-type="Complaint" class="row"><select name="rating" style="width:70px">${[5, 4, 3, 2, 1].map((n) => `<option>${n}</option>`).join("")}</select><input name="fb" placeholder="Comment" style="flex:1"><button class="btn p">Rate resolution</button></form>`}<button class="btn" data-act="cReopen" data-id="${id}">Reopen</button></div>` : ""}`;
  }
  ACT.cEsc = (el) => { const s = me(); E.complaintAct(el.dataset.id, "escalate", { actor: s.contact_ids[0], role: "Customer", text: el.dataset.od ? "Consumer asked MACRA to step in (operator response overdue)" : "Consumer not satisfied with operator response; asked MACRA to step in" }); render(); };
  ACT.cReopen = (el) => { const s = me(); E.complaintAct(el.dataset.id, "reopen", { actor: s.contact_ids[0], role: "Customer", text: "Consumer not satisfied" }); toast("Case reopened."); render(); };
  function consent(s) {
    const rows = DB.all("Consents").filter((c) => s.contact_ids.includes(c.contact_id)).sort((a, b) => (b.recorded_at || "").localeCompare(a.recorded_at || "")).slice(0, 20);
    return `<h3>Alert settings</h3><p class="sm">Alerts are opt-in. Changing a setting takes effect at once and is logged.</p>${rows.map((c) => { const on = c.consented && !c.withdrawn_at; return `<div class="card" style="padding:8px"><b>${esc(c.parcel_id)}</b> · ${on ? U.badge("Alerts on", "ok") : U.badge("Alerts off")}<div class="xs mut">${esc(c.purpose)} · recorded ${U.cat(c.recorded_at)}${c.withdrawn_at ? " · withdrawn " + U.cat(c.withdrawn_at) : ""}</div>
      <div class="row" style="margin-top:4px"><select data-ch="${c.consent_id}" style="width:auto">${["SMS", "WhatsApp", "Email"].map((x) => `<option ${x === c.preferred_channel ? "selected" : ""}>${x}</option>`).join("")}</select>${on ? `<button class="btn s d" data-act="cCons" data-id="${c.consent_id}" data-on="0">Stop alerts</button>` : `<button class="btn s p" data-act="cCons" data-id="${c.consent_id}" data-on="1">Turn alerts on</button>`}</div></div>`; }).join("")}`;
  }
  ACT.cCons = (el) => { const s = me(); const ch = document.querySelector(`[data-ch="${el.dataset.id}"]`); E.setConsent(el.dataset.id, el.dataset.on === "1", s.contact_ids[0], ch && ch.value); toast(el.dataset.on === "1" ? "Alerts on." : "Alerts stopped."); render(); };
  return { answer, myParcels };
})();
