// Belohnung, wenn ein Kind fertig ist: Konfetti, Feuerwerk und Witz oder eine Fahrt mit der Dampflok. Liegt über allem und schließt von selbst.
import { h, speicher, sprich, stille, geraeusch, jetzt, tagKey, minuteDesTages } from '../kern.js';
import { offen as ohnePunkt, schreibGut } from '../daten/punkte.js';
import { aufgaben } from '../daten/kindertag.js';
import { naechsterWitz } from '../daten/witze.js';
import { ZEICHEN } from '../bilder.js';
import { FIGUR } from '../kinderbilder.js';

export const ARTEN = { konfetti: 'Konfetti und Witz', zug: 'Dampflok', keine: 'Keine' };

// --- Wann? Je Kind einmal am Tag nach der Morgenroutine, nach allen Aufgaben und nach der Abendroutine (die erst mit allen Aufgaben). ---
const heute = () => { const z = speicher.lies('belohnung', {}); return z.tag === tagKey(jetzt()) ? z : { tag: tagKey(jetzt()) }; };
/** Nur zur passenden Tageszeit, sonst wäre die Belohnung für den Abend schon mittags verbraucht. */
const passt = teil => { const m = minuteDesTages(jetzt()); return teil === 'aufgaben' || (teil === 'morgen' ? m < 12 * 60 : m >= 16 * 60); };
/** Ab 17 Uhr ist Abend: leiser, und beim Zug der Tag statt der Nacht. */
const spaet = teil => teil === 'abend' || (teil === 'aufgaben' && minuteDesTages(jetzt()) >= 17 * 60);
/** teil: 'morgen', 'aufgaben' oder 'abend'. Ergebnis: 'da', 'aufgaben' (die fehlen noch), 'frei' (Eltern müssen noch freigeben) oder null. */
export function belohnung(kind, teil) {
  const ohne = !ARTEN[kind.belohnung] || kind.belohnung === 'keine'; // Punkte gibt es auch ohne Überraschung, dafür braucht es nur die Freigabe
  if (ohne && (teil !== 'aufgaben' || heute().frei?.includes(kind.id)) || !passt(teil) || heute()[kind.id]?.includes(teil)) return null;
  const a = teil === 'morgen' ? [] : aufgaben(kind);
  if (teil === 'aufgaben' && !a.length) return null;
  return a.some(x => !x.fertig) ? 'aufgaben' : a.length && !heute().frei?.includes(kind.id) ? 'frei' : 'da';
}
/** Die Eltern haben die Aufgaben gesehen. Nimmt jemand danach einen Haken zurück, gilt die Freigabe nicht mehr. */
export function gibFrei(kind, ja = true) { const z = heute(); z.frei = [...(z.frei || []).filter(x => x !== kind.id), ...(ja ? [kind.id] : [])]; speicher.schreib('belohnung', z); if (ja) schreibGut(kind); }
/** Zurückgesetzt: Diese Überraschungen dürfen heute noch einmal kommen. */
export function nochmal(kind, ...teile) { const z = heute(); z[kind.id] = (z[kind.id] || []).filter(t => !teile.includes(t)); speicher.schreib('belohnung', z); }

