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
    tore: null, neunmeter: null, status: 'offen',
  }));
}

export function anstosszeiten(turnier) {
  const [h, m] = turnier.start.split(':').map(Number);
  const takt = turnier.spielzeitSek + turnier.pauseSek;
  return new Map(turnier.spiele.map((s, i) => {
    const min = Math.floor((h * 3600 + m * 60 + i * takt) / 60) % (24 * 60);
    return [s.id, `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`];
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
