// Elternbereich: alles, was sich einstellen lässt. Davor steht eine Rechenaufgabe.
import { h, jetzt, stelleUhr, uhrVerstellt, setzeTon, sprich, um, plusTage } from '../kern.js';
import { konfig, sichere, SCHRITTE, AUFGABEN, hatDienst, stelleDienst, verbinde } from '../konfig.js';
import { ZEICHEN } from '../bilder.js';
import { SCHRITTBILD, FIGUR, AUFGABENBILD } from '../kinderbilder.js';
import { KURZTAG, AUFGABEN_AM_TAG } from '../daten/kindertag.js';
import { liesCode } from '../daten/familie.js';
import { routineNeu } from './kinder.js';
import { ARTEN, feiere } from './belohnung.js';
import { inHuelle, ruf, sag, appVeraltet, appLaedtSelbst } from '../huelle.js';
import { geraete, raeume, raumname, schluessel, ordne, verschiebe } from '../daten/haus.js';

const block = (titel, ...inhalt) => h('section', { class: 'block' }, h('h2', {}, titel), inhalt);
const zeileE = (text, feld, id) => h('div', { class: 'einstellung' }, h('label', { for: id }, text), feld);
let nr = 0;

function zeitfeld(text, obj, k) {
  const id = 'z' + nr++, zz = v => v.padStart(5, '0');
  return zeileE(text, h('input', { id, type: 'time', value: zz(obj[k]), onchange: e => { if (e.target.value) { obj[k] = e.target.value.replace(/^0/, ''); sichere(); } } }), id);
}
function zahlfeld(text, obj, k, max, einheit) {
  const id = 'n' + nr++;
  return zeileE(text, h('span', {}, h('input', { id, type: 'number', min: 0, max, value: obj[k], onchange: e => { obj[k] = Math.max(0, Math.min(max, Math.round(+e.target.value || 0))); e.target.value = obj[k]; sichere(); } }), ' ' + einheit), id);
}

function schrittliste(kind, feld, titel) {
  const ul = h('ul', { class: 'schrittliste' });
  const male = () => {
    const an = kind[feld], aus = Object.keys(SCHRITTE).filter(s => !an.includes(s));
    const tausche = (i, j) => { [an[i], an[j]] = [an[j], an[i]]; sichere(); male(); };
    ul.replaceChildren(...an.map((s, i) => h('li', {}, h('span', { class: 'mini', bild: SCHRITTBILD[s] }), h('span', {}, SCHRITTE[s].name),
      h('button', { class: 'rund', type: 'button', 'aria-label': `${SCHRITTE[s].name} früher`, disabled: i === 0, bild: ZEICHEN.hoch, onclick: () => tausche(i, i - 1) }),
      h('button', { class: 'rund', type: 'button', 'aria-label': `${SCHRITTE[s].name} später`, disabled: i === an.length - 1, bild: ZEICHEN.runter, onclick: () => tausche(i, i + 1) }),
      h('button', { class: 'knopf leise', type: 'button', disabled: an.length === 1, onclick: () => { an.splice(i, 1); sichere(); male(); } }, 'Entfernen'))),
    aus.length && an.length < 7 ? h('li', { class: 'dazu' }, h('span', {}, 'Hinzufügen'), aus.map(s => h('button', { class: 'mini', type: 'button', 'aria-label': `${SCHRITTE[s].name} hinzufügen`, bild: SCHRITTBILD[s], onclick: () => { an.push(s); sichere(); male(); } }))) : '');
  };
  male();
  return h('div', {}, h('h3', {}, titel), ul);
}

