// Kalender: immer eine volle Woche von Montag bis Sonntag auf einer Seite, nur zum Lesen.
import { h, wennNeu, jetzt, tagKey, plusTage, uhrzeit, datumLang, WOCHENTAG, MONAT } from '../kern.js';
import { konfig } from '../konfig.js';
import { termineAm, istElternsache, sauber, montag } from '../daten/familie.js';
import { ZEICHEN } from '../bilder.js';

export function termin(t, tag, ctx) {
  const nr = Math.max(0, (ctx.daten.familie?.wert?.kalender || []).indexOf(t.k));
  const von = new Date(t.von), begann = tagKey(von) < tagKey(tag);
  // Familienmöglichkeiten sind nur Ideen: ohne Farbstrich und Hintergrund, der Ort nur, wenn er nicht schon im Titel steht.
  const klein = t.moeglich ? [t.titel.includes(t.ort) ? '' : t.ort] : [t.k, t.ort];
  return h('li', { class: `termin${t.moeglich ? ' moeglich' : ''}`, 'data-kal': nr }, h('span', { class: 'zeit' }, t.ganz ? 'ganzer Tag' : begann ? 'läuft' : uhrzeit(von)),
    h('b', {}, sauber(t)), h('small', {}, klein.filter(Boolean).join(', ')));
}
export const nichtVerbunden = ctx => h('div', { class: 'leerbild' }, h('p', {}, 'Der Google-Kalender ist noch nicht verbunden.'),
  h('button', { class: 'knopf', type: 'button', onclick: () => ctx.gehe('eltern') }, 'Im Elternbereich verbinden'));
export function standFamilie(q) {
  if (!q?.stand) return q?.fehler ? 'Der Kalender antwortet nicht.' : '';
  const m = Math.floor((Date.now() - q.stand) / 60000);
  return m < 20 ? '' : `Kalender von ${m < 120 ? `vor ${m} Minuten` : uhrzeit(new Date(q.stand)) + ' Uhr'}.`;
}

const TAGE_VORAUS = 30; // So weit reichen die Daten aus dem Google-Skript, siehe TAGE dort.
/** Kalenderwoche nach ISO 8601: Die Woche gehört zu dem Jahr, in dem ihr Donnerstag liegt. */
export function kalenderwoche(d) {
  const t = plusTage(montag(d), 3), erster = new Date(t.getFullYear(), 0, 1);
  return 1 + Math.floor(Math.round((t - erster) / 864e5) / 7);
}

