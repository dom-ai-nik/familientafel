// Rahmen der App: Leiste, Tageszeit, Daten holen. Funktionen stecken in js/module.
import { h, jetzt, setzeTon, speicher, stelleUhr, stille, uhrVerstellt, uhrzeit, um } from './kern.js';
import { konfig, phase, verbinde } from './konfig.js';
import { ZEICHEN } from './bilder.js';
import { holeAbfahrten } from './daten/abfahrten.js';
import { holeFamilie, liesCode } from './daten/familie.js';
import { holeWetter } from './daten/wetter.js';
import { holeFritz, holeHue, holeKlima } from './daten/haus.js';
import { beiEreignis, inHuelle } from './huelle.js';
import jetztM from './module/jetzt.js';
import kinderM from './module/kinder.js';
import kalenderM from './module/kalender.js';
import busM from './module/abfahrten.js';
import hausM from './module/haus.js';
import briefingM from './module/briefing.js';
import elternM from './module/eltern.js';

/** Neue Funktion? Modul schreiben, oben importieren, hier eintragen. */
const MODULE = [jetztM, kinderM, kalenderM, busM, hausM, briefingM, elternM];

const ab = () => (uhrVerstellt() ? jetzt() : null);
/** Datenquellen: alle = Sekunden zwischen zwei Abfragen. */
export const QUELLEN = {
  plauen:    { alle: 25, hole: () => holeAbfahrten('plauen', ab()) },
  altplauen: { alle: 25, hole: () => holeAbfahrten('altplauen', ab()) },
  kita:      { alle: 25, hole: async () => {
    const k = konfig.kinder.find(x => x.ziel === 'kita'), start = new Date(Math.max(+jetzt(), +um(jetzt(), k.los)));
    return (await Promise.all(['plauen', 'altplauen'].map(p => holeAbfahrten(p, start)))).flat().sort((a, b) => a.ab - b.ab);
  } },
  wetter:    { alle: 1800, merken: true, hole: holeWetter },
  fritz:     { alle: 20, merken: true, hole: holeFritz },
  hue:       { alle: 10, merken: true, hole: holeHue },
  switchbot: { alle: 300, merken: true, hole: holeKlima },
  familie:   { alle: 300, merken: true, hole: holeFamilie },
};

const daten = {};
for (const k in QUELLEN) daten[k] = QUELLEN[k].merken ? { ...speicher.lies('daten.' + k, {}), naechste: 0 } : { naechste: 0 };

let modul, sicht, zuletzt = performance.now(), ruht = false, spaeter = 0;
/** Sekunden seit der letzten Berührung. Unabhängig von der Uhrzeit, damit eine gestellte Uhr nichts durcheinanderbringt. */
const seitTipp = () => (performance.now() - zuletzt) / 1000;
const buehne = h('main', { id: 'buehne' }), leiste = h('nav', { 'aria-label': 'Ansichten' });
/** Standby: liegt über jeder Seite und fängt den Tipp zum Aufwecken ab, damit darunter nichts ausgelöst wird. */
const ruheuhr = h('p'), decke = h('button', { class: 'nacht', type: 'button', hidden: true, 'aria-label': 'Bildschirm aufwecken', onclick: () => ctx.wecke(),
  oncontextmenu: e => e.preventDefault(), onpointerup: () => { spaeter = setTimeout(() => ctx.wecke(), 300); } }, ruheuhr); // auch nach Wischen oder langem Druck

