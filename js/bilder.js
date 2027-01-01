// Alle Bilder der App. Farben kommen aus dem CSS (--pi Kontur, --pw Weiß, --p1 bis --p4),
// damit dieselben Bilder abends gedimmt erscheinen.
const S = 'stroke="var(--pi)" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"';
const L = `fill="none" ${S}`;
const svg = (inhalt, box = '0 0 200 200') => `<svg viewBox="${box}" aria-hidden="true" focusable="false">${inhalt}</svg>`;
const f = (n, w = '') => `fill="var(--p${n})" ${w || S}`;

export const WETTER = {
  sonne: svg(`<circle cx="100" cy="100" r="40" ${f(3)}/><path d="M100 18v22M100 160v22M18 100h22M160 100h22M42 42l16 16M142 142l16 16M158 42l-16 16M58 142l-16 16" ${L}/>`),
  mond: svg(`<path d="M118 26a76 76 0 1 0 58 104 62 62 0 0 1-58-104Z" ${f(3)}/>`),
  wolke: svg(`<path d="M52 150a34 34 0 0 1 2-68 48 48 0 0 1 92-6 38 38 0 0 1 4 74Z" ${f('w')}/>`),
  heiter: svg(`<circle cx="128" cy="70" r="34" ${f(3)}/><path d="M128 8v14M186 70h-6M172 26l-9 10M84 26l9 10" ${L}/><path d="M46 164a32 32 0 0 1 2-64 44 44 0 0 1 84-4 34 34 0 0 1 4 68Z" ${f('w')}/>`),
  regen: svg(`<path d="M52 124a34 34 0 0 1 2-68 48 48 0 0 1 92-6 38 38 0 0 1 4 74Z" ${f('w')}/><path d="M66 146l-10 28M102 146l-10 28M138 146l-10 28" fill="none" stroke="var(--p2)" stroke-width="11" stroke-linecap="round"/>`),
  schnee: svg(`<path d="M52 118a34 34 0 0 1 2-68 48 48 0 0 1 92-6 38 38 0 0 1 4 74Z" ${f('w')}/><g fill="var(--p2)"><circle cx="62" cy="146" r="8"/><circle cx="100" cy="154" r="8"/><circle cx="138" cy="146" r="8"/><circle cx="80" cy="178" r="8"/><circle cx="120" cy="178" r="8"/></g>`),
  nebel: svg(`<path d="M30 62h140M18 92h140M42 122h140M26 152h120" ${L}/>`),
  gewitter: svg(`<path d="M52 118a34 34 0 0 1 2-68 48 48 0 0 1 92-6 38 38 0 0 1 4 74Z" ${f('w')}/><path d="M106 104 78 148h24l-10 38 38-52h-24l12-30Z" ${f(3)}/>`),
};

export const TROPFEN = '<svg viewBox="0 0 24 30" aria-hidden="true" focusable="false"><path d="M12 2c5 7.5 9 11.5 9 17a9 9 0 0 1-18 0C3 13.5 7 9.5 12 2Z"/></svg>';
export const SONNENCREME = svg(`<path d="M52 18h96l-12 122H64L52 18Z" ${f(3)}/><path d="M52 18h96" ${L}/><path d="M62 140h76v38c0 6-4 8-8 8H70c-4 0-8-2-8-8v-38Z" ${f('w')}/>
  <circle cx="100" cy="78" r="17" ${f(1)}/><path d="M100 44v6M100 106v6M66 78h6M128 78h6M76 54l4 4M120 98l4 4M124 54l-4 4M80 98l-4 4" ${L}/><path d="M82 152v22M100 152v22M118 152v22" ${L}/>`);

// Wäsche: ein Hemd unterm Dach oder an der Leine.
const HEMD = (y, g) => `<g transform="translate(100 ${y}) scale(${g})"><path d="M-20-50-60-28-47 6l16-8v52h62V-2l16 8 13-34-40-22c-9 15-31 15-40 0Z" ${f(1)}/></g>`;
const STRICH = d => `<path d="${d}" fill="none" stroke="var(--pi)" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>`;
export const WAESCHE = {
  ja: svg(STRICH('M10 38h180') + HEMD(112, 1.35)),
  rein: svg(STRICH('M12 80 100 14l88 66') + HEMD(138, 1.02)),
};
WAESCHE.haengt = WAESCHE.ja;

