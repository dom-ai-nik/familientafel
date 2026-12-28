// Smarthome: liest FRITZ!Box, Hue und SwitchBot und fasst alles nach Räumen zusammen.
import { ruf, schnittstelle } from '../huelle.js';
import { konfig, sichere } from '../konfig.js';

// --- Lesen ---------------------------------------------------------------------------------
const wennVerbunden = (ziel, lies) => async () => (await ruf('stand'))[ziel] ? lies() : { getrennt: true };

const grad = t => (t?.mode === 'temperature' ? t.celsius : t?.mode === 'off' || t?.mode === 'on' ? t.mode : null);
const mittel = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);

/** FRITZ!Box-Übersicht: jede Gruppe und jeder einzelne Heizkörperregler wird eine Heizung. */
export function liesFritz(o) {
  const geraet = Object.fromEntries((o.devices || []).map(d => [d.UID, d])), heizungen = [], klima = [];
  const regler = (o.units || []).filter(u => u.interfaces?.thermostatInterface && !u.isGroupUnit);
  const istTemp = u => (u.interfaces.temperatureInterface?.state === 'valid' ? u.interfaces.temperatureInterface.celsius : null);
  const baue = (chef, name, glieder) => {
    const t = chef.interfaces.thermostatInterface, sperre = t.temperatureRangeLock, w = t.nextChange;
    return { uid: chef.UID, name, soll: grad(t.setPointTemperature), ist: mittel(glieder.map(istTemp).filter(x => x != null)),
      komfort: grad(t.comfortTemperature), spar: grad(t.reducedTemperature), wechsel: w?.changeTime > 0 && grad(w.temperatureChange) != null ? { um: w.changeTime * 1000, soll: grad(w.temperatureChange) } : null,
      min: sperre?.isTemperatureLock ? sperre.minimum?.celsius ?? 8 : 8, max: sperre?.isTemperatureLock ? sperre.maximum?.celsius ?? 28 : 28,
      gesperrt: !!t.isLockedDeviceApi, urlaub: !!(t.isHolidayActive || t.isSummertimeActive), fenster: glieder.some(g => g.interfaces.thermostatInterface.windowOpenMode?.enabled),
      batterie: glieder.some(g => geraet[g.deviceUid]?.isBatteryLow), da: glieder.some(g => g.isConnected !== false) };
  };
  const inGruppe = new Set();
  for (const g of o.groups || []) {
    const chef = (o.units || []).find(u => u.UID === g.unitUid && u.interfaces?.thermostatInterface), glieder = regler.filter(u => g.memberUnitUids?.includes(u.UID) || u.groupUid === g.UID);
    if (!chef || !glieder.length) continue;
    glieder.forEach(u => inGruppe.add(u.UID)); heizungen.push(baue(chef, g.name, glieder));
  }
  for (const u of regler) if (!inGruppe.has(u.UID)) heizungen.push(baue(u, geraet[u.deviceUid]?.name || u.name, [u]));
  for (const u of o.units || []) if (u.interfaces?.humidityInterface?.state === 'valid') klima.push({ id: 'f:' + u.UID, name: geraet[u.deviceUid]?.name || u.name, temp: istTemp(u), feuchte: u.interfaces.humidityInterface.relativeHumidity });
  return { heizungen, klima };
}

/** Hue: Räume mit Licht und Szenen, dazu die Temperatur der Bewegungsmelder. */
export function liesHue(antwort) {
  const d = antwort.data || [], art = t => d.filter(x => x.type === t), nach = Object.fromEntries(d.map(x => [x.id, x]));
  const raumVon = rid => art('room').find(r => r.children?.some(k => k.rid === rid));
  const szenen = [...art('scene').map(s => ({ s, aktiv: !!s.status && s.status.active !== 'inactive' })), ...art('smart_scene').map(s => ({ s, aktiv: s.state === 'active', klug: true }))];
  return {
    licht: art('room').flatMap(r => {
      const g = nach[r.services?.find(s => s.rtype === 'grouped_light')?.rid]; if (!g) return [];
      return [{ id: r.id, gruppe: g.id, name: r.metadata.name, an: !!g.on?.on, hell: g.dimming ? Math.round(g.dimming.brightness) : null,
        szenen: szenen.filter(x => x.s.group?.rid === r.id).map(x => ({ id: x.s.id, name: x.s.metadata.name, aktiv: x.aktiv, klug: !!x.klug })).sort((a, b) => a.name.localeCompare(b.name, 'de')) }];
    }),
    melder: art('temperature').filter(t => t.enabled !== false && t.temperature?.temperature_valid !== false).map(t => ({ id: 't:' + t.id, name: raumVon(t.owner?.rid)?.metadata.name || nach[t.owner?.rid]?.metadata?.name || 'Bewegungsmelder', temp: t.temperature?.temperature_report?.temperature ?? t.temperature?.temperature })).filter(t => t.temp != null),
  };
}

