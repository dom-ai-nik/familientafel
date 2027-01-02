// Rahmen der App: Leiste, Tageszeit, Daten holen. Funktionen stecken in js/module.
import { h, jetzt, setzeTon, minuten, speicher, stelleUhr, stille, uhrVerstellt, um } from './kern.js';
import { konfig, phase, verbinde } from './konfig.js';
import { ablauf } from './daten/ablauf.js';
import { ZEICHEN } from './bilder.js';
import { holeAbfahrten } from './daten/abfahrten.js';
import { holeFamilie, liesCode, mitGewesen } from './daten/familie.js';
import { holeWetter } from './daten/wetter.js';
import { holeLeine } from './daten/waesche.js';
import { waescheruf } from './module/waesche.js';
import { holeFritz, holeHue, holeKlima } from './daten/haus.js';
import { beiEreignis, inHuelle, sag } from './huelle.js';
import jetztM from './module/jetzt.js';
import kinderM from './module/kinder.js';
import kalenderM from './module/kalender.js';
import busM from './module/abfahrten.js';
import hausM from './module/haus.js';
import briefingM from './module/briefing.js';
import elternM from './module/eltern.js';
import vorhersageM from './module/vorhersage.js';
import punkteM from './module/punkte.js';

/** Neue Funktion? Modul schreiben, oben importieren, hier eintragen. */
const MODULE = [jetztM, kinderM, kalenderM, busM, hausM, briefingM, elternM, vorhersageM, punkteM];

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
  leine:     { alle: 30, hole: holeLeine },
  familie:   { alle: 300, merken: true, hole: holeFamilie },
};

const daten = {};
for (const k in QUELLEN) daten[k] = QUELLEN[k].merken ? { ...speicher.lies('daten.' + k, {}), naechste: 0 } : { naechste: 0 };

let modul, sicht, zuletzt = Date.now(), dunkelSeit = 0;
/** Sekunden seit der letzten Berührung. Echte Zeit, denn performance.now() steht still, während das Tablet schläft. */
const seitTipp = () => (Date.now() - zuletzt) / 1000;
/** So viele Sekunden ohne Berührung, bis wieder "Jetzt" kommt. Eine laufende Kinderroutine braucht länger. */
const geduld = () => (modul.id === 'eltern' ? 300 : sicht?.laeuft?.() ? 900 : 90);
const buehne = h('main', { id: 'buehne' }), leiste = h('nav', { 'aria-label': 'Ansichten' }), ruf = waescheruf();

