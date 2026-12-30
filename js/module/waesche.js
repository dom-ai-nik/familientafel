// Kachel für den Startbildschirm: Kann die Wäsche jetzt auf den Balkon?
import { h, wennNeu, jetzt } from '../kern.js';
import { WAESCHE } from '../bilder.js';
import { waeschezeit, inWorten } from '../daten/waesche.js';

export function waeschekachel() {
  const el = h('section', { class: 'waesche', hidden: true });
  return { el, update(ctx, zeigen = true) {
    const d = jetzt(), u = zeigen ? waeschezeit(ctx.daten, d) : null;
    el.hidden = !u; if (!u) return;
    const w = inWorten(u, d), b = u.balkon, quelle = b ? `Balkon ${Math.round(b.grad)}°, ${Math.round(b.feuchte)} % Feuchte`.replace('-', '−') : 'Nur nach Vorhersage';
    el.dataset.art = w.art;
    wennNeu(el, [w, quelle], () => [h('span', { class: 'leinenbild', bild: WAESCHE[w.art] || WAESCHE.raus }), h('div', {}, h('b', {}, w.titel), w.zeilen.map(z => h('span', {}, z)), h('small', {}, quelle))]);
  } };
}
