import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueSeite } from './helfer-ui.js';
import { neuesTurnier, setzeErgebnis } from '../src/core/turnier.js';
import { speichere, ladeAlle } from '../src/core/speicher.js';

const namen = (n) => Array.from({ length: n }, (_, i) => `Verein ${i + 1}`);
const basis = (extra = {}) => neuesTurnier({ name: 'Cup', datum: '2027-01-10', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: namen(8), zufall: () => 0.3, ...extra });
const nr = (id) => Number(id.slice(1));
const seiteMit = (t, hash = `#/t/${t.id}`) => { const s = neueSeite(); speichere(s.storage, t); s.app.navigiere(hash); return s; };
const zeile = (s, id) => s.$(`[data-spiel="${id}"]`);
const gespeichert = (s) => ladeAlle(s.storage)[0];
const gruppenFertig = (t) => {
  for (const x of t.spiele.filter((y) => y.phase === 'gruppe')) t = setzeErgebnis(t, x.id, nr(x.heim.team) < nr(x.gast.team) ? [2, 0] : [0, 2]);
  return t;
};

test('Spielplan zeigt Zeiten, Gruppenspiele mit Namen, K.-o. mit Platzhaltern', () => {
  const t = basis();
  const s = seiteMit(t);
  assert.match(zeile(s, 'g1').textContent, /10:00/);
  assert.match(zeile(s, 'g1').textContent, /Verein/);
  const hf1 = t.spiele.find((x) => x.phase === 'hf');
  assert.match(zeile(s, hf1.id).textContent, /1\. Gruppe A/);
  assert.match(zeile(s, hf1.id).textContent, /2\. Gruppe B/);
  assert.match(zeile(s, 'k6').textContent, /Finale/);
  assert.match(zeile(s, 'k6').textContent, /Sieger Halbfinale 1/);
});

test('nach fertigen Gruppen stehen im Halbfinale die Namen', () => {
  const t = gruppenFertig(basis());
  const s = seiteMit(t);
  const hf1 = t.spiele.find((x) => x.phase === 'hf');
  assert.doesNotMatch(zeile(s, hf1.id).textContent, /Gruppe A/);
  assert.match(zeile(s, hf1.id).textContent, /Verein \d/);
});

test('Ergebnis korrigieren aktualisiert die Tabelle', () => {
  const s = seiteMit(basis());
  s.klick(zeile(s, 'g1').querySelector('[data-aktion="korrigieren"]'));
  const [h, g] = s.$$('.ergebnis-eingabe input');
  s.tippe(h, '3'); s.tippe(g, '1');
  s.klick('[data-aktion="ergebnis-speichern"]');
  const t = gespeichert(s);
  assert.deepEqual(t.spiele[0].tore, [3, 1]);
  assert.match(zeile(s, 'g1').textContent, /3\s*:\s*1/);
  s.klick('[data-reiter="tabellen"]');
  const sieger = t.teams.find((x) => x.id === t.spiele[0].heimTeam).name;
  const tab = s.$(`[data-gruppe="${t.spiele[0].gruppe}"]`);
  assert.equal(tab.querySelector('tbody tr td:nth-child(2)').textContent, sieger);
});

test('Gleichstand: Los-Knopf, Reihenfolge antippen, Tabelle folgt', () => {
  let t = neuesTurnier({ name: 'Liga', datum: '2027-01-10', start: '10:00', spielzeitSek: 420, pauseSek: 60, teamNamen: namen(4), modus: 'liga' });
  for (const x of t.spiele) t = setzeErgebnis(t, x.id, [0, 0]);
  const s = seiteMit(t, `#/t/${t.id}/tabellen`);
  s.klick('[data-aktion="los"]');
  for (const n of ['Verein 3', 'Verein 1', 'Verein 4', 'Verein 2']) s.klick(s.$$('[data-los-team]').find((b) => b.textContent === n));
  const reihe = s.$$('[data-gruppe="A"] tbody tr td:nth-child(2)').map((e) => e.textContent);
  assert.deepEqual(reihe, ['Verein 3', 'Verein 1', 'Verein 4', 'Verein 2']);
  assert.equal(s.$('[data-aktion="los"]'), null);
});

test('Spiel nach oben verschieben ändert die Anstoßzeit', () => {
  const s = seiteMit(basis());
  s.klick(zeile(s, 'g2').querySelector('[data-aktion="hoch"]'));
  assert.equal(gespeichert(s).spiele[0].id, 'g2');
  assert.match(zeile(s, 'g2').textContent, /10:00/);
  assert.match(zeile(s, 'g1').textContent, /10:09/);
});

test('Konflikt wird angezeigt', () => {
  let t = gruppenFertig(basis());
  const hf1 = t.spiele.find((x) => x.phase === 'hf');
  t = setzeErgebnis(t, hf1.id, [1, 0]);
  const erster = t.spiele.find((x) => x.id === hf1.id).heimTeam;
  const g = t.spiele.find((x) => x.phase === 'gruppe' && (x.heim.team === erster || x.gast.team === erster));
  t = setzeErgebnis(t, g.id, g.heim.team === erster ? [0, 9] : [9, 0]);
  const s = seiteMit(t);
  assert.ok(zeile(s, hf1.id).classList.contains('konflikt'));
  assert.match(zeile(s, hf1.id).textContent, /passt nicht mehr/);
});

test('Reiter Ergebnis: vorläufig bis alle Spiele beendet, PDF-Knopf', () => {
  const s = seiteMit(basis());
  s.klick('[data-reiter="ergebnis"]');
  assert.match(s.$('#app').textContent, /vorläufig/i);
  assert.ok(s.$('[data-aktion="pdf"]'));
});
