// Web system additions for the MPC E-Commerce Platform Terms of Reference.
// Loaded after app.js; extends its views without replacing them.

// ----- Track: customer dashboard linking orders to delivery -----
views.track = (param) => {
  const q = param ? decodeURIComponent(param).toUpperCase() : "";
  const order = q && S.orders.find((o) => o.id.toUpperCase() === q || (o.parcel || "").toUpperCase() === q);
  const parcel = q && S.parcels.find((p) => p.id.toUpperCase() === q || (order && p.id === order.parcel));
  const open = S.orders.filter((o) => o.step < 8);
  return `
  <h1>Track orders and deliveries</h1>
  <p class="lead">One dashboard for buyers, sellers and post office staff: every order is linked to its parcel and delivery point. The same search works by USSD (*221#, option 3) and in the app.</p>
  <div class="grid four kpis">
    ${kpi("Open orders", open.length, "awaiting delivery")}
    ${kpi("In escrow", fmt(open.filter((o) => o.step < 7).reduce((a, o) => a + o.total, 0)), "released on delivery")}
    ${kpi("Parcels moving", S.parcels.filter((p) => p.step < 5).length, "across 28 districts")}
    ${kpi("Delivered", S.orders.filter((o) => o.step >= 7).length + S.parcels.filter((p) => p.step >= 5).length, "orders and parcels")}
  </div>
  <form class="card" id="trackAny"><div class="row"><input name="q" placeholder="Order (ORD-30412) or parcel (MW482100731)" value="${esc(q)}" style="flex:1;margin:0"><button class="btn primary">Track</button></div></form>
  ${q && !order && !parcel ? `<div class="card warn">Nothing found for ${esc(q)}.</div>` : ""}
  ${order ? orderCard(order) : ""}
  ${parcel ? parcelDetail(parcel) : ""}
  <h2 class="section-title">All orders</h2>
  <div class="table-wrap"><table><thead><tr><th>Order</th><th>Buyer</th><th>Seller district</th><th>Paid with</th><th>Status</th><th>Parcel</th></tr></thead><tbody>
    ${S.orders.map((o) => `<tr><td><a href="#/track/${o.id}">${o.id}</a></td><td>${esc(o.buyer)}</td><td>${o.district}</td><td>${esc(o.method || "Postal Wallet")}</td><td><span class="badge ${o.step >= 7 ? "ok" : ""}">${ORDER_STEPS[Math.min(o.step, 7)].split(",")[0]}</span></td><td>${o.parcel ? `<a href="#/track/${o.parcel}" class="mono">${o.parcel}</a>` : "-"}</td></tr>`).join("")}
  </tbody></table></div>`;
};

