// Hält die App ohne Internet am Laufen: erst das Netz fragen, nach 3 Sekunden den Vorrat nehmen.
const VORRAT = 'familientafel';
const DATEIEN = ['./', 'index.html', 'manifest.webmanifest', 'version.json', 'css/app.css',
  'fonts/andika-latin-400-normal.woff2', 'fonts/andika-latin-700-normal.woff2', 'fonts/barlow-semi-condensed-latin-500-normal.woff2', 'fonts/barlow-semi-condensed-latin-700-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maske-512.png',
  'js/start.js', 'js/app.js', 'js/kern.js', 'js/konfig.js', 'js/bilder.js', 'js/daten/abfahrten.js', 'js/daten/familie.js', 'js/daten/wetter.js',
  'js/module/jetzt.js', 'js/module/kinder.js', 'js/module/kalender.js', 'js/module/abfahrten.js', 'js/module/briefing.js', 'js/module/eltern.js', 'js/module/wetter.js'];

self.addEventListener('install', e => e.waitUntil(caches.open(VORRAT).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; // Live-Daten nie zwischenspeichern
  e.respondWith((async () => {
    const vorrat = await caches.open(VORRAT);
    const netz = fetch(e.request).then(r => { if (r.ok) vorrat.put(e.request, r.clone()); return r; });
    netz.catch(() => {});
    const alt = await vorrat.match(e.request, { ignoreSearch: true });
    if (!alt) return netz;
    return Promise.race([netz.catch(() => alt.clone()), new Promise(ok => setTimeout(() => ok(alt.clone()), 3000))]);
  })());
});
