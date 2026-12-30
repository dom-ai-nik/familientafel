// Kann die Wäsche jetzt auf den Balkon? Es entscheidet der Sensor draußen. Regen misst er nicht, den meldet der Wetterdienst.
import { tagKey } from '../kern.js';
import { geraete, raeume } from './haus.js';

const ZU_FEUCHT = 85, TROCKEN = 75;       // Luftfeuchte in Prozent
const LUFT_KAUM = 1, LUFT_GUT = 3;        // Wie viel Wasser die Luft noch aufnimmt, in hPa. Kalte Luft nimmt weniger auf.
const REGEN_AB = 30, SPERRE = 3, BLICK = 8; // Prozent Risiko; Stunden bis zum Regen, ab denen es sich nicht lohnt; Stunden Vorschau
const DRAUSSEN = /balkon|au(ß|ss)en|drau(ß|ss)en|garten|terrasse/i;

/** Aktueller Messwert von draußen, höchstens eine Stunde alt. Sonst null. */
export function messwert(daten) {
  const q = daten.switchbot; if (!q?.wert?.klima || !(Date.now() - q.stand < 3600000)) return null;
  const gut = x => x.temp != null && x.feuchte != null;
  const k = raeume(daten).filter(r => r.draussen).flatMap(r => r.klima).find(gut)
    || geraete(daten).find(g => g.art === 'klima' && DRAUSSEN.test(g.name) && gut(g.x))?.x; // im Reiter „Zuhause“ ausgeblendet
  return k ? { grad: k.temp, feuchte: k.feuchte } : null;
}

/** Aufnahmefähigkeit der Luft in hPa (Sättigungsdefizit nach Magnus). */
export const luftnimmt = ({ grad, feuchte }) => 6.112 * Math.exp(17.62 * grad / (243.12 + grad)) * (1 - Math.min(100, feuchte) / 100);

/** Was in den nächsten Stunden dazwischenkommt: { was, in: Stunden ab jetzt, um } oder null. undefined ohne brauchbare Vorhersage. */
export function dazwischen(q, d) {
  const l = q?.wert?.stunden, i = l ? l.findIndex(x => x.um === `${tagKey(d)}T${String(d.getHours()).padStart(2, '0')}:00`) : -1;
  if (i < 0 || !(Date.now() - q.stand < 6 * 3600000)) return undefined;
  const schneit = c => (c >= 71 && c <= 77) || c === 85 || c === 86, akut = q.wert.jetzt?.code;
  // Dasselbe Wetter, das neben der Uhr steht.
  if (akut >= 51 && Date.now() - q.stand < 2 * 3600000) return { was: schneit(akut) ? 'Schnee' : 'Regen', in: 0, um: d.getHours() };
  for (let n = 0; n <= BLICK && l[i + n]; n++) {
    const x = l[i + n], danach = l[i + n + 1], um = +x.um.slice(11, 13), dauer = Math.max(0, n - d.getMinutes() / 60);
    // Menge und Risiko nennt der Wetterdienst für die Stunde davor, deshalb zählt der nächste Eintrag.
    if (x.code >= 51 || danach?.regen > REGEN_AB || danach?.menge >= 0.1) {
      const schnee = [x, danach].some(y => y && schneit(y.code));
      return { was: schnee ? 'Schnee' : 'Regen', in: dauer, um };
    }
    if (n && x.feuchte > ZU_FEUCHT) return { was: 'zu feucht', in: dauer, um };
  }
  return null;
}

/** Das Urteil für diesen Moment. null, wenn SwitchBot nicht verbunden ist. */
export function waesche(daten, d) {
  if (!daten.switchbot?.wert?.klima) return null;
  const m = messwert(daten); if (!m) return { art: 'fehlt', titel: 'Wäsche: Wert fehlt', zeilen: ['Der Sensor draußen', 'meldet sich nicht'], messwert: null };
  const z = dazwischen(daten.wetter, d), luft = luftnimmt(m), regen = z && z.was !== 'zu feucht';
  const nein = warum => ({ art: 'nein', titel: 'Wäsche drin lassen', zeilen: [warum], messwert: m });
  if (m.feuchte > ZU_FEUCHT) return nein('Draußen ist es zu feucht');
  if (luft < LUFT_KAUM) return nein('Zu kalt, trocknet kaum');
  if (regen && z.in < SPERRE) return nein(z.in ? `Ab ${z.um} Uhr ${z.was} gemeldet` : `${z.was} gemeldet`);
  const gut = m.feuchte < TROCKEN && luft >= LUFT_GUT;
  const hinweis = z === undefined ? 'Regen nicht geprüft' : !z ? `Bis ${(d.getHours() + BLICK) % 24} Uhr kein Regen` : regen ? `Ab ${z.um} Uhr ${z.was} möglich` : `Ab ${z.um} Uhr zu feucht`;
  return { art: gut ? 'ja' : 'langsam', titel: gut ? 'Wäsche jetzt raus' : 'Wäsche kann raus', zeilen: [gut ? 'Trocknet gut' : 'Trocknet langsam', hinweis], messwert: m };
}
