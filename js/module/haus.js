// Zuhause: Heizung, Klima und Licht nach Räumen.
import { h, wennNeu, uhrzeit } from '../kern.js';
import { TROPFEN, RAUMBILD, LAMPE, ZEICHEN } from '../bilder.js';
import { inHuelle } from '../huelle.js';
import { alsCode } from '../daten/familie.js';
import { konfig } from '../konfig.js';
import { waescheknopf } from './waesche.js';
import { raeume, stelleHeizung, schalte, dimme, rufeSzene } from '../daten/haus.js';

const APP = 'io.github.domainik.familientafel';
const zahl = (n, stellen = 1) => n.toFixed(stellen).replace('.', ',').replace('-', '−');
const halbe = n => (Number.isInteger(n) ? String(n) : zahl(n));
export const sollText = s => (s === 'off' ? 'Aus' : s === 'on' ? 'An' : s == null ? '?' : `${halbe(s)}°`);
const RAUMART = [[/k(ü|ue)che|essen/i, 'topf'], [/schlaf/i, 'bett'], [/bad|wc|toilette|dusch/i, 'wanne'], [/kind|spiel/i, 'teddy'], [/flur|diele|eingang|treppe/i, 'tuer'], [/balkon|garten|terrasse|au(ß|ss)en|drau(ß|ss)en/i, 'pflanze'], [/arbeit|b(ü|ue)ro|studio/i, 'tisch'], [/wohn|sofa/i, 'sofa']];
export const raumbild = n => RAUMBILD[(RAUMART.find(([m]) => m.test(n)) || konfig.kinder.some(k => n.includes(k.name)) && [0, 'teddy'] || [0, 'haus'])[1]];

/** Raumtemperatur: zuerst der Sensor im Raum, sonst der Fühler am Heizkörper. */
const temperatur = r => r.klima.find(k => k.temp != null)?.temp ?? r.heizungen.find(x => x.ist != null)?.ist ?? null;
const feuchte = r => r.klima.find(k => k.feuchte != null)?.feuchte ?? null;
const tropfen = p => h('span', { class: 'feuchte', 'aria-label': `Luftfeuchtigkeit ${p} Prozent` }, h('span', { class: 'tropfen', bild: TROPFEN, stil: { '--leer': `${100 - p}%` } }, h('span', { class: 'voll', bild: TROPFEN })), `${p} %`);

/** Nächster Wert beim Tippen auf Minus oder Plus. Unter der kleinsten Stufe kommt "Aus". */
export function schritt(x, richtung) {
  const s = x.soll;
  if (s === 'off') return richtung > 0 ? (typeof x.spar === 'number' ? x.spar : x.min) : 'off';
  if (s === 'on') return richtung > 0 ? 'on' : x.max;
  if (s == null) return typeof x.komfort === 'number' ? x.komfort : 20;
  const n = Math.round((s + richtung * 0.5) * 2) / 2;
  return n < x.min ? (x.min === 8 ? 'off' : x.min) : Math.min(n, x.max);
}

const merkmale = r => [r.heizungen.some(x => x.fenster) && 'Fenster offen, Heizung macht Pause', r.heizungen.some(x => x.urlaub) && 'Urlaub oder Sommer in der FRITZ!Box aktiv', r.heizungen.some(x => !x.da) && 'Heizkörper nicht erreichbar', r.heizungen.some(x => x.batterie) && 'Batterie am Heizkörper fast leer', r.heizungen.some(x => x.gesperrt) && 'In der FRITZ!Box gesperrt'].filter(Boolean);

