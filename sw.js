// Classeur TCG : fonctionne hors ligne avec les dernières données vues.
const V = 'ctcg-app-269', IMG = 'ctcg-img', DAT = 'ctcg-data';
const SHELL = ['./', './index.html', './css/app.css', './js/base.js', './js/vues.js', './js/boosters.js', './js/widgets.js', './js/reglages.js', './js/comptes.js', './js/notifs.js', './js/achats.js', './js/cardnexus.js', './img/cardnexus/logo.svg', './img/cardnexus/mini.svg', './js/decks.js', './js/accueil2.js', './js/collection.js', './js/admin.js', './js/partage.js', './js/quetes.js', './css/quetes.css', './css/accueil2.css', './js/evenements.js', './css/zen.css', './js/zen.js', './js/tuto.js', './img/zen/art/fond3.webp', './img/zen/art/fond-page2.webp', './img/zen/art/lancement.webp', './img/logos/pokemon.webp?v=2', './img/logos/onepiece.webp?v=2', './img/logos/naruto.webp?v=2', './img/logos/riftbound.webp?v=2', './manifest.webmanifest', './icon-192.png?v=3', './icon-512.png?v=3'];
// la nouvelle version attend que l'utilisateur touche « Mettre à jour » (bandeau en haut de l'appli) ;
// exception : un téléphone encore sur une version d'avant ce bandeau (≤ 98) passe tout de suite à la nouvelle
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => caches.keys()).then(ks => { if (ks.some(k => { const m = /^ctcg-app-(\d+)$/.exec(k); return m && (+m[1] <= 98 || (+m[1] >= 156 && +m[1] <= 268)); })) self.skipWaiting(); })); });
self.addEventListener('message', e => { if (e.data === 'maj') self.skipWaiting(); });
self.addEventListener('activate', e => {
  // logos et illustrations d'extensions détourés (fond blanc retiré) : on jette les anciennes copies gardées dans le téléphone
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ctcg-app-') && k !== V).map(k => caches.delete(k))))
    .then(() => caches.open(IMG)).then(c => c.keys().then(rs => Promise.all(rs.filter(r => /\/img\/(ext|series)\//.test(r.url)).map(r => c.delete(r)))))
    .then(() => self.clients.claim()));
});
async function netFirst(req, cache) {
  const c = await caches.open(cache);
  // toujours redemander la dernière version (GitHub garde les pages 10 min en cache)
  try { const r = await fetch(req, { cache: 'no-cache' }); if (r.ok) c.put(req, r.clone()); return r; }
  catch (e) { const m = await c.match(req, { ignoreSearch: false }); if (m) return m; throw e; }
}
let trimming = false;
async function cacheFirst(req) {
  const c = await caches.open(IMG), m = await c.match(req);
  if (m) return m;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') {
    c.put(req, r.clone());
    if (!trimming) { trimming = true; c.keys().then(k => Promise.all(k.length > 2500 ? k.slice(0, 400).map(x => c.delete(x)) : [])).finally(() => trimming = false); }
  }
  return r;
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname === 'api.github.com') return; // synchro : jamais de cache
  if (r.destination === 'video' || /\.mp4$/i.test(u.pathname)) return; // vidéos (quêtes) : lecture par morceaux, sans le cache
  if (r.destination === 'image' || /\.(webp|png|jpe?g)$/i.test(u.pathname) && u.origin !== location.origin) { e.respondWith(cacheFirst(r)); return; }
  if (u.hostname === 'api.tcgdex.net' || u.hostname === 'raw.githubusercontent.com' || u.pathname.includes('/data/')) { e.respondWith(netFirst(r, DAT)); return; }
  if (r.mode === 'navigate' || u.origin === location.origin || u.hostname.endsWith('googleapis.com') || u.hostname === 'fonts.gstatic.com') { e.respondWith(netFirst(r, V).catch(() => caches.match('./index.html'))); return; }
});
