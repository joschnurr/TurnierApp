// Gruppenphase: Einteilung, Paarungen (jeder gegen jeden), Reihenfolge und Anstoßzeiten.
// Rein, ohne DOM. Spiel-Format siehe Datenmodell im Bauplan.

export const GRUPPEN_NAMEN = ['A', 'B', 'C', 'D'];

// Reihum auf die Gruppen verteilen, vorher zufällig mischen (Fisher-Yates mit wählbarem Zufall).
export function teileGruppen(teamIds, anzahl, zufall = Math.random) {
  const gemischt = [...teamIds];
  for (let i = gemischt.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [gemischt[i], gemischt[j]] = [gemischt[j], gemischt[i]];
  }
  const gruppen = Object.fromEntries(GRUPPEN_NAMEN.slice(0, anzahl).map((g) => [g, []]));
  gemischt.forEach((t, i) => gruppen[GRUPPEN_NAMEN[i % anzahl]].push(t));
  return gruppen;
}

// Kreismethode (Berger): n-1 Runden, bei ungerader Zahl spielt je Runde ein Team nicht.
export function jederGegenJeden(teamIds) {
  const liste = teamIds.length % 2 ? [...teamIds, null] : [...teamIds];
  const n = liste.length;
  const paare = [];
  for (let runde = 0; runde < n - 1; runde++) {
    for (let i = 0; i < n / 2; i++) {
      const a = liste[i]; const b = liste[n - 1 - i];
      if (a !== null && b !== null) paare.push(runde % 2 ? [b, a] : [a, b]);
    }
    liste.splice(1, 0, liste.pop()); // alle außer dem ersten rotieren
  }
  return paare;
}

// Reihenfolge: keine Mannschaft zweimal direkt hintereinander (wo möglich), Gruppen im Wechsel,
// wer am längsten Pause hatte, kommt zuerst. Erst Tiefensuche mit Schrittgrenze, sonst gierig
// mit möglichst wenig Doppelten.
function ordne(kandidaten) {
  const n = kandidaten.length;
  const bewerte = (k, folge) => {
    const letzte = folge[folge.length - 1];
    const doppelt = letzte ? k.teams.filter((t) => letzte.teams.includes(t)).length : 0;
    const pause = (t) => { for (let i = folge.length - 1; i >= 0; i--) if (folge[i].teams.includes(t)) return folge.length - 1 - i; return n; };
    const gleicheGruppe = letzte && letzte.gruppe === k.gruppe ? 1 : 0;
    return doppelt * 1000 + gleicheGruppe * 100 - Math.min(...k.teams.map(pause)) * 10 + k.nr / n;
  };
  let schritte = 0;
  const suche = (folge, rest) => {
    if (!rest.length) return folge;
    if (++schritte > 20000) return null;
    const sortiert = [...rest].sort((a, b) => bewerte(a, folge) - bewerte(b, folge));
    for (const k of sortiert) {
      if (bewerte(k, folge) >= 1000) break; // ab hier nur noch Doppelte
      const r = suche([...folge, k], rest.filter((x) => x !== k));
      if (r) return r;
    }
    return null;
  };
  const ok = suche([], kandidaten);
  if (ok) return ok;
  const folge = []; let rest = [...kandidaten];
  while (rest.length) {
    const k = rest.reduce((best, x) => (bewerte(x, folge) < bewerte(best, folge) ? x : best));
    folge.push(k); rest = rest.filter((x) => x !== k);
  }
  return folge;
}

export function gruppenSpiele(gruppen) {
  let nr = 0;
  const kandidaten = Object.entries(gruppen).flatMap(([gruppe, ids]) =>
    jederGegenJeden(ids).map(([h, g]) => ({ gruppe, teams: [h, g], nr: nr++ })));
  return ordne(kandidaten).map((k, i) => ({
    id: `g${i + 1}`, phase: 'gruppe', gruppe: k.gruppe, platz: 1,
    heim: { team: k.teams[0] }, gast: { team: k.teams[1] }, heimTeam: null, gastTeam: null,
    tore: null, siebenmeter: null, status: 'offen',
  }));
}

// Runden eines Turniers (weitere Durchgänge „jeder gegen jeden“ mit eigener Spielzeit).
// Ältere Turniere ohne runden-Feld haben genau eine Runde aus den Turnierfeldern.
export function rundenVon(turnier) {
  return turnier.runden?.length ? turnier.runden
    : [{ nr: 1, spielzeitSek: turnier.spielzeitSek, pauseSek: turnier.pauseSek, start: turnier.start }];
}
export const rundeDes = (spiel) => spiel.runde ?? 1;
export const rundeVonSpiel = (turnier, spiel) => rundenVon(turnier)[rundeDes(spiel) - 1] ?? rundenVon(turnier)[0];

const minuten = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
export const uhrzeit = (sek) => { const min = Math.floor(sek / 60) % (24 * 60); return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`; };

// Anstoßzeit je Spiel: Startzeit der Runde + Position in der Runde × (Spielzeit + Pause).
export function anstosszeiten(turnier) {
  const zaehler = new Map();
  return new Map(turnier.spiele.map((s) => {
    const r = rundeVonSpiel(turnier, s);
    const i = zaehler.get(r.nr) ?? 0;
    zaehler.set(r.nr, i + 1);
    return [s.id, uhrzeit(minuten(r.start) * 60 + i * (r.spielzeitSek + r.pauseSek))];
  }));
}

export function verschiebe(spiele, spielId, nachIndex) {
  const i = spiele.findIndex((s) => s.id === spielId);
  if (i < 0) return spiele;
  const neu = [...spiele];
  const [s] = neu.splice(i, 1);
  neu.splice(Math.max(0, Math.min(nachIndex, neu.length)), 0, s);
  return neu;
}
