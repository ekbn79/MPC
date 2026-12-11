// Malawi Postal Services digital hub prototype: hash-routed single page app.
// State lives in localStorage so a demo survives a page refresh.

const STORE_KEY = "mps-hub-prototype-v1";
const fmt = (n) => "MWK " + Math.round(n).toLocaleString("en-US");
const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const today = () => new Date().toISOString().slice(0, 10);
const rid = (p) => p + Math.floor(100000 + Math.random() * 899999);

function defaultState() {
  return {
    wallet: null, // {name, nid, phone, district, address, tier, balance}
    tx: [],
    products: [], // partner products opened
    cart: [],
    orders: [
      { id: "ORD-30412", buyer: "Grace Banda (Lilongwe)", items: [{ id: "p1", qty: 4 }], total: 18000 + 2500, delivery: 2500, step: 5, district: "Mulanje", created: "2026-12-08", parcel: "MW482100731" },
      { id: "ORD-30418", buyer: "Kamuzu Central Hospital", items: [{ id: "p4", qty: 20 }], total: 180000 + 9000, delivery: 9000, step: 3, district: "Mzimba", created: "2026-12-09", parcel: null },
      { id: "ORD-30420", buyer: "Peter Phiri (Blantyre)", items: [{ id: "p8", qty: 2 }], total: 17000 + 2000, delivery: 2000, step: 1, district: "Zomba", created: "2026-12-10", parcel: null },
    ],
    parcels: JSON.parse(JSON.stringify(SEED_PARCELS)),
    govRequests: [],
    vouchers: [],
    bookings: [],
    district: "Mulanje",
  };
}
let S;
try { S = JSON.parse(localStorage.getItem(STORE_KEY)) || defaultState(); } catch { S = defaultState(); }
const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(S));

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2800);
}

function addTx(desc, amount, kind = "") {
  S.wallet.balance += amount;
  S.tx.unshift({ date: today(), desc, amount, kind, ref: rid("TX") });
}

function needWallet(action) {
  if (S.wallet) return true;
  toast("Open a Postal Wallet first to " + action + ".");
  location.hash = "#/wallet";
  return false;
}

function pay(amount, desc) {
  if (!S.wallet) return false;
  if (S.wallet.balance < amount) { toast("Not enough balance. Top up the wallet first."); return false; }
  addTx(desc, -amount); return true;
}

// ---------- Views ----------
const views = {};

views.home = () => `
  <section class="hero">
    <div>
      <p class="eyebrow">Prototype · Malawi Postal Services Digital Hub</p>
      <h1>Every post office, a front door to Malawi's digital economy</h1>
      <p class="lead">One wallet tied to your national ID, a marketplace for every district, government services at the counter, parcels tracked end to end, and community broadband hubs on the ESCOM fibre backbone.</p>
      <div class="row">
        <a class="btn primary" href="#/wallet">Open a Postal Wallet</a>
        <a class="btn" href="#/market">E-commerce portal</a>
        <a class="btn ghost" href="#/admin">Admin dashboard</a>
        <a class="btn ghost" href="app/">📱 Try the MPS Wallet app</a>
      </div>
    </div>
    <div class="hero-card">
      <div class="stat"><b>28</b><span>district marketplaces</span></div>
      <div class="stat"><b>180</b><span>post offices + 154 agencies</span></div>
      <div class="stat"><b>600</b><span>village networks by 2031</span></div>
      <div class="stat"><b>2m</b><span>gov transactions a year</span></div>
    </div>
  </section>

  <h2 class="section-title">The five business units</h2>
  <div class="grid cards3">
    ${[
      ["📡", "MPC Connect", "Community broadband hubs at post offices; village networks owned locally.", "#/connect"],
      ["🎓", "MPS Learn", "Online learning centres: register, take courses and earn certificates on the web or in the app.", "#/learn"],
      ["🏛️", "Gov Services", "One-stop counters for ID, passports, licences, tax and social cash.", "#/gov"],
      ["💳", "Financial Services", "Postal Wallet plus partners' savings, insurance, bonds and pensions.", "#/wallet"],
      ["📦", "Logistics and E-commerce", "District marketplaces, escrow, courier and track and trace.", "#/market"],
      ["🔐", "Trust and Data", "Verified digital addresses, registered e-mail, document vault.", "#/parcels"],
    ].map(([i, t, d, h]) => `<a class="card unit" href="${h}"><div class="icon">${i}</div><h3>${t}</h3><p>${d}</p></a>`).join("")}
  </div>

  <h2 class="section-title">How the system fits together</h2>
  <div class="arch">
    ${[
      ["Channels", ["Mobile app", "Web", "USSD *221#", "Post office counter", "Roving postal agent"]],
      ["MPC services", ["Postal Wallet", "District marketplaces", "Gov Services counter", "Parcels and track and trace", "Connect Wi-Fi and learning rooms"]],
      ["MPC core platform", ["Customer and KYC", "Digital address", "Escrow and ledger", "Orders and logistics", "Billing and revenue share"]],
      ["API gateway", ["One secure gateway for partners, agencies and national rails"]],
      ["Shared national rails (reused, not rebuilt)", ["ESCOM / OFC fibre and National Data Centre", "NRB national ID", "Natswitch", "Bomalathu e-services", "Banks, insurers, mobile money"]],
    ].map(([t, items], i) => `<div class="layer l${i}"><div class="layer-title">${t}</div><div class="chips">${items.map((x) => `<span class="chip">${x}</span>`).join("")}</div></div>`).join("")}
  </div>
  <p class="muted small">MPC builds only the services and the core platform. Connectivity, ID, payments switching and partner products are reused, as Morocco's post group does with Barid Cash and Al Barid Bank.</p>
`;

