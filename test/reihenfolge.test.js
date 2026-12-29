// „Als Nächstes“: ein offenes Gruppenspiel vorziehen, die übrigen offenen Spiele danach fair neu ordnen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neuesTurnier, setzeErgebnis, anpfiff, alsNaechstes } from '../src/core/turnier.js';
import { planMasse } from '../src/core/spielplan.js';
import { speichere, ladeAlle } from '../src/core/speicher.js';
import { neueSeite } from './helfer-ui.js';

const namen = (n) => Array.from({ length: n }, (_, i) => `Verein ${i + 1}`);
const turnier = (n = 8, extra = {}) => neuesTurnier({ name: 'Cup', datum: '2027-01-10', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: namen(n), zufall: () => 0.3, ...extra });
const ids = (t) => t.spiele.map((s) => s.id);
const folge = (spiele) => spiele.filter((s) => s.phase === 'gruppe').map((s) => ({ teams: [s.heim.team, s.gast.team] }));

test('vorgezogenes Spiel steht an erster Stelle, die übrigen bleiben vollständig', () => {
  const t = turnier();
  const gruppe = t.spiele.filter((s) => s.phase === 'gruppe');
  const wahl = gruppe[7].id;
  const neu = alsNaechstes(t, wahl);
  assert.equal(neu.spiele[0].id, wahl);
  assert.deepEqual([...ids(neu)].sort(), [...ids(t)].sort());
  // K.-o.-Spiele bleiben hinten an ihrem Platz
  assert.deepEqual(ids(neu).slice(gruppe.length), ids(t).slice(gruppe.length));
  // das alte Turnier bleibt unverändert
  assert.equal(t.spiele[7].id, wahl);
});

test('gespielte und laufende Spiele bleiben vorn, das gewählte folgt direkt danach', () => {
  let t = turnier();
  t = setzeErgebnis(t, t.spiele[0].id, [1, 0]);
  t = anpfiff(t, t.spiele[1].id, 0);
  const wahl = t.spiele[9].id;
  const neu = alsNaechstes(t, wahl);
  assert.deepEqual(ids(neu).slice(0, 3), [t.spiele[0].id, t.spiele[1].id, wahl]);
});

test('Startpaarung vor Rundenbeginn: der Plan bleibt so gut wie beim Anlegen', () => {
  const masse = (spiele) => { const m = planMasse(folge(spiele)); return [m.grt, m.gpdi, m.rdi]; };
  for (const [n, extra] of [[5, { modus: 'liga' }], [6, { modus: 'liga' }], [8, {}], [9, {}], [10, {}], [12, { gruppenAnzahl: 4 }]]) {
    const t = turnier(n, extra);
    const anzahl = t.spiele.filter((s) => s.phase === 'gruppe').length;
    for (const i of [1, 2, 3, Math.floor(anzahl / 2), anzahl - 1]) {
      const neu = alsNaechstes(t, t.spiele[i].id);
      assert.equal(neu.spiele[0].id, t.spiele[i].id);
      assert.deepEqual(masse(neu.spiele), masse(t.spiele), `${n} Mannschaften, Spiel ${i + 1} als Startpaarung`);
    }
  }
});

test('nach gespielten Spielen ist der Rest wieder fair: keine Mannschaft zweimal hintereinander', () => {
  for (const n of [5, 8, 10]) {
    let t = turnier(n, n <= 6 ? { modus: 'liga' } : {});
    t = setzeErgebnis(t, t.spiele[0].id, [1, 0]);
    // nur Spiele ohne die Mannschaften des ersten – sonst spielt eine zwangsläufig zweimal hintereinander
    const erste = [t.spiele[0].heim.team, t.spiele[0].gast.team];
    const frei = t.spiele.filter((s) => s.phase === 'gruppe' && s.status === 'offen' && !erste.includes(s.heim.team) && !erste.includes(s.gast.team));
    for (const wahl of [frei[1], frei[Math.floor(frei.length / 2)], frei[frei.length - 1]]) {
      const neu = alsNaechstes(t, wahl.id);
      assert.equal(neu.spiele[1].id, wahl.id);
      assert.ok(planMasse(folge(neu.spiele)).grt >= 1, `${n} Mannschaften, ${wahl.id} vorgezogen`);
    }
  }
});

test('nur offene Gruppenspiele lassen sich vorziehen', () => {
  let t = turnier();
  t = setzeErgebnis(t, t.spiele[0].id, [1, 0]);
  assert.throws(() => alsNaechstes(t, t.spiele[0].id), /offene/);
  const hf = t.spiele.find((s) => s.phase === 'hf');
  assert.throws(() => alsNaechstes(t, hf.id), /offene/);
});

test('in einer zweiten Runde wird nur innerhalb dieser Runde umgestellt', async () => {
  const { neueRunde } = await import('../src/core/turnier.js');
  let t = turnier(4, { modus: 'liga' });
  for (const s of t.spiele) t = setzeErgebnis(t, s.id, [1, 0]);
  t = neueRunde(t, { spielzeitSek: 300, pauseSek: 60, start: '11:00' }, () => 0.5);
  const runde1 = ids(t).slice(0, 6);
  const wahl = t.spiele[10].id;
  const neu = alsNaechstes(t, wahl);
  assert.deepEqual(ids(neu).slice(0, 6), runde1);
  assert.equal(neu.spiele[6].id, wahl);
});

test('Oberfläche: „Als Nächstes“ zieht das Spiel nach vorn', () => {
  const t = turnier();
  const s = neueSeite();
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}`);
  // das erste offene Spiel braucht den Knopf nicht
  assert.equal(s.$(`[data-spiel="${t.spiele[0].id}"] [data-aktion="vor"]`), null);
  const wahl = t.spiele[5].id;
  s.klick(s.$(`[data-spiel="${wahl}"] [data-aktion="vor"]`));
  assert.equal(ladeAlle(s.storage)[0].spiele[0].id, wahl);
  assert.match(s.$(`[data-spiel="${wahl}"]`).textContent, /10:00/);
  // K.-o.-Spiele haben keinen solchen Knopf
  const hf = t.spiele.find((x) => x.phase === 'hf');
  assert.equal(s.$(`[data-spiel="${hf.id}"] [data-aktion="vor"]`), null);
});
