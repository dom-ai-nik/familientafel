// Kinderroutine: eine Spur pro Kind, ein Schritt nach dem anderen.
import { h, wennNeu, jetzt, tagKey, um, nMinuten, speicher, sprich, klang, halten } from '../kern.js';
import { konfig, SCHRITTE, hatDienst } from '../konfig.js';
import { kitaPlan } from './abfahrten.js';
import { ablauf, bettzeit, wechsle } from '../daten/ablauf.js';
import { weg, vorfreude, schlafen, aufgaben, melde, wartet as aufgabeWartet } from '../daten/kindertag.js';
import { belohnung, feiere, frageEltern, gibFrei, nochmal } from './belohnung.js';
import { punkte, familie, nimmZurueck } from '../daten/punkte.js';
import { ZEICHEN } from '../bilder.js';
import { SCHRITTBILD, FIGUR, SZENE, TAGBILD, AUFGABENBILD } from '../kinderbilder.js';

// --- Zustand: gilt für einen Tag ------------------------------------------------
function lade() { const z = speicher.lies('routine', {}); return z.tag === tagKey(jetzt()) ? z : { tag: tagKey(jetzt()) }; }
let zustand = lade();
const stand = (teil, id) => {
  if (zustand.tag !== tagKey(jetzt())) zustand = lade();
  return ((zustand[teil] ||= {})[id] ||= { fertig: [], dran: null, zuletzt: 0 });
};
const merke = () => speicher.schreib('routine', zustand);
export function routineNeu() { zustand = { tag: tagKey(jetzt()) }; merke(); konfig.kinder.forEach(k => nochmal(k, 'morgen', 'abend')); }

export function schritte(kind, teil) {
  const liste = teil === 'morgen' ? kind.morgens : kind.abends;
  // An freien Tagen fallen die Schritte zum Losgehen weg.
  return teil === 'morgen' && !hatDienst(kind) ? liste.filter(s => s !== 'jacke' && s !== 'tasche') : liste;
}
/** Reihenfolge auf dem Weg: Geschafftes, der aktuelle Schritt, der Rest. */
function lage(kind, teil, frei) {
  const alle = schritte(kind, teil), z = stand(frei ? `frei-${teil}` : teil, kind.id);
  const fertig = z.fertig.filter(s => alle.includes(s)), offen = alle.filter(s => !fertig.includes(s));
  const dran = offen.includes(z.dran) ? z.dran : offen[0] || null;
  return { z, alle, fertig, dran, rest: offen.filter(s => s !== dran) };
}

/** Ist die Routine ganz geschafft, zur üblichen Zeit oder ohne Uhr? */
const geschafft = (kind, teil) => [false, true].some(frei => { const l = lage(kind, teil, frei); return l.alle.length && !l.dran; });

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

