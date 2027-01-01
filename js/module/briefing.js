// Familienbriefing: kommt jeden Morgen aus Google Drive, geschrieben von der Aufgabe "Morgenbriefing".
import { h, wennNeu, jetzt, tagKey, plusTage, datumLang, MONAT } from '../kern.js';
import { konfig } from '../konfig.js';
import { WETTER } from '../bilder.js';
import { termineAm, istElternsache } from '../daten/familie.js';
import { tagesblick, deute } from '../daten/wetter.js';
import { termin, nichtVerbunden } from './kalender.js';

export const heutigesBriefing = ctx => { const b = ctx.daten.familie?.wert?.briefing; return b && b.datum === tagKey(jetzt()) ? b : null; };
const feld = (titel, inhalt, kl = '') => h('section', { class: `feld ${kl}` }, h('h2', {}, titel), inhalt);

export function wetterBlock(w) {
  return h('div', { class: 'wetter' }, h('span', { class: 'wbild', bild: WETTER[w.bild] || WETTER.wolke }),
    h('p', {}, h('b', {}, w.min === w.max ? `${w.max} Grad` : `${w.min} bis ${w.max} Grad`), h('span', {}, w.text)));
}
export const mitbringen = l => h('ul', { class: 'mitbringen' }, l.map(m => h('li', {}, h('b', {}, m.wer), ' ', m.was)));

const kurz = iso => { const [, m, t] = iso.split('-').map(Number); return `${t}. ${MONAT[m - 1]}`; };
function bisWann(frist, d) {
  if (!/^\d{4}-\d\d-\d\d$/.test(frist || '')) return '';
  return frist === tagKey(d) ? 'bis heute' : frist === tagKey(plusTage(d, 1)) ? 'bis morgen' : `${frist < tagKey(d) ? 'war geplant bis' : 'bis'} ${kurz(frist)}`;
}

const aufgabe = (x, d) => h('li', {}, h('b', {}, x.was), h('small', {}, [x.wer, bisWann(x.frist, d)].filter(Boolean).join(', ')));

/** Zwei Karten: Hinweise des Tages und was die Großen erledigen wollen, je drei Stichpunkte. Antippen öffnet das Briefing. */
export function wichtig(ctx) {
  const el = h('div', { class: 'wichtig', hidden: true }), MAX = 3;
  return { el, update({ hinweise = true } = {}) {
    const b = heutigesBriefing(ctx), text = l => (Array.isArray(l) ? l : []);
    const stichwort = l => text(l).map(x => x?.kurz || x?.was).filter(Boolean);
    const hin = hinweise ? stichwort(b?.hinweise) : [], auf = stichwort(b?.aufgaben);
    el.hidden = !hin.length && !auf.length;
    wennNeu(el, [hin, auf], () => [['Heute wichtig', hin], ['Zu erledigen', auf]].filter(([, l]) => l.length).map(([name, l]) =>
      h('button', { class: 'punkte', onclick: () => ctx.gehe('briefing') }, h('h2', {}, name, l.length > MAX && h('small', {}, `${MAX} von ${l.length}`)),
        h('ul', {}, l.slice(0, MAX).map(x => h('li', {}, x))))));
  } };
}

export default {
  id: 'briefing', name: 'Briefing', zeichen: 'briefing',
  braucht: () => ['familie', 'wetter'],
  mount(ctx) {
    const el = h('div', { class: 'ansicht briefing' });
    return { el, update() {
      const b = heutigesBriefing(ctx), t = ctx.daten.familie?.wert?.termine, d = jetzt();
      // Das Briefing entsteht am Morgen. Gradzahlen und Wetter kommen deshalb aus der laufenden Vorhersage, wie auf der Wetterseite.
      const g = tagesblick(ctx.daten.wetter?.wert, d), heuteWetter = g ? { min: Math.round(g.min), max: Math.round(g.max), bild: deute(g)[0], text: deute(g)[1] } : b?.wetter;
      const wartet = d.getHours() < 8 ? 'Das Briefing kommt am Morgen.' : 'Heute ist kein Briefing angekommen.';
      wennNeu(el, [tagKey(d), b, ctx.daten.familie?.stand, !!konfig.quelle, heuteWetter, wartet], () => {
        if (!t && !konfig.quelle) return nichtVerbunden(ctx);
        const heute = termineAm(t, d).filter(x => !istElternsache(x));
        return [h('h1', {}, b?.satz || datumLang(d)), b?.satz && h('p', { class: 'datum' }, datumLang(d)),
          h('div', { class: 'felder' },
            heuteWetter && feld('Wetter', [wetterBlock(heuteWetter), b?.wetter?.anziehen && h('p', { class: 'rat' }, b.wetter.anziehen)], 'wetterfeld'),
            feld('Mitnehmen', b?.mitbringen?.length ? mitbringen(b.mitbringen) : h('p', { class: 'frei' }, b ? 'Heute nichts Besonderes.' : wartet)),
            b?.hinweise?.length > 0 && feld('Heute wichtig', h('ul', { class: 'mitbringen' }, b.hinweise.map(x => h('li', {}, x.was)))),
            b?.aufgaben?.length > 0 && feld('Zu erledigen', h('ul', { class: 'mitbringen aufgaben' }, b.aufgaben.map(x => aufgabe(x, d)))),
            feld('Termine', heute.length ? h('ul', { class: 'liste' }, heute.map(x => termin(x, d, ctx))) : h('p', { class: 'frei' }, 'Nichts eingetragen'), 'terminfeld'))];
      });
    } };
  },
};