/** Rechenaufgabe, die nur Erwachsene im Kopf lösen. Steht vor dem Elternbereich und vor der Freigabe. */
export function rechentor(gut, zurueck, ...oben) {
  const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4), hinweis = h('p', { class: 'meldung', role: 'status' });
  let ein = '';
  const anz = h('output', { class: 'anzeige' }, '');
  const tippe = z => { ein = z === 'weg' ? ein.slice(0, -1) : (ein + z).slice(0, 2); anz.textContent = ein; hinweis.textContent = ''; if (ein.length === 2) { if (+ein === a * b) gut(); else { hinweis.textContent = 'Das stimmt noch nicht.'; ein = ''; anz.textContent = ''; } } };
  return h('div', { class: 'tor' }, oben, h('h1', {}, `Wie viel ist ${a} mal ${b}?`), anz, h('div', { class: 'tasten' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map(z => h('button', { type: 'button', onclick: () => tippe(String(z)) }, z)),
    h('button', { type: 'button', onclick: zurueck }, 'Zurück'), h('button', { type: 'button', onclick: () => tippe('0') }, 0), h('button', { type: 'button', onclick: () => tippe('weg') }, 'Löschen')), hinweis);
}
/** Fragt die Eltern, ob die Aufgaben wirklich erledigt sind. Danach startet die Überraschung. */
let frage = null, danach = null; // danach: Nach der Überraschung sieht das Kind, wie seine Punkte ankommen
export function frageEltern(kind, teil, ctx) {
  const app = document.getElementById('app'), zu = () => { frage?.remove(); frage = null; app.classList.remove('feiert'); };
  zu();
  frage = h('section', { class: 'belohnung freigabe', role: 'dialog', 'aria-label': `Freigabe für ${kind.name}` }, rechentor(() => { zu(); gibFrei(kind); const zeige = () => ctx.gehe('punkte'); if (ARTEN[kind.belohnung] && kind.belohnung !== 'keine') { if (teil === 'aufgaben') danach = zeige; feiere(kind, teil, ctx); } else zeige(); }, () => { zu(); ctx.neu(); },
    h('h2', {}, `Für Eltern: Hat ${kind.name} alles erledigt?`), h('ul', {}, aufgaben(kind).map(x => h('li', {}, x.name))), h('p', { class: 'erklaer' }, `${ohnePunkt(kind).length ? `Das gibt ${ohnePunkt(kind).length === 1 ? '1 Punkt' : ohnePunkt(kind).length + ' Punkte'}. ` : ''}Wenn etwas fehlt: Zurück tippen und den Finger auf die Aufgabe halten, dann ist sie wieder offen.`)));
  app.append(frage); app.classList.add('feiert');
}
const merke = (kind, teil) => { const z = heute(); z[kind.id] = [...(z[kind.id] || []), teil, ...(teil === 'abend' ? ['aufgaben'] : [])]; speicher.schreib('belohnung', z); };

// --- Rahmen ---------------------------------------------------------------------------
let offen = null; const reihe = [];
/** Die Dampflok fährt absichtlich verkehrt herum, morgens durch die Nacht und abends durch den Tag. Leiser ist es trotzdem abends.
    probe: Vorschau aus dem Elternbereich, zählt nicht. */
