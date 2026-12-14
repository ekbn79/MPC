// MPS Wallet: mobile app prototype for Malawi Postal Services.
// Mock data only; state is kept in localStorage on this device.
{
const KEY = "mps-wallet-app-v2";
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mwk = (n) => "MWK " + Math.round(n).toLocaleString("en-US");
const localDate = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const rnd = (n) => Math.floor(Math.random() * n);
const ref = (p) => p + (100000 + rnd(899999));
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");

const EVENTS = [
  { id: "e1", name: "Mulanje Tea Harvest Fair", place: "Mulanje post office grounds", date: "Sat 19 Dec, 09:00", price: 2000, icon: "🍵", color: "#0f766e", cat: "Market day", going: 312 },
  { id: "e2", name: "Youth Digital Skills Bootcamp", place: "Lilongwe City Hub learning room", date: "Mon 21 Dec, 08:30", price: 0, icon: "💻", color: "#4338ca", cat: "Learning", going: 86 },
  { id: "e3", name: "Lakeshore Music Night", place: "Salima community centre", date: "Thu 24 Dec, 18:00", price: 5000, icon: "🎶", color: "#be185d", cat: "Music", going: 540 },
  { id: "e4", name: "District Marketplace Day: Zomba", place: "Zomba main post office", date: "Sat 2 Jan, 08:00", price: 0, icon: "🛍️", color: "#b45309", cat: "Market day", going: 198 },
  { id: "e5", name: "Women in Business Breakfast", place: "Blantyre Hub co-working space", date: "Wed 6 Jan, 07:30", price: 7500, icon: "👩🏾‍💼", color: "#7c3aed", cat: "Business", going: 64 },
  { id: "e6", name: "Community Football Final", place: "Mzuzu stadium", date: "Sun 10 Jan, 14:00", price: 1500, icon: "⚽", color: "#15803d", cat: "Sport", going: 1290 },
];

const PROVIDERS = [
  { id: "airtel", name: "Airtel Money", icon: "🔴", kind: "Mobile money" },
  { id: "mpamba", name: "TNM Mpamba", icon: "🟢", kind: "Mobile money" },
  { id: "bank", name: "Bank account", icon: "🏦", kind: "Bank via Natswitch", banks: ["National Bank of Malawi", "Standard Bank", "FDH Bank", "NBS Bank", "First Capital Bank", "Ecobank", "CDH Investment Bank", "Centenary Bank"] },
];
const SEED_CONTACTS = [
  { name: "Mphatso Banda", email: "mphatso@banda.mw", addr: "LIL-4471-K", district: "Lilongwe" },
  { name: "Thokozani Phiri", email: "thokozani@phiri.mw", addr: "BLA-2290-C", district: "Blantyre" },
  { name: "Grace Chirwa", email: "grace@chirwa.mw", addr: "MZI-7031-R", district: "Mzimba" },
  { name: "Mulanje Tea Coop", email: "sales@shop-mulanje.post.mw", addr: "MUL-0001-T", district: "Mulanje" },
];
const ADDRESS_USERS = [
  ["🪪", "National Registration Bureau"], ["🧾", "Malawi Revenue Authority"], ["⚡", "ESCOM"], ["💧", "Water board"],
  ["🔴", "Airtel Money"], ["🟢", "TNM Mpamba"], ["🏦", "My bank"], ["🗳️", "Electoral Commission"], ["🏥", "District health office"],
];

function seedMail(p) {
  return [
    { id: "m1", from: "Malawi Revenue Authority", fromAddr: "notices@mra.gov.mw", subject: "Your TPIN registration is complete", body: `Dear ${p.first},\n\nYour Taxpayer Identification Number has been registered and linked to your Postal Wallet.\n\nYou can now pay presumptive tax from the Services tab.\n\nMRA (demo message)`, date: "Today 09:14", reg: true, unread: true, tag: "Registered" },
    { id: "m2", from: "Malawi Postal Services", fromAddr: "parcels@post.mw", subject: "Parcel MW482100731 is ready for collection", body: `Hi ${p.first},\n\nYour parcel from Mulanje has arrived at ${p.district} post office, counter 2.\n\nShow this message and your ID, or the code 4471.\n\nOpening hours: 07:30 to 17:00.`, date: "Today 08:02", unread: true, tag: "Parcel" },
    { id: "m3", from: "National Registration Bureau", fromAddr: "nrb@nrb.gov.mw", subject: "Replacement ID card dispatched by post", body: `Dear ${p.first} ${p.surname},\n\nYour replacement national ID card has been dispatched to ${p.district} post office. You will receive a collection notice here.\n\nNRB (demo message)`, date: "Yesterday", reg: true, unread: false, tag: "Registered" },
    { id: "m4", from: "Mulanje Smallholder Tea Coop", fromAddr: "sales@shop-mulanje.post.mw", subject: "Thank you for your order", body: "Your order ORD-30412 has been packed and handed to the post office. Money stays in escrow until you confirm delivery.", date: "Mon", unread: false, tag: "Shop" },
    { id: "m5", from: "MPC Connect", fromAddr: "connect@post.mw", subject: "Your Wi-Fi voucher and learning room booking", body: "Voucher K7Q2PZ is valid for 1 day (1 GB) at any district hub.", date: "Sun", unread: false, tag: "Connect" },
  ];
}

function fresh() {
  return { p: null, wallets: [], def: null, contacts: SEED_CONTACTS.slice(), addrUsers: ADDRESS_USERS.map((a) => a[1]), deliveries: [], tx: [], mail: [], sent: [], cart: [], orders: [], tickets: [], reqs: [], hide: false, tab: "home", shopD: "All", svcQ: "", evCat: "All", mailF: "Inbox" };
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { S = fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

function toast(m) { if (toast.next && m !== toast.next) { m = m + " · " + toast.next; } toast.next = null; const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2600); }
const defW = () => S.wallets.find((w) => w.id === S.def) || S.wallets[0];
const wName = (w) => w.bank || w.name;
function addTx(desc, amt, icon = "💳", w = defW()) { if (w) w.bal += amt; S.tx.unshift({ d: localDate(), desc, amt, icon, ref: ref("TX"), via: w ? wName(w) : "" }); }
// MPC never holds the money: every payment is pulled from the user's linked mobile money or bank wallet.
function pay(amt, desc, icon) {
  const w = defW();
  if (!w) { toast("Link a mobile money or bank wallet first."); openSheet("link"); return false; }
  if (w.bal < amt) { toast(`Not enough in ${wName(w)}. Choose another linked wallet.`); return false; }
  addTx(desc, -amt, icon, w); toast.next = "Paid with " + wName(w); return true;
}
const unread = () => S.mail.filter((m) => m.unread).length;

// ---------- Onboarding ----------
function onboarding() {
  $("#tabs").style.display = "none";
  $("#screen").innerHTML = `
  <form class="onb" id="onb">
    <div class="logo">📮</div>
    <h1 style="font-size:26px;margin:0">MPS Wallet</h1>
    <p class="muted">Your digital postal address. One verified address, email and mailbox in place of a P.O. Box, linked to your mobile money and to every public service. Sign up with your national ID.</p>
    <label>First name<input name="first" required value="Chikondi" autocomplete="given-name"></label>
    <label>Surname<input name="surname" required value="Mwale" autocomplete="family-name"></label>
    <label>Mobile number<input name="phone" required value="+265 99 123 4567" inputmode="tel"></label>
    <label>National ID number<input name="nid" required value="MW-7H2K9QXP"></label>
    <label>Home district<select name="district">${DISTRICTS.map((d) => `<option ${d === "Mulanje" ? "selected" : ""}>${d}</option>`).join("")}</select></label>
    <label>Link a money wallet<select name="prov"><option value="airtel">Airtel Money</option><option value="mpamba">TNM Mpamba</option><option value="none">Skip for now</option></select></label>
    <div class="emailprev" id="ep"></div>
    <p class="small muted" style="margin:12px 0">By continuing you consent to a (demo) ID check with the National Registration Bureau.</p>
    <button class="btn grad" id="onbBtn">Verify ID and create wallet</button>
  </form>`;
  const f = $("#onb");
  const upd = () => { const fd = new FormData(f); const a = slug(fd.get("first") || "you"), b = slug(fd.get("surname") || "surname"); $("#ep").innerHTML = `Your email address: <b>${esc(a)}@${esc(b)}.mw</b><br><span class="small muted">Your family domain ${esc(b)}.mw is shared by everyone with this surname. If your name is taken, we add a number.</span>`; };
  f.addEventListener("input", upd); upd();
  f.addEventListener("submit", (e) => {
    e.preventDefault(); const fd = new FormData(f);
    $("#onbBtn").textContent = "Checking ID with NRB…"; $("#onbBtn").disabled = true;
    setTimeout(() => {
      const first = fd.get("first").trim(), surname = fd.get("surname").trim(), district = fd.get("district");
      S.p = { first, surname, phone: fd.get("phone"), nid: fd.get("nid"), district, email: `${slug(first)}@${slug(surname)}.mw`, pobox: `P.O. Box ${100 + rnd(8900)}, ${district}`, addr: `${district.slice(0, 3).toUpperCase()}-${1000 + rnd(8999)}-${String.fromCharCode(65 + rnd(26))}` };
      S.mail = seedMail(S.p);
      if (fd.get("prov") !== "none") { const pv = PROVIDERS.find((x) => x.id === fd.get("prov")); S.wallets.push({ id: pv.id, name: pv.name, icon: pv.icon, num: S.p.phone, bal: 85000 + rnd(60000) }); S.def = pv.id; }
      S.deliveries = [{ id: "MW482100731", what: "Parcel from Mulanje Tea Coop", status: "Ready at " + district + " post office", icon: "📦" }, { id: "RR120944581MW", what: "Letter from NRB (ID card)", status: "In transit to " + district, icon: "✉️" }];
      save(); $("#tabs").style.display = ""; go("home"); toast("Your address is ready: " + S.p.email);
    }, 1100);
  });
}

// ---------- Tabs ----------
const TABS = [["home", "📮", "Home"], ["mail", "✉️", "Mail"], ["shop", "🛍️", "Shop"], ["learn", "🎓", "Learn"], ["services", "🏛️", "Services"]];
function tabs() {
  $("#tabs").innerHTML = TABS.map(([id, ic, l]) => `<button data-tab="${id}" class="${S.tab === id ? "on" : ""}"><span class="ti">${ic}</span>${l}${id === "mail" && unread() ? `<span class="dotn">${unread()}</span>` : ""}</button>`).join("");
}
function go(t) { if (t !== S.tab) S.course = null; S.tab = t; save(); render(); $("#screen").scrollTop = 0; }

const V = {};

V.home = () => {
  const p = S.p, hide = S.hide, w = defW();
  const recent = S.mail.slice(0, 3);
  return `
  <div class="top">
    <div class="who"><div class="avatar">${esc(p.first[0] + p.surname[0])}</div><div><b>Hi, ${esc(p.first)}</b><small>Digital postal address</small></div></div>
    <div style="display:flex;gap:8px"><button class="iconbtn" data-open="help" aria-label="Help">💬</button><button class="iconbtn" data-open="profile" aria-label="Profile">⚙️</button></div>
  </div>
  <div class="hero">
    <div class="lbl">My address · replaces a P.O. Box</div>
    <div class="bal mono" style="font-size:24px">${esc(p.email)}</div>
    <div class="addrgrid">
      <div><span>Address code</span><b class="mono">${esc(p.addr)}</b></div>
      <div><span>District</span><b>${esc(p.district)}</b></div>
      <div><span>Delivery point</span><b>${esc(p.district)} post office</b></div>
      <div><span>Verified</span><b>NRB national ID ✓</b></div>
    </div>
    <div class="addr"><span>Share it like a phone number</span><button class="sharebtn" data-open="share">Share ▦</button></div>
  </div>
  <div class="actions">
    ${[["compose", "✏️", "Write"], ["share", "▦", "Share"], ["send", "↗", "Send money"], ["pay", "⚡", "Pay bills"], ["events", "🎟️", "Events"]].map(([a, i, l]) => `<button class="act" data-open="${a}"><span>${i}</span>${l}</button>`).join("")}
  </div>
  <button class="insbanner" data-tab="insights"><span>📊</span><div><b>Insights</b><small>Demand forecast and forex rates</small></div><span class="muted">›</span></button>
  ${typeof FX_RATES !== "undefined" ? `<h2>Forex <button data-tab="insights">Insights</button></h2>
  <div class="fxrow">${FX_RATES.slice(0, 5).map(([c, n, f, mid, ch]) => `<button class="fxc" data-open="fx"><span>${f} ${c}</span><b>${fxFmt(mid)}</b><small class="${ch > 0 ? "up" : ch < 0 ? "down" : "muted"}">${ch > 0 ? "▲" : ch < 0 ? "▼" : "–"} ${Math.abs(ch).toFixed(1)}%</small></button>`).join("")}</div>` : ""}
  <h2>Recent mail <button data-tab="mail">Open mailbox</button></h2>
  <div class="list">${recent.map((m) => `<button class="item ${m.unread ? "unread" : ""}" data-mail="${m.id}"><div class="ic">${m.reg ? "🔏" : m.tag === "Parcel" ? "📦" : "✉️"}</div><div class="tx"><b>${esc(m.from)}</b><small>${esc(m.subject)}</small></div><div class="amt small muted">${m.date}</div></button>`).join("")}</div>
  <h2>Deliveries to my address</h2>
  <div class="list">${S.deliveries.map((x) => `<div class="item"><div class="ic">${x.icon}</div><div class="tx"><b>${esc(x.what)}</b><small>${esc(x.status)} · <span class="mono">${x.id}</span></small></div></div>`).join("") || `<div class="item"><div class="tx muted">Nothing on the way</div></div>`}</div>
  <h2>Linked money wallets <button data-open="link">+ Link</button></h2>
  <div class="list">
    ${S.wallets.map((x) => `<button class="item" data-open="wallet:${x.id}"><div class="ic">${x.icon}</div><div class="tx"><b>${esc(wName(x))}</b><small>${esc(x.num)}${x.id === (w && w.id) ? " · default for payments" : ""}</small></div><div class="amt">${hide ? "••••" : mwk(x.bal)}<small class="muted">balance via link</small></div></button>`).join("") || `<button class="item" data-open="link"><div class="ic">＋</div><div class="tx"><b>Link Airtel Money, TNM Mpamba or a bank</b><small>MPC never holds your money</small></div></button>`}
  </div>
  <p class="small muted">The app does not store money. Bills, shop orders, services and tickets are paid from the linked wallet you choose. <button class="linkbtn" data-act="hide">${hide ? "Show" : "Hide"} balances</button></p>
  ${S.tx.length ? `<h2>Payments</h2><div class="list">${S.tx.slice(0, 6).map(txRow).join("")}</div>` : ""}`;
};
const txRow = (t) => `<div class="item"><div class="ic">${t.icon}</div><div class="tx"><b>${esc(t.desc)}</b><small>${t.d}${t.via ? " · " + esc(t.via) : ""} · ${t.ref}</small></div><div class="amt ${t.amt < 0 ? "" : "up"}">${t.amt < 0 ? "−" : "+"}${mwk(Math.abs(t.amt))}</div></div>`;

V.mail = () => {
  const F = ["Inbox", "Registered", "Parcels", "Sent"];
  let list = S.mail;
  if (S.mailF === "Registered") list = S.mail.filter((m) => m.reg);
  if (S.mailF === "Parcels") list = S.mail.filter((m) => m.tag === "Parcel");
  return `
  <div class="top"><div><h1 style="margin:0">Mail</h1><div class="small mono muted">${esc(S.p.email)}</div></div><div style="display:flex;gap:8px"><button class="iconbtn" data-open="contacts" aria-label="Contacts">👥</button><button class="iconbtn" data-open="compose" aria-label="Compose">✏️</button></div></div>
  <div class="chips">${F.map((f) => `<button class="chip ${S.mailF === f ? "on" : ""}" data-mailf="${f}">${f}</button>`).join("")}</div>
  ${S.mailF === "Sent" ? `<div class="list">${S.sent.map((m) => `<div class="item"><div class="ic">📤</div><div class="tx"><b>${esc(m.to)}</b><small>${esc(m.subject)}</small></div><div class="amt small muted">${m.date}</div></div>`).join("") || `<div class="item"><div class="tx muted">Nothing sent yet</div></div>`}</div>` :
  `<div class="list">${list.map((m) => `<button class="item ${m.unread ? "unread" : ""}" data-mail="${m.id}"><div class="ic">${m.reg ? "🔏" : m.tag === "Parcel" ? "📦" : "✉️"}</div><div class="tx"><b>${esc(m.from)}</b><small>${esc(m.subject)}</small></div><div class="amt small muted">${m.date}${m.reg ? `<small><span class="pill reg">Registered</span></small>` : ""}</div></button>`).join("")}</div>`}
  <h2>Your postal identity</h2>
  <div class="list">
    <div class="item"><div class="ic">📧</div><div class="tx"><b class="mono">${esc(S.p.email)}</b><small>Family domain ${esc(S.p.email.split("@")[1])} · verified with your national ID</small></div></div>
    <div class="item"><div class="ic">📮</div><div class="tx"><b>Replaces ${esc(S.p.pobox)}</b><small>Paper letters to your old box are scanned into this mailbox</small></div></div>
    <div class="item"><div class="ic">📍</div><div class="tx"><b>${esc(S.p.addr)}</b><small>Digital address for deliveries</small></div></div>
  </div>
  <p class="small muted">Registered digital mail from agencies, banks and courts comes with proof of delivery, like a signed-for letter.</p>`;
};

V.shop = () => {
  const ds = ["All", ...[...new Set(PRODUCTS.map((p) => p.district))].sort()];
  const list = PRODUCTS.filter((p) => S.shopD === "All" || p.district === S.shopD);
  const n = S.cart.reduce((a, c) => a + c.q, 0);
  return `
  <div class="top"><h1 style="margin:0">E-commerce portal</h1><button class="iconbtn" data-open="cart" aria-label="Cart">🛒${n ? `<span class="pill" style="position:absolute;margin:-26px 0 0 26px;background:var(--brand);color:#fff">${n}</span>` : ""}</button></div>
  <p class="small muted" style="margin-top:-6px">28 district shops. Your money waits in escrow until you confirm delivery.</p>
  ${typeof DEMAND !== "undefined" ? `<h2 style="margin-top:6px">🔥 Selling high <button data-tab="insights">Insights</button></h2><div class="chips">${DEMAND.high("Product").slice(0, 6).map((r) => `<button class="chip" data-add="${r.id}">${r.img} ${esc(r.name.split(",")[0])} <b class="up">+${Math.round(r.growth * 100)}%</b></button>`).join("")}</div>` : ""}
  <div class="chips">${ds.map((d) => `<button class="chip ${S.shopD === d ? "on" : ""}" data-shopd="${d}">${d === "All" ? "All districts" : "Shop " + d}</button>`).join("")}</div>
  <div class="grid2">${list.map((p) => `<div class="tile"><div class="pi">${p.img}</div><b>${esc(p.name)}</b><small>${p.district} · ${esc(p.seller)}</small>${typeof DEMAND !== "undefined" ? (() => { const r = DEMAND.rows.find((x) => x.id === p.id); return r && r.demand === "High" ? `<span class="pill ok">🔥 High demand</span>` : r && r.demand === "Low" ? `<span class="pill">📉 Deal soon</span>` : ""; })() : ""}<div class="row"><b>${mwk(p.price)}</b><button class="btn sm grad" data-add="${p.id}">Add</button></div><button class="linkbtn" data-share="${esc(p.name)}">↗ Share</button></div>`).join("")}</div>
  ${S.orders.length ? `<h2>My orders</h2><div class="list">${S.orders.map((o) => `<button class="item" data-track="${o.id}"><div class="ic">📦</div><div class="tx"><b>${o.id} · ${mwk(o.total)}</b><small>${esc(o.status)}</small></div>${o.status.startsWith("Delivered") ? `<span class="pill ok">Done</span>` : `<span class="pill">Track ›</span>`}</button>`).join("")}</div>` : ""}`;
};

V.services = () => {
  const q = S.svcQ.toLowerCase();
  const cats = NATIONAL_SERVICES.map((c) => ({ ...c, items: c.items.filter(([n]) => !q || n.toLowerCase().includes(q) || c.cat.toLowerCase().includes(q) || c.agency.toLowerCase().includes(q)) })).filter((c) => c.items.length);
  return `
  <h1>Public services</h1>
  <p class="small muted" style="margin-top:-6px">Every national service in one place, linked through the MPC gateway and Bomalathu. Pay from your wallet; documents come by post.</p>
  <div class="search"><input id="svcQ" placeholder="Search passport, rates, exam…" value="${esc(S.svcQ)}" aria-label="Search services"></div>
  ${cats.map((c) => `<h2 style="margin-top:16px">${c.icon} ${c.cat}</h2><div class="small muted" style="margin:-6px 0 8px">${esc(c.agency)}</div>
    <div class="list">${c.items.map(([n, fee]) => `<button class="item" data-svc="${esc(c.cat)}|${esc(n)}"><div class="tx"><b>${esc(n)}</b></div><div class="amt small">${fee ? mwk(fee) : '<span class="pill ok">Free</span>'}</div></button>`).join("")}</div>`).join("") || `<p class="muted">No service matches “${esc(S.svcQ)}”.</p>`}
  ${S.reqs.length ? `<h2>My applications</h2><div class="list">${S.reqs.map((r) => `<div class="item"><div class="ic">📄</div><div class="tx"><b>${esc(r.name)}</b><small>${r.ref} · ${r.d}</small></div><span class="pill">${r.status}</span></div>`).join("")}</div>` : ""}`;
};

V.insights = () => {
  const f = S.insF || "All";
  const rows = DEMAND.rows.filter((r) => f === "All" || r.demand === f || r.kind === f).sort((a, b) => b.growth - a.growth);
  const hi = DEMAND.high(), lo = DEMAND.low();
  return `<button class="chip" data-tab="home">← Home</button>
  <h1 style="margin-top:12px">Insights</h1>
  <p class="small muted" style="margin-top:-6px">Demand forecast for the next 4 weeks and today's forex rates.</p>
  <div class="grid2">
    <div class="tile"><small>📈 Selling high</small><b style="font-size:24px">${hi.length}</b><small>Top: ${esc(hi[0].name.split(",")[0])} <span class="up">+${Math.round(hi[0].growth * 100)}%</span></small></div>
    <div class="tile"><small>📉 Selling low</small><b style="font-size:24px">${lo.length}</b><small>Most: ${esc(lo[0].name.split(",")[0])} <span class="down">${Math.round(lo[0].growth * 100)}%</span></small></div>
  </div>
  <h2>💱 Forex <span class="small muted" style="font-weight:400">${FX_ASOF}</span></h2>
  <form id="f-fx" class="list" style="padding:12px"><div class="grid2" style="align-items:end"><label style="grid-column:1/-1;margin-top:0">Amount<input name="amt" type="number" min="0" step="any" value="100" inputmode="decimal"></label>
    <label>From<select name="from">${["MWK", ...FX_RATES.map((r) => r[0])].map((c) => `<option ${c === "USD" ? "selected" : ""}>${c}</option>`).join("")}</select></label>
    <label>To<select name="to">${["MWK", ...FX_RATES.map((r) => r[0])].map((c) => `<option ${c === "MWK" ? "selected" : ""}>${c}</option>`).join("")}</select></label></div>
    <div class="big-amt" id="fxOut" style="margin-bottom:0"></div></form>
  <div class="fxrow" style="margin-top:10px">${FX_RATES.map(([c, n, fl, mid, ch]) => `<div class="fxc"><span>${fl} ${c}</span><b>${fxFmt(mid)}</b><small class="muted">buy ${fxFmt(mid * (1 - FX_SPREAD))}</small><small class="muted">sell ${fxFmt(mid * (1 + FX_SPREAD))}</small><small class="${ch > 0 ? "up" : ch < 0 ? "down" : "muted"}">${ch > 0 ? "▲" : ch < 0 ? "▼" : "–"} ${Math.abs(ch).toFixed(1)}%</small></div>`).join("")}</div>
  <p class="small muted">Indicative rates. A live system reads the Reserve Bank of Malawi and partner-bank feeds.</p>
  <h2>📊 Demand forecast</h2>
  <div class="chips">${["All", "High", "Steady", "Low", "Product", "Service"].map((x) => `<button class="chip ${f === x ? "on" : ""}" data-insf="${x}">${x === "All" ? "Everything" : x === "Product" ? "Products" : x === "Service" ? "Services" : x}</button>`).join("")}</div>
  <div class="list">${rows.map((r) => `<div class="item" style="align-items:flex-start"><div class="ic">${r.img || "🛎️"}</div><div class="tx"><b style="white-space:normal">${esc(r.name)}</b><small>${r.kind}${r.district ? " · " + r.district : ""} · next 4 wks ${r.next4.toLocaleString()} · ${r.conf}% conf.</small><small style="white-space:normal;color:var(--ink);margin-top:4px">${r.advice}</small></div><div class="amt ${r.demand === "High" ? "up" : r.demand === "Low" ? "down" : "muted"}">${sparkSvg(r.hist, r.fc, 64, 22)}<small>${r.growth > 0 ? "+" : ""}${Math.round(r.growth * 100)}%</small><small><span class="pill ${r.demand === "High" ? "ok" : r.demand === "Low" ? "reg" : ""}">${r.demand}</span></small></div></div>`).join("")}</div>
  <p class="small muted">Solid line: last 12 weeks; dashed: forecast. Sample data; the model would retrain weekly on real orders.</p>`;
};

V.learn = () => {
  const L = LEARN.learner;
  if (S.course) return learnCourse(S.course);
  return `
  <h1>MPS Learn</h1>
  <p class="small muted" style="margin-top:-6px">Learn here, on the web, or at a post-office learning centre. One account, same progress everywhere.</p>
  ${L ? `<div class="hero" style="padding:14px"><div class="lbl">Learner ${esc(L.id)} · ${esc(L.centre)} centre</div><div class="bal" style="font-size:22px">${LEARN.stats().enrolled} courses · ${LEARN.stats().certs} certificates</div></div>` :
  `<div class="list"><div class="item" style="flex-wrap:wrap"><div class="ic">🎓</div><div class="tx"><b>Register as a learner</b><small>Uses your verified ID and ${esc(S.p.email)}</small></div><button class="btn sm grad" data-act="lreg">Register</button></div></div>`}
  <h2>Courses</h2>
  <div class="list">${LEARN_COURSES.map((c) => { const e = LEARN.enrolled(c.id), p = LEARN.progress(c.id); return `<button class="item" data-course="${c.id}"><div class="ic">${c.icon}</div><div class="tx"><b>${c.title}</b><small>${c.level} · ${c.hours} h · ${c.fee ? mwk(c.fee) : "Free"}</small></div><div class="amt small">${e ? (e.cert ? '<span class="pill ok">🎓 Done</span>' : `<span class="pill">${p}%</span>`) : '<span class="muted">›</span>'}</div></button>`; }).join("")}</div>
  <h2>Learning centres <button data-open="seat">Book a seat</button></h2>
  <div class="list">${LEARN_CENTRES.slice(0, 6).map((c) => `<div class="item"><div class="ic">🏫</div><div class="tx"><b>${c.name}</b><small>${c.seats} devices · ${c.hours}</small></div><span class="pill ${c.status === "Live" ? "ok" : ""}">${c.status}</span></div>`).join("")}</div>
  <p class="small muted">${LEARN_CENTRES.length} centres in all. ${LEARN.bookings.length ? "Your next seat: " + esc(LEARN.bookings[0].c) + ", " + LEARN.bookings[0].d + ", " + LEARN.bookings[0].s : ""}</p>`;
};
function learnCourse(id) {
  const c = LEARN.course(id), e = LEARN.enrolled(id), L = LEARN.learner;
  return `<button class="chip" data-course="">← Courses</button>
  <h1 style="margin-top:12px">${c.icon} ${c.title}</h1><p class="small muted" style="margin-top:-6px">${c.partner} · ${c.level} · ${c.hours} h · ${c.fee ? mwk(c.fee) : "Free"}</p>
  ${!L ? `<button class="btn grad" data-act="lreg">Register to start</button>` : !e ? `<button class="btn grad" data-lenrol="${c.id}">${c.fee ? "Pay " + mwk(c.fee) + " and enrol" : "Enrol for free"}</button>` : `
  <div class="bar"><i style="width:${LEARN.progress(id)}%"></i></div>
  ${c.lessons.map(([t, body], i) => `<div class="event"><div class="body"><b>${i + 1}. ${t}</b><p class="small" style="color:var(--ink)">${esc(body)}</p>${e.done.includes(i) ? '<span class="pill ok">✓ Done</span>' : `<button class="btn sm ghost" data-ldone="${c.id}|${i}">Mark as done</button>`}</div></div>`).join("")}
  <form id="f-quiz" data-id="${c.id}" class="event"><div class="body"><b>Quiz</b>${c.quiz.map(([q, opts], i) => `<p class="small" style="color:var(--ink);margin:12px 0 6px">${i + 1}. ${q}</p>${opts.map((o, j) => `<label style="display:flex;gap:8px;align-items:center;color:var(--ink);margin:6px 0"><input type="radio" name="q${i}" value="${j}" required style="width:auto"> ${o}</label>`).join("")}`).join("")}
  <br><button class="btn grad">Submit answers</button>${e.score !== null ? `<p class="small muted">Last score ${e.score}%</p>` : ""}</div></form>
  ${e.cert ? `<div class="hero"><div class="lbl">🎓 Certificate of completion</div><div class="bal" style="font-size:20px">${esc(L.name)}</div><div class="small">${c.title} · ${e.score}%</div><div class="addr"><span class="mono">${e.cert}</span></div></div>` : ""}`}`;
}
V.events = () => {
  const cats = ["All", ...new Set(EVENTS.map((e) => e.cat))];
  const list = EVENTS.filter((e) => S.evCat === "All" || e.cat === S.evCat);
  return `
  <h1>Events near you</h1>
  <div class="chips">${cats.map((c) => `<button class="chip ${S.evCat === c ? "on" : ""}" data-evcat="${c}">${c}</button>`).join("")}</div>
  ${S.tickets.length ? `<h2>My tickets</h2><div class="list" style="margin-bottom:14px">${S.tickets.map((t) => `<button class="item" data-ticket="${t.code}"><div class="ic">🎟️</div><div class="tx"><b>${esc(t.name)}</b><small>${t.date} · ${t.qty} ticket${t.qty > 1 ? "s" : ""}</small></div><span class="mono small">${t.code}</span></button>`).join("")}</div>` : ""}
  ${list.map((e) => `<div class="event"><div class="banner" style="background:linear-gradient(135deg,${e.color},#0b1020)">${e.icon}</div><div class="body"><b>${esc(e.name)}</b><div class="meta">📅 ${e.date} · 📍 ${esc(e.place)}<br>👥 ${e.going.toLocaleString()} going</div><div class="row"><b>${e.price ? mwk(e.price) : "Free"}</b><button class="btn sm grad" data-event="${e.id}">${e.price ? "Buy ticket" : "RSVP"}</button></div></div></div>`).join("")}`;
};

// ---------- Sheets ----------
function sheet(html) {
  $("#sheetBody").innerHTML = html; $("#sheet").classList.add("open"); $("#sheet").setAttribute("aria-hidden", "false");
  const fx = $("#f-fx"); if (fx) { const upd = () => { const fd = new FormData(fx); $("#fxOut").textContent = fxFmt(fxConvert(+fd.get("amt") || 0, fd.get("from"), fd.get("to"))) + " " + fd.get("to"); }; fx.addEventListener("input", upd); upd(); }
}
function close() { $("#sheet").classList.remove("open"); $("#sheet").setAttribute("aria-hidden", "true"); }

function qrSvg(text) {
  let h = 0; for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const n = 25, cells = [];
  const finder = (x, y) => [[x, y], [x + n - 7, y], [x, y + n - 7]];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const inF = finder(0, 0).some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
    if (inF) continue;
    h = (h * 1103515245 + 12345) >>> 0; if ((h >> 16) & 1) cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`);
  }
  const f = finder(0, 0).map(([x, y]) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`).join("");
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" aria-label="Demo QR code">${f}${cells.join("")}</svg>`;
}

const SH = {};
SH.send = () => !S.wallets.length ? SH.link() : `<h3>Send money</h3><p class="small muted">Send to anyone's phone or name@surname.mw address. The money moves between mobile money and bank wallets through Natswitch; MPC only finds the person.</p>
  <form id="f-send"><label>From<select name="w">${S.wallets.map((w) => `<option value="${w.id}" ${w.id === S.def ? "selected" : ""}>${esc(wName(w))} · ${mwk(w.bal)}</option>`).join("")}</select></label>
  <label>To (phone or email address)<input name="to" required value="mphatso@banda.mw"></label><label>Amount (MWK)<input name="amt" type="number" min="100" required value="5000" inputmode="numeric"></label><label>Note<input name="note" value="Thanks!"></label><br><button class="btn grad">Send</button></form>`;
SH.share = () => `<h3>Share my address</h3><p class="small muted">Anyone can scan this to send you mail, parcels or money, or to fill in a form. It replaces a P.O. Box number.</p><div class="qr">${qrSvg(S.p.email + "|" + S.p.addr)}</div>
  <div class="kv"><span class="muted">Email address</span><b class="mono">${esc(S.p.email)}</b></div><div class="kv"><span class="muted">Address code</span><b class="mono">${esc(S.p.addr)}</b></div><div class="kv"><span class="muted">Delivery point</span><b>${esc(S.p.district)} post office</b></div>
  <br><button class="btn ghost" data-act="copy">Copy address</button>`;
SH.contacts = () => `<h3>Address book</h3><form id="f-find"><label>Find someone's address<input name="q" placeholder="First name and surname, e.g. Grace Chirwa" required></label><button class="btn ghost">Look up</button></form><div id="found"></div><br>
  <div class="list">${S.contacts.map((c) => `<div class="item"><div class="ic">👤</div><div class="tx"><b>${esc(c.name)}</b><small class="mono">${esc(c.email)} · ${esc(c.addr)}</small></div><button class="btn sm ghost" data-mailto="${esc(c.email)}">Write</button></div>`).join("")}</div>`;
SH.link = () => `<h3>Link a money wallet</h3><p class="small muted">Payments in the app come from a wallet you already have. You approve each link with a PIN prompt from your provider (simulated here).</p>
  <form id="f-link"><label>Provider<select name="prov">${PROVIDERS.map((p) => `<option value="${p.id}">${p.icon} ${p.name}</option>`).join("")}</select></label>
  <label>Bank (for bank accounts)<select name="bank">${PROVIDERS[2].banks.map((b) => `<option>${b}</option>`).join("")}</select></label>
  <label>Phone or account number<input name="num" required value="${esc(S.p.phone)}"></label><br><button class="btn grad">Link wallet</button></form>`;
SH.scan = () => `<h3>Scan to pay</h3><p class="small muted">Point your camera at a merchant's MPS QR code. In this prototype, pick a sample merchant.</p>
  <div class="list">${[["🥭", "Mzuzu Fresh Market stall 14", 3500], ["⛽", "Puma filling station, Area 47", 20000], ["💊", "Pharmacy, Limbe", 6200], ["🚌", "Minibus fare, Lilongwe to Dedza", 4000]].map(([i, n, a]) => `<button class="item" data-scanpay="${a}|${esc(n)}"><div class="ic">${i}</div><div class="tx"><b>${n}</b><small>Phone-based acceptance, no card machine</small></div><div class="amt">${mwk(a)}</div></button>`).join("")}</div>`;
SH.pay = () => `<h3>Pay bills</h3><div class="list">${UTILITIES.map((u) => `<button class="item" data-util="${u.id}"><div class="ic">${u.icon}</div><div class="tx"><b>${u.name}</b><small>${u.field}</small></div><span class="muted">›</span></button>`).join("")}</div>`;
SH.util = (id) => { const u = UTILITIES.find((x) => x.id === id); return `<h3>${u.icon} ${u.name}</h3>
  <form id="f-util" data-id="${u.id}"><label>${u.field}<input name="acct" required value="${esc(u.sample)}"></label><label>Amount (MWK)<input name="amt" type="number" min="100" value="${u.id === "wifi" ? 600 : u.id.startsWith("escom") ? 10000 : 5000}" inputmode="numeric"></label><br><button class="btn grad">Pay</button></form>`; };
SH.profile = () => `<h3>Profile</h3>
  ${[["Name", S.p.first + " " + S.p.surname], ["Email", S.p.email], ["Phone", S.p.phone], ["National ID", S.p.nid + " · NRB verified"], ["Address code", S.p.addr], ["Delivery point", S.p.district + " post office"], ["Replaces", S.p.pobox]].map(([k, v]) => `<div class="kv"><span class="muted">${k}</span><b style="text-align:right">${esc(v)}</b></div>`).join("")}
  <h3 style="margin-top:18px">Who uses my address</h3><p class="small muted">When you move, change your address once and everyone below is updated.</p>
  <div class="list">${ADDRESS_USERS.map(([i, n]) => `<div class="item"><div class="ic">${i}</div><div class="tx"><b>${n}</b><small>${S.addrUsers.includes(n) ? "Has your current address" : "Not shared"}</small></div><span class="pill ${S.addrUsers.includes(n) ? "ok" : ""}">${S.addrUsers.includes(n) ? "Linked" : "Off"}</span></div>`).join("")}</div>
  <form id="f-move"><label>I've moved to<select name="d">${DISTRICTS.map((d) => `<option ${d === S.p.district ? "selected" : ""}>${d}</option>`).join("")}</select></label><button class="btn grad">Update my address everywhere</button></form>
  <br><button class="btn ghost" data-act="reset">Reset demo and sign out</button>`;
SH.cart = () => {
  if (!S.cart.length) return `<h3>Cart</h3><p class="muted">Your cart is empty.</p>`;
  const rows = S.cart.map((c) => ({ ...c, p: PRODUCTS.find((x) => x.id === c.id) }));
  const sub = rows.reduce((a, r) => a + r.p.price * r.q, 0), del = new Set(rows.map((r) => r.p.district)).size * 2500;
  return `<h3>Cart</h3><div class="list">${rows.map((r) => `<div class="item"><div class="ic">${r.p.img}</div><div class="tx"><b>${esc(r.p.name)}</b><small>${r.q} × ${mwk(r.p.price)}</small></div><button class="btn sm ghost" data-rm="${r.id}">✕</button></div>`).join("")}</div>
  <div class="kv"><span class="muted">Subtotal</span><b>${mwk(sub)}</b></div><div class="kv"><span class="muted">Delivery to ${esc(S.p.district)} post office</span><b>${mwk(del)}</b></div><div class="kv"><span>Held in escrow</span><b>${mwk(sub + del)}</b></div><br>
  <label>Pay with<select id="payWith">${S.wallets.map((w) => `<option value="w:${w.id}" ${w.id === S.def ? "selected" : ""}>${w.icon} ${esc(wName(w))}</option>`).join("")}<option value="card">💳 Visa / Mastercard</option><option value="cod">🏤 Cash at the post office on collection</option></select></label><br>
  <button class="btn grad" data-act="checkout">Place order · ${mwk(sub + del)}</button>`;
};

function openSheet(k) {
  if (k.startsWith("wallet:")) {
    const w = S.wallets.find((x) => x.id === k.slice(7));
    return sheet(`<h3>${w.icon} ${esc(wName(w))}</h3><p class="small muted">${esc(w.num)} · linked with your consent</p><div class="big-amt">${mwk(w.bal)}</div><p class="small muted">Balance read from ${esc(wName(w))}. Cash in and out at any post office, which acts as an agent.</p>
      ${w.id === S.def ? `<span class="pill ok">Default for payments</span><br><br>` : `<button class="btn grad" data-setdef="${w.id}">Use for payments</button><br><br>`}<button class="btn ghost" data-unlink="${w.id}">Unlink</button>`);
  }
  if (k.startsWith("util:")) return sheet(SH.util(k.slice(5)));
  sheet(SH[k]());
}

// ---------- Render and events ----------
function render() {
  if (!S.p) return onboarding();
  tabs();
  $("#screen").innerHTML = V[S.tab]();
  const fxs = $("#screen #f-fx"); if (fxs) { const upd = () => { const fd = new FormData(fxs); $("#fxOut").textContent = fxFmt(fxConvert(+fd.get("amt") || 0, fd.get("from"), fd.get("to"))) + " " + fd.get("to"); }; fxs.addEventListener("input", upd); fxs.addEventListener("submit", (e) => e.preventDefault()); upd(); }
  const q = $("#svcQ");
  if (q) q.addEventListener("input", () => { S.svcQ = q.value; const pos = q.selectionStart; render(); const n = $("#svcQ"); n.focus(); n.setSelectionRange(pos, pos); });
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("button, [data-close]"); if (!b) return;
  const d = b.dataset;
  if ("close" in d) return close();
  if (d.tab) return go(d.tab);
  if (d.open === "events") return go("events");
  if (d.open) return openSheet(d.open);
  if (d.util) return openSheet("util:" + d.util);
  if (d.act === "hide") { S.hide = !S.hide; save(); return render(); }
  if (d.act === "reset") { localStorage.removeItem(KEY); LEARN.reset(); S = fresh(); close(); return render(); }
  if (d.insf) { S.insF = d.insf; save(); return render(); }
  if (d.mailf) { S.mailF = d.mailf; save(); return render(); }
  if (d.shopd) { S.shopD = d.shopd; save(); return render(); }
  if (d.evcat) { S.evCat = d.evcat; save(); return render(); }
  if (d.mail) {
    const m = S.mail.find((x) => x.id === d.mail); m.unread = false; save(); render();
    return sheet(`<h3>${esc(m.subject)}</h3><div class="small muted">From ${esc(m.from)} &lt;${esc(m.fromAddr)}&gt; · ${m.date}</div>
      ${m.reg ? `<p><span class="pill reg">🔏 Registered digital mail</span> <span class="small muted">${m.ack ? "Receipt acknowledged " + m.ack : "Sender is notified when you open it"}</span></p>` : "<br>"}
      <div class="mailbody">${esc(m.body)}</div><br>
      ${m.reg && !m.ack ? `<button class="btn grad" data-ack="${m.id}">Acknowledge receipt</button>` : `<button class="btn ghost" data-open="compose">Reply</button>`}`);
  }
  if (d.ack) { const m = S.mail.find((x) => x.id === d.ack); m.ack = localDate(); save(); close(); return toast("Receipt sent. Proof of delivery stored in your vault."); }
  if (d.add) { const c = S.cart.find((x) => x.id === d.add); c ? c.q++ : S.cart.push({ id: d.add, q: 1 }); save(); render(); return toast("Added to cart"); }
  if (d.rm) { S.cart = S.cart.filter((c) => c.id !== d.rm); save(); render(); return openSheet("cart"); }
  if (d.act === "checkout") {
    const sub = S.cart.reduce((a, c) => a + PRODUCTS.find((x) => x.id === c.id).price * c.q, 0), del = new Set(S.cart.map((c) => PRODUCTS.find((x) => x.id === c.id).district)).size * 2500;
    const id = "ORD-" + (30500 + rnd(999));
    const pw = ($("#payWith") || {}).value || "w:" + S.def;
    let method = "Cash on collection";
    if (pw.startsWith("w:")) { const prev = S.def; S.def = pw.slice(2); method = wName(defW()); const ok = pay(sub + del, "Market order " + id + " (escrow)", "🛍️"); S.def = prev; if (!ok) return; }
    else if (pw === "card") { method = "Visa / Mastercard"; S.tx.unshift({ d: localDate(), desc: "Market order " + id + " (escrow)", amt: -(sub + del), icon: "💳", ref: ref("TX"), via: method }); }
    S.orders.unshift({ id, total: sub + del, method, step: pw === "cod" ? 1 : 2, status: pw === "cod" ? "Placed · pay cash when you collect at " + S.p.district + " post office" : "In escrow · on the way to " + S.p.district + " post office" });
    if (typeof ECOM !== "undefined") ECOM.log("app", "Order placed", `${id} ${mwk(sub + del)} via ${method}`);
    S.mail.unshift({ id: "m" + Date.now(), from: "Malawi Postal Services", fromAddr: "shop@post.mw", subject: `Order ${id} confirmed`, body: `Your order is paid into escrow. We will email you when it reaches ${S.p.district} post office.`, date: "Now", unread: true, tag: "Shop" });
    S.cart = []; save(); close(); render(); return toast(pw === "cod" ? "Order placed. Pay cash when you collect." : "Paid with " + method + ". Money held in escrow.");
  }
  if (d.confirm) { const o = S.orders.find((x) => x.id === d.confirm); o.status = "Delivered · seller paid"; o.step = 8; save(); close(); render(); return toast("Delivery confirmed. Escrow released to the seller."); }
  if (d.track) {
    const o = S.orders.find((x) => x.id === d.track); const st = o.step || (o.status.startsWith("Delivered") ? 8 : 2);
    return sheet(`<h3>📦 ${o.id}</h3><p class="small muted">${mwk(o.total)} · ${esc(o.method || "Linked wallet")}</p>
      <div class="list">${ORDER_STEPS.map((s2, i) => `<div class="item"><div class="ic">${i < st ? "✅" : i === st ? "🟡" : "⚪"}</div><div class="tx"><small style="white-space:normal;color:${i <= st ? "var(--ink)" : "var(--muted)"}">${s2}</small></div></div>`).join("")}</div><br>
      ${st < 8 ? `<button class="btn grad" data-confirm="${o.id}">I received it: confirm delivery</button><br><br><button class="btn ghost" data-open="help">Report a problem</button>` : `<span class="pill ok">Seller paid</span>`}`);
  }
  if (d.share) { const t = `${d.share} on Malawi Postal Services district shops`; if (navigator.share) { navigator.share({ title: d.share, text: t, url: location.href }).catch(() => {}); } else { sheet(`<h3>Share</h3><p class="small muted">${esc(t)}</p><div class="list"><a class="item" href="https://wa.me/?text=${encodeURIComponent(t)}" target="_blank" rel="noopener"><div class="ic">💬</div><div class="tx"><b>WhatsApp</b></div></a><a class="item" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent("https://ekbn79.github.io/MPC/#/market")}" target="_blank" rel="noopener"><div class="ic">📘</div><div class="tx"><b>Facebook</b></div></a></div>`); } return; }
  if (d.svc) {
    const [cat, name] = d.svc.split("|"); const c = NATIONAL_SERVICES.find((x) => x.cat === cat); const fee = c.items.find(([n]) => n === name)[1];
    return sheet(`<h3>${c.icon} ${esc(name)}</h3><p class="small muted">${esc(c.agency)}</p>
      <div class="kv"><span class="muted">Applicant</span><b>${esc(S.p.first + " " + S.p.surname)}</b></div><div class="kv"><span class="muted">National ID</span><b>${esc(S.p.nid)} ✓</b></div>
      <div class="kv"><span class="muted">Fee</span><b>${fee ? mwk(fee) : "Free"}</b></div><div class="kv"><span class="muted">Updates sent to</span><b class="mono">${esc(S.p.email)}</b></div>
      <p class="small muted">Your verified ID and consent are passed to the agency's own system. The agency decides; MPC delivers documents to ${esc(S.p.district)} post office.</p>
      <button class="btn grad" data-apply="${esc(d.svc)}">${fee ? "Pay and submit" : "Submit"}</button>`);
  }
  if (d.apply) {
    const [cat, name] = d.apply.split("|"); const c = NATIONAL_SERVICES.find((x) => x.cat === cat); const fee = c.items.find(([n]) => n === name)[1];
    if (name.startsWith("Social cash")) { addTx("Social cash transfer", 15000, "🤝"); save(); close(); render(); return toast("MWK 15,000 paid into your linked wallet."); }
    if (fee && !pay(fee, name, c.icon)) return;
    const r = ref("GOV"); S.reqs.unshift({ ref: r, name, d: localDate(), status: "Submitted" });
    S.mail.unshift({ id: "m" + Date.now(), from: c.agency.split(";")[0], fromAddr: "noreply@services.gov.mw", subject: `Received: ${name} (${r})`, body: `Dear ${S.p.first},\n\nWe have received your application "${name}". Reference ${r}.\n\nYou will get updates in this mailbox. Any document will be posted to ${S.p.district} post office.\n\n(demo message)`, date: "Now", reg: true, unread: true, tag: "Registered" });
    save(); close(); render(); return toast("Submitted. Receipt sent to your mailbox.");
  }
  if (d.event) {
    const ev = EVENTS.find((x) => x.id === d.event);
    return sheet(`<h3>${ev.icon} ${esc(ev.name)}</h3><p class="small muted">📅 ${ev.date}<br>📍 ${esc(ev.place)}</p>
      <form id="f-ev" data-id="${ev.id}"><label>Tickets<select name="q">${[1, 2, 3, 4, 5].map((n) => `<option>${n}</option>`).join("")}</select></label><br><button class="btn grad">${ev.price ? "Pay from wallet" : "Confirm RSVP"}</button></form>`);
  }
  if (d.ticket) { const t = S.tickets.find((x) => x.code === d.ticket); return sheet(`<h3>🎟️ ${esc(t.name)}</h3><p class="small muted">${t.date} · ${t.qty} ticket(s)</p><div class="qr">${qrSvg(t.code)}</div><div class="token">${t.code}</div>`); }
  if (d.setdef) { S.def = d.setdef; save(); close(); render(); return toast("Payments will now come from " + wName(defW())); }
  if (d.unlink) { S.wallets = S.wallets.filter((w) => w.id !== d.unlink); if (S.def === d.unlink) S.def = S.wallets[0] ? S.wallets[0].id : null; save(); close(); render(); return toast("Wallet unlinked"); }
  if (d.mailto) { openSheet("compose"); const t = $("#f-mail [name=to]"); if (t) t.value = d.mailto; return; }
  if (d.act === "copy") { try { navigator.clipboard.writeText(S.p.email + " · " + S.p.addr); toast("Address copied"); } catch { toast(S.p.email); } return; }
  if (d.addc) { const [n, e2] = d.addc.split("|"); S.contacts.unshift({ name: n, email: e2, addr: "shared on request", district: "" }); save(); return openSheet("contacts"); }
  if (d.course !== undefined) { S.course = d.course || null; save(); render(); $("#screen").scrollTop = 0; return; }
  if (d.act === "lreg") { LEARN.register({ name: S.p.first + " " + S.p.surname, email: S.p.email, phone: S.p.phone, nid: S.p.nid, centre: S.p.district, type: "Learner" }); render(); return toast("Registered. Your learner ID works on the web too."); }
  if (d.lenrol) { const c = LEARN.course(d.lenrol); if (c.fee && !pay(c.fee, "Course fee: " + c.title, "🎓")) return; LEARN.enrol(c.id); save(); render(); return toast("Enrolled in " + c.title); }
  if (d.ldone) { const [id, i] = d.ldone.split("|"); LEARN.complete(id, +i); return render(); }
  if (d.scanpay) { const [a, n] = d.scanpay.split("|"); if (pay(+a, n, "▦")) { save(); close(); render(); toast("Paid " + mwk(+a)); } }
});

