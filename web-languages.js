// Web hub addition (14 Dec 2026): AI language detector by region and district, page #/languages.
// Uses the shared National → Region → District filter (GEO, dpGeo) and languages.js. Nothing existing is replaced.

(function () {
  const css = `.lbar{display:flex;height:14px;border-radius:7px;overflow:hidden;background:#eee;min-width:120px}.lbar span{display:block;height:100%}
.llegend{display:flex;flex-wrap:wrap;gap:6px 14px;margin:8px 0;font-size:.85rem}.llegend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:middle}
.ldet textarea{width:100%;min-height:80px;font:inherit;padding:10px;border-radius:10px;border:1px solid #ccc;box-sizing:border-box}
.lprob{display:grid;grid-template-columns:150px 1fr 52px;gap:6px 10px;align-items:center;font-size:.9rem;margin-top:10px}.lprob .pb{height:10px;border-radius:5px;background:#eee;overflow:hidden}.lprob .pb span{display:block;height:100%}
.lres{border-left:4px solid #c0392b;padding:8px 12px;background:#fdf2f0;border-radius:6px;margin-top:10px}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  // Nav link after Insights (addition)
  const ins = document.querySelector('nav a[href="#/insights"]');
  if (ins && !document.querySelector('nav a[href="#/languages"]')) ins.insertAdjacentHTML("afterend", '<a href="#/languages">Languages</a>');
})();

let langText = "";
const geoF = () => (typeof dpGeo !== "undefined" ? dpGeo : {});
function langResult(text, f) {
  const r = LANGDET.detect(text, f); if (!r) return `<p class="small muted">Type or paste a message, or pick a sample, to detect its language.</p>`;
  const L = (k) => LANGS[k].name;
  return `<div class="lres"><b>Detected: ${L(r.top.code)}</b> · ${Math.round(r.top.p * 100)}% · <span class="small">${r.conf} confidence</span> · <span class="small muted">${r.words} words</span>
    <div class="small">Most spoken here: ${L(r.local)} · Suggested interface: <b>${r.suggest.ui === "ny" ? "Chichewa" : "English"}</b> (${r.suggest.note})</div>
    ${r.suggest.ui !== (typeof I18N !== "undefined" ? I18N.lang : "en") ? `<button class="btn small" data-langui="${r.suggest.ui}" style="margin-top:6px">Switch interface to ${r.suggest.ui === "ny" ? "Chichewa" : "English"}</button>` : ""}</div>
    <div class="lprob">${r.ranked.map((x) => `<span>${L(x.code)}</span><span class="pb"><span style="width:${Math.max(1, Math.round(x.p * 100))}%;background:${LANG_COLORS[x.code]}"></span></span><span class="r">${Math.round(x.p * 100)}%</span>`).join("")}</div>
    <p class="small muted">How it decides: the words and letter patterns give a text score for each language (text only: ${r.ranked.slice(0, 2).map((x) => L(x.code) + " " + Math.round(x.text * 100) + "%").join(", ")}). That score is combined with the language mix of ${esc(GEO.label(f))}, so short or shared words such as "katundu" lean towards the local language.</p>`;
}

views.languages = () => {
  const f = geoF(); const m = LANGMAP.mix(f); const lvl = GEO.level(f);
  const row = (name, ff, link) => { const x = LANGMAP.mix(ff); return `<tr><td>${link ? `<button class="link" data-geoset='${JSON.stringify(link)}'>${esc(name)}</button>` : esc(name)}</td><td>${LANGMAP.bar(x.rows)}</td><td><b>${LANGS[x.top].name}</b> ${x.rows[0][1]}%</td><td>${x.rows[1] && x.rows[1][0] !== "oth" ? LANGS[x.rows[1][0]].name + " " + x.rows[1][1] + "%" : "–"}</td><td class="r">${Math.round(x.pop).toLocaleString()}k</td><td>${LANGMAP.suggest(x.top).ui === "ny" ? "Chichewa" : "English"}${LANGS[x.top].ui ? "" : ` <span class="small muted">(${LANGS[x.top].name} planned)</span>`}</td></tr>`; };
  let body;
  if (f.district) body = row(f.district, { district: f.district });
  else if (f.region) body = REGIONS[f.region].map((d) => row(d, { district: d }, { region: f.region, district: d })).join("");
  else body = Object.entries(REGIONS).map(([r, ds]) => `<tr class="geo-region"><td colspan="6"><button class="link" data-geoset='${JSON.stringify({ region: r })}'><b>${r} Region</b></button></td></tr>` + row(r + " Region total", { region: r }) + ds.map((d) => row("↳ " + d, { district: d }, { region: r, district: d })).join("")).join("");
  return `
  <h1>AI language detector</h1>
  <p class="lead">Finds the language people are most likely to use in each region and district, and detects the language of a typed message. Post offices, the chatbot, SMS notices and the help desk can then answer in a language people understand, and MPC can plan which interface language to add next.</p>
  ${GEO.bar("geoLang", f)}
  <div class="grid four kpis">
    ${kpi("Most spoken", LANGS[m.top].name, m.rows[0][1] + "% first language in " + esc(GEO.label(f)))}
    ${kpi("Languages", m.count, "with at least 1% of people")}
    ${kpi("People covered", Math.round(m.pop).toLocaleString() + "k", lvl + " level")}
    ${kpi("Interface", LANGMAP.suggest(m.top).ui === "ny" ? "Chichewa" : "English", LANGS[m.top].ui ? "matches the local language" : LANGS[m.top].name + " planned; Chichewa or English meanwhile")}
  </div>
  <div class="grid two">
    <div class="card"><h3>Language mix: ${esc(GEO.label(f))}</h3>${LANGMAP.bar(m.rows)}${LANGMAP.legend(m.rows)}
      <p class="small muted">Indicative first-language estimates for the prototype, weighted by district population. Replace with the NSO 2018 census tables before use.</p></div>
    <div class="card ldet"><h3>🤖 Detect the language of a message</h3>
      <form id="langDet"><textarea name="t" placeholder="Type a message in any Malawian language or English">${esc(langText)}</textarea></form>
      <div class="row" style="margin-top:6px">${Object.keys(LANGDET.SAMPLES).map((k) => `<button class="btn small" data-langsample="${k}">Sample: ${LANGS[k].name}</button>`).join("")}</div>
      <div id="langOut">${langResult(langText, f)}</div>
      <p class="small muted">Text detection covers ${LANGDET.covered.map((k) => LANGS[k].name).join(", ")}. Chilomwe, Chitonga, Chinyakyusa and Chilambya are in the district mix and are added to the detector once sample texts are collected.</p></div>
  </div>
  <h2 class="section-title">${lvl === "National" ? "By region and district" : lvl === "Region" ? "Districts in the " + esc(f.region) + " Region" : "District"}</h2>
  <div class="table-wrap"><table><thead><tr><th>Area</th><th>Language mix</th><th>Most spoken</th><th>Second</th><th class="r">People</th><th>Interface to offer</th></tr></thead><tbody>${body}</tbody></table></div>
  <div class="card" style="margin-top:14px"><h3>How the detector is used</h3><ul class="small">
    <li>Counter and agent apps open in the language most spoken in the post office's district, with one tap to change.</li>
    <li>The help chat and SMS parcel notices answer in the language the customer writes in, where that language is available.</li>
    <li>District language mix guides which interface language to add next (Chitumbuka for the Northern Region, Chiyao and Chilomwe for the Southern Region).</li>
    <li>Model: naive Bayes on words and letter patterns, with the district language mix as prior. A live system retrains on consented, anonymised messages per district.</li></ul></div>`;
};

(function () {
  const prev = typeof extraBind === "function" ? extraBind : () => {};
  extraBind = function (route, app) {
    prev(route, app);
    if (route !== "languages") return;
    const set = (g) => { if (typeof dpSetGeo === "function") dpSetGeo(g); };
    GEO.wire(app, "geoLang", geoF, set, render);
    const ta = app.querySelector("#langDet textarea"), out = app.querySelector("#langOut");
    if (ta) { ta.addEventListener("input", () => { langText = ta.value; out.innerHTML = langResult(langText, geoF()); }); }
    app.querySelectorAll("[data-langsample]").forEach((b) => b.addEventListener("click", () => { langText = LANGDET.SAMPLES[b.dataset.langsample]; ta.value = langText; out.innerHTML = langResult(langText, geoF()); }));
    if (out) out.addEventListener("click", (e) => { const u = e.target.closest("[data-langui]"); if (u && typeof I18N !== "undefined") { I18N.set(u.dataset.langui); out.innerHTML = langResult(langText, geoF()); } });
  };
})();
