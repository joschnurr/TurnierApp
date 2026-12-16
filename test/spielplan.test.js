import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teileGruppen, jederGegenJeden, gruppenSpiele, anstosszeiten, verschiebe } from '../src/core/spielplan.js';

const teams = (n) => Array.from({ length: n }, (_, i) => `t${i + 1}`);
const paarSchluessel = ([a, b]) => [a, b].sort().join('-');
const spieleJeTeam = (paare) => paare.flat().reduce((m, t) => m.set(t, (m.get(t) ?? 0) + 1), new Map());

test('jederGegenJeden: 4 Teams → 6 Paarungen, jedes Paar einmal', () => {
  const p = jederGegenJeden(teams(4));
  assert.equal(p.length, 6);
  assert.equal(new Set(p.map(paarSchluessel)).size, 6);
});

test('jederGegenJeden: ungerade Zahl → spielfrei statt Phantomspiel', () => {
  const p5 = jederGegenJeden(teams(5));
  assert.equal(p5.length, 10);
  assert.ok(p5.flat().every((t) => typeof t === 'string'));
  assert.deepEqual([...spieleJeTeam(p5).values()], [4, 4, 4, 4, 4]);
  assert.equal(jederGegenJeden(teams(7)).length, 21);
});

test('teileGruppen: gleichmäßig, jedes Team genau einmal', () => {
  const g = teileGruppen(teams(8), 2, () => 0.5);
  assert.deepEqual(Object.keys(g), ['A', 'B']);
  assert.equal(g.A.length, 4); assert.equal(g.B.length, 4);
  const g7 = teileGruppen(teams(7), 2, () => 0.3);
  assert.deepEqual([g7.A.length, g7.B.length].sort(), [3, 4]);
  assert.deepEqual([...g7.A, ...g7.B].sort(), teams(7).sort());
  assert.deepEqual(Object.keys(teileGruppen(teams(8), 4)), ['A', 'B', 'C', 'D']);
});

test('gruppenSpiele: 2×4 → 12 Spiele, nie zweimal direkt hintereinander', () => {
  const s = gruppenSpiele({ A: teams(4), B: ['b1', 'b2', 'b3', 'b4'] });
  assert.equal(s.length, 12);
  assert.deepEqual(s.map((x) => x.id), Array.from({ length: 12 }, (_, i) => `g${i + 1}`));
  for (const x of s) {
    assert.equal(x.phase, 'gruppe'); assert.equal(x.platz, 1); assert.equal(x.status, 'offen');
    assert.equal(x.tore, null); assert.ok(x.heim.team && x.gast.team);
  }
  for (let i = 1; i < s.length; i++) {
    const vorher = [s[i - 1].heim.team, s[i - 1].gast.team];
    assert.ok(!vorher.includes(s[i].heim.team) && !vorher.includes(s[i].gast.team), `Spiel ${i + 1}`);
  }
});

test('gruppenSpiele: eine Gruppe mit 4 – so wenig Doppelte wie möglich, alle Paarungen', () => {
  const s = gruppenSpiele({ A: teams(4) });
  assert.equal(s.length, 6);
  assert.equal(new Set(s.map((x) => paarSchluessel([x.heim.team, x.gast.team]))).size, 6);
});

test('anstosszeiten: Start + Spielzeit + Pause', () => {
  const spiele = gruppenSpiele({ A: teams(4) });
  const z = anstosszeiten({ start: '10:00', spielzeitSek: 420, pauseSek: 120, spiele });
  assert.equal(z.get('g1'), '10:00');
  assert.equal(z.get('g3'), '10:18');
});

test('verschiebe ändert nur die Reihenfolge', () => {
  const s = gruppenSpiele({ A: teams(4) });
  const n = verschiebe(s, 'g5', 0);
  assert.equal(n[0].id, 'g5');
  assert.deepEqual(n.map((x) => x.id).sort(), s.map((x) => x.id).sort());
});

// Pausen je Mannschaft (in Spielen) aus einer Spielfolge
const pausenVon = (spiele) => {
  const pos = new Map();
  spiele.forEach((s, i) => { for (const t of [s.heim.team, s.gast.team]) pos.set(t, [...(pos.get(t) ?? []), i]); });
  return [...pos.values()].map((p) => p.slice(1).map((x, i) => x - p[i] - 1));
};
const gr = (n, p) => Array.from({ length: n }, (_, i) => `${p}${i + 1}`);

test('4 Mannschaften: so wenig Spiele direkt hintereinander wie möglich (2), keine Mannschaft doppelt betroffen', () => {
  const p = pausenVon(gruppenSpiele({ A: gr(4, 't') }));
  assert.equal(p.flat().filter((g) => g === 0).length, 2);
  assert.ok(p.every((x) => x.filter((g) => g === 0).length <= 1));
});

