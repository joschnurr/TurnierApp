// Turnier anlegen und bearbeiten. Jede Operation liefert ein NEUES Turnier-Objekt (der alte
// Stand bleibt unverändert) und wirft bei unzulässigen Schritten einen Error mit Meldung in der aktiven Sprache.
import { teileGruppen, gruppenSpiele, rundenVon, rundeVonSpiel, zieheVor } from './spielplan.js';

export { rundenVon } from './spielplan.js';
import { koSpiele, loeseAuf } from './ko.js';
import { GRUPPEN_NAMEN } from './spielplan.js';
import { neueUhr, starte, pausiere } from './uhr.js';
import { farbeVon, farbName } from './farben.js';
import { t as text } from './sprache.js';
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
const anzeigeNamen = (e) => (e.teamNamen ?? []).map((n, i) => norm(n) || farbName(farbeVon(e.teamFarben?.[i])) || '');

export function pruefeEinstellungen(e) {
  const fehler = [];
  const namen = anzeigeNamen(e);
  if (namen.length < 3) fehler.push(text('mindestens3'));
  if (namen.length > 16) fehler.push(text('hoechstens16'));
  if (namen.some((x) => !x)) fehler.push(text('nameLeer'));
  const gesehen = new Map();
  for (const x of namen.filter(Boolean)) {
    const k = x.toLocaleLowerCase('de');
    if (gesehen.has(k)) fehler.push(text('nameDoppelt', gesehen.get(k))); else gesehen.set(k, x);
  }
  if (!(e.spielzeitSek > 0)) fehler.push(text('spielzeitPositiv'));
  if (!(e.pauseSek >= 0)) fehler.push(text('pauseNegativ'));
  if (!/^\d{1,2}:\d{2}$/.test(e.start ?? '')) fehler.push(text('startzeitFehlt'));
  const w = standardWahl(e);
  if (w.modus === 'gruppen-ko' && namen.length >= 3 && namen.length < 5) fehler.push(text('gruppenAb5'));
  if (![1, 2, 4].includes(w.gruppenAnzahl)) fehler.push(text('gruppen124'));
  else if (w.modus !== 'liga' && namen.length < w.gruppenAnzahl * 2) fehler.push(text('gruppenMindestens', w.gruppenAnzahl));
  if (e.gruppenVonHand) {
    const zugeteilt = Object.values(e.gruppenVonHand).flat().map(norm);
    if (zugeteilt.length !== namen.length || !namen.every((x) => zugeteilt.includes(x))) fehler.push(text('jedeEinerGruppe'));
    else if (Object.values(e.gruppenVonHand).some((l) => l.length < 2)) fehler.push(text('gruppeMindestens2'));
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
    formatVersion: 1, id: neueId(), name: norm(e.name) || text('standardTurnier'), datum: e.datum, start: e.start,
    spielzeitSek: e.spielzeitSek, pauseSek: e.pauseSek, ...w, teams, gruppen, los: {}, spiele: [], uhr: null,
  };
  t.spiele = [...gruppenSpiele(gruppen), ...koSpiele(t)];
  return t;
}

const finde = (t, spielId) => {
  const s = t.spiele.find((x) => x.id === spielId);
  if (!s) throw new Error(text('spielNichtGefunden'));
  return s;
};