/** Aufgaben eines Kindes mit Wochentagen. Ein Tag mit drei Aufgaben nimmt keine weitere an. */
function aufgabenliste(kind) {
  const ul = h('ul', { class: 'schrittliste aufgabenliste' });
  const voll = n => kind.aufgaben.filter(a => a.tage.includes(n)).length >= AUFGABEN_AM_TAG;
  const male = () => {
    const an = kind.aufgaben, aus = Object.keys(AUFGABEN).filter(w => !an.some(a => a.was === w));
    ul.replaceChildren(...an.filter(a => AUFGABEN[a.was]).map(a => h('li', {}, h('span', { class: 'mini', bild: AUFGABENBILD[a.was] }), h('span', {}, AUFGABEN[a.was].name),
      h('button', { class: 'knopf leise', type: 'button', onclick: () => { an.splice(an.indexOf(a), 1); sichere(); male(); } }, 'Entfernen'),
      h('div', { class: 'wochentage', role: 'group', 'aria-label': `${AUFGABEN[a.was].name}, Wochentage` }, KURZTAG.map(([n, kurz, lang]) => { const da = a.tage.includes(n);
        return h('button', { type: 'button', 'aria-label': lang, 'aria-pressed': da, disabled: !da && voll(n), onclick: () => { a.tage = da ? a.tage.filter(x => x !== n) : [...a.tage, n]; sichere(); male(); } }, kurz); })))),
    aus.length ? h('li', { class: 'dazu' }, h('select', { 'aria-label': `Aufgabe für ${kind.name} hinzufügen`, onchange: e => { an.push({ was: e.target.value, tage: KURZTAG.map(x => x[0]).filter(n => !voll(n)) }); sichere(); male(); } }, h('option', { value: '' }, 'Aufgabe hinzufügen'),
      [4, 6].map(ab => h('optgroup', { label: `Ab ${ab} Jahren` }, aus.filter(w => AUFGABEN[w].ab === ab).map(w => h('option', { value: w }, AUFGABEN[w].name)))))) : '');
  };
  male();
  return h('div', {}, h('h3', {}, 'Aufgaben'), h('p', { class: 'erklaer' }, `Höchstens ${AUFGABEN_AM_TAG} am Tag. Zum Wechseln erst eine entfernen oder einen Tag abwählen, dann unten eine neue hinzufügen.`), ul);
}

/** Morgens geht der Bildschirm von selbst an. Die Probe zeigt, ob Android das auf diesem Tablet zulässt. */
function wachblock() {
  const melde = h('p', { class: 'meldung', role: 'status' });
  return [h('p', { class: 'erklaer' }, 'Montag bis Freitag geht er morgens von selbst an und bleibt so lange an, höchstens sechs Stunden:'),
    zeitfeld('Bildschirm an ab', konfig.wach, 'von'), zeitfeld('Bildschirm an bis', konfig.wach, 'bis'),
    h('button', { class: 'knopf leise', type: 'button', onclick: async () => {
      try { await ruf('weckprobe'); melde.textContent = 'Schalte den Bildschirm jetzt mit der Seitentaste aus. In einer Minute geht er von selbst an.'; } catch (e) { melde.textContent = e.message; }
    } }, 'Einschalten testen'), melde];
}

function kindblock(kind, ctx) {
  const id = 'name' + nr++;
  const figuren = h('div', { class: 'figuren', role: 'group', 'aria-label': 'Figur' }, Object.entries(FIGUR).map(([k, v]) => h('button', { type: 'button', 'aria-label': v.name, 'aria-pressed': kind.figur === k, bild: v.bild,
    onclick: e => { kind.figur = k; sichere(); figuren.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.currentTarget)); } })));
  const wahl = h('select', { 'aria-label': `Überraschung für ${kind.name}`, onchange: e => { kind.belohnung = e.target.value; sichere(); } }, Object.entries(ARTEN).map(([k, n]) => h('option', { value: k, selected: kind.belohnung === k }, n)));
  const ueberraschung = h('div', { class: 'ueberraschungswahl' }, h('label', {}, 'Überraschung, wenn alles geschafft ist', wahl), h('button', { class: 'knopf leise', type: 'button', onclick: () => { if (kind.belohnung !== 'keine') feiere(kind, 'morgen', ctx, true); } }, 'Ansehen'));
  const heute = h('div', { class: 'umschalter' }, [[true, kind.ziel === 'schule' ? 'Schultag' : 'Kitatag'], [false, 'Frei']].map(([w, n]) => h('button', { type: 'button', 'aria-pressed': hatDienst(kind) === w,
    onclick: e => { stelleDienst(kind, w); heute.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.currentTarget)); } }, n)));
  return block(kind.name, h('div', { class: 'einstellung' }, h('span', {}, 'Heute'), heute),
    zeileE('Name', h('input', { id, type: 'text', maxlength: 14, value: kind.name, onchange: e => { kind.name = e.target.value.trim() || kind.name; sichere(); } }), id),
    zeitfeld(kind.ziel === 'schule' ? 'Losgehen zur Schule' : 'Frühestens losgehen, wenn ihr vom Schulweg zurück seid', kind, 'los'), zeitfeld(kind.ziel === 'schule' ? 'Zurück aus der Schule' : 'Zurück aus der Kita', kind, 'zurueck'), zeitfeld('Schlafenszeit', kind, 'bett'), figuren, aufgabenliste(kind), ueberraschung,
    schrittliste(kind, 'morgens', 'Morgens'), schrittliste(kind, 'abends', 'Abends'));
}

