// Kleine Werkzeuge, die alle Module nutzen.
import { inHuelle, sag } from './huelle.js';

/** Baut ein DOM-Element. Texte landen immer als Text, nie als HTML. */
export function h(tag, attr = {}, ...kinder) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attr || {})) {
    if (k.startsWith('aria-') && typeof v === 'boolean') { el.setAttribute(k, v); continue; }
    if (v == null || v === false) continue;
    if (k === 'bild') el.insertAdjacentHTML('afterbegin', v); // nur eigene SVGs aus bilder.js
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'stil') for (const [n, w] of Object.entries(v)) el.style.setProperty(n, w);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kind of kinder.flat(Infinity)) {
    if (kind == null || kind === false) continue;
    el.append(kind.nodeType ? kind : document.createTextNode(String(kind)));
  }
  return el;
}

/** Baut den Inhalt nur dann neu, wenn sich die Signatur geändert hat. */
export function wennNeu(el, signatur, bauen) {
  const s = typeof signatur === 'string' ? signatur : JSON.stringify(signatur);
  if (el.__sig === s) return false;
  el.__sig = s;
  el.replaceChildren(...[bauen()].flat(Infinity).filter(Boolean));
  return true;
}

// --- Zeit -----------------------------------------------------------------
let versatz = 0;
export const jetzt = () => new Date(Date.now() + versatz);
/** Verschiebt die Uhr der App, für den Probelauf im Elternbereich. */
export function stelleUhr(datum) { versatz = datum ? datum.getTime() - Date.now() : 0; }
export const uhrVerstellt = () => versatz !== 0;

const zz = n => String(n).padStart(2, '0');
export const tagKey = d => `${d.getFullYear()}-${zz(d.getMonth() + 1)}-${zz(d.getDate())}`;
export const uhrzeit = d => `${d.getHours()}:${zz(d.getMinutes())}`;
export const minuten = hhmm => { const [a, b] = hhmm.split(':').map(Number); return a * 60 + b; };
export const minuteDesTages = d => d.getHours() * 60 + d.getMinutes();
export function um(tag, hhmm) { const d = new Date(tag); const [a, b] = hhmm.split(':').map(Number); d.setHours(a, b, 0, 0); return d; }
export function plusTage(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
/** Volle Minuten von a bis b, abgerundet: lieber eine Minute zu früh losgehen. */
export const minBis = (b, a = jetzt()) => Math.floor((b - a) / 60000);
export const WOCHENTAG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const datumLang = d => `${WOCHENTAG[d.getDay()]}, ${d.getDate()}. ${MONAT[d.getMonth()]}`;
export const nMinuten = n => (n === 1 ? '1 Minute' : `${n} Minuten`);

// --- Speicher ---------------------------------------------------------------
export const speicher = {
  lies(k, sonst) { try { const v = localStorage.getItem('ft.' + k); return v == null ? sonst : JSON.parse(v); } catch { return sonst; } },
  schreib(k, v) { try { localStorage.setItem('ft.' + k, JSON.stringify(v)); } catch { /* voll oder gesperrt */ } },
  loesch(k) { try { localStorage.removeItem('ft.' + k); } catch { /* gesperrt */ } },
};

// --- Stimme und Ton -----------------------------------------------------------
let tonAn = true;
export const setzeTon = an => { tonAn = an; if (!an) stille(); };
export function stille() { if (inHuelle) { sag('still'); return; } try { speechSynthesis.cancel(); } catch { /* keine Stimme */ } }
export function sprich(text) {
  if (!tonAn) return;
  if (inHuelle) { sag('sprich', { text }); return; } // die App spricht mit der Stimme des Tablets
  if (!('speechSynthesis' in window)) return;
  stille();
  const s = new SpeechSynthesisUtterance(text);
  s.lang = 'de-DE'; s.rate = 0.92;
  const stimme = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('de'));
  if (stimme) s.voice = stimme;
  speechSynthesis.speak(s);
}
let ac;
export function klang(leise = false) {
  if (!tonAn) return;
  try {
    ac ||= new AudioContext();
    [[392, 0], [523.25, 0.13]].forEach(([f, t]) => {
      const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(leise ? 0.05 : 0.14, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.5);
      o.connect(g).connect(ac.destination); o.start(s); o.stop(s + 0.55);
    });
  } catch { /* kein Ton */ }
}

/** Geräusche der Belohnung: knall (Feuerwerk), tuff und pfiff (Dampflok). Bewusst leise. */
export function geraeusch(art, leise = false) {
  if (!tonAn) return;
  try {
    ac ||= new AudioContext(); const s = ac.currentTime, laut = leise ? 0.4 : 1, g = ac.createGain(); g.connect(ac.destination);
    if (art === 'pfiff') { g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.06 * laut, s + 0.06); g.gain.setValueAtTime(0.06 * laut, s + 0.55); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.85);
      for (const f of [740, 932, 1109]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.96, s); o.frequency.linearRampToValueAtTime(f, s + 0.1); o.connect(g); o.start(s); o.stop(s + 0.9); } return; }
    const [dauer, hoehe, staerke] = art === 'knall' ? [0.5, 520, 0.22] : [0.17, 1500, 0.07], p = ac.createBuffer(1, ac.sampleRate * dauer, ac.sampleRate), d = p.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const q = ac.createBufferSource(), f = ac.createBiquadFilter(); q.buffer = p; f.type = 'lowpass'; f.frequency.value = hoehe; g.gain.value = staerke * laut; q.connect(f).connect(g); q.start(s);
  } catch { /* kein Ton */ }
}

/**
 * Finger halten: ruft fertig() nach `dauer` ms, tipp() bei kurzem Antippen.
 * Der Fortschritt läuft über die CSS-Klasse "haelt".
 */
export function halten(el, { dauer = 900, tipp, fertig, frei = () => true }) {
  let uhr = 0, gehalten = false;
  const los = e => {
    if (e.button) return;
    gehalten = false;
    if (!frei()) return;
    el.style.setProperty('--dauer', dauer + 'ms');
    el.classList.add('haelt');
    uhr = setTimeout(() => { gehalten = true; el.classList.remove('haelt'); fertig(); }, dauer);
  };
  const ende = () => { clearTimeout(uhr); el.classList.remove('haelt'); };
  el.addEventListener('pointerdown', los);
  el.addEventListener('pointerup', () => { ende(); });
  for (const n of ['pointercancel', 'pointerleave']) el.addEventListener(n, ende);
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('click', e => {
    if (e.detail === 0) { if (frei()) fertig(); else tipp?.(); return; } // Tastatur oder Schaltersteuerung
    if (!gehalten) tipp?.();
    gehalten = false;
  });
}
