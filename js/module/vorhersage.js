// Wetter für fünf Tage. Öffnet sich über die Wetterkarte auf „Jetzt“ und steht nicht in der Leiste.
import { h, wennNeu, jetzt, tagKey, plusTage, uhrzeit, WOCHENTAG, MONAT } from '../kern.js';
import { WETTER } from '../bilder.js';
import { rundUmDieUhr, sonnenschutz, tagesblick, spanne, deute } from '../daten/wetter.js';
import { grad, tropfen } from './wetter.js';

const TAGE = 5;

export default {
  id: 'vorhersage', name: 'Wetter', unter: 'jetzt',
  braucht: () => ['wetter'],
  mount(ctx) {
    const tage = h('div', { class: 'wettertage' }), alt = h('p', { class: 'alter' });
    const el = h('div', { class: 'ansicht vorhersage' },
      h('header', {}, h('button', { class: 'knopf leise zurueck', type: 'button', onclick: () => ctx.gehe('jetzt') }, 'Zurück'), h('h1', {}, 'Wetter'), alt), tage);
    const karte = (w, d, n, std) => {
      const t = tagesblick(w, d), g = spanne(w, d), s = sonnenschutz(w, d, std); if (!t || !g) return null;
      const [bild, wort] = deute(t);
      return h('section', { class: 'wettertag' },
        h('div', { class: 'tagkopf' }, h('span', { class: 'wbild', bild: WETTER[bild] }),
          h('div', {}, h('h2', {}, n === 0 ? 'Heute' : n === 1 ? 'Morgen' : WOCHENTAG[d.getDay()], ' ', h('span', { class: 'spanne' }, `${grad(g.min)} bis ${grad(g.max)}`)),
            h('p', {}, h('span', {}, `${n < 2 ? WOCHENTAG[d.getDay()] + ', ' : ''}${d.getDate()}. ${MONAT[d.getMonth()]}`), h('span', { class: 'trenner' }, ', '), h('span', {}, wort))),
          s && h('p', { class: 'schutzzeit' }, h('b', {}, 'Sonnencreme'), h('span', {}, `${s.von} bis ${s.bis} Uhr`))),
        h('ol', { class: 'stunden' }, rundUmDieUhr(w, d).map(x => { const [b, wo] = deute(x);
          return h('li', { class: x.ende <= std && 'vorbei' }, h('span', { class: 'um' }, `${x.stunde} Uhr`), h('span', { class: 'wbild', bild: WETTER[b], role: 'img', 'aria-label': wo }), h('b', {}, grad(x.grad)), h('span', { class: 'werte' }, tropfen(x.regen))); })));
    };
    return { el, update() {
      const q = ctx.daten.wetter, w = q?.wert, d = jetzt(), std = d.getHours();
      alt.textContent = q?.stand && Date.now() - q.stand > 6 * 3600000 ? `Vorhersage von ${uhrzeit(new Date(q.stand))} Uhr` : ''; alt.hidden = !alt.textContent;
      wennNeu(tage, [tagKey(d), std, q?.stand, !!q?.fehler], () => {
        const l = w ? Array.from({ length: TAGE }, (_, i) => karte(w, plusTage(d, i), i, i ? 0 : std)).filter(Boolean) : [];
        return l.length ? l : h('p', { class: 'leerbild' }, q?.fehler ? 'Der Wetterdienst antwortet nicht.' : 'Wetter wird geladen.');
      });
    } };
  },
};
