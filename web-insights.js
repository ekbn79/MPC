// Web system additions: forex exchange widget and predictive demand analysis.
// Loaded after web-ecom.js; wraps existing views without replacing them.

function fxWidget(compact) {
  const rows = compact ? FX_RATES.slice(0, 6) : FX_RATES;
  return `<div class="card fx">
    <div class="row between"><h3>💱 Forex rates (MWK)</h3><span class="small muted">${FX_ASOF}</span></div>
    <form class="fx-conv" id="fxConv">
      <input name="amt" type="number" min="0" step="any" value="100" aria-label="Amount">
      <select name="from" aria-label="From">${["MWK", ...FX_RATES.map((r) => r[0])].map((c) => `<option ${c === "USD" ? "selected" : ""}>${c}</option>`).join("")}</select>
      <span>→</span>
      <select name="to" aria-label="To">${["MWK", ...FX_RATES.map((r) => r[0])].map((c) => `<option ${c === "MWK" ? "selected" : ""}>${c}</option>`).join("")}</select>
      <b id="fxOut" class="fx-out"></b>
    </form>
    <div class="table-wrap"><table><thead><tr><th>Currency</th><th class="r">We buy</th><th class="r">We sell</th><th class="r">Mid</th><th class="r">Change</th></tr></thead><tbody>
      ${rows.map(([c, n, f, mid, ch]) => `<tr><td>${f} <b>${c}</b> <span class="muted small">${n}</span></td><td class="r">${fxFmt(mid * (1 - FX_SPREAD))}</td><td class="r">${fxFmt(mid * (1 + FX_SPREAD))}</td><td class="r">${fxFmt(mid)}</td><td class="r ${ch > 0 ? "pos" : ch < 0 ? "neg" : "muted"}">${ch > 0 ? "▲" : ch < 0 ? "▼" : "–"} ${Math.abs(ch).toFixed(1)}%</td></tr>`).join("")}
    </tbody></table></div>
    <p class="small muted">Indicative rates for illustration. A live system reads the Reserve Bank of Malawi and partner-bank feeds. Used for cross-border parcels, remittances and export pricing.</p>
  </div>`;
}

function demandTable(rows, limit) {
  return `<div class="table-wrap"><table><thead><tr><th>Item or service</th><th>Type</th><th class="r">Last 4 weeks</th><th>Trend and forecast</th><th class="r">Next 4 weeks</th><th class="r">Change</th><th class="r">Confidence</th><th>Suggested action</th></tr></thead><tbody>
    ${rows.slice(0, limit || rows.length).map((r) => `<tr><td>${r.img || ""} ${esc(r.name)}${r.district ? `<div class="small muted">${r.district}</div>` : ""}</td><td>${r.kind}</td><td class="r">${r.last4.toLocaleString()}</td><td class="${r.demand === "High" ? "pos" : r.demand === "Low" ? "neg" : "muted"}">${sparkSvg(r.hist, r.fc)}</td><td class="r"><b>${r.next4.toLocaleString()}</b></td><td class="r ${r.growth > 0 ? "pos" : "neg"}">${r.growth > 0 ? "+" : ""}${Math.round(r.growth * 100)}%</td><td class="r">${r.conf}%</td><td class="small">${r.advice}</td></tr>`).join("")}
  </tbody></table></div>`;
}

let insightFilter = "All";
views.insights = () => {
  const rows = DEMAND.rows.filter((r) => insightFilter === "All" || r.demand === insightFilter || r.kind === insightFilter).sort((a, b) => b.growth - a.growth);
  const hi = DEMAND.high(), lo = DEMAND.low();
  return `
  <h1>Insights: demand forecast and forex</h1>
  <p class="lead">Predictive analysis of what is selling high or low across the 28 district shops and MPC services, using 12 weeks of sales and a trend model with a 4-week forecast. It flags the festive-season lift and suggests what to restock, promote or staff.</p>
  <div class="grid four kpis">
    ${kpi("High demand", hi.length, "items and services rising")}
    ${kpi("Low demand", lo.length, "falling; promote or bundle")}
    ${kpi("Top riser", esc(hi[0] ? hi[0].name : "-"), hi[0] ? "+" + Math.round(hi[0].growth * 100) + "% in 4 weeks" : "")}
    ${kpi("Biggest faller", esc(lo[0] ? lo[0].name : "-"), lo[0] ? Math.round(lo[0].growth * 100) + "% in 4 weeks" : "")}
  </div>
  <div class="row" style="margin-bottom:10px">${["All", "High", "Low", "Steady", "Product", "Service"].map((f) => `<button class="btn small ${insightFilter === f ? "primary" : ""}" data-ifilter="${f}">${f === "All" ? "Everything" : f === "Product" ? "Products" : f === "Service" ? "Services" : f + " demand"}</button>`).join("")}<button class="btn small" data-export="demand-csv">Export forecast (CSV)</button></div>
  ${demandTable(rows)}
  <p class="small muted">Solid line: last 12 weeks. Dashed line: forecast. Confidence falls when weekly sales swing a lot. Sample data; in production the model retrains weekly on real orders and counter transactions.</p>
  <h2 class="section-title">Forex</h2>
  ${fxWidget(false)}`;
};

