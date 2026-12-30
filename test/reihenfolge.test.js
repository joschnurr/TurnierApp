// „Als Nächstes“: ein offenes Gruppenspiel vorziehen, die übrigen offenen Spiele danach fair neu ordnen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neuesTurnier, setzeErgebnis, anpfiff, alsNaechstes, setzeStartpaarung, mischeRunde } from '../src/core/turnier.js';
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

const liga4 = () => neuesTurnier({ name: 'Tag', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: ['', '', '', ''], teamFarben: ['orange', 'gruen', 'blau', 'hellblau'], modus: 'liga' });
const tid = (t, name) => t.teams.find((x) => x.name === name).id;

test('Startpaarung mit Heim und Gast wählen, der Rest bleibt fair', () => {
  for (const [h, g] of [['Orange', 'Grün'], ['Grün', 'Orange'], ['Blau', 'Hellblau'], ['Hellblau', 'Orange']]) {
    const t = liga4();
    const neu = setzeStartpaarung(t, tid(t, h), tid(t, g));
    assert.deepEqual([neu.spiele[0].heim.team, neu.spiele[0].gast.team], [tid(t, h), tid(t, g)]);
    const m = (x) => { const r = planMasse(folge(x.spiele)); return [r.grt, r.gpdi, r.rdi]; };
    assert.deepEqual(m(neu), m(t));
    assert.equal(new Set(neu.spiele.map((x) => x.id)).size, 6);
  }
});

test('Startpaarung: nur vor dem ersten Anpfiff der Runde und nur innerhalb einer Gruppe', () => {
  const t = liga4();
  assert.throws(() => setzeStartpaarung(t, tid(t, 'Orange'), tid(t, 'Orange')), /zwei/);
  const gestartet = anpfiff(t, t.spiele[2].id, 0);
  assert.throws(() => setzeStartpaarung(gestartet, tid(t, 'Orange'), tid(t, 'Grün')), /angepfiffen/);
  const g = turnier(8);
  const [a] = g.gruppen.A; const [b] = g.gruppen.B;
  assert.throws(() => setzeStartpaarung(g, a, b), /Gruppe/);
});

test('Oberfläche: Startpaarung oben im Spielplan wählen', () => {
  const t = liga4();
  const s = neueSeite();
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}`);
  const [heim, gast] = s.$$('.startpaarung select');
  assert.equal(heim.value, t.spiele[0].heim.team);
  s.tippe(heim, tid(t, 'Orange'));
  // Gast-Auswahl ohne die Heim-Mannschaft
  assert.ok(![...s.$$('.startpaarung select')[1].options].some((o) => o.value === tid(t, 'Orange')));
  s.tippe(s.$$('.startpaarung select')[1], tid(t, 'Grün'));
  s.klick('[data-aktion="startpaarung"]');
  const g = ladeAlle(s.storage)[0];
  assert.deepEqual([g.spiele[0].heim.team, g.spiele[0].gast.team], [tid(t, 'Orange'), tid(t, 'Grün')]);
  assert.match(s.$('.spiel').textContent, /10:00.*Orange.*Grün/);
  // nach dem ersten Anpfiff verschwindet die Auswahl
  speichere(s.storage, anpfiff(g, g.spiele[0].id, 0));
  s.app.navigiere(`#/t/${t.id}/tabellen`); s.app.navigiere(`#/t/${t.id}`);
  assert.equal(s.$('.startpaarung'), null);
});

// fester Zufall für reproduzierbare Tests
const zufallVon = (saat) => { let a = saat; return () => { a = (a * 9301 + 49297) % 233280; return a / 233280; }; };
const paarFolge = (t, runde = 1) => t.spiele.filter((x) => x.phase === 'gruppe' && (x.runde ?? 1) === runde).map((x) => [x.heim.team, x.gast.team].sort().join('-'));

test('Neu mischen: andere Reihenfolge, gleiche Paarungen insgesamt, gleich fair', () => {
  for (const [n, extra] of [[4, { modus: 'liga' }], [5, { modus: 'liga' }], [8, {}], [12, { gruppenAnzahl: 4 }]]) {
    const t = turnier(n, extra);
    for (const saat of [1, 7, 42]) {
      const neu = mischeRunde(t, zufallVon(saat));
      assert.notDeepEqual(paarFolge(neu), paarFolge(t), `${n} Mannschaften, Saat ${saat}`);
      assert.deepEqual([...paarFolge(neu)].sort(), [...paarFolge(t)].sort());
      const m = (x) => { const r = planMasse(folge(x.spiele)); return [r.grt, r.gpdi, r.rdi]; };
      assert.deepEqual(m(neu), m(t));
      assert.deepEqual(ids(neu), ids(t));
      // Gruppen bleiben, wie sie sind
      for (const s of neu.spiele.filter((x) => x.phase === 'gruppe')) assert.ok(t.gruppen[s.gruppe].includes(s.heim.team) && t.gruppen[s.gruppe].includes(s.gast.team));
    }
    // altes Turnier unverändert
    assert.deepEqual(paarFolge(t), paarFolge(turnier(n, extra)));
  }
});

test('Neu mischen nur vor dem ersten Anpfiff der Runde', () => {
  const t = liga4();
  assert.throws(() => mischeRunde(anpfiff(t, t.spiele[0].id, 0), zufallVon(3)), /angepfiffen/);
});

test('Oberfläche: „Neu mischen“ neben der Startpaarung', () => {
  const t = liga4();
  const s = neueSeite();
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}`);
  s.klick('[data-aktion="mischen"]');
  const g = ladeAlle(s.storage)[0];
  assert.notDeepEqual(paarFolge(g), paarFolge(t));
  // Auswahl zeigt die neue erste Paarung
  assert.equal(s.$$('.startpaarung select')[0].value, g.spiele[0].heim.team);
});