document.addEventListener("submit", (e) => {
  e.preventDefault(); const f = e.target, fd = new FormData(f);
  if (f.id === "f-send") { const a = +fd.get("amt"); const prev = S.def; S.def = fd.get("w"); const ok = pay(a, "Sent to " + fd.get("to"), "↗"); S.def = prev; if (ok) { save(); close(); render(); toast("Sent " + mwk(a)); } }
  if (f.id === "f-link") {
    const pv = PROVIDERS.find((x) => x.id === fd.get("prov")); const id = pv.id === "bank" ? "bank-" + slug(fd.get("bank")) : pv.id;
    if (S.wallets.find((w) => w.id === id)) return toast("Already linked");
    S.wallets.push({ id, name: pv.name, icon: pv.icon, num: fd.get("num"), bal: 50000 + rnd(250000), bank: pv.id === "bank" ? fd.get("bank") : null });
    if (!S.def) S.def = id; save(); close(); render(); return toast(wName(S.wallets[S.wallets.length - 1]) + " linked");
  }
  if (f.id === "f-find") {
    const q = fd.get("q").trim().split(/\s+/); const email = q.length > 1 ? `${slug(q[0])}@${slug(q[q.length - 1])}.mw` : null;
    $("#found").innerHTML = email ? `<div class="list" style="margin-top:10px"><div class="item"><div class="ic">🔎</div><div class="tx"><b>${esc(fd.get("q"))}</b><small class="mono">${esc(email)}</small></div><button class="btn sm grad" data-addc="${esc(fd.get("q"))}|${esc(email)}">Save</button></div></div><p class="small muted">Only people who chose to be listed are shown. Their address code stays private until they share it.</p>` : `<p class="small muted">Type a first name and a surname.</p>`;
  }
  if (f.id === "f-move") {
    const dn = fd.get("d"); S.p.district = dn; S.p.addr = `${dn.slice(0, 3).toUpperCase()}-${1000 + rnd(8999)}-${String.fromCharCode(65 + rnd(26))}`;
    S.mail.unshift({ id: "m" + Date.now(), from: "Malawi Postal Services", fromAddr: "address@post.mw", subject: "Your address has been updated", body: `Your new address code is ${S.p.addr} (${dn}).\n\nWe told ${S.addrUsers.length} organisations: ${S.addrUsers.join(", ")}.\n\nYour email ${S.p.email} stays the same.`, date: "Now", reg: true, unread: true, tag: "Registered" });
    save(); close(); render(); return toast("Address updated with " + S.addrUsers.length + " organisations");
  }
  if (f.id === "f-util") {
    const u = UTILITIES.find((x) => x.id === f.dataset.id), a = +fd.get("amt");
    if (!pay(a, u.name + " · " + fd.get("acct"), u.icon)) return; save(); render();
    const tok = u.token ? Array.from({ length: 5 }, () => String(1000 + rnd(8999))).join(" ") : u.id === "wifi" ? Math.random().toString(36).slice(2, 8).toUpperCase() : null;
    sheet(`<h3>${u.icon} Payment successful</h3><div class="big-amt">${mwk(a)}</div><div class="kv"><span class="muted">${u.field}</span><b>${esc(fd.get("acct"))}</b></div><div class="kv"><span class="muted">Receipt</span><b class="mono">${ref("RC")}</b></div>${tok ? `<p class="small muted">${u.token ? "Enter this token on your meter" : "Wi-Fi voucher"}:</p><div class="token">${tok}</div>` : ""}<p class="small muted">A copy of the receipt is in your mailbox.</p>`);
    S.mail.unshift({ id: "m" + Date.now(), from: u.name, fromAddr: "receipts@post.mw", subject: `Receipt: ${mwk(a)} paid`, body: `Account ${fd.get("acct")}\nAmount ${mwk(a)}${tok ? "\nToken/voucher: " + tok : ""}`, date: "Now", unread: true, tag: "Receipt" }); save(); tabs();
  }
  if (f.id === "f-help") {
    const q = fd.get("q").trim(); if (!q) return; const log = $("#hlog");
    const add = (who, t) => { const el = document.createElement("div"); el.className = "small"; el.style.cssText = "padding:8px 10px;border-radius:12px;margin:4px 0;" + (who === "me" ? "background:var(--violet);align-self:flex-end;margin-left:30%" : "background:var(--bg2);margin-right:20%"); el.textContent = t; log.appendChild(el); log.scrollTop = log.scrollHeight; };
    add("me", q); f.reset();
    if (/help ?desk|agent|human|ticket|complain|problem/i.test(q)) { const t = ECOM.ticket(q, /urgent|fraud|stolen/i.test(q) ? "Critical" : "High", S.p.email); add("bot", `Ticket ${t.id} raised (${t.priority}). An agent will reply to ${S.p.email} within ${SLA[t.priority]} hour${SLA[t.priority] > 1 ? "s" : ""}.`); return; }
    return add("bot", botAnswer(q));
  }
  if (f.id === "f-quiz") { const c = LEARN.course(f.dataset.id); const e2 = LEARN.submitQuiz(c.id, c.quiz.map((_, i) => fd.get("q" + i))); render(); return toast(e2.cert ? "Passed! Certificate issued." : "Score " + e2.score + "%. Finish all lessons and score 67% to pass."); }
  if (f.id === "f-seat") { if (!pay(500, "Learning centre seat, " + fd.get("c"), "🏫")) return; LEARN.book(Object.fromEntries(fd)); save(); close(); render(); return toast("Seat booked"); }
  if (f.id === "f-ev") {
    const ev = EVENTS.find((x) => x.id === f.dataset.id), q = +fd.get("q");
    if (ev.price && !pay(ev.price * q, `${q} × ${ev.name}`, "🎟️")) return;
    S.tickets.unshift({ code: "TK" + (10000 + rnd(89999)), name: ev.name, date: ev.date, qty: q }); ev.going += q; save(); close(); render(); toast(ev.price ? "Tickets bought" : "You're going!");
  }
  if (f.id === "f-mail") {
    S.sent.unshift({ to: fd.get("to"), subject: fd.get("subject"), date: "Now", reg: fd.get("reg") === "on" });
    if (fd.get("reg") === "on" && !pay(500, "Registered e-mail to " + fd.get("to"), "🔏")) return;
    save(); close(); S.mailF = "Sent"; render(); toast(fd.get("reg") === "on" ? "Sent as registered mail. Proof of delivery will follow." : "Sent");
  }
});

