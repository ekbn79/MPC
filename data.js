// Mock data for the Malawi Postal Services digital hub prototype.
// Every figure here is illustrative. Nothing connects to a real system.

const REGIONS = {
  Northern: ["Chitipa", "Karonga", "Likoma", "Mzimba", "Nkhata Bay", "Rumphi"],
  Central: ["Dedza", "Dowa", "Kasungu", "Lilongwe", "Mchinji", "Nkhotakota", "Ntcheu", "Ntchisi", "Salima"],
  Southern: ["Balaka", "Blantyre", "Chikwawa", "Chiradzulu", "Machinga", "Mangochi", "Mulanje", "Mwanza", "Neno", "Nsanje", "Phalombe", "Thyolo", "Zomba"],
};
const DISTRICTS = Object.values(REGIONS).flat().sort();

// Signature products per district (from the plan's examples, plus placeholders).
const SIGNATURE = {
  Mulanje: "tea", Thyolo: "macadamia", Mzimba: "groundnuts", Kasungu: "groundnuts",
  Nkhotakota: "fish", Salima: "fish", Mangochi: "fish", "Nkhata Bay": "cassava",
  Dedza: "potatoes", Ntcheu: "vegetables", Lilongwe: "maize", Zomba: "honey",
  Blantyre: "crafts", Chitipa: "coffee", Rumphi: "rice", Karonga: "rice",
  Chikwawa: "cotton", Nsanje: "cotton", Likoma: "crafts", Mchinji: "soya",
  Dowa: "tobacco crafts", Ntchisi: "beans", Balaka: "cotton", Chiradzulu: "bananas",
  Machinga: "rice", Mwanza: "baobab", Neno: "honey", Phalombe: "pigeon peas",
};

const PRODUCTS = [
  { id: "p1", name: "Mulanje black tea, 500 g", district: "Mulanje", seller: "Mulanje Smallholder Tea Coop", price: 4500, unit: "pack", cat: "Food", img: "🍵", stock: 120, women: true },
  { id: "p2", name: "Mulanje green tea, 250 g", district: "Mulanje", seller: "Chisitu Tea Growers", price: 3200, unit: "pack", cat: "Food", img: "🍃", stock: 80 },
  { id: "p3", name: "Thyolo roasted macadamia, 1 kg", district: "Thyolo", seller: "Thyolo Nut Cooperative", price: 12500, unit: "bag", cat: "Food", img: "🌰", stock: 60, women: true },
  { id: "p4", name: "Mzimba groundnuts, 5 kg", district: "Mzimba", seller: "Euthini Farmers Club", price: 9000, unit: "bag", cat: "Food", img: "🥜", stock: 200 },
  { id: "p5", name: "Kasungu peanut butter, 400 g", district: "Kasungu", seller: "Chamama Women's Group", price: 3800, unit: "jar", cat: "Food", img: "🫙", stock: 150, women: true },
  { id: "p6", name: "Dried usipa, 2 kg", district: "Nkhotakota", seller: "Dwangwa Fishers Association", price: 7500, unit: "bag", cat: "Food", img: "🐟", stock: 90 },
  { id: "p7", name: "Smoked chambo, 1 kg", district: "Salima", seller: "Senga Bay Fish Traders", price: 11000, unit: "pack", cat: "Food", img: "🐠", stock: 40, youth: true },
  { id: "p8", name: "Zomba plateau honey, 1 L", district: "Zomba", seller: "Zomba Beekeepers", price: 8500, unit: "bottle", cat: "Food", img: "🍯", stock: 70, youth: true },
  { id: "p9", name: "Chitipa arabica coffee, 500 g", district: "Chitipa", seller: "Misuku Coffee Coop", price: 9500, unit: "pack", cat: "Food", img: "☕", stock: 55 },
  { id: "p10", name: "Kilombero rice, 10 kg", district: "Karonga", seller: "Karonga Rice Growers", price: 18000, unit: "bag", cat: "Food", img: "🍚", stock: 110 },
  { id: "p11", name: "Hand-carved chief's chair", district: "Blantyre", seller: "Mapanga Artisans", price: 65000, unit: "item", cat: "Crafts", img: "🪑", stock: 8, youth: true },
  { id: "p12", name: "Chitenje fabric, 2 m", district: "Blantyre", seller: "Limbe Textile Women", price: 6500, unit: "piece", cat: "Clothing", img: "🧵", stock: 75, women: true },
  { id: "p13", name: "Dedza Irish potatoes, 20 kg", district: "Dedza", seller: "Linthipe Growers", price: 15000, unit: "bag", cat: "Food", img: "🥔", stock: 140 },
  { id: "p14", name: "Pottery water jar", district: "Dedza", seller: "Dedza Pottery Youth Club", price: 14000, unit: "item", cat: "Crafts", img: "🏺", stock: 25, youth: true },
  { id: "p15", name: "Baobab powder, 500 g", district: "Mwanza", seller: "Mwanza Baobab Women", price: 5200, unit: "pack", cat: "Food", img: "🌳", stock: 95, women: true },
  { id: "p16", name: "Soya pieces, 1 kg", district: "Mchinji", seller: "Mchinji Soya Processors", price: 3500, unit: "pack", cat: "Food", img: "🫘", stock: 180 },
  { id: "p17", name: "Likoma woven basket", district: "Likoma", seller: "Likoma Island Weavers", price: 9000, unit: "item", cat: "Crafts", img: "🧺", stock: 30, women: true },
  { id: "p18", name: "Rumphi rice, 5 kg", district: "Rumphi", seller: "Phwezi Irrigation Scheme", price: 9500, unit: "bag", cat: "Food", img: "🌾", stock: 85 },
  { id: "p19", name: "Pigeon peas, 5 kg", district: "Phalombe", seller: "Phalombe Legume Coop", price: 7000, unit: "bag", cat: "Food", img: "🫛", stock: 100 },
  { id: "p20", name: "Lilongwe solar lantern", district: "Lilongwe", seller: "Area 25 Solar Youth", price: 22000, unit: "item", cat: "Electronics", img: "🔦", stock: 40, youth: true },
  { id: "p21", name: "Chiradzulu bananas, crate", district: "Chiradzulu", seller: "Chiradzulu Fruit Growers", price: 6000, unit: "crate", cat: "Food", img: "🍌", stock: 60 },
  { id: "p22", name: "Neno forest honey, 500 ml", district: "Neno", seller: "Neno Honey Producers", price: 4800, unit: "bottle", cat: "Food", img: "🍯", stock: 45 },
  { id: "p23", name: "Nkhata Bay cassava flour, 5 kg", district: "Nkhata Bay", seller: "Chintheche Cassava Club", price: 5500, unit: "bag", cat: "Food", img: "🌿", stock: 70, women: true },
  { id: "p24", name: "Mangochi dried chambo, 1 kg", district: "Mangochi", seller: "Makanjira Fishers", price: 10500, unit: "pack", cat: "Food", img: "🐟", stock: 50 },
];

