// MPS Wallet: mobile app prototype for Malawi Postal Services.
// Mock data only; state is kept in localStorage on this device.
{
const KEY = "mps-wallet-app-v1";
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

const HOLDINGS = [
  { id: "mwk", name: "Malawi Kwacha", sub: "Postal Wallet", icon: "💳", chg: 0 },
  { id: "sav", name: "Savings", sub: "Partner Bank A · 9% p.a.", icon: "🏦", chg: 0.7 },
  { id: "bond", name: "Treasury note", sub: "Partner Asset Manager C", icon: "📈", chg: 1.9 },
  { id: "unit", name: "Money market fund", sub: "Partner Asset Manager C", icon: "💹", chg: 1.2 },
  { id: "pen", name: "Micro-pension", sub: "Partner Pension Fund D", icon: "🧓", chg: 0.9 },
  { id: "pts", name: "Post points", sub: "1 point = MWK 1", icon: "⭐", chg: 0 },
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
  return { p: null, bal: 0, hold: { sav: 45000, bond: 120000, unit: 38000, pen: 22000, pts: 1850 }, tx: [], mail: [], sent: [], cart: [], orders: [], tickets: [], reqs: [], hide: false, tab: "home", shopD: "All", svcQ: "", evCat: "All", mailF: "Inbox" };
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { S = fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2600); }
function addTx(desc, amt, icon = "💳") { S.bal += amt; S.tx.unshift({ d: localDate(), desc, amt, icon, ref: ref("TX") }); }
function pay(amt, desc, icon) {
  if (S.bal < amt) { toast("Not enough balance. Tap Receive or Top up."); return false; }
  addTx(desc, -amt, icon); S.hold.pts += Math.floor(amt / 100); return true;
}
const total = () => S.bal + S.hold.sav + S.hold.bond + S.hold.unit + S.hold.pen + S.hold.pts;
const unread = () => S.mail.filter((m) => m.unread).length;

// ---------- Onboarding ----------
function onboarding() {
  $("#tabs").style.display = "none";
  $("#screen").innerHTML = `
  <form class="onb" id="onb">
    <div class="logo">📮</div>
    <h1 style="font-size:26px;margin:0">MPS Wallet</h1>
    <p class="muted">One app for your money, your post, your district market and every public service. Sign up with your national ID.</p>
    <label>First name<input name="first" required value="Chikondi" autocomplete="given-name"></label>
    <label>Surname<input name="surname" required value="Mwale" autocomplete="family-name"></label>
    <label>Mobile number<input name="phone" required value="+265 99 123 4567" inputmode="tel"></label>
    <label>National ID number<input name="nid" required value="MW-7H2K9QXP"></label>
    <label>Home district<select name="district">${DISTRICTS.map((d) => `<option ${d === "Mulanje" ? "selected" : ""}>${d}</option>`).join("")}</select></label>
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
      addTx("Welcome bonus (demo)", 75000, "🎁");
      addTx("Social cash transfer", 15000, "🤝");
      save(); $("#tabs").style.display = ""; go("home"); toast("Wallet created. Your email is " + S.p.email);
    }, 1100);
  });
}

// ---------- Tabs ----------
const TABS = [["home", "💳", "Wallet"], ["mail", "✉️", "Mail"], ["shop", "🛍️", "Shop"], ["services", "🏛️", "Services"], ["events", "🎟️", "Events"]];
function tabs() {
  $("#tabs").innerHTML = TABS.map(([id, ic, l]) => `<button data-tab="${id}" class="${S.tab === id ? "on" : ""}"><span class="ti">${ic}</span>${l}${id === "mail" && unread() ? `<span class="dotn">${unread()}</span>` : ""}</button>`).join("");
}
function go(t) { S.tab = t; save(); render(); $("#screen").scrollTop = 0; }

const V = {};

V.home = () => {
  const p = S.p, hide = S.hide, t = total();
  const pts = [40, 44, 43, 50, 55, 53, 61, 66, 64, 72, 78, 84];
  const max = Math.max(...pts), min = Math.min(...pts);
  const path = pts.map((v, i) => `${i ? "L" : "M"}${(i / (pts.length - 1)) * 300},${50 - ((v - min) / (max - min)) * 44}`).join(" ");
  return `
  <div class="top">
    <div class="who"><div class="avatar">${esc(p.first[0] + p.surname[0])}</div><div><b>Hi, ${esc(p.first)}</b><small class="mono">${esc(p.email)}</small></div></div>
    <button class="iconbtn" data-open="profile" aria-label="Profile">⚙️</button>
  </div>
  <div class="hero">
    <div class="lbl">Total balance <button data-act="hide">${hide ? "Show" : "Hide"}</button></div>
    <div class="bal">${hide ? "MWK ••••••" : mwk(t)}</div>
    <span class="chg">▲ 3.4% this month</span>
    <svg viewBox="0 0 300 54" preserveAspectRatio="none" aria-hidden="true"><path d="${path} L300,54 L0,54 Z" fill="rgba(255,255,255,.15)"/><path d="${path}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>
    <div class="addr"><span>📍 ${esc(p.addr)}</span><span>📮 ${esc(p.pobox)}</span></div>
  </div>
  <div class="actions">
    ${[["send", "↗", "Send"], ["receive", "↙", "Receive"], ["pay", "⚡", "Pay bills"], ["cashout", "🏤", "Cash out"], ["scan", "▦", "Scan"]].map(([a, i, l]) => `<button class="act" data-open="${a}"><span>${i}</span>${l}</button>`).join("")}
  </div>
  <h2>Pay bills <button data-open="pay">See all</button></h2>
  <div class="util">${UTILITIES.slice(0, 8).map((u) => `<button data-util="${u.id}"><span>${u.icon}</span>${u.short}</button>`).join("")}</div>
  <h2>My assets</h2>
  <div class="list">
    ${HOLDINGS.map((h) => { const v = h.id === "mwk" ? S.bal : S.hold[h.id]; return `<button class="item" data-open="asset:${h.id}"><div class="ic">${h.icon}</div><div class="tx"><b>${h.name}</b><small>${h.sub}</small></div><div class="amt">${hide ? "••••" : (h.id === "pts" ? v.toLocaleString() + " pts" : mwk(v))}<small class="${h.chg ? "up" : "muted"}">${h.chg ? "▲ " + h.chg + "%" : "-"}</small></div></button>`; }).join("")}
  </div>
  <h2>Activity</h2>
  <div class="list">${S.tx.slice(0, 8).map(txRow).join("") || `<div class="item"><div class="tx muted">No activity yet</div></div>`}</div>`;
};
const txRow = (t) => `<div class="item"><div class="ic">${t.icon}</div><div class="tx"><b>${esc(t.desc)}</b><small>${t.d} · ${t.ref}</small></div><div class="amt ${t.amt < 0 ? "" : "up"}">${t.amt < 0 ? "−" : "+"}${mwk(Math.abs(t.amt))}</div></div>`;

V.mail = () => {
  const F = ["Inbox", "Registered", "Parcels", "Sent"];
  let list = S.mail;
  if (S.mailF === "Registered") list = S.mail.filter((m) => m.reg);
  if (S.mailF === "Parcels") list = S.mail.filter((m) => m.tag === "Parcel");
  return `
  <div class="top"><div><h1 style="margin:0">Mail</h1><div class="small mono muted">${esc(S.p.email)}</div></div><button class="iconbtn" data-open="compose" aria-label="Compose">✏️</button></div>
  <div class="chips">${F.map((f) => `<button class="chip ${S.mailF === f ? "on" : ""}" data-mailf="${f}">${f}</button>`).join("")}</div>
  ${S.mailF === "Sent" ? `<div class="list">${S.sent.map((m) => `<div class="item"><div class="ic">📤</div><div class="tx"><b>${esc(m.to)}</b><small>${esc(m.subject)}</small></div><div class="amt small muted">${m.date}</div></div>`).join("") || `<div class="item"><div class="tx muted">Nothing sent yet</div></div>`}</div>` :
  `<div class="list">${list.map((m) => `<button class="item ${m.unread ? "unread" : ""}" data-mail="${m.id}"><div class="ic">${m.reg ? "🔏" : m.tag === "Parcel" ? "📦" : "✉️"}</div><div class="tx"><b>${esc(m.from)}</b><small>${esc(m.subject)}</small></div><div class="amt small muted">${m.date}${m.reg ? `<small><span class="pill reg">Registered</span></small>` : ""}</div></button>`).join("")}</div>`}
  <h2>Your postal identity</h2>
  <div class="list">
    <div class="item"><div class="ic">📧</div><div class="tx"><b class="mono">${esc(S.p.email)}</b><small>Family domain ${esc(S.p.email.split("@")[1])} · verified with your national ID</small></div></div>
    <div class="item"><div class="ic">📮</div><div class="tx"><b>${esc(S.p.pobox)}</b><small>Virtual box: letters scanned to this mailbox</small></div></div>
    <div class="item"><div class="ic">📍</div><div class="tx"><b>${esc(S.p.addr)}</b><small>Digital address for deliveries</small></div></div>
  </div>
  <p class="small muted">Registered digital mail from agencies, banks and courts comes with proof of delivery, like a signed-for letter.</p>`;
};

V.shop = () => {
  const ds = ["All", ...[...new Set(PRODUCTS.map((p) => p.district))].sort()];
  const list = PRODUCTS.filter((p) => S.shopD === "All" || p.district === S.shopD);
  const n = S.cart.reduce((a, c) => a + c.q, 0);
  return `
  <div class="top"><h1 style="margin:0">District market</h1><button class="iconbtn" data-open="cart" aria-label="Cart">🛒${n ? `<span class="pill" style="position:absolute;margin:-26px 0 0 26px;background:var(--brand);color:#fff">${n}</span>` : ""}</button></div>
  <p class="small muted" style="margin-top:-6px">28 district shops. Your money waits in escrow until you confirm delivery.</p>
  <div class="chips">${ds.map((d) => `<button class="chip ${S.shopD === d ? "on" : ""}" data-shopd="${d}">${d === "All" ? "All districts" : "Shop " + d}</button>`).join("")}</div>
  <div class="grid2">${list.map((p) => `<div class="tile"><div class="pi">${p.img}</div><b>${esc(p.name)}</b><small>${p.district} · ${esc(p.seller)}</small><div class="row"><b>${mwk(p.price)}</b><button class="btn sm grad" data-add="${p.id}">Add</button></div></div>`).join("")}</div>
  ${S.orders.length ? `<h2>My orders</h2><div class="list">${S.orders.map((o) => `<div class="item"><div class="ic">📦</div><div class="tx"><b>${o.id} · ${mwk(o.total)}</b><small>${o.status}</small></div>${o.status.startsWith("In escrow") ? `<button class="btn sm ghost" data-confirm="${o.id}">Confirm</button>` : `<span class="pill ok">Paid</span>`}</div>`).join("")}</div>` : ""}`;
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
function sheet(html) { $("#sheetBody").innerHTML = html; $("#sheet").classList.add("open"); $("#sheet").setAttribute("aria-hidden", "false"); }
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
SH.send = () => `<h3>Send money</h3><p class="small muted">To any MPS wallet, mobile money or bank account through Natswitch. Fee 1%, min MWK 50.</p>
  <form id="f-send"><label>To (phone, email or account)<input name="to" required value="mphatso@banda.mw"></label><label>Amount (MWK)<input name="amt" type="number" min="100" required value="5000" inputmode="numeric"></label><label>Note<input name="note" value="Thanks!"></label><br><button class="btn grad">Send</button></form>`;
SH.receive = () => `<h3>Receive</h3><p class="small muted">Show this code, or share your email address or phone number.</p><div class="qr">${qrSvg(S.p.email)}</div>
  <div class="kv"><span class="muted">Email</span><b class="mono">${esc(S.p.email)}</b></div><div class="kv"><span class="muted">Phone</span><b>${esc(S.p.phone)}</b></div>
  <form id="f-topup"><label>Top up (demo)<select name="src"><option>Salary / employer</option><option>Bank account (Natswitch)</option><option>Airtel Money</option><option>TNM Mpamba</option><option>Cash at a post office</option><option>Remittance from abroad</option></select></label><label>Amount (MWK)<input name="amt" type="number" min="100" value="50000" inputmode="numeric"></label><br><button class="btn">Add money</button></form>`;
SH.cashout = () => `<h3>Cash out at a post office</h3><p class="small muted">Get a one-time code and collect cash at any of 180 post offices or 154 agencies.</p>
  <form id="f-cash"><label>Amount (MWK)<input name="amt" type="number" min="500" value="10000" inputmode="numeric"></label><label>Post office<select name="po">${DISTRICTS.map((d) => `<option ${d === S.p.district ? "selected" : ""}>${d}</option>`).join("")}</select></label><br><button class="btn grad">Get cash-out code</button></form>`;
SH.scan = () => `<h3>Scan to pay</h3><p class="small muted">Point your camera at a merchant's MPS QR code. In this prototype, pick a sample merchant.</p>
  <div class="list">${[["🥭", "Mzuzu Fresh Market stall 14", 3500], ["⛽", "Puma filling station, Area 47", 20000], ["💊", "Pharmacy, Limbe", 6200], ["🚌", "Minibus fare, Lilongwe to Dedza", 4000]].map(([i, n, a]) => `<button class="item" data-scanpay="${a}|${esc(n)}"><div class="ic">${i}</div><div class="tx"><b>${n}</b><small>Phone-based acceptance, no card machine</small></div><div class="amt">${mwk(a)}</div></button>`).join("")}</div>`;
SH.pay = () => `<h3>Pay bills</h3><div class="list">${UTILITIES.map((u) => `<button class="item" data-util="${u.id}"><div class="ic">${u.icon}</div><div class="tx"><b>${u.name}</b><small>${u.field}</small></div><span class="muted">›</span></button>`).join("")}</div>`;
SH.util = (id) => { const u = UTILITIES.find((x) => x.id === id); return `<h3>${u.icon} ${u.name}</h3>
  <form id="f-util" data-id="${u.id}"><label>${u.field}<input name="acct" required value="${esc(u.sample)}"></label><label>Amount (MWK)<input name="amt" type="number" min="100" value="${u.id === "wifi" ? 600 : u.id.startsWith("escom") ? 10000 : 5000}" inputmode="numeric"></label><br><button class="btn grad">Pay</button></form>`; };
SH.profile = () => `<h3>Profile</h3>
  ${[["Name", S.p.first + " " + S.p.surname], ["Email", S.p.email], ["Phone", S.p.phone], ["National ID", S.p.nid + " · NRB verified"], ["Digital address", S.p.addr], ["Post box", S.p.pobox], ["KYC tier", "Tier 2 (RBM limits)"]].map(([k, v]) => `<div class="kv"><span class="muted">${k}</span><b style="text-align:right">${esc(v)}</b></div>`).join("")}
  <br><button class="btn ghost" data-act="reset">Reset demo and sign out</button>`;
SH.cart = () => {
  if (!S.cart.length) return `<h3>Cart</h3><p class="muted">Your cart is empty.</p>`;
  const rows = S.cart.map((c) => ({ ...c, p: PRODUCTS.find((x) => x.id === c.id) }));
  const sub = rows.reduce((a, r) => a + r.p.price * r.q, 0), del = new Set(rows.map((r) => r.p.district)).size * 2500;
  return `<h3>Cart</h3><div class="list">${rows.map((r) => `<div class="item"><div class="ic">${r.p.img}</div><div class="tx"><b>${esc(r.p.name)}</b><small>${r.q} × ${mwk(r.p.price)}</small></div><button class="btn sm ghost" data-rm="${r.id}">✕</button></div>`).join("")}</div>
  <div class="kv"><span class="muted">Subtotal</span><b>${mwk(sub)}</b></div><div class="kv"><span class="muted">Delivery to ${esc(S.p.district)} post office</span><b>${mwk(del)}</b></div><div class="kv"><span>Held in escrow</span><b>${mwk(sub + del)}</b></div><br>
  <button class="btn grad" data-act="checkout">Pay ${mwk(sub + del)}</button>`;
};

function openSheet(k) {
  if (k.startsWith("asset:")) {
    const h = HOLDINGS.find((x) => x.id === k.slice(6)); const v = h.id === "mwk" ? S.bal : S.hold[h.id];
    return sheet(`<h3>${h.icon} ${h.name}</h3><p class="small muted">${h.sub}</p><div class="big-amt">${h.id === "pts" ? v.toLocaleString() + " pts" : mwk(v)}</div>
      ${h.id === "mwk" || h.id === "pts" ? `<p class="small muted">${h.id === "pts" ? "Earn 1 point per MWK 100 spent. Redeem for parcel fees and Wi-Fi." : "Held in a trust account at a partner bank."}</p>` :
      `<div class="grid2"><button class="btn grad" data-move="${h.id}|in">Add MWK 5,000</button><button class="btn ghost" data-move="${h.id}|out">Withdraw MWK 5,000</button></div><p class="small muted">The partner holds the product; MPC earns a distribution fee.</p>`}`);
  }
  if (k.startsWith("util:")) return sheet(SH.util(k.slice(5)));
  sheet(SH[k]());
}

// ---------- Render and events ----------
function render() {
  if (!S.p) return onboarding();
  tabs();
  $("#screen").innerHTML = V[S.tab]();
  const q = $("#svcQ");
  if (q) q.addEventListener("input", () => { S.svcQ = q.value; const pos = q.selectionStart; render(); const n = $("#svcQ"); n.focus(); n.setSelectionRange(pos, pos); });
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("button, [data-close]"); if (!b) return;
  const d = b.dataset;
  if ("close" in d) return close();
  if (d.tab) return go(d.tab);
  if (d.open) return openSheet(d.open);
  if (d.util) return openSheet("util:" + d.util);
  if (d.act === "hide") { S.hide = !S.hide; save(); return render(); }
  if (d.act === "reset") { localStorage.removeItem(KEY); S = fresh(); close(); return render(); }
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
    if (!pay(sub + del, "Market order " + id + " (escrow)", "🛍️")) return;
    S.orders.unshift({ id, total: sub + del, status: "In escrow · on the way to " + S.p.district + " post office" });
    S.mail.unshift({ id: "m" + Date.now(), from: "Malawi Postal Services", fromAddr: "shop@post.mw", subject: `Order ${id} confirmed`, body: `Your order is paid into escrow. We will email you when it reaches ${S.p.district} post office.`, date: "Now", unread: true, tag: "Shop" });
    S.cart = []; save(); close(); render(); return toast("Paid. Money held in escrow.");
  }
  if (d.confirm) { const o = S.orders.find((x) => x.id === d.confirm); o.status = "Delivered · seller paid"; save(); render(); return toast("Delivery confirmed. Escrow released to the seller."); }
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
    if (name.startsWith("Social cash")) { addTx("Social cash transfer", 15000, "🤝"); save(); close(); render(); return toast("MWK 15,000 paid into your wallet."); }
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
  if (d.move) {
    const [id, dir] = d.move.split("|");
    if (dir === "in") { if (!pay(5000, "Moved to " + HOLDINGS.find((h) => h.id === id).name, "📈")) return; S.hold[id] += 5000; }
    else { if (S.hold[id] < 5000) return toast("Not enough in this product."); S.hold[id] -= 5000; addTx("Withdrawn from " + HOLDINGS.find((h) => h.id === id).name, 5000, "↙"); }
    save(); close(); render(); return toast("Done.");
  }
  if (d.scanpay) { const [a, n] = d.scanpay.split("|"); if (pay(+a, n, "▦")) { save(); close(); render(); toast("Paid " + mwk(+a)); } }
});

document.addEventListener("submit", (e) => {
  e.preventDefault(); const f = e.target, fd = new FormData(f);
  if (f.id === "f-send") { const a = +fd.get("amt"), fee = Math.max(50, Math.round(a * 0.01)); if (pay(a + fee, "Sent to " + fd.get("to"), "↗")) { save(); close(); render(); toast("Sent " + mwk(a)); } }
  if (f.id === "f-topup") { addTx("From " + fd.get("src"), +fd.get("amt"), "↙"); save(); close(); render(); toast("Money added"); }
  if (f.id === "f-cash") { const a = +fd.get("amt"); if (pay(a + Math.max(50, Math.round(a * 0.01)), "Cash-out at " + fd.get("po") + " post office", "🏤")) { save(); render(); sheet(`<h3>Cash-out code</h3><p class="small muted">Show this at ${esc(fd.get("po"))} post office with your ID. Valid 24 hours.</p><div class="token">${100000 + rnd(899999)}</div><div class="big-amt">${mwk(a)}</div>`); } }
  if (f.id === "f-util") {
    const u = UTILITIES.find((x) => x.id === f.dataset.id), a = +fd.get("amt");
    if (!pay(a, u.name + " · " + fd.get("acct"), u.icon)) return; save(); render();
    const tok = u.token ? Array.from({ length: 5 }, () => String(1000 + rnd(8999))).join(" ") : u.id === "wifi" ? Math.random().toString(36).slice(2, 8).toUpperCase() : null;
    sheet(`<h3>${u.icon} Payment successful</h3><div class="big-amt">${mwk(a)}</div><div class="kv"><span class="muted">${u.field}</span><b>${esc(fd.get("acct"))}</b></div><div class="kv"><span class="muted">Receipt</span><b class="mono">${ref("RC")}</b></div>${tok ? `<p class="small muted">${u.token ? "Enter this token on your meter" : "Wi-Fi voucher"}:</p><div class="token">${tok}</div>` : ""}<p class="small muted">A copy of the receipt is in your mailbox.</p>`);
    S.mail.unshift({ id: "m" + Date.now(), from: u.name, fromAddr: "receipts@post.mw", subject: `Receipt: ${mwk(a)} paid`, body: `Account ${fd.get("acct")}\nAmount ${mwk(a)}${tok ? "\nToken/voucher: " + tok : ""}`, date: "Now", unread: true, tag: "Receipt" }); save(); tabs();
  }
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

SH.compose = () => `<h3>New message</h3><form id="f-mail"><label>From</label><div class="mono small">${esc(S.p.email)}</div>
  <label>To<input name="to" required value="info@mra.gov.mw"></label><label>Subject<input name="subject" required value="Question about my TPIN"></label><label>Message<textarea name="body" rows="5">Hello,\n\n</textarea></label>
  <label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" name="reg" style="width:auto"> Send as registered mail with proof of delivery (MWK 500)</label><br><button class="btn grad">Send</button></form>`;

render();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
