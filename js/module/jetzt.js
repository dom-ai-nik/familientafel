// Startbildschirm: zeigt je nach Uhrzeit das, was gerade gebraucht wird.
import { h, wennNeu, jetzt, uhrzeit, datumLang, plusTage, tagKey } from '../kern.js';
import { konfig, hatDienst } from '../konfig.js';
import { nachLoebtau, einstieg, erreichbar } from '../daten/abfahrten.js';
import { termineAm, istElternsache } from '../daten/familie.js';
import { spuren, restzeit } from './kinder.js';
import { kitaPlan, tafel } from './abfahrten.js';
import { termin, nichtVerbunden, standFamilie } from './kalender.js';
import { heutigesBriefing, mitbringen, wichtig } from './briefing.js';
import { wetterband, jetztWetter, morgenWetter } from './wetter.js';
import { waeschekachel } from './waesche.js';
import { ablauf, wechsle } from '../daten/ablauf.js';
import { inHuelle } from '../huelle.js';

// --- Zeigeruhr. Der farbige Keil läuft vom Minutenzeiger bis zum Losgehen. ----------------
const P = (w, r) => [100 + r * Math.sin(w), 100 - r * Math.cos(w)].map(n => n.toFixed(2)).join(' ');
const keil = (von, bis, r) => { const a = von * Math.PI / 30, b = bis * Math.PI / 30; return `M100 100L${P(a, r)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${P(b, r)}Z`; };
const ZIFFERN = Array.from({ length: 12 }, (_, i) => { const [x, y] = P((i + 1) * Math.PI / 6, 76).split(' '); return `<text x="${x}" y="${y}" dy=".36em">${i + 1}</text>`; }).join('');
const STRICHE = Array.from({ length: 60 }, (_, i) => i % 5 ? `<path d="M${P(i * Math.PI / 30, 91)}L${P(i * Math.PI / 30, 95)}"/>` : `<path class="fuenf" d="M${P(i * Math.PI / 30, 88)}L${P(i * Math.PI / 30, 95)}"/>`).join('');
export function uhr() {
  const el = h('div', { class: 'zeigeruhr', role: 'img' });
  return { el, update(ziele = []) {
    const d = jetzt(), m = d.getMinutes() + d.getSeconds() / 60, s = d.getHours() % 12 + m / 60;
    el.setAttribute('aria-label', `Es ist ${uhrzeit(d)} Uhr`);
    const offen = ziele.map((z, i) => ({ nr: i + 1, rest: z ? (z - d) / 60000 : 0 })).filter(z => z.rest > 0 && z.rest < 60).sort((a, b) => b.rest - a.rest);
    const gleich = offen.length > 1 && Math.abs(offen[0].rest - offen[1].rest) < 3;
    wennNeu(el, `${Math.floor(d / 5000)}${offen.map(o => o.rest.toFixed(1))}`, () => {
      const t = document.createElement('template');
      t.innerHTML = `<svg viewBox="0 0 200 200"><circle class="blatt" cx="100" cy="100" r="96"/>${offen.map((o, i) => `<path class="keil k${o.nr}" d="${keil(m, m + o.rest, gleich && i ? 48 : 94)}"/>`).join('')}
        <g class="striche">${STRICHE}</g><g class="ziffern">${ZIFFERN}</g><path class="std" d="M100 100L${P(s * Math.PI / 6, 48)}"/><path class="min" d="M100 100L${P(m * Math.PI / 30, 74)}"/><circle class="nabe" cx="100" cy="100" r="6"/></svg>`;
      return t.content.firstChild;
    });
  } };
}

/** Wechselt zwischen Standardansicht und Routine. Steht in beiden Ansichten oben rechts. */
function wechselknopf(ctx) {
  const el = h('button', { class: 'wechsel', type: 'button', onclick: () => { wechsle(); ctx.takt(); } });
  return { el, update() {
    const a = ablauf(); el.hidden = !a.knopf;
    const text = a.routine ? 'Standardansicht' : a.teil === 'morgen' ? 'Morgenroutine starten' : 'Abendroutine starten';
    wennNeu(el, text, () => text);
  } };
}

const laeuftUeber = e => !e.hidden && e.scrollHeight > e.clientHeight + 2;

