// E-commerce portal additions from the MPC E-Commerce Platform Terms of Reference (DFIC project):
// payment gateways, order tracking linked to delivery, help chatbot and help desk with SLAs,
// USSD and social media channels, MANEPS tenders, seller portal, audit trail and exportable reports.
// Shared by the web system and the wallet app. Mock data only.

const PAY_METHODS = [
  { id: "wallet", name: "Postal Wallet", icon: "💳", note: "Instant, escrow-protected", web: true },
  { id: "airtel", name: "Airtel Money", icon: "🔴", note: "Approve with your PIN on your phone" },
  { id: "mpamba", name: "TNM Mpamba", icon: "🟢", note: "Approve with your PIN on your phone" },
  { id: "card", name: "Visa / Mastercard", icon: "💳", note: "Card gateway with 3-D Secure" },
  { id: "bank", name: "Bank transfer (Natswitch)", icon: "🏦", note: "From any Malawian bank account" },
  { id: "cod", name: "Cash at the post office", icon: "🏤", note: "Pay when you collect; seller paid after" },
];

const TENDERS = [
  { id: "MANEPS-2026-0412", buyer: "Zomba Central Hospital", item: "Maize flour, 20 tonnes", district: "Zomba", closes: "2026-12-22", budget: 18000000 },
  { id: "MANEPS-2026-0419", buyer: "Mzuzu University", item: "Groundnuts and soya pieces for catering, 6 tonnes", district: "Mzimba", closes: "2026-12-28", budget: 9500000 },
  { id: "MANEPS-2026-0423", buyer: "Lilongwe City Council", item: "School desks (crafted locally), 400 units", district: "Lilongwe", closes: "2027-01-08", budget: 26000000 },
  { id: "MANEPS-2026-0431", buyer: "Ministry of Education (school feeding)", item: "Pigeon peas and beans, 12 tonnes", district: "Phalombe", closes: "2027-01-15", budget: 14000000 },
];

const SLA = { Critical: 1, High: 4, Medium: 8 }; // hours, from the Terms of Reference

const BOT_FAQ = [
  [["track", "where", "parcel", "order status", "delivery"], "Type your order number (ORD-…) or parcel number (MW…) on the Track page, or dial *221# and choose 3. You also get an SMS and an email at each step."],
  [["pay", "payment", "airtel", "mpamba", "card", "cash"], "You can pay with the Postal Wallet, Airtel Money, TNM Mpamba, Visa or Mastercard, a bank transfer through Natswitch, or cash when you collect at the post office."],
  [["escrow", "refund", "money back", "dispute"], "Your payment is held in escrow until you confirm delivery. If the goods do not arrive or are not as described, open a dispute within 7 days and the money is returned."],
  [["sell", "seller", "shop", "vendor", "register"], "Open the Seller portal, register your shop with your national ID and add products. Post office staff can photograph your goods. Commission is 3 to 5% per sale."],
  [["tender", "maneps", "procurement", "government buyer"], "Public institutions post tenders through MANEPS. Registered sellers and cooperatives can bid from the Tenders page."],
  [["ussd", "no internet", "feature phone", "221"], "No smartphone? Dial *221# to shop, track parcels and pay from any phone."],
  [["fee", "delivery cost", "price", "how much"], "Delivery inside a district starts at MWK 2,500. Prices depend on weight and zone; the cart shows the exact amount before you pay."],
  [["learn", "course", "training"], "MPS Learn has free courses, including Selling on your district online shop. Open the Learn page."],
  [["human", "agent", "complain", "problem", "help desk", "ticket"], "I can raise a help desk ticket for you. Critical problems are answered within 1 hour, high within 4 hours, and medium within 8 hours."],
];
function botAnswer(text) {
  const t = String(text).toLowerCase();
  const m = t.match(/(ord-\d+|mw\d{6,}|rr\d+mw)/i);
  if (m) return `Looking up ${m[0].toUpperCase()}… open the Track page to see every step and the delivery link.`;
  let best = null, score = 0;
  for (const [keys, ans] of BOT_FAQ) { const s = keys.filter((k) => t.includes(k)).length; if (s > score) { score = s; best = ans; } }
  return best || "I can help with orders, tracking, payments, refunds, selling, tenders and USSD. Or say 'help desk' to reach a person.";
}