// ----- Wallet -----
views.wallet = () => {
  if (!S.wallet) return `
    <h1>Postal Wallet</h1>
    <p class="lead">Open a wallet in minutes with your national ID. Funds sit in a trust account at a partner bank; the wallet works with any bank or mobile money account through Natswitch.</p>
    <div class="grid two">
      <form class="card" id="openWallet">
        <h3>Open a wallet (demo eKYC)</h3>
        <label>Full name<input name="name" required value="Chikondi Mwale"></label>
        <label>National ID number<input name="nid" required value="MW-7H2K9QXP" pattern="[A-Za-z0-9-]{6,}"></label>
        <label>Mobile number<input name="phone" required value="+265 99 123 4567"></label>
        <label>Home district<select name="district">${DISTRICTS.map((d) => `<option ${d === "Mulanje" ? "selected" : ""}>${d}</option>`).join("")}</select></label>
        <label class="check"><input type="checkbox" required checked> I consent to MPC checking my ID with the NRB and sharing it with partners I choose.</label>
        <button class="btn primary">Verify ID and open wallet</button>
        <div id="kyc" class="kyc"></div>
      </form>
      <div class="card soft">
        <h3>Opening flow</h3>
        <ol class="steps">
          <li>Give your national ID at a post office, to a roving agent, in the app or by USSD.</li>
          <li>MPC checks the ID with the NRB, takes a photo and records consent.</li>
          <li>The wallet opens with limits set by RBM's tiered KYC rules.</li>
          <li>Link a digital address and phone; receive salaries, social cash or remittances.</li>
          <li>Open partner products in one tap; MPC passes verified ID and consent through the API gateway.</li>
          <li>Cash out at any post office.</li>
        </ol>
      </div>
    </div>`;
  const w = S.wallet;
  return `
    <div class="row between"><h1>Postal Wallet</h1><button class="btn ghost small" id="resetWallet">Close demo wallet</button></div>
    <div class="grid three">
      <div class="card balance">
        <span class="muted">Available balance</span>
        <div class="big">${fmt(w.balance)}</div>
        <div class="small muted">${esc(w.name)} · ${esc(w.phone)}</div>
        <div class="small muted">Digital address: <b>${esc(w.address)}</b></div>
        <div class="badge ok">KYC tier ${w.tier} · NRB verified</div>
      </div>
      <form class="card" id="topup">
        <h3>Add money</h3>
        <label>From<select name="src"><option>Salary / employer</option><option>Bank account (Natswitch)</option><option>Mobile money wallet</option><option>Cash at post office counter</option><option>Remittance from abroad</option></select></label>
        <label>Amount (MWK)<input name="amt" type="number" min="100" value="50000" required></label>
        <button class="btn primary">Add money</button>
      </form>
      <form class="card" id="send">
        <h3>Send or cash out</h3>
        <label>Action<select name="kind"><option value="send">Send to phone or bank</option><option value="cash">Cash out at post office</option><option value="bill">Pay a bill (ESCOM, water, DStv)</option></select></label>
        <label>To / reference<input name="to" value="+265 88 765 4321" required></label>
        <label>Amount (MWK)<input name="amt" type="number" min="100" value="5000" required></label>
        <button class="btn primary">Continue</button>
        <p class="small muted">Fee: 1% (min MWK 50). Cash-out code is valid at any of 180 post offices.</p>
      </form>
    </div>

    <h2 class="section-title">Partner products in one tap</h2>
    <p class="muted">MPC is a distributor, not a competitor: the partner holds the product and pays MPC a fee.</p>
    <div class="grid cards5">
      ${PARTNER_PRODUCTS.map((p) => {
        const has = S.products.find((x) => x.id === p.id);
        return `<div class="card product">
          <div class="icon">${p.icon}</div><h3>${p.type}</h3>
          <div class="small muted">${p.partner}</div>
          <p>${p.desc}</p><p class="small accent">${p.fee}</p>
          ${has ? `<span class="badge ok">Active since ${has.date}</span>` : `<button class="btn small" data-open-product="${p.id}">Open with my ID</button>`}
        </div>`;
      }).join("")}
    </div>

    <h2 class="section-title">Transactions</h2>
    ${txTable(S.tx)}
  `;
};

function txTable(rows) {
  if (!rows.length) return `<p class="muted">No transactions yet.</p>`;
  return `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Description</th><th>Reference</th><th class="r">Amount</th></tr></thead><tbody>
    ${rows.map((t) => `<tr><td>${t.date}</td><td>${esc(t.desc)}</td><td class="mono small">${t.ref}</td><td class="r ${t.amount < 0 ? "neg" : "pos"}">${t.amount < 0 ? "−" : "+"}${fmt(Math.abs(t.amount))}</td></tr>`).join("")}
  </tbody></table></div>`;
}

// ----- Marketplace -----
views.market = (param) => {
  const d = param ? decodeURIComponent(param) : S.district;
  S.district = d; save();
  const list = PRODUCTS.filter((p) => p.district === d);
  const cartCount = S.cart.reduce((a, c) => a + c.qty, 0);
  return `
    <div class="row between">
      <h1>E-commerce portal <span class="muted" style="font-weight:400">· ${esc(d)}</span></h1>
      <div class="row"><a class="btn" href="#/orders">My orders</a><a class="btn" href="#/cart">🛒 Cart (${cartCount})</a></div>
    </div>
    <p class="lead">One online shop for every district. Pay from your Postal Wallet; MPC holds the money in escrow until you confirm delivery.</p>
    <div class="district-picker">
      ${Object.entries(REGIONS).map(([r, ds]) => `<div><div class="small muted">${r}</div>${ds.map((x) => `<a class="pill ${x === d ? "on" : ""}" href="#/market/${encodeURIComponent(x)}">${x}</a>`).join("")}</div>`).join("")}
    </div>
    <p class="muted small">Signature product of ${esc(d)}: <b>${SIGNATURE[d] || "local produce"}</b>.</p>
    ${list.length ? `<div class="grid products">${list.map(productCard).join("")}</div>` :
      `<div class="card soft"><h3>Shop ${esc(d)} is onboarding sellers</h3><p>Sellers register at the ${esc(d)} post office with their ID, get a wallet and a shop page, and postal staff photograph their products. Browse a nearby district meanwhile.</p></div>`}
    <h2 class="section-title">From all districts</h2>
    <div class="grid products">${PRODUCTS.filter((p) => p.district !== d).slice(0, 8).map(productCard).join("")}</div>
    <div class="card soft">
      <h3>Sell on Shop ${esc(d)}</h3>
      <p>Bring your national ID to the post office. You get a wallet, a shop page and product photos taken by trained postal staff. Commission is 3 to 5% of each sale, and the post office is your drop-off and cash-out point.</p>
      <button class="btn" id="registerSeller">Register as a seller (demo)</button>
    </div>
  `;
};