SH.seat = () => `<h3>Book a learning centre seat</h3><form id="f-seat"><label>Centre<select name="c">${LEARN_CENTRES.map((c) => `<option ${c.district === S.p.district ? "selected" : ""}>${c.district}</option>`).join("")}</select></label>
  <label>Date<input type="date" name="d" value="${localDate()}"></label><label>Session<select name="s"><option>08:00 to 10:00</option><option>10:00 to 12:00</option><option>13:00 to 15:00</option><option>15:00 to 17:00</option></select></label>
  <label>Purpose<select name="p"><option>Online course</option><option>Online exam</option><option>Job applications</option></select></label><br><button class="btn grad">Book seat (MWK 500)</button></form>`;
SH.help = () => `<h3>💬 MPS Help</h3><div class="list" id="hlog" style="padding:10px;max-height:280px;overflow-y:auto"><div class="small">Hello ${esc(S.p.first)}! Ask about orders, tracking, payments, refunds, selling or tenders. Say "help desk" to reach a person.</div></div>
  <form id="f-help" style="display:flex;gap:8px;margin-top:10px"><input name="q" placeholder="Type a question" autocomplete="off"><button class="btn sm grad">Send</button></form>`;
SH.fx = () => `<h3>💱 Forex rates (MWK)</h3><p class="small muted">${FX_ASOF}. Indicative, for remittances, cross-border parcels and export pricing.</p>
  <form id="f-fx" class="grid2" style="align-items:end"><label style="grid-column:1/-1">Amount<input name="amt" type="number" min="0" step="any" value="100" inputmode="decimal"></label>
  <label>From<select name="from">${["MWK", ...FX_RATES.map((r) => r[0])].map((c) => `<option ${c === "USD" ? "selected" : ""}>${c}</option>`).join("")}</select></label>
  <label>To<select name="to">${["MWK", ...FX_RATES.map((r) => r[0])].map((c) => `<option ${c === "MWK" ? "selected" : ""}>${c}</option>`).join("")}</select></label></form>
  <div class="big-amt" id="fxOut"></div>
  <div class="list">${FX_RATES.map(([c, n, f, mid, ch]) => `<div class="item"><div class="ic">${f}</div><div class="tx"><b>${c}</b><small>${n} · buy ${fxFmt(mid * (1 - FX_SPREAD))} · sell ${fxFmt(mid * (1 + FX_SPREAD))}</small></div><div class="amt">${fxFmt(mid)}<small class="${ch > 0 ? "up" : ch < 0 ? "down" : "muted"}">${ch > 0 ? "▲" : ch < 0 ? "▼" : "–"} ${Math.abs(ch).toFixed(1)}%</small></div></div>`).join("")}</div>`;
