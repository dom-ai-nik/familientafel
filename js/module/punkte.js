// Punkteseite der Kinder: oben das gemeinsame Familienziel, darunter je Kind eine Karte mit Stand, Strecke und Belohnung.
// Erreichbar über die Seite „Kinder“ und nach jeder Freigabe der Aufgaben.
import { h, wennNeu, jetzt, tagKey, plusTage, klang } from '../kern.js';
import { konfig, sichere } from '../konfig.js';
import { punkte, familie, aendere, loeseEin, loeseFamilieEin, offen, schreibGut, gesehen } from '../daten/punkte.js';
import { rechentor } from './belohnung.js';
import { FIGUR, LOHNBILD, TAGBILD } from '../kinderbilder.js';

const mehrzahl = n => `${n} ${Math.abs(n) === 1 ? 'Punkt' : 'Punkte'}`;
const bei = n => `bei ${n} ${n === 1 ? 'Punkt' : 'Punkten'}`;
const wann = tag => tag === tagKey(jetzt()) ? 'heute' : tag === tagKey(plusTage(jetzt(), -1)) ? 'gestern' : tag.slice(8) + '.' + tag.slice(5, 7) + '.';
const WAS = { aufgaben: 'Aufgaben', hand: 'von Hand', lohn: 'eingelöst' };
const bild = k => (LOHNBILD[k] || LOHNBILD.geschenk).bild;
/** Die letzten geschafften Belohnungen. Sie bleiben stehen, wenn die Figur nach dem Einlösen wieder am Start ist. */
const sammlung = (liste, max) => [liste.slice(-max).map(x => h('span', { class: 'bild', bild: bild(x.bild) })), liste.length > max && h('b', {}, `+${liste.length - max}`)];
const restsatz = p => p.da ? [h('b', {}, 'Ziel geschafft!')] : [h('span', {}, 'Bis zum Ziel'), h('b', {}, `noch ${mehrzahl(p.rest)}`)];

function karte(kind, nr) {
  const zahl = h('b'), rest = h('p', { class: 'satz' }), plus = h('span', { class: 'plus' }), strecke = h('div', { class: 'strecke' }), ziel = h('div', { class: 'vorfreude' }), schon = h('div', { class: 'sammlung' });
  const el = h('section', { class: 'tagkarte punktkarte', 'data-kind': nr, 'aria-label': `Punkte von ${kind.name}` },
    h('header', {}, h('h2', {}, kind.name), rest, h('p', { class: 'zahl' }, plus, h('span', { class: 'bild', bild: TAGBILD.punkt }), zahl)), strecke,
    h('div', { class: 'kfelder' }, h('section', { class: 'kfeld' }, h('h3', {}, 'Mein Ziel'), ziel), h('section', { class: 'kfeld' }, h('h3', {}, 'Schon geschafft'), schon)));
  return { el, update(alt) {
    const p = punkte(kind), s = alt ? p.gesehen : p.stand;
    zahl.textContent = s; strecke.style.setProperty('--ort', Math.min(1, s / p.ziel)); plus.textContent = !alt && el.classList.contains('faehrt') ? plus.textContent : p.stand > s ? `+${p.stand - s}` : '';
    wennNeu(rest, [p.da, p.rest], () => restsatz(p));
    wennNeu(strecke, [kind.figur, p.ziel, p.bild], () => [h('div', { class: 'bahn' }, p.ziel <= 30 && Array.from({ length: p.ziel - 1 }, (_, i) => h('i', { style: `left:${(i + 1) / p.ziel * 100}%` }))), h('div', { class: 'laeufer', bild: FIGUR[kind.figur].bild }), h('div', { class: 'zielbild', bild: bild(p.bild) })]);
    wennNeu(ziel, [p.lohn, p.ziel, p.da, p.bild], () => [h('span', { class: 'bild', bild: bild(p.bild) }), h('div', {}, h('b', {}, p.lohn || 'Noch offen'), h('small', {}, p.da ? 'Hol Mama oder Papa' : p.lohn ? bei(p.ziel) : 'Mama und Papa legen es fest'))]);
    wennNeu(schon, p.geschafft, () => p.geschafft.length ? sammlung(p.geschafft, 6) : h('small', {}, 'Hier sammelst du geschaffte Ziele.'));
  } };
}

/** Alle zahlen auf dieselbe Strecke ein, jedes Kind mit seiner Farbe. */
function familienkarte() {
  const rest = h('p', { class: 'satz' }), zahl = h('b'), strecke = h('div', { class: 'strecke' }), lohn = h('p', { class: 'famlohn' }), schon = h('div', { class: 'sammlung' });
  const el = h('section', { class: 'famkarte', 'aria-label': 'Familienziel' }, h('header', {}, h('h2', {}, 'Zusammen'), rest, schon, h('p', { class: 'zahl' }, h('span', { class: 'bild', bild: TAGBILD.punkt }), zahl)), strecke, lohn);
  return { el, update(alt) {
    const f = familie(), s = alt ? f.gesehen : f.stand, q = f.stand ? s / f.stand : 0, teil = n => Math.min(1, f.teile.slice(0, n).reduce((a, b) => a + b, 0) * q / f.ziel);
    zahl.textContent = s; wennNeu(rest, [f.da, f.rest], () => restsatz(f)); wennNeu(schon, f.geschafft, () => sammlung(f.geschafft, 3));
    wennNeu(strecke, [f.bild, f.ziel], () => [h('div', { class: 'bahn' }, h('i', { class: 't2' }), h('i', { class: 't1' })), h('div', { class: 'zielbild', bild: bild(f.bild) })]);
    strecke.style.setProperty('--t1', teil(1)); strecke.style.setProperty('--t2', teil(2));
    lohn.textContent = f.lohn ? `${f.lohn} ${bei(f.ziel)}` : 'Mama und Papa legen die Belohnung fest';
  } };
}

