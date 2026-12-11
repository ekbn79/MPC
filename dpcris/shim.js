// Minimal host for the shared DPCRIS screens (web-dpcris.js) outside the MPC hub.
const $ = (sel, el = document) => el.querySelector(sel);
const esc = dpEsc;
const views = {};
function kpi(label, value, sub) { return `<div class="card kpi"><span class="muted small">${label}</span><b>${value}</b><span class="small muted">${sub}</span></div>`; }
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2800); }
// Base consumer tracking page; web-dpcris.js adds the identity-gated parcel view to it.
views.track = (param) => `<form class="card" id="trackAny"><div class="row"><input name="q" placeholder="Parcel ID, e.g. MW482100731 or LKX482101444" value="${esc(param ? decodeURIComponent(param) : "")}" style="flex:1;margin:0"><button class="btn primary">Track</button></div></form>
  ${param && !DP.find(decodeURIComponent(param)) ? `<div class="card warn">No parcel ${esc(decodeURIComponent(param))}.</div>` : ""}<h2 class="section-title">All orders</h2>`;
function extraBind(route, app) {
  const f = $("#trackAny", app); if (f) f.addEventListener("submit", (e) => { e.preventDefault(); location.hash = "#/consumer/" + encodeURIComponent(new FormData(f).get("q").trim().toUpperCase()); });
}
