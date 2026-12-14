const C = "mps-wallet-v10";
const FILES = ["./", "index.html", "app.css", "app.js", "manifest.json", "icon.svg", "../data.js", "../services.js", "../learning.js", "../ecommerce.js", "../insights.js", "../dpcris.js", "../languages.js", "../i18n.js", "../i18n-ny.js"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(FILES))));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k))))));
self.addEventListener("fetch", (e) => e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(C).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request))));
