// Bausteine fürs Wetter auf dem Startbildschirm.
import { h, wennNeu, jetzt, tagKey, uhrzeit, uhrVerstellt } from '../kern.js';
import { WETTER, TROPFEN, SONNENCREME } from '../bilder.js';
import { verlauf, sonnenschutz, tagesblick, deute, uvWert, zeigtUV, brauchtSchutz } from '../daten/wetter.js';

/** Das Wetter in diesem Moment, höchstens zwei Stunden alt. Sonst null. */
const geradeJetzt = (q, d) => { const w = q?.wert; return w?.jetzt && !uhrVerstellt() && Date.now() - q.stand < 2 * 3600000 && w.jetzt.um.startsWith(tagKey(d)) ? w.jetzt : null; };
export const grad = n => `${Math.round(n)}°`.replace('-0°', '0°').replace('-', '−');
export const tropfen = p => h('span', { class: 'regen', 'aria-label': `Regenwahrscheinlichkeit ${p} Prozent` },
  h('span', { class: 'tropfen', bild: TROPFEN, stil: { '--leer': `${100 - p}%` } }, h('span', { class: 'voll', bild: TROPFEN })), `${p} %`);
const uv = x => h('span', { class: `uv${brauchtSchutz(x) ? ' schutz' : ''}` }, `UV ${uvWert(x)}`);

/** Tube mit Uhrzeit: Sonnenschutz nötig. Bei sehr hohem UV-Wert kommt der Schatten dazu. */
export const schutzhinweis = s => h('div', { class: 'creme', role: 'note', 'aria-label': `Sonnencreme auftragen. Schutz nötig von ${s.von} bis ${s.bis} Uhr, UV-Index bis ${s.uv}.${s.schatten ? ' Mittags in den Schatten.' : ''}` },
  h('span', { class: 'tube', bild: SONNENCREME }), h('p', {}, h('b', {}, 'Sonnencreme'), h('span', {}, `${s.von} bis ${s.bis} Uhr`), s.schatten && h('span', {}, 'mittags Schatten')));

/** Ein Tipp auf die Karte öffnet die Vorhersage für fünf Tage. */
function oeffnet(el, auf) {
  if (!auf) return;
  el.classList.add('tippbar'); el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Wetter für fünf Tage öffnen');
  el.addEventListener('click', auf); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); auf(); } });
}

/** Das Wetterband: Temperatur, Regen und UV über den Tag. */
export function wetterband({ titel = '', auf } = {}) {
  const kopf = h('h2', {}, titel), schutz = h('div', { class: 'schutzplatz' }), felder = h('ol', { class: 'stunden' }), notiz = h('p', { class: 'alter' });
  const zeile = h('div', { class: 'bandzeile' }, schutz, felder);
  const el = h('section', { class: 'wetterband', 'aria-label': 'Wetter im Tagesverlauf' }, kopf, zeile, notiz);
  kopf.hidden = !titel; oeffnet(el, auf);
  /** So viele Felder, wie nebeneinander lesbar bleiben. */
  const platz = s => {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), breite = zeile.clientWidth / rem - (s && innerWidth > 560 ? 13.9 : 0);
    return Math.max(4, Math.min(7, Math.floor(breite / 6.2)));
  };
  return { el, update(q, tag, ab, name = titel) {
    kopf.textContent = name;
    const w = q?.wert, s = sonnenschutz(w, tag, ab), l = verlauf(w, tag, ab, platz(s)), alt = q?.stand && Date.now() - q.stand > 6 * 3600000;
    const text = !w ? (q?.fehler ? 'Der Wetterdienst antwortet nicht.' : 'Wetter wird geladen.') : !l.length ? 'Für diesen Tag gibt es noch keine Vorhersage.' : alt ? `Vorhersage von ${uhrzeit(new Date(q.stand))} Uhr.` : '';
    // Das erste Feld ist die laufende Stunde: Es zeigt dasselbe wie „draußen“ neben der Uhr.
    const g = geradeJetzt(q, tag); if (g && l[0]?.um.slice(0, 13) === `${tagKey(jetzt())}T${String(jetzt().getHours()).padStart(2, '0')}`) l[0] = { ...l[0], grad: g.grad, code: g.code, hell: g.hell, name: 'Jetzt' };
    notiz.hidden = !text; notiz.textContent = text;
    zeile.classList.toggle('leer', !l.length); schutz.hidden = !s;
    wennNeu(schutz, s, () => s ? schutzhinweis(s) : []);
    wennNeu(felder, l, () => l.map(x => {
      const [bild, wort] = deute(x);
      return h('li', {}, h('span', { class: 'um' }, x.name || `${x.stunde} Uhr`), h('span', { class: 'wbild', bild: WETTER[bild], role: 'img', 'aria-label': wort }), h('b', {}, grad(x.grad)), h('span', { class: 'werte' }, tropfen(x.regen), zeigtUV(x) && uv(x)));
    }));
  } };
}

/** Das Wetter in diesem Moment, neben der Uhr. */
export function jetztWetter() {
  const el = h('div', { class: 'wetter' });
  return { el, update(q) {
    const w = q?.wert, d = jetzt();
    const x = geradeJetzt(q, d) || w?.stunden.find(s => s.um === `${tagKey(d)}T${String(d.getHours()).padStart(2, '0')}:00`);
    el.hidden = !x;
    wennNeu(el, x || '', () => { if (!x) return []; const [bild, wort] = deute(x); return [h('span', { class: 'wbild', bild: WETTER[bild] }), h('p', {}, h('b', {}, `${grad(x.grad)} draußen`), h('span', {}, wort))]; });
  } };
}

/** Kurzer Blick auf morgen, für den Abend. */
export function morgenWetter({ auf } = {}) {
  const el = h('section', { class: 'mit morgenwetter' }); oeffnet(el, auf);
  return { el, update(q, tag) {
    const t = tagesblick(q?.wert, tag), s = sonnenschutz(q?.wert, tag);
    el.hidden = !t;
    wennNeu(el, [t, s], () => { if (!t) return []; const [bild, wort] = deute(t);
      return [h('h2', {}, 'Wetter morgen'), h('div', { class: 'wetter' }, h('span', { class: 'wbild', bild: WETTER[bild] }), h('p', {}, h('b', {}, `${grad(t.min)} bis ${grad(t.max)}`), h('span', {}, wort), tropfen(t.regen))), s && schutzhinweis(s)]; });
  } };
}
