import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auswertung, dateiname } from '../src/core/auswertung.js';
import { erstellePdf, teile } from '../src/ui/pdf.js';
import { neuesTurnier, setzeErgebnis } from '../src/core/turnier.js';
import { loeseAuf } from '../src/core/ko.js';

const namen = ['Grün-Weiß Übach', 'SV Öhningen', 'FC Süd', 'TSV Straß', 'Blau 5', 'Rot 6', 'Gelb 7', 'Schwarz 8'];
const nr = (id) => Number(id.slice(1));

function komplett() {
  let t = neuesTurnier({ name: 'Hallencup „Winter“', datum: '2027-01-10', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: namen, zufall: () => 0.3 });
  for (const s of t.spiele.filter((x) => x.phase === 'gruppe')) t = setzeErgebnis(t, s.id, nr(s.heim.team) < nr(s.gast.team) ? [2, 1] : [1, 2]);
  for (const s of t.spiele.filter((x) => x.phase !== 'gruppe')) {
    t = setzeErgebnis(t, s.id, s.phase === 'finale' ? [2, 2] : [1, 0], s.phase === 'finale' ? [4, 3] : null);
  }
  return t;
}

test('Auswertung eines kompletten 8er-Turniers', () => {
  const a = auswertung(komplett());
  assert.equal(a.titel, 'Hallencup „Winter“');
  assert.equal(a.datum, '10.01.2027');
  assert.equal(a.vorlaeufig, false);
  assert.equal(a.platzierung.length, 8);
  assert.deepEqual(a.platzierung.map((p) => p.rang), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.ok(a.platzierung.every((p) => namen.includes(p.name)));
  assert.equal(a.tabellen.length, 2);
  assert.equal(a.tabellen[0].gruppe, 'A');
  assert.equal(a.tabellen[0].zeilen.length, 4);
  assert.match(a.tabellen[0].zeilen[0].tore, /^\d+:\d+$/);
  assert.equal(a.spiele.length, 18);
  assert.equal(a.spiele[0].zeit, '10:00');
  const finale = a.spiele.find((s) => s.phaseText === 'Finale');
  assert.equal(finale.ergebnis, '2:2 (4:3 n. 7m)');
  assert.ok(a.spiele.every((s) => namen.includes(s.heim) && namen.includes(s.gast)));
});

test('unfertiges Turnier: vorläufig, offene Spiele mit Platzhalter und ohne Ergebnis', () => {
  const t = neuesTurnier({ name: 'Cup', datum: '2027-01-10', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: namen, zufall: () => 0.3 });
  const a = auswertung(t);
  assert.equal(a.vorlaeufig, true);
  const hf = a.spiele.find((s) => s.phaseText === 'Halbfinale 1');
  assert.equal(hf.heim, '1. Gruppe A');
  assert.equal(hf.ergebnis, '');
});

test('Dateiname ohne Sonderzeichen', () => {
  assert.equal(dateiname({ name: 'Hallencup „Winter“ 2027/1', datum: '2027-01-10' }), 'Turnier_Hallencup_Winter_2027_1_2027-01-10.pdf');
  assert.equal(dateiname({ name: 'Grün-Weiß', datum: '2027-01-10' }), 'Turnier_Grün_Weiß_2027-01-10.pdf');
});

test('PDF wird erzeugt', async () => {
  const blob = erstellePdf(komplett());
  assert.equal(blob.type, 'application/pdf');
  const text = Buffer.from(await blob.arrayBuffer()).toString('latin1');
  assert.ok(text.startsWith('%PDF'));
  assert.ok(blob.size > 3000);
  assert.match(text, /\/Count 3/); // Platzierung + Tabellen, K.-o.-Baum, dann alle Spiele
});

test('Teilen: Share-API wenn möglich, sonst Download', async () => {
  const blob = new Blob(['%PDF'], { type: 'application/pdf' });
  const geteilt = [];
  const fenster = { File, navigator: { canShare: () => true, share: async (d) => geteilt.push(d.files[0].name) } };
  assert.equal(await teile(blob, 'a.pdf', fenster), 'geteilt');
  assert.deepEqual(geteilt, ['a.pdf']);
  const klicks = [];
  const doc = { createElement: () => ({ click() { klicks.push(this.download); }, remove() {} }), body: { append() {} } };
  const ohne = { File, navigator: {}, document: doc, URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} }, setTimeout: (f) => f() };
  assert.equal(await teile(blob, 'b.pdf', ohne), 'geladen');
  assert.deepEqual(klicks, ['b.pdf']);
});
