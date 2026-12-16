import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueSeite } from './helfer-ui.js';
import { neuesTurnier, setzeErgebnis } from '../src/core/turnier.js';
import { speichere, ladeAlle } from '../src/core/speicher.js';
import { ladeToene } from '../src/ui/toene.js';

const namen = (n) => Array.from({ length: n }, (_, i) => `Verein ${i + 1}`);
const turnier = () => neuesTurnier({ name: 'Cup', datum: '2027-01-10', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: namen(8), zufall: () => 0.3 });
const nr = (id) => Number(id.slice(1));
const oeffne = (t, sid, storage) => { const s = neueSeite(storage ? { storage } : {}); if (!storage) speichere(s.storage, t); s.app.navigiere(`#/t/${t.id}/spiel/${sid}`); return s; };
const gespeichert = (s) => ladeAlle(s.storage)[0];

test('Anpfiff, Countdown-Töne und genau ein Endsignal', () => {
  const t = turnier();
  const s = oeffne(t, 'g1');
  assert.equal(s.$('#restzeit').textContent, '7:00');
  s.klick('[data-aktion="start"]');
  s.spule(425_000);
  const countdown = s.gespielt.filter((x) => x === 'piep');
  assert.equal(countdown.length, 9);
  assert.equal(s.gespielt.filter((x) => x === 'piep-letzter').length, 1);
  assert.equal(s.gespielt.filter((x) => x === 'pfiff').length, 1);
  assert.deepEqual(s.gespielt.slice(-2), ['piep-letzter', 'pfiff']);
  assert.equal(s.$('#restzeit').textContent, '0:00');
  assert.ok(s.$('.uhr').classList.contains('abgelaufen'));
});

test('Toneinstellungen werden beachtet', () => {
  const t = turnier();
  const s = neueSeite();
  speichere(s.storage, t);
  s.storage.setItem('turnierapp.toene', JSON.stringify({ endKlang: 'gong', countdownSek: 3, countdownKlang: 'holz', lautstaerke: 1 }));
  s.app.navigiere(`#/t/${t.id}/spiel/g1`);
  s.klick('[data-aktion="start"]');
  s.spule(421_000);
  assert.deepEqual(s.gespielt, ['holz', 'holz', 'piep-letzter', 'gong']);
});

test('Tore zählen sofort und werden gespeichert, nie unter 0', () => {
  const s = oeffne(turnier(), 'g1');
  s.klick('[data-aktion="start"]');
  s.klick('[data-aktion="tor-heim-plus"]'); s.klick('[data-aktion="tor-heim-plus"]');
  s.klick('[data-aktion="tor-gast-minus"]');
  assert.deepEqual(gespeichert(s).spiele[0].tore, [2, 0]);
  // jede Torzahl steht in der Spalte ihrer Mannschaft, unter Trikot und Namen
  const seiten = s.$$('.spielstand .seite');
  assert.equal(seiten.length, 2);
  assert.deepEqual(seiten.map((x) => x.querySelector('.tore-zahl').textContent), ['2', '0']);
  for (const x of seiten) {
    const kinder = [...x.children].map((k) => k.className);
    assert.ok(kinder.indexOf('name') < kinder.indexOf('tore-zahl') && kinder.indexOf('tore-zahl') < kinder.indexOf('tor-knoepfe'), kinder.join());
  }
  assert.equal(s.$('.spielstand .trenner').textContent, ':');
});

test('Neuladen mitten im Spiel zeigt die richtige Restzeit, kein nachgeholter Ton', () => {
  const t = turnier();
  const a = oeffne(t, 'g1');
  a.klick('[data-aktion="start"]');
  a.spule(100_000);
  const b = neueSeite({ storage: a.storage });
  b.zeit.jetzt = 410_500;
  b.app.navigiere(`#/t/${t.id}/spiel/g1`);
  assert.equal(b.$('#restzeit').textContent, '0:10');
  b.spule(410_750);
  assert.deepEqual(b.gespielt, []);
  b.spule(411_250);
  assert.deepEqual(b.gespielt, ['piep']);
});

test('Pause hält die Uhr an', () => {
  const s = oeffne(turnier(), 'g1');
  s.klick('[data-aktion="start"]');
  s.spule(60_000);
  s.klick('[data-aktion="pause"]');
  s.spule(200_000);
  assert.equal(s.$('#restzeit').textContent, '6:00');
  s.klick('[data-aktion="start"]');
  s.spule(260_000);
  assert.equal(s.$('#restzeit').textContent, '5:00');
});

test('Abpfiff übernimmt das Ergebnis; „Nächstes Spiel“ öffnet das folgende', () => {
  const t = turnier();
  const s = oeffne(t, 'g1');
  s.klick('[data-aktion="start"]');
  s.klick('[data-aktion="tor-gast-plus"]');
  s.spule(421_000);
  s.klick('[data-aktion="abpfiff"]');
  const g = gespeichert(s);
  assert.equal(g.spiele[0].status, 'beendet');
  assert.deepEqual(g.spiele[0].tore, [0, 1]);
  assert.equal(g.uhr, null);
  s.klick('[data-aktion="naechstes"]');
  assert.equal(s.window.location.hash, `#/t/${t.id}/spiel/g2`);
});

test('K.-o.-Unentschieden verlangt Siebenmeter vor der Übernahme', () => {
  let t = turnier();
  for (const x of t.spiele.filter((y) => y.phase === 'gruppe')) t = setzeErgebnis(t, x.id, nr(x.heim.team) < nr(x.gast.team) ? [1, 0] : [0, 1]);
  const hf = t.spiele.find((x) => x.phase === 'hf');
  const s = oeffne(t, hf.id);
  s.klick('[data-aktion="start"]');
  s.spule(421_000);
  s.klick('[data-aktion="abpfiff"]');
  assert.match(s.$('.fehler').textContent, /Siebenmeter/);
  assert.equal(gespeichert(s).spiele.find((x) => x.id === hf.id).status, 'laeuft');
  const [h, g] = s.$$('.siebenmeter input');
  s.tippe(h, '4'); s.tippe(g, '2');
  s.klick('[data-aktion="abpfiff"]');
  assert.deepEqual(gespeichert(s).spiele.find((x) => x.id === hf.id).siebenmeter, [4, 2]);
});

test('Bildschirm wird wach gehalten und beim Verlassen freigegeben', async () => {
  const s = oeffne(turnier(), 'g1');
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(s.wach.an, 1);
  s.app.navigiere('#/');
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(s.wach.an, 0);
});

test('Toneinstellungen: Ansicht speichert und spielt Probe', () => {
  const s = neueSeite();
  s.app.navigiere('#/toene');
  s.tippe('#t-end', 'hupe');
  s.tippe('#t-countdown-sek', '5');
  assert.deepEqual({ ...ladeToene(s.storage), lautstaerke: 0 }, { endKlang: 'hupe', countdownSek: 5, countdownKlang: 'piep', lautstaerke: 0 });
  s.klick('[data-probe="end"]');
  assert.deepEqual(s.gespielt, ['hupe']);
});