SH.trends = () => `<h3>📈 What's selling (next 4 weeks)</h3><p class="small muted">Forecast from 12 weeks of sales across all district shops and post office services.</p>
  <h2>Selling high</h2><div class="list">${DEMAND.high().slice(0, 6).map(trendRow).join("")}</div>
  <h2>Selling low</h2><div class="list">${DEMAND.low().slice(0, 5).map(trendRow).join("")}</div>`;
const trendRow = (r) => `<div class="item"><div class="ic">${r.img || "🛎️"}</div><div class="tx"><b>${esc(r.name)}</b><small>${r.kind}${r.district ? " · " + r.district : ""} · ${r.conf}% confidence</small></div><div class="amt ${r.growth > 0 ? "up" : "down"}">${sparkSvg(r.hist, r.fc, 70, 22)}<small>${r.growth > 0 ? "+" : ""}${Math.round(r.growth * 100)}%</small></div></div>`;
SH.compose = () => `<h3>New message</h3><form id="f-mail"><label>From</label><div class="mono small">${esc(S.p.email)}</div>
  <label>To<input name="to" required value="info@mra.gov.mw"></label><label>Subject<input name="subject" required value="Question about my TPIN"></label><label>Message<textarea name="body" rows="5">Hello,\n\n</textarea></label>
  <label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" name="reg" style="width:auto"> Send as registered mail with proof of delivery (MWK 500)</label><br><button class="btn grad">Send</button></form>`;