export function feiere(kind, teil, ctx, probe = false) {
  if (offen) { if (!reihe.some(r => r[0] === kind)) reihe.push([kind, teil, ctx, probe]); return; }
  const leise = spaet(teil), nacht = kind.belohnung === 'zug' ? !leise : leise, uhren = new Set(); let bild = 0, zu = false;
  const el = h('section', { class: `belohnung b-${kind.belohnung}${nacht ? ' nacht' : ''}`, role: 'dialog', 'aria-label': `Belohnung für ${kind.name}` });
  const b = { el, kind, leise, gutnacht: teil === 'abend', nach: (ms, f) => { const u = setTimeout(() => { uhren.delete(u); f(); }, ms); uhren.add(u); },
    /** Ruft f(Sekunden seit Beginn, Sekunden seit dem letzten Bild) bis zum Schließen auf. */
    male: f => { let start, alt; const lauf = t => { if (zu) return; start ??= t; f((t - start) / 1000, Math.min(0.05, (t - (alt ?? t)) / 1000)); alt = t; bild = requestAnimationFrame(lauf); }; bild = requestAnimationFrame(lauf); },
    zaehlt: () => { if (!probe) merke(kind, teil); },
    schluss: () => { if (zu) return; zu = true; cancelAnimationFrame(bild); uhren.forEach(clearTimeout); el.remove(); app.classList.remove('feiert'); offen = null; ctx.neu(); const n = reihe.shift(); if (n) feiere(...n); else { const d = danach; danach = null; d?.(); } } };
  const app = document.getElementById('app');
  offen = b; app.append(el); app.classList.add('feiert');
  (kind.belohnung === 'zug' ? zug : konfetti)(b);
  el.append(h('button', { class: 'rund zu', type: 'button', 'aria-label': 'Schließen', bild: ZEICHEN.zu || '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>', onclick: () => { stille(); b.schluss(); } }));
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') { reihe.length = 0; danach = null; offen?.schluss(); if (frage) { frage.remove(); frage = null; document.getElementById('app').classList.remove('feiert'); } } });

const zufall = (a, b) => a + Math.random() * (b - a);
/** So lange braucht die Stimme höchstens für einen Satz. */
const redezeit = text => 1300 + text.length * 85;

// --- Konfetti, Feuerwerk, Witz ------------------------------------------------------------
function konfetti(b) {
  const { el, kind, leise } = b, flaeche = h('canvas', { 'aria-hidden': 'true' }), [frage, antwort] = naechsterWitz();
  const frageEl = h('p', { class: 'frage' }), antwortEl = h('p', { class: 'antwort' });
  el.append(flaeche, h('div', { class: 'mitteilung' }, h('div', { class: 'bfigur', bild: FIGUR[kind.figur].bild }), h('h1', {}, `Alles geschafft, ${kind.name}!`), h('div', { class: 'witz' }, frageEl, antwortEl)));
  b.zaehlt();
  const B = el.clientWidth, H = el.clientHeight, dichte = Math.min(1.5, devicePixelRatio || 1), c = flaeche.getContext('2d');
  flaeche.width = B * dichte; flaeche.height = H * dichte; c.scale(dichte, dichte);
  const FARBEN = leise ? ['#c9776a', '#7ea3cf', '#d1ac5c', '#74a27b', '#9c87c4'] : ['#f2664f', '#4a90d9', '#ffd75e', '#57ad6c', '#b39bf0', '#ffffff'];
  const farbe = () => FARBEN[Math.floor(Math.random() * FARBEN.length)], schnipsel = [], raketen = [], funken = [];
  let menge = 1, neu = 0, naechste = 0.5, salven = leise ? 5 : 9;
  const schnipsle = y => schnipsel.push({ x: zufall(0, B), y, v: zufall(130, 250), w: zufall(0, 6), q: zufall(1.5, 3.5), b: zufall(9, 16), h: zufall(6, 11), d: zufall(0, 6), s: zufall(-4, 4), f: farbe() });
  const rakete = () => raketen.push({ x: zufall(B * .15, B * .85), y: H, ziel: zufall(H * .12, H * .38), f: farbe() });
  for (let i = 0; i < B / (leise ? 16 : 8); i++) schnipsle(zufall(-H * .7, 0));
  b.male((t, dt) => {
    c.clearRect(0, 0, B, H);
    for (neu += dt * menge * B / (leise ? 22 : 11); neu > 1; neu--) schnipsle(-20);
    if (salven && t > naechste) { rakete(); salven--; naechste = t + zufall(.45, .8); }
    for (let i = raketen.length; i--;) { const r = raketen[i]; r.y -= H * .95 * dt; c.fillStyle = r.f; c.globalAlpha = 1; c.beginPath(); c.arc(r.x, r.y, 4, 0, 7); c.fill();
      if (r.y <= r.ziel) { raketen.splice(i, 1); geraeusch('knall', leise); const n = 72, kraft = zufall(.8, 1.2) * Math.min(B, H) * .55;
        for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, k = kraft * [1, .7, .4][j % 3]; funken.push({ x: r.x, y: r.y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, t: 0, f: j % 3 === 1 ? '#ffe9a8' : r.f }); } } }
    for (let i = funken.length; i--;) { const f = funken[i], brems = Math.exp(-2.1 * dt); f.t += dt; if (f.t > 1.7) { funken.splice(i, 1); continue; }
      f.vx *= brems; f.vy = f.vy * brems + 70 * dt; f.x += f.vx * dt; f.y += f.vy * dt; c.globalAlpha = Math.min(1, (1.7 - f.t) * 1.2) * (leise ? .75 : 1); c.fillStyle = f.f; c.beginPath(); c.arc(f.x, f.y, 5.2 * (1 - f.t / 2.6), 0, 7); c.fill(); }
    c.globalAlpha = leise ? .8 : 1;
    for (let i = schnipsel.length; i--;) { const s = schnipsel[i]; s.y += s.v * dt; s.w += s.q * dt; s.d += s.s * dt; if (s.y > H + 20) { schnipsel.splice(i, 1); continue; }
      c.save(); c.translate(s.x + Math.sin(s.w) * 22, s.y); c.rotate(s.d); c.scale(1, Math.cos(s.w * 1.7)); c.fillStyle = s.f; c.fillRect(-s.b / 2, -s.h / 2, s.b, s.h); c.restore(); }
    c.globalAlpha = 1;
  });
  sprich(`Alles geschafft, ${kind.name}.`);
  b.nach(5000, () => { menge = .4; frageEl.textContent = frage; el.classList.add('fragt'); sprich(frage);
    b.nach(redezeit(frage) + 900, () => { antwortEl.textContent = antwort; el.classList.add('lacht'); sprich(antwort); salven = leise ? 1 : 3;
      b.nach(redezeit(antwort) + 2600, () => { if (b.gutnacht) sprich(`Gute Nacht, ${kind.name}.`); b.nach(b.gutnacht ? 2400 : 400, b.schluss); }); }); });
}

