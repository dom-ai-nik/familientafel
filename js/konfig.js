// Einstellungen und die Frage, was heute für ein Tag ist.
import { speicher, tagKey, jetzt, minuteDesTages, minuten } from './kern.js';

/** Alle Schritte, die eine Routine haben kann. Neue Schritte: hier eintragen, Bild in bilder.js. */
export const SCHRITTE = {
  anziehen:      { name: 'Anziehen',           sag: 'Zieh dich an.' },
  fruehstuecken: { name: 'Frühstücken',        sag: 'Geh frühstücken.' },
  zaehne:        { name: 'Zähne putzen',       sag: 'Putz dir die Zähne.' },
  jacke:         { name: 'Schuhe und Jacke',   sag: 'Zieh Schuhe und Jacke an.' },
  tasche:        { name: 'Tasche nehmen',      sag: 'Nimm deine Tasche.' },
  aufraeumen:    { name: 'Aufräumen',          sag: 'Räum dein Spielzeug auf.' },
  schlafanzug:   { name: 'Schlafanzug',        sag: 'Zieh deinen Schlafanzug an.' },
  toilette:      { name: 'Toilette',           sag: 'Geh auf die Toilette.' },
  buch:          { name: 'Buch lesen',         sag: 'Such dir ein Buch aus.' },
  haende:        { name: 'Hände waschen',      sag: 'Wasch dir die Hände.' },
};

/** Aufgaben, die ein Kind bekommen kann. Neue Aufgaben: hier eintragen, Bild in kinderbilder.js. */
export const AUFGABEN = {
  tisch:       { name: 'Tisch decken',       sag: 'Hilf beim Tischdecken.' },
  blumen:      { name: 'Blumen gießen',      sag: 'Gieß die Blumen.' },
  spielzeug:   { name: 'Spielzeug aufräumen', sag: 'Räum dein Spielzeug auf.' },
  sportbeutel: { name: 'Sportbeutel packen', sag: 'Pack deinen Sportbeutel.' },
  brotdose:    { name: 'Brotdose ausräumen', sag: 'Räum deine Brotdose aus.' },
  haende:      { name: 'Hände waschen',      sag: 'Wasch dir die Hände.' },
  lesen:       { name: 'Lesen',              sag: 'Lies ein bisschen.' },
  waesche:     { name: 'Wäsche in den Korb', sag: 'Leg deine Wäsche in den Korb.' },
  muell:       { name: 'Müll rausbringen',   sag: 'Hilf, den Müll rauszubringen.' },
  haustier:    { name: 'Tier füttern',       sag: 'Füttere das Tier.' },
};
const JEDEN_TAG = [0, 1, 2, 3, 4, 5, 6];
/** Gilt, bis die Eltern etwas anderes einstellen. Auch für Tablets, deren Einstellungen älter sind. */
const KINDVORGABE = {
  schule: { belohnung: 'zug', zurueck: '15:00', aufgaben: [{ was: 'tisch', tage: JEDEN_TAG }, { was: 'blumen', tage: [3, 6] }] },
  kita: { belohnung: 'konfetti', zurueck: '15:00', aufgaben: [{ was: 'spielzeug', tage: JEDEN_TAG }, { was: 'haende', tage: JEDEN_TAG }] },
};

export const VORGABE = {
  kinder: [
    { id: 'k1', name: 'Kind 1', figur: 'feuerwehr', ziel: 'schule', los: '7:30', bett: '19:00',
      morgens: ['anziehen', 'fruehstuecken', 'zaehne', 'jacke', 'tasche'],
      abends: ['aufraeumen', 'schlafanzug', 'zaehne', 'toilette', 'buch'] },
    { id: 'k2', name: 'Kind 2', figur: 'vogel', ziel: 'kita', los: '7:50', bett: '19:00',
      morgens: ['anziehen', 'fruehstuecken', 'zaehne', 'jacke', 'tasche'],
      abends: ['aufraeumen', 'schlafanzug', 'zaehne', 'toilette', 'buch'] },
  ],
  zeiten: { morgenAb: '5:45', morgenBis: '9:00', freiBis: '10:00', abendAb: '18:00', abendBis: '20:15', nachtAb: '22:00' },
  // Fußweg in Minuten bis zur Haltestelle
  weg: { plauen: 5, altplauen: 3 },
  pause: 20,          // Sekunden, bis der nächste Schritt gemeldet werden kann
  wach: { von: '6:30', bis: '8:30' }, // Montag bis Freitag geht der Bildschirm von selbst an und bleibt an, siehe Wecker in der App
  ton: true,
  versteckt: ['to do', 'todo', 'gutschein', 'prüfen', 'rechnung', 'anmelden', 'abmelden', 'bezahlen', 'überweisen', 'kündig', 'frist', 'antrag', 'steuer'],
  quelle: null,       // { url, key } des Google-Skripts
};

