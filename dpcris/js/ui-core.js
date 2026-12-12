/* DPCRIS prototype · shell, routing, sign-in and shared components. */
"use strict";
const UI = (() => {
  const { esc } = U;
  const PAGES = {}, ACT = {}, FORM = {};
  // Navigation follows MACRA's Track 1 workflow: the dataset journey (Figure 1).
  const FLOW = [
    ["authorise", "Operator authorisation"], ["tariffs", "Tariff submission and analysis"], ["capture", "Service delivery (field app)"],
    ["movement", "Parcel movement and integration"], ["customer", "Customer experience"], ["command", "Performance monitoring"], ["intel", "Regulatory intelligence"],
  ];
  const UTIL = [["", "Overview"], ["m", "Mobile apps"], ["demo", "Grand Final scenario"], ["officer", "Officer mobile app"], ["operator", "Operator admin"], ["messages", "Message gateways"], ["settings", "Rules and settings"], ["api", "API, schema and kit"], ["security", "Security plan"], ["trace", "Requirements matrix"], ["guide", "Guides and help"]];
  const route = () => (location.hash.replace(/^#\/?/, "") || "").split("/");

  function shell() {
    const r = route()[0];
    return `<header class="top"><div class="tb"><div class="brand">DPCRIS · Digital Postal and Courier Regulatory Information System<small>Prototype for MACRA's 2026 Digital Innovation Challenge, Track 1 · runs on MACRA's dummy dataset (synthetic)</small></div>
      <div class="clock" title="Simulated clock. Starts at the dataset's 'as of' time and runs in real time."><span>Time</span> <b id="clk">${U.cat(DB.now())}</b>
      <button data-act="clock" data-h="1" title="Move the clock forward one hour">+1h</button><button data-act="clock" data-h="3">+3h</button><button data-act="clock" data-h="24">+1 day</button><button data-act="clock" data-h="0" title="Back to 17 Nov 2026 10:00 CAT">Reset time</button></div></div>
      <nav class="flow">${FLOW.map(([k, t], i) => `<a href="#/${k}" class="${r === k ? "on" : ""}"><span class="n">${i + 1}</span>${t}</a>`).join("")}</nav></header>
      <nav class="util">${UTIL.map(([k, t]) => `<a href="#/${k}" class="${r === k ? "on" : ""}">${t}</a>`).join("")}</nav>
      <main id="main"></main><div class="toast" id="toast"></div>`;
  }
  let lastHash = null;
  async function render(keepScroll) {
    if (!document.getElementById("main")) document.body.innerHTML = shell();
    else if (lastHash !== location.hash) { const y = 0; document.body.innerHTML = shell(); window.scrollTo(0, y); }
    lastHash = location.hash;
    const [r, ...rest] = route();
    const fn = PAGES[r] || PAGES[""];
    const m = document.getElementById("main");
    const y = window.scrollY;
    try { m.innerHTML = await fn(...rest); } catch (e) { console.error(e); m.innerHTML = `<div class="card err">Error: ${esc(e.message)}</div>`; }
    if (keepScroll) window.scrollTo(0, y);
    document.body.classList.toggle("wall", r === "command" && rest[0] === "wall");
    (PAGES[r] && PAGES[r].after || (() => {}))(...rest);
  }
  function toast(t, ms = 4200) { const el = document.getElementById("toast"); if (!el) return; const d = document.createElement("div"); d.innerHTML = t; el.appendChild(d); setTimeout(() => d.remove(), ms); }

  // In-page dialog (replaces browser prompt/confirm, which block automation and look poor on phones).
  function ask(q, def = "", confirmOnly = false) {
    return new Promise((res) => {
      const o = document.createElement("div"); o.className = "ask";
      o.innerHTML = `<form class="card"><p><b>${esc(q)}</b></p>${confirmOnly ? "" : `<input name="v" value="${esc(def)}" style="width:100%">`}<div class="row" style="margin-top:8px"><button class="btn p">${confirmOnly ? "Yes, continue" : "OK"}</button><button type="button" class="btn" data-x>Cancel</button></div></form>`;
      const done = (v) => { o.remove(); res(v); };
      o.querySelector("form").onsubmit = (e) => { e.preventDefault(); e.stopPropagation(); done(confirmOnly ? true : o.querySelector("[name=v]").value.trim() || null); };
      o.querySelector("[data-x]").onclick = () => done(confirmOnly ? false : null);
      document.body.appendChild(o); const i = o.querySelector("input,button"); i && i.focus();
    });
  }
  // ---------- components ----------
  const kpi = (label, value, def, cls = "") => `<div class="kpi ${cls}"><div class="v">${value}</div><div class="l">${esc(label)}</div>${def ? `<span class="def" title="${esc(def)}">ⓘ</span>` : ""}</div>`;
  function table(cols, rows, opts = {}) {
    if (!rows.length) return `<p class="mut sm">${opts.empty || "No records."}</p>`;
    return `<div class="tw" style="${opts.h ? "max-height:" + opts.h + "px" : ""}"><table><thead><tr>${cols.map((c) => `<th>${esc(c[0])}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${cols.map((c) => `<td>${typeof c[1] === "function" ? c[1](r) : esc(r[c[1]])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  const steps = (list, cur) => `<div class="steps">${list.map((s, i) => `${i ? '<span class="ar">→</span>' : ""}<span class="s ${i < cur ? "done" : i === cur ? "cur" : ""}">${esc(s)}</span>`).join("")}</div>`;
  const opSel = (name, val, all = true, label = "Operator") => `<label>${label}<select name="${name}" data-f="${name}">${all ? '<option value="">All operators</option>' : ""}${DB.all("Operators").map((o) => `<option value="${o.operator_id}" ${o.operator_id === val ? "selected" : ""}>${esc(o.operator_name)} (${o.operator_id})</option>`).join("")}</select></label>`;
  const distSel = (name, val, all = true, label = "District") => `<label>${label}<select name="${name}">${all ? '<option value="">All districts</option>' : '<option value="">Choose district</option>'}${Object.entries(E.REGION).map(([r, ds]) => `<optgroup label="${r} Region">${ds.map((d) => `<option ${d === val ? "selected" : ""}>${d}</option>`).join("")}</optgroup>`).join("")}</select></label>`;
  const metricNote = (def, src, per, prov) => `<div class="xs mut">Definition: ${esc(def)} · Source: ${esc(src)} · Period: ${esc(per)} · Refreshed ${U.cat(DB.now())}${prov ? ' · <span class="b warn">Provisional: November is a partial month</span>' : ""}</div>`;
  const pLink = (pid) => `<a href="#/command/parcel/${encodeURIComponent(pid)}">${esc(pid)}</a>`;
  const stateBadge = (s) => U.badge(s, { "On time": "ok", "Collected on time": "ok", "At risk": "warn", "Minor delay": "warn", "Serious delay": "bad", "Collected late": "warn", "Closed exception": "" }[s] || "");

  // ---------- sign-in (no default passwords: each person sets a secret on first use) ----------
  const ROLE_FOR_SLOT = { agent: ["Operator agent"], macra: ["MACRA officer", "MACRA administrator"], opadmin: ["Operator administrator"] };
  const pending = {};
  function who(slot) { const s = DB.session(slot); return s ? DB.get("Users", s.user_id) || s : null; }
  function gate(slot, title, opts = {}) {
    const users = DB.all("Users").filter((u) => ROLE_FOR_SLOT[slot].includes(u.role) && (!opts.filter || opts.filter(u)));
    const p = pending[slot];
    if (p && p.stage === "mfa") return `<div class="card" style="max-width:460px"><h3>${esc(title)}: second factor</h3><p class="sm">A one-time code was sent to the simulated email inbox of ${esc(p.user_id)} (see <a href="#/messages">Message gateways</a> or the notice below). Codes expire after 5 minutes.</p>
      <form data-form="mfa" data-slot="${slot}"><label>One-time code</label><input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required><div class="row" style="margin-top:8px"><button class="btn p">Verify</button><button type="button" class="btn" data-act="cancelSignin" data-slot="${slot}">Cancel</button></div></form></div>`;
    return `<div class="card" style="max-width:460px"><h3>${esc(title)}</h3><p class="sm mut">${slot === "agent" ? "Each agent has a personal account tied to one operator. First sign-in sets a 6-digit PIN; it is stored only as a PBKDF2 hash." : "MACRA and operator accounts use a passphrase plus a one-time code (multi-factor). First sign-in sets the passphrase; it is stored only as a PBKDF2 hash."}</p>
      <form data-form="signin" data-slot="${slot}"><label>Account</label><select name="user">${users.map((u) => `<option value="${u.user_id}">${esc(u.display_name)} · ${u.user_id}${u.operator_id ? " · " + esc(E.opName(u.operator_id)) : ""}${u.account_status !== "Active" ? " (DISABLED)" : ""}${DB.st.creds[u.user_id] ? "" : " · first sign-in"}</option>`).join("")}</select>
      <label>${slot === "agent" ? "PIN (6 digits)" : "Passphrase (8+ characters)"}</label><input name="secret" type="password" ${slot === "agent" ? 'inputmode="numeric" pattern="\\d{6}" maxlength="6"' : 'minlength="8"'} required autocomplete="current-password">
      <div class="row" style="margin-top:8px"><button class="btn p">Sign in</button><span class="xs mut">Wrong secrets are refused and logged.</span></div></form></div>`;
  }
  FORM.signin = async (f) => {
    const slot = f.dataset.slot, uid = f.user.value, secret = f.secret.value, u = DB.get("Users", uid);
    if (u.account_status !== "Active") { DB.appendAudit({ actor: uid, role: u.role, operator_id: u.operator_id, action: "Sign-in", outcome: "Denied", reason: "Account disabled" }); return toast("This account is disabled by its administrator."); }
    if (slot === "agent" && !/^\d{6}$/.test(secret)) return toast("PIN must be 6 digits.");
    if (slot !== "agent" && secret.length < 8) return toast("Passphrase must be at least 8 characters.");
    const c = DB.st.creds[uid];
    if (!c) { DB.st.creds[uid] = await U.hashSecret(secret); DB.appendAudit({ actor: uid, role: u.role, operator_id: u.operator_id, action: "Credential set (first sign-in)", entity_type: "User", entity_id: uid }); }
    else { const h = await U.hashSecret(secret, c.salt); if (h.hash !== c.hash) { DB.appendAudit({ actor: uid, role: u.role, operator_id: u.operator_id, action: "Sign-in", outcome: "Denied", reason: "Wrong " + (slot === "agent" ? "PIN" : "passphrase") }); DB.save(true); return toast("Wrong " + (slot === "agent" ? "PIN" : "passphrase") + ". Attempt logged."); } }
    if (slot === "agent") { if (typeof FIELD !== "undefined") await FIELD.unlock(uid, secret); finishSignin(slot, u); return; }
    const code = U.code6();
    pending[slot] = { stage: "mfa", user_id: uid, hash: U.sha256(code), exp: Date.now() + 300e3 };
    E.notify({ event_type: "Sign-in code", recipient_id: uid, channel: "Email", message: `DPCRIS sign-in code: ${code} (valid 5 minutes)`, dedupe: "MFA:" + uid + ":" + Date.now() });
    toast(`Simulated email to ${uid}: sign-in code <b>${code}</b>`, 12000);
    DB.save(true); render();
  };
  FORM.mfa = (f) => {
    const slot = f.dataset.slot, p = pending[slot];
    if (!p || Date.now() > p.exp) { delete pending[slot]; render(); return toast("Code expired. Sign in again."); }
    if (U.sha256(f.code.value.trim()) !== p.hash) { DB.appendAudit({ actor: p.user_id, action: "MFA check", outcome: "Denied", reason: "Wrong code" }); return toast("Wrong code."); }
    delete pending[slot]; finishSignin(slot, DB.get("Users", p.user_id));
  };
  function finishSignin(slot, u) {
    DB.setSession(slot, { user_id: u.user_id, role: u.role, operator_id: u.operator_id, mfa: slot !== "agent" });
    DB.appendAudit({ actor: u.user_id, role: u.role, operator_id: u.operator_id, action: "Sign-in", outcome: "Success", reason: slot === "agent" ? "PIN" : "Passphrase + one-time code" });
    DB.save(true); toast("Signed in as " + esc(u.display_name)); render();
  }
  ACT.cancelSignin = (el) => { delete pending[el.dataset.slot]; render(); };
  ACT.signout = (el) => { const s = DB.session(el.dataset.slot); if (s) DB.appendAudit({ actor: s.user_id, role: s.role, action: "Sign-out" }); DB.setSession(el.dataset.slot, null); if (el.dataset.slot === "agent" && typeof FIELD !== "undefined") FIELD.lock(); render(); };
  const whoBar = (slot) => { const u = who(slot); return u ? `<div class="row sm mut noprint" style="margin-bottom:8px">Signed in: <b>${esc(u.display_name)}</b> (${esc(u.role)}${u.operator_id ? ", " + esc(E.opName(u.operator_id)) : ""}) <button class="btn s" data-act="signout" data-slot="${slot}">Sign out</button></div>` : ""; };

  ACT.clock = (el) => { const h = +el.dataset.h; DB.setClock(h ? DB.now() + h * U.H : DB.AS_OF); const n = E.scan(); toast(`Clock: ${U.cat(DB.now())}${n ? " · engine raised " + n + " change(s)" : ""}`); render(true); };

  // ---------- global event delegation ----------
  document.addEventListener("click", async (ev) => {
    const el = ev.target.closest("[data-act]"); if (!el) return;
    const f = ACT[el.dataset.act]; if (!f) return;
    ev.preventDefault();
    try { await f(el, ev); } catch (e) { console.error(e); toast("⚠ " + esc(e.message)); }
  });
  document.addEventListener("submit", async (ev) => {
    const f = ev.target.closest("form[data-form]"); if (!f) return;
    ev.preventDefault();
    try { await FORM[f.dataset.form](f, ev); } catch (e) { console.error(e); toast("⚠ " + esc(e.message)); }
  });
  document.addEventListener("change", (ev) => { const el = ev.target.closest("[data-chg]"); if (el && ACT[el.dataset.chg]) ACT[el.dataset.chg](el, ev); });
  window.addEventListener("hashchange", () => render());
  return { PAGES, ACT, FORM, render, toast, ask, kpi, table, steps, opSel, distSel, metricNote, pLink, stateBadge, gate, who, whoBar, FLOW, route, esc };
})();
