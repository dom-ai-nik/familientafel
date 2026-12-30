// Lohnt es sich, jetzt Wäsche auf den Balkon zu hängen? Balkonsensor für jetzt, Vorhersage für die nächsten Stunden.
import { tagKey, plusTage, uhrVerstellt } from '../kern.js';
import { geraete, raeume } from './haus.js';

// Eichung für einen offenen, nicht überdachten Nordbalkon am Innenhof. Sonne zählt nicht mit.
const HOFWIND = 0.35;    // Anteil des Windes aus 10 Metern Höhe, der im Hof ankommt
const HAENGUNG = 0.33;   // Wäsche hängt dicht, sie trocknet langsamer als ein freies Tuch
const WASSER = 0.15;     // Liter je Quadratmeter nach dem Schleudern, gemischte Ladung
const REGEN_AB = 30;     // Prozent, ab hier gilt eine Stunde als nass
const GANZ_TROCKEN = 1.15; // mit Reserve für dicke Teile
const VORTROCKNEN_AB = 0.4, STUNDEN_MIN = 2, HEUTE_AB = 8, SONST_AB = 9, SPAETESTENS = 20;

/** Sättigungsdampfdruck in hPa (Magnus). Sensor und Vorhersage beziehen die Luftfeuchte auf Wasser, gefrorene Wäsche trocknet über Eis. */
const satt = t => 6.112 * Math.exp(17.62 * t / (243.12 + t));
const sattStoff = t => (t >= 0 ? satt(t) : 6.112 * Math.exp(22.46 * t / (272.62 + t)));

/** Anteil der Wäsche, der in einer Stunde trocknet. Feuchte Wäsche kühlt sich ab, deshalb zählt nur ein Teil des Sättigungsdefizits. */
export function trockenrate({ grad, feuchte, wind }) {
  const es = sattStoff(grad), defizit = Math.max(0, es - satt(grad) * Math.min(100, feuchte) / 100), steigung = 4284 * es / (243.12 + grad) ** 2, zug = defizit * 0.66 / (steigung + 0.66);
  const luft = 3.6 * (4 + 5 * Math.max(0.1, wind / 3.6 * HOFWIND)); // Kilogramm Luft je Quadratmeter und Stunde
  return 2 * luft * 0.622 * zug / 1013 * HAENGUNG / WASSER;
}

/** Messwert vom Balkon, höchstens eine Stunde alt. */
export function balkon(daten) {
  const q = daten.switchbot; if (uhrVerstellt() || !q?.wert?.klima || !(Date.now() - q.stand < 3600000)) return null;
  const k = raeume(daten).filter(r => r.draussen).flatMap(r => r.klima).find(x => x.feuchte != null && x.temp != null);
  if (k) return { grad: k.temp, feuchte: k.feuchte };
  const g = geraete(daten).find(x => x.art === 'klima' && /balkon|au(ß|ss)en|drau(ß|ss)en/i.test(x.name) && x.x.feuchte != null); // im Reiter „Zuhause“ ausgeblendet
  return g ? { grad: g.x.temp, feuchte: g.x.feuchte } : null;
}

const std = x => +x.um.slice(11, 13);
/** Eine Stunde vor Sonnenuntergang muss alles drin sein, sonst legt sich Tau auf die Wäsche. */
function reinBis(w, key) {
  const s = w.untergang?.[key]; if (!s) return null;
  return Math.min(SPAETESTENS, Math.floor((+s.slice(11, 13) + +s.slice(14, 16) / 60 - 1) * 2) / 2);
}
const istSchnee = c => (c >= 71 && c <= 77) || c === 85 || c === 86;
/** Regenmenge und Regenrisiko nennt der Wetterdienst für die Stunde davor. Deshalb zählt hier der nächste Eintrag mit. */
function grund(x, danach) {
  if (danach && (danach.regen > REGEN_AB || danach.menge >= 0.1) || (x.code >= 51 && x.code <= 99)) return istSchnee(x.code) || (danach && istSchnee(danach.code)) ? 'Schnee' : 'Regen';
  return x.code === 45 || x.code === 48 ? 'Nebel' : null;
}

/** Bewertet das Aufhängen zu einer bestimmten Uhrzeit (als Kommazahl) an einem Tag. */
function bewerte(stunden, ab, rein) {
  let trocken = 0, t = ab, fertig = null, nass = null;
  for (const [i, x] of stunden.entries()) {
    const von = Math.max(ab, std(x)), bis = Math.min(rein, std(x) + 1); if (bis <= von) continue;
    const g = grund(x, stunden[i + 1]); if (g) { nass = { was: g, um: std(x), sofort: std(x) <= ab }; break; }
    const r = trockenrate(x);
    if (fertig == null && trocken + r * (bis - von) >= GANZ_TROCKEN) fertig = von + (GANZ_TROCKEN - trocken) / r;
    trocken += r * (bis - von); t = bis;
  }
  const dauer = t - ab;
  const art = dauer >= STUNDEN_MIN - 0.01 || fertig != null ? (trocken >= GANZ_TROCKEN ? 'raus' : trocken >= VORTROCKNEN_AB ? 'vor' : 'drin') : 'drin';
  return { art, trocken, ab, bis: t, nass, stunden: fertig == null ? null : Math.max(1, Math.round(fertig - ab)), warum: art !== 'drin' ? null : rein - ab < STUNDEN_MIN ? 'spaet' : nass ? 'nass' : trocken / dauer * 6 >= VORTROCKNEN_AB ? 'spaet' : 'feucht' };
}

