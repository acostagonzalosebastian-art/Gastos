// Guarda la app en la compu para que abra sin internet.
// Siempre intenta traer la versión más nueva; si no hay internet, usa la guardada.
const V = 'gastos-v5';
const SHELL = ['./', 'index.html', 'app.js', 'firebase-config.js', 'xlsx.full.min.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (r.ok) return c.put(u, r); }).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const conTiempo = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('lento')), ms))]);
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const same = u.origin === location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!same && !font) return; // Firebase va directo: su caché offline la maneja Firestore
  if (same && u.pathname.includes('/__/')) return;
  if (font) { e.respondWith(caches.open(V).then(async c => (await c.match(r)) || fetch(r).then(res => { c.put(r, res.clone()); return res; }))); return; }
  // primero internet (versión nueva), si no hay o tarda mucho, lo guardado
  e.respondWith(caches.open(V).then(async c => {
    const key = r.mode === 'navigate' ? 'index.html' : u.pathname.split('/').pop() || 'index.html';
    try { const res = await conTiempo(fetch(u.href, { cache: 'no-cache' }), 5000); if (res.ok) { c.put(key, res.clone()); return res; } throw 0; }
    catch (x) { return (await c.match(key)) || (await c.match(r, { ignoreSearch: true })) || Response.error(); }
  }));
});
