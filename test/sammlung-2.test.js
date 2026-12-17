// Gesammelte Wünsche nach 1.3.0: Bunt, Startzeit-Vorschlag, Punkte im Ergebnis, Reiter „Finalrunde“, Ball im Siegerbild.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FARBEN, farbeVon, BUNT } from '../src/core/farben.js';
import { neueSeite } from './helfer-ui.js';
import { neuesTurnier, setzeErgebnis } from '../src/core/turnier.js';
import { speichere, ladeAlle } from '../src/core/speicher.js';
import { erstellePdf } from '../src/ui/pdf.js';
import { zeichneSiegerbild } from '../src/ui/siegerbild.js';
import { naechsteFuenfMinuten } from '../src/ui/dom.js';

test('Farbe „Bunt“ mit mehreren Farbtönen', () => {
  const b = farbeVon('bunt');
  assert.equal(b.name, 'Bunt');
  assert.ok(Array.isArray(b.verlauf) && b.verlauf.length >= 4);
  assert.equal(BUNT, b);
  assert.ok(FARBEN.includes(b));
});

test('Bunt: Trikot mit Farbverlauf in der App, PDF wird erzeugt', async () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  s.tippe(s.$$('.team-farbe')[0], 'bunt');
  const pfad = s.$$('.teams .trikot path')[0];
  assert.match(pfad.getAttribute('fill'), /^url\(#/);
  assert.ok(s.$$('.teams .trikot linearGradient stop').length >= 4);
  s.klick('#f-speichern');
  let t = ladeAlle(s.storage)[0];
  assert.equal(t.teams.find((x) => x.farbe === 'bunt').name, 'Bunt');
  for (const x of t.spiele) t = setzeErgebnis(t, x.id, [1, 0]);
  const pdf = Buffer.from(await erstellePdf(t).arrayBuffer()).toString('latin1');
  assert.ok(pdf.startsWith('%PDF'));
});

test('Startzeit-Vorschlag: jetzt, aufgerundet auf 5 Minuten', () => {
  const um = (h, m) => naechsteFuenfMinuten(new Date(2027, 0, 10, h, m, 0));
  assert.equal(um(9, 2), '09:05');
  assert.equal(um(9, 5), '09:05');
  assert.equal(um(9, 58), '10:00');
  assert.equal(um(23, 57), '00:00');
  const s = neueSeite();
  s.zeit.jetzt = new Date(2027, 0, 10, 14, 11).getTime();
  s.app.navigiere('#/neu');
  assert.equal(s.$('#f-start').value, '14:15');
});

function fertigesTurnier() {
  let t = neuesTurnier({ name: 'L', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: ['', '', '', ''], teamFarben: ['blau', 'gruen', 'weiss', 'rot'], modus: 'liga' });
  const blau = t.teams[0].id;
  for (const x of t.spiele) t = setzeErgebnis(t, x.id, x.heim.team === blau ? [3, 0] : x.gast.team === blau ? [0, 3] : [1, 1]);
  return t;
}

test('Ergebnis-Reiter zeigt Punkte und Torverhältnis', () => {
  const t = fertigesTurnier();
  const s = neueSeite();
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}/ergebnis`);
  s.app.ctx.neuZeichnen();
  const erste = s.$('.platzierung li');
  assert.match(erste.textContent, /Blau/);
  assert.match(erste.querySelector('.werte').textContent, /9 Pkt/);
  assert.match(erste.querySelector('.werte').textContent, /9:0/);
});

test('Reiter der K.-o.-Runde heißt „Finalrunde“', () => {
  const t = neuesTurnier({ name: 'G', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: Array(8).fill(''), teamFarben: ['blau', 'gruen', 'weiss', 'rot', 'gelb', 'schwarz', 'orange', 'lila'], modus: 'gruppen-ko', gruppenAnzahl: 2 });
  const s = neueSeite();
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}`);
  s.app.ctx.neuZeichnen();
  assert.equal(s.$('[data-reiter="ko"]').textContent, 'Finalrunde');
});

test('Siegerbild: Ball mit Glanzverlauf und Ausschnitt wie im App-Icon', () => {
  const aufrufe = [];
  const verlauf = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get(ziel, k) {
      if (k in ziel) return ziel[k];
      if (k === 'measureText') return (t) => ({ width: String(t).length * 20 });
      return (...a) => { aufrufe.push(k); return k.startsWith('create') ? verlauf : undefined; };
    },
    set(ziel, k, v) { ziel[k] = v; return true; },
  });
  zeichneSiegerbild(ctx, { titel: 'T', untertitel: 'Abschlusstabelle', vorlaeufig: false, sieger: 'Bunt', hinweise: [],
    zeilen: [{ rang: 1, name: 'Bunt', hex: BUNT.hex, verlauf: BUNT.verlauf, punkte: 3, tore: '1:0' }] });
  assert.ok(aufrufe.filter((k) => k === 'createRadialGradient').length >= 3, 'Glanz auf beiden Bällen');
  assert.ok(aufrufe.includes('clip'), 'Außenfelder am Ballrand angeschnitten');
});
