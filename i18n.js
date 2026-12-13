/* English / Chichewa switch. Translates interface text as screens render, without changing the screens' code.
   Data values (IDs, codes, names, amounts) are left as they are. The choice is remembered on this device.
   Dictionary: window.NY_DICT (exact phrases) and window.NY_PATTERNS ([regex, replacement]). */
"use strict";
(() => {
  const KEY = (document.currentScript && document.currentScript.dataset.key) || "mpc-lang";
  const D = window.NY_DICT || {};
  const P = (window.NY_PATTERNS || []).map(([r, f]) => [new RegExp(r), f]);
  const ds = (document.currentScript && document.currentScript.dataset) || {};
  const pos = ds.pos || "bottom-left", mpos = ds.posMobile || pos; // data-pos-mobile: placement on phone-size screens
  const narrow = window.matchMedia ? window.matchMedia("(max-width: 599px)") : { matches: false };
  let lang = localStorage.getItem(KEY) || "en";
  const orig = new WeakMap(), shown = new WeakMap();
  const norm = (s) => s.replace(/\s+/g, " ").trim();

  function core(t) {
    if (D[t]) return D[t];
    const m = t.match(/^([^A-Za-z]*?)([A-Za-z][\s\S]*?)([\s:*.,·()]*)$/);
    if (m && D[m[2]]) return m[1] + D[m[2]] + m[3];
    for (const [r, f] of P) { const x = t.match(r); if (x) return typeof f === "function" ? f(x, tr) : t.replace(r, f); }
    return null;
  }
  function tr(raw) {
    const t = norm(raw); if (!t || !/[A-Za-z]{2}/.test(t)) return null;
    let r = core(t);
    if (r == null && t.includes(" · ")) { let ch = false; const parts = t.split(" · ").map((s) => { const y = core(s); if (y != null) ch = true; return y == null ? s : y; }); if (ch) r = parts.join(" · "); }
    if (r == null) return null;
    const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
    return lead + r + trail;
  }
  const skip = (el) => !el || /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE)$/.test(el.tagName) || el.closest(".mono,pre,textarea,svg,[data-noi18n]");
  function doText(n) {
    const el = n.parentElement; if (skip(el)) return;
    if (lang === "ny") {
      if (shown.get(n) === n.nodeValue) return;
      const src = n.nodeValue; const out = tr(src);
      if (out == null) { orig.delete(n); return; }
      if (el.tagName === "OPTION" && !el.hasAttribute("value")) el.setAttribute("value", norm(el.text));
      orig.set(n, src); shown.set(n, out); n.nodeValue = out;
    } else if (orig.has(n) && shown.get(n) === n.nodeValue) { n.nodeValue = orig.get(n); orig.delete(n); shown.delete(n); }
  }
  function doAttrs(el) {
    for (const a of ["placeholder", "title", "aria-label"]) {
      if (!el.hasAttribute(a)) continue;
      const k = "data-en-" + a, v = el.getAttribute(a);
      if (lang === "ny") { if (el.hasAttribute(k) && el.getAttribute(k + "-ny") === v) continue; const out = tr(v); if (out != null) { el.setAttribute(k, v); el.setAttribute(k + "-ny", out); el.setAttribute(a, out); } }
      else if (el.hasAttribute(k)) { el.setAttribute(a, el.getAttribute(k)); el.removeAttribute(k); el.removeAttribute(k + "-ny"); }
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1 || skip(root)) return;
    doAttrs(root); root.querySelectorAll("[placeholder],[title],[aria-label]").forEach(doAttrs);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; const list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(doText);
  }
  let busy = false;
  const mo = new MutationObserver((ms) => {
    if (busy) return; busy = true;
    try { for (const m of ms) { if (m.type === "characterData") doText(m.target); else m.addedNodes.forEach(walk); } } finally { busy = false; }
  });
  function ui() {
    let b = document.getElementById("langSw");
    if (!b) {
      b = document.createElement("div"); b.id = "langSw"; b.setAttribute("data-noi18n", "");
      const place = () => {
        const p = narrow.matches ? mpos : pos;
        const s = { "bottom-left": "left:10px;bottom:10px", "bottom-right": "right:10px;bottom:10px", "top-right": "right:10px;top:10px", "top-left": "left:10px;top:10px" }[p] || p;
        b.style.cssText = s + ";position:fixed;z-index:9999;display:flex;border-radius:999px;overflow:hidden;box-shadow:0 2px 10px #0004;font:600 12px system-ui,sans-serif";
        const ny = b.querySelector('[data-l="ny"]'); if (ny) ny.textContent = narrow.matches && ds.compact != null ? "NY" : "NY · Chichewa";
      };
      b.innerHTML = '<button data-l="en" title="English">EN</button><button data-l="ny" title="Chichewa">NY · Chichewa</button>';
      place(); if (narrow.addEventListener) narrow.addEventListener("change", place);
      b.querySelectorAll("button").forEach((x) => { x.style.cssText = "border:0;padding:7px 10px;cursor:pointer"; x.onclick = (e) => { e.preventDefault(); e.stopPropagation(); set(x.dataset.l); }; });
      document.documentElement.appendChild(b); // outside <body>, so page re-renders never remove it
    }
    b.querySelectorAll("button").forEach((x) => { const on = x.dataset.l === lang; x.style.background = on ? "#0b3b66" : "#fff"; x.style.color = on ? "#fff" : "#0b3b66"; });
  }
  function set(l) {
    lang = l === "ny" ? "ny" : "en"; localStorage.setItem(KEY, lang);
    document.documentElement.lang = lang;
    busy = true; try { walk(document.body); } finally { busy = false; }
    ui();
  }
  function start() {
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    set(lang);
  }
  window.I18N = { set, get lang() { return lang; }, tr };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
