// Catálogo 2026 · funciona como app y sigue mostrando lo ya visto si se cae el wifi.
// Las páginas y el código se piden primero a internet (así siempre ves la última versión);
// las fotos se guardan en el equipo para que carguen rápido.
const V = 'cat-v64', IMG = 'cat-img', MAX_IMG = 800;
const SHELL = ['./', './index.html', './app.js', './config.js', './manifest.webmanifest', './icons/icon-192.png', './icons/flor.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting() });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
async function trim() { const c = await caches.open(IMG); const ks = await c.keys(); for (let i = 0; i < ks.length - MAX_IMG; i++) await c.delete(ks[i]) }
async function cacheFirst(req, name) {
  const c = await caches.open(name), hit = await c.match(req); if (hit) return hit;
  const res = await fetch(req); if (res.ok || res.type === 'opaque') { c.put(req, res.clone()); if (name === IMG && Math.random() < .05) trim() } return res;
}
async function networkFirst(req) {
  const c = await caches.open(V);
  try { const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res }
  catch (err) { return (await c.match(req, { ignoreSearch: req.mode === 'navigate' })) || (req.mode === 'navigate' ? c.match('./index.html') : Response.error()) }
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname === 'res.cloudinary.com' || u.hostname === 'lh3.googleusercontent.com') return e.respondWith(cacheFirst(r, IMG));
  if (u.hostname === 'fonts.gstatic.com' || u.hostname === 'fonts.googleapis.com' || (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/'))) return e.respondWith(cacheFirst(r, V));
  if (u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(networkFirst(r));
});
