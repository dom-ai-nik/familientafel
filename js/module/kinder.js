// Kinderroutine: eine Spur pro Kind, ein Schritt nach dem anderen.
import { h, wennNeu, jetzt, tagKey, um, minuteDesTages, nMinuten, speicher, sprich, klang, halten } from '../kern.js';
import { konfig, SCHRITTE, hatDienst } from '../konfig.js';
import { kitaPlan } from './abfahrten.js';
import { ablauf, bettzeit } from '../daten/ablauf.js';
import { SCHRITTBILD, FIGUR, SZENE, ZEICHEN } from '../bilder.js';

// --- Zustand: gilt für einen Tag ------------------------------------------------
function lade() { const z = speicher.lies('routine', {}); return z.tag === tagKey(jetzt()) ? z : { tag: tagKey(jetzt()) }; }
let zustand = lade();
const stand = (teil, id) => {
  if (zustand.tag !== tagKey(jetzt())) zustand = lade();
  return ((zustand[teil] ||= {})[id] ||= { fertig: [], dran: null, zuletzt: 0 });
};
const merke = () => speicher.schreib('routine', zustand);
export function routineNeu() { zustand = { tag: tagKey(jetzt()) }; merke(); }

export function schritte(kind, teil) {
  const liste = teil === 'morgen' ? kind.morgens : kind.abends;
  // An freien Tagen fallen die Schritte zum Losgehen weg.
  return teil === 'morgen' && !hatDienst(kind) ? liste.filter(s => s !== 'jacke' && s !== 'tasche') : liste;
}
/** Reihenfolge auf dem Weg: Geschafftes, der aktuelle Schritt, der Rest. */
function lage(kind, teil) {
  const alle = schritte(kind, teil), z = stand(teil, kind.id);
  const fertig = z.fertig.filter(s => alle.includes(s)), offen = alle.filter(s => !fertig.includes(s));
  const dran = offen.includes(z.dran) ? z.dran : offen[0] || null;
  return { z, alle, fertig, dran, rest: offen.filter(s => s !== dran) };
}

/** Text und Zustand der Restzeit. `plan` liefert für das Kita-Kind den Bus. */
export function restzeit(kind, teil, plan) {
  const d = jetzt();
  if (teil === 'abend') {
    const bett = bettzeit(kind, d), m = Math.ceil((bett - d) / 60000);
    return m > 0 ? { min: m, bis: bett, text: 'bis zum Bett' } : { min: 0, satz: 'Schlafenszeit' };
  }
  if (!hatDienst(kind)) return { satz: 'Heute ist frei' };
  const los = kind.ziel === 'kita' && plan?.los ? plan.los : um(d, kind.los), s = (los - d) / 1000;
  // Zum Bus wird wie in der Busliste abgerundet, sonst stünden dort und hier verschiedene Minuten.
  const bus = kind.ziel === 'kita' && !!plan?.los, rest = bus ? Math.floor(s / 60) : Math.ceil(s / 60);
  if (rest > 0) return { min: rest, bis: los, text: kind.ziel === 'kita' ? 'bis wir losgehen' : 'bis zur Schule' };
  if (s > -300 || (kind.ziel === 'kita' && ablauf(d).teil === 'morgen')) return { min: 0, satz: 'Jetzt losgehen' };
  return { unterwegs: true, satz: kind.ziel === 'kita' ? 'Unterwegs zur Kita' : 'Unterwegs zur Schule' };
}

const ring = '<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47"/></svg>';