const USSD_MENU = {
  root: { text: "MPS *221#\n1. E-commerce portal\n2. Pay a bill\n3. Track order or parcel\n4. My address\n5. Help", opts: { 1: "shop", 2: "bill", 3: "track", 4: "addr", 5: "help" } },
  shop: { text: "Choose district\n1. Mulanje (tea)\n2. Mzimba (groundnuts)\n3. Salima (fish)\n0. Back", opts: { 1: "item", 2: "item", 3: "item", 0: "root" } },
  item: { text: "1. Top product, MWK 4,500\n2. Second product, MWK 3,200\n0. Back", opts: { 1: "paywith", 2: "paywith", 0: "shop" } },
  paywith: { text: "Pay with\n1. Airtel Money\n2. TNM Mpamba\n3. Postal Wallet\n4. Cash at post office", opts: { 1: "done", 2: "done", 3: "done", 4: "done" } },
  done: { text: "Order ORD-30777 placed. Money held in escrow. You will get an SMS when it reaches your post office.\n0. Main menu", opts: { 0: "root" } },
  bill: { text: "1. ESCOM prepaid\n2. Water board\n3. Airtime\n0. Back", opts: { 1: "paywith", 2: "paywith", 3: "paywith", 0: "root" } },
  track: { text: "Enter order or parcel number:\n(e.g. 1 for MW482100731)\n1. MW482100731\n0. Back", opts: { 1: "tracked", 0: "root" } },
  tracked: { text: "MW482100731: Out for delivery to Lilongwe post office. Collect with code 4471.\n0. Main menu", opts: { 0: "root" } },
  addr: { text: "Your address:\nchikondi@mwale.mw\nMUL-4717-Y\nMulanje post office\n0. Main menu", opts: { 0: "root" } },
  help: { text: "1. Call help desk\n2. Raise a ticket by SMS\n0. Back", opts: { 1: "helped", 2: "helped", 0: "root" } },
  helped: { text: "A help desk agent will call you within 4 hours. Ticket HD-2291.\n0. Main menu", opts: { 0: "root" } },
};

const ECOM = (() => {
  const KEY = "mps-ecom-v1";
  let st;
  try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { st = {}; }
  st.audit = st.audit || [
    { t: "2026-12-10 08:01", actor: "system", action: "Backup completed", detail: "Nightly backup, no downtime" },
    { t: "2026-12-10 08:14", actor: "admin.blantyre", action: "Role changed", detail: "seller-support granted to staff 0412" },
    { t: "2026-12-10 09:02", actor: "gateway", action: "Payment settled", detail: "ORD-30412 via Airtel Money" },
  ];
  st.tickets = st.tickets || [
    { id: "HD-2288", subject: "Card payment declined twice", priority: "High", status: "Open", opened: Date.now() - 2.5 * 3600e3, by: "buyer" },
    { id: "HD-2289", subject: "Seller cannot upload photos", priority: "Medium", status: "In progress", opened: Date.now() - 5 * 3600e3, by: "seller" },
  ];
  st.shop = st.shop || null; st.products = st.products || []; st.bids = st.bids || [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
  const stamp = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  return {
    get audit() { return st.audit; }, get tickets() { return st.tickets; }, get shop() { return st.shop; }, get products() { return st.products; }, get bids() { return st.bids; },
    log(actor, action, detail) { st.audit.unshift({ t: stamp(), actor, action, detail }); st.audit = st.audit.slice(0, 200); save(); },
    ticket(subject, priority, by) { const t = { id: "HD-" + (2290 + st.tickets.length), subject, priority, status: "Open", opened: Date.now(), by }; st.tickets.unshift(t); this.log(by, "Ticket opened", `${t.id} ${priority}: ${subject}`); save(); return t; },
    resolve(id) { const t = st.tickets.find((x) => x.id === id); if (t) { t.status = "Resolved"; this.log("helpdesk", "Ticket resolved", id); save(); } },
    slaLeft(t) { return SLA[t.priority] * 3600e3 - (Date.now() - t.opened); },
    openShop(s) { st.shop = { ...s, id: "SHOP-" + (1000 + Math.floor(Math.random() * 8999)) }; this.log(s.owner, "Shop registered", st.shop.id + " " + s.name); save(); return st.shop; },
    addProduct(p) { const x = { ...p, id: "sp" + Date.now(), img: p.img || "📦" }; st.products.unshift(x); this.log(st.shop ? st.shop.owner : "seller", "Product listed", p.name); save(); return x; },
    bid(b) { st.bids.unshift({ ...b, ref: "BID-" + (5000 + st.bids.length) }); this.log(b.bidder, "MANEPS bid submitted", b.tender + " for MWK " + b.amount); save(); },
    payMethod(id) { return PAY_METHODS.find((m) => m.id === id); },
    reset() { localStorage.removeItem(KEY); },
  };
})();

function toCSV(rows) {
  return rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
}
function downloadFile(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