/** Für Eltern, hinter der Rechenaufgabe. z: kind oder konfig.familienziel. */
let nr = 0;
function regler(titel, z, kind) {
  const el = h('section', { class: 'block punktregler' }), id = 'lohn' + nr++;
  const schritt = (text, wert, tipp) => h('div', { class: 'einstellung' }, h('span', {}, text), h('div', { class: 'stufen', role: 'group', 'aria-label': `${text}, ${titel}` },
    [-5, -1].map(n => h('button', { class: 'knopf leise', type: 'button', onclick: () => tipp(n) }, `−${-n}`)), h('output', {}, wert), [1, 5].map(n => h('button', { class: 'knopf leise', type: 'button', onclick: () => tipp(n) }, `+${n}`))));
  const male = () => {
    const p = kind ? punkte(kind) : familie(), neu = kind ? offen(kind) : [];
    const feld = h('input', { id, type: 'text', maxlength: 40, placeholder: 'zum Beispiel Eis essen', value: z.punktelohn, oninput: e => { z.punktelohn = e.target.value.trim(); sichere(); } });
    el.replaceChildren(h('h2', {}, titel), ...[
      neu.length && h('button', { class: 'knopf einloesen', type: 'button', onclick: () => { schreibGut(kind); male(); } }, `Erledigt: ${neu.map(a => a.name).join(', ')}. ${mehrzahl(neu.length)} geben`),
      p.da && h('button', { class: 'knopf einloesen', type: 'button', onclick: () => { kind ? loeseEin(kind) : loeseFamilieEin(); male(); } }, `Belohnung bekommen, ${mehrzahl(p.ziel)} abziehen`),
      kind && schritt('Punkte', p.stand, n => { aendere(kind, n); male(); }),
      schritt('Ziel', p.ziel, n => { z.punkteziel = Math.max(1, Math.min(200, z.punkteziel + n)); sichere(); male(); }),
      h('div', { class: 'einstellung' }, h('label', { for: id }, 'Belohnung'), feld),
      // Das Bild trägt seinen Namen ein, solange die Eltern nichts Eigenes geschrieben haben.
      h('div', { class: 'figuren', role: 'group', 'aria-label': `Bild der Belohnung, ${titel}` }, Object.entries(LOHNBILD).map(([k, v]) => h('button', { type: 'button', 'aria-label': v.name, 'aria-pressed': z.punktebild === k, bild: v.bild,
        onclick: () => { if (!z.punktelohn || Object.values(LOHNBILD).some(x => x.name === z.punktelohn)) z.punktelohn = v.name; z.punktebild = k; sichere(); male(); } }))),
      kind && p.buch.length && h('p', { class: 'erklaer' }, 'Zuletzt: ' + p.buch.slice(0, 4).map(x => `${x.n > 0 ? '+' : '−'}${Math.abs(x.n)} ${WAS[x.art]} (${wann(x.tag)})`).join(', ')),
    ].filter(Boolean));
  };
  male(); return el;
}

export default {
  id: 'punkte', name: 'Punkte', unter: 'kinder',
  braucht: () => [],
  mount(ctx) {
    const karten = [familienkarte(), ...konfig.kinder.map((k, i) => karte(k, i + 1))], el = h('div', { class: 'ansicht punktseite' });
    const knopf = (text, tipp) => h('button', { class: 'knopf leise', type: 'button', onclick: tipp }, text);
    let wartet = false; // solange die Fahrt noch nicht begonnen hat, steht die Figur am alten Ort
    const zeige = () => {
      el.replaceChildren(h('div', { class: 'laufkopf' }, knopf('Zurück zu „Mein Tag“', () => ctx.gehe('kinder')), h('h1', {}, 'Punkte'), knopf('Für Eltern', () => el.replaceChildren(rechentor(stelle, zeige)))), h('div', { class: 'punktkarten' }, karten.map(k => k.el)));
      const neu = konfig.kinder.map(k => { const p = punkte(k); return p.stand > p.gesehen; });
      karten.forEach(k => { k.el.classList.remove('faehrt'); k.update(true); });
      if (!neu.some(Boolean)) { gesehen(); karten.forEach(k => k.update()); return; }
      wartet = true;
      setTimeout(() => { wartet = false; if (!el.isConnected || !el.querySelector('.punktkarten')) return; karten.slice(1).forEach((k, i) => k.el.classList.toggle('faehrt', neu[i])); gesehen(); karten.forEach(k => k.update()); klang(); }, 900);
    };
    const stelle = () => el.replaceChildren(h('div', { class: 'laufkopf' }, knopf('Fertig', zeige), h('h1', {}, 'Punkte für Eltern')), h('div', { class: 'reglerliste' }, konfig.kinder.map(k => regler(k.name, k, k)), regler('Zusammen', konfig.familienziel), h('p', { class: 'erklaer' }, 'Jede freigegebene Aufgabe zählt einen Punkt, für das eigene Ziel und für das gemeinsame.')));
    zeige();
    return { el, update() { karten.forEach(k => k.update(wartet)); } };
  },
};
