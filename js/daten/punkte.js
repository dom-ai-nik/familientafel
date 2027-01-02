// Punkte der Kinder: Jede von den Eltern freigegebene Aufgabe zählt einen Punkt, für das eigene Ziel und für das Familienziel.
// Ziele und Belohnungen legen die Eltern fest.
import { jetzt, speicher, tagKey } from '../kern.js';
import { konfig } from '../konfig.js';
import { aufgaben } from './kindertag.js';

const lies = () => speicher.lies('punkte', {});
const LEER = { stand: 0, gesehen: 0, tag: '', heute: [], geschafft: [], buch: [] };
/** Liest den Stand eines Kindes, ändert ihn mit f und rechnet dieselbe Änderung ins Familienziel. */
function aendereStand(kind, f) {
  const z = lies(), p = { ...structuredClone(LEER), ...z[kind.id] }, tag = tagKey(jetzt()), vorher = p.stand;
  if (p.tag !== tag) { p.tag = tag; p.heute = []; }
  const zaehlt = f(p, tag) !== false, d = zaehlt ? p.stand - vorher : 0;
  // Nur ein Plus fährt sichtbar. Ein Minus ist eine Korrektur der Eltern und steht einfach da.
  p.gesehen = Math.min(p.gesehen, p.stand); p.buch = p.buch.slice(0, 20); z[kind.id] = p;
  const fam = z.familie ||= { teile: {}, gesehen: 0, geschafft: [] };
  fam.teile[kind.id] = Math.max(0, (fam.teile[kind.id] || 0) + d); fam.gesehen = Math.min(fam.gesehen, summe(fam));
  speicher.schreib('punkte', z);
}
const summe = fam => Object.values(fam.teile).reduce((a, b) => a + b, 0);
/** Mehrere Änderungen gleicher Art am selben Tag stehen als eine Zeile im Verlauf. */
const notiere = (p, tag, art, d) => { const i = p.buch.findIndex(x => x.tag === tag && x.art === art), n = (i < 0 ? 0 : p.buch.splice(i, 1)[0].n) + d; if (n) p.buch.unshift({ tag, n, art }); };
const blick = (stand, ziel, lohn, bild, x) => ({ stand, ziel, lohn, bild, rest: Math.max(0, ziel - stand), anteil: Math.min(1, stand / ziel), da: stand >= ziel, gesehen: x.gesehen, geschafft: x.geschafft });

export function punkte(kind) { const p = { ...LEER, ...lies()[kind.id] }; return { ...blick(p.stand, kind.punkteziel, kind.punktelohn, kind.punktebild, p), buch: p.buch }; }
export function familie() { const f = { teile: {}, gesehen: 0, geschafft: [], ...lies().familie }, z = konfig.familienziel; return { ...blick(summe(f), z.punkteziel, z.punktelohn, z.punktebild, f), teile: konfig.kinder.map(k => f.teile[k.id] || 0) }; }

/** Heute erledigte Aufgaben, für die es noch keinen Punkt gab. */
export function offen(kind) { const p = lies()[kind.id], da = p?.tag === tagKey(jetzt()) ? p.heute : []; return aufgaben(kind).filter(a => a.fertig && !da.includes(a.was)); }
/** Erledigte Aufgaben gutschreiben, auch wenn erst ein Teil geschafft ist. Keine zählt doppelt. */
export function schreibGut(kind) {
  const neu = offen(kind).map(a => a.was); if (!neu.length) return;
  aendereStand(kind, (p, tag) => { p.heute.push(...neu); p.stand += neu.length; notiere(p, tag, 'aufgaben', neu.length); });
}
/** Haken zurückgenommen: Der Punkt dafür geht wieder weg, außer er ist schon eingelöst. */
export function nimmZurueck(kind, was) { aendereStand(kind, (p, tag) => { if (p.heute.includes(was) && p.stand > 0) { p.heute = p.heute.filter(x => x !== was); p.stand--; notiere(p, tag, 'aufgaben', -1); } }); }
/** Plus oder Minus von Hand. */
export function aendere(kind, n) { aendereStand(kind, (p, tag) => { const d = Math.max(-p.stand, n); p.stand += d; notiere(p, tag, 'hand', d); }); }
/** Belohnung bekommen: Das Ziel wird abgezogen, was darüber liegt, bleibt. Das Bild der Belohnung bleibt auf der Karte stehen. */
export function loeseEin(kind) {
  if (!punkte(kind).da) return;
  aendereStand(kind, (p, tag) => { p.stand -= kind.punkteziel; p.geschafft.push({ tag, bild: kind.punktebild }); p.buch.unshift({ tag, n: -kind.punkteziel, art: 'lohn' }); return false; });
}
export function loeseFamilieEin() {
  const f = familie(); if (!f.da) return; const z = lies(), rest = f.stand - f.ziel, erster = Math.round(rest * f.teile[0] / f.stand);
  z.familie = { teile: Object.fromEntries(konfig.kinder.map((k, i) => [k.id, i === 0 ? erster : i === 1 ? rest - erster : 0])), gesehen: rest, geschafft: [...z.familie.geschafft, { tag: tagKey(jetzt()), bild: f.bild }] };
  speicher.schreib('punkte', z);
}
/** Die Kinder haben die Fahrt zum neuen Stand gesehen. */
export function gesehen() { const z = lies(); for (const k of konfig.kinder) if (z[k.id]) z[k.id].gesehen = z[k.id].stand; if (z.familie) z.familie.gesehen = summe(z.familie); speicher.schreib('punkte', z); }
