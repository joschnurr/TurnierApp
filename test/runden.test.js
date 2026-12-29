import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neuesTurnier, setzeErgebnis, neueRunde, rundenVon, rundeFertig, anpfiff, setzeStartpaarung } from '../src/core/turnier.js';
import { anstosszeiten } from '../src/core/spielplan.js';
import { tabelle } from '../src/core/tabelle.js';
import { endplatzierung } from '../src/core/ko.js';
import { restMs } from '../src/core/uhr.js';
import { auswertung } from '../src/core/auswertung.js';
import { neueSeite } from './helfer-ui.js';
import { speichere, ladeAlle } from '../src/core/speicher.js';

const liga = () => neuesTurnier({ name: 'Tag', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: ['Blau', 'Grün', 'Weiß', 'Rot'], modus: 'liga' });
const name = (t, id) => t.teams.find((x) => x.id === id).name;
const alleSpielen = (t, runde, wer = 'Blau') => {
  for (const s of t.spiele.filter((x) => (x.runde ?? 1) === runde)) {
    const heimGewinnt = name(t, s.heim.team) === wer || name(t, s.gast.team) !== wer;
    t = setzeErgebnis(t, s.id, heimGewinnt ? [2, 1] : [1, 2]);
  }
  return t;
};

test('ältere Turniere: eine Runde aus den Turnierfeldern', () => {
  const t = liga();
  assert.deepEqual(rundenVon(t), [{ nr: 1, spielzeitSek: 420, pauseSek: 120, start: '10:00' }]);
});

test('neue Runde erst, wenn alle Spiele beendet sind', () => {
  const t = liga();
  assert.equal(rundeFertig(t), false);
  assert.throws(() => neueRunde(t, { spielzeitSek: 300, pauseSek: 60, start: '11:00' }), /noch nicht alle Spiele/);
});

test('neue Runde: 6 Spiele, eigene Spielzeit, Heim/Gast getauscht, eindeutige IDs', () => {
  let t = alleSpielen(liga(), 1);
  t = neueRunde(t, { spielzeitSek: 300, pauseSek: 60, start: '11:00' }, () => 0.4);
  assert.equal(t.spiele.length, 12);
  const r2 = t.spiele.filter((s) => s.runde === 2);
  assert.equal(r2.length, 6);
  assert.equal(new Set(t.spiele.map((s) => s.id)).size, 12);
  assert.ok(r2.every((s) => s.status === 'offen' && s.phase === 'gruppe'));
  const r1 = t.spiele.filter((s) => (s.runde ?? 1) === 1);
  for (const s of r2) {
    const vorher = r1.find((x) => [x.heim.team, x.gast.team].sort().join() === [s.heim.team, s.gast.team].sort().join());
    assert.equal(s.heim.team, vorher.gast.team, 'Heim und Gast getauscht');
  }
  assert.deepEqual(rundenVon(t)[1], { nr: 2, spielzeitSek: 300, pauseSek: 60, start: '11:00' });
  const z = anstosszeiten(t);
  assert.equal(z.get(r2[0].id), '11:00');
  assert.equal(z.get(r2[1].id), '11:06');
  assert.equal(z.get(r1[1].id), '10:09');
});

test('neue Runde übernimmt die Reihenfolge der Vorrunde samt Startpaarung, Heim/Gast getauscht', () => {
  let t = liga();
  const id = (n) => t.teams.find((x) => x.name === n).id;
  t = setzeStartpaarung(t, id('Rot'), id('Grün'));
  t = alleSpielen(t, 1);
  t = neueRunde(t, { spielzeitSek: 300, pauseSek: 60, start: '11:00' });
  const paare = (r) => t.spiele.filter((x) => (x.runde ?? 1) === r).map((x) => [x.heim.team, x.gast.team]);
  assert.deepEqual(paare(2), paare(1).map(([h, g]) => [g, h]));
  assert.deepEqual(paare(2)[0], [id('Grün'), id('Rot')]);
  t = neueRunde(alleSpielen(t, 2), { spielzeitSek: 300, pauseSek: 60, start: '12:00' });
  assert.deepEqual(paare(3), paare(1));
  assert.equal(new Set(t.spiele.map((x) => x.id)).size, 18);
  assert.ok(t.spiele.filter((x) => x.runde === 3).every((x) => /^r3-g\d+$/.test(x.id)));
});

test('Uhr der Runde 2 nutzt deren Spielzeit', () => {
  let t = neueRunde(alleSpielen(liga(), 1), { spielzeitSek: 300, pauseSek: 60, start: '11:00' });
  const s = t.spiele.find((x) => x.runde === 2);
  t = anpfiff(t, s.id, 0);
  assert.equal(restMs(t.uhr, 0), 300_000);
});

test('Tageswertung zählt alle Runden, Rundentabellen nur ihre Spiele', () => {
  let t = alleSpielen(liga(), 1, 'Blau');
  t = neueRunde(t, { spielzeitSek: 300, pauseSek: 60, start: '11:00' });
  t = alleSpielen(t, 2, 'Rot');
  const gesamt = tabelle(t, 'A').zeilen;
  assert.ok(gesamt.every((z) => z.sp === 6));
  const r1 = tabelle(t, 'A', { runde: 1 }).zeilen;
  const r2 = tabelle(t, 'A', { runde: 2 }).zeilen;
  assert.ok(r1.every((z) => z.sp === 3));
  assert.equal(name(t, r1[0].teamId), 'Blau');
  assert.equal(name(t, r2[0].teamId), 'Rot');
  assert.deepEqual(endplatzierung(t).map((p) => p.teamId), gesamt.map((z) => z.teamId));
});

test('Auswertung mit Runden: Tageswertung, je Runde eine Tabelle, Spiele mit Runde', () => {
  let t = alleSpielen(liga(), 1);
  t = alleSpielen(neueRunde(t, { spielzeitSek: 300, pauseSek: 60, start: '11:00' }), 2);
  const a = auswertung(t);
  assert.deepEqual(a.tabellen.map((x) => x.titel), ['Tageswertung', 'Runde 1 (7:00 min)', 'Runde 2 (5:00 min)']);
  assert.equal(a.spiele.length, 12);
  assert.equal(a.spiele[6].phaseText, 'Runde 2');
  assert.equal(a.spiele[0].phaseText, 'Runde 1');
});

test('Oberfläche: „Nächste Runde“ nach dem letzten Spiel, Tageswertung in den Tabellen', () => {
  const t = alleSpielen(liga(), 1);
  const s = neueSeite();
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}`);
  s.klick('[data-aktion="naechste-runde"]');
  assert.equal(s.$('#r-spielzeit').value, '7:00');
  assert.equal(s.$('#r-start').value, '10:54'); // letztes Spiel 10:45 + 7:00 + 2:00
  s.tippe('#r-spielzeit', '5:00');
  s.klick('[data-aktion="runde-anlegen"]');
  const g = ladeAlle(s.storage)[0];
  assert.equal(g.spiele.length, 12);
  assert.match(s.$('#app').textContent, /Runde 2 · 5:00/);
  s.klick('[data-reiter="tabellen"]');
  assert.ok(s.$('[data-runde="gesamt"]'));
  assert.ok(s.$('[data-runde="1"]'));
  assert.ok(s.$('[data-runde="2"]'));
  assert.match(s.$('[data-runde="gesamt"] h2').textContent, /Tageswertung/);
});

test('Oberfläche: kein „Nächste Runde“ bei offenen Spielen oder im Gruppenmodus', () => {
  const s = neueSeite();
  const t = liga();
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}`);
  assert.equal(s.$('[data-aktion="naechste-runde"]'), null);
});