// ---------- DPCRIS additions: my parcels (identity-gated by the wallet), consent, complaints, agent mode ----------
const dpMine = () => DP.st.parcels.filter((p) => [p.receiver.wallet, p.sender.wallet].includes(S.p.email));
const dpPill = (s) => `<span class="pill ${s.status === "On time" ? "ok" : "reg"}">${s.status}</span>`;
const dpOpN = (id) => (DP_OPERATORS.find((o) => o.id === id) || { name: id }).name;
const dpBaseHome = V.home;
V.home = () => dpBaseHome().replace('<button class="insbanner" data-tab="insights">', `<button class="insbanner" data-tab="parcels"><span>📡</span><div><b>My parcels and alerts</b><small>Every courier, one place · ${dpMine().filter((p) => p.state < 4).length} on the way</small></div><span class="muted">›</span></button>
  <button class="insbanner" data-tab="agent"><span>🧾</span><div><b>Agent mode</b><small>Counter and courier capture, works offline</small></div><span class="muted">›</span></button>
  <button class="insbanner" data-tab="insights">`);
V.parcels = () => {
  const mine = dpMine();
  return `<button class="chip" data-tab="home">← Home</button>
  <h1 style="margin-top:12px">My parcels</h1>
  <p class="small muted" style="margin-top:-6px">Parcels sent to or from <b class="mono">${esc(S.p.email)}</b>, from MPC and every licensed courier. Your verified wallet address is your ID check, so only you see names and places.</p>
  <div class="list">${mine.map((p) => { const s = DP.standard(p); return `<button class="item" data-dpp="${p.id}"><div class="ic">${p.state >= 4 ? "✅" : p.state >= 3 ? "📬" : "🚚"}</div><div class="tx"><b>${p.id}</b><small>${esc(dpOpN(p.op))} · ${esc(p.origin)} → ${esc(p.dest)}</small><small>${DP_STATES[p.state]} · standard ${s.days} day(s)</small></div><div class="amt">${dpPill(s)}</div></button>`; }).join("") || `<div class="item"><div class="tx muted">No parcels yet</div></div>`}</div>
  <h2>Notices I get</h2><div class="list">${mine.flatMap((p) => p.notices.filter((n) => n.to.includes("Receiver")).map((n) => `<div class="item"><div class="ic">${n.ch === "SMS" ? "💬" : n.ch === "WhatsApp" ? "🟢" : "✉️"}</div><div class="tx"><b>${n.ch}</b><small>${esc(n.msg)}</small></div><div class="amt small muted">${n.t.slice(5)}</div></div>`)).slice(0, 6).join("") || `<div class="item"><div class="tx muted">None yet</div></div>`}</div>
  <p class="small muted">Tracking data follows MACRA's DPCRIS parcel standard. Android app now; iOS app planned.</p>`;
};
SH.dpp = (id) => {
  const p = DP.find(id), s = DP.standard(p);
  return `<h3>📦 ${p.id}</h3><p class="small muted">${esc(dpOpN(p.op))} · ${p.service} · ${p.route} · licence ${p.licence.status}</p>
  <div class="list">${DP_STATES.map((st2, i) => `<div class="item"><div class="ic">${i <= p.state ? "✅" : "⚪"}</div><div class="tx"><b>${st2}</b><small>${p.events[i] ? esc(p.events[i].office) + " · " + dpStamp(p.events[i].at) : "-"}</small></div></div>`).join("")}</div>
  <div class="kv"><span class="muted">Standard</span><b>${s.days} day(s) · ${s.status}</b></div><div class="kv"><span class="muted">Sender</span><b>${esc(p.sender.name)}</b></div><div class="kv"><span class="muted">Paid</span><b>${mwk(p.tariffApplied)}</b></div>
  <div style="background:#fff;border-radius:12px;padding:10px;margin:10px 0">${dpBarcode(p.id, 46)}<div class="mono small" style="text-align:center;color:#000">${p.id}</div></div>
  <form id="f-dpc" data-id="${p.id}"><b class="small">Send me notices by</b><div class="chips" style="margin-top:6px">${[["sms", "SMS"], ["whatsapp", "WhatsApp"], ["email", "Email"]].map(([k, l]) => `<label class="chip" style="display:flex;gap:6px;align-items:center"><input type="checkbox" name="${k}" ${p.consent[k] ? "checked" : ""} style="width:auto;margin:0">${l}</label>`).join("")}</div><button class="btn sm ghost">Save preferences</button></form><br>
  ${p.state >= 4 ? `<b class="small">Rate this delivery</b><div class="chips" style="margin-top:6px">${[1, 2, 3, 4, 5].map((n) => `<button class="chip ${p.rating === n ? "on" : ""}" data-dprate="${p.id}:${n}">${n} ★</button>`).join("")}</div>` : ""}
  <button class="btn ghost" data-dpcomp="${p.id}">Report a problem</button>`;
};
SH.dpcomp = (id) => `<h3>Report a problem with ${id}</h3><form id="f-dpcomp" data-id="${id}"><label>Problem<select name="category"><option>Delayed</option><option>Damaged</option><option>Lost</option><option>Overcharged</option><option>Rude service</option></select></label>
  <label>What happened<textarea name="text" rows="3" required>The parcel arrived damaged.</textarea></label><label>Photos or receipt<input type="file" name="ev" accept="image/*,application/pdf" multiple></label>
  <p class="small muted">Sent to the courier and to MACRA with a fingerprint of each file, so the evidence can't be swapped later.</p><button class="btn grad">Send complaint</button></form>`;
