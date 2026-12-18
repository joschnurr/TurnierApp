// Zufällige Auslosung sichtbar machen und neu auslosen können.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueSeite } from './helfer-ui.js';
import { ladeAlle } from '../src/core/speicher.js';

const achtMitGruppen = (s) => {
  s.app.navigiere('#/neu');
  for (let i = 0; i < 4; i++) s.klick('[data-aktion="team-plus"]');
  s.tippe('#f-modus', 'gruppen-ko');
};
const gruppenText = (s) => s.$$('.auslosung-vorschau .los-gruppe').map((g) => [...g.querySelectorAll('.los-team')].map((x) => x.textContent).sort().join(','));

test('zufällig: Einteilung wird angezeigt, gleich groß, und so gespeichert', () => {
  const s = neueSeite();
  achtMitGruppen(s);
  const gruppen = s.$$('.auslosung-vorschau .los-gruppe');
  assert.equal(gruppen.length, 2);
  assert.deepEqual(gruppen.map((g) => g.querySelectorAll('.los-team').length), [4, 4]);
  assert.match(gruppen[0].textContent, /Gruppe A/);
  assert.equal(gruppen[0].querySelectorAll('.trikot').length, 4);
  const angezeigt = gruppenText(s);
  s.klick('#f-speichern');
  const t = ladeAlle(s.storage)[0];
  const name = (id) => t.teams.find((x) => x.id === id).name;
  assert.deepEqual(['A', 'B'].map((g) => t.gruppen[g].map(name).sort().join(',')), angezeigt);
});

test('„Neu auslosen“ ändert die Einteilung (bei gleicher Gruppengröße)', () => {
  const s = neueSeite();
  achtMitGruppen(s);
  const vorher = gruppenText(s).join('|');
  let anders = false;
  for (let i = 0; i < 20 && !anders; i++) { s.klick('[data-aktion="neu-auslosen"]'); anders = gruppenText(s).join('|') !== vorher; }
  assert.ok(anders, 'Neu auslosen ändert nichts');
  assert.deepEqual(s.$$('.auslosung-vorschau .los-gruppe').map((g) => g.querySelectorAll('.los-team').length), [4, 4]);
});

test('Mannschaft dazu → neu ausgelost und wieder ausgeglichen; Namensänderung erscheint ohne neue Auslosung', () => {
  const s = neueSeite();
  achtMitGruppen(s);
  s.klick('[data-aktion="team-plus"]'); // 9
  assert.deepEqual(s.$$('.auslosung-vorschau .los-gruppe').map((g) => g.querySelectorAll('.los-team').length).sort(), [4, 5]);
  const vorher = gruppenText(s).join('|');
  s.tippe(s.$$('.team-name')[0], 'FC Süd');
  assert.match(s.$('.auslosung-vorschau').textContent, /FC Süd/);
  assert.equal(gruppenText(s).join('|').replace('FC Süd', s.$$('.team-farbe')[0].selectedOptions[0].textContent).split('|').map((g) => g.split(',').sort().join(',')).join('|'),
    vorher.split('|').map((g) => g.split(',').sort().join(',')).join('|'));
});

test('von Hand übernimmt die aktuelle Auslosung; jeder gegen jeden zeigt keine Auslosung', () => {
  const s = neueSeite();
  achtMitGruppen(s);
  const angezeigt = gruppenText(s);
  s.klick('#f-hand');
  assert.equal(s.$('.auslosung-vorschau'), null);
  const proGruppe = ['A', 'B'].map((g) => s.$$('.teams li').filter((li) => li.querySelector('.team-gruppe').value === g)
    .map((li) => li.querySelector('.team-name').value || li.querySelector('.team-name').placeholder).sort().join(','));
  assert.deepEqual(proGruppe, angezeigt);
  s.tippe('#f-modus', 'liga');
  assert.equal(s.$('.auslosung-vorschau'), null);
});
