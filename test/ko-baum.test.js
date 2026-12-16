import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { koBaum } from '../src/core/ko-baum.js';
import { neuesTurnier, setzeErgebnis } from '../src/core/turnier.js';
import { speichere } from '../src/core/speicher.js';
import { erstellePdf } from '../src/ui/pdf.js';
import { neueSeite } from './helfer-ui.js';

const farben = ['blau', 'gruen', 'weiss', 'rot', 'gelb', 'schwarz', 'orange', 'lila'];
const acht = () => neuesTurnier({ name: 'Cup', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: Array(8).fill(''), teamFarben: farben, modus: 'gruppen-ko', gruppenAnzahl: 2, zufall: () => 0.3 });
const nr = (id) => Number(id.slice(1));
const gruppenFertig = (t) => { for (const s of t.spiele.filter((x) => x.phase === 'gruppe')) t = setzeErgebnis(t, s.id, nr(s.heim.team) < nr(s.gast.team) ? [2, 0] : [0, 2]); return t; };

test('Stil: ausgeblendete Elemente bleiben ausgeblendet (auch bei display: flex/block)', () => {
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none\s*!important;?\s*\}/);
});

test('K.-o.-Baum: Halbfinale → Finale, Platzierungsspiele darunter, Platzhalter vor Gruppenende', () => {
  const b = koBaum(acht());
  assert.deepEqual(b.runden.map((r) => [r.titel, r.spiele.length]), [['Halbfinale', 2], ['Finale', 1]]);
  assert.deepEqual(b.platzierung.map((s) => s.titel), ['Spiel um Platz 3', 'Spiel um Platz 5', 'Spiel um Platz 7']);
  assert.equal(b.runden[0].spiele[0].heim.name, '1. Gruppe A');
  assert.equal(b.runden[0].spiele[0].heim.hex, null);
  assert.equal(b.runden[1].spiele[0].heim.name, 'Sieger Halbfinale 1');
});

test('K.-o.-Baum: Namen, Ergebnis und Sieger nach dem Spiel', () => {
  let t = gruppenFertig(acht());
  const hf = t.spiele.find((s) => s.phase === 'hf');
  t = setzeErgebnis(t, hf.id, [1, 1], [4, 3]);
  const s = koBaum(t).runden[0].spiele[0];
  assert.match(s.heim.name, /^[A-ZÄÖÜ]/);
  assert.ok(s.heim.hex);
  assert.equal(s.ergebnis, '1:1 (4:3 n. 7m)');
  assert.equal(s.sieger, 'heim');
  assert.equal(koBaum(t).runden[1].spiele[0].heim.name, s.heim.name);
});

test('K.-o.-Baum: 4 Gruppen mit Viertelfinale; Liga ohne Finale hat keinen Baum', () => {
  const t = neuesTurnier({ name: 'Cup', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: Array(8).fill(''), teamFarben: farben, modus: 'gruppen-ko', gruppenAnzahl: 4 });
  assert.deepEqual(koBaum(t).runden.map((r) => r.titel), ['Viertelfinale', 'Halbfinale', 'Finale']);
  const liga = neuesTurnier({ name: 'L', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: ['', '', '', ''], teamFarben: farben.slice(0, 4), modus: 'liga' });
  assert.equal(koBaum(liga), null);
});

test('K.-o.-Baum: Spalten so geordnet, dass je zwei Spiele in das nächste führen', () => {
  const t = neuesTurnier({ name: 'Cup', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: Array(8).fill(''), teamFarben: farben, modus: 'gruppen-ko', gruppenAnzahl: 4 });
  const [vf, hf] = koBaum(t).runden;
  const quellen = (sp) => [sp.heim.name, sp.gast.name].map((n) => n.replace('Sieger ', ''));
  assert.deepEqual(vf.spiele.slice(0, 2).map((s) => s.titel), quellen(hf.spiele[0]));
  assert.deepEqual(vf.spiele.slice(2, 4).map((s) => s.titel), quellen(hf.spiele[1]));
});

test('Oberfläche: Reiter „K.-o.“ nur mit K.-o.-Runde, Baum mit Spalten', () => {
  const t = gruppenFertig(acht());
  const s = neueSeite();
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}`);
  s.app.ctx.neuZeichnen();
  s.klick('[data-reiter="ko"]');
  assert.equal(s.$$('.ko-baum .ko-spalte').length, 2);
  assert.equal(s.$$('.ko-baum .ko-spiel').length, 3);
  assert.equal(s.$$('.ko-platzierung .ko-spiel').length, 3);
  assert.equal(s.$$('.ko-spalte')[0].querySelectorAll('.trikot').length, 4);
  const liga = neuesTurnier({ name: 'L', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: ['', '', '', ''], teamFarben: farben.slice(0, 4), modus: 'liga' });
  const s2 = neueSeite();
  speichere(s2.storage, liga);
  s2.app.navigiere(`#/t/${liga.id}`);
  s2.app.ctx.neuZeichnen();
  assert.equal(s2.$('[data-reiter="ko"]'), null);
});

test('PDF: eigene Seite „K.-o.-Runde“', async () => {
  let t = gruppenFertig(acht());
  for (const s of t.spiele.filter((x) => x.phase !== 'gruppe')) t = setzeErgebnis(t, s.id, [1, 0]);
  const text = Buffer.from(await erstellePdf(t).arrayBuffer()).toString('latin1');
  assert.match(text, /\/Count 3/);
  assert.match(text, /K\.-o\.-Runde/);
});

test('Ergebnis eintragen: Siebenmeter-Zeile nur im K.-o.-Spiel bei Gleichstand', () => {
  const t = gruppenFertig(acht());
  const s = neueSeite();
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}`);
  s.app.ctx.neuZeichnen();
  s.klick(s.$('[data-spiel="g1"] [data-aktion="korrigieren"]'));
  const [h, g] = s.$$('.ergebnis-eingabe .tore input');
  s.tippe(h, '1'); s.tippe(g, '1');
  assert.equal(s.$('.ergebnis-eingabe .siebenmeter').hidden, true);
  s.klick(s.$('.ergebnis-eingabe button')); // Abbrechen
  const hf = t.spiele.find((x) => x.phase === 'hf');
  s.klick(s.$(`[data-spiel="${hf.id}"] [data-aktion="korrigieren"]`));
  const [h2, g2] = s.$$('.ergebnis-eingabe .tore input');
  s.tippe(h2, '2'); s.tippe(g2, '2');
  assert.equal(s.$('.ergebnis-eingabe .siebenmeter').hidden, false);
});
