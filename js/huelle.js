// Brücke zur Familientafel-App auf dem Tablet. Im normalen Browser gibt es sie nicht.
const B = window.Haus, offen = new Map(), hoerer = new Set();
let nr = 0, fassung = null;

/** Neueste Fassung der App. Ältere bekommen im Elternbereich einen Hinweis. */
const APP_FASSUNG = 9; // ab 9 darf der Bildschirm ausgehen. Ab 10 erinnert die App an die Wäsche, ohne fehlt nur der Knopf.
export const appVeraltet = () => fassung != null && fassung < APP_FASSUNG;
export const appLaedtSelbst = () => fassung >= 2; // ab 2 öffnet die App den Download im Browser

export const inHuelle = !!B;
if (B) B.onmessage = e => {
  let d; try { d = JSON.parse(e.data); } catch { return; }
  if (d.ereignis) { hoerer.forEach(f => f(d.ereignis)); return; }
  const f = offen.get(d.id); if (!f) return;
  offen.delete(d.id); clearTimeout(f.wecker); if (d.fassung) fassung = d.fassung;
  if (d.fehler) f.nein(new Error(d.fehler)); else f.ja(d);
};

/** Meldet Ereignisse der App, zum Beispiel "eingerichtet". */
export const beiEreignis = f => hoerer.add(f);

/** Schickt einen Befehl ohne Antwort. */
export const sag = (art, mehr) => B?.postMessage(JSON.stringify({ art, ...mehr }));

/** Schickt einen Befehl und wartet auf die Antwort. */
export function ruf(art, mehr = {}) {
  if (!B) return Promise.reject(new Error('Das geht nur in der Familientafel-App.'));
  return new Promise((ja, nein) => {
    const id = ++nr;
    offen.set(id, { ja, nein, wecker: setTimeout(() => { offen.delete(id); nein(new Error('Keine Antwort.')); }, 30000) });
    sag(art, { id, ...mehr });
  });
}

/** Ruft eine Schnittstelle im Heimnetz auf. ziel: fritz, hue oder switchbot. */
export async function schnittstelle(ziel, pfad, methode = 'GET', inhalt = null) {
  const a = await ruf('hole', { ziel, pfad, methode, inhalt: inhalt && JSON.stringify(inhalt) });
  let d = null; try { d = a.inhalt ? JSON.parse(a.inhalt) : null; } catch { throw new Error('Unerwartete Antwort.'); }
  if (a.status >= 400) {
    const code = d?.errors?.[0]?.code; // FRITZ!OS nennt den Grund im Code
    if (code === 3001) throw new Error('Die Anmeldung ist abgelaufen. App schließen und neu öffnen, dann die neue App-Fassung laden.');
    throw new Error(a.status === 429 ? 'Zu viele Befehle auf einmal. Gleich noch einmal versuchen.' : `Der Befehl wurde abgelehnt (${a.status}${code ? `, Code ${code}` : ''}).`);
  }
  return d;
}
