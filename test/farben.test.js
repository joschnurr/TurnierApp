import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FARBEN, farbeVon, farbeAusName } from '../src/core/farben.js';
import { neuesTurnier, pruefeEinstellungen, einstellungenVon, dupliziere } from '../src/core/turnier.js';
import { siegerbildDaten } from '../src/core/siegerbild-daten.js';
import { setzeErgebnis, neueRunde } from '../src/core/turnier.js';
import { parseTurnier } from '../src/core/speicher.js';

const basis = (extra = {}) => ({ name: 'Cup', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, modus: 'liga', ...extra });

test('Farbliste: 16 einfarbige (eine je Mannschaft bis zur Höchstzahl) und „Bunt“', () => {
  assert.equal(FARBEN.length, 17);
  assert.equal(FARBEN.filter((f) => !f.verlauf).length, 16);
  assert.equal(new Set(FARBEN.map((f) => f.id)).size, 17);
  assert.equal(new Set(FARBEN.map((f) => f.hex.toLowerCase())).size, 17);
  assert.deepEqual(FARBEN.slice(12).map((f) => f.name), ['Türkis', 'Braun', 'Dunkelblau', 'Hellgrün', 'Bunt']);
  assert.deepEqual(FARBEN.slice(0, 4).map((f) => f.name), ['Blau', 'Grün', 'Weiß', 'Rot']);
  assert.ok(FARBEN.every((f) => /^#[0-9a-f]{6}$/i.test(f.hex) && f.id));
  assert.equal(farbeVon('gruen').name, 'Grün');
  assert.equal(farbeVon('gibtsnicht'), null);
  assert.equal(farbeAusName('weiß').id, 'weiss');
  assert.equal(farbeAusName('FC Süd'), null);
});

test('Name optional: leer → Farbname; Farbe wird gespeichert', () => {
  const t = neuesTurnier(basis({ teamNamen: ['', 'FC Süd', '', ''], teamFarben: ['blau', 'gruen', 'weiss', 'rot'] }));
  assert.deepEqual(t.teams.map((x) => [x.name, x.farbe]), [['Blau', 'blau'], ['FC Süd', 'gruen'], ['Weiß', 'weiss'], ['Rot', 'rot']]);
});

test('Prüfung: leerer Name ohne Farbe, doppelte Farbe ohne Namen', () => {
  assert.match(pruefeEinstellungen(basis({ teamNamen: ['', 'B', 'C'], teamFarben: [null, null, null] })).join(), /leer/);
  assert.match(pruefeEinstellungen(basis({ teamNamen: ['', '', 'C'], teamFarben: ['blau', 'blau', null] })).join(), /Blau.*doppelt/);
  assert.deepEqual(pruefeEinstellungen(basis({ teamNamen: ['A', 'B', ''], teamFarben: ['blau', 'blau', 'rot'] })), []);
});

test('Bearbeiten/Duplizieren behalten die Farben', () => {
  const t = neuesTurnier(basis({ teamNamen: ['', 'FC Süd', '', ''], teamFarben: ['blau', 'gruen', 'weiss', 'rot'] }));
  assert.deepEqual(einstellungenVon(t).teamFarben, ['blau', 'gruen', 'weiss', 'rot']);
  assert.deepEqual(dupliziere(t, 'Neu').teams.map((x) => x.farbe), ['blau', 'gruen', 'weiss', 'rot']);
});

test('ältere Turniere ohne Farbe: aus dem Namen erkannt', () => {
  const alt = neuesTurnier(basis({ teamNamen: ['Blau', 'FC Süd', 'rot'] }));
  for (const x of alt.teams) delete x.farbe;
  const t = parseTurnier(alt);
  assert.deepEqual(t.teams.map((x) => x.farbe), ['blau', null, 'rot']);
});

test('Siegerbild-Daten: Rangliste mit Farbe, Punkten, Toren, Sieger', () => {
  let t = neuesTurnier(basis({ name: 'Sommerfest', teamNamen: ['', '', '', ''], teamFarben: ['blau', 'gruen', 'weiss', 'rot'] }));
  const sieger = t.teams[0].id;
  for (const s of t.spiele) t = setzeErgebnis(t, s.id, s.heim.team === sieger ? [3, 0] : s.gast.team === sieger ? [0, 3] : [1, 1]);
  const d = siegerbildDaten(t);
  assert.equal(d.titel, 'Sommerfest');
  assert.equal(d.untertitel, 'Abschlusstabelle');
  assert.equal(d.zeilen.length, 4);
  assert.deepEqual(d.zeilen[0], { rang: 1, name: 'Blau', hex: farbeVon('blau').hex, punkte: 9, tore: '9:0' });
  assert.equal(d.sieger, 'Blau');
  assert.equal(d.vorlaeufig, false);
  t = neueRunde(t, { spielzeitSek: 300, pauseSek: 60, start: '11:00' });
  assert.equal(siegerbildDaten(t).untertitel, 'Tageswertung');
  assert.equal(siegerbildDaten(t).vorlaeufig, true);
});

test('Siegerbild-Daten: geteilter Platz → kein einzelner Sieger nötig, Gleichrang bleibt', () => {
  const t = neuesTurnier(basis({ teamNamen: ['A', 'B', 'C'] }));
  const d = siegerbildDaten(t);
  assert.equal(d.zeilen.length, 3);
  assert.equal(d.zeilen[0].hex, null);
});
