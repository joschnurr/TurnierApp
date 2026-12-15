import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueSeite } from './helfer-ui.js';
import { ladeAlle } from '../src/core/speicher.js';

test('Startseite ohne Turniere bietet „Neues Turnier“', () => {
  const s = neueSeite();
  assert.match(s.$('#app').textContent, /Neues Turnier/);
  s.klick('[data-aktion="neu"]');
  assert.equal(s.window.location.hash, '#/neu');
  assert.ok(s.$('#f-name'));
});

test('8 Mannschaften anlegen → gespeichert mit 18 Spielen, weiter zum Turnier', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  s.tippe('#f-name', 'Wintercup');
  s.$$('.team-name').forEach((e, i) => s.tippe(e, `Verein ${i + 1}`));
  assert.equal(s.$$('.team-name').length, 8);
  s.klick('#f-speichern');
  const [t] = ladeAlle(s.storage);
  assert.equal(t.name, 'Wintercup');
  assert.equal(t.spiele.length, 18);
  assert.equal(s.window.location.hash, `#/t/${t.id}`);
});

test('doppelter Name → Meldung, nichts gespeichert', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  const felder = s.$$('.team-name');
  s.tippe(felder[0], 'FC Blau'); s.tippe(felder[1], 'fc blau');
  s.klick('#f-speichern');
  assert.match(s.$('.fehler').textContent, /doppelt/);
  assert.deepEqual(ladeAlle(s.storage), []);
});

test('Spielzeit 7:30 → 450 s; Mannschaft hinzufügen und entfernen', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  s.tippe('#f-spielzeit', '7:30');
  s.klick('[data-aktion="team-plus"]');
  assert.equal(s.$$('.team-name').length, 9);
  s.klick(s.$$('[data-aktion="team-weg"]')[8]);
  assert.equal(s.$$('.team-name').length, 8);
  s.klick('#f-speichern');
  assert.equal(ladeAlle(s.storage)[0].spielzeitSek, 450);
});

test('Gruppen von Hand zuteilen', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  s.klick('#f-hand');
  const wahl = s.$$('.team-gruppe');
  assert.equal(wahl.length, 8);
  wahl.forEach((e, i) => s.tippe(e, i < 4 ? 'A' : 'B'));
  s.klick('#f-speichern');
  const t = ladeAlle(s.storage)[0];
  assert.deepEqual(t.gruppen.A.map((id) => t.teams.find((x) => x.id === id).name), ['Mannschaft 1', 'Mannschaft 2', 'Mannschaft 3', 'Mannschaft 4']);
});

test('Liste zeigt gespeichertes Turnier, Löschen fragt nach', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  s.klick('#f-speichern');
  s.app.navigiere('#/');
  assert.match(s.$('#app').textContent, /Turnier/);
  s.window.confirm = () => false;
  s.klick('[data-aktion="loeschen"]');
  assert.equal(ladeAlle(s.storage).length, 1);
  s.window.confirm = () => true;
  s.klick('[data-aktion="loeschen"]');
  assert.equal(ladeAlle(s.storage).length, 0);
});