export default {
  id: 'kalender', name: 'Kalender', zeichen: 'kalender',
  braucht: () => ['familie'],
  mount(ctx) {
    let woche = 0, alles = false, einzeln = null; // einzeln: ein Tag in voller Länge
    const titel = h('h1'), tage = h('div', { class: 'tage' }), alt = h('p', { class: 'alter' });
    const geh = n => () => { woche += n; einzeln = null; ctx.neu(); };
    const zurueck = h('button', { class: 'rund', type: 'button', 'aria-label': 'Frühere Woche', bild: ZEICHEN.links, onclick: geh(-1) });
    const weiter = h('button', { class: 'rund', type: 'button', 'aria-label': 'Spätere Woche', bild: ZEICHEN.rechts, onclick: geh(1) });
    const filter = h('button', { class: 'knopf leise', type: 'button', onclick: () => { alles = !alles; ctx.neu(); } });
    const schluss = h('button', { class: 'knopf leise', type: 'button', onclick: () => { einzeln = null; ctx.neu(); } }, 'Ganze Woche');
    const el = h('div', { class: 'ansicht kalender' }, h('div', { class: 'leiste' }, zurueck, titel, weiter, filter, schluss), alt, tage);

    const passt = () => tage.scrollHeight <= tage.clientHeight + 1 && [...tage.children].every(e => e.scrollHeight <= e.clientHeight + 1);
    /** Die Woche muss ganz auf die Seite: erst enger setzen, dann kürzen. Vergangene Tage weichen zuerst, dann Ideen, dann der vollste Tag. */
    function fuege() {
      for (const d of ['d0', 'd1', 'd2']) { tage.dataset.dichte = d; if (passt()) return; }
      const listen = [...tage.querySelectorAll('ul')];
      for (let i = 0; i < 200 && !passt(); i++) {
        const voll = listen.filter(u => u.children.length), alte = voll.filter(u => u.closest('.vorbei'));
        const ideen = voll.filter(u => u.querySelector('.moeglich'));
        const ul = (alte.length ? alte : ideen.length ? ideen : voll).sort((a, b) => b.scrollHeight - a.scrollHeight)[0]; if (!ul) return;
        ([...ul.querySelectorAll('.moeglich')].pop() || ul.lastChild).remove(); const n = +(ul.dataset.rest || 0) + 1, k = ul.nextElementSibling; ul.dataset.rest = n;
        k.hidden = false; k.textContent = ul.children.length ? `${n} weitere` : `${n} ${n === 1 ? 'Termin' : 'Termine'}`;
      }
    }
    return { el, update() {
      const q = ctx.daten.familie, w = q?.wert, t = w?.termine && [...(w.gewesen || []), ...w.termine, ...(w.moeglich || [])], heute = jetzt(), ersterTag = montag(heute);
      const hoechstens = Math.floor((TAGE_VORAUS + (heute.getDay() + 6) % 7 - 6) / 7);
      woche = Math.max(0, Math.min(hoechstens, woche));
      const start = plusTage(ersterTag, woche * 7), ende = plusTage(start, 6);
      zurueck.disabled = woche === 0; weiter.disabled = woche === hoechstens;
      zurueck.hidden = weiter.hidden = !!einzeln; schluss.hidden = !einzeln;
      filter.hidden = !!einzeln || !(t || []).some(x => !x.moeglich && istElternsache(x)); filter.textContent = 'Elternaufgaben'; filter.setAttribute('aria-pressed', alles);
      const spanne = `${start.getDate()}. ${start.getMonth() === ende.getMonth() ? '' : MONAT[start.getMonth()] + ' '}bis ${ende.getDate()}. ${MONAT[ende.getMonth()]}`;
      wennNeu(titel, [spanne, einzeln], () => einzeln ? datumLang(new Date(einzeln + 'T12:00')) : [spanne, h('span', { class: 'kw' }, ` (KW ${kalenderwoche(start)})`)]);
      const a = konfig.quelle || t ? standFamilie(q) : ''; alt.hidden = !a; alt.textContent = a;
      tage.classList.toggle('einzeln', !!einzeln);
      if (wennNeu(tage, [tagKey(heute), tagKey(start), einzeln, alles, q?.stand, !!konfig.quelle, tage.clientHeight, tage.clientWidth, document.fonts?.status], () => {
        if (!t) return konfig.quelle ? h('p', { class: 'leerbild' }, 'Kalender wird geladen.') : nichtVerbunden(ctx);
        return [0, 1, 2, 3, 4, 5, 6].map(i => plusTage(start, i)).filter(d => !einzeln || tagKey(d) === einzeln).map(d => {
          const k = tagKey(d), l = termineAm(t, d).filter(x => alles || x.moeglich || !istElternsache(x)), wann = k === tagKey(heute) ? 'Heute' : k === tagKey(plusTage(heute, 1)) ? 'Morgen' : '', vorbei = k < tagKey(heute);
          // Google liefert nur ab heute. Was davor lag, kennt das Tablet erst ab dem Tag, an dem es zugehört hat.
          const leer = vorbei && !(w.seit <= k) ? 'Vorbei' : 'Nichts eingetragen';
          return h('section', { class: `tag${wann === 'Heute' ? ' heute' : vorbei ? ' vorbei' : ''}`, 'data-tag': k, onclick: () => { if (!einzeln) { einzeln = k; ctx.neu(); } } }, h('h2', {}, wann || WOCHENTAG[d.getDay()], h('small', {}, `${wann ? WOCHENTAG[d.getDay()] + ', ' : ''}${d.getDate()}.${d.getMonth() + 1}.`)),
            l.length ? [h('ul', {}, l.map(x => termin(x, d, ctx))), h('button', { class: 'rest', type: 'button', hidden: true })] : h('p', { class: 'frei' }, leer));
        });
      })) { if (einzeln || !t) tage.dataset.dichte = 'd0'; else fuege(); }
    } };
  },
};