// ----- Seller portal -----
views.seller = () => {
  const shop = ECOM.shop;
  const mine = ECOM.products;
  return `
  <h1>Seller portal</h1>
  <p class="lead">Register your shop, list products, follow your orders and payouts, and bid for public tenders. Post offices help sellers who are not online.</p>
  ${!shop ? `<form class="card" id="shopReg"><h3>Register a shop</h3><div class="grid three tight">
      <label>Shop name<input name="name" required value="Chamama Women's Group"></label>
      <label>Owner<input name="owner" required value="Chikondi Mwale"></label>
      <label>National ID<input name="nid" required value="MW-7H2K9QXP"></label>
      <label>District<select name="district">${DISTRICTS.map((d) => `<option ${d === "Kasungu" ? "selected" : ""}>${d}</option>`).join("")}</select></label>
      <label>Business registration or TPIN (optional)<input name="tpin" value=""></label>
      <label>Payout to<select name="payout"><option>Postal Wallet</option><option>Airtel Money</option><option>TNM Mpamba</option><option>Bank account</option></select></label>
    </div><label class="check"><input type="checkbox" checked> Women-led or youth-led business</label><button class="btn primary">Register shop</button></form>` : `
  <div class="grid four kpis">
    ${kpi("Shop", esc(shop.name), shop.id + " · " + shop.district)}
    ${kpi("Products listed", mine.length, "visible on Shop " + shop.district)}
    ${kpi("Payouts to", esc(shop.payout), "after delivery is confirmed")}
    ${kpi("Tender bids", ECOM.bids.length, "via MANEPS")}
  </div>
  <form class="card" id="addProd"><h3>Add a product</h3><div class="grid four tight">
    <label>Product name<input name="name" required value="Peanut butter, 400 g"></label>
    <label>Price (MWK)<input name="price" type="number" min="100" required value="3800"></label>
    <label>Stock<input name="stock" type="number" min="1" value="50"></label>
    <label>Category<select name="cat"><option>Food</option><option>Crafts</option><option>Clothing</option><option>Electronics</option></select></label>
  </div><label class="check"><input type="checkbox" name="export"> Export-ready (AfCFTA and cross-border shipping through the UPU network)</label><button class="btn primary">List product</button></form>
  ${mine.length ? `<h2 class="section-title">My products</h2><div class="table-wrap"><table><thead><tr><th>Product</th><th>Category</th><th class="r">Price</th><th class="r">Stock</th><th>Export</th><th>Share</th></tr></thead><tbody>
    ${mine.map((p) => `<tr><td>${esc(p.name)}</td><td>${esc(p.cat)}</td><td class="r">${fmt(p.price)}</td><td class="r">${esc(p.stock)}</td><td>${p.export ? "✔ AfCFTA" : "-"}</td><td>${shareLinks(p.name)}</td></tr>`).join("")}
  </tbody></table></div>` : ""}`}
  <h2 class="section-title">Orders to fulfil</h2>
  ${S.orders.filter((o) => o.step < 4).map(orderCard).join("") || `<p class="muted">No orders waiting for drop-off.</p>`}
  <p><a class="btn" href="#/tenders">See public tenders (MANEPS)</a></p>`;
};

// ----- MANEPS tenders -----
views.tenders = () => `
  <h1>Public tenders (MANEPS)</h1>
  <p class="lead">Hospitals, schools, councils and ministries buy local produce and goods through the electronic public procurement system. Tenders appear here so that registered sellers and cooperatives can bid; bids are passed to MANEPS.</p>
  ${TENDERS.map((t) => { const mine = ECOM.bids.find((b) => b.tender === t.id); return `<div class="card" style="margin-bottom:12px">
    <div class="row between"><div><b>${t.item}</b><div class="small muted">${t.buyer} · ${t.district} · ${t.id}</div></div><div class="r"><b>${fmt(t.budget)}</b><div class="small muted">closes ${t.closes}</div></div></div>
    ${mine ? `<span class="badge ok">Bid ${mine.ref} submitted: ${fmt(mine.amount)}</span>` : `<form class="row bidf" data-t="${t.id}" style="margin-top:10px"><input name="amount" type="number" min="1000" value="${Math.round(t.budget * 0.92)}" style="max-width:200px;margin:0"><input name="bidder" value="${ECOM.shop ? esc(ECOM.shop.name) : "Chamama Women's Group"}" style="max-width:260px;margin:0"><button class="btn primary small">Submit bid to MANEPS</button></form>`}
  </div>`; }).join("")}`;

// ----- USSD simulator -----
let ussdState = "root";
views.ussd = () => `
  <h1>USSD *221#</h1>
  <p class="lead">For buyers and sellers without a smartphone or data. The same orders, payments and tracking work on any phone.</p>
  <div class="grid two">
    <div class="phone"><div class="ussd-screen" id="ussdScreen">${esc(USSD_MENU[ussdState].text)}</div>
      <form id="ussdForm" class="row"><input name="k" inputmode="numeric" placeholder="Reply" style="flex:1;margin:0" autocomplete="off"><button class="btn primary">Send</button></form>
      <button class="btn ghost small" id="ussdEnd">End session</button></div>
    <div class="card soft"><h3>Channels</h3><ul class="steps"><li>Web and mobile web</li><li>Android app (APK) and installable web app</li><li>USSD *221# on Airtel and TNM</li><li>WhatsApp and Facebook product sharing</li><li>Post office counters and roving agents</li></ul></div>
  </div>`;

