import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueUhr, starte, pausiere, restMs, abgelaufen, faelligeSignale } from '../src/core/uhr.js';

test('Restzeit läuft ab Start und steht in der Pause', () => {
  let u = starte(neueUhr('g1', 420_000), 0);
  assert.equal(restMs(u, 61_000), 359_000);
  u = pausiere(u, 61_000);
  assert.equal(restMs(u, 500_000), 359_000);
  u = starte(u, 500_000);
  assert.equal(restMs(u, 510_000), 349_000);
});

test('starte und pausiere sind idempotent', () => {
  let u = starte(neueUhr('g1', 60_000), 0);
  u = starte(u, 5_000);
  assert.equal(restMs(u, 10_000), 50_000);
  u = pausiere(pausiere(u, 10_000), 20_000);
  assert.equal(restMs(u, 30_000), 50_000);
});

test('Restzeit wird nie negativ, abgelaufen meldet das Ende', () => {
  const u = starte(neueUhr('g1', 1_000), 0);
  assert.equal(restMs(u, 5_000), 0);
  assert.equal(abgelaufen(u, 5_000), true);
  assert.equal(abgelaufen(u, 500), false);
});

test('Uhr übersteht eine JSON-Runde (Neuladen der App)', () => {
  const u = starte(neueUhr('g1', 420_000), 1_000);
  const zurueck = JSON.parse(JSON.stringify(u));
  assert.equal(restMs(zurueck, 100_000), restMs(u, 100_000));
});

test('faelligeSignale: Countdown, Sprünge, Ende', () => {
  assert.deepEqual(faelligeSignale(10_400, 9_900, 10), [{ art: 'tick', sek: 10 }]);
  assert.deepEqual(faelligeSignale(10_400, 9_900, 0), []);
  assert.deepEqual(faelligeSignale(5_200, 1_100, 10), [{ art: 'tick', sek: 2 }]);
  assert.deepEqual(faelligeSignale(1_200, 900, 10), [{ art: 'tick', sek: 1 }]);
  assert.deepEqual(faelligeSignale(800, 0, 10), [{ art: 'ende' }]);
  assert.deepEqual(faelligeSignale(0, 0, 10), []);
  assert.deepEqual(faelligeSignale(30_000, 0, 10), [{ art: 'ende' }]);
  assert.deepEqual(faelligeSignale(12_000, 11_500, 10), []);
});

test('Countdown länger als die Spielzeit: Ton gleich in der ersten Sekunde', () => {
  assert.deepEqual(faelligeSignale(5_000, 3_900, 30), [{ art: 'tick', sek: 4 }]);
});
