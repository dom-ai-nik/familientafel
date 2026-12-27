// Kalender: fünf Tage nebeneinander, nur zum Lesen.
import { h, wennNeu, jetzt, tagKey, plusTage, uhrzeit, WOCHENTAG, MONAT } from '../kern.js';
import { konfig } from '../konfig.js';
import { termineAm, istElternsache } from '../daten/familie.js';
import { ZEICHEN } from '../bilder.js';

const sauber = t => t.titel.replace(/(^|\s)#e(?=\s|$)/i, '').trim();
export function termin(t, tag, ctx) {
  const nr = Math.max(0, (ctx.daten.familie?.wert?.kalender || []).indexOf(t.k));
  const von = new Date(t.von), begann = tagKey(von) < tagKey(tag);
  return h('li', { class: 'termin', 'data-kal': nr }, h('span', { class: 'zeit' }, t.ganz ? 'ganzer Tag' : begann ? 'läuft' : uhrzeit(von)),
    h('b', {}, sauber(t)), h('small', {}, [t.k, t.ort].filter(Boolean).join(', ')));
}
export const nichtVerbunden = ctx => h('div', { class: 'leerbild' }, h('p', {}, 'Der Google-Kalender ist noch nicht verbunden.'),
  h('button', { class: 'knopf', type: 'button', onclick: () => ctx.gehe('eltern') }, 'Im Elternbereich verbinden'));
export function standFamilie(q) {
  if (!q?.stand) return q?.fehler ? 'Der Kalender antwortet nicht.' : '';
  const m = Math.floor((Date.now() - q.stand) / 60000);
  return m < 20 ? '' : `Kalender von ${m < 120 ? `vor ${m} Minuten` : uhrzeit(new Date(q.stand)) + ' Uhr'}.`;
}

export default {
  id: 'kalender', name: 'Kalender', zeichen: 'kalender',
  braucht: () => ['familie'],
  mount(ctx) {
    let ab = 0, alles = false;
    const titel = h('h1'), tage = h('div', { class: 'tage' }), alt = h('p', { class: 'alter' });
    const blaettern = n => () => { ab = Math.max(0, Math.min(25, ab + n)); ctx.neu(); };
    const zurueck = h('button', { class: 'rund', type: 'button', 'aria-label': 'Frühere Tage', bild: ZEICHEN.links, onclick: blaettern(-5) });
    const filter = h('button', { class: 'knopf leise', type: 'button', onclick: () => { alles = !alles; ctx.neu(); } });
    const el = h('div', { class: 'ansicht kalender' }, h('div', { class: 'leiste' }, zurueck, titel, h('button', { class: 'rund', type: 'button', 'aria-label': 'Spätere Tage', bild: ZEICHEN.rechts, onclick: blaettern(5) }), filter), alt, tage);
    return { el, update() {
      const q = ctx.daten.familie, t = q?.wert?.termine, heute = jetzt(), start = plusTage(heute, ab), ende = plusTage(start, 4);
      zurueck.disabled = ab === 0;
      const versteckt = (t || []).filter(istElternsache).length;
      filter.hidden = !versteckt; filter.textContent = alles ? 'Elternaufgaben ausblenden' : 'Elternaufgaben zeigen'; filter.setAttribute('aria-pressed', alles);
      titel.textContent = `${start.getDate()}. ${start.getMonth() === ende.getMonth() ? '' : MONAT[start.getMonth()] + ' '}bis ${ende.getDate()}. ${MONAT[ende.getMonth()]}`;
      const a = konfig.quelle || t ? standFamilie(q) : ''; alt.hidden = !a; alt.textContent = a;
      wennNeu(tage, [tagKey(start), alles, q?.stand, !!konfig.quelle], () => {
        if (!t) return konfig.quelle ? h('p', { class: 'leerbild' }, 'Kalender wird geladen.') : nichtVerbunden(ctx);
        return [0, 1, 2, 3, 4].map(i => {
          const d = plusTage(start, i), l = termineAm(t, d).filter(x => alles || !istElternsache(x)), n = ab + i;
          return h('section', { class: `tag${n === 0 ? ' heute' : ''}` }, h('h2', {}, n === 0 ? 'Heute' : n === 1 ? 'Morgen' : WOCHENTAG[d.getDay()], h('small', {}, `${n < 2 ? WOCHENTAG[d.getDay()] + ', ' : ''}${d.getDate()}.${d.getMonth() + 1}.`)),
            l.length ? h('ul', {}, l.map(x => termin(x, d, ctx))) : h('p', { class: 'frei' }, 'Nichts eingetragen'));
        });
      });
    } };
  },
};
