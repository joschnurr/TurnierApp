// Farbwahl: nur freie Farben, 16 Mannschaften, Trikot-Rand passend zu hell/dunkel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { neueSeite } from './helfer-ui.js';
import { ladeAlle } from '../src/core/speicher.js';

const optionen = (sel) => [...sel.querySelectorAll('option')].map((o) => o.value).filter(Boolean);

test('jede Auswahl bietet nur freie Farben und die eigene an', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  const wahl = () => s.$$('.team-farbe');
  const belegt = wahl().map((w) => w.value);
  for (const [i, w] of wahl().entries()) {
    const o = optionen(w);
    assert.ok(o.includes(belegt[i]), 'eigene Farbe fehlt');
    for (const [j, f] of belegt.entries()) if (j !== i) assert.ok(!o.includes(f), `fremde Farbe ${f} angeboten`);
    assert.equal(o.length, 17 - 3); // 17 Farben (16 einfarbige + Bunt), 3 bei den anderen vergeben
  }
  // Farbe wechseln: die alte wird für die anderen wieder frei, die neue verschwindet bei ihnen
  const alt = wahl()[0].value;
  s.tippe(wahl()[0], 'gelb');
  assert.ok(optionen(wahl()[1]).includes(alt));
  assert.ok(!optionen(wahl()[1]).includes('gelb'));
});

test('bis 16 Mannschaften, jede mit eigener Farbe; dann kein „+ Mannschaft“ mehr', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  for (let i = 0; i < 12; i++) s.klick('[data-aktion="team-plus"]');
  const farben = s.$$('.team-farbe').map((w) => w.value);
  assert.equal(farben.length, 16);
  assert.equal(new Set(farben).size, 16);
  assert.ok(farben.every(Boolean));
  assert.equal(s.$('[data-aktion="team-plus"]'), null);
  s.klick(s.$$('[data-aktion="team-weg"]')[0]);
  assert.ok(s.$('[data-aktion="team-plus"]'));
  s.klick('[data-aktion="team-plus"]');
  s.klick('#f-speichern');
  assert.equal(new Set(ladeAlle(s.storage)[0].teams.map((t) => t.farbe)).size, 16);
});

test('Trikot-Rand folgt hell/dunkel (Schwarz im Dunkeln, Weiß im Hellen sichtbar)', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  const pfad = s.$('.teams .trikot path');
  assert.match(pfad.getAttribute('style') ?? '', /stroke:\s*var\(--trikot-rand\)/);
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  const hell = /:root\s*\{[^}]*--trikot-rand:\s*(#[0-9a-f]{3,6})/i.exec(css)?.[1];
  const dunkel = /:root\[data-thema="dunkel"\]\s*\{[^}]*--trikot-rand:\s*(#[0-9a-f]{3,6})/i.exec(css)?.[1];
  const hellig = (h) => { const n = parseInt(h.length === 4 ? h.slice(1).split('').map((c) => c + c).join('') : h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  assert.ok(hell && hellig(hell) < 0.35, `heller Modus: dunkler Rand nötig (${hell})`);
  assert.ok(dunkel && hellig(dunkel) > 0.65, `dunkler Modus: heller Rand nötig (${dunkel})`);
  assert.match(css, /prefers-color-scheme: dark[\s\S]*--trikot-rand/);
});
