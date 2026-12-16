// Kein „null“ oder „undefined“ als sichtbarer Text – entsteht, wenn ein leeres Element per
// replaceChildren/append übergeben wird (der Browser schreibt es dann als Text hin).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueSeite } from './helfer-ui.js';
import { neuesTurnier, setzeErgebnis } from '../src/core/turnier.js';
import { speichere } from '../src/core/speicher.js';

const farben = ['blau', 'gruen', 'weiss', 'rot', 'gelb', 'schwarz', 'orange', 'lila'];
const liga = () => neuesTurnier({ name: 'L', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: ['', '', '', ''], teamFarben: farben.slice(0, 4), modus: 'liga' });
const gruppen = () => neuesTurnier({ name: 'G', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: Array(8).fill(''), teamFarben: farben, modus: 'gruppen-ko', gruppenAnzahl: 2 });

test('kein „null“/„undefined“ als Text auf allen Seiten', () => {
  for (const t0 of [liga(), gruppen()]) {
    let t = t0;
    for (const s of t.spiele.filter((x) => x.phase === 'gruppe').slice(0, 2)) t = setzeErgebnis(t, s.id, [1, 1]);
    const s = neueSeite();
    speichere(s.storage, t);
    const seiten = ['#/', '#/neu', `#/bearbeiten/${t.id}`, '#/toene', ...['plan', 'tabellen', 'ko', 'ergebnis'].map((r) => `#/t/${t.id}/${r}`), `#/t/${t.id}/spiel/${t.spiele[3].id}`];
    for (const hash of seiten) {
      s.app.navigiere(hash);
      s.app.ctx.neuZeichnen();
      const text = s.$('#app').textContent;
      assert.doesNotMatch(text, /null|undefined/, `${t.name} ${hash}`); // auch angeklebt wie „Tabellennull“
    }
  }
});
