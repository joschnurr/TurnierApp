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
// mit möglichst wenig Doppelten. `fest`: Spiele, die schon davor feststehen (zählen für die Pausen).
function ordne(kandidaten, fest = []) {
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
  const ok = suche([...fest], kandidaten);
  if (ok) return ok;
  const folge = [...fest]; let rest = [...kandidaten];
  while (rest.length) {
    const k = rest.reduce((best, x) => (bewerte(x, folge) < bewerte(best, folge) ? x : best));
    folge.push(k); rest = rest.filter((x) => x !== k);
  }
  return folge;
}

// Fairness eines Spielplans auf einem Platz (kleiner = besser), nach den drei Maßen aus
// W. Suksompong, „Scheduling asynchronous round-robin tournaments“, Oper. Res. Letters 44 (2016):
//  1. garantierte Pause (GRT): kleinste Zahl Spiele, die eine Mannschaft zwischen zwei eigenen
//     Spielen pausiert – möglichst groß (0 = zwei Spiele direkt hintereinander);
//  2. Spielzahl-Abstand (GPDI): zu keinem Zeitpunkt hat eine Mannschaft mehr als nötig Spiele
//     mehr als eine andere – wichtig für einen fairen Zwischenstand;
//  3. Pausen-Unterschied der Gegner (RDI): vor jedem Spiel sind beide Mannschaften möglichst
//     gleich lange ausgeruht;
//  danach möglichst gleich lange Pausen insgesamt. Die Gewichte bilden diese Rangfolge ab.
const KLEINE_PAUSE = [1e6, 2e4, 400, 8]; // Strafe je Pause von 0, 1, 2, 3 Spielen
export function planMasse(folge) {
  const letztes = new Map(); const gespielt = new Map();
  for (const k of folge) for (const t of k.teams) { letztes.set(t, -1); gespielt.set(t, 0); }
  let grt = Infinity; let gpdi = 0; let rdi = 0; let strafe = 0;
  const pausen = [];
  folge.forEach((k, i) => {
    const [a, b] = k.teams;
    const pa = i - letztes.get(a) - 1; const pb = i - letztes.get(b) - 1;
    for (const [t, p] of [[a, pa], [b, pb]]) {
      if (letztes.get(t) >= 0) { grt = Math.min(grt, p); pausen.push(p); strafe += KLEINE_PAUSE[p] ?? 0; }
      letztes.set(t, i); gespielt.set(t, gespielt.get(t) + 1);
    }
    rdi = Math.max(rdi, Math.abs(pa - pb));
    let lo = Infinity; let hi = -Infinity;
    for (const w of gespielt.values()) { if (w < lo) lo = w; if (w > hi) hi = w; }
    gpdi = Math.max(gpdi, hi - lo);
  });
  const mittel = pausen.reduce((x, g) => x + g, 0) / (pausen.length || 1);
  const abweichung = pausen.reduce((x, g) => x + (g - mittel) ** 2, 0);
  return { grt: grt === Infinity ? 0 : grt, gpdi, rdi, strafe, abweichung };
}

export function planKosten(folge) {
  const m = planMasse(folge);
  return -m.grt * 1e6 + m.strafe + m.gpdi * 3000 + m.rdi * 500 + m.abweichung * 4;
}