/** Die Stunden eines Tages. Der Balkonwert korrigiert die Vorhersage, nach vier Stunden kaum noch. */
function tagstunden(w, key, messung, jetztStd) {
  const l = w.stunden.filter(x => x.um.startsWith(key) && x.feuchte != null && x.wind != null); if (!messung) return l;
  const n = l.find(x => std(x) === Math.floor(jetztStd)); if (!n) return l;
  const dGrad = messung.grad - n.grad, dDampf = satt(messung.grad) * messung.feuchte / 100 - satt(n.grad) * n.feuchte / 100;
  return l.map(x => {
    const g = Math.exp(-Math.max(0, std(x) - Math.floor(jetztStd)) / 2.5), grad = x.grad + dGrad * g, dampf = satt(x.grad) * x.feuchte / 100 + dDampf * g;
    return { ...x, grad, feuchte: Math.min(100, Math.max(15, dampf / satt(grad) * 100)) };
  });
}

/**
 * Urteil für den Startbildschirm: jetzt = Bewertung für diesen Moment, naechstes = nächster guter Termin in den kommenden drei Tagen.
 * null, solange die Vorhersage fehlt oder zu alt ist.
 */
export function waeschezeit(daten, d) {
  const q = daten.wetter, w = q?.wert; if (!w?.untergang || !(Math.abs(Date.now() - q.stand) < 12 * 3600000)) return null;
  const messung = balkon(daten), um = d.getHours() + d.getMinutes() / 60; let jetztUrteil = null; const spaeter = [];
  for (let i = 0; i <= 3; i++) {
    const key = tagKey(plusTage(d, i)), rein = reinBis(w, key), l = tagstunden(w, key, i ? null : messung, um); if (rein == null || !l.length) continue;
    const start = i ? SONST_AB : Math.max(HEUTE_AB, um);
    if (!i) jetztUrteil = um < HEUTE_AB ? { ...bewerte(l, start, rein), frueh: true } : bewerte(l, start, rein);
    for (let s = i ? start : Math.floor(start) + 1; s <= rein - STUNDEN_MIN; s++) { const b = bewerte(l, s, rein); if (b.art !== 'drin') spaeter.push({ ...b, tag: i, key }); }
  }
  if (!jetztUrteil) return null;
  // Der früheste Termin, an dem alles trocken wird. Gibt es keinen, der früheste, der fast so gut ist wie der beste.
  const meist = Math.max(0, ...spaeter.map(x => x.trocken));
  return { jetzt: jetztUrteil, naechstes: spaeter.find(x => x.art === 'raus') || spaeter.find(x => x.trocken >= meist * 0.85) || null, balkon: messung };
}

const uhr = t => `${Math.floor(t)}${t % 1 >= 0.5 ? ':30' : ''}`;
const dauer = n => `in etwa ${n} ${n === 1 ? 'Stunde' : 'Stunden'}`;
const gross = s => s[0].toUpperCase() + s.slice(1);

/** Macht aus dem Urteil Bild, Überschrift und höchstens zwei kurze Zeilen. */
export function inWorten({ jetzt: j, naechstes: n }, d) {
  const tag = x => (x.tag === 0 ? 'heute' : x.tag === 1 ? 'morgen' : plusTage(d, x.tag).toLocaleDateString('de-DE', { weekday: 'long' }));
  const draussen = x => `Von ${uhr(x.ab)} bis ${uhr(x.bis)} Uhr draußen`;
  if (j.art === 'raus') return { art: 'raus', titel: 'Wäsche raushängen', zeilen: [`${gross(dauer(j.stunden))} trocken`, j.frueh ? draussen(j) : `Bis ${uhr(j.bis)} Uhr${j.nass ? `, dann ${j.nass.was}` : ' reinholen'}`] };
  if (j.art === 'vor') return { art: 'vor', titel: 'Wäsche vortrocknen', zeilen: [j.frueh ? draussen(j) : `Bis ${uhr(j.bis)} Uhr reinholen`, j.nass ? `Dann kommt ${j.nass.was}` : n?.art === 'raus' && n.tag ? `${gross(tag(n))} trocknet sie ganz` : 'Drinnen fertig trocknen'] };
  if (j.warum === 'spaet' && n) return n.art === 'raus' ? { art: 'plan', titel: `Wäsche ${tag(n)} raus`, zeilen: [`Ab ${uhr(n.ab)} Uhr aufhängen`, `${gross(dauer(n.stunden))} trocken`] } : { art: 'plan', titel: `Wäsche ${tag(n)} vortrocknen`, zeilen: [draussen(n)] };
  const weil = j.warum === 'nass' ? (j.nass.sofort ? `${j.nass.was} angesagt` : `Ab ${j.nass.um} Uhr ${j.nass.was}`) : j.warum === 'spaet' ? 'Heute zu spät' : 'Draußen ist es zu feucht';
  return { art: 'drin', titel: 'Wäsche drinnen trocknen', zeilen: [weil, n ? `Besser ${tag(n)} ab ${uhr(n.ab)} Uhr` : `Bis ${plusTage(d, 3).toLocaleDateString('de-DE', { weekday: 'long' })} zu nass`] };
}