function kalenderblock(ctx) {
  const melde = h('p', { class: 'meldung', role: 'status' }), id = 'code' + nr++;
  const feld = h('input', { id, type: 'text', autocomplete: 'off', placeholder: konfig.quelle ? 'Verbunden. Neuer Code ersetzt den alten.' : 'Code aus dem Google-Skript' });
  return block('Kalender und Briefing', zeileE('Verbindungscode', feld, id), h('button', { class: 'knopf', type: 'button', onclick: async () => {
    const q = liesCode(feld.value);
    if (!q) { melde.textContent = 'Der Code ist unvollständig. Kopiere ihn im Google-Skript noch einmal ganz.'; return; }
    verbinde(q); ctx.daten.familie = { naechste: 0 }; melde.textContent = 'Verbindung wird geprüft.';
    const ok = await ctx.lade('familie');
    melde.textContent = ok ? `Verbunden. ${ctx.daten.familie.wert.termine.length} Termine geladen.` : 'Das Skript antwortet nicht. Prüfe in der Bereitstellung den Zugriff "Jeder".';
  } }, 'Kalender verbinden'), melde,
  zeileE('Als Elternaufgabe ausblenden, wenn der Titel eines dieser Wörter enthält', h('textarea', { id: 'woerter', rows: 3, onchange: e => { konfig.versteckt = e.target.value.split(',').map(s => s.trim()).filter(Boolean); sichere(); } }, konfig.versteckt.join(', ')), 'woerter'),
  h('p', { class: 'erklaer' }, 'Einen einzelnen Termin blendest du aus, indem du im Google Kalender #e an den Titel hängst. Mit #v erscheint er bei den Kindern unter „Ich freue mich auf“, Geburtstage kommen von selbst dazu.'));
}