// Nachbessern durch Vertauschen zweier Spiele, solange es besser wird. Die ersten `ab` Spiele
// bleiben, wo sie sind (schon gespielt oder bewusst vorgezogen).
function abstieg(folge, ab = 0) {
  const beste = [...folge]; let kosten = planKosten(beste);
  const n = beste.length;
  const maxDurchgaenge = n - ab > 60 ? 3 : 30;
  for (let d = 0, besser = true; besser && d < maxDurchgaenge; d++) {
    besser = false;
    for (let i = ab; i < n - 1; i++) {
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
// Die ersten `ab` Spiele bleiben fest; sie zählen für die Pausen aber mit.
function gleicheAus(folge, ab = 0) {
  const n = folge.length; const m = n - ab;
  if (n < 3 || m < 2) return folge;
  const zufall = zufallszahlen(n * 7919);
  let aktuell = [...folge]; let kosten = planKosten(aktuell);
  let beste = [...aktuell]; let besteKosten = kosten;
  const schritte = m <= 40 ? 40000 : m <= 80 ? 15000 : 6000;
  for (let s = 0; s < schritte && besteKosten > 0; s++) {
    const temp = 40 * (1 - s / schritte) + 0.3;
    const i = ab + Math.floor(zufall() * m); let j = ab + Math.floor(zufall() * (m - 1)); if (j >= i) j++;
    [aktuell[i], aktuell[j]] = [aktuell[j], aktuell[i]];
    const k = planKosten(aktuell);
    if (k <= kosten || zufall() < Math.exp((kosten - k) / temp)) {
      kosten = k;
      if (k < besteKosten) { besteKosten = k; beste = [...aktuell]; }
    } else [aktuell[i], aktuell[j]] = [aktuell[j], aktuell[i]];
  }
  return abstieg(beste, ab).folge;
}

// Bestfolge für eine Gruppe „jeder gegen jeden“ (Suksompong 2016):
//  ungerade Zahl n = 2k+1: Tiefensuche nach einer Folge, in der jede Mannschaft mindestens k-1
//    Spiele pausiert und die Spielzahlen nie um mehr als 1 auseinanderliegen – dann sind auch die
//    Gegner vor jedem Spiel gleich lange ausgeruht (bis 1 Spiel Unterschied);
//  gerade Zahl: Reihenfolge der Kreismethode – dort schon bestmöglich.
function bestfolge(ids) {
  const paare = jederGegenJeden(ids);
  const n = ids.length;
  if (n % 2 === 0 || n < 5) return paare;
  const k = (n - 1) / 2;
  const letztes = new Map(ids.map((t) => [t, -Infinity]));
  const gespielt = new Map(ids.map((t) => [t, 0]));
  const frei = new Set(paare.map((_, i) => i));
  const folge = [];
  let schritte = 0;
  const abstandOk = (a, b) => {
    let lo = Infinity; let hi = -Infinity;
    for (const [t, w] of gespielt) { const v = w + (t === a || t === b ? 1 : 0); if (v < lo) lo = v; if (v > hi) hi = v; }
    return hi - lo <= 1;
  };
  const suche = () => {
    if (!frei.size) return true;
    if (++schritte > 200000) return false;
    const i = folge.length;
    const kandidaten = [...frei]
      .filter((p) => paare[p].every((t) => i - letztes.get(t) - 1 >= k - 1) && abstandOk(...paare[p]))
      .sort((x, y) => paare[x].reduce((s, t) => s + letztes.get(t), 0) - paare[y].reduce((s, t) => s + letztes.get(t), 0));
    for (const p of kandidaten) {
      const [a, b] = paare[p]; const la = letztes.get(a); const lb = letztes.get(b);
      frei.delete(p); folge.push(paare[p]); letztes.set(a, i); letztes.set(b, i);
      gespielt.set(a, gespielt.get(a) + 1); gespielt.set(b, gespielt.get(b) + 1);
      if (suche()) return true;
      frei.add(p); folge.pop(); letztes.set(a, la); letztes.set(b, lb);
      gespielt.set(a, gespielt.get(a) - 1); gespielt.set(b, gespielt.get(b) - 1);
    }
    return false;
  };
  return suche() ? folge : paare;
}

// Mehrere Gruppen: jede in ihrer Bestfolge, anteilig verschränkt (die Gruppe, die im Verhältnis
// am weitesten zurückliegt, ist dran) – so verteilen sich die Spiele jeder Gruppe gleichmäßig.
function verschraenke(gruppenFolgen) {
  const pos = gruppenFolgen.map(() => 0);
  const gesamt = gruppenFolgen.reduce((s, f) => s + f.folge.length, 0);
  const aus = [];
  while (aus.length < gesamt) {
    let wahl = -1; let bester = Infinity;
    gruppenFolgen.forEach((f, i) => {
      if (pos[i] >= f.folge.length) return;
      const anteil = (pos[i] + 0.5) / f.folge.length;
      if (anteil < bester) { bester = anteil; wahl = i; }
    });
    aus.push(gruppenFolgen[wahl].folge[pos[wahl]++]);
  }
  return aus;
}

export function gruppenSpiele(gruppen) {
  let nr = 0;
  const gruppenFolgen = Object.entries(gruppen).map(([gruppe, ids]) => ({
    gruppe, folge: bestfolge(ids).map(([h, g]) => ({ gruppe, teams: [h, g], nr: nr++ })),
  }));
  const kandidaten = gruppenFolgen.flatMap((f) => f.folge);
  // Ausgangspunkte: verschränkte Bestfolgen und die bisherige Ordnung; der bessere wird nachgebessert.
  const verschraenkt = verschraenke(gruppenFolgen);
  const geordnet = ordne(kandidaten);
  const start = planKosten(verschraenkt) <= planKosten(geordnet) ? verschraenkt : geordnet;
  return gleicheAus(start).map((k, i) => ({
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

// Ein offenes Gruppenspiel als nächstes spielen. Ist in seiner Runde noch nichts gespielt, wird
// es die Startpaarung eines bestmöglichen Plans (siehe startpaarung). Sonst rückt es hinter die
// schon gespielten und laufenden Spiele, und die übrigen offenen Gruppenspiele der Runde werden
// dahinter wieder fair geordnet. K.-o.-Spiele und andere Runden bleiben, wo sie sind.
export function zieheVor(spiele, spielId, gruppen) {
  const s = spiele.find((x) => x.id === spielId);
  const plaetze = spiele.flatMap((x, i) => (x.phase === 'gruppe' && rundeDes(x) === rundeDes(s) ? [i] : []));
  const runde = plaetze.map((i) => spiele[i]);
  const fest = runde.filter((x) => x.status !== 'offen');
  const k = (x, nr) => ({ spiel: x, gruppe: x.gruppe, nr, teams: [x.heim.team, x.gast.team] });
  let neu = !fest.length && gruppen ? startpaarung(runde.map(k), k(s, 0), gruppen) : null;
  if (!neu) {
    const rest = runde.filter((x) => x.status === 'offen' && x !== s);
    const vorn = [...fest, s].map(k); const hinten = rest.map(k);
    // Ausgangspunkte: bisherige Reihenfolge und neu aufgebaute; der bessere wird nachgebessert.
    const bisher = [...vorn, ...hinten]; const aufgebaut = ordne(hinten, vorn);
    neu = gleicheAus(planKosten(aufgebaut) < planKosten(bisher) ? aufgebaut : bisher, vorn.length);
  }
  const aus = [...spiele];
  plaetze.forEach((p, i) => { aus[p] = neu[i].spiel; });
  return aus;
}

// Startpaarung vorgeben: Die Fairnessmaße hängen nicht davon ab, welche Mannschaft einer Gruppe
// welche Rolle im Plan spielt. Ein bestmöglicher Plan wird deshalb so umbenannt, dass sein erstes
// Spiel die gewünschte Paarung ist – er bleibt genauso gut. Ausgangspläne: der bisherige und die
// beim Anlegen berechneten (Gruppen in alter Folge und mit der gewählten Gruppe vorn); bei gleich
// großen Gruppen dürfen zwei Gruppen auch ihre Rollen tauschen. Beginnt kein Plan mit der Gruppe,
// rückt das umbenannte Spiel nach vorn und der Rest wird nachgebessert.
// runde/wahl: Einträge { spiel, gruppe, teams }; liefert die neue Folge oder null.
function startpaarung(runde, wahl, gruppen) {
  const G = wahl.gruppe;
  const [a, b] = wahl.teams;
  const schluessel = (g, [x, y]) => `${g}|${[x, y].sort().join('|')}`;
  const objekt = new Map(runde.map((e) => [schluessel(e.gruppe, e.teams), e]));
  const alsFolge = (liste) => liste.map((x) => ({ gruppe: x.gruppe, teams: [x.heim.team, x.gast.team] }));
  const namen = Object.keys(gruppen);
  const plaene = [
    runde.map((e) => ({ gruppe: e.gruppe, teams: e.teams })),
    alsFolge(gruppenSpiele(gruppen)),
    ...(namen.length > 1 ? [alsFolge(gruppenSpiele(Object.fromEntries([G, ...namen.filter((g) => g !== G)].map((g) => [g, gruppen[g]]))))] : []),
  ];
  const kandidaten = [];
  for (const plan of plaene) {
    // Rollentausch: Die Gruppe des ersten Spiels und G tauschen ihre Mannschaften (gleich groß).
    const H = plan[0].gruppe;
    const tausch = new Map();
    let gruppeVon = (g) => g;
    if (H !== G && gruppen[H]?.length === gruppen[G]?.length) {
      gruppen[H].forEach((x, i) => { tausch.set(x, gruppen[G][i]); tausch.set(gruppen[G][i], x); });
      gruppeVon = (g) => (g === H ? G : g === G ? H : g);
    }
    const p = plan.map((e) => ({ gruppe: gruppeVon(e.gruppe), teams: e.teams.map((x) => tausch.get(x) ?? x) }));
    // Umbenennen in G: das erste Spiel von G wird zur gewählten Paarung (x→a, dann y→b).
    const i = p.findIndex((e) => e.gruppe === G);
    if (i < 0) continue;
    const [x, y] = p[i].teams;
    const tausche = (z, u, v) => (z === u ? v : z === v ? u : z);
    const y1 = tausche(y, x, a);
    const sigma = (z) => tausche(tausche(z, x, a), y1, b);
    const umbenannt = p.map((e) => (e.gruppe === G ? { ...e, teams: e.teams.map(sigma) } : e));
    const folge = [umbenannt[i], ...umbenannt.filter((_, j) => j !== i)].map((e) => objekt.get(schluessel(e.gruppe, e.teams)));
    if (folge.some((e) => !e) || new Set(folge).size !== runde.length) continue;
    kandidaten.push({ folge, verschoben: i > 0 });
  }
  if (!kandidaten.length) return null;
  const kosten = (f) => planKosten(f);
  const beste = kandidaten.reduce((m, c) => (kosten(c.folge) < kosten(m.folge) ? c : m));
  return beste.verschoben ? gleicheAus(beste.folge, 1) : beste.folge;
}

export function verschiebe(spiele, spielId, nachIndex) {
  const i = spiele.findIndex((s) => s.id === spielId);
  if (i < 0) return spiele;
  const neu = [...spiele];
  const [s] = neu.splice(i, 1);
  neu.splice(Math.max(0, Math.min(nachIndex, neu.length)), 0, s);
  return neu;
}
