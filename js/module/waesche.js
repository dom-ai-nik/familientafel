// Kachel für den Startbildschirm: Lohnt sich die Wäsche jetzt auf dem Balkon?
import { h, wennNeu, jetzt } from '../kern.js';
import { WAESCHE } from '../bilder.js';
import { waesche } from '../daten/waesche.js';

const grad = n => n.toLocaleString('de-DE', { maximumFractionDigits: 1 }).replace('-', '−');

export function waeschekachel() {
  const el = h('section', { class: 'waesche', hidden: true });
  return { el, update(ctx) {
    const u = waesche(ctx.daten, jetzt());
    el.hidden = !u; if (!u) return;
    el.dataset.art = u.art;
    wennNeu(el, u, () => [h('span', { class: 'leinenbild', bild: WAESCHE[u.art] }),
      h('div', {}, h('b', {}, u.titel), u.zeilen.map(z => h('span', {}, z)), u.messwert && h('small', {}, `Draußen ${grad(u.messwert.grad)}°, ${Math.round(u.messwert.feuchte)} % Feuchte`))]);
  } };
}
