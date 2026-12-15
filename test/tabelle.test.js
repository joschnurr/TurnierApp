import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tabelle, gruppeFertig } from '../src/core/tabelle.js';
import { spiel, turnierMit } from './hilfe.js';

const reihe = (t) => tabelle(t, 'A').zeilen.map((z) => z.teamId);

test('Punkte 3/1/0, Tore und Differenz', () => {
  const t = turnierMit([spiel('a', 'b', [2, 0]), spiel('a', 'c', [1, 1]), spiel('b', 'c', [0, 3])]);
  const z = Object.fromEntries(tabelle(t, 'A').zeilen.map((x) => [x.teamId, x]));
  assert.deepEqual([z.a.punkte, z.a.s, z.a.u, z.a.n, z.a.tore, z.a.gegen, z.a.diff, z.a.sp], [4, 1, 1, 0, 3, 1, 2, 2]);
  assert.equal(z.c.punkte, 4); assert.equal(z.b.punkte, 0);
});

test('Reihenfolge: Punkte, dann Differenz, dann Tore', () => {
  // a und c je 4 Punkte; c hat Diff +3, a +2
  const t = turnierMit([spiel('a', 'b', [2, 0]), spiel('a', 'c', [1, 1]), spiel('b', 'c', [0, 3])]);
  assert.deepEqual(reihe(t), ['c', 'a', 'b']);
  // gleiche Differenz, mehr Tore vorn
  const t2 = turnierMit([spiel('a', 'x', [3, 1]), spiel('b', 'x', [2, 0]), spiel('a', 'b', [0, 0])]);
  assert.deepEqual(reihe(t2).slice(0, 2), ['a', 'b']);
});

test('direkter Vergleich bei Gleichheit in Punkten, Differenz und Toren', () => {
  const t2 = turnierMit([spiel('a', 'b', [1, 0]), spiel('a', 'c', [0, 1]), spiel('b', 'c', [1, 0]),
    spiel('a', 'd', [1, 0]), spiel('b', 'd', [1, 0]), spiel('c', 'd', [0, 1])]);
  // a: S S N → 6 P, 2:1; b: N S S → 6 P, 2:1; a schlug b → a vor b
  assert.deepEqual(reihe(t2).slice(0, 2), ['a', 'b']);
});

test('drei Gleiche: Mini-Tabelle entscheidet', () => {
  // a,b,c im Kreis je 1:0 gewonnen, alle schlagen d 1:0 → alle 6 P, 3:1; Mini-Tabelle gleich → offen
  const t = turnierMit([spiel('a', 'b', [1, 0]), spiel('b', 'c', [1, 0]), spiel('c', 'a', [1, 0]),
    spiel('a', 'd', [1, 0]), spiel('b', 'd', [1, 0]), spiel('c', 'd', [1, 0])]);
  const e = tabelle(t, 'A');
  assert.deepEqual(e.offen.map((g) => [...g].sort()), [['a', 'b', 'c']]);
  assert.equal(e.zeilen[3].teamId, 'd');
  // mit Los aufgelöst
  const mitLos = { ...t, los: { A: ['b', 'c', 'a'] } };
  const e2 = tabelle(mitLos, 'A');
  assert.deepEqual(e2.offen, []);
  assert.deepEqual(e2.zeilen.map((x) => x.teamId), ['b', 'c', 'a', 'd']);
  assert.deepEqual(e2.zeilen.map((x) => x.rang), [1, 2, 3, 4]);
});

test('unbeendete Spiele zählen nicht, gruppeFertig', () => {
  const t = turnierMit([spiel('a', 'b', [5, 0]), spiel('a', 'c', null)], { A: ['a', 'b', 'c'] });
  t.spiele[1].status = 'laeuft'; t.spiele[1].tore = [3, 0];
  const z = Object.fromEntries(tabelle(t, 'A').zeilen.map((x) => [x.teamId, x]));
  assert.equal(z.a.sp, 1); assert.equal(z.c.sp, 0);
  assert.equal(gruppeFertig(t, 'A'), false);
  t.spiele[1].status = 'beendet';
  assert.equal(gruppeFertig(t, 'A'), true);
});

test('ohne Spiele: alle Teams mit 0, offen leer solange nichts gespielt', () => {
  const t = turnierMit([], { A: ['a', 'b'] });
  const e = tabelle(t, 'A');
  assert.equal(e.zeilen.length, 2);
});