V.agent = () => {
  const s = DP.st, op = "MPC", open = s.parcels.filter((p) => p.op === op && p.state < 4).slice(0, 8);
  return `<button class="chip" data-tab="home">← Home</button>
  <h1 style="margin-top:12px">Agent mode</h1>
  <p class="small muted" style="margin-top:-6px">For post office clerks and couriers. Capture parcels and each step with or without signal; events wait on the phone and sync later, never twice.</p>
  <div class="grid2"><button class="tile" data-dpa="online"><small>Connection</small><b style="font-size:18px">${s.online ? "🟢 Online" : "🔴 Offline"}</b><small>Tap to ${s.online ? "go offline" : "go online"}</small></button>
  <button class="tile" data-dpa="sync"><small>Waiting to sync</small><b style="font-size:18px">${s.outbox.length}</b><small>${s.online ? "Tap to sync" : "Syncs when online"}</small></button></div>
  <h2>Register a parcel</h2>
  <form id="f-dpreg" class="list" style="padding:12px"><div class="grid2"><label style="margin-top:0">Service<select name="service">${DP_SERVICES.map((v) => `<option>${v}</option>`).join("")}</select></label><label style="margin-top:0">Weight kg<input name="weight" type="number" step="0.1" min="0.05" max="30" value="1.2"></label>
  <label>From<select name="origin">${DISTRICTS.map((d) => `<option ${d === S.p.district ? "selected" : ""}>${d}</option>`).join("")}</select></label><label>To<select name="dest">${DISTRICTS.map((d) => `<option ${d === "Lilongwe" ? "selected" : ""}>${d}</option>`).join("")}</select></label></div>
  <label>Receiver<input name="rname" value="Grace Chirwa" required></label><label>Receiver phone<input name="rphone" value="+265 88 731 2290" required></label><label>Receiver address (optional)<input name="rwallet" value="grace@chirwa.mw"></label>
  <div class="chips" style="margin-top:10px">${[["csms", "SMS", 1], ["cwa", "WhatsApp", 0], ["cemail", "Email", 1]].map(([k, l, c]) => `<label class="chip" style="display:flex;gap:6px;align-items:center"><input type="checkbox" name="${k}" ${c ? "checked" : ""} style="width:auto;margin:0">${l}</label>`).join("")}</div>
  <input type="hidden" name="sname" value="${esc(S.p.first + " " + S.p.surname)}"><input type="hidden" name="sphone" value="${esc(S.p.phone)}"><input type="hidden" name="swallet" value="${esc(S.p.email)}">
  <button class="btn grad">Register and make label</button></form>
  <h2>Scan or update</h2>
  <form id="f-dpscan" class="list" style="padding:12px"><label style="margin-top:0">Parcel ID<input name="id" placeholder="Scan or type" value="${esc(S.dpSel || "")}"></label>
  <div class="chips" style="margin-top:10px">${DP_STATES.slice(1).map((x) => `<button class="chip" name="state" value="${x}">${x}</button>`).join("")}</div></form>
  <h2>Open parcels</h2><div class="list">${open.map((p) => `<button class="item" data-dpsel="${p.id}"><div class="ic">📦</div><div class="tx"><b>${p.id}</b><small>${esc(p.origin)} → ${esc(p.dest)} · ${DP_STATES[p.state]}</small></div><div class="amt">${dpPill(DP.standard(p))}</div></button>`).join("")}</div>
  <h2>Sync log</h2><div class="list">${s.syncLog.slice(0, 6).map((l) => `<div class="item"><div class="tx"><small style="white-space:normal;color:var(--ink)">${esc(l.msg)}</small><small class="mono">${l.eid} · ${l.t.slice(11)}</small></div></div>`).join("") || `<div class="item"><div class="tx muted">Nothing yet</div></div>`}</div>
  <p class="small muted">On a real agent phone the outbox is encrypted with the Android Keystore. Sample data only.</p>`;
};
SH.dplabel = (id) => { const p = DP.find(id) || (DP.st.outbox.find((e) => e.parcel && e.parcel.id === id) || {}).parcel; return `<h3>Label ${p.id}</h3><div style="background:#fff;color:#000;border-radius:12px;padding:12px">
  <div style="display:flex;justify-content:space-between;font-size:13px"><b>📮 Malawi Postal Services</b><span>${p.service} · ${p.band}</span></div>${dpBarcode(p.id, 50)}<div class="mono" style="text-align:center;letter-spacing:2px">${p.id}</div>
  <div style="display:flex;gap:10px;align-items:center;margin-top:8px"><div style="width:84px">${dpQr(p.id + "|" + p.op + "|" + p.dest)}</div><div style="font-size:13px">To <b>${esc(p.dest)}</b><br>${esc(p.receiver.name)}<br>${mwk(p.tariffApplied)} · ${p.tariffVersion}<br>Licence ${p.licence.status}</div></div></div>
  <p class="small muted">${DP.st.online ? "Sent to the server." : "Saved on this phone. It will sync when you are back online."}</p>`; };

