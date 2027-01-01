// Wettervorhersage je Stunde von Open-Meteo (frei für private Nutzung, ohne Konto).
import { tagKey } from '../kern.js';

const ORT = 'latitude=51.03&longitude=13.70'; // Stadtteil, nicht die Wohnung
const URL_WETTER = `https://api.open-meteo.com/v1/forecast?${ORT}&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,uv_index,weather_code,is_day,wind_speed_10m&wind_speed_unit=ms&current=temperature_2m,weather_code,is_day&timezone=Europe%2FBerlin&forecast_days=8`;

export async function holeWetter() {
  const stopp = new AbortController(), wecker = setTimeout(() => stopp.abort(), 15000);
  try {
    const r = await fetch(URL_WETTER, { signal: stopp.signal, cache: 'no-store' });
    const d = await r.json();
    if (!r.ok || !d.hourly) throw new Error('Wetterdienst antwortet mit ' + r.status);
    const s = d.hourly; // Regenrisiko und Menge nennt der Dienst für die Stunde davor. Hier gehören sie zur Stunde, die mit `um` beginnt.
    return { jetzt: { um: d.current.time, grad: d.current.temperature_2m, code: d.current.weather_code, hell: !!d.current.is_day },
      stunden: s.time.map((um, i) => ({ um, grad: s.temperature_2m[i], regen: s.precipitation_probability[i + 1] ?? s.precipitation_probability[i] ?? 0, uv: s.uv_index[i] ?? 0, code: s.weather_code[i] ?? 3, hell: !!s.is_day[i], feuchte: s.relative_humidity_2m?.[i] ?? null, menge: s.precipitation?.[i + 1] ?? 0, wind: s.wind_speed_10m?.[i] ?? null })) };
  } finally { clearTimeout(wecker); }
}

/** Ab diesem Wert empfehlen WHO und Bundesamt für Strahlenschutz Sonnenschutz. */
export const UV_SCHUTZ = 3;
const UV_SCHATTEN = 8;
export const uvWert = x => Math.round(x.uv);
export const brauchtSchutz = x => uvWert(x) >= UV_SCHUTZ;
/** UV zeigen wir bei Sonne. Ab 3 auch bei Wolken, denn dann ist trotzdem Schutz nötig. */
export const zeigtUV = x => x.hell && (brauchtSchutz(x) || (x.code <= 2 && uvWert(x) >= 1));

const FELD = 3; // Stunden, für die ein Feld auf beiden Wetteransichten gilt
const stunde = x => +x.um.slice(11, 13);
const vonTag = (w, tag) => (w?.stunden || []).filter(x => x.um.startsWith(tagKey(tag)));

/**
 * Der Verlauf von der Stunde `ab` bis in die Nacht in höchstens `hoechstens` Feldern: bis 2 Uhr, spät am Abend mindestens sechs Stunden weit.
 * Je Feld zählen höchster Regen-, UV- und Wetterwert der drei Stunden ab der Uhrzeit, wie auf der Wetterseite. So steht zur selben Uhrzeit überall dasselbe.
 */
export function verlauf(w, tag, ab = 7, hoechstens = 7) {
  const alle = w?.stunden || [], i = alle.findIndex(x => x.um.startsWith(tagKey(tag)) && stunde(x) === ab);
  const l = i < 0 ? [] : alle.slice(i, i + Math.max(26 - ab, 6) + 1);
  const schritt = Math.max(1, Math.ceil(l.length / hoechstens)), felder = [];
  for (let i = 0; i < l.length; i += schritt) {
    const j = alle.indexOf(l[i]), teil = alle.slice(j, j + FELD), hoch = k => Math.max(...teil.map(x => x[k]));
    felder.push({ ...teil[0], stunde: stunde(teil[0]), regen: hoch('regen'), uv: hoch('uv'), code: hoch('code') });
  }
  return felder;
}

/** Zeitraum, in dem noch Sonnenschutz nötig ist, oder null. */
export function sonnenschutz(w, tag, ab = 0) {
  const l = vonTag(w, tag).filter(x => stunde(x) >= ab && brauchtSchutz(x));
  return l.length ? { von: stunde(l[0]), bis: stunde(l.at(-1)) + 1, uv: Math.max(...l.map(uvWert)), schatten: l.some(x => uvWert(x) >= UV_SCHATTEN) } : null;
}

/** Ein ganzer Tag in einem Satz, von 0 bis 24 Uhr. Alle Ansichten nehmen diese Werte, damit sie sich nicht widersprechen. */
export function tagesblick(w, tag) {
  const l = vonTag(w, tag);
  if (!l.length) return null;
  const g = l.map(x => x.grad);
  if (w.jetzt?.um?.startsWith(tagKey(tag))) g.push(w.jetzt.grad); // was gerade neben der Uhr steht, liegt immer in der Spanne
  return { min: Math.min(...g), max: Math.max(...g), regen: Math.max(...l.map(x => x.regen)), code: Math.max(...l.map(x => x.code)), hell: true };
}

/** Der ganze Tag von 0 bis 24 Uhr in Feldern zu je drei Stunden. Es zählen höchster Regen- und Wetterwert. */
export function rundUmDieUhr(w, tag, schritt = FELD) {
  const felder = [];
  for (let u = 0; u < 24; u += schritt) {
    const teil = vonTag(w, tag).filter(x => stunde(x) >= u && stunde(x) < u + schritt); if (!teil.length) continue;
    felder.push({ ...teil[0], stunde: u, ende: u + schritt, regen: Math.max(...teil.map(x => x.regen)), code: Math.max(...teil.map(x => x.code)) });
  }
  return felder;
}

/** Bild und Wort zum Wettercode der WMO. */
export function deute({ code, hell }) {
  if (code === 0) return hell ? ['sonne', 'sonnig'] : ['mond', 'klar'];
  if (code === 1) return hell ? ['sonne', 'meist sonnig'] : ['mond', 'meist klar'];
  if (code === 2) return [hell ? 'heiter' : 'wolke', 'leicht bewölkt'];
  if (code === 3) return ['wolke', 'bedeckt'];
  if (code <= 48) return ['nebel', 'Nebel'];
  if (code === 56 || code === 57 || code === 66 || code === 67) return ['regen', 'Eisregen, Glätte'];
  if (code <= 55) return ['regen', 'Nieselregen'];
  if (code <= 65) return ['regen', code === 61 ? 'leichter Regen' : code === 63 ? 'Regen' : 'starker Regen'];
  if (code <= 77) return ['schnee', 'Schnee'];
  if (code <= 82) return ['regen', 'Schauer'];
  if (code <= 86) return ['schnee', 'Schneeschauer'];
  return ['gewitter', 'Gewitter'];
}