let sensoren = { um: 0, liste: [] };
async function holeSwitchBot() {
  if (Date.now() - sensoren.um > 3600000) { // Geräteliste nur einmal je Stunde
    const a = await schnittstelle('switchbot', '/v1.1/devices');
    if (a.statusCode !== 100) throw new Error('SwitchBot antwortet nicht wie erwartet.');
    sensoren = { um: Date.now(), liste: a.body.deviceList.filter(g => /meter|sensor|hub ?[23]|co2/i.test(g.deviceType) && !/motion|contact|leak|presence/i.test(g.deviceType)) };
  }
  const werte = await Promise.all(sensoren.liste.map(async g => {
    try { const a = await schnittstelle('switchbot', `/v1.1/devices/${g.deviceId}/status`); return a.statusCode === 100 && a.body.temperature != null ? { id: 's:' + g.deviceId, name: g.deviceName, temp: a.body.temperature, feuchte: a.body.humidity ?? null } : null; } catch { return null; }
  }));
  const klima = werte.filter(Boolean);
  if (!klima.length && sensoren.liste.length) throw new Error('SwitchBot liefert gerade keine Messwerte.');
  return { klima };
}

export const holeFritz = wennVerbunden('fritz', async () => liesFritz(await schnittstelle('fritz', '/smarthome/overview')));
export const holeHue = wennVerbunden('hue', async () => liesHue(await schnittstelle('hue', '/resource')));
export const holeKlima = wennVerbunden('switchbot', holeSwitchBot);

// --- Räume ---------------------------------------------------------------------------------
const FUELLWORT = /(^|[\s_\-.,/])(fritz!?(smart|dect)?|heizk(ö|oe)rper(regler|thermostat)?|heizung(en)?|thermostat|thermometer|thermo|hygrometer|hygro|regler|sensor|klima|temperatur|temp|luftfeuchtigkeit|luftfeuchte|bewegungsmelder|switchbot|hue|meter|plus|pro|fenster|balkont(ü|ue)r|t(ü|ue)r|links|rechts|vorne?|hinten|smart|\d+)(?=$|[\s_\-.,/])/gi;
const GLEICH = { badezimmer: 'bad', wohnen: 'wohnzimmer', schlafen: 'schlafzimmer', diele: 'flur', eingang: 'flur', arbeiten: 'arbeitszimmer', buero: 'arbeitszimmer' };
export const schluessel = n => { const k = n.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, ''); return GLEICH[k] || k; };

/** Macht aus "Heizung Küche links" den Raum "Küche". */
export function raumname(name) {
  let r = name, vorher; do { vorher = r; r = r.replace(FUELLWORT, ' '); } while (r !== vorher);
  r = r.replace(/\s+/g, ' ').replace(/^[\s\-_.,/]+|[\s\-_.,/]+$/g, '');
  return r ? r[0].toUpperCase() + r.slice(1) : name;
}

const DRAUSSEN = /balkon|au(ß|ss)en|drau(ß|ss)en|garten|terrasse/i;
const hausKonfig = () => (konfig.haus ||= { zuordnung: {}, reihe: [] });

/** Alle Geräte in einer Liste, für die Zuordnung im Elternbereich. */
export function geraete(daten) {
  const f = daten.fritz?.wert || {}, u = daten.hue?.wert || {}, s = daten.switchbot?.wert || {};
  return [...(u.licht || []).map(x => ({ id: 'h:' + x.id, art: 'licht', name: x.name, x })), ...(f.heizungen || []).map(x => ({ id: 'f:' + x.uid, art: 'heizung', name: x.name, x })),
    ...(s.klima || []).map(x => ({ id: x.id, art: 'klima', name: x.name, x })), ...(f.klima || []).map(x => ({ id: x.id, art: 'klima', name: x.name, x })), ...(u.melder || []).map(x => ({ id: x.id, art: 'klima', name: x.name, x }))];
}