document.addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b || !S.p) return; const d = b.dataset;
  if (d.dpp) return sheet(SH.dpp(d.dpp));
  if (d.dpcomp) return sheet(SH.dpcomp(d.dpcomp));
  if (d.dprate) { const [id, n] = d.dprate.split(":"); DP.rate(id, +n, S.p.email); sheet(SH.dpp(id)); return toast("Thanks for rating"); }
  if (d.dpsel) { S.dpSel = d.dpsel; save(); render(); return; }
  if (d.dpa === "online") { DP.setOnline(!DP.st.online); render(); return toast(DP.st.online ? "Back online" : "Offline: events will wait on this phone"); }
  if (d.dpa === "sync") { if (!DP.st.online) return toast("Go online to sync"); const r = DP.sync(); render(); return toast(`Synced ${r.sent}, retrying ${r.retry}, duplicates ignored ${r.dup}`); }
});
document.addEventListener("submit", async (e) => {
  const f = e.target, fd = new FormData(f);
  if (f.id === "f-dpc") { DP.setConsent(f.dataset.id, { sms: fd.get("sms") === "on", whatsapp: fd.get("whatsapp") === "on", email: fd.get("email") === "on" }, S.p.email); close(); return toast("Notice preferences saved"); }
  if (f.id === "f-dpcomp") {
    const p = DP.find(f.dataset.id), ev = [];
    for (const file of Array.from(f.querySelector("input[type=file]").files || []).slice(0, 5)) { let h = ""; try { h = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()))).map((x) => x.toString(16).padStart(2, "0")).join(""); } catch (er) { h = dpSha256(file.name + file.size); } ev.push({ name: file.name, size: file.size, type: file.type, hash: h }); }
    const c = DP.complain({ parcel: p.id, op: p.op, category: fd.get("category"), text: fd.get("text"), evidence: ev, by: S.p.email });
    S.mail.unshift({ id: "m" + Date.now(), from: dpOpN(p.op), fromAddr: "complaints@" + p.op.toLowerCase() + ".mw", subject: `Complaint ${c.id} received`, body: `We have your complaint about ${p.id} (${c.category}) with ${ev.length} file(s). A copy has gone to MACRA. We reply within 5 working days.\n\n(demo message)`, date: "Now", unread: true, tag: "Parcel" });
    save(); close(); render(); return toast(`Complaint ${c.id} sent`);
  }
  if (f.id === "f-dpreg") { const p = DP.newParcel({ ...Object.fromEntries(fd), op: "MPC" }); S.dpSel = p.id; save(); render(); return sheet(SH.dplabel(p.id)); }
  if (f.id === "f-dpscan") { const id = String(fd.get("id") || "").trim().toUpperCase(), stt = e.submitter && e.submitter.value; if (!id) return toast("Type or scan a parcel ID"); if (!DP.find(id) && !DP.st.outbox.some((x) => x.parcel && x.parcel.id === id)) return toast("No parcel " + id); if (stt) { DP.capture({ type: "event", id, state: stt }); toast(`${id}: ${stt} ${DP.st.online ? "sent" : "saved offline"}`); } S.dpSel = id; save(); render(); }
});
const dpBaseRender = render;
render = function () { if (S.p) { DP_CHAT_IDENTITY = S.p.email; DP.ensureFor(S.p.email, S.p.first + " " + S.p.surname, S.p.phone, S.p.district); } dpBaseRender(); };