function productCard(p) {
  return `<div class="card product-card">
    <div class="pimg">${p.img}</div>
    <div class="small muted">${p.district} · ${p.cat}${p.women ? ' · <span class="tag">women-led</span>' : ""}${p.youth ? ' · <span class="tag">youth-led</span>' : ""}</div>
    <h3>${p.name}</h3>
    <div class="small">${p.seller}</div>
    <div class="row between"><b>${fmt(p.price)}</b><button class="btn small primary" data-add="${p.id}">Add</button></div>
    <div class="small share">${typeof shareLinks === "function" ? "Share: " + shareLinks(p.name) : ""}</div>
  </div>`;
}

function deliveryFee(items) {
  const districts = new Set(items.map((c) => PRODUCTS.find((p) => p.id === c.id).district));
  return districts.size * 2500;
}

views.cart = () => {
  if (!S.cart.length) return `<h1>Cart</h1><p class="muted">Your cart is empty.</p><a class="btn primary" href="#/market">Browse district shops</a>`;
  const rows = S.cart.map((c) => ({ ...c, p: PRODUCTS.find((p) => p.id === c.id) }));
  const sub = rows.reduce((a, r) => a + r.p.price * r.qty, 0);
  const del = deliveryFee(S.cart);
  return `
    <h1>Cart</h1>
    <div class="grid two">
      <div class="card">
        <div class="table-wrap"><table><thead><tr><th>Item</th><th>District</th><th>Qty</th><th class="r">Total</th><th></th></tr></thead><tbody>
          ${rows.map((r) => `<tr><td>${r.p.img} ${r.p.name}</td><td>${r.p.district}</td><td>${r.qty}</td><td class="r">${fmt(r.p.price * r.qty)}</td><td><button class="link" data-remove="${r.id}">Remove</button></td></tr>`).join("")}
        </tbody></table></div>
      </div>
      <div class="card">
        <h3>Checkout</h3>
        <div class="row between"><span>Subtotal</span><b>${fmt(sub)}</b></div>
        <div class="row between"><span>Delivery (MPC courier)</span><b>${fmt(del)}</b></div>
        <div class="row between total"><span>Total held in escrow</span><b>${fmt(sub + del)}</b></div>
        <label>Deliver to<select id="dest">${DISTRICTS.map((d) => `<option ${S.wallet && S.wallet.district === d ? "selected" : ""}>${d} post office</option>`).join("")}<option>My digital address (doorstep)</option></select></label>
        <label>Pay with<select id="payMethod">${PAY_METHODS.map((m) => `<option value="${m.id}">${m.icon} ${m.name} · ${m.note}</option>`).join("")}</select></label>
        <button class="btn primary wide" id="checkout">Place order and pay</button>
        <p class="small muted">Your money stays in escrow until you confirm delivery with a one-time code.</p>
      </div>
    </div>`;
};

views.orders = () => {
  const mine = S.orders;
  return `
    <h1>Orders and escrow</h1>
    <p class="lead">Every district sale follows the same eight steps. Use the buttons to move an order along and watch the money release to the seller.</p>
    ${mine.map(orderCard).join("")}
  `;
};

function orderCard(o) {
  const items = o.items.map((i) => { const p = PRODUCTS.find((x) => x.id === i.id); return `${i.qty} × ${p.name}`; }).join(", ");
  return `<div class="card order">
    <div class="row between">
      <div><b>${o.id}</b> · ${esc(o.buyer)} <span class="muted small">· ${o.created}</span><div class="small">${items}</div></div>
      <div class="r"><b>${fmt(o.total)}</b><div class="small ${o.step >= 7 ? "pos" : "accent"}">${o.step >= 7 ? "Released to seller" : "Held in escrow"}</div></div>
    </div>
    <ol class="timeline">${ORDER_STEPS.map((s, i) => `<li class="${i < o.step ? "done" : i === o.step ? "now" : ""}"><span>${i + 1}</span>${s}</li>`).join("")}</ol>
    ${o.parcel ? `<div class="small">Parcel: <a href="#/parcels/${o.parcel}">${o.parcel}</a></div>` : ""}
    ${o.step < 8 ? `<button class="btn small" data-advance="${o.id}">${o.step === 6 ? "Confirm delivery with code" : "Next step"}</button>` : `<span class="badge ok">Complete · seller paid</span>`}
  </div>`;
}

// ----- Parcels -----
views.parcels = (param) => {
  const found = param ? S.parcels.find((p) => p.id.toUpperCase() === decodeURIComponent(param).toUpperCase()) : null;
  return `
    <h1>Parcels and track and trace</h1>
    <div class="grid two">
      <form class="card" id="track">
        <h3>Track a parcel</h3>
        <label>Tracking number<input name="id" value="${param ? esc(decodeURIComponent(param)) : "MW482100731"}" required></label>
        <button class="btn primary">Track</button>
        <p class="small muted">Try MW482100731, MW482100802 or RR120944581MW.</p>
      </form>
      <form class="card" id="sendParcel">
        <h3>Send a parcel</h3>
        <div class="grid two tight">
          <label>From<select name="from">${DISTRICTS.map((d) => `<option ${d === "Blantyre" ? "selected" : ""}>${d}</option>`).join("")}</select></label>
          <label>To<select name="to">${DISTRICTS.map((d) => `<option ${d === "Lilongwe" ? "selected" : ""}>${d}</option>`).join("")}</select></label>
        </div>
        <div class="grid two tight">
          <label>Weight (kg)<input name="w" type="number" step="0.1" min="0.1" value="1.5"></label>
          <label>Service<select name="svc"><option value="1">Standard (3 to 5 days)</option><option value="1.8">Express (next day)</option><option value="1.4">Registered, proof of delivery</option></select></label>
        </div>
        <div id="quote" class="quote"></div>
        <button class="btn primary">Pay and get label</button>
      </form>
    </div>
    ${param && !found ? `<div class="card warn">No parcel found with number ${esc(decodeURIComponent(param))}.</div>` : ""}
    ${found ? parcelDetail(found) : ""}
    <h2 class="section-title">Recent parcels</h2>
    <div class="table-wrap"><table><thead><tr><th>Tracking</th><th>Type</th><th>From</th><th>To</th><th>Status</th></tr></thead><tbody>
      ${S.parcels.map((p) => `<tr><td><a href="#/parcels/${p.id}" class="mono">${p.id}</a></td><td>${p.type}</td><td>${p.from}</td><td>${p.to}</td><td><span class="badge ${p.step >= 5 ? "ok" : ""}">${PARCEL_STEPS[p.step]}</span></td></tr>`).join("")}
    </tbody></table></div>
  `;
};

