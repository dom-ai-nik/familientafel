// Lohnt sich die Wäsche auf dem Balkon? Nur, wenn sie dort jetzt schneller trocknet als auf dem Ständer in der Wohnung.
// Temperatur und Feuchte messen die Sensoren drinnen und draußen. Regen, Wind und Tageslicht meldet der Wetterdienst.
import { tagKey } from '../kern.js';
import { geraete, raeume } from './haus.js';

const ZU_FEUCHT = 85;                      // Luftfeuchte in Prozent: darüber wird die Wäsche eher klamm
const REGEN_AB = 30, SPERRE = 3, BLICK = 8; // Prozent Risiko; Stunden bis zum Regen, ab denen es sich nicht lohnt; Stunden Vorschau
const DRINNEN = { grad: 20, feuchte: 50 };  // falls kein Raum einen Messwert liefert
const LUFTZUG = 0.1, WIND_OHNE = 0.5, WIND_HOECHSTENS = 3; // Luftbewegung in m/s: in der Wohnung, draußen ohne Vorhersage, Obergrenze
const GESCHUETZT = 0.4;                     // Auf dem Balkon kommt weniger Wind an als auf dem freien Feld in 10 m Höhe. Geschätzt.
const SCHLAFRAUM = /schlaf|kind|g(ä|ae)ste/i;
const DRAUSSEN = /balkon|au(ß|ss)en|drau(ß|ss)en|garten|terrasse/i;

/** Aktueller Messwert von draußen, höchstens eine Stunde alt. Sonst null. */
export function messwert(daten) {
  const q = daten.switchbot; if (!q?.wert?.klima || !(Date.now() - q.stand < 3600000)) return null;
  const gut = x => x.temp != null && x.feuchte != null;
  const k = raeume(daten).filter(r => r.draussen).flatMap(r => r.klima).find(gut)
    || geraete(daten).find(g => g.art === 'klima' && DRAUSSEN.test(g.name) && gut(g.x))?.x; // im Reiter „Zuhause“ ausgeblendet
  return k ? { grad: k.temp, feuchte: k.feuchte } : null;
}

/**
 * Wie schnell Wäsche trocknet, als Vergleichszahl. Trockene, warme und bewegte Luft hilft.
 * Sättigungsdefizit nach Magnus, Einfluss der Luftbewegung 25 + 19 v (Verdunstung an Wasserflächen),
 * dazu der Kühleffekt nach Penman: Nasser Stoff kühlt sich ab, in warmer Luft bremst das stärker.
 */
export function trockenkraft({ grad, feuchte }, wind) {
  const voll = 6.112 * Math.exp(17.62 * grad / (243.12 + grad)), steigung = voll * 17.62 * 243.12 / (243.12 + grad) ** 2, PSYCHRO = 0.66;
  return (25 + 19 * wind) * voll * (1 - Math.min(100, feuchte) / 100) * PSYCHRO / (steigung + PSYCHRO);
}

/** Der beste Platz in der Wohnung. Schlafräume zählen nicht, dort soll keine Wäsche trocknen. */
export function drinnen(daten) {
  const l = raeume(daten).filter(r => !r.draussen && !SCHLAFRAUM.test(r.name)).flatMap(r => r.klima).filter(k => k.temp != null && k.feuchte != null);
  return Math.max(...(l.length ? l.map(k => ({ grad: k.temp, feuchte: k.feuchte })) : [DRINNEN]).map(x => trockenkraft(x, LUFTZUG)));
}

const jetztIn = (l, d) => l.findIndex(x => x.um === `${tagKey(d)}T${String(d.getHours()).padStart(2, '0')}:00`);

/** Wind auf dem Balkon in m/s, im Mittel der nächsten Stunden. */
function balkonwind(q, d) {
  const l = q?.wert?.stunden || [], i = jetztIn(l, d), w = i < 0 ? [] : l.slice(i, i + SPERRE + 1).map(x => x.wind).filter(x => x != null);
  return w.length ? Math.min(WIND_HOECHSTENS, GESCHUETZT * w.reduce((a, b) => a + b, 0) / w.length) : WIND_OHNE;
}

/** Was in den nächsten Stunden dazwischenkommt: { was, in: Stunden ab jetzt, um } oder null. undefined ohne brauchbare Vorhersage. */
export function dazwischen(q, d) {
  const l = q?.wert?.stunden, i = l ? jetztIn(l, d) : -1;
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
    if (!x.hell) return { was: 'dunkel', in: dauer, um };
    if (n && x.feuchte > ZU_FEUCHT) return { was: 'zu feucht', in: dauer, um };
  }
  return null;
}

/** Das Urteil für diesen Moment. null, wenn SwitchBot nicht verbunden ist. */
export function waesche(daten, d) {
  if (!daten.switchbot?.wert?.klima) return null;
  const m = messwert(daten); if (!m) return { art: 'fehlt', titel: 'Wäsche: Wert fehlt', zeilen: ['Der Sensor draußen', 'meldet sich nicht'], messwert: null };
  const z = dazwischen(daten.wetter, d), dunkel = z?.was === 'dunkel', feucht = z?.was === 'zu feucht';
  const nein = warum => ({ art: 'nein', titel: 'Wäsche drin lassen', zeilen: [warum], messwert: m });
  if (dunkel && !z.in) return nein('Im Dunkeln wird sie klamm');
  if (m.feuchte > ZU_FEUCHT) return nein('Draußen ist es zu feucht');
  if (trockenkraft(m, balkonwind(daten.wetter, d)) <= drinnen(daten)) return nein('Drinnen trocknet sie schneller');
  if (z === undefined) return nein('Regenvorhersage fehlt gerade');
  // Vor der Dämmerung muss sie wieder rein, deshalb eine Stunde früher.
  if (z && z.in < SPERRE + (dunkel ? 1 : 0)) return nein(dunkel ? 'Heute zu spät, bald dunkel' : feucht ? `Ab ${z.um} Uhr zu feucht` : z.in ? `Ab ${z.um} Uhr ${z.was} gemeldet` : `${z.was} gemeldet`);
  const hinweis = !z ? `Bis ${(d.getHours() + BLICK) % 24} Uhr kein Regen` : dunkel ? `Bis ${z.um - 1} Uhr reinholen` : feucht ? `Ab ${z.um} Uhr zu feucht` : `Ab ${z.um} Uhr ${z.was} möglich`;
  return { art: 'ja', titel: 'Wäsche jetzt raus', zeilen: ['Trocknet schneller als drinnen', hinweis], messwert: m };
}