/** Ordnet jedes Gerät einem Raum zu: erst nach Wunsch der Eltern, sonst nach dem Namen. */
export function raeume(daten) {
  const k = hausKonfig(), liste = [];
  const finde = name => {
    const s = schluessel(name), genau = liste.find(r => r.schluessel === s); if (genau) return genau;
    const nah = s.length > 2 ? liste.filter(r => r.schluessel.length > 2 && (r.schluessel.includes(s) || s.includes(r.schluessel))) : [];
    if (nah.length === 1) return nah[0];
    const neu = { schluessel: s, name, heizungen: [], klima: [], licht: [], draussen: DRAUSSEN.test(name) }; liste.push(neu); return neu;
  };
  for (const g of geraete(daten)) {
    const wunsch = k.zuordnung[g.id]; if (wunsch === '-') continue;
    const r = finde(wunsch || (g.art === 'licht' ? g.name : raumname(g.name)));
    (g.art === 'licht' ? r.licht : g.art === 'heizung' ? r.heizungen : r.klima).push(plan(g));
  }
  const rang = r => { const i = k.reihe.indexOf(r.schluessel); return i < 0 ? 100 + (r.draussen ? 50 : 0) - (r.heizungen.length ? 2 : 0) - (r.licht.length ? 1 : 0) : i; };
  return liste.sort((a, b) => rang(a) - rang(b) || a.name.localeCompare(b.name, 'de'));
}
export function ordne(id, raum) { const z = hausKonfig().zuordnung; if (raum) z[id] = raum; else delete z[id]; sichere(); }
export function verschiebe(liste, i, j) { const s = liste.map(r => r.schluessel); [s[i], s[j]] = [s[j], s[i]]; hausKonfig().reihe = s; sichere(); }

// --- Stellen ---------------------------------------------------------------------------------
// Was gerade eingestellt wird, gilt auf dem Schirm sofort, auch wenn eine ältere Abfrage noch eintrifft.
const geplant = new Map();
const merke = (id, werte, ms) => geplant.set(id, { werte: { ...(geplant.get(id)?.werte), ...werte }, bis: Date.now() + ms });
function plan(g) { const p = geplant.get(g.id); if (!p) return g.x; if (Date.now() > p.bis) { geplant.delete(g.id); return g.x; } return { ...g.x, ...p.werte }; }
const vergiss = id => geplant.delete(id);

const uhren = {};
/** Stellt alle Heizkörper eines Raums, eine Sekunde nach dem letzten Tippen. fertig(Fehler oder null) meldet das Ergebnis. */
export function stelleHeizung(heizungen, soll, fertig) {
  const schl = heizungen.map(h => h.uid).join();
  for (const h of heizungen) merke('f:' + h.uid, { soll }, 60000);
  clearTimeout(uhren[schl]);
  uhren[schl] = setTimeout(async () => {
    const setPointTemperature = typeof soll === 'number' ? { mode: 'temperature', celsius: soll } : { mode: soll };
    try {
      await Promise.all(heizungen.map(h => schnittstelle('fritz', '/smarthome/overview/units/' + encodeURIComponent(h.uid), 'PUT', { interfaces: { thermostatInterface: { setPointTemperature } } })));
      for (const h of heizungen) merke('f:' + h.uid, { soll }, 8000);
      fertig(null);
    } catch (e) { for (const h of heizungen) vergiss('f:' + h.uid); fertig(e); }
  }, 1000);
}

async function hueBefehl(licht, werte, pfad, inhalt) {
  merke('h:' + licht.id, werte, 5000);
  try { await schnittstelle('hue', pfad, 'PUT', inhalt); } catch (e) { vergiss('h:' + licht.id); throw e; }
}
export const schalte = (l, an) => hueBefehl(l, { an }, '/resource/grouped_light/' + l.gruppe, { on: { on: an } });
export const dimme = (l, hell) => hueBefehl(l, { an: true, hell }, '/resource/grouped_light/' + l.gruppe, { on: { on: true }, dimming: { brightness: hell } });
export const rufeSzene = (l, s) => hueBefehl(l, { an: true, szenen: l.szenen.map(x => ({ ...x, aktiv: x.id === s.id })) }, `/resource/${s.klug ? 'smart_scene' : 'scene'}/${s.id}`, { recall: { action: s.klug ? 'activate' : 'active' } });
