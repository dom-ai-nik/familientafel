// Kalender und Familienbriefing aus dem eigenen Google-Skript.
import { konfig } from '../konfig.js';
import { jetzt, tagKey, plusTage } from '../kern.js';

/** Fragt das Skript ab: { stand, kinder, termine: [...], briefing } */
export async function holeFamilie() {
  const q = konfig.quelle;
  if (!q) return null;
  const stopp = new AbortController(), wecker = setTimeout(() => stopp.abort(), 25000);
  try {
    const r = await fetch(`${q.url}?k=${encodeURIComponent(q.key)}`, { signal: stopp.signal, cache: 'no-store', redirect: 'follow' });
    const d = await r.json();
    if (d.fehler) throw new Error(d.fehler);
    return d;
  } finally { clearTimeout(wecker); }
}

/** Verbindungscode aus dem Google-Skript lesen: base64url von {"u":Adresse,"k":Schlüssel}, oder die Adresse mit ?k=. */
export function liesCode(text) {
  const direkt = /^(https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec)\?k=([\w-]{20,})$/.exec(text.trim());
  if (direkt) return { url: direkt[1], key: direkt[2] };
  try {
    const roh = (/v=([\w-]+)/.exec(text) || [, text.trim()])[1].replace(/-/g, '+').replace(/_/g, '/');
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(roh), c => c.charCodeAt(0))));
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(d.u) || !/^[\w-]{20,}$/.test(d.k)) return null;
    return { url: d.u, key: d.k };
  } catch { return null; }
}

/** Gegenstück zu liesCode, um die Verbindung an die App weiterzugeben. */
export const alsCode = q => btoa(JSON.stringify({ u: q.url, k: q.key })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Elternaufgabe? Stichwörter stehen in den Einstellungen, "#e" im Titel wirkt immer. */
export const istElternsache = t => /(^|\s)#e(\s|$)/i.test(t.titel) || konfig.versteckt.some(w => t.titel.toLowerCase().includes(w.toLowerCase()));

/** Mit #v im Titel erscheint ein Termin auf der Seite "Kinder" unter "Ich freue mich auf". Geburtstage tun das von selbst. */
export const istVorfreude = t => /(^|\s)#v(\s|$)/i.test(t.titel) || /geburtstag/i.test(t.titel);
/** Titel ohne unsere Kennzeichen. */
export const sauber = t => t.titel.replace(/(^|\s)#[ev](?=\s|$)/gi, '').trim() || 'Termin';

/** Termine eines Tages, ganztägige zuerst. */
export function termineAm(termine, tag) {
  const a = new Date(tag); a.setHours(0, 0, 0, 0);
  const b = new Date(a); b.setDate(b.getDate() + 1);
  return (termine || []).filter(t => new Date(t.von) < b && new Date(t.bis) > a || (+new Date(t.von) === +a && t.von === t.bis))
    .sort((x, y) => (y.ganz - x.ganz) || new Date(x.von) - new Date(y.von));
}

export const montag = d => { const x = plusTage(d, -((d.getDay() + 6) % 7)); x.setHours(0, 0, 0, 0); return x; };
/** Google liefert nur Termine ab heute. Damit die Woche im Kalender ganz bleibt, merkt sich die App die vergangenen Tage dieser Woche selbst.
    gewesen: Termine seit Montag, die vor heute endeten. seit: ab diesem Tag ist die Woche vollständig bekannt. */
export function mitGewesen(neu, alt, altStand) {
  if (!neu?.termine) return neu;
  const d = jetzt(), heute = new Date(d); heute.setHours(0, 0, 0, 0); const ab = montag(d), da = new Set();
  neu.gewesen = [...(alt?.gewesen || []), ...(alt?.termine || []), ...(alt?.moeglich || [])].filter(t => { const k = [t.k, t.titel, t.von].join(), b = new Date(t.bis); return b <= heute && b > ab && !da.has(k) && da.add(k); });
  neu.seit = alt?.seit || tagKey(alt && altStand ? new Date(altStand) : d);
  return neu;
}