// --- Dampflok mit drei Wagons ----------------------------------------------------------------
const rad = (x, r, n = 6) => `<g class="rad" data-r="${r}" transform="translate(${x} ${-r})"><g><circle r="${r}" class="zd"/><circle r="${r * .68}" class="zg"/>${Array.from({ length: n / 2 }, (_, i) => `<path d="M${-r * .7} 0H${r * .7}" transform="rotate(${i * 360 / n})" class="zs"/>`).join('')}<circle r="${r * .22}" class="zd"/></g></g>`;
const LOK = `<path d="M-84-24h20" class="zk"/><rect x="-20" y="-84" width="88" height="52" rx="14" class="f1"/><rect x="2" y="-84" width="8" height="52" class="f3"/><rect x="34" y="-84" width="8" height="52" class="f3"/>
  <rect x="58" y="-80" width="16" height="46" rx="6" class="zd"/><path d="M34-82l-5-34h32l-5 34Z" class="zd"/><rect x="25" y="-126" width="40" height="12" rx="6" class="f1"/><path d="M8-84a12 12 0 0 1 24 0Z" class="f3" transform="translate(-14 0)"/>
  <rect x="-70" y="-106" width="52" height="78" rx="6" class="f2"/><rect x="-60" y="-94" width="32" height="28" rx="5" class="fl"/><rect x="-78" y="-118" width="68" height="14" rx="7" class="zd"/>
  <rect x="-74" y="-36" width="150" height="14" rx="5" class="zd"/><path d="M68-26h12l14 24H68Z" class="f1"/><circle cx="77" cy="-62" r="8" class="fl"/>${rad(-48, 19)}${rad(-4, 19)}${rad(38, 13)}${rad(64, 11)}<path class="stange zk" d="M-48 0H-4"/>`;
const WAGON = n => `<path d="M-70-24h20" class="zk"/><rect x="-54" y="-80" width="108" height="54" rx="10" class="f${n}"/><rect x="-54" y="-42" width="108" height="7" class="fw"/>${[-42, -12, 18].map(x => `<rect x="${x}" y="-71" width="24" height="22" rx="5" class="fl"/>`).join('')}<rect x="-59" y="-92" width="118" height="15" rx="7.5" class="zd"/><rect x="-54" y="-30" width="108" height="9" rx="4" class="zd"/>${rad(-31, 13)}${rad(31, 13)}`;
const baum = (x, y, k, art) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-5" y="-26" width="10" height="28" rx="3" class="stamm"/>${art ? '<path d="M0-112-30-58h14L-38-18h76L16-58h14Z" class="laub2"/>' : '<circle cy="-58" r="34" class="laub1"/><circle cx="-20" cy="-40" r="20" class="laub1"/><circle cx="21" cy="-40" r="20" class="laub1"/>'}</g>`;
const NS = 'http://www.w3.org/2000/svg', neuSvg = (name, klasse, innen = '') => { const e = document.createElementNS(NS, name); if (klasse) e.setAttribute('class', klasse); e.innerHTML = innen; return e; };

