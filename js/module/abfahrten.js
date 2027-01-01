// Abfahrten: beide Haltestellen, dazu die Bausteine für den Startbildschirm.
import { h, wennNeu, jetzt, uhrzeit, um, minBis, nMinuten } from '../kern.js';
import { konfig, hatDienst } from '../konfig.js';
import { HALTE, nachLoebtau, einstieg, istZug, erreichbar } from '../daten/abfahrten.js';

/** Wann muss ich losgehen, damit ich diesen Bus kriege? */
export const losgehen = a => new Date(a.ab - konfig.weg[a.halt] * 60000);

/** Unsere Linien nach Löbtau: 63 ab S-Bahnhof Plauen, 160 ab Altplauen. Ihre Nummer steht auf Grün. */
const unsere = a => nachLoebtau(a) && ((a.halt === 'plauen' && a.linie === '63') || (a.halt === 'altplauen' && a.linie === '160'));

/** Der Weg zur Kita: 63 ab S-Bahnhof Plauen oder 160 ab Altplauen, sobald jemand vom Schulweg zurück ist. */
export function kitaPlan(ctx) {
  const kind = konfig.kinder.find(k => k.ziel === 'kita');
  if (!kind || !hatDienst(kind)) return null;
  const ab = um(jetzt(), kind.los), alle = ctx.daten.kita?.wert || [];
  const moeglich = erreichbar(alle.filter(a => unsere(a) && !a.aus), konfig.weg, ab).sort((a, b) => a.ab - b.ab);
  // Zuerst die nächste Fahrt jeder Linie, damit 63 und 160 immer beide zu sehen sind.
  const erste = moeglich.filter((a, i) => moeglich.findIndex(b => b.linie === a.linie) === i);
  const wahl = [...erste, ...moeglich.filter(a => !erste.includes(a))].slice(0, 3);
  return { kind, wahl, los: wahl[0] ? losgehen(wahl[0]) : (ab > jetzt() ? ab : null) };
}

const losText = (a, kurz) => { const m = minBis(losgehen(a)); return m > 0 ? `in ${kurz ? m + ' Min.' : nMinuten(m)} losgehen` : 'jetzt losgehen'; };

/** Eine Zeile der Tafel. */
export function zeile(a, { gross = false, zeigeHalt = true, knapp = false } = {}) {
  return h('li', { class: `fahrt${gross ? ' vorn' : ''}${a.aus ? ' aus' : ''}${!a.aus && minBis(losgehen(a)) <= 0 ? ' eilig' : ''}` },
    h('span', { class: `linie${unsere(a) ? ' unsere' : istZug(a) ? ' zug' : ''}`, 'data-art': a.art }, a.linie),
    h('span', { class: 'wohin' }, h('b', {}, zeigeHalt ? HALTE[a.halt].name : a.ziel), h('small', {}, zeigeHalt ? `nach ${a.ziel}` : a.steig ? `Steig ${a.steig}` : '')),
    h('span', { class: 'wann' }, h('b', {}, uhrzeit(new Date(a.ab))), h('small', {}, a.aus ? 'fällt aus' : a.spaet > 0 ? `${a.spaet} Min. später` : a.live ? 'pünktlich' : 'geplant')),
    !a.aus && !knapp && h('span', { class: 'los' }, losText(a, gross)));
}
const sig = (liste, extra = '') => liste.map(a => [a.linie, a.ab, a.aus, a.live, losText(a)].join()).join('|') + extra;

/** Alter der Daten. Nach 60 Sekunden ohne Antwort steht es auf dem Schirm. */
export function alter(quelle) {
  if (!quelle?.stand) return quelle?.fehler ? 'Keine Verbindung zur Fahrplanauskunft.' : 'Abfahrten werden geladen.';
  const s = (Date.now() - quelle.stand) / 1000;
  if (s < 60) return '';
  return `Veraltet: Stand vor ${nMinuten(Math.floor(s / 60))}`;
}

export function tafel(titel, { leer = 'Gerade fährt nichts.' } = {}) {
  const liste = h('ul', { class: 'fahrten' }), hinweis = h('p', { class: 'alter' });
  const el = h('section', { class: 'tafel' }, h('h2', {}, titel), hinweis, liste);
  return { el, update(fahrten, quelle, opt = {}) {
    const a = alter(quelle); hinweis.hidden = !a; el.classList.toggle('alt', !!a && !!quelle?.stand);
    wennNeu(hinweis, a, () => a);
    wennNeu(liste, sig(fahrten, `${opt.gross}${opt.knapp}${quelle?.stand ? 1 : 0}`), () => fahrten.length ? fahrten.map((f, i) => zeile(f, { ...opt, gross: opt.gross && i < opt.gross })) : quelle?.stand ? h('li', { class: 'leer' }, leer) : []);
  } };
}

export default {
  id: 'bus', name: 'Bus', zeichen: 'bus',
  braucht: () => ['altplauen', 'plauen'],
  mount(ctx) {
    let alle = false;
    const wahl = h('div', { class: 'umschalter', role: 'group', 'aria-label': 'Richtung' }, [[false, 'Nach Löbtau'], [true, 'Alle Richtungen']].map(([w, n]) =>
      h('button', { type: 'button', 'aria-pressed': w === alle, onclick: e => { alle = w; wahl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.currentTarget)); ctx.neu(); } }, n)));
    const t = { plauen: tafel('S-Bahnhof Plauen'), altplauen: tafel('Altplauen') };
    const zeit = h('p', { class: 'buszeit', 'aria-label': 'Aktuelle Uhrzeit' });
    return { el: h('div', { class: 'ansicht bus' }, h('div', { class: 'buskopf' }, wahl, zeit), h('div', { class: 'zwei' }, t.plauen.el, t.altplauen.el)),
      update() {
        zeit.textContent = uhrzeit(jetzt());
        for (const k of ['plauen', 'altplauen']) {
          const q = ctx.daten[k], l = erreichbar(q?.wert || [], konfig.weg).filter(a => einstieg(a) && (alle || k === 'altplauen' || istZug(a) || nachLoebtau(a))); // die 160 und die Züge immer in beide Richtungen
          t[k].update(l.slice(0, innerHeight > innerWidth ? (k === 'plauen' ? 8 : 5) : 7), q, { zeigeHalt: false });
        }
      } };
  },
};
