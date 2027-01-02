// Einstellungen und die Frage, was heute für ein Tag ist.
import { speicher, tagKey, jetzt, minuteDesTages, minuten } from './kern.js';

/** Alle Schritte, die eine Routine haben kann. Neue Schritte: hier eintragen, Bild in bilder.js. */
export const SCHRITTE = {
  anziehen:      { name: 'Anziehen',           sag: 'Zieh dich an.' },
  fruehstuecken: { name: 'Frühstücken',        sag: 'Geh frühstücken.' },
  zaehne:        { name: 'Zähne putzen',       sag: 'Putz dir die Zähne.' },
  haare:         { name: 'Haare kämmen',       sag: 'Kämm dir die Haare.' },
  jacke:         { name: 'Schuhe und Jacke',   sag: 'Zieh Schuhe und Jacke an.' },
  tasche:        { name: 'Tasche nehmen',      sag: 'Nimm deine Tasche.' },
  aufraeumen:    { name: 'Aufräumen',          sag: 'Räum dein Spielzeug auf.' },
  schlafanzug:   { name: 'Schlafanzug',        sag: 'Zieh deinen Schlafanzug an.' },
  toilette:      { name: 'Toilette',           sag: 'Geh auf die Toilette.' },
  buch:          { name: 'Buch lesen',         sag: 'Such dir ein Buch aus.' },
  haende:        { name: 'Hände waschen',      sag: 'Wasch dir die Hände.' },
};

/** Aufgaben, die ein Kind bekommen kann. Neue Aufgaben: hier eintragen, Bild in kinderbilder.js. */
// ab: empfohlenes Alter, ordnet die Auswahl im Elternbereich. tischwechsel wird in kindertag.js jeden Tag zu Decken oder Abräumen, ranzen steht nur vor einem Schultag an.
export const AUFGABEN = {
  tischwechsel: { name: 'Tisch im Wechsel', sag: 'Hilf beim Tisch.', ab: 4 },
  tisch:        { name: 'Tisch decken', sag: 'Hilf beim Tischdecken.', ab: 4 },
  abraeumen:    { name: 'Tisch abräumen', sag: 'Hilf beim Tischabräumen.', ab: 4 },
  spielzeug:    { name: 'Spielsachen aufräumen', sag: 'Räum deine Spielsachen auf.', ab: 4 },
  schuhe:       { name: 'Schuhe und Jacke wegräumen', sag: 'Räum deine Schuhe und deine Jacke weg.', ab: 4 },
  socken:       { name: 'Socken-Paare finden', sag: 'Finde die Socken, die zusammengehören.', ab: 4 },
  waesche:      { name: 'Wäsche in den Korb', sag: 'Leg deine Wäsche in den Korb.', ab: 4 },
  brotdose:     { name: 'Brotdose ausräumen', sag: 'Räum deine Brotdose aus.', ab: 4 },
  bett:         { name: 'Bett machen', sag: 'Mach dein Bett.', ab: 4 },
  buecher:      { name: 'Bücher ins Regal', sag: 'Stell deine Bücher ins Regal.', ab: 4 },
  stifte:       { name: 'Stifte aufräumen', sag: 'Räum deine Stifte auf.', ab: 4 },
  kleidung:     { name: 'Kleidung rauslegen', sag: 'Leg deine Kleidung für morgen raus.', ab: 4 },
  obst:         { name: 'Obst waschen', sag: 'Wasch das Obst.', ab: 4 },
  haustier:     { name: 'Tier füttern', sag: 'Füttere das Tier.', ab: 4 },
  ranzen:       { name: 'Ranzen packen', sag: 'Pack deinen Ranzen für morgen.', ab: 6 },
  sportbeutel:  { name: 'Sportbeutel packen', sag: 'Pack deinen Sportbeutel.', ab: 6 },
  lesen:        { name: 'Lesen', sag: 'Lies ein bisschen.', ab: 6 },
  besteck:      { name: 'Besteck einsortieren', sag: 'Sortier das Besteck ein.', ab: 6 },
  falten:       { name: 'Wäsche falten', sag: 'Hilf beim Wäschefalten.', ab: 6 },
  fegen:        { name: 'Boden fegen', sag: 'Feg den Boden.', ab: 6 },
  post:         { name: 'Post holen', sag: 'Hol die Post aus dem Briefkasten.', ab: 6 },
  muell:        { name: 'Müll rausbringen', sag: 'Hilf, den Müll rauszubringen.', ab: 6 },
};
const JEDEN_TAG = [0, 1, 2, 3, 4, 5, 6];
/** Gilt, bis die Eltern etwas anderes einstellen. Auch für Tablets, deren Einstellungen älter sind. */
const KINDVORGABE = {
  schule: { punkteziel: 20, punktelohn: '', punktebild: 'geschenk', belohnung: 'zug', zurueck: '15:00', aufgaben: [{ was: 'tischwechsel', tage: JEDEN_TAG }, { was: 'spielzeug', tage: JEDEN_TAG }, { was: 'ranzen', tage: [0, 1, 2, 3, 4] }, { was: 'socken', tage: [6] }, { was: 'lesen', tage: JEDEN_TAG }] },
  kita: { punkteziel: 10, punktelohn: '', punktebild: 'geschenk', belohnung: 'konfetti', zurueck: '15:00', aufgaben: [{ was: 'tischwechsel', tage: JEDEN_TAG }, { was: 'spielzeug', tage: JEDEN_TAG }, { was: 'schuhe', tage: [1, 2, 3, 4, 5] }, { was: 'socken', tage: [6] }] },
};

