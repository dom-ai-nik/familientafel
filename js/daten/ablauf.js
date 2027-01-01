// Was "Jetzt" zeigt: die Standardansicht oder die Morgen- oder Abendroutine der Kinder.
// Von selbst kommt die Routine an Schul- und Kitatagen morgens und an Abenden davor. Sonst startet sie auf Knopfdruck.
import { speicher, tagKey, jetzt, minuteDesTages, minuten, plusTage, um, uhrVerstellt } from '../kern.js';
import { konfig, hatDienst, phase } from '../konfig.js';

const VORLAUF = 60; // so viele Minuten vor der üblichen Zeit lässt sich die Abendroutine schon starten
let probe = {};     // im Probelauf bleibt die echte Wahl von heute unberührt
const heute = d => { const z = uhrVerstellt() ? probe : speicher.lies('ablauf', {}); return z.tag === tagKey(d) ? z : { tag: tagKey(d) }; };
const dienst = d => konfig.kinder.some(k => hatDienst(k, d));
/** Hat heute schon jemand einen Schritt geschafft? */
const begonnen = (teil, d) => { const z = speicher.lies('routine', {}); return z.tag === tagKey(d) && Object.values(z[teil] || {}).some(k => k.fertig?.length); };

/** teil: welche Routine gerade passt. routine: läuft sie? knopf: lässt sich wechseln? phase: was "Jetzt" zeigt. */
export function ablauf(d = jetzt()) {
  const m = minuteDesTages(d), z = konfig.zeiten, p = phase(d), ruhig = p === 'nacht' ? 'spaet' : p;
  const teil = p === 'morgen' ? 'morgen' : m >= minuten(z.abendAb) - VORLAUF ? 'abend' : null;
  if (!teil) return { teil, routine: false, knopf: false, phase: ruhig };
  const w = heute(d)[teil];
  if (teil === 'morgen') { const routine = w ? w.routine : dienst(d); return { teil, routine, knopf: true, phase: routine ? 'morgen' : 'tag' }; }
  const offen = m < minuten(z.abendBis) + (w?.spaeter || 0);
  const routine = offen && (w ? w.routine : p === 'abend' && dienst(plusTage(d, 1)));
  return { teil, routine, knopf: routine || (m < minuten(z.nachtAb) && (m < minuten(z.abendBis) || !(begonnen('abend', d) || w?.routine))), phase: routine ? 'abend' : p === 'abend' ? 'tag' : ruhig };
}

/** Wechselt zwischen Routine und Standardansicht. Gilt bis zum Ende dieser Routine, morgen zählt wieder der Kalender. */
export function wechsle() {
  const d = jetzt(), a = ablauf(d), z = heute(d), m = minuteDesTages(d), ab = minuten(konfig.zeiten.abendAb);
  if (!a.teil) return;
  const w = z[a.teil]; let spaeter = w?.spaeter || 0;
  // Fängt der Abend später an, rückt die Bettzeit mit. Ein kurzer Blick auf die Standardansicht ändert nichts.
  if (a.teil === 'abend' && !a.routine && (!w || !begonnen('abend', d)) && m - (w && !w.routine ? w.um : ab) >= 10) spaeter = Math.max(0, Math.round((m - ab) / 5) * 5);
  z[a.teil] = { routine: !a.routine, um: m, spaeter };
  if (uhrVerstellt()) probe = z; else speicher.schreib('ablauf', z);
}

/** Bettzeit von heute, mit der Verschiebung durch einen späteren Start. */
export const bettzeit = (kind, d = jetzt()) => new Date(+um(d, kind.bett) + (heute(d).abend?.spaeter || 0) * 60000);