// ---------- Geography filter: national, region, district, post office (added 11 Dec 2026) ----------
const geoBaseInsights = V.insights;
V.insights = () => GEO.withDemand(S.geo || {}, () => geoBaseInsights().replace('<h2>📊 Demand forecast</h2>', `<h2>📊 Demand forecast</h2>${GEO.bar("geoApp", S.geo || {}, "app")}${GEO.level(S.geo) !== "National" ? `<p class="small muted">${esc(GEO.label(S.geo))}: products from the district shop; services are an estimated share of national volume.</p>` : ""}`));
const geoBaseAgent = V.agent;
V.agent = () => { const keep = DP.st.parcels; const g = S.geo || {}; if (GEO.level(g) === "National") return geoBaseAgent(); try { DP.st.parcels = keep.filter((p) => GEO.parcel(g, p)); return geoBaseAgent().replace("<h2>Open parcels</h2>", `<h2>Open parcels</h2>${GEO.bar("geoApp", g, "app")}`); } finally { DP.st.parcels = keep; } };
const geoBaseRender = render;
render = function () { geoBaseRender(); const sc = $("#screen"); GEO.groupSelects(sc); if (!S.p) return; if (S.tab === "agent" && !sc.querySelector("#geoApp")) { const h = Array.from(sc.querySelectorAll("h2")).find((x) => x.textContent === "Open parcels"); if (h) h.insertAdjacentHTML("afterend", GEO.bar("geoApp", S.geo || {}, "app")); } GEO.wire(sc, "geoApp", () => S.geo || {}, (g) => { S.geo = g; save(); }, render); GEO.groupSelects(sc); };
const geoBaseSheet = sheet;
sheet = function (html) { geoBaseSheet(html); GEO.groupSelects($("#sheetBody")); };

// MPS Wallet addition (14 Dec 2026): AI language detector by region and district. Adds a Home banner and a
// "Languages" screen; the existing screens are wrapped, not replaced.
(function () {
  const st = document.createElement("style");
  st.textContent = `.lbar{display:flex;height:12px;border-radius:6px;overflow:hidden;background:var(--line)}.lbar span{display:block;height:100%}
.llegend{display:flex;flex-wrap:wrap;gap:4px 12px;margin:8px 0;font-size:12.5px;color:var(--muted)}.llegend i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px}
.lcard{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px;margin-bottom:12px}.lcard h3{margin:0 0 8px;font-size:15px}
.lcard textarea{width:100%;min-height:76px;box-sizing:border-box;border-radius:12px;border:1px solid var(--line);background:var(--bg2);color:var(--ink);padding:10px;font:inherit}
.lprob{display:grid;grid-template-columns:96px 1fr 40px;gap:5px 8px;align-items:center;font-size:12.5px;margin-top:8px}.lprob .pb{height:8px;border-radius:4px;background:var(--line);overflow:hidden}.lprob .pb span{display:block;height:100%}
.lrow{display:grid;grid-template-columns:92px 1fr;gap:8px;align-items:center;font-size:12.5px;margin:6px 0}`;
  document.head.appendChild(st);
})();

const langMyArea = () => { const g = S.geo || {}; if (g.district || g.region) return { region: g.region || "", district: g.district || "" }; const d = S.p && S.p.district; return d && LANG_MIX[d] ? { region: GEO.regionOf(d), district: d } : {}; };
function langAppResult(text) {
  const f = langMyArea(); const r = LANGDET.detect(text, f); if (!r) return `<p class="small muted">Type a message or pick a sample.</p>`;
  const L = (k) => LANGS[k].name; const cur = typeof I18N !== "undefined" ? I18N.lang : "en";
  return `<p style="margin:8px 0 0"><b>${L(r.top.code)}</b> · ${Math.round(r.top.p * 100)}% · <span class="muted small">${r.conf} confidence</span></p>
  <p class="small muted" style="margin:4px 0">Suggested interface: ${r.suggest.ui === "ny" ? "Chichewa" : "English"} (${r.suggest.note})</p>
  ${r.suggest.ui !== cur ? `<button class="btn sm ghost" data-langui="${r.suggest.ui}">Switch to ${r.suggest.ui === "ny" ? "Chichewa" : "English"}</button>` : ""}
  <div class="lprob">${r.ranked.slice(0, 4).map((x) => `<span>${L(x.code)}</span><span class="pb"><span style="width:${Math.max(1, Math.round(x.p * 100))}%;background:${LANG_COLORS[x.code]}"></span></span><span>${Math.round(x.p * 100)}%</span>`).join("")}</div>`;
}
V.languages = () => {
  const f = langMyArea(); const m = LANGMAP.mix(f); const reg = f.region ? LANGMAP.mix({ region: f.region }) : null;
  const rows = f.region ? REGIONS[f.region] : Object.keys(REGIONS);
  return `<button class="chip" data-tab="home">← Home</button>
  <h1 style="margin-top:12px">Languages</h1>
  <p class="small muted" style="margin-top:-6px">AI language detector for your region and district. The app can answer in the language people around you speak.</p>
  ${GEO.bar("geoLangApp", f, "app")}
  <div class="lcard"><h3>🗣️ ${esc(GEO.label(f))}</h3>${LANGMAP.bar(m.rows)}${LANGMAP.legend(m.rows, 5)}
    <p class="small muted" style="margin:0">Most spoken: <b>${LANGS[m.top].name}</b> (${m.rows[0][1]}%). Interface: ${LANGMAP.suggest(m.top).ui === "ny" ? "Chichewa" : "English"}${LANGS[m.top].ui ? "" : ` · ${LANGS[m.top].name} planned`}.</p></div>
  ${reg && f.district ? `<div class="lcard"><h3>${esc(f.region)} Region</h3>${LANGMAP.bar(reg.rows)}${LANGMAP.legend(reg.rows, 4)}</div>` : ""}
  <div class="lcard"><h3>🤖 Detect a message's language</h3>
    <textarea id="langAppT" placeholder="Type in any Malawian language or English">${esc(S.langT || "")}</textarea>
    <div class="chips" style="margin:8px 0 0">${Object.keys(LANGDET.SAMPLES).map((k) => `<button class="chip" data-langsample="${k}">${LANGS[k].name}</button>`).join("")}</div>
    <div id="langAppOut">${langAppResult(S.langT || "")}</div></div>
  <div class="lcard"><h3>${f.region ? "Districts in the " + esc(f.region) + " Region" : "By region"}</h3>
    ${rows.map((x) => { const mm = LANGMAP.mix(f.region ? { district: x } : { region: x }); return `<div class="lrow"><span>${esc(f.region ? x : x + " Region")}<br><small class="muted">${LANGS[mm.top].name}</small></span>${LANGMAP.bar(mm.rows)}</div>`; }).join("")}
    <p class="small muted" style="margin:8px 0 0">Indicative estimates for the prototype; a live system uses the NSO census tables.</p></div>`;
};
const langBaseHome = V.home;
V.home = () => langBaseHome().replace('<button class="insbanner" data-tab="insights">', `<button class="insbanner" data-tab="languages"><span>🗣️</span><div><b>Languages</b><small>AI language detector for your district</small></div><span class="muted">›</span></button>
  <button class="insbanner" data-tab="insights">`);
const langBaseRender = render;
render = function () {
  langBaseRender();
  if (!S.p || S.tab !== "languages") return;
  const sc = $("#screen");
  GEO.wire(sc, "geoLangApp", () => langMyArea(), (g) => { S.geo = g; save(); }, render);
  const ta = sc.querySelector("#langAppT"), out = sc.querySelector("#langAppOut");
  if (ta) ta.addEventListener("input", () => { S.langT = ta.value; out.innerHTML = langAppResult(S.langT); });
  sc.querySelectorAll("[data-langsample]").forEach((b) => b.addEventListener("click", () => { S.langT = LANGDET.SAMPLES[b.dataset.langsample]; ta.value = S.langT; out.innerHTML = langAppResult(S.langT); }));
  if (out) out.addEventListener("click", (e) => { const u = e.target.closest("[data-langui]"); if (u && typeof I18N !== "undefined") { I18N.set(u.dataset.langui); out.innerHTML = langAppResult(S.langT || ""); } });
};

render();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
