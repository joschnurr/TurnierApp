// Oberfläche bei beschädigtem oder vollem Browserspeicher: nichts geht still verloren.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueSeite } from './helfer-ui.js';
import { fakeStorage } from './hilfe.js';

const K = 'turnierapp.turniere';

test('Startseite weist auf beschädigte Daten hin, sichert sie als Datei und verwirft sie erst nach Rückfrage', () => {
  const storage = fakeStorage(); storage.setItem(K, '[{"id":"a","name":"Sommercup"');
  const s = neueSeite({ storage });
  const dateien = [];
  s.window.URL.createObjectURL = (b) => { dateien.push(b); return 'blob:x'; };
  s.window.URL.revokeObjectURL = () => {};
  s.window.HTMLAnchorElement.prototype.click = function () { dateien.push(this.download); };
  assert.match(s.$('[data-rolle="defekt"]').textContent, /beschädigt/);
  s.klick('[data-aktion="defekt-sichern"]');
  assert.match(dateien[1], /\.txt$/);
  s.window.confirm = () => false; s.klick('[data-aktion="defekt-verwerfen"]');
  assert.ok(s.$('[data-rolle="defekt"]'));
  s.window.confirm = () => true; s.klick('[data-aktion="defekt-verwerfen"]');
  assert.equal(s.$('[data-rolle="defekt"]'), null);
});

test('ohne beschädigte Daten kein Hinweis', () => {
  assert.equal(neueSeite().$('[data-rolle="defekt"]'), null);
});

test('voller Speicher beim Anlegen: Meldung im Formular statt stiller Fehler', () => {
  const storage = fakeStorage();
  const s = neueSeite({ storage });
  s.klick('[data-aktion="neu"]');
  storage.setItem = () => { throw new Error('QuotaExceededError'); };
  s.klick('#f-speichern');
  assert.match(s.$('#app').textContent, /Speicher.*voll/);
  assert.equal(s.window.location.hash, '#/neu');
});