/** Baut eine Spur. Rückgabe: Element und update(). */
export function spur(kind, nr, teil, ctx) {
  const el = h('section', { class: 'spur', 'data-kind': nr, 'aria-label': `Routine von ${kind.name}` });
  const kopf = h('header', {}, h('h2', {}, kind.name), h('p', { class: 'rest' }));
  const mitte = h('div', { class: 'mitte' }), weg = h('div', { class: 'weg' });
  el.append(kopf, mitte, weg);
  const wartet = () => {
    const { z } = lage(kind, teil);
    return Math.max(0, konfig.pause * 1000 - (Date.now() - z.zuletzt));
  };

  function schaffe(s) {
    const { z } = lage(kind, teil);
    if (!z.fertig.includes(s)) z.fertig.push(s);
    z.dran = null; z.zuletzt = Date.now(); merke(); klang(teil === 'abend'); ctx.neu();
    const l = lage(kind, teil);
    if (l.dran) sprich(`${kind.name}, ${SCHRITTE[s].name} ist geschafft. ${SCHRITTE[l.dran].sag}`);
    else if (teil === 'abend') sprich(`Alles geschafft. Gute Nacht, ${kind.name}.`);
    else sprich(`Alles geschafft, ${kind.name}. Jetzt hast du freie Zeit.`);
  }
  function zurueck(s) {
    const { z } = lage(kind, teil);
    z.fertig = z.fertig.filter(x => x !== s); z.dran = s; z.zuletzt = 0; merke(); ctx.neu();
    sprich(`${SCHRITTE[s].name} ist wieder offen.`);
  }

  function baueMitte(l, r) {
    if (r.unterwegs) return [h('div', { class: 'szene', bild: SZENE.haus }), h('p', { class: 'gross' }, r.satz)];
    if (!l.dran) {
      return [h('div', { class: 'szene', bild: teil === 'abend' ? SZENE.bett : SZENE.tuer }),
        h('p', { class: 'gross' }, teil === 'abend' ? `Gute Nacht, ${kind.name}` : 'Alles geschafft'),
        h('p', { class: 'hinweis' }, teil === 'abend' ? 'Ab ins Bett mit dem Buch.' : r.min > 0 ? 'Bis zum Losgehen gehört die Zeit dir.' : '')];
    }
    const s = SCHRITTE[l.dran];
    const knopf = h('button', { class: 'schritt', type: 'button', 'aria-label': `${s.name}. Finger halten, wenn es geschafft ist.`, bild: ring }, h('span', { class: 'bild', bild: SCHRITTBILD[l.dran] }));
    halten(knopf, {
      frei: () => wartet() === 0,
      fertig: () => schaffe(l.dran),
      tipp: () => sprich(wartet() ? `${s.sag} Danach kommst du zurück.` : `${s.sag} Geschafft? Dann lass den Finger auf dem Bild.`),
    });
    return [knopf, h('p', { class: 'gross' }, s.name),
      h('button', { class: 'vorlesen', type: 'button', 'aria-label': `${s.name} vorlesen`, bild: ZEICHEN.stimme, onclick: () => sprich(`${kind.name}, ${s.sag} Geschafft? Dann lass den Finger auf dem Bild.`) }),
      h('p', { class: 'hinweis' })];
  }

  function baueWeg(l) {
    const n = l.alle.length, stein = (s, art) => {
      const b = h('button', { class: `stein ${art}`, type: 'button', bild: SCHRITTBILD[s],
        'aria-label': art === 'fertig' ? `${SCHRITTE[s].name}, geschafft. Halten zum Zurücknehmen.` : `${SCHRITTE[s].name}${art === 'dran' ? ', gerade dran' : ' zuerst machen'}` });
      if (art === 'fertig') { b.append(h('span', { class: 'haken', bild: ZEICHEN.haken })); halten(b, { dauer: 1200, fertig: () => zurueck(s), tipp: () => sprich(`${SCHRITTE[s].name} ist geschafft.`) }); }
      else b.addEventListener('click', () => { if (art === 'offen') { l.z.dran = s; merke(); ctx.neu(); } sprich(SCHRITTE[s].sag); });
      return b;
    };
    weg.style.setProperty('--ort', (l.fertig.length + 0.5) / (n + 1));
    return [h('div', { class: 'gleis' }), h('div', { class: 'figur', bild: FIGUR[kind.figur].bild }),
      h('div', { class: 'steine', stil: { '--n': n + 1 } }, l.fertig.map(s => stein(s, 'fertig')), l.dran && stein(l.dran, 'dran'), l.rest.map(s => stein(s, 'offen')),
        h('span', { class: `ende ${l.dran ? '' : 'da'}`, bild: teil === 'abend' ? SZENE.bett : SZENE.tuer }))];
  }

  function update(plan) {
    const l = lage(kind, teil), r = restzeit(kind, teil, plan);
    el.classList.toggle('klein', !!r.unterwegs);
    const zeig = r.min > 0 && r.min <= 120;
    wennNeu(kopf.lastChild, zeig ? r.min + r.text : r.satz || '', () => zeig ? ['noch ', h('b', {}, nMinuten(r.min)), ' ' + r.text] : r.satz ? [h('b', {}, r.satz)] : []);
    wennNeu(mitte, [l.dran, r.unterwegs, l.dran ? 0 : r.min > 0, kind.name], () => baueMitte(l, r));
    weg.hidden = !!r.unterwegs;
    const vorher = weg.style.getPropertyValue('--ort');
    if (wennNeu(weg, [l.fertig, l.dran, l.rest, kind.figur], () => baueWeg(l)) && vorher) { // Figur und Gleis fahren vom alten zum neuen Ort
      const ziel = weg.style.getPropertyValue('--ort');
      weg.style.setProperty('--ort', vorher); weg.querySelector('.figur').getBoundingClientRect(); weg.style.setProperty('--ort', ziel);
    }
    const w = wartet() > 0, hin = l.dran && mitte.querySelector('.hinweis');
    mitte.querySelector('.schritt')?.classList.toggle('wartet', w);
    if (hin) wennNeu(hin, w ? 'w' : 'b', () => w ? 'Erst machen, dann zurückkommen.' : 'Geschafft? Finger drauflassen.');
  }
  return { el, update };
}

/** Mehrere Spuren nebeneinander. */
export function spuren(teil, ctx) {
  const teile = konfig.kinder.map((k, i) => spur(k, i + 1, teil, ctx));
  const el = h('div', { class: 'spuren' }, teile.map(t => t.el));
  return { el, update: plan => teile.forEach(t => t.update(plan)) };
}

export default {
  id: 'kinder', name: 'Kinder', zeichen: 'kinder',
  braucht: () => (ablauf().teil === 'morgen' && konfig.kinder.some(k => k.ziel === 'kita' && hatDienst(k)) ? ['kita'] : []),
  mount(ctx) {
    let teil = minuteDesTages(jetzt()) < 14 * 60 ? 'morgen' : 'abend', s;
    const platz = h('div', { class: 'fuell' });
    const wahl = h('div', { class: 'umschalter', role: 'group', 'aria-label': 'Tageszeit' }, [['morgen', 'Morgens'], ['abend', 'Abends']].map(([t, n]) =>
      h('button', { type: 'button', 'data-t': t, onclick: () => { teil = t; zeige(); } }, n)));
    // Derselbe Bus wie auf „Jetzt“, damit beide Seiten dieselbe Restzeit zeigen.
    const plan = () => (teil === 'morgen' && ablauf().teil === 'morgen' ? kitaPlan(ctx) : null);
    const zeige = () => {
      s = spuren(teil, ctx); platz.replaceChildren(s.el); s.update(plan());
      wahl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === teil));
    };
    zeige();
    return { el: h('div', { class: 'ansicht kinder' }, wahl, platz), update: () => s.update(plan()) };
  },
};
