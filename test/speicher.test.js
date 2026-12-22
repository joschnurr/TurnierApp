import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ladeAlle, speichere, loesche, exportiere, importiere, defekteDaten, verwerfeDefekte } from '../src/core/speicher.js';
import { fakeStorage } from './hilfe.js';

const mini = (felder) => ({ teams: [], spiele: [], gruppen: {}, ...felder });

test('speichern, aktualisieren, laden (neuestes Datum zuerst), löschen', () => {
  const st = fakeStorage();
  speichere(st, mini({ id: 'x', datum: '2027-01-01', name: 'alt' }));
  speichere(st, mini({ id: 'y', datum: '2027-05-01', name: 'neu' }));
  speichere(st, mini({ id: 'x', datum: '2027-01-01', name: 'alt2' }));
  assert.deepEqual(ladeAlle(st).map((t) => t.name), ['neu', 'alt2']);
  loesche(st, 'y');
  assert.deepEqual(ladeAlle(st).map((t) => t.id), ['x']);
});

test('kaputter Speicher liefert leere Liste statt Absturz', () => {
  const st = fakeStorage(); st.setItem('turnierapp.turniere', '{kaputt');
  assert.deepEqual(ladeAlle(st), []);
});

test('Export/Import', () => {
  const t = { formatVersion: 1, id: 'x', name: 'Cup', datum: '2027-01-01', teams: [], spiele: [], gruppen: {} };
  assert.deepEqual(importiere(exportiere(t)), t);
  assert.throws(() => importiere('{"x":1}'), /keine TurnierApp-Datei/);
  assert.throws(() => importiere('nicht json'), /keine TurnierApp-Datei/);
});

const K = 'turnierapp.turniere';
const roh = (st) => JSON.parse(st.getItem(K));

test('ein defekter Eintrag nimmt die übrigen nicht mit und überlebt das nächste Speichern', () => {
  const st = fakeStorage();
  const kaputt = [mini({ id: 'k1', name: 'ohne Gruppen', gruppen: undefined }), mini({ id: 'k2', name: 'leeres Team', teams: [null] }), null];
  st.setItem(K, JSON.stringify([mini({ id: 'a', datum: '2027-01-01', name: 'gut' }), ...kaputt]));
  assert.deepEqual(ladeAlle(st).map((t) => t.id), ['a']);
  speichere(st, mini({ id: 'neu', datum: '2027-02-01', name: 'neu' }));
  loesche(st, 'a');
  assert.deepEqual(ladeAlle(st).map((t) => t.id), ['neu']);
  assert.deepEqual(roh(st).map((t) => t?.id ?? null), ['k1', 'k2', null, 'neu']);
  assert.match(defekteDaten(st), /leeres Team/);
});

test('unlesbarer Speicher wird vor dem Überschreiben beiseitegelegt', () => {
  const st = fakeStorage(); st.setItem(K, '[{"id":"a","name":"Sommercup"');
  assert.match(defekteDaten(st), /Sommercup/);
  speichere(st, mini({ id: 'neu', name: 'neu' }));
  assert.deepEqual(ladeAlle(st).map((t) => t.id), ['neu']);
  assert.match(defekteDaten(st), /Sommercup/, 'alte Daten noch da');
  verwerfeDefekte(st);
  assert.equal(defekteDaten(st), '');
  assert.deepEqual(ladeAlle(st).map((t) => t.id), ['neu']);
});

test('voller Speicher: verständliche Meldung, nichts wird überschrieben', () => {
  const st = fakeStorage(); speichere(st, mini({ id: 'a', name: 'a' }));
  const voll = { ...st, setItem() { throw new Error('QuotaExceededError'); } };
  assert.throws(() => speichere(voll, mini({ id: 'b', name: 'b' })), /Speicher.*voll/);
  assert.deepEqual(ladeAlle(st).map((t) => t.id), ['a']);
  st.setItem(K, '{kaputt');
  assert.throws(() => speichere(voll, mini({ id: 'b', name: 'b' })), /Speicher.*voll/);
  assert.equal(st.getItem(K), '{kaputt');
});