const PARTNER_PRODUCTS = [
  { id: "sav", type: "Savings account", partner: "Partner Bank A", desc: "Interest-bearing savings, no minimum balance, opened with your verified ID.", fee: "MPC earns an account-opening commission", icon: "🏦" },
  { id: "ins", type: "Funeral and hospital cover", partner: "Partner Insurer B", desc: "MWK 1,500 a month. Claims lodged at any post office.", fee: "MPC earns a commission per policy and claim", icon: "🛡️" },
  { id: "bond", type: "Government bond (retail)", partner: "Partner Asset Manager C", desc: "Buy Treasury notes from MWK 10,000 through the wallet.", fee: "MPC earns a 0.5 to 1% distribution fee", icon: "📈" },
  { id: "unit", type: "Money market unit trust", partner: "Partner Asset Manager C", desc: "Daily liquidity, top up from MWK 2,000.", fee: "MPC earns a distribution fee on assets", icon: "💹" },
  { id: "pen", type: "Micro-pension", partner: "Partner Pension Fund D", desc: "Save for retirement from MWK 1,000 a month, for informal workers.", fee: "MPC earns a distribution fee", icon: "🧓" },
];

const GOV_SERVICES = [
  { id: "id", name: "National ID and Nzika wallet help", agency: "National Registration Bureau", fee: 2500, days: 7, icon: "🪪", note: "Lost-card replacement request, Nzika wallet setup, replacement card delivered by post." },
  { id: "pp", name: "Passport application", agency: "Department of Immigration", fee: 90000, days: 21, icon: "🛂", note: "Online application help, payment and document scans. Passport delivered securely to your district office." },
  { id: "dl", name: "Driving licence renewal", agency: "Directorate of Road Traffic and Safety Services", fee: 25000, days: 10, icon: "🚗", note: "Renewal application, road tax and fitness fees; licence card delivered by post." },
  { id: "biz", name: "Business name registration", agency: "Registrar General", fee: 15000, days: 5, icon: "🏪", note: "Registration and TPIN with Malawi Revenue Authority." },
  { id: "birth", name: "Birth certificate", agency: "NRB civil registration", fee: 3000, days: 10, icon: "👶", note: "Application and certified copies, delivered by post." },
  { id: "land", name: "Land rates and council licences", agency: "District council", fee: 12000, days: 1, icon: "🏡", note: "Pay land rates, market and business licence fees to your council." },
  { id: "exam", name: "Exam registration and fees", agency: "Ministry of Education ODeL / TEVET", fee: 8000, days: 1, icon: "🎓", note: "Register and pay for exams; course materials and certificates delivered." },
  { id: "scash", name: "Social cash pick-up", agency: "Social Cash Transfer Programme", fee: 0, days: 0, icon: "🤝", note: "ID-verified payout to your Postal Wallet, cash-out at any post office." },
];