export function anpfiff(turnier, spielId, jetzt) {
  const t = kopie(turnier);
  const s = finde(t, spielId);
  if (t.uhr && t.uhr.spielId !== spielId) throw new Error(text('anderesSpielLaeuft'));
  if (s.status === 'beendet') throw new Error(text('spielSchonBeendet'));
  if (s.status === 'offen') {
    const h = loeseAuf(t, s.heim); const g = loeseAuf(t, s.gast);
    if (!h || !g) throw new Error(text('paarungOffen'));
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
    throw new Error(text('koUnentschieden'));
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
    if (!h || !g) throw new Error(text('paarungOffen'));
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
  if (begonnen(turnier)) throw new Error(text('schonBegonnen'));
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

// Ein offenes Gruppenspiel als nächstes spielen (z. B. als gewünschte Startpaarung oder weil eine
// Mannschaft noch fehlt); der Rest der Runde wird dahinter wieder bestmöglich geordnet.
export function alsNaechstes(turnier, spielId) {
  const s = finde(turnier, spielId);
  if (s.phase !== 'gruppe' || s.status !== 'offen') throw new Error(text('nurOffeneVorziehen'));
  return { ...turnier, spiele: zieheVor(turnier.spiele, spielId, turnier.gruppen) };
}

// Runde, deren Startpaarung sich noch wählen lässt: die erste, in der noch kein Gruppenspiel
// angepfiffen ist (null, wenn es keine gibt).
export function offeneRunde(turnier) {
  const nr = rundenVon(turnier).map((r) => r.nr).find((n) => {
    const spiele = turnier.spiele.filter((s) => s.phase === 'gruppe' && (s.runde ?? 1) === n);
    return spiele.length > 0 && spiele.every((s) => s.status === 'offen');
  });
  return nr ?? null;
}

// Startpaarung wählen (Heim gegen Gast): Der Plan der Runde beginnt mit diesem Spiel und bleibt so
// fair wie beim Anlegen (siehe alsNaechstes). Nur, solange in der Runde nichts angepfiffen ist.
export function setzeStartpaarung(turnier, heim, gast) {
  if (!heim || !gast || heim === gast) throw new Error(text('startpaarungZwei'));
  const nr = offeneRunde(turnier);
  if (nr === null) throw new Error(text('startpaarungAngepfiffen'));
  const s = turnier.spiele.find((x) => x.phase === 'gruppe' && (x.runde ?? 1) === nr
    && [x.heim.team, x.gast.team].includes(heim) && [x.heim.team, x.gast.team].includes(gast));
  if (!s) throw new Error(text('startpaarungGruppe'));
  const t = alsNaechstes(turnier, s.id);
  if (s.heim.team === heim) return t;
  return { ...t, spiele: t.spiele.map((x) => (x.id === s.id ? { ...x, heim: x.gast, gast: x.heim } : x)) };
}

// Paarungen der Runde neu mischen, solange in ihr nichts angepfiffen ist: Die Mannschaften jeder
// Gruppe werden zufällig auf die Rollen des bisherigen Plans verteilt. Die Fairnessmaße hängen
// nicht von diesen Rollen ab, der Plan bleibt also genauso fair – nur Paarungen und Reihenfolge
// ändern sich. Spiel-IDs und Gruppen bleiben; gleicht das Ergebnis dem alten Plan, wird neu gemischt.
export function mischeRunde(turnier, zufall = Math.random) {
  const nr = offeneRunde(turnier);
  if (nr === null) throw new Error(text('startpaarungAngepfiffen'));
  const inRunde = (s) => s.phase === 'gruppe' && (s.runde ?? 1) === nr;
  const folgeVon = (spiele) => spiele.filter(inRunde).map((s) => [s.heim.team, s.gast.team].sort().join('|')).join(',');
  const alt = folgeVon(turnier.spiele);
  let neu = turnier;
  for (let versuch = 0; versuch < 20 && folgeVon(neu.spiele) === alt; versuch++) {
    const tausch = new Map();
    for (const ids of Object.values(turnier.gruppen)) {
      const gemischt = teileGruppen(ids, 1, zufall).A;
      ids.forEach((id, i) => tausch.set(id, gemischt[i]));
    }
    neu = { ...turnier, spiele: turnier.spiele.map((s) => (inRunde(s)
      ? { ...s, heim: { team: tausch.get(s.heim.team) }, gast: { team: tausch.get(s.gast.team) } } : s)) };
  }
  return neu;
}

export const rundeFertig = (t) => t.spiele.length > 0 && t.spiele.every((s) => s.status === 'beendet');

// Weitere Runde „jeder gegen jeden“ (nur in diesem Modus): gleiche Mannschaften in derselben
// Reihenfolge wie die Vorrunde (samt gewählter Startpaarung), Heim und Gast getauscht, eigene
// Spielzeit/Pause/Startzeit. Die Startpaarung der neuen Runde lässt sich danach noch ändern.
export function neueRunde(turnier, { spielzeitSek, pauseSek, start }) {
  if (turnier.modus !== 'liga') throw new Error(text('rundenNurLiga'));
  if (!rundeFertig(turnier)) throw new Error(text('nichtAlleBeendet'));
  if (!(spielzeitSek > 0)) throw new Error(text('spielzeitPositiv'));
  if (!(pauseSek >= 0)) throw new Error(text('pauseNegativ'));
  if (!/^\d{1,2}:\d{2}$/.test(start ?? '')) throw new Error(text('startzeitFehlt'));
  const runden = rundenVon(turnier);
  const nr = runden.length + 1;
  const vorrunde = turnier.spiele.filter((s) => s.phase === 'gruppe' && (s.runde ?? 1) === nr - 1);
  const neu = vorrunde.map((s) => ({
    id: `r${nr}-${s.id.replace(/^r\d+-/, '')}`, phase: 'gruppe', gruppe: s.gruppe, platz: s.platz ?? 1, runde: nr,
    heim: { team: s.gast.team }, gast: { team: s.heim.team }, heimTeam: null, gastTeam: null,
    tore: null, siebenmeter: null, status: 'offen',
  }));
  return { ...structuredClone(turnier), runden: [...runden, { nr, spielzeitSek, pauseSek, start }], spiele: [...structuredClone(turnier.spiele), ...neu] };
}

// Entscheidungs-Siebenmeterschießen bei Gleichstand zweier Mannschaften in der Tabelle: Der Sieger
// kommt in der Los-Reihenfolge vor den Verlierer; das Ergebnis wird für Anzeige und PDF festgehalten.
export function setzeSiebenmeter(turnier, gruppe, [a, b], [ta, tb]) {
  const [x, y] = [Math.trunc(Number(ta)), Math.trunc(Number(tb))];
  if (!(x >= 0 && y >= 0) || x === y) throw new Error(text('siebenmeterSieger'));
  // Gleichstand ohne eine frühere Entscheidung dieser beiden prüfen (Korrektur erlaubt)
  const ohne = { ...turnier, los: { ...turnier.los, [gruppe]: (turnier.los?.[gruppe] ?? []).filter((id) => id !== a && id !== b) } };
  const offen = tabelle(ohne, gruppe).offen;
  if (!offen.some((g) => g.includes(a) && g.includes(b))) throw new Error(text('keinGleichstand'));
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