function parcelQuote(from, to, w, mult) {
  const region = (d) => Object.keys(REGIONS).find((k) => REGIONS[k].includes(d));
  const zone = from === to ? 0 : region(from) === region(to) ? 1 : 2;
  return Math.round((1500 + zone * 1000 + w * 600) * mult / 50) * 50;
}

function parcelDetail(p) {
  return `<div class="card">
    <div class="row between"><h3 class="mono">${p.id}</h3><span class="badge ${p.step >= 5 ? "ok" : ""}">${PARCEL_STEPS[p.step]}</span></div>
    <div class="small muted">${p.type} · ${p.weight} kg · ${p.from} → ${p.to} · accepted ${p.created}</div>
    <ol class="timeline">${PARCEL_STEPS.map((s, i) => `<li class="${i < p.step ? "done" : i === p.step ? "now" : ""}"><span>${i + 1}</span>${s}</li>`).join("")}</ol>
    ${p.step < 5 ? `<button class="btn small" data-scan="${p.id}">Simulate next scan</button>` : `<div class="small">Proof of delivery: signature and photo stored in the MPC document vault.</div>`}
  </div>`;
}

// ----- Gov services -----
views.gov = () => `
  <h1>Government services at the post office</h1>
  <p class="lead">Staff help you apply on the government's own systems through Bomalathu, take payment from your Postal Wallet and deliver the finished document by post. MPC does not take over any agency's data or decisions.</p>
  <div class="grid services">
    ${GOV_SERVICES.map((g) => `<div class="card service">
      <div class="icon">${g.icon}</div><h3>${g.name}</h3>
      <div class="small muted">${g.agency}</div>
      <p>${g.note}</p>
      <div class="row between"><b>${g.fee ? fmt(g.fee) : "Free"}</b><button class="btn small primary" data-gov="${g.id}">${g.id === "scash" ? "Collect" : "Apply"}</button></div>
    </div>`).join("")}
  </div>
  <h2 class="section-title">National public services directory</h2>
  <p class="muted">Every agency below is linked through the MPC API gateway and the Bomalathu e-services portal, at the counter and in the <a href="app/">MPS Wallet app</a>. Fees shown are placeholders.</p>
  <div class="grid services">
    ${NATIONAL_SERVICES.map((c) => `<div class="card service"><div class="icon">${c.icon}</div><h3>${c.cat}</h3><div class="small muted">${c.agency}</div>
      <ul class="svc-list">${c.items.map(([n, fee]) => `<li><span>${n}</span><b>${fee ? fmt(fee) : "Free"}</b></li>`).join("")}</ul></div>`).join("")}
  </div>
  <h2 class="section-title">Utility payments</h2>
  <div class="row">${UTILITIES.map((u) => `<span class="chip">${u.icon} ${u.name}</span>`).join("")}</div>
  <h2 class="section-title">My applications</h2>
  ${S.govRequests.length ? `<div class="table-wrap"><table><thead><tr><th>Reference</th><th>Service</th><th>Date</th><th>Status</th><th>Delivery</th></tr></thead><tbody>
    ${S.govRequests.map((r) => `<tr><td class="mono">${r.ref}</td><td>${r.name}</td><td>${r.date}</td><td><span class="badge">${r.status}</span></td><td>${r.parcel ? `<a href="#/parcels/${r.parcel}">${r.parcel}</a>` : "-"}</td></tr>`).join("")}
  </tbody></table></div>` : `<p class="muted">No applications yet.</p>`}
`;

