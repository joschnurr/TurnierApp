// Gruppentabelle: Punkte 3/1/0 → Tordifferenz → Tore → direkter Vergleich (Mini-Tabelle der
// Gleichen, bei Teilerfolg erneut für den Rest) → Los (turnier.los[gruppe], vom Bediener).
// Gezählt werden nur beendete Gruppenspiele.

// runde: nur Spiele dieser Runde (fehlt = alle Runden, also die Tageswertung).
const imFilter = (s, gruppe, runde) => s.phase === 'gruppe' && s.gruppe === gruppe && (runde === undefined || (s.runde ?? 1) === runde);
const beendeteGruppenspiele = (turnier, gruppe, runde) =>
  turnier.spiele.filter((s) => imFilter(s, gruppe, runde) && s.status === 'beendet' && s.tore);

const teamsDes = (s) => [s.heimTeam ?? s.heim.team, s.gastTeam ?? s.gast.team];

function zaehle(teamIds, spiele) {
  const z = new Map(teamIds.map((id) => [id, { teamId: id, sp: 0, s: 0, u: 0, n: 0, tore: 0, gegen: 0, diff: 0, punkte: 0 }]));
  for (const s of spiele) {
    const [h, g] = teamsDes(s);
    if (!z.has(h) || !z.has(g)) continue;
    const [th, tg] = s.tore;
    for (const [id, eigen, fremd] of [[h, th, tg], [g, tg, th]]) {
      const r = z.get(id);
      r.sp++; r.tore += eigen; r.gegen += fremd; r.diff = r.tore - r.gegen;
      if (eigen > fremd) { r.s++; r.punkte += 3; } else if (eigen === fremd) { r.u++; r.punkte += 1; } else r.n++;
    }
  }
  return z;
}

const schluessel = (r) => [r.punkte, r.diff, r.tore];
const vergleiche = (a, b) => { const x = schluessel(a); const y = schluessel(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; };

// Sortiert ids nach Zählung; liefert Blöcke gleichwertiger Teams.
function bloecke(ids, z) {
  const sortiert = [...ids].sort((a, b) => vergleiche(z.get(a), z.get(b)));
  const out = [];
  for (const id of sortiert) {
    const letzter = out[out.length - 1];
    if (letzter && vergleiche(z.get(letzter[0]), z.get(id)) === 0) letzter.push(id); else out.push([id]);
  }
  return out;
}

function loeseGleichstand(ids, spiele, los, offen) {
  if (ids.length === 1) return ids;
  const mini = zaehle(ids, spiele);
  const b = bloecke(ids, mini);
  if (b.length > 1) return b.flatMap((block) => loeseGleichstand(block, spiele, los, offen));
  // Direkter Vergleich trennt nicht → Los
  const losListe = los ?? [];
  if (ids.every((id) => losListe.includes(id))) return [...ids].sort((a, c) => losListe.indexOf(a) - losListe.indexOf(c));
  offen.push(ids);
  return ids;
}

export function tabelle(turnier, gruppe, { runde } = {}) {
  const ids = turnier.gruppen[gruppe] ?? [];
  const spiele = beendeteGruppenspiele(turnier, gruppe, runde);
  const z = zaehle(ids, spiele);
  const offen = [];
  const reihenfolge = bloecke(ids, z).flatMap((block) => loeseGleichstand(block, spiele, turnier.los?.[gruppe], offen));
  return { zeilen: reihenfolge.map((id, i) => ({ ...z.get(id), rang: i + 1 })), offen };
}

export function gruppeFertig(turnier, gruppe, { runde } = {}) {
  const spiele = turnier.spiele.filter((s) => imFilter(s, gruppe, runde));
  return spiele.length > 0 && spiele.every((s) => s.status === 'beendet');
}

// Gleichstände, die Siebenmeterschießen bzw. Los schon vollständig entschieden haben – damit der
// Bediener sie nachträglich korrigieren kann. Je Gleichstand die Mannschaften in Tabellenfolge.
export function entschiedeneGleichstaende(turnier, gruppe, { runde } = {}) {
  const ohneLos = tabelle({ ...turnier, los: { ...turnier.los, [gruppe]: [] } }, gruppe, { runde }).offen;
  const jetzt = tabelle(turnier, gruppe, { runde });
  const offen = jetzt.offen.flat();
  const platz = new Map(jetzt.zeilen.map((z) => [z.teamId, z.rang]));
  return ohneLos.filter((g) => !g.some((x) => offen.includes(x))).map((g) => [...g].sort((a, b) => platz.get(a) - platz.get(b)));
}