/** Verbindungen und Räume fürs Smarthome. Die Zugangsdaten selbst liegen in der App, nicht hier. */
function hausblock(ctx) {
  const inhalt = h('div', { class: 'hausliste' });
  const male = () => {
    const q = [['FRITZ!Box', ctx.daten.fritz], ['Hue', ctx.daten.hue], ['SwitchBot', ctx.daten.switchbot]], alle = geraete(ctx.daten), liste = raeume(ctx.daten);
    const namen = [...new Map([...liste.map(r => r.name), ...alle.map(g => (g.art === 'licht' ? g.name : raumname(g.name)))].map(n => [schluessel(n), n])).values()].sort((a, b) => a.localeCompare(b, 'de'));
    const ort = g => (konfig.haus?.zuordnung[g.id] === '-' ? '-' : liste.find(r => [...r.licht.map(x => 'h:' + x.id), ...r.heizungen.map(x => 'f:' + x.uid), ...r.klima.map(x => x.id)].includes(g.id))?.name);
    const neu = appVeraltet() ? [h('p', { class: 'erklaer' }, 'Es gibt eine neue Fassung der App. ' + (appLaedtSelbst() ? '' : 'Öffne die Familientafel in Chrome, tippe auf „Zuhause“ und lade die App noch einmal. Die Verbindungen bleiben erhalten.')), appLaedtSelbst() && h('a', { class: 'knopf', href: 'android/familientafel.apk' }, 'Neue Fassung laden')].filter(Boolean) : [];
    inhalt.replaceChildren(...neu, h('ul', {}, q.map(([n, d]) => h('li', { class: 'einstellung' }, h('span', {}, n), h('b', {}, d.fehler || (!d.wert ? 'Wird geprüft' : d.wert.getrennt ? 'Nicht verbunden' : 'Verbunden'))))),
      ...(alle.length ? [h('h3', {}, 'In welchem Raum steht was?'), ...alle.map(g => { const id = 'g' + nr++; return zeileE(`${g.name} (${{ licht: 'Licht', heizung: 'Heizung', klima: 'Sensor' }[g.art]})`, h('select', { id, onchange: e => { ordne(g.id, e.target.value); male(); } }, namen.map(n => h('option', { value: n, selected: n === ort(g) }, n)), h('option', { value: '-', selected: ort(g) === '-' }, 'Nicht zeigen')), id); }),
        h('h3', {}, 'Reihenfolge'), h('ul', { class: 'schrittliste' }, liste.map((r, i) => h('li', {}, h('span', {}, r.name), h('button', { class: 'rund', type: 'button', 'aria-label': `${r.name} nach vorn`, disabled: i === 0, bild: ZEICHEN.hoch, onclick: () => { verschiebe(liste, i, i - 1); male(); } }), h('button', { class: 'rund', type: 'button', 'aria-label': `${r.name} nach hinten`, disabled: i === liste.length - 1, bild: ZEICHEN.runter, onclick: () => { verschiebe(liste, i, i + 1); male(); } }))))] : []));
  };
  male();
  if (inHuelle) Promise.allSettled(['fritz', 'hue', 'switchbot'].map(k => ctx.lade(k))).then(male);
  return block('Smarthome', h('button', { class: 'knopf', type: 'button', onclick: () => sag('einrichten') }, 'Geräte verbinden oder trennen'), inhalt, h('button', { class: 'knopf leise', type: 'button', onclick: male }, 'Liste auffrischen'));
}