// --- Morgen und Abend: Kinderspuren mit Uhr -------------------------------------------------
function routine(teil, ctx) {
  const s = spuren(teil, ctx), u = uhr(), digital = h('p', { class: 'digital' }), bus = tafel('Zur Kita');
  const tasche = h('section', { class: 'mit' });
  const sammel = h('div', { class: 'sammel' }, bus.el, tasche); // alles neben der Uhr in einer Karte
  const seite = h('aside', { class: 'seite' }, h('div', { class: 'uhrblock' }, u.el, digital), sammel);
  // Morgens das Wetter von heute unter den Spuren, abends ein kurzer Blick auf morgen in der Seitenleiste.
  const band = teil === 'morgen' ? wetterband({ auf: () => ctx.gehe('vorhersage') }) : null, morgen = teil === 'abend' ? morgenWetter({ auf: () => ctx.gehe('vorhersage') }) : null;
  const waesche = waeschekachel(), heute = teil === 'morgen' ? wichtig(ctx) : null, wechsel = wechselknopf(ctx);
  if (morgen) sammel.append(morgen.el); sammel.append(waesche.el, wechsel.el);
  const el = h('div', { class: `ansicht start ${teil}` }, s.el, heute?.el, band?.el, seite);
  return { el, update() {
    const plan = teil === 'morgen' ? kitaPlan(ctx) : null;
    s.update(plan); heute?.update();
    band?.update(ctx.daten.wetter, jetzt(), jetzt().getHours()); morgen?.update(ctx.daten.wetter, plusTage(jetzt(), 1));
    const r = konfig.kinder.map(k => restzeit(k, teil, plan));
    u.update(r.map(x => x.bis)); digital.textContent = uhrzeit(jetzt());
    const vorn = !plan || !hatDienst(konfig.kinder.find(k => k.ziel === 'schule') || {}) || r.some(x => x.unterwegs);
    el.classList.toggle('busvorn', !!plan && vorn);
    bus.el.hidden = !plan;
    if (plan) bus.update(plan.wahl.slice(0, 2), ctx.daten.kita, { gross: vorn && 2, knapp: !vorn });
    const morgens = teil === 'morgen', tag = plusTage(jetzt(), 1);
    const l = morgens ? heutigesBriefing(ctx)?.mitbringen || [] : termineAm(ctx.daten.familie?.wert?.termine, tag).filter(x => !istElternsache(x));
    tasche.hidden = !l.length;
    wennNeu(tasche, l, () => morgens ? [h('h2', {}, 'Mitnehmen'), mitbringen(l)] : [h('h2', {}, 'Morgen'), kurzliste(l, tag, ctx, 'kurz')]);
    // Bus, Mitnehmen und Termine gehen vor: Die Wäsche weicht, wenn der Platz fehlt.
    waesche.update(ctx); wechsel.update(); sammel.hidden = false;
    const voll = () => [sammel, tasche, bus.el, morgen?.el].some(e => e && laeuftUeber(e));
    sammel.classList.remove('eng');
    if (voll()) waesche.el.hidden = true;
    if (morgens) sammel.classList.toggle('eng', voll()); else kuerze(tasche, voll);
    sammel.hidden = [...sammel.children].every(e => e.hidden);
  } };
}

/** Unter der Liste steht, wie viele Termine fehlen. Ohne den Satz sähe es so aus, als gäbe es nicht mehr. */
function zaehle(ul, n) {
  ul.dataset.rest = n; const p = ul.nextElementSibling; p.hidden = !n;
  p.textContent = !ul.children.length ? `${n} ${n === 1 ? 'Termin' : 'Termine'}, alle im Kalender` : n === 1 ? 'und 1 weiterer Termin' : `und ${n} weitere Termine`;
}
/** Höchstens drei Termine eines Tages, dazu die Zahl der übrigen. */
function kurzliste(l, tag, ctx, kl) {
  const ul = h('ul', { class: kl }, l.slice(0, 3).map(x => termin(x, tag, ctx))), p = h('p', { class: 'mehr' });
  const platz = h('div', {}, ul, p); zaehle(ul, Math.max(0, l.length - 3)); return [...platz.childNodes];
}

/** Zu viele Termine: ganze Zeilen zeigen und den Rest zählen, statt eine Zeile anzuschneiden. */
function kuerze(plan, voll = () => plan.scrollHeight > plan.clientHeight + 1) {
  while (voll()) {
    const l = [...plan.querySelectorAll('li')].at(-1); if (!l) break;
    const ul = l.parentNode; l.remove(); zaehle(ul, +ul.dataset.rest + 1);
  }
}

