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
