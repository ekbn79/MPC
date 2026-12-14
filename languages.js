// AI language detector by region and district (added 14 Dec 2026). Shared by the web hub and the MPS Wallet app.
// 1) LANG_MIX: indicative first-language mix per district, rolled up to region and national level by population.
//    These are planning estimates for the prototype, not census figures: replace with the NSO 2018 census tables before use.
// 2) LANGDET: a small naive Bayes text classifier (word and character-trigram features) trained on sample phrases,
//    combined with the district's language mix as the prior. So the same short text can lean Chitumbuka in Rumphi and Chichewa in Dedza.

const LANGS = {
  ny: { name: "Chichewa", ui: true, flag: "🇲🇼" },
  tum: { name: "Chitumbuka", ui: false },
  yao: { name: "Chiyao", ui: false },
  lom: { name: "Chilomwe", ui: false },
  seh: { name: "Chisena", ui: false },
  tog: { name: "Chitonga", ui: false },
  ngo: { name: "Chingoni", ui: false },
  nyk: { name: "Chinyakyusa / Chingonde", ui: false },
  lmb: { name: "Chilambya", ui: false },
  en: { name: "English", ui: true },
  oth: { name: "Other languages", ui: false },
};
const LANG_COLORS = { ny: "#c0392b", tum: "#2471a3", yao: "#239b56", lom: "#b7950b", seh: "#8e44ad", tog: "#17a589", ngo: "#ca6f1e", nyk: "#5d6d7e", lmb: "#a04000", en: "#1b2631", oth: "#aab7b8" };

// District population (thousands, approximate 2018 census, cities included in their district) and first-language mix (%).
const LANG_MIX = {
  Chitipa: [234, { lmb: 40, tum: 35, ny: 5, oth: 20 }],
  Karonga: [365, { nyk: 45, tum: 45, ny: 5, oth: 5 }],
  Likoma: [14, { ny: 85, tog: 5, oth: 10 }],
  Mzimba: [1161, { tum: 88, ngo: 4, ny: 6, oth: 2 }],
  "Nkhata Bay": [285, { tog: 60, tum: 33, ny: 5, oth: 2 }],
  Rumphi: [229, { tum: 94, ny: 4, oth: 2 }],
  Dedza: [830, { ny: 95, ngo: 2, oth: 3 }],
  Dowa: [773, { ny: 96, oth: 4 }],
  Kasungu: [842, { ny: 85, tum: 10, oth: 5 }],
  Lilongwe: [2626, { ny: 88, tum: 4, yao: 2, lom: 2, oth: 4 }],
  Mchinji: [602, { ny: 95, oth: 5 }],
  Nkhotakota: [393, { ny: 84, tog: 6, tum: 5, yao: 3, oth: 2 }],
  Ntcheu: [659, { ny: 85, ngo: 10, oth: 5 }],
  Ntchisi: [317, { ny: 97, oth: 3 }],
  Salima: [478, { ny: 82, yao: 14, oth: 4 }],
  Balaka: [438, { ny: 55, yao: 35, lom: 5, oth: 5 }],
  Blantyre: [1252, { ny: 60, lom: 18, yao: 8, seh: 6, oth: 8 }],
  Chikwawa: [564, { seh: 50, ny: 45, oth: 5 }],
  Chiradzulu: [356, { lom: 45, ny: 28, yao: 25, oth: 2 }],
  Machinga: [735, { yao: 70, ny: 18, lom: 10, oth: 2 }],
  Mangochi: [1148, { yao: 75, ny: 22, oth: 3 }],
  Mulanje: [684, { lom: 65, ny: 25, yao: 8, oth: 2 }],
  Mwanza: [131, { ny: 75, seh: 20, oth: 5 }],
  Neno: [138, { ny: 85, ngo: 8, seh: 5, oth: 2 }],
  Nsanje: [299, { seh: 75, ny: 22, oth: 3 }],
  Phalombe: [429, { lom: 70, ny: 22, yao: 6, oth: 2 }],
  Thyolo: [721, { lom: 60, ny: 35, yao: 3, oth: 2 }],
  Zomba: [851, { yao: 40, ny: 35, lom: 22, oth: 3 }],
};