// --- Tag und später Abend: Uhr, Termine, Bus ---------------------------------------------------
function brett(ctx, spaet) {
  const u = uhr(), digital = h('p', { class: 'digital' }), datum = h('p', { class: 'datum' }), draussen = jetztWetter(), waesche = waeschekachel(), wechsel = wechselknopf(ctx), band = wetterband({ titel: 'Wetter heute', auf: () => ctx.gehe('vorhersage') });
  const plan = h('section', { class: 'plan' }), bus = tafel('Nach Löbtau'), heute = wichtig(ctx);
  return { el: h('div', { class: 'ansicht brett' }, h('section', { class: 'zeitfeld' }, h('div', { class: 'uhrteil' }, u.el, digital), h('div', { class: 'infoteil' }, datum, draussen.el, waesche.el, wechsel.el)), heute.el, plan, bus.el, band.el), update() {
    const d = jetzt(), q = ctx.daten.familie, t = q?.wert?.termine;
    u.update(); digital.textContent = uhrzeit(d); wennNeu(datum, tagKey(d), () => { const [tag, rest] = datumLang(d).split(', '); return [h('b', {}, tag), h('span', { class: 'komma' }, ', '), h('span', {}, rest)]; });
    // Spät am Abend zählt der nächste Tag. Nach Mitternacht heißt er schon „heute“.
    const vor = spaet && d.getHours() >= 12;
    heute.update({ hinweise: !vor });
    draussen.update(ctx.daten.wetter); waesche.update(ctx); wechsel.update(); band.update(ctx.daten.wetter, d, d.getHours(), vor ? 'Wetter heute Nacht' : 'Wetter heute');
    if (wennNeu(plan, [tagKey(d), Math.floor(d / 300000), q?.stand, vor, !!konfig.quelle, plan.clientHeight, plan.clientWidth, document.fonts?.status], () => {
      if (!t) return [h('h2', {}, 'Heute'), konfig.quelle ? h('p', { class: 'frei' }, 'Kalender wird geladen.') : nichtVerbunden(ctx)];
      const block = (name, tag) => {
        const l = termineAm(t, tag).filter(x => !istElternsache(x) && (x.ganz || new Date(x.bis) > d));
        return [h('h2', {}, name), l.length ? kurzliste(l, tag, ctx, 'liste') : h('p', { class: 'frei' }, name === 'Heute' ? 'Heute steht nichts mehr an.' : 'Nichts eingetragen')];
      };
      return [vor ? [] : block('Heute', d), block('Morgen', plusTage(d, 1)), vor ? block('Übermorgen', plusTage(d, 2)) : [], standFamilie(q) && h('p', { class: 'alter' }, standFamilie(q))];
    })) kuerze(plan);
    const alle = [...(ctx.daten.altplauen?.wert || []), ...(ctx.daten.plauen?.wert || [])].filter(a => nachLoebtau(a) && einstieg(a));
    const eigene = erreichbar(alle, konfig.weg).sort((x, y) => x.ab - y.ab);
    // Die nächste 63 und die nächste 160 stehen immer da, auch wenn vorher viele andere Busse fahren.
    const fest = ['63', '160'].map(n => eigene.find(x => x.linie === n && !x.aus)).filter(Boolean);
    const zeige = n => [...fest, ...eigene.filter(x => !fest.includes(x))].slice(0, n).sort((x, y) => x.ab - y.ab);
    const a = ctx.daten.altplauen, p = ctx.daten.plauen;
    bus.update(zeige(heute.el.hidden ? 4 : innerWidth > innerHeight * 1.3 ? 2 : 3), !a?.stand || !p?.stand ? a : a.stand < p.stand ? a : p, { gross: 1 });
  } };
}

export default {
  id: 'jetzt', name: 'Jetzt', zeichen: 'jetzt',
  braucht(ctx) {
    const immer = ['familie', 'wetter', ...(inHuelle ? ['switchbot', 'leine'] : [])]; // der Balkonsensor für die Wäsche
    if (ctx.phase === 'morgen') return [...immer, ...(konfig.kinder.some(k => k.ziel === 'kita' && hatDienst(k)) ? ['kita'] : [])];
    return ctx.phase === 'abend' ? immer : [...immer, 'altplauen', 'plauen'];
  },
  mount(ctx) {
    const el = h('div', { class: 'fuell' });
    let p, teil;
    return { el, update() {
      if (p !== ctx.phase) {
        p = ctx.phase;
        teil = p === 'morgen' || p === 'abend' ? routine(p, ctx) : brett(ctx, p === 'spaet');
        el.replaceChildren(teil.el);
      }
      teil.update();
    } };
  },
};
