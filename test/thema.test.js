import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { neueSeite } from './helfer-ui.js';

test('Darstellung: Standard automatisch, Wahl wird gespeichert und beim Start angewendet', () => {
  const s = neueSeite();
  const html = s.window.document.documentElement;
  assert.equal(html.dataset.thema, undefined); // automatisch = Handy-Einstellung
  s.app.navigiere('#/toene');
  assert.match(s.$('h1').textContent, /Einstellungen/);
  assert.equal(s.$('#e-thema').value, 'auto');
  s.tippe('#e-thema', 'dunkel');
  assert.equal(html.dataset.thema, 'dunkel');
  assert.equal(s.storage.getItem('turnierapp.thema'), 'dunkel');
  const neu = neueSeite({ storage: s.storage });
  assert.equal(neu.window.document.documentElement.dataset.thema, 'dunkel');
  neu.app.navigiere('#/toene');
  neu.tippe('#e-thema', 'auto');
  assert.equal(neu.window.document.documentElement.dataset.thema, undefined);
});

test('Stil: dunkles Thema per Attribut und per Handy-Einstellung, keine festen hellen Flächen', () => {
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  assert.match(css, /\[data-thema="dunkel"\]/);
  assert.match(css, /prefers-color-scheme: dark/);
  // helle Flächen nur noch über Variablen
  const ohneVariablen = css.replace(/:root[^{]*\{[^}]*\}/g, '').replace(/\[data-thema="dunkel"\][^{]*\{[^}]*\}/g, '');
  assert.doesNotMatch(ohneVariablen, /background:\s*#(fff|ffffff|fafafa|f4f4f4|fff8db)\b/i);
});