const verschmelze = (a, b) => {
  if (b === undefined) return structuredClone(a);
  if (Array.isArray(a) || a === null || typeof a !== 'object') return b;
  const r = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) r[k] = k in a ? verschmelze(a[k], b[k]) : b[k];
  return r;
};

export const konfig = verschmelze(VORGABE, speicher.lies('konfig', undefined));
for (const k of konfig.kinder) for (const [n, w] of Object.entries(KINDVORGABE[k.ziel] || KINDVORGABE.kita)) k[n] ??= structuredClone(w);
export function sichere() { speicher.schreib('konfig', konfig); }
export function verbinde(quelle, namen = []) {
  konfig.quelle = quelle;
  namen.forEach((n, i) => { if (konfig.kinder[i] && /^Kind \d$/.test(konfig.kinder[i].name)) konfig.kinder[i].name = n; });
  sichere();
}

// --- Schultag, Kitatag oder frei ------------------------------------------------
const FERIEN = [ // Schulferien in Sachsen
  ['2026-12-23', '2027-01-02'], ['2027-02-08', '2027-02-19'], ['2027-03-26', '2027-04-02'], ['2027-05-07', '2027-05-07'],
  ['2027-05-15', '2027-05-18'], ['2027-07-10', '2027-08-20'], ['2027-10-11', '2027-10-23'], ['2027-12-23', '2028-01-01'],
];
const KITA_ZU = [['2026-12-24', '2027-01-03']];

function feiertage(jahr) { // gesetzliche Feiertage in Sachsen
  const a = jahr % 19, b = Math.floor(jahr / 100), c = jahr % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), hh = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - hh - k) % 7, m = Math.floor((a + 11 * hh + 22 * l) / 451);
  const mo = Math.floor((hh + l - 7 * m + 114) / 31), t = ((hh + l - 7 * m + 114) % 31) + 1;
  const ab = n => tagKey(new Date(jahr, mo - 1, t + n));
  const bb = new Date(jahr, 10, 22); while (bb.getDay() !== 3) bb.setDate(bb.getDate() - 1); // Buß- und Bettag
  return new Set([`${jahr}-01-01`, ab(-2), ab(1), `${jahr}-05-01`, ab(39), ab(50), `${jahr}-10-03`, `${jahr}-10-31`, tagKey(bb), `${jahr}-12-25`, `${jahr}-12-26`]);
}
const inListe = (k, liste) => liste.some(([a, b]) => k >= a && k <= b);

/** true, wenn das Kind heute zur Schule oder in die Kita geht. Eltern können den Tag umstellen. */
export function hatDienst(kind, d = jetzt()) {
  const k = tagKey(d), von = speicher.lies('tag', {});
  if (von.tag === k && kind.id in (von.wert || {})) return von.wert[kind.id];
  if (d.getDay() === 0 || d.getDay() === 6 || feiertage(d.getFullYear()).has(k)) return false;
  return !inListe(k, kind.ziel === 'schule' ? FERIEN : KITA_ZU);
}
export function stelleDienst(kind, wert) {
  const k = tagKey(jetzt()), von = speicher.lies('tag', {});
  speicher.schreib('tag', { tag: k, wert: { ...(von.tag === k ? von.wert : {}), [kind.id]: wert } });
}

/** Welcher Teil des Tages gerade läuft: morgen, tag, abend oder nacht. */
export function phase(d = jetzt()) {
  const m = minuteDesTages(d), z = konfig.zeiten, dienst = konfig.kinder.some(k => hatDienst(k, d));
  if (m < minuten(z.morgenAb) || m >= minuten(z.nachtAb)) return 'nacht';
  if (m < minuten(dienst ? z.morgenBis : z.freiBis)) return 'morgen';
  if (m >= minuten(z.abendAb) && m < minuten(z.abendBis)) return 'abend';
  return m >= minuten(z.abendBis) ? 'spaet' : 'tag';
}
