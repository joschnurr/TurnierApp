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

// Fairness eines Spielplans (kleiner = besser). Je Mannschaft zählen die Pausen zwischen ihren
// Spielen (in Spielen gemessen): Erst so wenig direkt aufeinanderfolgende Spiele wie möglich,
// davon keine Mannschaft öfter als nötig; dann möglichst gleich lange Pausen – je Mannschaft
// und zwischen den Mannschaften.
export function planKosten(folge) {
  const pos = new Map();
  folge.forEach((k, i) => { for (const t of k.teams) { if (!pos.has(t)) pos.set(t, []); pos.get(t).push(i); } });
  let doppelt = 0; let maxDoppelt = 0;
  const pausen = [];
  for (const p of pos.values()) {
    let d = 0;
    for (let i = 1; i < p.length; i++) { const g = p[i] - p[i - 1] - 1; if (g === 0) d++; pausen.push(g); }
    doppelt += d; if (d > maxDoppelt) maxDoppelt = d;
  }
  // Gleichmäßigkeit: quadrierte Abweichung jeder Pause vom Durchschnitt aller Pausen
  const mittel = pausen.reduce((a, g) => a + g, 0) / (pausen.length || 1);
  const abweichung = pausen.reduce((a, g) => a + (g - mittel) ** 2, 0);
  return doppelt * 1000 + maxDoppelt * 300 + abweichung * 4;
}

// Nachbessern durch Vertauschen zweier Spiele, solange es besser wird.
function abstieg(folge) {
  const beste = [...folge]; let kosten = planKosten(beste);
  const n = beste.length;
  const maxDurchgaenge = n > 60 ? 3 : 30;
  for (let d = 0, besser = true; besser && d < maxDurchgaenge; d++) {
    besser = false;
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        [beste[i], beste[j]] = [beste[j], beste[i]];
        const k = planKosten(beste);
        if (k < kosten) { kosten = k; besser = true; } else [beste[i], beste[j]] = [beste[j], beste[i]];
      }
    }
  }
  return { folge: beste, kosten };
}

// Fester Zufall (mulberry32): gleicher Spielplan bei gleicher Eingabe.
function zufallszahlen(saat) {
  let a = saat >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Abkühlverfahren (Simulated Annealing) ab dem gefundenen Plan: zufällige Tausche, anfangs auch
// verschlechternde, später nur noch verbessernde; danach ein letzter Abstieg. Fester Zufall, also
// gleicher Plan bei gleicher Eingabe. Rechenaufwand begrenzt (16 Teams in einer Gruppe ≈ 1–2 s).
function gleicheAus(folge) {
  const n = folge.length;
  if (n < 3) return folge;
  const zufall = zufallszahlen(n * 7919);
  let aktuell = [...folge]; let kosten = planKosten(aktuell);
  let beste = [...aktuell]; let besteKosten = kosten;
  const schritte = n <= 40 ? 40000 : n <= 80 ? 15000 : 6000;
  for (let s = 0; s < schritte && besteKosten > 0; s++) {
    const temp = 40 * (1 - s / schritte) + 0.3;
    const i = Math.floor(zufall() * n); let j = Math.floor(zufall() * (n - 1)); if (j >= i) j++;
    [aktuell[i], aktuell[j]] = [aktuell[j], aktuell[i]];
    const k = planKosten(aktuell);
    if (k <= kosten || zufall() < Math.exp((kosten - k) / temp)) {
      kosten = k;
      if (k < besteKosten) { besteKosten = k; beste = [...aktuell]; }
    } else [aktuell[i], aktuell[j]] = [aktuell[j], aktuell[i]];
  }
  return abstieg(beste).folge;
}

export function gruppenSpiele(gruppen) {
  let nr = 0;
  const kandidaten = Object.entries(gruppen).flatMap(([gruppe, ids]) =>
    jederGegenJeden(ids).map(([h, g]) => ({ gruppe, teams: [h, g], nr: nr++ })));
  return gleicheAus(ordne(kandidaten)).map((k, i) => ({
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