export default {
  id: 'eltern', name: 'Eltern', zeichen: 'eltern',
  braucht: () => [],
  mount(ctx) {
    const el = h('div', { class: 'ansicht eltern' });
    const flaeche = h('div', { class: 'bloecke' }), quer = matchMedia('(min-aspect-ratio:1301/1000)'); // wie in app.css, die Bildschirmtastatur ändert daran nichts
    let ordneSpalten = null, lage = null; // hängt das Tablet hochkant, reichen zwei Spalten
    const update = () => { if (!ordneSpalten || lage === quer.matches) return; lage = quer.matches; ordneSpalten(!lage); };
    const oeffne = () => {
      const probe = [['morgen', 'Morgen', '7:05'], ['kita', 'Kita-Weg', '7:42'], ['tag', 'Tag', '14:30'], ['abend', 'Abend', '18:25']];
      // Der Abend zählt nur vor einem Schultag, deshalb muss auch der Tag danach einer sein.
      const naechsterSchultag = () => { const d = jetzt(), voll = t => konfig.kinder.every(k => hatDienst(k, t)); for (let i = 0; i < 90 && !(voll(d) && voll(plusTage(d, 1))); i++) d.setDate(d.getDate() + 1); return d; };
      const vollbild = document.fullscreenEnabled && !document.fullscreenElement && !matchMedia('(display-mode: fullscreen)').matches;
      el.replaceChildren(h('div', { class: 'leiste' }, h('h1', {}, 'Elternbereich'), h('button', { class: 'knopf', type: 'button', onclick: () => ctx.gehe('jetzt') }, 'Fertig')),
        flaeche);
      const [erstes, ...weitere] = konfig.kinder.map(k => kindblock(k, ctx)), haus = inHuelle && hausblock(ctx), kalender = kalenderblock(ctx);
      const wege = block('Wege und Zeiten', zahlfeld('Fußweg zum S-Bahnhof Plauen', konfig.weg, 'plauen', 30, 'Minuten'), zahlfeld('Fußweg nach Altplauen', konfig.weg, 'altplauen', 30, 'Minuten'),
        zeitfeld('Abendroutine ab', konfig.zeiten, 'abendAb'), zeitfeld('Nachtruhe ab', konfig.zeiten, 'nachtAb'), zeitfeld('Morgenroutine ab', konfig.zeiten, 'morgenAb'),
        zahlfeld('Wartezeit, bis der nächste Schritt gemeldet werden kann', konfig, 'pause', 600, 'Sekunden'));
      const ton = block('Ton und Bildschirm', h('div', { class: 'einstellung' }, h('span', {}, 'Vorlesen und Töne'), h('button', { class: 'knopf leise', type: 'button', 'aria-pressed': konfig.ton, onclick: e => { konfig.ton = !konfig.ton; setzeTon(konfig.ton); sichere(); e.currentTarget.textContent = konfig.ton ? 'An' : 'Aus'; e.currentTarget.setAttribute('aria-pressed', konfig.ton); sprich('Der Ton ist an.'); } }, konfig.ton ? 'An' : 'Aus')),
        vollbild && h('button', { class: 'knopf leise', type: 'button', onclick: () => document.documentElement.requestFullscreen().catch(() => {}) }, 'Vollbild öffnen'),
        h('button', { class: 'knopf leise', type: 'button', onclick: e => { routineNeu(); e.currentTarget.textContent = 'Routine von heute ist zurückgesetzt'; } }, 'Routine von heute zurücksetzen'),
        h('p', { class: 'erklaer' }, 'Wann der Bildschirm ausgeht, stellst du in den Android-Einstellungen unter „Anzeige“ ein.'),
        inHuelle && wachblock());
      const quellen = block('Quellen', h('p', { class: 'erklaer' }, 'Wetter: Open-Meteo.com (CC BY 4.0). Abfahrten: VVO. Sonnenschutz ab UV-Index 3, wie von WHO und Bundesamt für Strahlenschutz empfohlen.'));
      const probelauf = block('Probelauf', h('p', { class: 'erklaer' }, 'Zeigt den Startbildschirm, wie er am nächsten Schultag aussieht.'),
        h('div', { class: 'proben' }, probe.map(([, n, z]) => h('button', { class: 'knopf leise', type: 'button', onclick: () => { stelleUhr(um(naechsterSchultag(), z)); ctx.gehe('jetzt', true); } }, n)),
          uhrVerstellt() && h('button', { class: 'knopf', type: 'button', onclick: () => { stelleUhr(null); ctx.gehe('jetzt', true); } }, 'Zurück zur echten Zeit')));
      ordneSpalten = hoch => flaeche.replaceChildren(...(hoch ? [[erstes, kalender, wege, ton, quellen], [...weitere, haus, probelauf]] : [[erstes, kalender, quellen], [...weitere, wege, probelauf], [haus, ton]])
        .map(l => h('div', { class: 'spalte' }, l)));
      lage = null; update();
    };
    const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4), hinweis = h('p', { class: 'meldung', role: 'status' });
    let ein = '';
    const anz = h('output', { class: 'anzeige' }, '');
    const tippe = z => { ein = z === 'weg' ? ein.slice(0, -1) : (ein + z).slice(0, 2); anz.textContent = ein; hinweis.textContent = ''; if (ein.length === 2) { if (+ein === a * b) oeffne(); else { hinweis.textContent = 'Das stimmt noch nicht.'; ein = ''; anz.textContent = ''; } } };
    el.append(h('div', { class: 'tor' }, h('h1', {}, `Wie viel ist ${a} mal ${b}?`), anz, h('div', { class: 'tasten' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map(z => h('button', { type: 'button', onclick: () => tippe(String(z)) }, z)),
      h('button', { type: 'button', onclick: () => ctx.gehe('jetzt') }, 'Zurück'), h('button', { type: 'button', onclick: () => tippe('0') }, 0), h('button', { type: 'button', onclick: () => tippe('weg') }, 'Löschen')), hinweis));
    return { el, update };
  },
};
