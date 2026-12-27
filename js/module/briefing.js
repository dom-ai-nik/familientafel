// Familienbriefing: kommt jeden Morgen aus Google Drive, geschrieben von der Aufgabe "Morgenbriefing".
import { h, wennNeu, jetzt, tagKey, datumLang } from '../kern.js';
import { konfig } from '../konfig.js';
import { WETTER } from '../bilder.js';
import { termineAm, istElternsache } from '../daten/familie.js';
import { termin, nichtVerbunden } from './kalender.js';

export const heutigesBriefing = ctx => { const b = ctx.daten.familie?.wert?.briefing; return b && b.datum === tagKey(jetzt()) ? b : null; };
const feld = (titel, inhalt, kl = '') => h('section', { class: `feld ${kl}` }, h('h2', {}, titel), inhalt);

export function wetterBlock(w) {
  return h('div', { class: 'wetter' }, h('span', { class: 'wbild', bild: WETTER[w.bild] || WETTER.wolke }),
    h('p', {}, h('b', {}, w.min === w.max ? `${w.max} Grad` : `${w.min} bis ${w.max} Grad`), h('span', {}, w.text)));
}
export const mitbringen = l => h('ul', { class: 'mitbringen' }, l.map(m => h('li', {}, h('b', {}, m.wer), ' ', m.was)));

export default {
  id: 'briefing', name: 'Briefing', zeichen: 'briefing',
  braucht: () => ['familie'],
  mount(ctx) {
    const el = h('div', { class: 'ansicht briefing' });
    return { el, update() {
      const b = heutigesBriefing(ctx), t = ctx.daten.familie?.wert?.termine, d = jetzt();
      wennNeu(el, [tagKey(d), b, ctx.daten.familie?.stand, !!konfig.quelle], () => {
        if (!t && !konfig.quelle) return nichtVerbunden(ctx);
        const heute = termineAm(t, d).filter(x => !istElternsache(x));
        return [h('h1', {}, b?.satz || datumLang(d)), b?.satz && h('p', { class: 'datum' }, datumLang(d)),
          h('div', { class: 'felder' },
            b?.wetter && feld('Wetter', [wetterBlock(b.wetter), b.wetter.anziehen && h('p', { class: 'rat' }, b.wetter.anziehen)], 'wetterfeld'),
            feld('Mitnehmen', b?.mitbringen?.length ? mitbringen(b.mitbringen) : h('p', { class: 'frei' }, b ? 'Heute nichts Besonderes.' : 'Das Briefing kommt gegen 6:45 Uhr.')),
            feld('Termine', heute.length ? h('ul', { class: 'liste' }, heute.map(x => termin(x, d, ctx))) : h('p', { class: 'frei' }, 'Nichts eingetragen')))];
      });
    } };
  },
};
