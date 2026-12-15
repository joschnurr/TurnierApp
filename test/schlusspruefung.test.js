// Tests zu den Befunden der Schlussprüfung (Critical 1, Important 1–5 und hochgestufte Punkte).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { neueSeite } from './helfer-ui.js';
import { neuesTurnier, anpfiff, tor, abbrechen, dupliziere } from '../src/core/turnier.js';
import { speichere, ladeAlle, importiere } from '../src/core/speicher.js';
import { pdfText } from '../src/core/auswertung.js';
import { freischalten, tonBereit } from '../src/ui/toene.js';
import { halteWach, loesen } from '../src/ui/wach.js';
import { build } from '../build.mjs';

const namen = (n) => Array.from({ length: n }, (_, i) => `Verein ${i + 1}`);
const turnier = () => neuesTurnier({ name: 'Cup', datum: '2027-01-10', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: namen(8), zufall: () => 0.3 });
const seiteMit = (t, hash, opt = {}) => { const s = neueSeite(opt); speichere(s.storage, t); s.app.navigiere(hash); s.app.ctx.neuZeichnen(); return s; };
const gespeichert = (s) => ladeAlle(s.storage)[0];

test('Critical 1: Abpfiff ertönt auch auf Spielplan und Startseite, Spielplan zeigt die laufende Uhr', () => {
  const t = turnier();
  const s = seiteMit(t, `#/t/${t.id}/spiel/g1`);
  s.klick('[data-aktion="start"]');
  s.app.navigiere(`#/t/${t.id}`);
  s.spule(300_000);
  assert.match(s.$('.laufend').textContent, /2:00/);
  s.spule(421_000);
  assert.deepEqual(s.gespielt.filter((x) => x === 'pfiff'), ['pfiff']);
  assert.match(s.$('.laufend').textContent, /abgelaufen/i);
  // auch auf der Startseite
  const b = seiteMit(turnier(), '#/');
  const t2 = anpfiff(ladeAlle(b.storage)[0], 'g1', 0);
  speichere(b.storage, t2);
  b.spule(421_000);
  assert.ok(b.gespielt.includes('pfiff'));
});

test('Critical 1: kein Endsignal nach vorzeitigem Beenden', () => {
  const t = turnier();
  const s = seiteMit(t, `#/t/${t.id}/spiel/g1`);
  s.klick('[data-aktion="start"]');
  s.spule(100_000);
  s.window.confirm = () => true;
  s.klick('[data-aktion="abpfiff"]');
  s.spule(500_000);
  assert.deepEqual(s.gespielt, []);
});

test('Important 1: Ton-Hinweis in der Uhr, wenn der Ton gesperrt oder auf 0 ist', () => {
  const t = turnier();
  const gesperrt = seiteMit(t, `#/t/${t.id}/spiel/g1`, { dienste: { tonBereit: () => false } });
  assert.ok(gesperrt.$('.ton-hinweis'));
  const frei = seiteMit(t, `#/t/${t.id}/spiel/g1`, { dienste: { tonBereit: () => true } });
  assert.equal(frei.$('.ton-hinweis'), null);
  const leise = neueSeite({ dienste: { tonBereit: () => true } });
  leise.storage.setItem('turnierapp.toene', JSON.stringify({ lautstaerke: 0 }));
  speichere(leise.storage, t);
  leise.app.navigiere(`#/t/${t.id}/spiel/g1`);
  assert.match(leise.$('.ton-hinweis').textContent, /Lautstärke/);
});

test('Important 1: freischalten weckt einen unterbrochenen Audio-Kontext wieder auf', () => {
  let weckrufe = 0;
  class Ctx { constructor() { this.state = 'suspended'; } resume() { weckrufe++; this.state = 'running'; return Promise.resolve(); } }
  const fenster = { AudioContext: Ctx, navigator: {} };
  const k = freischalten(fenster);
  assert.equal(tonBereit(), true);
  k.state = 'interrupted';
  assert.equal(tonBereit(), false);
  freischalten(fenster);
  assert.equal(weckrufe, 2);
  assert.equal(tonBereit(), true);
});

test('Important 2: angepfiffenes Spiel abbrechen → wieder offen, ohne Ergebnis', () => {
  let t = anpfiff(turnier(), 'g1', 0);
  t = tor(t, 'g1', 'heim', 1);
  t = abbrechen(t, 'g1');
  const s = t.spiele[0];
  assert.deepEqual([s.status, s.tore, s.heimTeam, s.gastTeam, t.uhr], ['offen', null, null, null, null]);
  const u = seiteMit(turnier(), '#/');
  const id = ladeAlle(u.storage)[0].id;
  u.app.navigiere(`#/t/${id}/spiel/g1`);
  u.klick('[data-aktion="start"]');
  u.window.confirm = () => true;
  u.klick('[data-aktion="abbrechen"]');
  assert.equal(gespeichert(u).spiele[0].status, 'offen');
  assert.equal(gespeichert(u).uhr, null);
});

