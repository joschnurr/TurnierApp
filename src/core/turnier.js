// Turnier anlegen und bearbeiten. Jede Operation liefert ein NEUES Turnier-Objekt (der alte
// Stand bleibt unverändert) und wirft bei unzulässigen Schritten einen Error mit deutscher Meldung.
import { teileGruppen, gruppenSpiele } from './spielplan.js';
import { koSpiele, loeseAuf } from './ko.js';
import { neueUhr, starte, pausiere } from './uhr.js';

export const neueId = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
const norm = (s) => String(s ?? '').trim();
const kopie = (t) => structuredClone(t);

// Fehlende Wahl: bis 6 Teams (und ohne Gruppenwunsch) jeder gegen jeden, sonst Gruppen + K.-o.
export function standardWahl(e) {
  const n = (e.teamNamen ?? []).length;
  const modus = e.modus ?? (n <= 6 && !(e.gruppenAnzahl > 1) ? 'liga' : 'gruppen-ko');
  return {
    modus,
    gruppenAnzahl: modus === 'liga' ? 1 : (e.gruppenAnzahl ?? 2),
    finale: modus === 'liga' ? Boolean(e.finale) : false,
    platzierungsspiele: modus === 'liga' ? false : (e.platzierungsspiele ?? true),
  };
}

export function pruefeEinstellungen(e) {
  const fehler = [];
  const namen = (e.teamNamen ?? []).map(norm);
  if (namen.length < 3) fehler.push('Es braucht mindestens 3 Mannschaften.');
  if (namen.length > 16) fehler.push('Es gehen höchstens 16 Mannschaften.');
  if (namen.some((x) => !x)) fehler.push('Ein Mannschaftsname ist leer.');
  const gesehen = new Map();
  for (const x of namen.filter(Boolean)) {
    const k = x.toLocaleLowerCase('de');
    if (gesehen.has(k)) fehler.push(`Der Name „${gesehen.get(k)}“ ist doppelt.`); else gesehen.set(k, x);
  }
  if (!(e.spielzeitSek > 0)) fehler.push('Die Spielzeit muss größer als 0 sein.');
  if (!(e.pauseSek >= 0)) fehler.push('Die Pause darf nicht negativ sein.');
  if (!/^\d{1,2}:\d{2}$/.test(e.start ?? '')) fehler.push('Die Startzeit fehlt (Format hh:mm).');
  const w = standardWahl(e);
  if (![1, 2, 4].includes(w.gruppenAnzahl)) fehler.push('Es gehen 1, 2 oder 4 Gruppen.');
  else if (w.modus !== 'liga' && namen.length < w.gruppenAnzahl * 2) fehler.push(`Für ${w.gruppenAnzahl} Gruppen braucht es mindestens ${w.gruppenAnzahl * 2} Mannschaften (2 je Gruppe).`);
  if (e.gruppenVonHand) {
    const zugeteilt = Object.values(e.gruppenVonHand).flat().map(norm);
    if (zugeteilt.length !== namen.length || !namen.every((x) => zugeteilt.includes(x))) fehler.push('Jede Mannschaft muss genau einer Gruppe zugeteilt sein.');
    else if (Object.values(e.gruppenVonHand).some((l) => l.length < 2)) fehler.push('Jede Gruppe braucht mindestens 2 Mannschaften.');
  }
  return fehler;
}

export function neuesTurnier(e) {
  const fehler = pruefeEinstellungen(e);
  if (fehler.length) throw new Error(fehler.join(' '));
  const w = standardWahl(e);
  const teams = e.teamNamen.map((name, i) => ({ id: `t${i + 1}`, name: norm(name) }));
  const idVon = new Map(teams.map((t) => [t.name, t.id]));
  const gruppen = e.gruppenVonHand
    ? Object.fromEntries(Object.entries(e.gruppenVonHand).map(([g, l]) => [g, l.map((n) => idVon.get(norm(n)))]))
    : teileGruppen(teams.map((t) => t.id), w.gruppenAnzahl, e.zufall);
  const t = {
    formatVersion: 1, id: neueId(), name: norm(e.name) || 'Turnier', datum: e.datum, start: e.start,
    spielzeitSek: e.spielzeitSek, pauseSek: e.pauseSek, ...w, teams, gruppen, los: {}, spiele: [], uhr: null,
  };
  t.spiele = [...gruppenSpiele(gruppen), ...koSpiele(t)];
  return t;
}

const finde = (t, spielId) => {
  const s = t.spiele.find((x) => x.id === spielId);
  if (!s) throw new Error('Spiel nicht gefunden.');
  return s;
};