export const VORGABE = {
  kinder: [
    { id: 'k1', name: 'Kind 1', figur: 'feuerwehr', ziel: 'schule', los: '7:30', bett: '19:00',
      morgens: ['anziehen', 'fruehstuecken', 'zaehne', 'haare', 'jacke', 'tasche'],
      abends: ['schlafanzug', 'zaehne', 'toilette', 'buch'] },
    { id: 'k2', name: 'Kind 2', figur: 'vogel', ziel: 'kita', los: '7:50', bett: '19:00',
      morgens: ['anziehen', 'fruehstuecken', 'zaehne', 'haare', 'jacke', 'tasche'],
      abends: ['schlafanzug', 'zaehne', 'toilette', 'buch'] },
  ],
  zeiten: { morgenAb: '5:45', morgenBis: '9:00', freiBis: '10:00', abendAb: '18:00', abendBis: '20:15', nachtAb: '22:00' },
  // Fußweg in Minuten bis zur Haltestelle
  weg: { plauen: 5, altplauen: 3 },
  familienziel: { punkteziel: 50, punktelohn: '', punktebild: 'geschenk' }, // darauf zahlen beide Kinder ein, siehe daten/punkte.js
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
// Einmalig der vereinbarte Aufgabenplan vom 2.1.2027, auch über ältere Einstellungen. Aufräumen ist seitdem Aufgabe und nicht mehr Abendschritt.
if (konfig.plan !== 2) {
  for (const k of konfig.kinder) { k.aufgaben = structuredClone((KINDVORGABE[k.ziel] || KINDVORGABE.kita).aufgaben); k.abends = k.abends.filter(x => x !== 'aufraeumen'); }
  konfig.plan = 2;
  if (speicher.lies('konfig', null)) speicher.schreib('konfig', konfig);
}
// Einmalig „Haare kämmen“ nach dem Zähneputzen, Wunsch vom 2.1.2027. Mehr als sieben Schritte hat keine Routine.
if (!konfig.haare) {
  if (speicher.lies('konfig', null)) for (const k of konfig.kinder) if (!k.morgens.includes('haare') && k.morgens.length < 7) k.morgens.splice(k.morgens.indexOf('zaehne') + 1 || k.morgens.length, 0, 'haare');
  konfig.haare = true;
  if (speicher.lies('konfig', null)) speicher.schreib('konfig', konfig);
}
// Einmalig „Lesen“ jeden Tag für das Schulkind, Wunsch vom 2.1.2027. Die übrigen Aufgaben bleiben.
if (!konfig.lesen) {
  for (const k of konfig.kinder) if (k.ziel === 'schule') { const a = k.aufgaben.find(x => x.was === 'lesen'); if (a) a.tage = [...JEDEN_TAG]; else k.aufgaben.push({ was: 'lesen', tage: [...JEDEN_TAG] }); }
  konfig.lesen = true;
  if (speicher.lies('konfig', null)) speicher.schreib('konfig', konfig);
}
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