const LANGMAP = {
  districts(f) { f = f || {}; if (f.district) return [f.district]; if (f.region) return REGIONS[f.region].slice(); return DISTRICTS.slice(); },
  // Population-weighted mix for a filter {region, district}; returns [[code, pct], ...] sorted, plus people (thousands)
  mix(f) {
    const ds = LANGMAP.districts(f); let pop = 0; const acc = {};
    ds.forEach((d) => { const [p, m] = LANG_MIX[d]; pop += p; Object.entries(m).forEach(([k, v]) => { acc[k] = (acc[k] || 0) + (p * v) / 100; }); });
    const rows = Object.entries(acc).map(([k, v]) => [k, Math.round((1000 * v) / pop) / 10]).sort((a, b) => (a[0] === "oth") - (b[0] === "oth") || b[1] - a[1]);
    return { rows, pop, top: rows[0][0], count: rows.filter(([k, v]) => k !== "oth" && v >= 1).length };
  },
  prior(f) { const m = LANGMAP.mix(f).rows; const p = {}; m.forEach(([k, v]) => { if (k !== "oth") p[k] = v / 100; }); return p; },
  // Interface suggestion: show the local language if the app has it, else Chichewa (national language) or English
  suggest(code) { if (code === "en") return { ui: "en", note: "English interface" }; if (LANGS[code] && LANGS[code].ui) return { ui: code, note: LANGS[code].name + " interface is available" }; return { ui: "ny", note: (LANGS[code] ? LANGS[code].name : "This language") + " interface is planned; Chichewa or English meanwhile" }; },
  bar(rows) { return `<div class="lbar">${rows.filter(([, v]) => v > 0).map(([k, v]) => `<span style="width:${v}%;background:${LANG_COLORS[k]}" title="${LANGS[k].name} ${v}%"></span>`).join("")}</div>`; },
  legend(rows, n) { return `<div class="llegend">${rows.slice(0, n || rows.length).map(([k, v]) => `<span><i style="background:${LANG_COLORS[k]}"></i>${LANGS[k].name} <b>${v}%</b></span>`).join("")}</div>`; },
};