test('gleichmäßige Pausen: keine Doppelspiele, je Mannschaft höchstens 2–3 Spiele Unterschied', () => {
  for (const [name, gruppen, spreizung] of [
    ['5 Liga', { A: gr(5, 't') }, 1], ['6 Liga', { A: gr(6, 't') }, 2], ['8 Liga', { A: gr(8, 't') }, 3],
    ['2x3', { A: gr(3, 'a'), B: gr(3, 'b') }, 2], ['2x4', { A: gr(4, 'a'), B: gr(4, 'b') }, 2],
    ['4x4', { A: gr(4, 'a'), B: gr(4, 'b'), C: gr(4, 'c'), D: gr(4, 'd') }, 2],
  ]) {
    const p = pausenVon(gruppenSpiele(gruppen));
    assert.ok(p.flat().every((g) => g > 0), `${name}: Doppelspiel`);
    for (const x of p) assert.ok(Math.max(...x) - Math.min(...x) <= spreizung, `${name}: ${x}`);
  }
});

test('2 Gruppen à 4: jede Mannschaft pausiert 2 bis 4 Spiele', () => {
  const p = pausenVon(gruppenSpiele({ A: gr(4, 'a'), B: gr(4, 'b') })).flat();
  assert.ok(Math.min(...p) >= 2 && Math.max(...p) <= 4, String(p));
});

test('Spielplan ist reproduzierbar (gleiche Eingabe, gleiche Folge)', () => {
  const a = gruppenSpiele({ A: gr(6, 't') }).map((s) => `${s.heim.team}-${s.gast.team}`);
  const b = gruppenSpiele({ A: gr(6, 't') }).map((s) => `${s.heim.team}-${s.gast.team}`);
  assert.deepEqual(a, b);
});

// Fairness nach Suksompong (Oper. Res. Letters 2016): die Bestwerte für jeder gegen jeden auf einem Platz.
//  n ungerade (2k+1): Mindestpause k-1, Spielzahl-Abstand 1, Pausen-Unterschied der Gegner 1 – alles zugleich möglich.
//  n gerade (2k):     Mindestpause k-2, Spielzahl-Abstand 1, Pausen-Unterschied 2 (1 bei n = 4; mehr geht nicht zugleich).
import { planMasse } from '../src/core/spielplan.js';
const masseVon = (spiele) => planMasse(spiele.map((s) => ({ teams: [s.heim.team, s.gast.team] })));

test('jeder gegen jeden: Bestwerte aus der Literatur für 3 bis 16 Mannschaften', () => {
  for (let n = 3; n <= 16; n++) {
    const m = masseVon(gruppenSpiele({ A: gr(n, 't') }));
    const k = Math.floor(n / 2);
    const soll = n % 2 ? { grt: Math.max(0, k - 1), gpdi: 1, rdi: 1 } : { grt: k - 2, gpdi: 1, rdi: n === 4 ? 1 : 2 };
    assert.deepEqual({ grt: m.grt, gpdi: m.gpdi, rdi: m.rdi }, soll, `n=${n}`);
  }
});

test('Gruppen: keine Doppelspiele, Spielzahl-Abstand höchstens 2, Gegner ähnlich ausgeruht', () => {
  for (const [name, gruppen, grtMin] of [
    ['2x3', { A: gr(3, 'a'), B: gr(3, 'b') }, 1], ['2x4', { A: gr(4, 'a'), B: gr(4, 'b') }, 2],
    ['2x5', { A: gr(5, 'a'), B: gr(5, 'b') }, 3], ['4x3', { A: gr(3, 'a'), B: gr(3, 'b'), C: gr(3, 'c'), D: gr(3, 'd') }, 3],
    ['4x4', { A: gr(4, 'a'), B: gr(4, 'b'), C: gr(4, 'c'), D: gr(4, 'd') }, 5],
  ]) {
    const m = masseVon(gruppenSpiele(gruppen));
    assert.ok(m.grt >= grtMin, `${name}: Mindestpause ${m.grt}`);
    assert.ok(m.gpdi <= 2, `${name}: Spielzahl-Abstand ${m.gpdi}`);
    // Dreiergruppe: eine Mannschaft spielt das erste und das letzte Gruppenspiel; ihr Gegner im
    // letzten Spiel hat zwangsläufig eine um (Mindestpause + 1) kürzere Pause – nachgerechnet.
    const dreier = Object.values(gruppen).some((g) => g.length === 3);
    assert.ok(m.rdi <= (dreier ? m.grt + 1 : 2), `${name}: Pausen-Unterschied ${m.rdi}`);
  }
});