const HUB_STATUS = ["Live", "Live", "Live", "Pilot", "Pilot", "Planned"];
function seeded(i) { const x = Math.sin(i * 9301 + 49297) * 233280; return x - Math.floor(x); }

const HUBS = DISTRICTS.map((d, i) => {
  const r = seeded(i + 1), r2 = seeded(i + 31), r3 = seeded(i + 61);
  const status = d === "Likoma" ? "Pilot" : HUB_STATUS[Math.floor(r * HUB_STATUS.length)];
  const live = status === "Live";
  const pilot = status === "Pilot";
  return {
    district: d,
    region: Object.keys(REGIONS).find((k) => REGIONS[k].includes(d)),
    status,
    backhaul: d === "Likoma" ? "Satellite" : (r2 > 0.2 ? "ESCOM/OFC fibre" : "Wireless relay on ESCOM pole"),
    mbps: d === "Likoma" ? 100 : (live ? 500 : pilot ? 200 : 0),
    villageNetworks: live ? 6 + Math.floor(r3 * 14) : pilot ? 1 + Math.floor(r3 * 5) : 0,
    wifiUsersToday: live ? 180 + Math.floor(r * 600) : pilot ? 40 + Math.floor(r * 150) : 0,
    learningSeats: live ? 20 : pilot ? 10 : 0,
    govTxMonth: live ? 2500 + Math.floor(r2 * 4000) : pilot ? 400 + Math.floor(r2 * 1200) : 0,
    walletPct: live ? 9 + Math.round(r3 * 9) : pilot ? 3 + Math.round(r3 * 5) : 0,
    sellers: live ? 180 + Math.floor(r * 360) : pilot ? 30 + Math.floor(r * 120) : 0,
    womenYouthPct: 42 + Math.round(r2 * 18),
    jobs: live ? 40 + Math.floor(r3 * 70) : pilot ? 8 + Math.floor(r3 * 20) : 0,
    councilDigitalPct: live ? 30 + Math.round(r * 35) : pilot ? 10 + Math.round(r * 20) : 0,
  };
});

const VILLAGE_NETWORKS = [
  { name: "Chisitu Village Net", district: "Mulanje", owner: "Chisitu Cooperative", users: 340, anchor: "Health centre, 2 schools", share: "20%" },
  { name: "Euthini Connect", district: "Mzimba", owner: "Youth entrepreneur", users: 210, anchor: "Agro-dealer, school", share: "15%" },
  { name: "Dwangwa Wi-Fi", district: "Nkhotakota", owner: "Dwangwa Fishers Association", users: 420, anchor: "Fish market, clinic", share: "20%" },
  { name: "Linthipe Community Net", district: "Dedza", owner: "Area development committee", users: 160, anchor: "Secondary school", share: "25%" },
  { name: "Misuku Hills Net", district: "Chitipa", owner: "Misuku Coffee Coop", users: 120, anchor: "Coffee washing station", share: "20%" },
  { name: "Area 25 Mesh", district: "Lilongwe", owner: "Area 25 Solar Youth", users: 890, anchor: "Market, 3 schools", share: "15%" },
];

const WIFI_PLANS = [
  { id: "w1", name: "1 hour", price: 200 }, { id: "w2", name: "1 day (1 GB)", price: 600 },
  { id: "w3", name: "1 week (5 GB)", price: 2500 }, { id: "w4", name: "1 month (20 GB)", price: 8000 },
];

const ORDER_STEPS = [
  "Buyer places order in app, web, USSD or at a counter",
  "Payment held in escrow from the Postal Wallet",
  "Seller notified by SMS and drops goods at the post office",
  "Postal staff quality-check and label the parcel",
  "Courier moves the parcel between district hubs",
  "Parcel arrives at the buyer's post office or doorstep",
  "Buyer confirms delivery with a one-time code",
  "Escrow released to the seller's wallet, cash-out at any post office",
];

const PARCEL_STEPS = ["Accepted at counter", "Sorted at district hub", "In transit", "Arrived at destination hub", "Out for delivery", "Delivered"];

const SEED_PARCELS = [
  { id: "MW482100731", from: "Mulanje", to: "Lilongwe", type: "Marketplace order", weight: 2, step: 4, created: "2026-12-07" },
  { id: "MW482100755", from: "Blantyre", to: "Mzuzu (Mzimba)", type: "Document (passport)", weight: 0.3, step: 2, created: "2026-12-09" },
  { id: "MW482100802", from: "Lilongwe", to: "Karonga", type: "Medicine (health programme)", weight: 5, step: 5, created: "2026-12-05" },
  { id: "RR120944581MW", from: "Johannesburg (ZA)", to: "Zomba", type: "Cross-border parcel", weight: 3.5, step: 3, created: "2026-12-02" },
];