const ctx = {
  daten, phase: 'tag',
  gehe(id, neuLaden = false) {
    const m = MODULE.find(x => x.id === id) || MODULE[0];
    if (neuLaden) for (const k of ['plauen', 'altplauen', 'kita']) daten[k] = { naechste: 0 };
    if (m === modul && !neuLaden) { takt(); return; }
    stille(); modul = m; sicht = m.mount(ctx);
    buehne.replaceChildren(sicht.el); buehne.dataset.modul = m.id; buehne.scrollTop = 0;
    leiste.querySelectorAll('button').forEach(b => b.dataset.id === (m.unter || m.id) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    takt();
  },
  neu() { sicht?.update(); ruf.update(ctx); },
  /** Nach einem Wechsel der Ansicht sofort neu zeichnen und die passenden Daten holen. */
  takt: () => takt(),
  async lade(k) {
    const q = daten[k]; if (q.laeuft) return false;
    q.laeuft = true; q.naechste = Date.now() + QUELLEN[k].alle * 1000;
    try {
      const wert = await QUELLEN[k].hole();
      if (daten[k] !== q) return false; // Uhr wurde inzwischen verstellt
      if (wert && k === 'familie') mitGewesen(wert, q.wert, q.stand);
      if (wert) { Object.assign(q, { wert, stand: Date.now(), fehler: null, versuche: 0 }); if (QUELLEN[k].merken) speicher.schreib('daten.' + k, { wert, stand: q.stand }); if (k === 'familie') uebernimmNamen(wert.kinder); }
      return !!wert;
    } catch (e) {
      q.fehler = e.message || 'Fehler'; q.versuche = (q.versuche || 0) + 1;
      q.naechste = Date.now() + ([2, 3, 5][q.versuche - 1] || Math.min(60, 5 * q.versuche)) * 1000; // nach dem Aufwecken ist das WLAN oft erst nach ein, zwei Sekunden da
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
  if (document.visibilityState !== 'visible') return; // Bildschirm aus: nichts zeichnen, nichts laden
  meldeWach();
  if (uhrVerstellt() && seitTipp() > 300) { beendeProbe(); return; }
  if (modul && modul.id !== 'jetzt' && seitTipp() > geduld()) { ctx.gehe('jetzt'); return; }
  ctx.phase = ablauf().phase;
  const licht = ctx.phase === 'abend' || ctx.phase === 'spaet' || phase() === 'abend' ? 'abend' : 'tag';
  if (document.documentElement.dataset.licht !== licht) document.documentElement.dataset.licht = licht;
  try { sicht?.update(); ruf.update(ctx); } catch (e) { console.error(e); }
  for (const k of modul?.braucht(ctx) || []) if (Date.now() >= daten[k].naechste && !daten[k].laeuft) ctx.lade(k);
}

// --- Der Bildschirm geht nach der in Android eingestellten Zeit aus ---------------------------
/** Ein Probelauf endet, sobald niemand mehr hinschaut. */
function beendeProbe() { stelleUhr(null); ctx.gehe('jetzt', true); }

/** Bildschirm wieder an: Alles gilt als veraltet. Abfragen, die beim Einschlafen hängen blieben, zählen nicht mehr. */
function wacheAuf() {
  const weg = dunkelSeit ? (Date.now() - dunkelSeit) / 1000 : 0; dunkelSeit = 0; zuletzt = Date.now();
  if (weg > 15) for (const k in daten) daten[k] = { ...daten[k], laeuft: false, versuche: 0, naechste: 0 };
  if (uhrVerstellt()) beendeProbe();
  else if (weg > geduld() && modul.id !== 'jetzt') ctx.gehe('jetzt');
  else takt();
  if (weg > 15) pruefeFassung(true);
}

// --- Neue Fassung der App: wird geladen, sobald gerade niemand tippt -------------------------
const FASSUNG = '1.20.0'; // muss zu version.json passen
async function pruefeFassung(sofort = false) {
  try {
    const v = (await (await fetch('./version.json', { cache: 'no-store' })).json()).version;
    if (v !== FASSUNG && (sofort || seitTipp() > 120) && modul.id === 'jetzt') location.reload();
  } catch { /* offline */ }
}

/** Sagt der App, wann der Bildschirm morgens an sein soll. */
let gemeldet = '';
function meldeWach() {
  const w = konfig.wach, neu = w.von + w.bis; if (!inHuelle || neu === gemeldet) return;
  gemeldet = neu; sag('wachzeit', { von: minuten(w.von), bis: minuten(w.bis) });
}

export { ctx };
export function starte() {
  const code = location.hash.length > 5 && liesCode(location.hash);
  if (code) { verbinde(code); daten.familie = { naechste: 0 }; try { history.replaceState(null, '', location.pathname); } catch { /* Vorschau */ } }
  setzeTon(konfig.ton);
  for (const m of MODULE) if (!m.unter) leiste.append(h('button', { type: 'button', 'data-id': m.id, bild: ZEICHEN[m.zeichen], onclick: () => ctx.gehe(m.id) }, h('span', {}, m.name)));
  document.getElementById('app').replaceChildren(buehne, leiste, ruf.el);
  for (const n of ['pointerdown', 'keydown', 'input']) addEventListener(n, () => { zuletzt = Date.now(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wacheAuf(); else { dunkelSeit = Date.now(); stille(); } });
  beiEreignis(e => { if (e === 'waesche') ctx.lade('leine'); });
  beiEreignis(e => { if (e === 'eingerichtet') for (const k of ['fritz', 'hue', 'switchbot']) { daten[k] = { naechste: 0 }; ctx.lade(k); } });
  ctx.gehe('jetzt');
  setInterval(takt, 1000);
  if (!document.documentElement.hasAttribute('data-vorschau')) {
    if (!inHuelle && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
    navigator.storage?.persist?.().catch(() => {});
    pruefeFassung(); setInterval(() => pruefeFassung(), 900000);
  }
}