const ctx = {
  daten, phase: 'tag',
  gehe(id, neuLaden = false) {
    const m = MODULE.find(x => x.id === id) || MODULE[0];
    if (neuLaden) for (const k of ['plauen', 'altplauen', 'kita']) daten[k] = { naechste: 0 };
    if (m === modul && !neuLaden) { takt(); return; }
    stille(); modul = m; sicht = m.mount(ctx);
    buehne.replaceChildren(sicht.el); buehne.dataset.modul = m.id; buehne.scrollTop = 0;
    leiste.querySelectorAll('button').forEach(b => b.dataset.id === m.id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    takt();
  },
  neu() { sicht?.update(); },
  wecke() { clearTimeout(spaeter); ruht = false; zuletzt = performance.now(); takt(); },
  schlafe() {
    ruht = true;
    if (uhrVerstellt()) { stelleUhr(null); ctx.gehe('jetzt', true); } else takt(); // ein Probelauf endet hier
  },
  async lade(k) {
    const q = daten[k]; if (q.laeuft) return false;
    q.laeuft = true; q.naechste = Date.now() + QUELLEN[k].alle * 1000;
    try {
      const wert = await QUELLEN[k].hole();
      if (daten[k] !== q) return false; // Uhr wurde inzwischen verstellt
      if (wert) { Object.assign(q, { wert, stand: Date.now(), fehler: null, versuche: 0 }); if (QUELLEN[k].merken) speicher.schreib('daten.' + k, { wert, stand: q.stand }); if (k === 'familie') uebernimmNamen(wert.kinder); }
      return !!wert;
    } catch (e) {
      q.fehler = e.message || 'Fehler'; q.versuche = (q.versuche || 0) + 1;
      q.naechste = Date.now() + Math.min(60, 5 * q.versuche) * 1000;
      return false;
    } finally { q.laeuft = false; ctx.neu(); }
  },
};

/** Beim ersten Laden kommen die Namen der Kinder aus dem Google-Skript, nicht aus dem öffentlichen Code. */
function uebernimmNamen(namen) {
  const vorher = konfig.kinder.map(k => k.name).join();
  verbinde(konfig.quelle, namen);
  if (konfig.kinder.map(k => k.name).join() !== vorher && modul.id !== 'eltern') setTimeout(() => ctx.gehe(modul.id, true));
}

function takt() {
  // Der Standby steht vorn: Ein Fehler auf einer Seite darf ihn nicht aufhalten.
  if (!ruht && seitTipp() >= Math.max(15, konfig.standby)) { ctx.schlafe(); return; }
  if (modul && modul.id !== 'jetzt' && seitTipp() > (modul.id === 'eltern' ? 300 : 90)) { ctx.gehe('jetzt'); return; }
  const p = phase(), nachts = p === 'nacht';
  ctx.phase = nachts ? 'spaet' : p;
  const licht = ruht ? 'nacht' : ctx.phase === 'abend' || ctx.phase === 'spaet' ? 'abend' : 'tag';
  if (document.documentElement.dataset.licht !== licht) document.documentElement.dataset.licht = licht;
  if (decke.hidden === ruht) { decke.hidden = !ruht; buehne.inert = leiste.inert = ruht; }
  decke.classList.toggle('tief', nachts);
  ruheuhr.textContent = uhrzeit(jetzt());
  try { sicht?.update(); } catch (e) { console.error(e); }
  if (document.visibilityState === 'visible' && !(ruht && nachts)) for (const k of modul?.braucht(ctx) || []) if (Date.now() >= daten[k].naechste && !daten[k].laeuft) ctx.lade(k);
}

// --- Bildschirm wach halten ---------------------------------------------------------------
let wach = null;
async function bleibWach() {
  if (wach || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
  try { wach = await navigator.wakeLock.request('screen'); wach.addEventListener('release', () => { wach = null; }); } catch { wach = null; }
}

// --- Neue Fassung der App: wird geladen, sobald gerade niemand tippt -------------------------
const FASSUNG = '1.6.0'; // muss zu version.json passen
async function pruefeFassung() {
  try {
    const v = (await (await fetch('./version.json', { cache: 'no-store' })).json()).version;
    if (v !== FASSUNG && seitTipp() > 120 && modul.id === 'jetzt') { try { sessionStorage.setItem('ft.ruht', '1'); } catch { /* gesperrt */ } location.reload(); }
  } catch { /* offline */ }
}

export { ctx };
export function starte() {
  const code = location.hash.length > 5 && liesCode(location.hash);
  if (code) { verbinde(code); daten.familie = { naechste: 0 }; try { history.replaceState(null, '', location.pathname); } catch { /* Vorschau */ } }
  setzeTon(konfig.ton);
  for (const m of MODULE) leiste.append(h('button', { type: 'button', 'data-id': m.id, bild: ZEICHEN[m.zeichen], onclick: () => ctx.gehe(m.id) }, h('span', {}, m.name)));
  document.getElementById('app').replaceChildren(buehne, leiste, decke);
  for (const n of ['pointerdown', 'keydown', 'input']) addEventListener(n, () => { zuletzt = performance.now(); if (ruht && n === 'keydown') ctx.wecke(); bleibWach(); }, { capture: true, passive: true });
  // Wer die App öffnet oder von der Geräte-Einrichtung zurückkommt, sieht sie hell. Nachts bleibt es dunkel bis zum Tipp.
  document.addEventListener('visibilitychange', () => { bleibWach(); if (document.visibilityState === 'visible') { zuletzt = performance.now(); if (ruht && phase() !== 'nacht') ruht = false; } takt(); });
  beiEreignis(e => { if (e === 'eingerichtet') for (const k of ['fritz', 'hue', 'switchbot']) { daten[k] = { naechste: 0 }; ctx.lade(k); } });
  ruht = phase() === 'nacht';
  try { if (sessionStorage.getItem('ft.ruht')) { sessionStorage.removeItem('ft.ruht'); ruht = true; } } catch { /* gesperrt */ } // nach einer neuen Fassung weiterschlafen
  ctx.gehe('jetzt'); bleibWach();
  setInterval(takt, 1000);
  if (!document.documentElement.hasAttribute('data-vorschau')) {
    if (!inHuelle && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
    navigator.storage?.persist?.().catch(() => {});
    pruefeFassung(); setInterval(pruefeFassung, 900000);
  }
}