// ----- Wrap existing views with extra sections -----
const baseAdmin = views.admin;
views.admin = () => baseAdmin() + `
  <h2 class="section-title">Help desk (SLA: critical 1 h, high 4 h, medium 8 h)</h2>
  <div class="table-wrap"><table><thead><tr><th>Ticket</th><th>Subject</th><th>From</th><th>Priority</th><th>SLA left</th><th>Status</th><th></th></tr></thead><tbody>
    ${ECOM.tickets.map((t) => { const left = ECOM.slaLeft(t); const h = Math.floor(Math.abs(left) / 3600e3), m = Math.floor((Math.abs(left) % 3600e3) / 60e3); return `<tr><td class="mono">${t.id}</td><td>${esc(t.subject)}</td><td>${esc(t.by)}</td><td>${t.priority}</td><td class="${left < 0 && t.status !== "Resolved" ? "neg" : ""}">${t.status === "Resolved" ? "-" : (left < 0 ? "Breached " : "") + h + "h " + m + "m"}</td><td><span class="badge ${t.status === "Resolved" ? "ok" : ""}">${t.status}</span></td><td>${t.status !== "Resolved" ? `<button class="link" data-resolve="${t.id}">Resolve</button>` : ""}</td></tr>`; }).join("")}
  </tbody></table></div>
  <h2 class="section-title">Audit trail</h2>
  <div class="row" style="margin-bottom:10px"><button class="btn small" data-export="audit-csv">Export CSV</button><button class="btn small" data-export="audit-json">Export JSON</button><button class="btn small" data-export="orders-csv">Orders report (CSV)</button><button class="btn small" data-export="print">Print / PDF</button></div>
  <div class="table-wrap"><table><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Detail</th></tr></thead><tbody>
    ${ECOM.audit.slice(0, 15).map((a) => `<tr><td class="mono small">${a.t}</td><td>${esc(a.actor)}</td><td>${esc(a.action)}</td><td>${esc(a.detail)}</td></tr>`).join("")}
  </tbody></table></div>
  <h2 class="section-title">Security and access</h2>
  <div class="table-wrap"><table><thead><tr><th>Control</th><th>Status in the design</th></tr></thead><tbody>
    ${[["Roles", "Buyer, seller, post office clerk, help desk, finance, auditor, administrator"], ["Sign-in", "Two-factor (SMS or app) for staff and sellers; national ID check for payouts"], ["Data in transit", "TLS 1.2+ everywhere, signed API calls to gateways and MANEPS"], ["Data at rest", "Encrypted database and backups; backups run without downtime"], ["Monitoring", "Audit trail of every transaction and admin action, exportable"], ["Availability", "Three-tier architecture with disaster-recovery site"]].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join("")}
  </tbody></table></div>`;

const baseMarket = views.market;
views.market = (p) => baseMarket(p).replace('<a class="btn" href="#/orders">My orders</a>', '<a class="btn" href="#/track">Track</a><a class="btn" href="#/seller">Sell</a><a class="btn" href="#/tenders">Tenders</a><a class="btn" href="#/orders">My orders</a>');

function shareLinks(name) {
  const text = encodeURIComponent(`${name} on Malawi Postal Services district shops: ${location.href.split("#")[0]}#/market`);
  return `<a href="https://wa.me/?text=${text}" target="_blank" rel="noopener" title="Share on WhatsApp">WhatsApp</a> · <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.href.split("#")[0])}" target="_blank" rel="noopener" title="Share on Facebook">Facebook</a>`;
}

