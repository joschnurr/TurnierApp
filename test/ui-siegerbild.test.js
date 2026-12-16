import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zeichneSiegerbild } from '../src/ui/siegerbild.js';
import { neueSeite } from './helfer-ui.js';
import { neuesTurnier, setzeErgebnis } from '../src/core/turnier.js';
import { speichere } from '../src/core/speicher.js';
import { erstellePdf } from '../src/ui/pdf.js';

// Zeichenfläche, die nur mitschreibt (jsdom hat kein Canvas).
function aufzeichnung() {
  const texte = [];
  const verlauf = { addColorStop() {} };
  const ctx = new Proxy({ texte }, {
    get(ziel, k) {
      if (k in ziel) return ziel[k];
      if (k === 'fillText') return (t) => texte.push(t);
      if (k === 'measureText') return (t) => ({ width: String(t).length * 20 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => verlauf;
      return () => {};
    },
    set(ziel, k, v) { ziel[k] = v; return true; },
  });
  return ctx;
}

const daten = (extra = {}) => ({ titel: 'Sommerfest', untertitel: 'Abschlusstabelle', vorlaeufig: false, sieger: 'Blau',
  zeilen: [{ rang: 1, name: 'Blau', hex: '#1f5fd6', punkte: 15, tore: '25:16' }, { rang: 2, name: 'Weiß', hex: '#f4f4f4', punkte: 9, tore: '12:12' }], ...extra });

test('Siegerbild enthält Titel, Namen, Punkte, Tore und Glückwunsch', () => {
  const c = aufzeichnung();
  zeichneSiegerbild(c, daten());
  const t = c.texte.join('|');
  for (const erwartet of ['Sommerfest', 'TURNIER –', 'ABSCHLUSSTABELLE', 'Blau', 'Weiß', '15 Punkte', '25:16 Tore', 'Glückwunsch an Blau!']) assert.ok(t.includes(erwartet), erwartet);
});

test('Siegerbild: Zwischenstand und ohne eindeutigen Sieger', () => {
  const c = aufzeichnung();
  zeichneSiegerbild(c, daten({ vorlaeufig: true }));
  assert.ok(c.texte.includes('Zwischenstand'));
  const d = aufzeichnung();
  zeichneSiegerbild(d, daten({ sieger: null }));
  assert.ok(d.texte.includes('Starkes Turnier!'));
});

test('Ergebnis-Reiter: „Siegerbild teilen“ ruft den Dienst mit dem Turnier', () => {
  const geteilt = [];
  const s = neueSeite({ dienste: { siegerbild: (t) => geteilt.push(t.id) } });
  const t = neuesTurnier({ name: 'Cup', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: ['', '', '', ''], teamFarben: ['blau', 'gruen', 'weiss', 'rot'], modus: 'liga' });
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}/ergebnis`);
  s.app.ctx.neuZeichnen();
  s.klick('[data-aktion="siegerbild"]');
  assert.deepEqual(geteilt, [t.id]);
  assert.ok(s.$$('.platzierung .trikot').length === 4);
});

test('Trikots in Spielplan und Tabelle in der Mannschaftsfarbe', () => {
  const s = neueSeite();
  const t = neuesTurnier({ name: 'Cup', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: ['', '', '', ''], teamFarben: ['blau', 'gruen', 'weiss', 'rot'], modus: 'liga' });
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}`);
  s.app.ctx.neuZeichnen();
  assert.equal(s.$$('[data-spiel="g1"] .trikot').length, 2);
  s.klick('[data-reiter="tabellen"]');
  assert.equal(s.$$('.tabelle .trikot').length, 4);
});

test('PDF mit Siegerbild als erste Seite', async () => {
  let t = neuesTurnier({ name: 'Cup', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: ['', '', '', ''], teamFarben: ['blau', 'gruen', 'weiss', 'rot'], modus: 'liga' });
  for (const x of t.spiele) t = setzeErgebnis(t, x.id, [1, 0]);
  // 1×1-PNG als Platzhalter für das gezeichnete Bild
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const ohne = Buffer.from(await erstellePdf(t).arrayBuffer()).toString('latin1');
  const mit = Buffer.from(await erstellePdf(t, { siegerbild: png }).arrayBuffer()).toString('latin1');
  assert.match(ohne, /\/Count 2/);
  assert.match(mit, /\/Count 3/);
  assert.match(mit, /\/Subtype \/Image/);
});

test('Siegerbild zeichnet die Siebenmeter-Zeile', () => {
  const c = aufzeichnung();
  zeichneSiegerbild(c, daten({ hinweise: ['Rot vor Grün nach Siebenmeterschießen 4:3'] }));
  assert.ok(c.texte.some((x) => x.includes('Rot vor Grün nach Siebenmeterschießen 4:3')));
});