const N = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const zeichen = d => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" ${N}>${d}</svg>`;
// Räume und Lampe: einfarbige Linien wie in der Leiste. Farbe gibt es nur bei „Licht an“.
const linie = d => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const RAUMBILD = {
  sofa: linie('<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M2.5 12.75a2 2 0 0 1 4 0V15h11v-2.25a2 2 0 0 1 4 0V17a1.75 1.75 0 0 1-1.75 1.75H4.25A1.75 1.75 0 0 1 2.5 17Z"/><path d="M5.5 18.75V20.5M18.5 18.75V20.5"/>'),
  topf: linie('<path d="M5 10.5h14V17a2.75 2.75 0 0 1-2.75 2.75h-8.5A2.75 2.75 0 0 1 5 17Z"/><path d="M4 10.5h16M7 7.5h10M12 7.5V5.25"/><path d="M5 13.75H2.75M19 13.75h2.25"/>'),
  bett: linie('<path d="M3 5.5v13.5M21 19v-5a2.5 2.5 0 0 0-2.5-2.5H3M3 16h18"/><path d="M6 11.5V10a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 12 10v1.5"/>'),
  wanne: linie('<path d="M2.5 12.5h19v1.75a4.75 4.75 0 0 1-4.75 4.75h-9.5A4.75 4.75 0 0 1 2.5 14.25Z"/><path d="M5.5 12.5V6.25a2.25 2.25 0 0 1 4.4-.65M8.2 6.75h3.6M6.75 19l-.9 1.75M17.25 19l.9 1.75"/>'),
  teddy: linie('<path d="M7.6 6.1a2.6 2.6 0 1 0-3 3.7M16.4 6.1a2.6 2.6 0 1 1 3 3.7"/><circle cx="12" cy="13" r="7.75"/><path d="M9 11.5h.01M15 11.5h.01M10 15.75c1.1 1 2.9 1 4 0"/>'),
  tuer: linie('<path d="M6 20.5V5a1.75 1.75 0 0 1 1.75-1.75h8.5A1.75 1.75 0 0 1 18 5v15.5M3.5 20.5h17M14.5 12.25h.01"/>'),
  pflanze: linie('<path d="M7 15h10l-1.1 4.6a1.25 1.25 0 0 1-1.2.9H9.3a1.25 1.25 0 0 1-1.2-.9ZM12 15V9.5"/><path d="M12 11c-3.6 0-5.75-1.9-5.75-5.5C9.9 5.5 12 7.4 12 11ZM12 9c0-3.4 1.9-5.4 5.5-5.5C17.5 7 15.5 9 12 9Z"/>'),
  tisch: linie('<rect x="5" y="3.5" width="14" height="8.5" rx="1.5"/><path d="M12 12v3M2.5 15h19M5 15v5.5M19 15v5.5"/>'),
  haus: linie('<path d="M3.5 11.5 12 4l8.5 7.5M6 9.8V20h12V9.8M10 20v-5.5h4V20"/>'),
};
export const LAMPE = {
  an: linie('<path d="M9.25 17.25c0-1.6-3-3.3-3-7.25a5.75 5.75 0 0 1 11.5 0c0 3.95-3 5.65-3 7.25Z" fill="var(--p3)"/><path d="M10 20.5h4"/><path d="M12 1.25v.01M3.6 4.25l.6.45M20.4 4.25l-.6.45M1.75 10h.75M21.5 10h.75"/>'),
  aus: linie('<path d="M9.25 17.25c0-1.6-3-3.3-3-7.25a5.75 5.75 0 0 1 11.5 0c0 3.95-3 5.65-3 7.25Z"/><path d="M10 20.5h4"/>'),
};

export const ZEICHEN = {
  haus: zeichen('<path d="M3.5 11.5 12 4l8.5 7.5M6 9.8V20h12V9.8M10 20v-5.5h4V20"/>'), minus: zeichen('<path d="M5 12h14"/>'), plus: zeichen('<path d="M5 12h14M12 5v14"/>'),
  jetzt: zeichen('<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l3.8 2.4"/>'),
  kinder: zeichen('<circle cx="7.5" cy="7" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M2.5 20v-3a5 5 0 0 1 10 0v3M13.8 20v-2a3.8 3.8 0 0 1 7.6 0v2"/>'),
  kalender: zeichen('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 2.5V7M16 2.5V7M7.5 14.5h3M13.5 14.5h3"/>'),
  bus: zeichen('<rect x="4" y="3.5" width="16" height="14.5" rx="2.5"/><path d="M4 12h16M7 18v2.5M17 18v2.5M8 15h.01M16 15h.01"/>'),
  briefing: zeichen('<path d="M4 18.5h16M6.5 18.5a5.5 5.5 0 0 1 11 0M12 5v3.5M4.5 9.5l2 2M19.5 9.5l-2 2M8 22h8"/>'),
  eltern: zeichen('<path d="M9.87 5.44L10.11 2.28A9.9 9.9 0 0 1 13.89 2.28L14.13 5.44A6.9 6.9 0 0 1 16.62 6.87L19.47 5.51A9.9 9.9 0 0 1 21.36 8.78L18.75 10.57A6.9 6.9 0 0 1 18.75 13.43L21.36 15.22A9.9 9.9 0 0 1 19.47 18.49L16.62 17.13A6.9 6.9 0 0 1 14.13 18.56L13.89 21.72A9.9 9.9 0 0 1 10.11 21.72L9.87 18.56A6.9 6.9 0 0 1 7.38 17.13L4.53 18.49A9.9 9.9 0 0 1 2.64 15.22L5.25 13.43A6.9 6.9 0 0 1 5.25 10.57L2.64 8.78A9.9 9.9 0 0 1 4.53 5.51L7.38 6.87A6.9 6.9 0 0 1 9.87 5.44Z"/><circle cx="12" cy="12" r="3.1"/>'),
  stimme: zeichen('<path d="M4 9.5v5h3.5l5 4v-13l-5 4H4ZM16 9a4.2 4.2 0 0 1 0 6M18.6 6.5a8 8 0 0 1 0 11"/>'),
  haken: zeichen('<path d="M4.5 12.5l5 5 10-11"/>'),
  hoch: zeichen('<path d="M6 15l6-6 6 6"/>'), runter: zeichen('<path d="M6 9l6 6 6-6"/>'),
  links: zeichen('<path d="M15 5l-7 7 7 7"/>'), rechts: zeichen('<path d="M9 5l7 7-7 7"/>'),
};
