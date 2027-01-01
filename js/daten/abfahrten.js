// Live-Abfahrten aus dem offenen Auskunftsdienst des VVO.
import { jetzt } from '../kern.js';

export const HALTE = {
  plauen:    { id: '33000166', name: 'S-Bahnhof Plauen' },
  altplauen: { id: '33000157', name: 'Altplauen' },
};
export const nachLoebtau = a => /Löbtau/.test(a.ziel);
/** S-Bahn und Regionalbahn, also kein Bus. */
export const istZug = a => a.art === 'SuburbanRailway' || a.art === 'Train' || /^(S|RB|RE)\s?\d/.test(a.linie);
/** Züge stadtauswärts über Freital, Tharandt und Freiberg, auch wenn sie erst dahinter enden. */
export const stadtauswaerts = a => istZug(a) && /Freital|Tharandt|Edle Krone|Klingenberg|Colmnitz|Bobritzsch|Muldenhütten|Freiberg|Oederan|Flöha|Chemnitz|Hohenstein|Egidien|Glauchau|Zwickau|^Hof\b/.test(a.ziel);
/** Ab Altplauen zählt nur die 160. 62, 63 und 85 fahren auch ab S-Bahnhof Plauen, der näher liegt. */
export const einstieg = a => a.halt !== 'altplauen' || a.linie === '160';

const zeit = s => { const m = /\((\d+)/.exec(s || ''); return m ? new Date(+m[1]) : null; };

/** Holt die nächsten Abfahrten einer Haltestelle, sortiert nach echter Abfahrt. */
export async function holeAbfahrten(halt, ab = null) {
  const koerper = { stopid: HALTE[halt].id, limit: 60, isarrival: false, shorttermchanges: true };
  if (ab) koerper.time = ab.toISOString();
  const stopp = new AbortController(), wecker = setTimeout(() => stopp.abort(), 9000);
  try {
    const r = await fetch('https://webapi.vvo-online.de/dm', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(koerper), signal: stopp.signal, cache: 'no-store',
    });
    if (!r.ok) throw new Error('VVO antwortet mit ' + r.status);
    const d = await r.json();
    if (d.Status?.Code !== 'Ok') throw new Error('VVO meldet ' + d.Status?.Code);
    return (d.Departures || []).map(x => {
      const plan = zeit(x.ScheduledTime), echt = zeit(x.RealTime);
      return { halt, linie: x.LineName, ziel: (x.Direction || '').replace(/,?\s*Hauptbahnhof/, ' Hbf'), art: x.Mot, steig: x.Platform?.Name || '', plan: +plan, ab: +(echt || plan), live: !!echt,
        spaet: echt ? Math.round((echt - plan) / 60000) : 0, aus: /cancel/i.test(x.State || '') };
    }).filter(a => a.ab).sort((a, b) => a.ab - b.ab);
  } finally { clearTimeout(wecker); }
}

/** Alles, was noch zu Fuß erreichbar ist. */
export function erreichbar(liste, weg, fruehestens = null) {
  const start = Math.max(+jetzt(), fruehestens ? +fruehestens : 0);
  return liste.filter(a => a.ab - weg[a.halt] * 60000 >= start - 30000);
}