test('Important 3: Homescreen-App vor iOS 18.4 nutzt zusätzlich das stumme Video', async () => {
  const lock = { request: async () => ({ release: async () => {} }) };
  const doc = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} };
  let videoAn = 0;
  class V { enable() { videoAn++; return Promise.resolve(); } disable() { videoAn--; } }
  const alt = { standalone: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)', wakeLock: lock };
  assert.equal(await halteWach({ navigator: alt, document: doc, NoSleep: V }), 'wakelock+video');
  assert.equal(videoAn, 1);
  await loesen();
  assert.equal(videoAn, 0);
  const neu = { ...alt, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X)' };
  assert.equal(await halteWach({ navigator: neu, document: doc, NoSleep: V }), 'wakelock');
  await loesen();
});

test('Important 4: PDF-Text auf Latin-1 umschreiben, Umlaute bleiben', () => {
  // ó gehört zu Latin-1 und bleibt; ź nicht → z
  assert.equal(pdfText('Beşiktaş – „Łódź“ 5 €'), 'Besiktas - "Lódz" 5 EUR');
  assert.equal(pdfText('Grün-Weiß Öhringen'), 'Grün-Weiß Öhringen');
});

test('Important 5: Duplizieren mit neuem Datum und neuer Auslosung', () => {
  const t = turnier();
  const d = dupliziere(t, 'Cup 2028', { datum: '2028-01-09', zufall: () => 0.9 });
  assert.equal(d.datum, '2028-01-09');
  assert.deepEqual(d.teams.map((x) => x.name), t.teams.map((x) => x.name));
  assert.notDeepEqual(d.gruppen, t.gruppen);
  assert.equal(d.spiele.length, 18);
});

test('Important 5: Bearbeiten, solange kein Spiel begonnen hat', () => {
  const t = turnier();
  const s = seiteMit(t, '#/');
  s.klick('[data-aktion="bearbeiten"]');
  assert.equal(s.$('#f-name').value, 'Cup');
  assert.equal(s.$$('.team-name')[0].value, 'Verein 1');
  s.tippe('#f-spielzeit', '8:00');
  s.tippe(s.$$('.team-name')[0], 'Verein Eins');
  s.klick('#f-speichern');
  const alle = ladeAlle(s.storage);
  assert.equal(alle.length, 1);
  assert.equal(alle[0].id, t.id);
  assert.equal(alle[0].spielzeitSek, 480);
  assert.ok(alle[0].teams.some((x) => x.name === 'Verein Eins'));
  const b = seiteMit(anpfiff(turnier(), 'g1', 0), '#/');
  assert.equal(b.$('[data-aktion="bearbeiten"]'), null);
});

test('hochgestuft: Service Worker lädt beim Installieren am HTTP-Cache vorbei', async () => {
  const ziel = mkdtempSync(join(tmpdir(), 'turnier-'));
  await build(ziel);
  assert.match(readFileSync(join(ziel, 'sw.js'), 'utf8'), /cache: 'reload'/);
});

test('hochgestuft: Import prüft die Form, kaputte Einträge legen die Startseite nicht lahm', () => {
  assert.throws(() => importiere('{"app":"TurnierApp","formatVersion":1,"turnier":{"id":"x"}}'), /keine TurnierApp-Datei/);
  const s = neueSeite();
  s.storage.setItem('turnierapp.turniere', JSON.stringify([{ id: 'kaputt' }, turnier()]));
  s.app.navigiere('#/neu'); s.app.navigiere('#/');
  assert.equal(s.$$('.karte').length, 1);
});

test('hochgestuft: „✎ Ergebnis“ bei laufendem Spiel fragt nach', () => {
  const t = anpfiff(turnier(), 'g1', 0);
  const s = seiteMit(t, `#/t/${t.id}`);
  s.window.confirm = () => false;
  s.klick(s.$('[data-spiel="g1"] [data-aktion="korrigieren"]'));
  assert.equal(s.$('.ergebnis-eingabe'), null);
  s.window.confirm = () => true;
  s.klick(s.$('[data-spiel="g1"] [data-aktion="korrigieren"]'));
  assert.ok(s.$('.ergebnis-eingabe'));
});