export function anpfiff(turnier, spielId, jetzt) {
  const t = kopie(turnier);
  const s = finde(t, spielId);
  if (t.uhr && t.uhr.spielId !== spielId) throw new Error('Es läuft noch ein anderes Spiel – erst abpfeifen.');
  if (s.status === 'beendet') throw new Error('Das Spiel ist schon beendet.');
  if (s.status === 'offen') {
    const h = loeseAuf(t, s.heim); const g = loeseAuf(t, s.gast);
    if (!h || !g) throw new Error('Die Paarung steht noch nicht fest.');
    Object.assign(s, { heimTeam: h, gastTeam: g, tore: [0, 0], status: 'laeuft' });
    t.uhr = neueUhr(spielId, t.spielzeitSek * 1000);
  }
  t.uhr = starte(t.uhr ?? neueUhr(spielId, t.spielzeitSek * 1000), jetzt);
  return t;
}

export function pause(turnier, jetzt) {
  if (!turnier.uhr) return turnier;
  return { ...turnier, uhr: pausiere(turnier.uhr, jetzt) };
}

export function tor(turnier, spielId, seite, delta) {
  const t = kopie(turnier);
  const s = finde(t, spielId);
  if (!s.tore) s.tore = [0, 0];
  const i = seite === 'heim' ? 0 : 1;
  s.tore[i] = Math.max(0, s.tore[i] + delta);
  return t;
}

const pruefeKoUnentschieden = (s, neunmeter) => {
  if (s.phase !== 'gruppe' && s.tore[0] === s.tore[1] && (!neunmeter || neunmeter[0] === neunmeter[1])) {
    throw new Error('Unentschieden im K.-o.-Spiel: bitte das Neunmeterschießen eintragen.');
  }
};

export function abpfiff(turnier, spielId, neunmeter = null) {
  const t = kopie(turnier);
  const s = finde(t, spielId);
  if (!s.tore) s.tore = [0, 0];
  pruefeKoUnentschieden(s, neunmeter);
  Object.assign(s, { status: 'beendet', neunmeter: s.phase === 'gruppe' ? null : neunmeter });
  if (t.uhr?.spielId === spielId) t.uhr = null;
  return t;
}

// Ergebnis eintragen oder korrigieren (auch ohne Uhr). Ein offenes Spiel bekommt dabei seine Paarung.
export function setzeErgebnis(turnier, spielId, tore, neunmeter = null) {
  const t = kopie(turnier);
  const s = finde(t, spielId);
  if (s.heimTeam === null) {
    const h = loeseAuf(t, s.heim); const g = loeseAuf(t, s.gast);
    if (!h || !g) throw new Error('Die Paarung steht noch nicht fest.');
    s.heimTeam = h; s.gastTeam = g;
  }
  s.tore = tore.map((x) => Math.max(0, Math.trunc(Number(x) || 0)));
  pruefeKoUnentschieden(s, neunmeter);
  s.neunmeter = s.phase === 'gruppe' || s.tore[0] !== s.tore[1] ? null : neunmeter;
  s.status = 'beendet';
  if (t.uhr?.spielId === spielId) t.uhr = null;
  return t;
}

export function setzeLos(turnier, gruppe, teamIds) {
  return { ...turnier, los: { ...turnier.los, [gruppe]: [...teamIds] } };
}

// Gleiche Mannschaften und Einstellungen, neues Datum, neue Auslosung, keine Ergebnisse.
export function dupliziere(turnier, neuerName, { datum = turnier.datum, zufall } = {}) {
  const t = neuesTurnier({ ...einstellungenVon(turnier), name: norm(neuerName) || turnier.name, datum, zufall, gruppenVonHand: undefined });
  return t;
}

// Einstellungen eines Turniers in der Form, die neuesTurnier erwartet (für Bearbeiten/Duplizieren).
export function einstellungenVon(t) {
  const name = (id) => t.teams.find((x) => x.id === id)?.name;
  return {
    name: t.name, datum: t.datum, start: t.start, spielzeitSek: t.spielzeitSek, pauseSek: t.pauseSek,
    modus: t.modus, gruppenAnzahl: t.gruppenAnzahl, finale: t.finale, platzierungsspiele: t.platzierungsspiele,
    teamNamen: t.teams.map((x) => x.name),
    gruppenVonHand: Object.fromEntries(Object.entries(t.gruppen).map(([g, ids]) => [g, ids.map(name)])),
  };
}

export const begonnen = (t) => t.spiele.some((s) => s.status !== 'offen');

// Einstellungen ändern, solange kein Spiel begonnen hat; die ID bleibt.
export function bearbeite(turnier, e) {
  if (begonnen(turnier)) throw new Error('Es hat schon ein Spiel begonnen – Einstellungen sind nicht mehr änderbar.');
  return { ...neuesTurnier(e), id: turnier.id };
}

// Versehentlich angepfiffenes Spiel zurücksetzen: wieder offen, ohne Ergebnis und ohne Uhr.
export function abbrechen(turnier, spielId) {
  const t = kopie(turnier);
  const s = finde(t, spielId);
  Object.assign(s, { status: 'offen', tore: null, neunmeter: null, heimTeam: null, gastTeam: null });
  if (t.uhr?.spielId === spielId) t.uhr = null;
  return t;
}
