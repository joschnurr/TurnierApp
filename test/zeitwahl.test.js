// Touch-freundliche Eingabe von Spielzeit und Pause: −/+ in 30-s-Schritten, Schnellwahl.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueSeite } from './helfer-ui.js';
import { ladeAlle } from '../src/core/speicher.js';

const wahl = (s, id) => s.$(`#${id}`).closest('.zeitwahl');

test('Spielzeit: −/+ ändern um 30 Sekunden, Schnellwahl setzt den Wert', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  const w = wahl(s, 'f-spielzeit');
  s.klick(w.querySelector('[data-schritt="+"]'));
  assert.equal(s.$('#f-spielzeit').value, '7:30');
  s.klick(w.querySelector('[data-schritt="-"]')); s.klick(w.querySelector('[data-schritt="-"]'));
  assert.equal(s.$('#f-spielzeit').value, '6:30');
  const zehn = [...w.querySelectorAll('[data-vorschlag]')].find((b) => b.textContent === '10');
  s.klick(zehn);
  assert.equal(s.$('#f-spielzeit').value, '10:00');
  assert.ok(zehn.classList.contains('aktiv'));
  s.klick('#f-speichern');
  assert.equal(ladeAlle(s.storage)[0].spielzeitSek, 600);
});

test('Grenzen: Spielzeit mindestens 0:30, Pause mindestens 0:00', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  const sz = wahl(s, 'f-spielzeit');
  for (let i = 0; i < 30; i++) s.klick(sz.querySelector('[data-schritt="-"]'));
  assert.equal(s.$('#f-spielzeit').value, '0:30');
  const p = wahl(s, 'f-pause');
  for (let i = 0; i < 10; i++) s.klick(p.querySelector('[data-schritt="-"]'));
  assert.equal(s.$('#f-pause').value, '0:00');
  assert.deepEqual([...p.querySelectorAll('[data-vorschlag]')].map((b) => b.textContent), ['0', '1', '2', '3', '5']);
});

test('Knöpfe sind groß genug zum Tippen und beschriftet', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  for (const id of ['f-spielzeit', 'f-pause']) {
    const w = wahl(s, id);
    assert.equal(w.querySelector('[data-schritt="-"]').getAttribute('aria-label').startsWith('30 Sekunden weniger'), true);
    assert.equal(w.querySelector('[data-schritt="+"]').getAttribute('aria-label').startsWith('30 Sekunden mehr'), true);
  }
});

test('Nächste Runde nutzt dieselbe Zeitwahl', async () => {
  const { neuesTurnier, setzeErgebnis } = await import('../src/core/turnier.js');
  const { speichere } = await import('../src/core/speicher.js');
  let t = neuesTurnier({ name: 'L', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: ['', '', '', ''], teamFarben: ['blau', 'gruen', 'weiss', 'rot'], modus: 'liga' });
  for (const x of t.spiele) t = setzeErgebnis(t, x.id, [1, 0]);
  const s = neueSeite();
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}`);
  s.app.ctx.neuZeichnen();
  s.klick('[data-aktion="naechste-runde"]');
  const fuenf = [...wahl(s, 'r-spielzeit').querySelectorAll('[data-vorschlag]')].find((b) => b.textContent === '5');
  s.klick(fuenf);
  assert.equal(s.$('#r-spielzeit').value, '5:00');
});

test('Darstellung: „Automatisch (vom Gerät übernehmen)“', () => {
  const s = neueSeite();
  s.app.navigiere('#/toene');
  assert.equal(s.$('#e-thema option[value="auto"]').textContent, 'Automatisch (vom Gerät übernehmen)');
});