const baseHome = views.home;
views.home = () => baseHome() + `<h2 class="section-title">Today's rates and what's selling</h2><div class="grid two">${fxWidget(true)}<div class="card"><h3>📈 Selling high</h3>${miniList(DEMAND.high().slice(0, 4))}<h3 style="margin-top:14px">📉 Selling low</h3>${miniList(DEMAND.low().slice(0, 3))}<a class="btn small" href="#/insights">Full forecast</a></div></div>`;

function miniList(rows) {
  return `<ul class="mini">${rows.map((r) => `<li><span>${r.img || "🛎️"} ${esc(r.name)}</span><span class="${r.growth > 0 ? "pos" : "neg"}">${sparkSvg(r.hist, r.fc, 80, 22)} ${r.growth > 0 ? "+" : ""}${Math.round(r.growth * 100)}%</span></li>`).join("")}</ul>`;
}

const baseWallet = views.wallet;
views.wallet = () => baseWallet() + `<h2 class="section-title">Forex</h2>${fxWidget(false)}`;

const baseAdmin2 = views.admin;
views.admin = () => {
  const html = baseAdmin2();
  const block = `<h2 class="section-title">Predictive demand (next 4 weeks)</h2>
  <div class="grid two"><div class="card"><h3>📈 Selling high</h3>${miniList(DEMAND.high().slice(0, 6))}</div><div class="card"><h3>📉 Selling low</h3>${miniList(DEMAND.low().slice(0, 6))}</div></div>
  <p><a class="btn small" href="#/insights">Open the full forecast</a></p>`;
  return html.replace('<h2 class="section-title">Orders awaiting action</h2>', block + '<h2 class="section-title">Orders awaiting action</h2>');
};

const baseSeller = views.seller;
views.seller = () => baseSeller() + `<h2 class="section-title">What buyers want next</h2><p class="muted">Forecast for the next 4 weeks across all district shops. Use it to choose what to stock and list.</p>${demandTable(DEMAND.high("Product"), 6)}`;

const baseMarket2 = views.market;
views.market = (p) => {
  const d = p ? decodeURIComponent(p) : S.district;
  const hot = DEMAND.byDistrict(d).filter((r) => r.demand === "High");
  const html = baseMarket2(p);
  const strip = `<div class="trend-strip">🔥 Trending ${hot.length ? "in " + esc(d) : "nationally"}: ${(hot.length ? hot : DEMAND.high("Product").slice(0, 4)).map((r) => `<span class="chip">${r.img} ${esc(r.name)} <b class="pos">+${Math.round(r.growth * 100)}%</b></span>`).join("")}</div>`;
  return html.replace('<p class="muted small">Signature product', strip + '<p class="muted small">Signature product');
};

const prevExtraBind = extraBind;
extraBind = function (route, app) {
  prevExtraBind(route, app);
  const fx = $("#fxConv", app);
  if (fx) { const upd = () => { const fd = new FormData(fx); const v = fxConvert(+fd.get("amt") || 0, fd.get("from"), fd.get("to")); $("#fxOut", app).textContent = `${fxFmt(v)} ${fd.get("to")}`; }; fx.addEventListener("input", upd); fx.addEventListener("submit", (e) => e.preventDefault()); upd(); }
  app.querySelectorAll("[data-ifilter]").forEach((b) => b.addEventListener("click", () => { insightFilter = b.dataset.ifilter; render(); }));
  const ex = app.querySelector('[data-export="demand-csv"]');
  if (ex) ex.addEventListener("click", () => downloadFile("mps-demand-forecast.csv", toCSV([["item", "type", "district", "last_4_weeks", "forecast_next_4_weeks", "change_pct", "demand", "confidence_pct", "action"], ...DEMAND.rows.map((r) => [r.name, r.kind, r.district || "", r.last4, r.next4, Math.round(r.growth * 100), r.demand, r.conf, r.advice])]), "text/csv"));
};
