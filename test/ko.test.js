import { test } from 'node:test';
import assert from 'node:assert/strict';
import { koSpiele, loeseAuf, sieger, verlierer, konflikt, endplatzierung } from '../src/core/ko.js';
import { gruppenSpiele } from '../src/core/spielplan.js';

const nummer = (id) => Number(id.slice(1));
// 8 Teams, A = t1..t4, B = t5..t8; die kleinere Nummer gewinnt immer 1:0.
function achter(platzierungsspiele = true) {
  const gruppen = { A: ['t1', 't2', 't3', 't4'], B: ['t5', 't6', 't7', 't8'] };
  const t = { modus: 'gruppen-ko', gruppenAnzahl: 2, finale: false, platzierungsspiele, gruppen, los: {}, spiele: gruppenSpiele(gruppen) };
  t.spiele = [...t.spiele, ...koSpiele(t)];
  return t;
}
const beende = (t, s, tore, siebenmeter = null) => {
  s.heimTeam = loeseAuf(t, s.heim); s.gastTeam = loeseAuf(t, s.gast);
  s.tore = tore; s.siebenmeter = siebenmeter; s.status = 'beendet';
};
const spieleGruppen = (t) => { for (const s of t.spiele.filter((x) => x.phase === 'gruppe')) beende(t, s, nummer(s.heim.team) < nummer(s.gast.team) ? [1, 0] : [0, 1]); };
const ko = (t) => t.spiele.filter((s) => s.phase !== 'gruppe');

test('8 Teams, 2 Gruppen, Platzierung: p7, p5, hf, hf, p3, finale – 18 Spiele', () => {
  const t = achter();
  assert.deepEqual(ko(t).map((s) => s.phase), ['p7', 'p5', 'hf', 'hf', 'p3', 'finale']);
  assert.deepEqual(ko(t).map((s) => s.id), ['k1', 'k2', 'k3', 'k4', 'k5', 'k6']);
  assert.equal(t.spiele.length, 18);
  const [p7, p5, hf1, hf2, p3, f] = ko(t);
  assert.deepEqual([p7.heim, p7.gast], [{ gruppe: 'A', rang: 4 }, { gruppe: 'B', rang: 4 }]);
  assert.deepEqual([p5.heim, p5.gast], [{ gruppe: 'A', rang: 3 }, { gruppe: 'B', rang: 3 }]);
  assert.deepEqual([hf1.heim, hf1.gast], [{ gruppe: 'A', rang: 1 }, { gruppe: 'B', rang: 2 }]);
  assert.deepEqual([hf2.heim, hf2.gast], [{ gruppe: 'B', rang: 1 }, { gruppe: 'A', rang: 2 }]);
  assert.deepEqual([p3.heim, p3.gast], [{ verlierer: hf1.id }, { verlierer: hf2.id }]);
  assert.deepEqual([f.heim, f.gast], [{ sieger: hf1.id }, { sieger: hf2.id }]);
  for (const s of ko(t)) { assert.equal(s.platz, 1); assert.equal(s.status, 'offen'); assert.equal(s.gruppe, null); }
});

test('ohne Platzierungsspiele: 4 K.-o.-Spiele; Liga mit Finale; 4 Gruppen mit Viertelfinale', () => {
  assert.equal(ko(achter(false)).length, 4);
  const liga = koSpiele({ modus: 'liga', gruppenAnzahl: 1, finale: true, gruppen: { A: ['a', 'b', 'c'] } });
  assert.deepEqual(liga.map((s) => [s.phase, s.heim, s.gast]), [['finale', { gruppe: 'A', rang: 1 }, { gruppe: 'A', rang: 2 }]]);
  assert.deepEqual(koSpiele({ modus: 'liga', gruppenAnzahl: 1, finale: false, gruppen: { A: ['a', 'b'] } }), []);
  const vier = koSpiele({ modus: 'gruppen-ko', gruppenAnzahl: 4, platzierungsspiele: true, gruppen: { A: [1, 2], B: [3, 4], C: [5, 6], D: [7, 8] } });
  assert.deepEqual(vier.map((s) => s.phase), ['vf', 'vf', 'vf', 'vf', 'hf', 'hf', 'p3', 'finale']);
  assert.deepEqual(vier[4].heim, { sieger: 'k1' }); assert.deepEqual(vier[4].gast, { sieger: 'k3' });
});

test('Platzhalter lösen erst nach fertiger Gruppe auf', () => {
  const t = achter();
  const hf1 = ko(t)[2];
  assert.equal(loeseAuf(t, hf1.heim), null);
  spieleGruppen(t);
  assert.equal(loeseAuf(t, hf1.heim), 't1');
  assert.equal(loeseAuf(t, hf1.gast), 't6');
  assert.equal(loeseAuf(t, { team: 'x' }), 'x');
});

test('Sieger: Tore, sonst Siebenmeter, sonst offen', () => {
  const s = { heimTeam: 'a', gastTeam: 'b', tore: [2, 2], siebenmeter: [4, 3], status: 'beendet' };
  assert.equal(sieger(s), 'a'); assert.equal(verlierer(s), 'b');
  assert.equal(sieger({ ...s, siebenmeter: null }), null);
  assert.equal(sieger({ ...s, tore: [0, 1], siebenmeter: null }), 'b');
  assert.equal(sieger({ ...s, status: 'laeuft' }), null);
});

test('Korrektur nach Anpfiff: feste Paarung bleibt, Spiel meldet Konflikt', () => {
  const t = achter();
  spieleGruppen(t);
  const hf1 = ko(t)[2];
  hf1.heimTeam = loeseAuf(t, hf1.heim); hf1.gastTeam = loeseAuf(t, hf1.gast); hf1.status = 'laeuft';
  assert.equal(konflikt(t, hf1), false);
  // t2 schlägt nachträglich t1 hoch → Gruppe A ändert sich
  const g = t.spiele.find((s) => s.phase === 'gruppe' && s.heim.team === 't1' && s.gast.team === 't2' || s.heim.team === 't2' && s.gast.team === 't1');
  g.tore = g.heim.team === 't2' ? [9, 0] : [0, 9];
  assert.equal(hf1.heimTeam, 't1');
  assert.equal(konflikt(t, hf1), true);
});

test('Endplatzierung komplettes 8er-Turnier: Ränge 1–8 eindeutig', () => {
  const t = achter();
  spieleGruppen(t);
  for (const s of ko(t)) beende(t, s, [1, 0]);
  const e = endplatzierung(t);
  assert.deepEqual(e.map((x) => x.rang), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(new Set(e.map((x) => x.teamId)).size, 8);
  assert.equal(e[0].teamId, 't1'); // HF1 t1–t6 → t1, HF2 t5–t2 → t5, Finale t1–t5 → t1
  assert.equal(e[1].teamId, 't5');
  assert.deepEqual(e.slice(4).map((x) => x.teamId), ['t3', 't7', 't4', 't8']);
});

test('Endplatzierung ohne Platzierungsspiele: Gleichrangige teilen sich den Platz', () => {
  const t = achter(false);
  spieleGruppen(t);
  for (const s of ko(t)) beende(t, s, [1, 0]);
  assert.deepEqual(endplatzierung(t).map((x) => x.rang), [1, 2, 3, 4, 5, 5, 7, 7]);
});
