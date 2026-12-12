/* DPCRIS prototype · start-up: run the engine, render, keep the clock and live screens fresh. */
"use strict";
(() => {
  if (window.DPCApp) { document.body.classList.add("native"); window.print = () => DPCApp.print(document.title); }
  try { E.scan(); } catch (e) { console.error("scan", e); }
  UI.render();
  let busy = false;
  const live = () => { const r = UI.route()[0]; return r === "command" || r === "officer" || r === "demo" || r === "messages"; };
  const editing = () => { const a = document.activeElement; return a && /INPUT|SELECT|TEXTAREA/.test(a.tagName); };
  setInterval(() => {
    const c = document.getElementById("clk"); if (c) c.textContent = U.cat(DB.now());
    if (busy) return; busy = true;
    try { const n = E.scan(); if ((n || live()) && !editing()) UI.render(true); } catch (e) { console.error(e); } finally { busy = false; }
  }, 5000);
  DB.onChange(() => { if (!editing()) UI.render(true); });
})();