function zug(b) {
  const { el, kind, leise } = b, B = el.clientWidth, H = el.clientHeight, hoch = H > B, k = hoch ? B / 750 : Math.min(B / 1100, H / 700), TOR = 62 * k, RAND = 100 * k;
  const hoehen = hoch ? [.35, .59, .83] : [.45, .79], ebenen = hoehen.map((a, i) => ({ y: x => H * a + Math.sin(x / B * Math.PI * (1.6 + i * .4) + i * 2) * 13 * k, nr: i, hin: i % 2 === 0 }));
  const linie = (e, von = 0, bis = B, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const x = von + (bis - von) * i / n; return `${x.toFixed(1)} ${e.y(x).toFixed(1)}`; }).join('L');
  const bild = neuSvg('svg'); bild.setAttribute('viewBox', `0 0 ${B} ${H}`); bild.setAttribute('aria-hidden', 'true');
  bild.innerHTML = `<circle cx="${B * .84}" cy="${H * (hoch ? .15 : .2)}" r="${44 * k}" class="gestirn"/><path d="M0 ${H * hoehen[0]}Q${B * .2} ${H * (hoehen[0] - .17)} ${B * .42} ${H * (hoehen[0] - .03)}T${B} ${H * (hoehen[0] - .1)}V${H}H0Z" class="ferne"/>`;
  for (const e of ebenen) {
    const tiefe = (hoehen[e.nr + 1] ?? 1) * H - hoehen[e.nr] * H, mitte = B * .5, hinten = neuSvg('g', `ebene e${e.nr}`), fluss = e.nr === 1;
    hinten.innerHTML = `<path d="M${linie(e)}V${H}H0Z" class="wiese"/>${fluss ? `<path d="M${mitte - 92 * k} ${e.y(mitte)}h${184 * k}q${20 * k} ${tiefe * .5} ${60 * k} ${tiefe + 40 * k}h${-300 * k}q${50 * k} ${-tiefe * .5} ${56 * k} ${-tiefe - 40 * k}Z" class="wasser"/><path d="M${mitte - 110 * k} ${e.y(mitte) - 2}h${220 * k}v${58 * k}h${-18 * k}a${41 * k} ${41 * k} 0 0 0 ${-82 * k} 0h${-20 * k}a${41 * k} ${41 * k} 0 0 0 ${-82 * k} 0h${-18 * k}Z" class="mauer"/>` : ''}
      <path d="M${linie(e)}" class="bett" style="stroke-width:${15 * k}px"/><path d="M${linie(e)}" class="schwelle" style="stroke-width:${11 * k}px;stroke-dasharray:${6 * k} ${12 * k}"/><path d="M${linie(e)}" class="schiene" style="stroke-width:${4 * k}px" transform="translate(0 ${-5 * k})"/>`;
    // Bahnhof am Anfang, Bäume dort, wo Platz ist.
    const deko = neuSvg('g'); const d = (x, kk, art) => baum(x * B, e.y(x * B) - 2, kk * k, art);
    deko.innerHTML = e.nr === 0 ? `<g transform="translate(${B * .3} ${e.y(B * .3) - 4 * k}) scale(${k})"><rect x="-62" y="-216" width="20" height="44" class="dach"/><rect x="-96" y="-168" width="192" height="170" class="haus"/><path d="M-116-162 0-230l116 68Z" class="dach"/><circle cy="-186" r="15" class="fl"/><path d="M0-186v-9M0-186l6 4" class="zk" style="stroke-width:3px"/>${[-78, -36, 6, 48].map(x => `<rect x="${x}" y="-148" width="30" height="34" rx="5" class="scheibe"/>`).join('')}<path d="M-20 2v-66a20 20 0 0 1 40 0V2Z" class="tuer"/><rect x="-76" y="-76" width="34" height="40" rx="5" class="scheibe"/><rect x="42" y="-76" width="34" height="40" rx="5" class="scheibe"/><rect x="-124" y="-8" width="248" height="12" rx="4" class="mauer"/></g>${d(.6, .8, 1)}${d(.7, .95, 0)}` : e.nr === 1 ? `${d(.26, .95, 1)}${d(.33, .75, 1)}${d(.72, .95, 0)}` : `${d(.27, .9, 0)}${d(.68, .75, 1)}${d(.75, .95, 1)}`;
    e.wagen = neuSvg('g'); const vorn = neuSvg('g'), tor = neuSvg('g');
    // Berg mit Tunneltor an beiden Rändern: Das dunkle Tor liegt hinter dem Zug, der Fels davor.
    const seiten = [0, 1].filter(s => s || e.nr).map(s => ({ v: s ? -1 : 1, x: s ? B : 0, y: e.y(s ? B - TOR : TOR) }));
    const bogen = (x, y, rx, hh) => `M${x - rx} ${y}V${y - hh * .55}A${rx} ${hh * .45} 0 0 1 ${x + rx} ${y - hh * .55}V${y}Z`;
    tor.innerHTML = seiten.map(({ v, x, y }) => `<path d="M${x} ${y - 236 * k}C${x + v * 60 * k} ${y - 240 * k} ${x + v * 92 * k} ${y - 180 * k} ${x + v * 112 * k} ${y - 110 * k}S${x + v * 140 * k} ${y - 20 * k} ${x + v * 168 * k} ${y + 6 * k}H${x}Z" class="fels"/><path d="M${x} ${y - 236 * k}C${x + v * 60 * k} ${y - 240 * k} ${x + v * 92 * k} ${y - 180 * k} ${x + v * 112 * k} ${y - 110 * k}C${x + v * 70 * k} ${y - 170 * k} ${x + v * 40 * k} ${y - 176 * k} ${x} ${y - 178 * k}Z" class="moos"/><path d="${bogen(x + v * TOR, y - 4 * k, 40 * k, 164 * k)}" class="mauer"/><path d="${bogen(x + v * TOR, y - 4 * k, 28 * k, 150 * k)}" class="schlund"/>`).join('');
    vorn.innerHTML = seiten.map(({ v, x, y }) => `<path d="M${x} ${y - 176 * k}H${x + v * (TOR - 2 * k)}V${y + 14 * k}H${x}Z" class="fels"/><path d="M${x + v * TOR} ${y - 168 * k}a${40 * k} ${74 * k} 0 0 ${v > 0 ? 0 : 1} ${-v * 40 * k} ${74 * k}V${y + 14 * k}h${v * 12 * k}V${y - 94 * k}a${28 * k} ${62 * k} 0 0 ${v > 0 ? 1 : 0} ${v * 28 * k} ${-62 * k}Z" class="mauer"/>`).join('');
    bild.append(deko, hinten, tor, e.wagen, vorn);
    hinten.before(deko);
  }
  const dampf = neuSvg('g', 'dampf'); bild.append(dampf);
  const titel = h('h1', {}, `Alles geschafft, ${kind.name}!`), knopf = h('button', { class: 'knopf losfahren', type: 'button' }, 'Losfahren');
  el.append(bild, h('div', { class: 'zugkopf' }, titel), knopf);

  const wagen = [[0, LOK], [-144, WAGON(2)], [-270, WAGON(3)], [-396, WAGON(4)]].map(([ab, innen]) => { const g = neuSvg('g', 'wagen', innen); return { ab: ab * k, g, raeder: [...g.querySelectorAll('.rad')].map(r => [r.firstElementChild, +r.dataset.r]), stange: g.querySelector('.stange') }; });
  const LANG = B + 2 * RAND, start = RAND + 470 * k, letzte = ebenen.at(-1), ziel = (ebenen.length - 1) * LANG + RAND + B - TOR - 110 * k;
  const ort = s => { const e = ebenen[Math.max(0, Math.min(ebenen.length - 1, Math.floor(s / LANG)))], u = s - e.nr * LANG - RAND; return { e, x: e.hin ? u : B - u }; };
  let weg = start, tempo = 0, faehrt = 0, da = false, puff = 0, tuff = 0; const wolken = [], hoechst = (ziel - start) / 20;
  function stelle() {
    for (const w of wagen) {
      const s = weg + w.ab, { e, x } = ort(s), steigung = Math.atan2(e.y(x + 30) - e.y(x - 30), 60) * 180 / Math.PI;
      if (w.g.parentNode !== e.wagen) e.wagen.append(w.g);
      w.g.setAttribute('transform', `translate(${x.toFixed(1)} ${(e.y(x) - 6 * k).toFixed(1)}) rotate(${steigung.toFixed(2)}) scale(${e.hin ? k : -k} ${k})`);
      for (const [r, radius] of w.raeder) r.setAttribute('transform', `rotate(${(s / (radius * k) * 180 / Math.PI % 360).toFixed(1)})`);
      if (w.stange) { const a = s / (19 * k); w.stange.setAttribute('transform', `translate(${(Math.cos(a) * 11).toFixed(1)} ${(-19 + Math.sin(a) * 11).toFixed(1)})`); }
    }
  }
  stelle();
  b.male((t, dt) => {
    if (faehrt && !da) { const rest = ziel - weg; tempo = Math.min(hoechst * 1.12, tempo + hoechst / 2.6 * dt, Math.max(hoechst * .07, Math.sqrt(2 * (hoechst / 2.4) * Math.max(0, rest)))); weg = Math.min(ziel, weg + tempo * dt); stelle(); if (weg >= ziel - .5) ankunft(); }
    const fahrt = tempo / hoechst; puff += dt * (fahrt > .05 && !da ? 2.5 + fahrt * 4 : 1.3); tuff += dt * fahrt * 2.6;
    if (tuff > 1) { tuff = 0; if (!da) geraeusch('tuff', leise); }
    const { e, x } = ort(weg), xs = x + (e.hin ? 45 : -45) * k;
    if (puff > 1) { puff = 0; if (xs > TOR && xs < B - TOR) { const g = neuSvg('circle'); dampf.append(g); wolken.push({ g, x: xs, y: e.y(x) - 132 * k, t: 0, r: zufall(9, 14) * k, vx: (e.hin ? -1 : 1) * fahrt * 26 * k + zufall(-7, 7) * k }); } }
    for (let i = wolken.length; i--;) { const w = wolken[i]; w.t += dt; if (w.t > 2.4) { w.g.remove(); wolken.splice(i, 1); continue; }
      w.x += w.vx * dt; w.y -= (44 - w.t * 10) * k * dt; w.g.setAttribute('cx', w.x.toFixed(1)); w.g.setAttribute('cy', w.y.toFixed(1)); w.g.setAttribute('r', (w.r * (1 + w.t * 1.05)).toFixed(1)); w.g.setAttribute('opacity', (Math.min(1, w.t * 6) * (1 - w.t / 2.4) * .92).toFixed(2)); }
  });
  function ankunft() { da = true; tempo = 0; geraeusch('pfiff', leise); titel.textContent = 'Angekommen!'; b.nach(900, () => sprich(b.gutnacht ? `Angekommen. Gute Nacht, ${kind.name}.` : 'Angekommen.')); b.nach(4200, b.schluss); }
  knopf.addEventListener('click', () => { if (faehrt) return; faehrt = 1; b.zaehlt(); knopf.remove(); stille(); geraeusch('pfiff', leise); titel.textContent = 'Gute Fahrt!'; });
  sprich(`Alles geschafft, ${kind.name}. Deine Dampflok ist bereit. Drück auf Losfahren.`);
  b.nach(50000, () => { if (!faehrt) b.schluss(); }); // niemand drückt: später noch einmal über den Knopf auf der Routine
}
