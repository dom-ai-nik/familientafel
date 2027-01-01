// Kachel für den Startbildschirm. Sie erscheint nur, wenn sich das Aushängen lohnt, wenn Wäsche draußen hängt und wenn sie rein muss.
import { h, wennNeu, jetzt, uhrVerstellt } from '../kern.js';
import { WAESCHE } from '../bilder.js';
import { waesche, leine, rausgehaengt, reingeholt, gesehen } from '../daten/waesche.js';

const grad = n => n.toLocaleString('de-DE', { maximumFractionDigits: 1 }).replace('-', '−');

/** Schickt den Tipp an die App und zeigt danach ihren neuen Stand. */
async function melde(ctx, el, was) {
  const knoepfe = el.querySelectorAll('button'); knoepfe.forEach(b => { b.disabled = true; });
  try { ctx.daten.leine = { ...ctx.daten.leine, wert: await was(), stand: Date.now() }; ctx.neu(); }
  catch (e) { knoepfe.forEach(b => { b.disabled = false; }); el.querySelector('.fehler')?.remove(); el.append(h('p', { class: 'fehler' }, e.message)); }
}

export function waeschekachel() {
  const el = h('section', { class: 'waesche', hidden: true });
  return { el, update(ctx) {
    const u = leine(ctx.daten, jetzt()) || waesche(ctx.daten, jetzt()), l = ctx.daten.leine?.wert;
    el.hidden = !u; if (!u) return;
    el.dataset.art = u.art;
    // Melden geht nur, wenn die App das kann.
    const knopf = !l || l.alt || uhrVerstellt() ? null : l.seit ? ['Wäsche ist drin', reingeholt] : ['Wäsche rausgehängt', () => rausgehaengt(ctx.daten)];
    wennNeu(el, [u, knopf?.[0]], () => [h('span', { class: 'leinenbild', bild: WAESCHE[u.art] }),
      h('div', {}, h('b', {}, u.titel), u.zeilen.map(z => h('span', {}, z)), u.messwert && h('small', {}, `Draußen ${grad(u.messwert.grad)}°, ${Math.round(u.messwert.feuchte)} % Feuchte`)),
      knopf && h('button', { type: 'button', onclick: () => melde(ctx, el, knopf[1]) }, knopf[0])]);
  } };
}

/** Knopf für „Zuhause“: nur, wenn „Jetzt“ gerade nichts zur Wäsche zeigt. So lässt sie sich auch dann aushängen melden. */
export function waescheknopf(fertig) {
  const el = h('div', { class: 'aushaengen', hidden: true });
  return { el, update(ctx, zeigen) {
    const l = ctx.daten.leine?.wert, d = jetzt();
    el.hidden = !zeigen || !l || l.alt || !!l.seit || uhrVerstellt() || !!waesche(ctx.daten, d); if (el.hidden) { el.__sig = null; return; }
    wennNeu(el, 'da', () => h('button', { type: 'button', onclick: () => melde(ctx, el, async () => { const w = await rausgehaengt(ctx.daten); fertig(); return w; }) }, h('span', { class: 'leinenbild', bild: WAESCHE.ja }), 'Wäsche rausgehängt'));
  } };
}

/** Liegt über jeder Ansicht, sobald die Wäsche rein muss. */
export function waescheruf() {
  const el = h('div', { class: 'ruf', role: 'alertdialog', 'aria-label': 'Wäsche reinholen', hidden: true });
  return { el, update(ctx) {
    // Ein Tipp neben die Karte schließt sie und stoppt den Ton. Die Kachel bleibt orange.
    el.onclick = e => { if (e.target === el) melde(ctx, el.firstChild, gesehen); };
    const l = ctx.daten.leine?.wert; el.hidden = !l?.seit || !l.grund || !!l.gesehen; if (el.hidden) { el.__sig = null; return; }
    wennNeu(el, l.grund, () => { const karte = h('section', {}, h('span', { class: 'leinenbild', bild: WAESCHE.rein }), h('h1', {}, 'Wäsche jetzt reinholen'), h('p', {}, l.grund),
      h('button', { type: 'button', onclick: () => melde(ctx, karte, reingeholt) }, 'Wäsche ist drin')); return karte; });
  } };
}
