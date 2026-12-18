// Turnier anlegen und bearbeiten. Jede Operation liefert ein NEUES Turnier-Objekt (der alte
// Stand bleibt unverändert) und wirft bei unzulässigen Schritten einen Error mit deutscher Meldung.
import { teileGruppen, gruppenSpiele, rundenVon, rundeVonSpiel } from './spielplan.js';

export { rundenVon } from './spielplan.js';
import { koSpiele, loeseAuf } from './ko.js';
import { GRUPPEN_NAMEN } from './spielplan.js';
import { neueUhr, starte, pausiere } from './uhr.js';
import { farbeVon } from './farben.js';
import { tabelle } from './tabelle.js';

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

// Angezeigter Name: eingegebener Name, sonst der Name der Trikotfarbe.
const anzeigeNamen = (e) => (e.teamNamen ?? []).map((n, i) => norm(n) || farbeVon(e.teamFarben?.[i])?.name || '');

export function pruefeEinstellungen(e) {
  const fehler = [];
  const namen = anzeigeNamen(e);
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
  if (w.modus === 'gruppen-ko' && namen.length >= 3 && namen.length < 5) fehler.push('Gruppen + K.-o.-Runde gibt es ab 5 Mannschaften.');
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
  const teams = anzeigeNamen(e).map((name, i) => ({ id: `t${i + 1}`, name, farbe: farbeVon(e.teamFarben?.[i])?.id ?? null }));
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
    t.uhr = neueUhr(spielId, rundeVonSpiel(t, s).spielzeitSek * 1000);
  }
  t.uhr = starte(t.uhr ?? neueUhr(spielId, rundeVonSpiel(t, s).spielzeitSek * 1000), jetzt);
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

const pruefeKoUnentschieden = (s, siebenmeter) => {
  if (s.phase !== 'gruppe' && s.tore[0] === s.tore[1] && (!siebenmeter || siebenmeter[0] === siebenmeter[1])) {
    throw new Error('Unentschieden im K.-o.-Spiel: bitte das Siebenmeterschießen eintragen.');
  }
};

export function abpfiff(turnier, spielId, siebenmeter = null) {
  const t = kopie(turnier);
  const s = finde(t, spielId);
  if (!s.tore) s.tore = [0, 0];
  pruefeKoUnentschieden(s, siebenmeter);
  Object.assign(s, { status: 'beendet', siebenmeter: s.phase === 'gruppe' ? null : siebenmeter });
  if (t.uhr?.spielId === spielId) t.uhr = null;
  return t;
}

// Ergebnis eintragen oder korrigieren (auch ohne Uhr). Ein offenes Spiel bekommt dabei seine Paarung.
export function setzeErgebnis(turnier, spielId, tore, siebenmeter = null) {
  const t = kopie(turnier);
  const s = finde(t, spielId);
  if (s.heimTeam === null) {
    const h = loeseAuf(t, s.heim); const g = loeseAuf(t, s.gast);
    if (!h || !g) throw new Error('Die Paarung steht noch nicht fest.');
    s.heimTeam = h; s.gastTeam = g;
  }
  s.tore = tore.map((x) => Math.max(0, Math.trunc(Number(x) || 0)));
  pruefeKoUnentschieden(s, siebenmeter);
  s.siebenmeter = s.phase === 'gruppe' || s.tore[0] !== s.tore[1] ? null : siebenmeter;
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
    teamFarben: t.teams.map((x) => x.farbe ?? null),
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
  Object.assign(s, { status: 'offen', tore: null, siebenmeter: null, heimTeam: null, gastTeam: null });
  if (t.uhr?.spielId === spielId) t.uhr = null;
  return t;
}

export const rundeFertig = (t) => t.spiele.length > 0 && t.spiele.every((s) => s.status === 'beendet');