// ----- Connect -----
views.connect = () => {
  const live = HUBS.filter((h) => h.status === "Live").length, pilot = HUBS.filter((h) => h.status === "Pilot").length;
  return `
  <h1>MPC Connect: community broadband</h1>
  <p class="lead">Each district post office becomes a broadband hub on ESCOM / OFC fibre, with public Wi-Fi, a learning room and a digital skills corner. Village networks around it are owned by councils, cooperatives and local entrepreneurs; MPC supplies backhaul, equipment finance, billing and training and takes a revenue share.</p>
  <div class="grid four kpis">
    ${kpi("District hubs live", live, "of 28")}${kpi("Pilot hubs", pilot, "30 pilot centres in phase 2")}
    ${kpi("Village networks", HUBS.reduce((a, h) => a + h.villageNetworks, 0), "target 600 by 2031")}
    ${kpi("Wi-Fi users today", HUBS.reduce((a, h) => a + h.wifiUsersToday, 0).toLocaleString(), "across all hubs")}
  </div>
  <div class="grid two">
    <div class="card">
      <h3>Buy a Wi-Fi voucher</h3>
      <label>Hub<select id="vHub">${HUBS.filter((h) => h.status !== "Planned").map((h) => `<option>${h.district}</option>`).join("")}</select></label>
      <div class="grid two tight">${WIFI_PLANS.map((w) => `<button class="btn" data-voucher="${w.id}">${w.name}<br><b>${fmt(w.price)}</b></button>`).join("")}</div>
      ${S.vouchers.length ? `<div class="small" style="margin-top:12px">Your vouchers: ${S.vouchers.map((v) => `<span class="chip mono">${v.code}</span> ${v.plan} @ ${v.hub}`).join("<br>")}</div>` : ""}
    </div>
    <div class="card">
      <h3>Book a learning room seat</h3>
      <p class="small muted">10 to 20 devices per hub, solar powered, for students, teachers, TEVET trainees and ODeL learners.</p>
      <label>Hub<select id="bHub">${HUBS.filter((h) => h.learningSeats).map((h) => `<option>${h.district}</option>`).join("")}</select></label>
      <label>Date<input type="date" id="bDate" value="${today()}"></label>
      <label>Session<select id="bSlot"><option>08:00 to 10:00</option><option>10:00 to 12:00</option><option>13:00 to 15:00</option><option>15:00 to 17:00</option></select></label>
      <button class="btn primary" id="book">Book seat (MWK 500)</button>
      ${S.bookings.length ? `<div class="small" style="margin-top:12px">${S.bookings.map((b) => `✔ ${b.hub}, ${b.date}, ${b.slot}`).join("<br>")}</div>` : ""}
    </div>
  </div>
  <h2 class="section-title">Village networks (examples)</h2>
  <div class="table-wrap"><table><thead><tr><th>Network</th><th>District</th><th>Owner</th><th>Anchor tenants</th><th class="r">Users</th><th class="r">MPC share</th></tr></thead><tbody>
    ${VILLAGE_NETWORKS.map((v) => `<tr><td>${v.name}</td><td>${v.district}</td><td>${v.owner}</td><td>${v.anchor}</td><td class="r">${v.users}</td><td class="r">${v.share}</td></tr>`).join("")}
  </tbody></table></div>
  <h2 class="section-title">District hubs</h2>
  <div class="table-wrap"><table><thead><tr><th>District</th><th>Region</th><th>Status</th><th>Backhaul</th><th class="r">Mbps</th><th class="r">Village nets</th><th class="r">Wi-Fi today</th></tr></thead><tbody>
    ${HUBS.map((h) => `<tr><td>${h.district}</td><td>${h.region}</td><td><span class="badge ${h.status === "Live" ? "ok" : h.status === "Pilot" ? "" : "off"}">${h.status}</span></td><td>${h.status === "Planned" ? "-" : h.backhaul}</td><td class="r">${h.mbps || "-"}</td><td class="r">${h.villageNetworks}</td><td class="r">${h.wifiUsersToday}</td></tr>`).join("")}
  </tbody></table></div>
`;
};


// ----- Learn -----
views.learn = (param) => {
  if (param) return learnCourse(decodeURIComponent(param));
  const L = LEARN.learner, st = LEARN.stats();
  return `
  <div class="row between"><h1>Online learning centres</h1>${L ? `<span class="badge ok">Learner ${L.id}</span>` : ""}</div>
  <p class="lead">Learn online here or in the MPS Wallet app, or sit at a post-office learning centre with Wi-Fi, devices and a trainer. Your account and progress are the same on the web and in the app.</p>
  <div class="grid four kpis">
    ${kpi("Learning centres", LEARN_CENTRES.length, "in district post offices")}
    ${kpi("Courses", LEARN_COURSES.length, "most are free")}
    ${kpi("My courses", st.enrolled, L ? "enrolled" : "register to start")}
    ${kpi("My certificates", st.certs, "verified by MPS")}
  </div>
  ${L ? "" : `<form class="card" id="learnReg">
    <h3>Register as a learner</h3>
    <div class="grid three tight">
      <label>Full name<input name="name" required value="${S.wallet ? esc(S.wallet.name) : "Chikondi Mwale"}"></label>
      <label>Email or digital address<input name="email" required value="chikondi@mwale.mw"></label>
      <label>Phone<input name="phone" required value="+265 99 123 4567"></label>
      <label>National ID<input name="nid" required value="MW-7H2K9QXP"></label>
      <label>Home centre<select name="centre">${LEARN_CENTRES.map((c) => `<option>${c.district}</option>`).join("")}</select></label>
      <label>I am a<select name="type"><option>Student</option><option>Teacher</option><option>Farmer</option><option>Small business owner</option><option>Job seeker</option><option>TEVET trainee</option><option>University (ODeL) learner</option></select></label>
    </div>
    <button class="btn primary">Register</button>
  </form>`}
  <h2 class="section-title">Courses</h2>
  <div class="grid services">
    ${LEARN_COURSES.map((c) => { const p = LEARN.progress(c.id), e = LEARN.enrolled(c.id); return `<a class="card service" href="#/learn/${c.id}">
      <div class="icon">${c.icon}</div><h3>${c.title}</h3>
      <div class="small muted">${c.partner}</div>
      <p>${c.level} · ${c.hours} hours · ${c.lessons.length} lessons + quiz</p>
      <div class="bar"><i style="width:${p}%"></i></div>
      <div class="row between" style="margin-top:8px"><b>${c.fee ? fmt(c.fee) : "Free"}</b><span class="small ${e && e.cert ? "pos" : "muted"}">${e ? (e.cert ? "Certificate earned" : p + "% done") : "Not started"}</span></div>
    </a>`; }).join("")}
  </div>
  <h2 class="section-title">Book a seat at a learning centre</h2>
  <form class="card" id="bookSeat"><div class="grid four tight">
    <label>Centre<select name="c">${LEARN_CENTRES.map((c) => `<option ${L && L.centre === c.district ? "selected" : ""}>${c.district}</option>`).join("")}</select></label>
    <label>Date<input type="date" name="d" value="${today()}"></label>
    <label>Session<select name="s"><option>08:00 to 10:00</option><option>10:00 to 12:00</option><option>13:00 to 15:00</option><option>15:00 to 17:00</option></select></label>
    <label>Purpose<select name="p"><option>Online course</option><option>Online exam</option><option>Job applications</option><option>Assisted government service</option></select></label>
  </div><button class="btn primary">Book seat (MWK 500)</button>
  ${LEARN.bookings.length ? `<div class="small" style="margin-top:10px">${LEARN.bookings.slice(0, 5).map((b) => `✔ ${b.c}, ${b.d}, ${b.s} · ${b.p}`).join("<br>")}</div>` : ""}</form>
  <h2 class="section-title">Learning centres</h2>
  <div class="table-wrap"><table><thead><tr><th>Centre</th><th>Status</th><th class="r">Devices</th><th>Power</th><th>Hours</th></tr></thead><tbody>
    ${LEARN_CENTRES.map((c) => `<tr><td>${c.name}</td><td><span class="badge ${c.status === "Live" ? "ok" : ""}">${c.status}</span></td><td class="r">${c.seats}</td><td>${c.power}</td><td>${c.hours}</td></tr>`).join("")}
  </tbody></table></div>`;
};