// ----- Chatbot (rule-based help, escalates to help desk) -----
function chatWidget() {
  const w = document.createElement("div");
  w.className = "chat";
  w.innerHTML = `<button class="chat-fab" aria-label="Help chat">💬</button>
  <div class="chat-box" hidden><div class="chat-head">MPS Help <button class="link" data-x>✕</button></div><div class="chat-log" id="chatLog"><div class="bot">Hello! Ask me about orders, tracking, payments, refunds, selling or tenders.</div></div>
  <form class="chat-in"><input name="m" placeholder="Type a question" autocomplete="off"><button class="btn primary small">Send</button></form></div>`;
  document.body.appendChild(w);
  const box = w.querySelector(".chat-box"), log = w.querySelector("#chatLog");
  w.querySelector(".chat-fab").onclick = () => { box.hidden = !box.hidden; };
  w.querySelector("[data-x]").onclick = () => { box.hidden = true; };
  w.querySelector("form").onsubmit = (e) => {
    e.preventDefault(); const i = e.target.querySelector("input"), q = i.value.trim(); if (!q) return; i.value = "";
    const add = (cls, t) => { const d = document.createElement("div"); d.className = cls; d.textContent = t; log.appendChild(d); log.scrollTop = log.scrollHeight; };
    add("me", q);
    if (/help ?desk|agent|human|ticket|complain/i.test(q)) { const t = ECOM.ticket(q, /urgent|fraud|stolen|cannot pay/i.test(q) ? "Critical" : "High", "web chat"); add("bot", `Ticket ${t.id} raised (${t.priority}). A help desk agent will reply within ${SLA[t.priority]} hour${SLA[t.priority] > 1 ? "s" : ""}.`); return; }
    add("bot", botAnswer(q));
  };
}

// ----- Bind hook called by app.js after each render -----
function extraBind(route, app) {
  const f = (id, fn) => { const el = $(id, app); if (el) el.addEventListener("submit", (e) => { e.preventDefault(); fn(new FormData(el), el); }); };
  f("#trackAny", (fd) => { location.hash = "#/track/" + encodeURIComponent(fd.get("q").trim()); });
  f("#shopReg", (fd) => { ECOM.openShop(Object.fromEntries(fd)); toast("Shop registered."); render(); });
  f("#addProd", (fd) => { ECOM.addProduct({ name: fd.get("name"), price: +fd.get("price"), stock: fd.get("stock"), cat: fd.get("cat"), export: fd.get("export") === "on" }); toast("Product listed."); render(); });
  app.querySelectorAll(".bidf").forEach((el) => el.addEventListener("submit", (e) => { e.preventDefault(); const fd = new FormData(el); ECOM.bid({ tender: el.dataset.t, amount: +fd.get("amount"), bidder: fd.get("bidder") }); toast("Bid submitted to MANEPS."); render(); }));
  f("#ussdForm", (fd) => { const k = fd.get("k").trim(); const node = USSD_MENU[ussdState]; ussdState = node.opts[k] || ussdState; if (!node.opts[k]) toast("Invalid choice"); render(); const i = $("#ussdForm input"); if (i) i.focus(); });
  const end = $("#ussdEnd", app); if (end) end.onclick = () => { ussdState = "root"; render(); };
  app.querySelectorAll("[data-resolve]").forEach((b) => b.addEventListener("click", () => { ECOM.resolve(b.dataset.resolve); render(); }));
  app.querySelectorAll("[data-export]").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.export;
    if (k === "audit-csv") downloadFile("mps-audit-trail.csv", toCSV([["time", "actor", "action", "detail"], ...ECOM.audit.map((a) => [a.t, a.actor, a.action, a.detail])]), "text/csv");
    if (k === "audit-json") downloadFile("mps-audit-trail.json", JSON.stringify(ECOM.audit, null, 2), "application/json");
    if (k === "orders-csv") downloadFile("mps-orders-report.csv", toCSV([["order", "buyer", "district", "total_mwk", "payment", "step"], ...S.orders.map((o) => [o.id, o.buyer, o.district, o.total, o.method || "Postal Wallet", ORDER_STEPS[Math.min(o.step, 7)]])]), "text/csv");
    if (k === "print") window.print();
    ECOM.log("admin", "Report exported", k);
  }));
}

document.addEventListener("DOMContentLoaded", chatWidget);
