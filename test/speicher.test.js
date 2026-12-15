import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ladeAlle, speichere, loesche, exportiere, importiere } from '../src/core/speicher.js';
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
