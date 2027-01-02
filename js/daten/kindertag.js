// Was die Seite "Kinder" zeigt: der Tag als Weg, die Aufgaben und das nächste schöne Ereignis.
import { speicher, tagKey, jetzt, plusTage, um, uhrzeit, minuteDesTages, minuten, WOCHENTAG } from '../kern.js';
import { konfig, hatDienst, AUFGABEN } from '../konfig.js';
import { bettzeit } from './ablauf.js';
import { termineAm, istElternsache, istVorfreude, sauber } from './familie.js';

/** Welches Bild zu einem Termin passt. Der erste Treffer zählt, sonst kommt das neutrale Kalenderbild. */
const WOERTER = [
  [/geburtstag|geburi|party/, 'kuchen'], [/schwimm|seepferd|hallenbad|freibad/, 'schwimmen'], [/zahn|kieferortho/, 'zahn'], [/arzt|ärzt|praxis|vorsorge|impf|u\d\b|klinik/, 'arzt'],
  [/fu(ß|ss)ball|handball|basketball|hockey|tennis/, 'ball'], [/turn|sport|tanz|ballett|judo|karate|kletter|leichtathletik|yoga|eislauf|ski/, 'turnen'], [/musik|flöte|klavier|gitarre|chor|konzert|philharmonie|singen|trommel/, 'musik'],
  [/bücherei|bibliothek|bibo|vorlese|lesung|puppen|theater|kamishibai/, 'buch'], [/weihnacht|nikolaus|advent|heiligabend/, 'baum'], [/urlaub|reise|ferien|ausflug|wander|zug nach|flug/, 'reise'],
  [/spielzeug|spielplatz|spielen|verabred|sandkasten/, 'spielen'], [/\b(oma|opa|großeltern|tante|onkel|besuch)\b/, 'besuch'], [/essen|frühstück|brunch|pizza|grill|kochen|backen/, 'essen'],
  [/schul|klasse|hort|eltern/, 'schule'], [/kita|kindergarten/, 'kita'],
];
export const bildZu = titel => { const t = titel.toLowerCase(); return (WOERTER.find(([w]) => w.test(t)) || [, 'termin'])[1]; };

/** Termine eines Kindes: sein Kalender und der Familienkalender, ohne Elternaufgaben. */
export function kindTermine(kind, familie, tag) {
  const i = konfig.kinder.indexOf(kind), namen = [kind.name, familie?.kinder?.[i], 'Familie'];
  return termineAm(familie?.termine, tag).filter(t => namen.includes(t.k) && !istElternsache(t));
}

const dauer = ms => { const m = Math.max(1, Math.ceil(ms / 60000)); if (m < 60) return m === 1 ? 'in 1 Minute' : `in ${m} Minuten`; const s = Math.round(m / 60); return `in etwa ${s} ${s === 1 ? 'Stunde' : 'Stunden'}`; };
const HOECHSTENS = 3; // Termine auf dem Weg, dazu Schule oder Kita und das Bett

/** Der Weg durch den Tag: { morgen, satz: [klein, groß], punkte: [{ bild, name, zeit, lage }], mehr } */
export function weg(kind, familie, d = jetzt()) {
  const baue = tag => {
    const heute = tagKey(tag) === tagKey(d), dienst = hatDienst(kind, tag), l = [], ort = kind.ziel === 'schule' ? 'Schule' : 'Kita';
    if (dienst) { const von = um(tag, kind.los); l.push({ bild: kind.ziel, name: ort, zeit: uhrzeit(von), von, bis: um(tag, kind.zurueck) }); }
    for (const t of kindTermine(kind, familie, tag)) {
      const von = new Date(t.von), bis = new Date(t.bis), mehrtaegig = !t.ganz && tagKey(von) < tagKey(tag);
      l.push({ bild: bildZu(t.titel), name: sauber(t), zeit: t.ganz ? 'ganzer Tag' : mehrtaegig ? 'läuft' : uhrzeit(von), von, bis: bis > von ? bis : new Date(+von + 60000), ganz: t.ganz });
    }
    const bett = heute ? bettzeit(kind, d) : um(tag, kind.bett);
    return { dienst, l: l.sort((a, b) => !!b.ganz - !!a.ganz || a.von - b.von), bett };
  };
  let t = baue(d), m = minuteDesTages(d);
  // Abends zählt der nächste Tag, sobald heute nichts mehr kommt. Nach der Abendzeit immer.
  const offen = t.l.some(x => !x.ganz && x.bis > d), morgen = m >= minuten(konfig.zeiten.abendBis) || (m >= minuten(konfig.zeiten.abendAb) - 60 && !offen);
  if (morgen) t = baue(plusTage(d, 1));
  const lage = x => (morgen || x.ganz ? '' : x.bis <= d ? 'vorbei' : x.von <= d ? 'jetzt' : '');
  const zeitlich = t.l.filter(x => !x.ganz), dran = morgen ? null : zeitlich.find(x => lage(x) === 'jetzt') || zeitlich.find(x => x.von > d);
  // Zu viele Termine: Vergangenes weicht zuerst.
  let termine = t.l; const grenze = HOECHSTENS + (t.dienst ? 1 : 0);
  while (termine.length > grenze) { const alt = termine.find(x => lage(x) === 'vorbei'); termine = alt ? termine.filter(x => x !== alt) : termine.slice(0, -1); }
  const punkte = termine.map(x => ({ bild: x.bild, name: x.name, zeit: lage(x) === 'vorbei' ? 'vorbei' : x.zeit, lage: x === dran ? 'dran' : lage(x) === 'vorbei' ? 'vorbei' : '' }));
  if (!t.dienst && !zeitlich.length) punkte.unshift({ bild: 'frei', name: 'Freier Tag', zeit: '', lage: morgen ? '' : 'dran' });
  punkte.push({ bild: 'bett', name: 'Bett', zeit: uhrzeit(t.bett), lage: !morgen && !dran && (t.dienst || zeitlich.length) ? 'dran' : '' });
  const wort = t.dienst ? (kind.ziel === 'schule' ? 'Schule' : 'Kita') : 'frei';
  const satz = morgen ? ['Morgen ist', wort] : dran ? (dran.von <= d ? ['Gerade', dran.name] : ['Als Nächstes', `${dran.name} ${dauer(dran.von - d)}`]) : ['Heute', t.dienst || zeitlich.length ? 'nichts mehr vor' : 'ist frei'];
  return { morgen, satz, punkte, mehr: t.l.filter(x => !termine.includes(x) && lage(x) !== 'vorbei').length };
}