function learnCourse(id) {
  const c = LEARN.course(id); if (!c) return `<p>Course not found. <a href="#/learn">All courses</a></p>`;
  const e = LEARN.enrolled(id), L = LEARN.learner;
  return `<a href="#/learn" class="small">← All courses</a>
  <div class="row between"><h1>${c.icon} ${c.title}</h1><span class="badge">${c.level} · ${c.hours} h</span></div>
  <p class="muted">${c.partner} · ${c.fee ? fmt(c.fee) : "Free"}</p>
  ${!L ? `<div class="card warn">Register as a learner first. <a href="#/learn">Register</a></div>` : !e ? `<button class="btn primary" data-enrol="${c.id}">${c.fee ? "Pay " + fmt(c.fee) + " and enrol" : "Enrol for free"}</button>` : `
  <div class="bar" style="margin:8px 0 16px"><i style="width:${LEARN.progress(id)}%"></i></div>
  ${c.lessons.map(([t, body], i) => `<div class="card" style="margin-bottom:12px"><div class="row between"><h3>Lesson ${i + 1}: ${t}</h3>${e.done.includes(i) ? `<span class="badge ok">Done</span>` : `<button class="btn small" data-lesson="${c.id}|${i}">Mark as done</button>`}</div><p>${esc(body)}</p></div>`).join("")}
  <form class="card" id="quiz" data-id="${c.id}"><h3>Quiz</h3>${c.quiz.map(([q, opts], i) => `<fieldset style="border:0;padding:0;margin:10px 0"><b>${i + 1}. ${q}</b>${opts.map((o, j) => `<label class="check"><input type="radio" name="q${i}" value="${j}" required> ${o}</label>`).join("")}</fieldset>`).join("")}
    <button class="btn primary">Submit answers</button>${e.score !== null ? `<p>Last score: <b>${e.score}%</b>${e.done.length < c.lessons.length ? " · finish all lessons to earn the certificate" : ""}</p>` : ""}</form>
  ${e.cert ? `<div class="card" style="margin-top:12px;border:2px solid var(--gold)"><h3>🎓 Certificate of completion</h3><p><b>${esc(L.name)}</b> completed <b>${c.title}</b> with ${e.score}%.</p><p class="small muted">Certificate ${e.cert} · verifiable by employers at any post office or with the learner's address.</p></div>` : ""}`}`;
}

function kpi(label, value, sub) {
  return `<div class="card kpi"><span class="muted small">${label}</span><b>${value}</b><span class="small muted">${sub}</span></div>`;
}