// Weitere Runde „jeder gegen jeden“ (nur in diesem Modus): gleiche Mannschaften, neu gemischte
// Reihenfolge, Heim und Gast gegenüber der Vorrunde getauscht, eigene Spielzeit/Pause/Startzeit.
export function neueRunde(turnier, { spielzeitSek, pauseSek, start }, zufall = Math.random) {
  if (turnier.modus !== 'liga') throw new Error('Weitere Runden gibt es nur im Modus „Jeder gegen jeden“.');
  if (!rundeFertig(turnier)) throw new Error('Es sind noch nicht alle Spiele beendet.');
  if (!(spielzeitSek > 0)) throw new Error('Die Spielzeit muss größer als 0 sein.');
  if (!(pauseSek >= 0)) throw new Error('Die Pause darf nicht negativ sein.');
  if (!/^\d{1,2}:\d{2}$/.test(start ?? '')) throw new Error('Die Startzeit fehlt (Format hh:mm).');
  const runden = rundenVon(turnier);
  const nr = runden.length + 1;
  const vorrunde = turnier.spiele.filter((s) => s.phase === 'gruppe' && (s.runde ?? 1) === nr - 1);
  const paar = (a, b) => [a, b].sort().join('|');
  const heimVorher = new Map(vorrunde.map((s) => [paar(s.heim.team, s.gast.team), s.heim.team]));
  const neu = gruppenSpiele({ A: teileGruppen(turnier.gruppen.A, 1, zufall).A }).map((s) => {
    const getauscht = heimVorher.get(paar(s.heim.team, s.gast.team)) === s.heim.team;
    return { ...s, id: `r${nr}-${s.id}`, runde: nr, ...(getauscht ? { heim: s.gast, gast: s.heim } : {}) };
  });
  return { ...structuredClone(turnier), runden: [...runden, { nr, spielzeitSek, pauseSek, start }], spiele: [...structuredClone(turnier.spiele), ...neu] };
}

// Entscheidungs-Siebenmeterschießen bei Gleichstand zweier Mannschaften in der Tabelle: Der Sieger
// kommt in der Los-Reihenfolge vor den Verlierer; das Ergebnis wird für Anzeige und PDF festgehalten.
export function setzeSiebenmeter(turnier, gruppe, [a, b], [ta, tb]) {
  const [x, y] = [Math.trunc(Number(ta)), Math.trunc(Number(tb))];
  if (!(x >= 0 && y >= 0) || x === y) throw new Error('Das Siebenmeterschießen braucht einen Sieger.');
  // Gleichstand ohne eine frühere Entscheidung dieser beiden prüfen (Korrektur erlaubt)
  const ohne = { ...turnier, los: { ...turnier.los, [gruppe]: (turnier.los?.[gruppe] ?? []).filter((id) => id !== a && id !== b) } };
  const offen = tabelle(ohne, gruppe).offen;
  if (!offen.some((g) => g.includes(a) && g.includes(b))) throw new Error('Zwischen diesen Mannschaften besteht kein Gleichstand.');
  const [sieger, verlierer] = x > y ? [a, b] : [b, a];
  const los = (turnier.los?.[gruppe] ?? []).filter((id) => id !== sieger && id !== verlierer);
  const paar = (e) => e.gruppe === gruppe && e.teams.includes(a) && e.teams.includes(b);
  return {
    ...turnier,
    los: { ...turnier.los, [gruppe]: [...los, sieger, verlierer] },
    entscheidungen: [...(turnier.entscheidungen ?? []).filter((e) => !paar(e)), { gruppe, teams: [a, b], tore: [x, y] }],
  };
}

// Zahl der Spiele, die eine Einstellung ergibt – ohne den Spielplan zu berechnen (für die
// Vorschau beim Anlegen). Ungültige Mannschaftszahl → 0.
export function spielAnzahl(e) {
  const n = (e.teamNamen ?? []).length;
  if (n < 3) return 0;
  const w = standardWahl(e);
  const namen = GRUPPEN_NAMEN.slice(0, w.gruppenAnzahl);
  const groessen = e.gruppenVonHand && w.modus !== 'liga'
    ? namen.map((g) => (e.gruppenVonHand[g] ?? []).length)
    : namen.map((_, i) => Math.floor(n / w.gruppenAnzahl) + (i < n % w.gruppenAnzahl ? 1 : 0));
  const gruppen = Object.fromEntries(namen.map((g, i) => [g, Array.from({ length: groessen[i] }, (_, j) => `${g}${j}`)]));
  const gruppenspiele = groessen.reduce((summe, k) => summe + (k * (k - 1)) / 2, 0);
  return gruppenspiele + koSpiele({ ...w, gruppen }).length;
}

export const turnierDauerSek = (anzahl, spielzeitSek, pauseSek) => (anzahl > 0 ? anzahl * spielzeitSek + (anzahl - 1) * pauseSek : 0);