/** Baut eine Spur. `frei`: außerhalb der üblichen Zeit, ohne Restzeit und mit eigenen Haken. Rückgabe: Element und update(). */
export function spur(kind, nr, teil, ctx, frei = false) {
  const el = h('section', { class: 'spur', 'data-kind': nr, 'aria-label': `Routine von ${kind.name}` });
  const kopf = h('header', {}, h('h2', {}, kind.name), h('p', { class: 'rest' }));
  const mitte = h('div', { class: 'mitte' }), weg = h('div', { class: 'weg' });
  el.append(kopf, mitte, weg);
  const wartet = () => {
    const { z } = lage(kind, teil, frei);
    return Math.max(0, konfig.pause * 1000 - (Date.now() - z.zuletzt));
  };

  function schaffe(s) {
    const { z } = lage(kind, teil, frei);
    if (!z.fertig.includes(s)) z.fertig.push(s);
    z.dran = null; z.zuletzt = Date.now(); merke(); klang(teil === 'abend'); ctx.neu();
    const l = lage(kind, teil, frei);
    if (l.dran) sprich(`${kind.name}, ${SCHRITTE[s].name} ist geschafft. ${SCHRITTE[l.dran].sag}`);
    else if (belohnung(kind, teil) === 'da') feiere(kind, teil, ctx);
    else if (belohnung(kind, teil) === 'frei') sprich(`Alles geschafft, ${kind.name}.`);
    else if (belohnung(kind, teil)) sprich(`Alles geschafft, ${kind.name}. Noch deine Aufgaben, dann kommt die Überraschung.`);
    else if (teil === 'abend' && !frei) sprich(`Alles geschafft. Gute Nacht, ${kind.name}.`);
    else sprich(`Alles geschafft, ${kind.name}. Jetzt hast du freie Zeit.`);
  }
  function zurueck(s) {
    const { z } = lage(kind, teil, frei);
    z.fertig = z.fertig.filter(x => x !== s); z.dran = s; z.zuletzt = 0; merke(); ctx.neu();
    sprich(`${SCHRITTE[s].name} ist wieder offen.`);
  }

  function baueMitte(l, r) {
    if (r.unterwegs) return [h('div', { class: 'szene', bild: SZENE.haus }), h('p', { class: 'gross' }, r.satz)];
    if (!l.dran) {
      const art = belohnung(kind, teil);
      return [h('div', { class: 'szene', bild: teil === 'abend' ? SZENE.bett : SZENE.tuer }),
        h('p', { class: 'gross' }, teil === 'abend' && !frei ? `Gute Nacht, ${kind.name}` : 'Alles geschafft'),
        art ? h('button', { class: 'knopf ueberraschung', type: 'button', onclick: () => art === 'da' ? feiere(kind, teil, ctx) : art === 'frei' ? frageEltern(kind, teil, ctx) : ctx.gehe('kinder', true) }, { da: 'Überraschung ansehen', frei: 'Eltern: Freigeben', aufgaben: 'Noch deine Aufgaben' }[art])
          : h('p', { class: 'hinweis' }, frei ? '' : teil === 'abend' ? 'Ab ins Bett mit dem Buch.' : r.min > 0 ? 'Bis zum Losgehen gehört die Zeit dir.' : '')];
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
        h('span', { class: `ende ${l.dran ? '' : 'da'}`, bild: teil === 'abend' ? TAGBILD.bett : SZENE.tuer }))];
  }

  function update(plan) {
    const l = lage(kind, teil, frei), r = frei ? { satz: 'Ohne Uhr, in deinem Tempo' } : restzeit(kind, teil, plan);
    el.classList.toggle('klein', !!r.unterwegs);
    const zeig = r.min > 0 && r.min <= 120;
    wennNeu(kopf.lastChild, zeig ? r.min + r.text : r.satz || '', () => zeig ? ['noch ', h('b', {}, nMinuten(r.min)), ' ' + r.text] : r.satz ? [h('b', {}, r.satz)] : []);
    wennNeu(mitte, [l.dran, r.unterwegs, l.dran ? 0 : r.min > 0, kind.name, l.dran ? 0 : belohnung(kind, teil)], () => baueMitte(l, r));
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
export function spuren(teil, ctx, frei = false) {
  const teile = konfig.kinder.map((k, i) => spur(k, i + 1, teil, ctx, frei));
  const el = h('div', { class: 'spuren' }, teile.map(t => t.el));
  return { el, update: plan => teile.forEach(t => t.update(plan)) };
}

// --- Mein Tag ---------------------------------------------------------------------
/** Karte eines Kindes: Weg durch den Tag, Aufgaben, Vorfreude. */
function tagkarte(kind, nr, ctx) {
  const satz = h('p', { class: 'satz' }), pfad = h('ol', { class: 'pfad' }), mehr = h('p', { class: 'pfadmehr' });
  const titel = h('h3'), liste = h('ul', { class: 'aufgaben' }), heute = h('section', { class: 'kfeld' }, titel, liste);
  const bald = h('section', { class: 'kfeld' }, h('h3', {}, 'Ich freue mich auf'), h('div', { class: 'vorfreude' })), unten = h('div', { class: 'kfelder' }, heute, bald);
  const figur = h('div', { class: 'kfigur' }), name = h('h2');
  let w, a = [], v;
  /** Welche Überraschung wartet, auf die Eltern ('frei') oder nur noch auf das Kind ('da')? */
  const wartend = () => ['abend', 'aufgaben'].filter(t => t === 'aufgaben' || geschafft(kind, t)).map(t => [t, belohnung(kind, t)]).find(([, art]) => art === 'frei' || art === 'da');
  const lies = () => sprich([`${kind.name}.`, `${w.satz[0]}${w.satz[0] === 'Als Nächstes' || w.satz[0] === 'Gerade' ? ':' : ''} ${w.satz[1]}.`, ...a.filter(x => !x.fertig).map(x => x.sag), v && `${v.name}: ${schlafen(v.naechte)}.`].filter(Boolean).join(' '));
  const el = h('section', { class: 'tagkarte', 'data-kind': nr, 'aria-label': `Der Tag von ${kind.name}` },
    h('header', {}, figur, name, satz, h('button', { class: 'vorlesen', type: 'button', 'aria-label': `Den Tag von ${kind.name} vorlesen`, bild: ZEICHEN.stimme, onclick: lies })), pfad, mehr, unten);

  function knopf(x) {
    const b = h('button', { class: `aufgabe${x.fertig ? ' fertig' : x.wartet ? ' wartet' : ''}`, type: 'button', 'aria-label': x.fertig ? `${x.name}, geschafft. Halten zum Zurücknehmen.` : `${x.name}. Finger halten, wenn es geschafft ist.` },
      h('span', { class: 'kreis', bild: ring }, h('span', { class: 'bild', bild: AUFGABENBILD[x.bild] }), x.fertig && h('span', { class: 'haken', bild: ZEICHEN.haken })), h('span', { class: 'wort' }, x.name));
    halten(b, { dauer: x.fertig ? 1200 : 900, frei: () => x.fertig || !aufgabeWartet(kind), tipp: () => sprich(x.fertig ? `${x.name} ist geschafft.` : aufgabeWartet(kind) ? `${x.sag} Danach kommst du zurück.` : `${x.sag} Geschafft? Dann lass den Finger auf dem Bild.`),
      fertig: () => { melde(kind, x.was, !x.fertig); if (x.fertig) { gibFrei(kind, false); nochmal(kind, 'aufgaben'); nimmZurueck(kind, x.was); } else { klang(); sprich(wartend() ? `Alles geschafft, ${kind.name}.` : `${x.name} ist geschafft.`); } ctx.neu(); } });
    return h('li', {}, b);
  }
  return { el, update() {
    const f = ctx.daten.familie?.wert; w = weg(kind, f); a = aufgaben(kind).map(x => ({ ...x, wartet: !x.fertig && aufgabeWartet(kind) })); v = vorfreude(kind, f);
    wennNeu(figur, kind.figur, () => { const t = document.createElement('div'); t.innerHTML = FIGUR[kind.figur].bild; return t.firstChild; }); name.textContent = kind.name;
    wennNeu(satz, w.satz, () => [h('span', {}, w.satz[0]), h('b', {}, w.satz[1])]);
    pfad.style.setProperty('--n', w.punkte.length);
    wennNeu(pfad, w.punkte, () => w.punkte.map(x => h('li', { class: x.lage }, h('span', { class: 'kreis', bild: TAGBILD[x.bild] }), h('b', {}, x.name), h('small', {}, x.zeit))));
    mehr.hidden = !w.mehr; mehr.textContent = w.mehr === 1 ? 'und 1 weiterer Termin im Kalender' : `und ${w.mehr} weitere Termine im Kalender`;
    const u = wartend(); heute.hidden = !a.length; bald.hidden = !v && !u; unten.hidden = !a.length && !v && !u;
    bald.firstChild.textContent = u ? 'Deine Überraschung' : 'Ich freue mich auf';
    titel.textContent = a.every(x => x.fertig) ? 'Alles geschafft' : w.morgen ? 'Heute noch' : 'Meine Aufgaben';
    wennNeu(liste, a, () => a.map(knopf));
    wennNeu(bald.lastChild, u || v || '', () => u ? [h('span', { class: 'bild', bild: TAGBILD.geschenk }), h('div', {}, u[1] === 'frei' && h('b', {}, 'Hol Mama oder Papa'), h('button', { class: 'knopf ueberraschung', type: 'button', onclick: () => (u[1] === 'da' ? feiere : frageEltern)(kind, u[0], ctx) }, u[1] === 'da' ? 'Ansehen' : 'Freigeben'))] : v ? [h('span', { class: 'bild', bild: TAGBILD[v.bild] }), h('div', {}, h('b', {}, v.name), h('div', { class: 'monde', 'aria-hidden': 'true' }, Array.from({ length: Math.min(v.naechte, 7) }, () => h('i', { bild: TAGBILD.mond })), v.naechte > 7 && h('span', {}, '…')), h('small', {}, schlafen(v.naechte)))] : []);
  } };
}

export default {
  id: 'kinder', name: 'Kinder', zeichen: 'kinder',
  braucht: () => ['familie', ...(ablauf().teil === 'morgen' && konfig.kinder.some(k => k.ziel === 'kita' && hatDienst(k)) ? ['kita'] : [])],
  mount(ctx) {
    let lauf = null, s = null; // lauf: die offene Routine { teil, frei }
    const el = h('div', { class: 'ansicht kinder' });
    // Derselbe Bus wie auf „Jetzt“, damit beide Seiten dieselbe Restzeit zeigen.
    const plan = () => (lauf && !lauf.frei && lauf.teil === 'morgen' && ablauf().teil === 'morgen' ? kitaPlan(ctx) : null);
    const passt = (teil, a = ablauf()) => a.teil === teil && a.knopf;
    const karten = konfig.kinder.map((k, i) => tagkarte(k, i + 1, ctx));
    const knoepfe = [['morgen', 'Morgenroutine', TAGBILD.frei], ['abend', 'Abendroutine', TAGBILD.mond]].map(([teil, name, bild]) => {
      const text = h('small'), b = h('button', { type: 'button', bild, onclick: () => starte(teil) }, h('span', {}, h('b', {}, name), text));
      return { b, update() { const a = ablauf(), p = passt(teil, a); b.classList.toggle('passt', p && !konfig.kinder.every(k => geschafft(k, teil))); text.textContent = p && a.routine ? 'läuft gerade, öffnen' : p ? 'jetzt starten' : 'starten'; } };
    });
    const ptext = h('small'), pknopf = h('button', { type: 'button', bild: TAGBILD.punkt, onclick: () => ctx.gehe('punkte') }, h('span', {}, h('b', {}, 'Punkte'), ptext));
    knoepfe.push({ b: pknopf, update() { ptext.textContent = konfig.kinder.some(k => punkte(k).da) || familie().da ? 'Ziel geschafft!' : 'ansehen'; } });
    const uebersicht = h('div', { class: 'meintag' }, h('div', { class: 'tagkarten' }, karten.map(k => k.el)), h('div', { class: 'starter' }, knoepfe.map(k => k.b)));

    /** Zur üblichen Zeit läuft dieselbe Routine wie auf „Jetzt“. Sonst läuft sie nur hier und ohne Uhr. */
    function starte(teil) {
      const a = ablauf(), frei = !passt(teil, a);
      if (!frei && !a.routine) wechsle();
      // Ist die freie Routine ganz geschafft, beginnt sie beim nächsten Start von vorn.
      if (frei && konfig.kinder.every(k => !lage(k, teil, true).dran)) { stand(`frei-${teil}`, ''); zustand[`frei-${teil}`] = {}; merke(); }
      lauf = { teil, frei }; s = spuren(teil, ctx, frei);
      el.replaceChildren(h('div', { class: 'laufkopf' }, h('button', { class: 'knopf leise', type: 'button', onclick: () => { lauf = s = null; el.replaceChildren(uebersicht); ctx.takt(); } }, 'Zurück zu „Mein Tag“'), h('h1', {}, teil === 'morgen' ? 'Morgenroutine' : 'Abendroutine')), h('div', { class: 'fuell' }, s.el));
      ctx.takt();
    }
    el.append(uebersicht);
    return { el, laeuft: () => !!lauf, update() { if (s) s.update(plan()); else { karten.forEach(k => k.update()); knoepfe.forEach(k => k.update()); } } };
  },
};
