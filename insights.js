// Forex widget data and predictive demand analysis, shared by the web system and the wallet app.
// Rates are INDICATIVE samples (MWK per unit, around the Reserve Bank of Malawi official USD rate);
// a live system would read them from the RBM or partner-bank feed. Sales history is mock data.

const FX_ASOF = "11 Dec 2026, 09:00 (indicative)";
const FX_RATES = [
  // code, name, flag, MWK per 1 unit (mid), change % vs yesterday
  ["USD", "US dollar", "🇺🇸", 1751.0, 0.0],
  ["EUR", "Euro", "🇪🇺", 2032.5, 0.3],
  ["GBP", "British pound", "🇬🇧", 2338.2, -0.2],
  ["ZAR", "South African rand", "🇿🇦", 97.6, 0.6],
  ["ZMW", "Zambian kwacha", "🇿🇲", 66.1, -0.4],
  ["TZS", "Tanzanian shilling", "🇹🇿", 0.68, 0.1],
  ["MZN", "Mozambican metical", "🇲🇿", 27.4, 0.0],
  ["KES", "Kenyan shilling", "🇰🇪", 13.55, 0.2],
  ["CNY", "Chinese yuan", "🇨🇳", 243.9, -0.1],
  ["INR", "Indian rupee", "🇮🇳", 20.4, 0.1],
  ["AED", "UAE dirham", "🇦🇪", 476.8, 0.0],
];
const FX_SPREAD = 0.015; // buy/sell margin either side of mid

function fxConvert(amount, from, to) {
  const r = (c) => (c === "MWK" ? 1 : FX_RATES.find((x) => x[0] === c)[3]);
  return (amount * r(from)) / r(to);
}
function fxFmt(n) { return n >= 100 ? Math.round(n).toLocaleString("en-US") : n >= 1 ? n.toFixed(2) : n.toFixed(4); }

// ---------- Predictive demand analysis ----------
// 12 weeks of history per item, a least-squares trend, and a 4-week forecast.
// Items are classed High demand (strong growth or volume) or Low demand (falling sales).

const DEMAND_SERVICES = [
  { id: "s-parcel", name: "Parcel delivery (domestic)", kind: "Service", base: 3200, trend: 0.05, season: 0.35 },
  { id: "s-xb", name: "Cross-border parcels (UPU)", kind: "Service", base: 640, trend: 0.03, season: 0.3 },
  { id: "s-escom", name: "ESCOM token sales", kind: "Service", base: 5400, trend: 0.02, season: 0.05 },
  { id: "s-water", name: "Water bill payments", kind: "Service", base: 2100, trend: 0.01, season: 0.0 },
  { id: "s-pass", name: "Passport applications", kind: "Service", base: 260, trend: 0.04, season: 0.15 },
  { id: "s-id", name: "National ID replacements", kind: "Service", base: 410, trend: -0.02, season: 0.0 },
  { id: "s-wifi", name: "Wi-Fi vouchers", kind: "Service", base: 1900, trend: 0.06, season: -0.1 },
  { id: "s-learn", name: "Learning centre seats", kind: "Service", base: 380, trend: 0.08, season: -0.35 },
  { id: "s-letter", name: "Letters and P.O. Box rentals", kind: "Service", base: 900, trend: -0.05, season: 0.1 },
  { id: "s-money", name: "Money orders", kind: "Service", base: 300, trend: -0.06, season: 0.2 },
];

const DEMAND = (() => {
  const seed = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296); };
  // Festive weeks (the last 3 of 12) lift food, crafts and parcels.
  const items = [
    ...(typeof PRODUCTS !== "undefined" ? PRODUCTS : []).map((p) => {
      const r = seed(p.id); const t = (r() - 0.45) * 0.12;
      const festive = /Crafts|Clothing/.test(p.cat) || /honey|macadamia|tea|coffee|chambo|rice/i.test(p.name) ? 0.3 + r() * 0.3 : r() * 0.15 - 0.05;
      return { id: p.id, name: p.name, kind: "Product", district: p.district, img: p.img, base: 20 + Math.round(r() * 160), trend: t, season: festive, price: p.price };
    }),
    ...DEMAND_SERVICES,
  ];
  const WEEKS = 12, AHEAD = 4;
  const series = (it) => { const r = seed(it.id + "s"); const out = []; for (let w = 0; w < WEEKS; w++) { const fest = w >= WEEKS - 3 ? it.season : 0; out.push(Math.max(0, Math.round(it.base * (1 + it.trend * w) * (1 + fest) * (0.9 + r() * 0.2)))); } return out; };
  const fit = (y) => { const n = y.length, mx = (n - 1) / 2, my = y.reduce((a, b) => a + b, 0) / n; let num = 0, den = 0; y.forEach((v, i) => { num += (i - mx) * (v - my); den += (i - mx) ** 2; }); const b = num / den; return { a: my - b * mx, b }; };
  const rows = items.map((it) => {
    const h = series(it); const { a, b } = fit(h);
    const last4 = h.slice(-4).reduce((x, y) => x + y, 0), prev4 = h.slice(-8, -4).reduce((x, y) => x + y, 0);
    const fc = Array.from({ length: AHEAD }, (_, k) => Math.max(0, Math.round(a + b * (WEEKS + k))));
    const growth = prev4 ? (last4 - prev4) / prev4 : 0;
    const slopePct = h.reduce((x, y) => x + y, 0) ? (b / (h.reduce((x, y) => x + y, 0) / WEEKS)) : 0;
    const resid = Math.sqrt(h.reduce((s, v, i) => s + (v - (a + b * i)) ** 2, 0) / WEEKS);
    const conf = Math.max(50, Math.min(95, Math.round(100 - (resid / (last4 / 4 || 1)) * 100)));
    return { ...it, hist: h, fc, growth, slopePct, conf, next4: fc.reduce((x, y) => x + y, 0), last4 };
  });
  const cls = (r) => (r.growth >= 0.15 || r.slopePct >= 0.04 ? "High" : r.growth <= -0.05 || r.slopePct <= -0.02 ? "Low" : "Steady");
  rows.forEach((r) => { r.demand = cls(r); r.advice = r.demand === "High" ? (r.kind === "Product" ? "Restock and feature it; ask the seller to raise stock before the festive peak." : "Add counter staff and courier capacity.") : r.demand === "Low" ? (r.kind === "Product" ? "Run a promotion, bundle it, or list it in more districts." : "Promote in the app or move staff to busier services.") : "Keep current stock and staffing."; });
  return {
    rows, WEEKS, AHEAD,
    high: (kind) => rows.filter((r) => r.demand === "High" && (!kind || r.kind === kind)).sort((x, y) => y.growth - x.growth),
    low: (kind) => rows.filter((r) => r.demand === "Low" && (!kind || r.kind === kind)).sort((x, y) => x.growth - y.growth),
    byDistrict: (d) => rows.filter((r) => r.district === d),
  };
})();

function sparkSvg(hist, fc, w = 120, h = 32) {
  const all = [...hist, ...fc], max = Math.max(...all, 1), n = all.length - 1;
  const pt = (v, i) => `${((i / n) * w).toFixed(1)},${(h - 2 - (v / max) * (h - 4)).toFixed(1)}`;
  const H = hist.map(pt).join(" "), F = [hist[hist.length - 1], ...fc].map((v, i) => pt(v, i + hist.length - 1)).join(" ");
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="spark" aria-hidden="true"><polyline points="${H}" fill="none" stroke="currentColor" stroke-width="1.8"/><polyline points="${F}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3 3" opacity=".6"/></svg>`;
}