/** Worauf sich das Kind freut: mit #v im Titel, Geburtstage von selbst, sonst das Wochenende. */
export function vorfreude(kind, familie, d = jetzt()) {
  const i = konfig.kinder.indexOf(kind), namen = [kind.name, familie?.kinder?.[i], 'Familie'], mitternacht = x => { const y = new Date(x); y.setHours(0, 0, 0, 0); return y; };
  const naechte = x => Math.round((mitternacht(x) - mitternacht(d)) / 864e5);
  const t = (familie?.termine || []).filter(x => namen.includes(x.k) && istVorfreude(x) && !istElternsache(x) && naechte(new Date(x.von)) > 0).sort((a, b) => new Date(a.von) - new Date(b.von))[0];
  if (t) return { bild: bildZu(t.titel), name: sauber(t), naechte: naechte(new Date(t.von)) };
  const w = d.getDay();
  return w >= 1 && w <= 5 ? { bild: 'frei', name: 'Wochenende', naechte: 6 - w } : null;
}
export const schlafen = n => (n === 1 ? 'noch 1-mal schlafen' : `noch ${n}-mal schlafen`);

// --- Aufgaben: welche heute dran sind, steht in den Einstellungen. Geschafftes gilt für einen Tag. ---
export const AUFGABEN_AM_TAG = 3;
const geschafft = () => { const z = speicher.lies('aufgaben', {}); return z.tag === tagKey(jetzt()) ? z : { tag: tagKey(jetzt()) }; };
/** Ein Kind deckt den Tisch, das andere räumt ab, jeden Tag andersherum. Zählt Kalendertage, damit es auch über Sonntag wechselt. */
const tischdienst = (kind, was, d) => was !== 'tischwechsel' ? was : (Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) + konfig.kinder.indexOf(kind)) % 2 ? 'tisch' : 'abraeumen';
export function aufgaben(kind, d = jetzt()) {
  const fertig = geschafft()[kind.id] || [];
  const morgen = new Date(d); morgen.setDate(d.getDate() + 1);
  return (kind.aufgaben || []).filter(a => AUFGABEN[a.was] && a.tage.includes(d.getDay()) && (a.was !== 'ranzen' || hatDienst(kind, morgen))).slice(0, AUFGABEN_AM_TAG).map(a => ({ was: a.was, bild: tischdienst(kind, a.was, d), ...AUFGABEN[tischdienst(kind, a.was, d)], fertig: fertig.includes(a.was) }));
}
/** Kurze Pause zwischen zwei Aufgaben, damit sie erledigt und nicht nur abgehakt werden. */
const zuletzt = {};
export const wartet = kind => Date.now() - (zuletzt[kind.id] || 0) < konfig.pause * 1000;
export function melde(kind, was, fertig) {
  zuletzt[kind.id] = fertig ? Date.now() : 0;
  const z = geschafft(), l = (z[kind.id] || []).filter(x => x !== was);
  z[kind.id] = fertig ? [...l, was] : l; speicher.schreib('aufgaben', z);
}
export const KURZTAG = [1, 2, 3, 4, 5, 6, 0].map(n => [n, WOCHENTAG[n].slice(0, 2), WOCHENTAG[n]]);
