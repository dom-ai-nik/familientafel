// Alle Bilder der App. Farben kommen aus dem CSS (--pi Kontur, --pw Weiß, --p1 bis --p4),
// damit dieselben Bilder abends gedimmt erscheinen.
const S = 'stroke="var(--pi)" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"';
const L = `fill="none" ${S}`;
const svg = (inhalt, box = '0 0 200 200') => `<svg viewBox="${box}" aria-hidden="true" focusable="false">${inhalt}</svg>`;
const f = (n, w = '') => `fill="var(--p${n})" ${w || S}`;

const STERN = (x, y, r, n = 3) => {
  let p = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; p += `${i ? 'L' : 'M'}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }
  return `<path d="${p}Z" fill="var(--p${n})"/>`;
};

const buerste = `<g transform="rotate(-32 100 100)">
  <rect x="2" y="108" width="140" height="28" rx="14" ${f(2)}/><path d="M26 122h64" fill="none" stroke="var(--pw)" stroke-width="8" stroke-linecap="round"/>
  <rect x="128" y="74" width="66" height="38" rx="4" ${f('w')}/><path d="M150 78v30M172 78v30" ${L}/>
  <rect x="122" y="108" width="78" height="28" rx="12" ${f(2)}/>
  <path d="M130 72c0-16 14-18 18-10 4-12 20-12 24 0 6-8 20-4 18 10Z" ${f(1)}/></g>`;

export const SCHRITTBILD = {
  anziehen: svg(`<path d="M72 34 38 50 14 92l32 18 10-14v76h88V96l10 14 32-18-24-42-34-16c-8 18-48 18-56 0Z" ${f(1)}/>
    <path d="M56 122h88M56 146h88" fill="none" stroke="var(--pw)" stroke-width="12"/><path d="M56 96v76h88V96" ${L}/>`),
  fruehstuecken: svg(`<path d="M128 84 164 26" ${L}/><ellipse cx="168" cy="22" rx="13" ry="17" transform="rotate(32 168 22)" ${f('w')}/>
    <path d="M52 62c-10-12 10-18 0-32M84 56c-10-12 10-18 0-32" ${L} opacity=".55"/>
    <path d="M22 96h156c0 46-30 76-78 76s-78-30-78-76Z" ${f(2)}/><ellipse cx="100" cy="96" rx="78" ry="18" ${f('w')}/>
    <circle cx="70" cy="95" r="8" fill="var(--p1)"/><circle cx="98" cy="101" r="8" fill="var(--p3)"/><circle cx="124" cy="93" r="8" fill="var(--p1)"/>
    <path d="M66 182h68" ${L}/>`),
  zaehne: svg(`${buerste}<circle cx="46" cy="62" r="15" ${f('w')}/><circle cx="80" cy="34" r="9" ${f('w')}/><circle cx="150" cy="158" r="11" ${f('w')}/>`),
  jacke: svg(`<path d="M62 22c10-12 46-12 56 0l28 20 14 74-26 6-6-30v46H52V92l-6 30-26-6 14-74 28-20Z" ${f(1)}/>
    <path d="M62 22c4 22 52 22 56 0M90 40v98" ${L}/><path d="M64 104h12M104 104h12" ${L}/>
    <path d="M92 142h34l14 18 34 6c12 2 14 20 14 22H92v-46Z" ${f(2)}/><path d="M92 176h96" fill="none" stroke="var(--pw)" stroke-width="7"/><path d="M92 142h34l14 18 34 6c12 2 14 20 14 22H92Z" ${L}/>`),
  tasche: svg(`<path d="M76 34c0-26 48-26 48 0" ${L}/><path d="M34 96c-16 4-18 54-6 66M166 96c16 4 18 54 6 66" ${L}/>
    <path d="M38 84c0-34 24-52 62-52s62 18 62 52v84c0 10-6 16-16 16H54c-10 0-16-6-16-16V84Z" ${f(2)}/>
    <path d="M56 118h88v46c0 6-4 10-10 10H66c-6 0-10-4-10-10v-46Z" ${f(3)}/><path d="M56 134h88M100 134v14" ${L}/><path d="M74 74h52" ${L}/>`),
  aufraeumen: svg(`<circle cx="64" cy="66" r="26" ${f(1)}/><path d="M42 54c14 10 32 10 46-2" ${L}/><rect x="98" y="44" width="46" height="46" rx="4" transform="rotate(14 121 67)" ${f(3)}/>
    <path d="M22 92h156l-12 84H34L22 92Z" ${f(2)}/><path d="M80 128h40" ${L}/><path d="M22 92h156" ${L}/>`),
  schlafanzug: svg(`<path d="M74 14 46 26 26 66l24 12 8-12v50h84V66l8 12 24-12-20-40-28-12c-8 14-44 14-52 0Z" ${f(2)}/>
    <path d="M58 124h84l8 64h-36l-14-38-14 38H50l8-64Z" ${f(2)}/><path d="M100 26v90" ${L}/>
    ${STERN(78, 58, 12)}${STERN(122, 92, 12)}${STERN(76, 158, 11)}${STERN(126, 160, 11)}`),
  toilette: svg(`<rect x="28" y="20" width="44" height="82" rx="8" ${f('w')}/><path d="M40 40h16" ${L}/>
    <path d="M36 102h134c0 34-20 54-50 56l6 28H62l4-32c-18-8-30-26-30-52Z" ${f('w')}/><rect x="36" y="90" width="138" height="20" rx="10" ${f(2)}/>`),
  buch: svg(`<path d="M100 52C78 34 46 32 18 40v116c28-8 60-6 82 12 22-18 54-20 82-12V40c-28-8-60-6-82 12Z" ${f('w')}/><path d="M100 52v116" ${L}/>
    <path d="M38 70c14-3 28-2 42 4M38 96c14-3 28-2 42 4M38 122c14-3 28-2 42 4" ${L} opacity=".5"/>${STERN(142, 96, 28, 1)}`),
  haende: svg(`<path d="M100 14c16 24 26 36 26 50a26 26 0 0 1-52 0c0-14 10-26 26-50Z" ${f(2)}/>
    <path d="M18 128c20-16 40-14 56-4l40 2c12 1 12 18 0 19l-30 1 34 0 40-26c12-7 22 7 12 16l-46 40c-8 6-16 8-26 8H60l-42-8Z" ${f(3)}/>`),
};

export const FIGUR = {
  feuerwehr: { name: 'Feuerwehrauto', bild: svg(`<path d="M20 52 130 30" ${L}/><path d="M32 62 138 41M50 46l4 13M78 41l4 13M106 35l4 13" ${L}/>
    <path d="M12 78h116V58h34c6 0 9 3 11 8l15 40v50H12V78Z" ${f(1)}/><path d="M140 72h20l12 34h-32V72Z" ${f('w')}/>
    <path d="M12 122h176" fill="none" stroke="var(--pw)" stroke-width="10"/><path d="M12 78h116V58h34c6 0 9 3 11 8l15 40v50H12V78Z" ${L}/><rect x="28" y="92" width="38" height="18" rx="3" ${f('w')}/>
    <circle cx="52" cy="158" r="22" ${f('i')}/><circle cx="52" cy="158" r="8" fill="var(--pw)"/><circle cx="148" cy="158" r="22" ${f('i')}/><circle cx="148" cy="158" r="8" fill="var(--pw)"/><rect x="140" y="40" width="18" height="18" rx="5" ${f(2)}/>`) },
  vogel: { name: 'Vogel', bild: svg(`<path d="M80 168v22M108 168v22M68 190h22M98 190h22" ${L}/><path d="M36 104 8 84l6 44Z" ${f(2)}/>
    <path d="M30 116c0-30 30-40 58-40 0-34 18-56 48-56s46 22 46 50c0 62-34 100-84 100-44 0-68-24-68-54Z" ${f(1)}/>
    <path d="M52 108c10 34 54 38 72 6-22-14-48-16-72-6Z" ${f('w')}/><path d="M180 58l18 12-18 12Z" ${f(3)}/><circle cx="148" cy="58" r="8" fill="var(--pi)"/>`) },
  katze: { name: 'Katze', bild: svg(`<path d="M150 160c36 4 42-34 26-52" ${L}/><path d="M50 108c-16 30-16 78-6 80h100c14-2 14-50-10-84Z" ${f(3)}/>
    <path d="M30 24l30 22c18-8 46-8 64 0l30-22 2 56c0 34-28 52-64 52S28 114 28 80l2-56Z" ${f(3)}/><circle cx="70" cy="80" r="7" fill="var(--pi)"/><circle cx="114" cy="80" r="7" fill="var(--pi)"/>
    <path d="M84 96h16l-8 8ZM92 104c-4 10-14 10-18 4M92 104c4 10 14 10 18 4" ${L}/><path d="M74 188v-26M112 188v-26" ${L}/>`) },
  boot: { name: 'Segelboot', bild: svg(`<path d="M100 18v112" ${L}/><path d="M112 26c36 22 52 54 56 90h-56V26Z" ${f(1)}/><path d="M88 46c-24 18-40 42-46 70h46V46Z" ${f('w')}/>
    <path d="M20 134h160c-6 28-24 44-48 44H66c-24 0-40-16-46-44Z" ${f(2)}/><path d="M10 190c14-10 28-10 42 0 14-10 28-10 42 0 14-10 28-10 42 0 14-10 28-10 42 0" ${L} opacity=".6"/>`) },
};

export const SZENE = {
  // Offene Haustür mit Sonne
  tuer: svg(`<rect x="60" y="20" width="200" height="228" rx="6" ${f('w')}/><rect x="80" y="40" width="160" height="208" ${f(2)}/>
    <circle cx="160" cy="118" r="36" fill="var(--p3)"/><path d="M160 60v12M202 76l-9 9M118 76l9 9M218 118h-12M114 118h-12" fill="none" stroke="var(--p3)" stroke-width="9" stroke-linecap="round"/>
    <path d="M80 190c40-24 120-24 160 0v58H80Z" fill="var(--p4)"/><path d="M140 248c4-30 8-44 20-58 12 14 16 28 20 58Z" fill="var(--pw)"/><rect x="80" y="40" width="160" height="208" ${L}/>
    <path d="M80 40 24 62v206l56-20V40Z" ${f(1)}/><circle cx="66" cy="152" r="6" fill="var(--pi)"/><path d="M8 252h304" ${L}/>`, '0 0 320 272'),
  // Bett unter dem Mond
  bett: svg(`<path d="M232 22a46 46 0 1 0 40 68 38 38 0 0 1-40-68Z" fill="var(--pw)"/>${STERN(72, 52, 15, 'w')}${STERN(130, 30, 11, 'w')}${STERN(176, 78, 10, 'w')}
    <path d="M28 108v150M292 170v88M28 228h264" ${L}/><path d="M28 176h264v52H28Z" ${f(1)}/><rect x="44" y="140" width="76" height="40" rx="16" ${f('w')}/>
    <path d="M112 176c10-34 60-44 104-40 44 4 76 18 76 40Z" ${f(2)}/>`, '0 0 320 272'),
  // Schulhaus für "unterwegs"
  haus: svg(`<path d="M20 120 100 66l80 54v60H20Z" ${f('w')}/><path d="M8 126 100 62l92 64" ${L}/><path d="M100 62V20h34l-8 11 8 11h-34" ${f(1)}/><rect x="84" y="134" width="32" height="46" ${f(2)}/><path d="M42 134h22v20H42ZM136 134h22v20h-22Z" ${f(3)}/>`),
};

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

// Wäsche: raus auf die Leine, trocknet langsam (es tropft noch) oder unters Dach.
const HEMD = (x, y, g) => `<g transform="translate(${x} ${y}) scale(${g})"><path d="M-22-50-62-26-46 8l14-8v62h64V0l14 8 16-34-40-24c-10 12-34 12-44 0Z" ${f(1)}/><path d="M-30 26h60M-30 42h60" fill="none" stroke="var(--pw)" stroke-width="9"/><path d="M-32 0v62h64V0" ${L}/></g>`;
const KLAMMER = (x, y) => `<path d="M${x} ${y - 14}v28" fill="none" stroke="var(--pi)" stroke-width="20" stroke-linecap="round"/><path d="M${x} ${y - 14}v28" fill="none" stroke="var(--p3)" stroke-width="8" stroke-linecap="round"/>`;
export const WAESCHE = {
  ja: svg(`<path d="M4 44q96 18 192 0" ${L}/>${HEMD(84, 108, 1.15)}${KLAMMER(56, 50)}${KLAMMER(112, 50)}<path d="M150 98h28c16 0 16-22 2-22M154 122h36M150 146h22c14 0 14 20 2 20" ${L}/>`),
  langsam: svg(`<path d="M4 34q96 18 192 0" ${L}/>${HEMD(100, 94, 1.1)}${KLAMMER(74, 41)}${KLAMMER(126, 41)}<path d="M70 176v14M100 180v14M130 176v14" fill="none" stroke="var(--p2)" stroke-width="12" stroke-linecap="round"/>`),
  nein: svg(`<path d="M30 92v92h140V92" ${f('w')}/><path d="M10 100 100 22l90 78" ${L}/><path d="M46 104h108" ${L}/>${HEMD(100, 138, .64)}`),
};
WAESCHE.fehlt = WAESCHE.nein;

const N = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const zeichen = d => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" ${N}>${d}</svg>`;
// Räume: einfache Dinge, an denen auch Kinder den Raum erkennen.
export const RAUMBILD = {
  sofa: svg(`<path d="M42 92V64c0-14 8-22 22-22h72c14 0 22 8 22 22v28" ${f(1)}/><path d="M16 96c0-20 30-20 30 0v24h108V96c0-20 30-20 30 0v52c0 6-4 10-10 10H26c-6 0-10-4-10-10V96Z" ${f(1)}/><path d="M46 120h108M100 44v76M38 158v14M162 158v14" ${L}/>`),
  topf: svg(`<path d="M76 52c-10-12 10-18 0-32M112 52c-10-12 10-18 0-32" ${L} opacity=".55"/><path d="M40 88h120v62c0 14-8 22-22 22H62c-14 0-22-8-22-22V88Z" ${f(2)}/><path d="M30 78h140v14H30Z" ${f('w')}/><path d="M40 110H18M160 110h22M88 70h24" ${L}/>`),
  bett: svg(`<path d="M20 44v124M180 106v62" ${L}/><path d="M20 98h160v44H20Z" ${f(2)}/><path d="M32 74h44c10 0 14 6 14 14v10H32V74Z" ${f('w')}/><path d="M20 142h160" ${L}/>`),
  wanne: svg(`<path d="M44 100V44c0-24 34-24 34-4" ${L}/><path d="M66 42h26" ${L}/><path d="M18 100h164c0 40-14 60-44 60H62c-30 0-44-20-44-60Z" ${f('w')}/><path d="M58 160l-8 16M142 160l8 16" ${L}/><circle cx="118" cy="80" r="15" ${f(2)}/><circle cx="146" cy="62" r="9" ${f(2)}/><circle cx="96" cy="88" r="9" ${f(2)}/>`),
  teddy: svg(`<circle cx="50" cy="52" r="24" ${f(3)}/><circle cx="150" cy="52" r="24" ${f(3)}/><circle cx="100" cy="102" r="68" ${f(3)}/><ellipse cx="100" cy="126" rx="30" ry="24" ${f('w')}/><path d="M90 116h20l-10 11Z" fill="var(--pi)"/><path d="M100 127v8M88 138c6 6 18 6 24 0" ${L}/><circle cx="74" cy="88" r="7" fill="var(--pi)"/><circle cx="126" cy="88" r="7" fill="var(--pi)"/>`),
  tuer: svg(`<path d="M48 18h104v160H48Z" ${f(1)}/><path d="M68 38h64v44H68ZM68 100h64v56H68Z" ${f('w')}/><circle cx="138" cy="94" r="6" fill="var(--pi)"/><path d="M20 178h160" ${L}/>`),
  pflanze: svg(`<path d="M100 122V70" ${L}/><path d="M100 88C60 92 42 70 40 36c36 0 60 16 60 52Z" ${f(4)}/><path d="M100 74c0-34 20-50 58-50 0 34-20 52-58 50Z" ${f(4)}/><path d="M54 122h92l-12 58H66l-12-58Z" ${f(1)}/><path d="M46 122h108" ${L}/>`),
  tisch: svg(`<path d="M44 24h112v74H44Z" ${f(2)}/><path d="M100 98v18M72 116h56" ${L}/><path d="M12 124h176v16H12Z" ${f(3)}/><path d="M28 140v40M172 140v40" ${L}/>`),
  haus: svg(`<path d="M36 90h128v86H36Z" ${f('w')}/><path d="M14 98 100 24l86 74" ${L}/><path d="M36 92 100 36l64 56Z" ${f(1)}/><path d="M82 176v-46h36v46" ${f(2)}/>`),
};
const birne = '<path d="M72 130c0-18-26-30-26-62a54 54 0 0 1 108 0c0 32-26 44-26 62Z"';
export const LAMPE = {
  an: svg(`${birne} ${f(3)}/><path d="M72 146h56M78 162h44M90 178h20M86 78l14 14 14-14M100 92v36" ${L}/><path d="M22 40 8 32M178 40l14-8M20 84H4M180 84h16" ${L}/>`),
  aus: svg(`${birne} ${f('w')}/><path d="M72 146h56M78 162h44M90 178h20M86 78l14 14 14-14M100 92v36" ${L}/>`),
};

export const ZEICHEN = {
  haus: zeichen('<path d="M3.5 11.5 12 4l8.5 7.5M6 9.8V20h12V9.8M10 20v-5.5h4V20"/>'), minus: zeichen('<path d="M5 12h14"/>'), plus: zeichen('<path d="M5 12h14M12 5v14"/>'),
  jetzt: zeichen('<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l3.8 2.4"/>'),
  kinder: zeichen('<circle cx="7.5" cy="7" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M2.5 20v-3a5 5 0 0 1 10 0v3M13.8 20v-2a3.8 3.8 0 0 1 7.6 0v2"/>'),
  kalender: zeichen('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 2.5V7M16 2.5V7M7.5 14.5h3M13.5 14.5h3"/>'),
  bus: zeichen('<rect x="4" y="3.5" width="16" height="14.5" rx="2.5"/><path d="M4 12h16M7 18v2.5M17 18v2.5M8 15h.01M16 15h.01"/>'),
  briefing: zeichen('<path d="M4 18.5h16M6.5 18.5a5.5 5.5 0 0 1 11 0M12 5v3.5M4.5 9.5l2 2M19.5 9.5l-2 2M8 22h8"/>'),
  eltern: zeichen('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>'),
  stimme: zeichen('<path d="M4 9.5v5h3.5l5 4v-13l-5 4H4ZM16 9a4.2 4.2 0 0 1 0 6M18.6 6.5a8 8 0 0 1 0 11"/>'),
  haken: zeichen('<path d="M4.5 12.5l5 5 10-11"/>'),
  hoch: zeichen('<path d="M6 15l6-6 6 6"/>'), runter: zeichen('<path d="M6 9l6 6 6-6"/>'),
  links: zeichen('<path d="M15 5l-7 7 7 7"/>'), rechts: zeichen('<path d="M9 5l7 7-7 7"/>'),
};
