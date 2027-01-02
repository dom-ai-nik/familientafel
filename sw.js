// Hält die App ohne Internet am Laufen: erst das Netz fragen, nach 3 Sekunden den Vorrat nehmen.
const VORRAT = 'familientafel';
const DATEIEN = ['./', 'index.html', 'manifest.webmanifest', 'version.json', 'css/app.css',
  'fonts/figtree-wght.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maske-512.png',
  'js/start.js', 'js/app.js', 'js/kern.js', 'js/konfig.js', 'js/bilder.js', 'js/kinderbilder.js', 'js/daten/kindertag.js', 'js/daten/witze.js', 'js/daten/abfahrten.js', 'js/daten/ablauf.js', 'js/daten/familie.js', 'js/daten/wetter.js', 'js/daten/waesche.js', 'js/daten/haus.js', 'js/huelle.js',
  'js/module/jetzt.js', 'js/module/kinder.js', 'js/module/belohnung.js', 'js/module/kalender.js', 'js/module/abfahrten.js', 'js/module/briefing.js', 'js/module/eltern.js', 'js/module/wetter.js', 'js/module/waesche.js', 'js/module/haus.js', 'js/module/vorhersage.js', 'js/module/punkte.js', 'js/daten/punkte.js'];

// Auch der Arbeitsspeicher des Browsers soll nach jedem Neuladen nachfragen statt eine alte Datei zu nehmen.
const pruefpflichtig = r => { const kopf = new Headers(r.headers); kopf.set('cache-control', 'no-store'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: kopf }); };

self.addEventListener('install', e => e.waitUntil(caches.open(VORRAT).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || e.request.url.endsWith('.apk')) return; // Live-Daten nie zwischenspeichern
  e.respondWith((async () => {
    const vorrat = await caches.open(VORRAT);
    // no-cache: beim Server nachfragen, sonst liefert der Browser bis zu zehn Minuten lang alte Dateien.
    const netz = fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (!r.ok) return r; const neu = pruefpflichtig(r); vorrat.put(e.request, neu.clone()); return neu; });
    netz.catch(() => {});
    const alt = await vorrat.match(e.request, { ignoreSearch: true });
    if (!alt) return netz;
    return Promise.race([netz.catch(() => alt.clone()), new Promise(ok => setTimeout(() => ok(alt.clone()), 3000))]);
  })());
});