export default {
  id: 'haus', name: 'Zuhause', zeichen: 'haus',
  braucht: () => (inHuelle ? ['fritz', 'hue', 'switchbot', 'wetter', 'leine'] : []),
  mount(ctx) {
    let offen = null, zieht = false, meldung = null;
    const hinweis = h('p', { class: 'alter hausmeldung', role: 'status' }), flaeche = h('div', { class: 'hausflaeche' });
    const melde = (text, ms = 7000) => { meldung = { text, bis: Date.now() + ms }; ctx.neu(); };
    const aushang = waescheknopf(() => melde('Wäsche hängt draußen, ist gespeichert.'));
    const el = h('div', { class: 'ansicht haus' }, hinweis, aushang.el, flaeche);
    const danach = quelle => setTimeout(() => ctx.lade(quelle), 1500);
    const licht = tat => tat.then(() => danach('hue'), e => melde('Licht: ' + e.message));

    const stelle = (r, soll) => { stelleHeizung(r.heizungen, soll, e => { if (e) melde('Heizung: ' + e.message); else { melde(`${r.name}: ${sollText(soll)} gespeichert. Der Heizkörper übernimmt das in den nächsten Minuten.`); danach('fritz'); } }); ctx.neu(); };
    const regler = r => {
      const x = r.heizungen[0], zu = r.heizungen.every(y => y.gesperrt || !y.da);
      const taste = (richtung, zeichen, wort) => h('button', { class: 'taste', type: 'button', disabled: zu || schritt(x, richtung) === x.soll, 'aria-label': `${r.name} ${wort}`, bild: ZEICHEN[zeichen], onclick: () => stelle(r, schritt(x, richtung)) });
      return h('div', { class: 'regler', role: 'group', 'aria-label': `Heizung ${r.name}` }, taste(-1, 'minus', 'kälter'), h('span', { class: 'soll' }, h('small', {}, 'Heizung'), h('b', {}, sollText(x.soll))), taste(1, 'plus', 'wärmer'));
    };
    const lampe = (r, wort) => { const an = r.licht.some(l => l.an); return h('button', { class: 'lampe', type: 'button', 'aria-pressed': an, 'aria-label': `Licht ${r.name}`, onclick: () => { for (const l of r.licht) licht(schalte(l, !an)); ctx.neu(); } }, h('span', { bild: an ? LAMPE.an : LAMPE.aus }), wort && h('b', {}, an ? 'Licht ist an' : 'Licht ist aus')); };

    const karte = r => {
      const t = temperatur(r), f = feuchte(r), m = merkmale(r)[0], auf = () => { offen = r.schluessel; ctx.neu(); };
      return h('section', { class: `zimmer${r.licht.some(l => l.an) ? ' hell' : ''}` },
        h('button', { class: 'zimmerkopf', type: 'button', 'aria-label': `${r.name} öffnen`, onclick: auf }, h('span', { class: 'raumbild', bild: raumbild(r.name) }), h('h2', {}, r.name),
          h('span', { class: 'messwert' }, h('b', {}, t == null ? '' : `${zahl(t)}°`), f != null && tropfen(f))),
        r.licht.length > 0 && lampe(r), r.heizungen.length > 0 && regler(r), m && h('p', { class: 'merk' }, m));
    };

    const einzeln = r => {
      const x = r.heizungen[0], l = r.licht[0], w = x?.wechsel, werte = r.klima.length > 1 ? r.klima : [];
      const t = temperatur(r), f = feuchte(r), an = r.licht.some(y => y.an);
      const wahl = x && [[x.komfort, 'Warm'], [x.spar, 'Sparen'], ['off', 'Aus']].filter(([s]) => s != null && (s !== 'off' || x.min === 8));
      const schieber = l && l.hell != null && h('input', { type: 'range', min: 1, max: 100, value: an ? Math.max(1, l.hell) : 1, 'aria-label': `Helligkeit ${r.name}`,
        oninput: e => { zieht = true; const s = e.target.parentNode; s.style.setProperty('--weit', e.target.value + '%'); s.classList.remove('aus'); }, onchange: e => { zieht = false; for (const y of r.licht) licht(dimme(y, +e.target.value)); ctx.neu(); } });
      return h('div', { class: `raum${an ? ' hell' : ''}` },
        h('header', {}, h('button', { class: 'knopf leise zurueck', type: 'button', onclick: () => { offen = null; ctx.neu(); } }, 'Alle Räume'), h('span', { class: 'raumbild', bild: raumbild(r.name) }), h('h1', {}, r.name),
          h('span', { class: 'messwert' }, t != null && h('b', {}, `${zahl(t)}°`), f != null && tropfen(f))),
        h('div', { class: 'raumteile' },
          (x || werte.length > 0) && h('section', { class: 'teil' }, x && [h('h2', {}, 'Heizung'), regler(r), h('div', { class: 'wahl' }, wahl.map(([s, n]) => h('button', { class: 'knopf leise', type: 'button', 'aria-pressed': x.soll === s, disabled: x.gesperrt, onclick: () => stelle(r, s) }, s === 'off' ? n : `${n} ${sollText(s)}`))),
            w && h('p', { class: 'erklaer' }, `Ab ${uhrzeit(new Date(w.um))} Uhr stellt der Zeitplan ${w.soll === 'off' ? 'die Heizung aus' : sollText(w.soll) + ' ein'}.`), merkmale(r).map(m => h('p', { class: 'merk' }, m))],
            werte.length > 0 && h('ul', { class: 'fuehler' }, werte.map(k => h('li', {}, h('span', {}, k.name), h('b', {}, `${zahl(k.temp)}°`), k.feuchte != null && tropfen(k.feuchte))))),
          l && h('section', { class: 'teil' }, h('h2', {}, 'Licht'), lampe(r, true), schieber && h('div', { class: `schieber${an ? '' : ' aus'}`, stil: { '--weit': `${an ? l.hell : 0}%` } }, schieber), l.szenen.length > 0 && h('div', { class: 'szenen' }, l.szenen.map(s => h('button', { type: 'button', 'aria-pressed': an && s.aktiv, onclick: () => { licht(rufeSzene(l, s)); ctx.neu(); } }, s.name))))));
    };

    const ohneApp = () => {
      const android = /Android/.test(navigator.userAgent);
      return h('div', { class: 'leerbild' }, h('h1', {}, 'Heizung, Klima und Licht'), h('p', {}, android ? 'Der Browser darf nicht mit der FRITZ!Box sprechen. Die Familientafel-App darf es.' : 'Diese Seite läuft in der Familientafel-App auf dem Tablet.'),
        android && [h('a', { class: 'knopf', href: 'android/familientafel.apk', download: 'familientafel.apk' }, '1. App laden und installieren'),
          h('a', { class: 'knopf leise', href: `intent://verbinden${konfig.quelle ? '?v=' + alsCode(konfig.quelle) : ''}#Intent;scheme=familientafel;package=${APP};end` }, konfig.quelle ? '2. App öffnen und Kalender übernehmen' : '2. App öffnen')]);
    };
    const nichtsVerbunden = () => h('div', { class: 'leerbild' }, h('h1', {}, 'Noch nichts verbunden'), h('p', {}, 'Im Elternbereich verbindest du FRITZ!Box, Hue und SwitchBot.'), h('button', { class: 'knopf', type: 'button', onclick: () => ctx.gehe('eltern') }, 'Zum Elternbereich'));

    return { el, update() {
      if (!inHuelle) { wennNeu(flaeche, 'ohne', ohneApp); hinweis.hidden = true; return; }
      if (zieht) return;
      aushang.update(ctx, !offen);
      const q = { 'FRITZ!Box': ctx.daten.fritz, Hue: ctx.daten.hue, SwitchBot: ctx.daten.switchbot }, alle = Object.values(q);
      const stoerung = Object.entries(q).filter(([, d]) => d.fehler).map(([n, d]) => `${n}: ${d.fehler}${d.stand ? ` Werte von ${uhrzeit(new Date(d.stand))} Uhr.` : ''}`).join(' ');
      if (meldung && Date.now() > meldung.bis) meldung = null;
      const text = meldung?.text || stoerung; hinweis.hidden = !text; hinweis.classList.toggle('gut', !!meldung && / gespeichert\./.test(meldung.text)); wennNeu(hinweis, text || '', () => text);
      const liste = raeume(ctx.daten), r = liste.find(y => y.schluessel === offen);
      if (!liste.length) { const leer = alle.every(d => d.wert?.getrennt); wennNeu(flaeche, leer ? 'leer' : 'laedt', () => (leer ? nichtsVerbunden() : h('p', { class: 'leerbild' }, stoerung ? 'Gerade kommen keine Werte an.' : 'Werte werden geladen.'))); return; }
      if (r) { wennNeu(flaeche, ['raum', r], () => einzeln(r)); return; }
      offen = null;
      // Nur die Karte neu bauen, die sich geändert hat.
      wennNeu(flaeche, 'liste' + liste.map(y => y.schluessel).join(), () => h('div', { class: `raeume${liste.length > 6 ? ' vier' : ''}`, stil: { '--spalten': liste.length > 6 ? 4 : Math.min(3, liste.length) } }, liste.map(() => h('div', { class: 'platz' }))));
      const plaetze = flaeche.firstChild.children; liste.forEach((y, i) => wennNeu(plaetze[i], y, () => karte(y)));
    } };
  },
};
