// Historia familiar: usa siempre la versión más nueva y, sin internet, la copia guardada.
// No toca la navegación ni el gesto "atrás". Los módulos de Firebase se guardan para poder abrir sin conexión.
const CACHE = "historia-v2";
const FIJOS = ["https://www.gstatic.com/firebasejs/", "https://cdnjs.cloudflare.com/ajax/libs/"];
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("historia-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  if (FIJOS.some((p) => r.url.startsWith(p))) { // versiones fijas: primero la copia guardada
    e.respondWith(caches.match(r).then((c) => c || fetch(r).then((x) => { if (x.ok) { const y = x.clone(); caches.open(CACHE).then((k) => k.put(r, y)); } return x; })));
    return;
  }
  if (new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r, { cache: "no-cache" }).then((x) => {
    if (x.ok) { const y = x.clone(); caches.open(CACHE).then((k) => k.put(r, y)); }
    return x;
  }).catch(() => caches.match(r)));
});