// ----- Admin -----
views.admin = () => {
  const escrow = S.orders.filter((o) => o.step < 7).reduce((a, o) => a + o.total, 0);
  const gmv = S.orders.reduce((a, o) => a + o.total, 0);
  const revenue = [
    ["Logistics and e-commerce", 412], ["Government service agency", 268], ["Financial services distribution", 231],
    ["MPC Connect broadband", 187], ["Trust and data services", 64], ["Property and hub space", 38],
  ];
  const maxR = Math.max(...revenue.map((r) => r[1]));
  const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const wallets = [8.2, 14.6, 23.1, 34.8, 47.5, 61.3];
  const maxW = Math.max(...wallets);
  return `
  <div class="row between"><h1>Admin dashboard</h1><span class="badge">Mock data · December 2026</span></div>
  <div class="grid four kpis">
    ${kpi("Active wallets", "61,300", "+29% month on month")}
    ${kpi("Marketplace GMV (month)", fmt(48_600_000 + gmv), "28 district shops")}
    ${kpi("Held in escrow now", fmt(escrow + 6_240_000), "released on delivery")}
    ${kpi("Gov transactions (month)", HUBS.reduce((a, h) => a + h.govTxMonth, 0).toLocaleString(), "target 2m a year")}
  </div>
  <div class="grid two">
    <div class="card">
      <h3>Revenue by business unit (MWK m, month)</h3>
      ${revenue.map(([n, v]) => `<div class="bar-row"><span>${n}</span><div class="bar"><i style="width:${(v / maxR) * 100}%"></i></div><b>${v}</b></div>`).join("")}
      <p class="small muted">Five of six streams are paid by partners, not households.</p>
    </div>
    <div class="card">
      <h3>Active Postal Wallets (thousands)</h3>
      <svg viewBox="0 0 320 160" class="chart" role="img" aria-label="Active wallets rising from 8,200 in July to 61,300 in December">
        ${wallets.map((v, i) => { const h = (v / maxW) * 120; return `<rect x="${12 + i * 52}" y="${135 - h}" width="34" height="${h}" rx="4"></rect><text x="${29 + i * 52}" y="${130 - h}" text-anchor="middle" class="val">${v}</text><text x="${29 + i * 52}" y="152" text-anchor="middle">${months[i]}</text>`; }).join("")}
      </svg>
    </div>
  </div>

  <h2 class="section-title">Orders awaiting action</h2>
  ${S.orders.filter((o) => o.step < 8).map(orderCard).join("") || `<p class="muted">None.</p>`}

  <h2 class="section-title">District scorecard (progress to 2031 targets)</h2>
  <div class="table-wrap"><table class="score"><thead><tr><th>District</th><th>Hub</th><th class="r">Village nets<br><span class="muted">/20</span></th><th class="r">Gov tx / month</th><th class="r">Wallet adults<br><span class="muted">/15%</span></th><th class="r">Sellers<br><span class="muted">/500</span></th><th class="r">Women / youth</th><th class="r">Jobs<br><span class="muted">/100</span></th><th class="r">Council fees digital<br><span class="muted">/60%</span></th></tr></thead><tbody>
    ${HUBS.map((h) => `<tr><td>${h.district}</td><td><span class="badge ${h.status === "Live" ? "ok" : h.status === "Pilot" ? "" : "off"}">${h.status}</span></td>
      ${cell(h.villageNetworks, 20)}<td class="r">${h.govTxMonth.toLocaleString()}</td>${cell(h.walletPct, 15, "%")}${cell(h.sellers, 500)}<td class="r">${h.status === "Planned" ? "-" : h.womenYouthPct + "%"}</td>${cell(h.jobs, 100)}${cell(h.councilDigitalPct, 60, "%")}</tr>`).join("")}
  </tbody></table></div>
  <p class="small muted">Targets divide the national plan evenly across 28 districts and are planning figures, set with each council. Green means at least 75% of target, amber 30 to 75%.</p>

  <h2 class="section-title">Partner and stakeholder integrations</h2>
  <div class="table-wrap"><table><thead><tr><th>Partner</th><th>Integration</th><th>Status</th></tr></thead><tbody>
    ${[
      ["ESCOM / OFC", "Fibre backhaul to district hubs, National Data Centre hosting", "Live in 17 districts"],
      ["National Registration Bureau", "ID verification API for wallet and seller onboarding", "Live"],
      ["Natswitch", "Wallet interoperability with banks and mobile money", "Testing"],
      ["Reserve Bank of Malawi", "E-money licence for MPC Pay (phase 2); partner-bank wallet meanwhile", "Application"],
      ["Bomalathu e-services", "Assisted applications for agency services at counters", "Live (NRB, MRA)"],
      ["Partner banks and insurers", "Product opening via API gateway, distribution fees", "3 signed"],
      ["MACRA", "Community network licences, Universal Service Fund", "In discussion"],
      ...NATIONAL_SERVICES.map((c) => [c.agency, c.items.length + " services: " + c.items.slice(0, 3).map((i) => i[0]).join(", ") + (c.items.length > 3 ? "…" : ""), "Linked (prototype)"]),
      ["ESCOM, water boards, Airtel, TNM, TV", "Utility bill payments and prepaid tokens from the wallet", "Linked (prototype)"],
    ].map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td><span class="badge">${c}</span></td></tr>`).join("")}
  </tbody></table></div>
  <button class="btn ghost small" id="resetAll">Reset all demo data</button>
  `;
};

function cell(v, target, suf = "") {
  const pct = v / target; const cls = pct >= 0.75 ? "g" : pct >= 0.3 ? "a" : "r0";
  return `<td class="r"><span class="dot ${cls}"></span>${v}${suf}</td>`;
}

// ---------- Router ----------
function render() {
  const [, route = "home", param] = location.hash.split("/");
  const view = views[route] || views.home;
  $("#app").innerHTML = view(param);
  document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#/" + route || (route === "cart" && a.getAttribute("href") === "#/market") || (route === "orders" && a.getAttribute("href") === "#/market")));
  $("#walletChip").textContent = S.wallet ? fmt(S.wallet.balance) : "No wallet";
  document.body.classList.remove("menu-open");
  bind(route);
  window.scrollTo(0, 0);
}

function bind(route) {
  const app = $("#app");
  const f = (id, fn) => { const el = $(id, app); if (el) el.addEventListener("submit", (e) => { e.preventDefault(); fn(new FormData(el), el); }); };
  const c = (id, fn) => { const el = $(id, app); if (el) el.addEventListener("click", fn); };

  f("#openWallet", (fd) => {
    const k = $("#kyc"); k.innerHTML = `<div class="spin"></div> Checking ID with the National Registration Bureau…`;
    setTimeout(() => {
      const district = fd.get("district");
      S.wallet = { name: fd.get("name"), nid: fd.get("nid"), phone: fd.get("phone"), district, address: `${district.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 8999)}-${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`, tier: 2, balance: 0 };
      addTx("Welcome bonus (demo)", 25000, "in"); save(); toast("Wallet opened. ID verified."); render();
    }, 1200);
  });
  c("#resetWallet", () => { S.wallet = null; S.tx = []; S.products = []; save(); render(); });
  f("#topup", (fd) => { addTx("Received from " + fd.get("src"), +fd.get("amt")); save(); toast("Money added."); render(); });
  f("#send", (fd) => {
    const amt = +fd.get("amt"), fee = Math.max(50, Math.round(amt * 0.01)), kind = fd.get("kind");
    const label = kind === "cash" ? "Cash-out code issued" : kind === "bill" ? "Bill payment to " + fd.get("to") : "Sent to " + fd.get("to");
    if (pay(amt + fee, `${label} (incl. fee ${fmt(fee)})`)) { save(); toast(kind === "cash" ? "Cash-out code: " + Math.floor(100000 + Math.random() * 899999) : "Done."); render(); }
  });
  app.querySelectorAll("[data-open-product]").forEach((b) => b.addEventListener("click", () => {
    const p = PARTNER_PRODUCTS.find((x) => x.id === b.dataset.openProduct);
    S.products.push({ id: p.id, date: today() }); S.tx.unshift({ date: today(), desc: `${p.type} opened with ${p.partner} (ID shared with consent)`, amount: 0, ref: rid("API") });
    save(); toast(`${p.type} opened with ${p.partner}.`); render();
  }));

  app.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => {
    const it = S.cart.find((c) => c.id === b.dataset.add);
    it ? it.qty++ : S.cart.push({ id: b.dataset.add, qty: 1 }); save(); toast("Added to cart."); render();
  }));
  app.querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", () => { S.cart = S.cart.filter((c) => c.id !== b.dataset.remove); save(); render(); }));
  c("#registerSeller", () => toast("Demo: seller registration happens at the post office with ID, photo and wallet."));
  c("#checkout", () => {
    const m = ECOM.payMethod($("#payMethod").value);
    if (m.id === "wallet" && !needWallet("pay")) return;
    const sub = S.cart.reduce((a, c) => a + PRODUCTS.find((p) => p.id === c.id).price * c.qty, 0), del = deliveryFee(S.cart);
    const id = "ORD-" + Math.floor(30500 + Math.random() * 999);
    if (m.id === "wallet" && !pay(sub + del, `Marketplace order ${id} (held in escrow)`)) return;
    const first = PRODUCTS.find((p) => p.id === S.cart[0].id);
    S.orders.unshift({ id, buyer: (S.wallet ? S.wallet.name : "Web customer") + " (you)", items: S.cart, total: sub + del, delivery: del, step: m.id === "cod" ? 1 : 2, district: first.district, created: today(), parcel: null, dest: $("#dest").value, method: m.name });
    ECOM.log("gateway", m.id === "cod" ? "Order placed, cash on collection" : "Payment authorised", `${id} ${fmt(sub + del)} via ${m.name}`);
    S.cart = []; save(); toast(m.id === "cod" ? "Order placed. Pay cash when you collect." : m.id === "wallet" ? "Paid. Money held in escrow." : `Approved through ${m.name}. Money held in escrow.`); location.hash = "#/track/" + id;
  });
  app.querySelectorAll("[data-advance]").forEach((b) => b.addEventListener("click", () => {
    const o = S.orders.find((x) => x.id === b.dataset.advance); o.step++;
    if (o.step === 4 && !o.parcel) {
      o.parcel = rid("MW482");
      S.parcels.unshift({ id: o.parcel, from: o.district, to: (o.dest || "Lilongwe").replace(" post office", ""), type: "Marketplace order", weight: 2, step: 1, created: today() });
    }
    if (o.parcel) { const p = S.parcels.find((x) => x.id === o.parcel); if (p) p.step = Math.min(5, Math.max(p.step, o.step - 2)); }
    if (o.step === 8) toast(`Escrow released: ${fmt(o.total - o.delivery)} less 4% commission to the seller's wallet.`);
    save(); render();
  }));

  f("#track", (fd) => { location.hash = "#/parcels/" + encodeURIComponent(fd.get("id").trim()); });
  const sp = $("#sendParcel", app);
  if (sp) {
    const upd = () => { const fd = new FormData(sp); $("#quote").innerHTML = `Price: <b>${fmt(parcelQuote(fd.get("from"), fd.get("to"), +fd.get("w"), +fd.get("svc")))}</b>`; };
    sp.addEventListener("input", upd); upd();
  }
  f("#sendParcel", (fd) => {
    if (!needWallet("pay for a parcel")) return;
    const price = parcelQuote(fd.get("from"), fd.get("to"), +fd.get("w"), +fd.get("svc"));
    const id = rid("MW482");
    if (!pay(price, "Parcel " + id)) return;
    S.parcels.unshift({ id, from: fd.get("from"), to: fd.get("to"), type: "Customer parcel", weight: +fd.get("w"), step: 0, created: today() });
    save(); toast("Label created: " + id); location.hash = "#/parcels/" + id;
  });
  app.querySelectorAll("[data-scan]").forEach((b) => b.addEventListener("click", () => { const p = S.parcels.find((x) => x.id === b.dataset.scan); p.step++; save(); render(); }));

  app.querySelectorAll("[data-gov]").forEach((b) => b.addEventListener("click", () => {
    if (!needWallet("pay for government services")) return;
    const g = GOV_SERVICES.find((x) => x.id === b.dataset.gov);
    if (g.id === "scash") { addTx("Social cash transfer received (ID verified)", 15000); save(); toast("MWK 15,000 social cash paid to your wallet."); render(); return; }
    if (!pay(g.fee, g.name + " fee (" + g.agency + ")")) return;
    const delivered = ["id", "pp", "dl", "birth", "exam"].includes(g.id);
    let parcel = null;
    if (delivered) { parcel = rid("MW482"); S.parcels.unshift({ id: parcel, from: "Lilongwe", to: S.wallet.district, type: "Document (" + g.name + ")", weight: 0.2, step: 0, created: today() }); }
    S.govRequests.unshift({ ref: rid("GOV"), name: g.name, date: today(), status: g.days <= 1 ? "Completed" : "Submitted to " + g.agency, parcel });
    save(); toast("Submitted. Receipt sent to your phone."); render();
  }));

  app.querySelectorAll("[data-voucher]").forEach((b) => b.addEventListener("click", () => {
    if (!needWallet("buy Wi-Fi")) return;
    const w = WIFI_PLANS.find((x) => x.id === b.dataset.voucher);
    if (!pay(w.price, "Wi-Fi voucher " + w.name)) return;
    S.vouchers.unshift({ code: Math.random().toString(36).slice(2, 8).toUpperCase(), plan: w.name, hub: $("#vHub").value }); save(); toast("Voucher ready."); render();
  }));
  c("#book", () => {
    if (!needWallet("book a seat")) return;
    if (!pay(500, "Learning room seat, " + $("#bHub").value)) return;
    S.bookings.unshift({ hub: $("#bHub").value, date: $("#bDate").value, slot: $("#bSlot").value }); save(); toast("Seat booked."); render();
  });

  f("#learnReg", (fd) => { LEARN.register(Object.fromEntries(fd)); toast("Registered. Welcome to MPS Learn."); render(); });
  app.querySelectorAll("[data-enrol]").forEach((b) => b.addEventListener("click", () => {
    const c = LEARN.course(b.dataset.enrol);
    if (c.fee) { if (!needWallet("pay the course fee")) return; if (!pay(c.fee, "Course fee: " + c.title)) return; save(); }
    LEARN.enrol(c.id); toast("Enrolled in " + c.title); render();
  }));
  app.querySelectorAll("[data-lesson]").forEach((b) => b.addEventListener("click", () => { const [id, i] = b.dataset.lesson.split("|"); LEARN.complete(id, +i); render(); }));
  f("#quiz", (fd, el) => { const c = LEARN.course(el.dataset.id); const e = LEARN.submitQuiz(c.id, c.quiz.map((_, i) => fd.get("q" + i))); toast(e.cert ? "Passed! Certificate issued." : "Score " + e.score + "%. You need 67% and all lessons done."); render(); });
  f("#bookSeat", (fd) => { if (!needWallet("pay for a seat")) return; if (!pay(500, "Learning centre seat, " + fd.get("c"))) return; save(); LEARN.book(Object.fromEntries(fd)); toast("Seat booked."); render(); });
  if (typeof extraBind === "function") extraBind(route, app);
  c("#resetAll", () => { localStorage.removeItem(STORE_KEY); ECOM.reset(); S = defaultState(); toast("Demo data reset."); render(); });
}

window.addEventListener("hashchange", render);
document.addEventListener("DOMContentLoaded", () => {
  $("#menuBtn").addEventListener("click", () => document.body.classList.toggle("menu-open"));
  render();
});
