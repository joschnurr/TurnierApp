// Sprache: Texttabelle vollständig, Wahl auto/de/en, englische Oberfläche, PDF-Inhalt und Siegerbild.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { alleTexte, t, setzeSprache, ermittleSprache, datumText } from '../src/core/sprache.js';
import { FARBEN, farbName, farbeAusName } from '../src/core/farben.js';
import { neuesTurnier, setzeErgebnis, pruefeEinstellungen } from '../src/core/turnier.js';
import { auswertung, dateiname } from '../src/core/auswertung.js';
import { siegerbildDaten } from '../src/core/siegerbild-daten.js';
import { speichere } from '../src/core/speicher.js';
import { neueSeite } from './helfer-ui.js';
import { fakeStorage } from './hilfe.js';

afterEach(() => setzeSprache('de'));

const gruppenTurnier = () => neuesTurnier({ name: 'Cup', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 60,
  teamNamen: Array(8).fill(''), teamFarben: FARBEN.slice(0, 8).map((f) => f.id), modus: 'gruppen-ko', gruppenAnzahl: 2 });

test('jeder Text gibt es auf Deutsch und Englisch, gleich aufgebaut und nicht leer', () => {
  for (const [k, [de, en]] of Object.entries(alleTexte())) {
    assert.equal(typeof de, typeof en, k);
    if (typeof de === 'function') assert.equal(de.length, en.length, `${k}: gleiche Zahl an Werten`);
    else assert.ok(de && en, k);
  }
  for (const f of FARBEN) assert.ok(f.en, f.id);
});

test('Wahl: auto folgt dem Gerät (Deutsch nur bei deutscher Erstsprache), de/en legen fest', () => {
  assert.equal(ermittleSprache('auto', ['de-DE', 'en']), 'de');
  assert.equal(ermittleSprache('auto', ['de-AT']), 'de');
  assert.equal(ermittleSprache('auto', ['en-GB', 'de-DE']), 'en');
  assert.equal(ermittleSprache('auto', ['fr-FR']), 'en');
  assert.equal(ermittleSprache('auto', []), 'en');
  assert.equal(ermittleSprache('de', ['en-US']), 'de');
  assert.equal(ermittleSprache('en', ['de-DE']), 'en');
});

test('Englisch: Spieltitel, Platzhalter, Farben, Datum, Fehler', () => {
  setzeSprache('en');
  const t0 = gruppenTurnier();
  assert.deepEqual(t0.teams.slice(0, 3).map((x) => x.name), ['Blue', 'Green', 'White']);
  const a = auswertung(t0);
  assert.ok(a.spiele.some((s) => s.phaseText === 'Semi-final 1'));
  assert.ok(a.spiele.some((s) => s.heim === '1st Group A'));
  assert.ok(a.spiele.some((s) => s.heim === 'Winner Semi-final 1'));
  assert.equal(a.datum, '01/06/2027');
  assert.deepEqual(a.tabellen.map((x) => x.titel), ['Group A', 'Group B']);
  assert.match(dateiname(t0), /^Tournament_Cup_2027-06-01\.pdf$/);
  assert.equal(farbName(FARBEN[0]), 'Blue');
  assert.equal(datumText('2027-12-24'), '24/12/2027');
  assert.deepEqual(pruefeEinstellungen({ teamNamen: ['A', 'B'], spielzeitSek: 0, pauseSek: 0, start: '10:00' }).slice(0, 2),
    ['At least 3 teams are needed.', 'The match time must be greater than 0.']);
  assert.equal(t('nachSiebenmeter', 4, 3), ' (4:3 pens)');
});

test('Farbnamen werden in beiden Sprachen erkannt (ältere Turniere, Sprachwechsel)', () => {
  assert.equal(farbeAusName('Grün')?.id, 'gruen');
  assert.equal(farbeAusName('green')?.id, 'gruen');
});

test('Siegerbild-Daten auf Englisch', () => {
  setzeSprache('en');
  let t0 = gruppenTurnier();
  for (const s of t0.spiele.filter((x) => x.phase === 'gruppe')) t0 = setzeErgebnis(t0, s.id, [1, 0]);
  assert.equal(siegerbildDaten(t0).untertitel, 'Final table');
});

test('Oberfläche: englisches Handy → englisch; Umschalten in den Einstellungen gilt sofort und bleibt', () => {
  const storage = fakeStorage();
  const en = neueSeite({ storage, sprachen: ['en-GB'] });
  assert.equal(en.$('[data-aktion="neu"]').textContent, '+ New tournament');
  assert.equal(en.window.document.documentElement.lang, 'en');

  const s = neueSeite({ storage: fakeStorage() });
  assert.equal(s.$('[data-aktion="neu"]').textContent, '+ Neues Turnier');
  s.app.navigiere('#/toene');
  assert.deepEqual(s.$$('#e-sprache option').map((o) => o.value), ['auto', 'de', 'en']);
  s.tippe('#e-sprache', 'en');
  assert.equal(s.$('h1').textContent, 'Settings');
  assert.equal(s.window.document.documentElement.lang, 'en');
  s.app.navigiere('#/neu');
  assert.equal(s.$('#f-name').value, 'Tournament');
  assert.ok(s.$$('.team-farbe option').some((o) => o.textContent === 'Blue'));
  // gemerkt: eine neue Seite mit demselben Speicher startet auf Englisch, obwohl das Handy deutsch ist
  const wieder = neueSeite({ storage: s.storage });
  assert.equal(wieder.$('[data-aktion="neu"]').textContent, '+ New tournament');
  wieder.app.navigiere('#/toene');
  wieder.tippe('#e-sprache', 'de');
  assert.equal(wieder.$('h1').textContent, 'Einstellungen');
});

test('Oberfläche Englisch: Spielplan, Tabellen und Uhr ohne deutsche Reste', () => {
  const s = neueSeite({ sprachen: ['en-US'] });
  const t0 = gruppenTurnier();
  speichere(s.storage, t0);
  const deutsch = /Spiel|Gruppe|Mannschaft|Tabelle|Halbfinale|Sieger|Anpfiff|Ergebnis|Zurück/;
  for (const hash of [`#/t/${t0.id}/plan`, `#/t/${t0.id}/tabellen`, `#/t/${t0.id}/ko`, `#/t/${t0.id}/ergebnis`, `#/t/${t0.id}/spiel/${t0.spiele[0].id}`, '#/', '#/neu', '#/toene']) {
    s.app.navigiere(hash);
    const sichtbar = s.$('#app').textContent;
    const beschriftung = s.$$('#app [aria-label]').map((e) => e.getAttribute('aria-label')).join(' ');
    assert.doesNotMatch(`${sichtbar} ${beschriftung}`, deutsch, hash);
  }
});
