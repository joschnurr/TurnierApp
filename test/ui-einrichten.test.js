import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueSeite } from './helfer-ui.js';
import { ladeAlle } from '../src/core/speicher.js';

test('„4 Gruppen“ erst ab 8 Mannschaften', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  for (let i = 0; i < 3; i++) s.klick('[data-aktion="team-plus"]'); // 7
  s.tippe('#f-modus', 'gruppen-ko');
  assert.deepEqual(s.$$('#f-gruppen option').map((o) => o.value), ['2']);
  s.klick('[data-aktion="team-plus"]'); // 8
  assert.deepEqual(s.$$('#f-gruppen option').map((o) => o.value), ['2', '4']);
  s.tippe('#f-gruppen', '4');
  s.klick(s.$$('[data-aktion="team-weg"]')[0]); // 7
  assert.equal(s.$('#f-gruppen').value, '2');
});

test('Startseite ohne Turniere bietet „Neues Turnier“', () => {
  const s = neueSeite();
  assert.match(s.$('#app').textContent, /Neues Turnier/);
  s.klick('[data-aktion="neu"]');
  assert.equal(s.window.location.hash, '#/neu');
  assert.ok(s.$('#f-name'));
});

const achtMitGruppen = (s) => {
  for (let i = 0; i < 4; i++) s.klick('[data-aktion="team-plus"]');
  s.tippe('#f-modus', 'gruppen-ko');
};

test('Vorgaben: 4 Mannschaften Orange, Grün, Blau, Hellblau, jeder gegen jeden; dann Bunt usw.', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  const farben = () => s.$$('.team-farbe').map((e) => e.value);
  assert.deepEqual(farben(), ['orange', 'gruen', 'blau', 'hellblau']);
  assert.deepEqual(s.$$('.team-name').map((e) => e.value), ['', '', '', '']); // Name optional
  assert.equal(s.$('#f-modus').value, 'liga');
  s.klick('[data-aktion="team-plus"]'); s.klick('[data-aktion="team-plus"]'); s.klick('[data-aktion="team-plus"]');
  assert.deepEqual(farben().slice(4), ['bunt', 'weiss', 'rot']);
});

test('Vorgaben speichern → Liga mit 6 Spielen', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  s.klick('#f-speichern');
  const [t] = ladeAlle(s.storage);
  assert.equal(t.modus, 'liga');
  assert.equal(t.spiele.length, 6);
});

test('Platzierungsspiele nur anbieten, wenn möglich; ausgeblendet heißt aus', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  s.klick('[data-aktion="team-plus"]'); // 5 Teams: 3/2 → nichts
  s.tippe('#f-modus', 'gruppen-ko');
  assert.equal(s.$('#f-platzierung').closest('label').hidden, true);
  assert.equal(s.$('#f-platzierung').checked, false);
  s.klick('[data-aktion="team-plus"]'); // 6 Teams: Platz 5
  assert.equal(s.$('#f-platzierung').closest('label').hidden, false);
  assert.match(s.$('#f-platzierung').closest('label').textContent, /Spiel um Platz 5$/);
  s.klick('[data-aktion="team-plus"]'); s.klick('[data-aktion="team-plus"]');
  assert.match(s.$('#f-platzierung').closest('label').textContent, /Platz 5 und 7/);
  s.tippe('#f-gruppen', '4');
  assert.equal(s.$('#f-platzierung').closest('label').hidden, true);
  s.tippe('#f-gruppen', '2');
  s.klick(s.$$('[data-aktion="team-weg"]')[0]);
  s.klick(s.$$('[data-aktion="team-weg"]')[0]);
  s.klick(s.$$('[data-aktion="team-weg"]')[0]); // 5 Teams
  assert.equal(s.$('#f-platzierung').closest('label').hidden, true);
  s.klick('#f-speichern');
  const t = ladeAlle(s.storage)[0];
  assert.equal(t.platzierungsspiele, false);
  assert.equal(t.spiele.filter((x) => x.phase === 'p5' || x.phase === 'p7').length, 0);
});

test('unter 5 Mannschaften: Gruppenmodus nicht angeboten, zurück auf jeder gegen jeden', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  const gruppenOption = () => s.$('#f-modus option[value="gruppen-ko"]');
  assert.equal(gruppenOption(), null);
  assert.deepEqual(s.$$('#f-modus option').map((o) => o.value), ['liga']);
  s.klick('[data-aktion="team-plus"]');
  assert.ok(gruppenOption());
  s.tippe('#f-modus', 'gruppen-ko');
  assert.equal(s.$('#f-gruppen').closest('label').hidden, false);
  s.klick(s.$$('[data-aktion="team-weg"]')[0]);
  assert.equal(gruppenOption(), null);
  assert.equal(s.$('#f-modus').value, 'liga');
  assert.equal(s.$('#f-gruppen').closest('label').hidden, true);
  assert.equal(s.$('#f-platzierung').closest('label').hidden, true);
});

test('8 Mannschaften anlegen → gespeichert mit 18 Spielen, weiter zum Turnier', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  achtMitGruppen(s);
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
  assert.equal(s.$$('.team-name').length, 5);
  s.klick(s.$$('[data-aktion="team-weg"]')[4]);
  assert.equal(s.$$('.team-name').length, 4);
  s.klick('#f-speichern');
  assert.equal(ladeAlle(s.storage)[0].spielzeitSek, 450);
});

test('Gruppen von Hand zuteilen', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  achtMitGruppen(s);
  s.klick('#f-hand');
  const wahl = s.$$('.team-gruppe');
  assert.equal(wahl.length, 8);
  wahl.forEach((e, i) => s.tippe(e, i < 4 ? 'A' : 'B'));
  const namen = s.$$('.team-name').map((e, i) => e.value || e.placeholder);
  s.klick('#f-speichern');
  const t = ladeAlle(s.storage)[0];
  assert.deepEqual(t.gruppen.A.map((id) => t.teams.find((x) => x.id === id).name), namen.slice(0, 4));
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

test('Farbe wählen, Name optional: leer → Farbname, Trikot in der Farbe', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  const farbe = s.$$('.team-farbe')[0];
  s.tippe(farbe, 'gelb');
  assert.equal(s.$$('.team-name')[0].placeholder, 'Gelb');
  assert.equal(s.$$('.teams li')[0].querySelector('.trikot path').getAttribute('fill'), '#f5c400');
  s.tippe(s.$$('.team-name')[1], 'FC Süd');
  s.klick('#f-speichern');
  const t = ladeAlle(s.storage)[0];
  assert.equal(t.teams[0].name, 'Gelb'); assert.equal(t.teams[0].farbe, 'gelb');
  assert.equal(t.teams[1].name, 'FC Süd'); assert.ok(t.teams[1].farbe);
});