// ---------- Text detector ----------
// Sample phrases per language (prototype training set). A live system trains on consented SMS, chatbot and counter
// transcripts collected per district and reviewed by language experts at the University of Malawi.
const LANG_TRAIN = {
  en: "hello how are you I want to send a parcel to my sister where is my parcel please help me thank you very much the money is in my wallet when will it arrive I need to pay my bill today good morning my order has not been delivered yet can I collect it at the post office",
  ny: "moni muli bwanji ndili bwino zikomo kwambiri ndikufuna kutumiza phukusi kwa mlongo wanga kodi phukusi langa lili kuti chonde ndithandizeni ndalama zili mchikwama changa lifika liti ndikufuna kulipira bilu lero mwadzuka bwanji oda yanga sinafike ndingalitenge ku positi ofesi inu ine iwo chiyani tsopano mawa sindikudziwa",
  tum: "muli makora ndili makora yewo chomene nkhukhumba kutuma katundu kwa mzichi wane kasi phukusi lane lili nkhu mundovwire ndalama zili mu chikwama chane lifikenge zuwa nili nkhukhumba kulipira lero mwawuka uli oda yane yindafike yayi kasi ningalitora ku positi ofesi imwe ine iwo nchivichi sono namachero nkhumanya yayi kweni chifukwa mbwenu enya",
  yao: "ana mwalamuka uli nalamuka chenene mnope ngusaka kutuma katundu kwa mlongo wangu ana katundu jwangu ali kwapi ngusaka kulipila lelo sambano ŵandu ŵajinji nambo ligongo chichi chilambo jwele ŵele nganinyiche ngaŵa nguno mpaka kosi kwende jemanja uwe",
  seh: "mwadzuka tani ndadzuka ndatenda kakamwe ndisafuna kutumiza katundu kuna mwanakazi wanga imwe muli tani ndiri bwino mbwenye pontho tenepo ninga pidakwanisa nyumba yanga ndisafuna kulipa lero katundu wanga ali kupi mudzandiphedza mwana kudya iwo ife",
};
const LANGDET_STRENGTH = 1.8;
const LANGDET = (() => {
  const toks = (s) => (s.toLowerCase().normalize("NFC").match(/[a-zŵ']+/g) || []);
  const grams = (w) => { const x = "_" + w + "_"; const g = []; for (let i = 0; i < x.length - 2; i++) g.push(x.slice(i, i + 3)); return g; };
  const model = {};
  Object.entries(LANG_TRAIN).forEach(([k, txt]) => {
    const w = {}, g = {}; let nw = 0, ng = 0;
    toks(txt).forEach((t) => { w[t] = (w[t] || 0) + 1; nw++; grams(t).forEach((q) => { g[q] = (g[q] || 0) + 1; ng++; }); });
    model[k] = { w, g, nw, ng };
  });
  const V = 4000;
  function scores(text) {
    const ts = toks(text); const out = {};
    Object.entries(model).forEach(([k, m]) => {
      let s = 0, nf = 0;
      ts.forEach((t) => { s += 2 * Math.log(((m.w[t] || 0) + 0.1) / (m.nw + 0.1 * V)); nf += 2; grams(t).forEach((q) => { s += Math.log(((m.g[q] || 0) + 0.5) / (m.ng + 0.5 * V)); nf++; }); });
      // Average evidence per feature, scaled by text length: short texts lean on the place prior, long texts on the words
      out[k] = (s / Math.max(nf, 1)) * LANGDET_STRENGTH * Math.min(ts.length, 12);
    });
    return { out, n: ts.length };
  }
  // f = place filter; returns ranked [{code, p}] combining text likelihood with the area's language mix
  function detect(text, f) {
    const { out, n } = scores(text || ""); if (!n) return null;
    const prior = LANGMAP.prior(f || {}); const national = LANGMAP.prior({});
    const post = {};
    Object.keys(out).forEach((k) => { const pr = k === "en" ? 0.05 : Math.max(prior[k] || 0, 0.01); post[k] = out[k] + Math.log(pr); });
    const textOnly = norm(out), withPlace = norm(post);
    const ranked = Object.keys(withPlace).map((k) => ({ code: k, p: withPlace[k], text: textOnly[k] })).sort((a, b) => b.p - a.p);
    const top = ranked[0]; const conf = top.p >= 0.8 && n >= 3 ? "High" : top.p >= 0.55 ? "Medium" : "Low"; // very short texts never count as high confidence
    return { ranked, top, conf, words: n, suggest: LANGMAP.suggest(top.code), local: Object.keys(prior).sort((a, b) => prior[b] - prior[a])[0], national };
  }
  function norm(o) { const m = Math.max(...Object.values(o)); const e = {}; let s = 0; Object.entries(o).forEach(([k, v]) => { e[k] = Math.exp(v - m); s += e[k]; }); Object.keys(e).forEach((k) => { e[k] /= s; }); return e; }
  const SAMPLES = { ny: "Moni, kodi phukusi langa lili kuti? Ndikufuna kulitenga lero.", tum: "Muli makora? Kasi phukusi lane lili nkhu? Nkhukhumba kulitora lero.", yao: "Ana mwalamuka uli? Ngusaka kutuma katundu kwa mlongo wangu.", seh: "Mwadzuka tani? Ndisafuna kutumiza katundu kuna mwanakazi wanga.", en: "Hello, where is my parcel? I want to collect it today." };
  return { detect, SAMPLES, covered: Object.keys(LANG_TRAIN) };
})();
