import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neuesTurnier, pruefeEinstellungen, anpfiff, pause, tor, abpfiff, setzeErgebnis, setzeLos, dupliziere } from '../src/core/turnier.js';
import { restMs } from '../src/core/uhr.js';
import { tabelle } from '../src/core/tabelle.js';
import { speichere, ladeAlle } from '../src/core/speicher.js';
import { fakeStorage } from './hilfe.js';

const namen = (n) => Array.from({ length: n }, (_, i) => `Team ${i + 1}`);
const basis = (extra = {}) => ({ name: 'Hallencup', datum: '2027-01-10', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: namen(8), zufall: () => 0.42, ...extra });

test('8 Teams: Standard Gruppen + K.-o., 2 Gruppen, Platzierungsspiele, 18 Spiele', () => {
  const t = neuesTurnier(basis());
  assert.equal(t.formatVersion, 1);
  assert.equal(t.modus, 'gruppen-ko'); assert.equal(t.gruppenAnzahl, 2); assert.equal(t.platzierungsspiele, true);
  assert.equal(t.teams.length, 8); assert.equal(t.spiele.length, 18);
  assert.equal(t.uhr, null); assert.ok(t.id);
  assert.deepEqual(t.teams.map((x) => x.name), namen(8));
});

test('Liga mit 5 Teams: 10 Spiele, mit Finale 11', () => {
  assert.equal(neuesTurnier(basis({ teamNamen: namen(5), modus: 'liga' })).spiele.length, 10);
  assert.equal(neuesTurnier(basis({ teamNamen: namen(5), modus: 'liga', finale: true })).spiele.length, 11);
});

test('Gruppen von Hand: Zuordnung per Namen wird übernommen', () => {
  const t = neuesTurnier(basis({ gruppenVonHand: { A: namen(8).slice(0, 4), B: namen(8).slice(4) } }));
  const name = (id) => t.teams.find((x) => x.id === id).name;
  assert.deepEqual(t.gruppen.A.map(name), namen(8).slice(0, 4));
});

test('Prüfung: zu wenige, leere und doppelte Namen, unpassende Gruppen', () => {
  assert.match(pruefeEinstellungen(basis({ teamNamen: namen(2) })).join(), /mindestens 3/);
  assert.match(pruefeEinstellungen(basis({ teamNamen: [...namen(3), '  '] })).join(), /leer/);
  assert.match(pruefeEinstellungen(basis({ teamNamen: ['FC A', 'fc a ', 'B'] })).join(), /FC A.*doppelt/);
  assert.match(pruefeEinstellungen(basis({ teamNamen: namen(6), gruppenAnzahl: 4 })).join(), /Gruppe/);
  assert.match(pruefeEinstellungen(basis({ spielzeitSek: 0 })).join(), /Spielzeit/);
  assert.match(pruefeEinstellungen(basis({ teamNamen: namen(4), modus: 'gruppen-ko' })).join(), /ab 5 Mannschaften/);
  assert.deepEqual(pruefeEinstellungen(basis()), []);
  assert.throws(() => neuesTurnier(basis({ teamNamen: namen(17) })), /höchstens 16/);
});

test('Spielablauf: Anpfiff, Tore, Pause, Neuladen, Abpfiff → Tabelle', () => {
  let t = neuesTurnier(basis());
  const s1 = t.spiele[0];
  t = anpfiff(t, s1.id, 0);
  t = tor(t, s1.id, 'heim', 1); t = tor(t, s1.id, 'heim', 1); t = tor(t, s1.id, 'gast', 1);
  t = tor(t, s1.id, 'gast', -1); t = tor(t, s1.id, 'gast', -1);
  t = pause(t, 100_000);
  const st = fakeStorage();
  speichere(st, t);
  const geladen = ladeAlle(st)[0];
  assert.equal(restMs(geladen.uhr, 999_999), 320_000);
  t = anpfiff(geladen, s1.id, 200_000);
  assert.equal(restMs(t.uhr, 210_000), 310_000);
  t = abpfiff(t, s1.id);
  const s = t.spiele[0];
  assert.deepEqual(s.tore, [2, 0]); assert.equal(s.status, 'beendet'); assert.equal(t.uhr, null);
  const z = tabelle(t, s.gruppe).zeilen.find((x) => x.teamId === s.heimTeam);
  assert.equal(z.punkte, 3);
});

test('Anpfiff eines zweiten Spiels, solange eines läuft, wird abgelehnt; K.-o. erst mit fester Paarung', () => {
  let t = neuesTurnier(basis());
  t = anpfiff(t, t.spiele[0].id, 0);
  assert.throws(() => anpfiff(t, t.spiele[1].id, 1), /läuft noch/);
  const ko = t.spiele.find((s) => s.phase === 'hf');
  assert.throws(() => anpfiff(neuesTurnier(basis()), ko.id, 0), /steht noch nicht fest/);
});

test('K.-o.-Unentschieden verlangt Siebenmeter', () => {
  let t = neuesTurnier(basis());
  // die kleinere Team-Nummer gewinnt → eindeutige Tabellen ohne Losentscheid
  const nr = (id) => Number(id.slice(1));
  for (const s of t.spiele.filter((x) => x.phase === 'gruppe')) t = setzeErgebnis(t, s.id, nr(s.heim.team) < nr(s.gast.team) ? [1, 0] : [0, 1]);
  const hf = t.spiele.find((s) => s.phase === 'hf');
  t = anpfiff(t, hf.id, 0);
  assert.throws(() => abpfiff(t, hf.id), /Siebenmeter/);
  t = abpfiff(t, hf.id, [5, 4]);
  assert.deepEqual(t.spiele.find((s) => s.id === hf.id).siebenmeter, [5, 4]);
});

test('setzeLos, dupliziere ohne Ergebnisse', () => {
  let t = neuesTurnier(basis());
  t = setzeLos(t, 'A', [...t.gruppen.A].reverse());
  assert.deepEqual(t.los.A, [...t.gruppen.A].reverse());
  t = setzeErgebnis(t, t.spiele[0].id, [3, 3]);
  const d = dupliziere(t, 'Hallencup 2028');
  assert.notEqual(d.id, t.id); assert.equal(d.name, 'Hallencup 2028');
  assert.equal(d.teams.length, 8);
  assert.ok(d.spiele.every((s) => s.status === 'offen' && s.tore === null));
  assert.deepEqual(d.los, {});
});
