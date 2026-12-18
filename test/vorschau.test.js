// Vorschau beim Anlegen: Zahl der Spiele, Dauer und voraussichtliches Ende; Pause-Vorgabe 1 Minute.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spielAnzahl, turnierDauerSek } from '../src/core/turnier.js';
import { neueSeite } from './helfer-ui.js';

const e = (extra) => ({ teamNamen: Array(4).fill(''), modus: 'liga', gruppenAnzahl: 1, finale: false, platzierungsspiele: false, ...extra });

test('spielAnzahl: jeder gegen jeden, mit Finale, Gruppen mit K.-o. und Platzierungsspielen', () => {
  assert.equal(spielAnzahl(e({})), 6);
  assert.equal(spielAnzahl(e({ teamNamen: Array(5).fill('') })), 10);
  assert.equal(spielAnzahl(e({ finale: true })), 7);
  const g = (n, anzahl, platz) => spielAnzahl(e({ teamNamen: Array(n).fill(''), modus: 'gruppen-ko', gruppenAnzahl: anzahl, platzierungsspiele: platz }));
  assert.equal(g(8, 2, true), 18); // 2×6 Gruppe + p7, p5, 2×HF, p3, Finale
  assert.equal(g(8, 2, false), 16);
  assert.equal(g(6, 2, true), 11); // 2×3 + p5 + 2×HF + p3 + Finale
  assert.equal(g(5, 2, true), 8); // 3/2: 3+1 + 2×HF + p3 + Finale, kein Platz 5
  assert.equal(g(8, 4, true), 12); // 4×1 + 4×VF + 2×HF + p3 + Finale
  assert.equal(spielAnzahl(e({ teamNamen: ['', ''] })), 0); // ungültig → 0
});

test('turnierDauerSek: Spiele × Spielzeit + Pausen dazwischen', () => {
  assert.equal(turnierDauerSek(6, 420, 60), 6 * 420 + 5 * 60);
  assert.equal(turnierDauerSek(0, 420, 60), 0);
});

test('Anlegen: Pause-Vorgabe 1:00 und Vorschau folgt jeder Änderung', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  assert.equal(s.$('#f-pause').value, '1:00');
  s.tippe('#f-start', '10:00');
  const text = () => s.$('.turnier-vorschau').textContent;
  assert.match(text(), /6 Spiele/);
  assert.match(text(), /Dauer 47 min/); // 6×7 + 5×1
  assert.match(text(), /Ende ca\. 10:47/);
  s.klick('[data-aktion="team-plus"]');
  assert.match(text(), /10 Spiele/);
  s.tippe('#f-modus', 'gruppen-ko');
  assert.match(text(), /8 Spiele/); // 5 Teams, 2 Gruppen 3/2
  for (let i = 0; i < 3; i++) s.klick('[data-aktion="team-plus"]');
  assert.match(text(), /18 Spiele/);
  s.klick('#f-platzierung');
  assert.match(text(), /16 Spiele/);
  s.klick(s.$('#f-pause').closest('.zeitwahl').querySelector('[data-schritt="+"]'));
  assert.match(text(), /Dauer 2 h 15 min/); // 16×7 + 15×1,5 = 134,5 min, aufgerundet
});

test('Gruppen von Hand: Umsetzen einer Mannschaft ändert die Vorschau', () => {
  const s = neueSeite();
  s.app.navigiere('#/neu');
  for (let i = 0; i < 2; i++) s.klick('[data-aktion="team-plus"]'); // 6
  s.tippe('#f-modus', 'gruppen-ko');
  s.klick('#f-hand');
  const wahl = s.$$('.team-gruppe');
  wahl.forEach((w, i) => s.tippe(w, i < 3 ? 'A' : 'B')); // 3/3: 3+3 Gruppenspiele + p5 + 2 HF + p3 + F = 11
  assert.match(s.$('.turnier-vorschau').textContent, /11 Spiele/);
  s.tippe(wahl[3], 'A'); // 4/2: 6 + 1 Gruppenspiele, kein Platz 5, 2 HF + p3 + F → 11
  s.tippe(wahl[4], 'A'); // 5/1 (beim Speichern abgelehnt), Vorschau zählt trotzdem: 10 + 0 + 4 → 14
  assert.match(s.$('.turnier-vorschau').textContent, /14 Spiele/);
});
