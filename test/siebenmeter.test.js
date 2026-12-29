// Entscheidungs-Siebenmeterschießen bei Gleichstand in der Tabelle (Variante A) und
// die Umbenennung Neunmeter → Siebenmeter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neuesTurnier, setzeErgebnis, setzeSiebenmeter } from '../src/core/turnier.js';
import { tabelle } from '../src/core/tabelle.js';
import { parseTurnier, speichere, ladeAlle } from '../src/core/speicher.js';
import { auswertung } from '../src/core/auswertung.js';
import { ergebnisText } from '../src/core/texte.js';
import { neueSeite } from './helfer-ui.js';

const liga = () => neuesTurnier({ name: 'Tag', datum: '2027-06-01', start: '10:00', spielzeitSek: 420, pauseSek: 120, teamNamen: ['', '', '', ''], teamFarben: ['blau', 'gruen', 'weiss', 'rot'], modus: 'liga' });
const id = (t, name) => t.teams.find((x) => x.name === name).id;
// Blau gewinnt alles 1:0, sonst 0:0 → Grün, Weiß, Rot exakt gleich; mit Zusatz Grün–Rot gleich
function mitGleichstand(paar = false) {
  let t = liga();
  const blau = id(t, 'Blau');
  for (const s of t.spiele) {
    const h = s.heim.team; const g = s.gast.team;
    let tore = h === blau ? [1, 0] : g === blau ? [0, 1] : [0, 0];
    // Weiß schlägt alle außer Blau knapp → nur Grün und Rot bleiben gleich
    if (paar && [h, g].includes(id(t, 'Weiß')) && ![h, g].includes(blau)) tore = h === id(t, 'Weiß') ? [1, 0] : [0, 1];
    t = setzeErgebnis(t, s.id, tore);
  }
  return t;
}

test('Siebenmeter entscheidet einen Zweier-Gleichstand und wird festgehalten', () => {
  let t = mitGleichstand(true);
  const [gruen, rot] = [id(t, 'Grün'), id(t, 'Rot')];
  assert.deepEqual(tabelle(t, 'A').offen.map((g) => [...g].sort()), [[gruen, rot].sort()]);
  t = setzeSiebenmeter(t, 'A', [rot, gruen], [4, 3]);
  const z = tabelle(t, 'A');
  assert.deepEqual(z.offen, []);
  assert.deepEqual(z.zeilen.map((x) => x.teamId).slice(2), [rot, gruen]);
  assert.deepEqual(t.entscheidungen, [{ gruppe: 'A', teams: [rot, gruen], tore: [4, 3] }]);
  // erneut eingetragen (Korrektur) ersetzt den alten Eintrag
  t = setzeSiebenmeter(t, 'A', [gruen, rot], [5, 4]);
  assert.equal(t.entscheidungen.length, 1);
  assert.deepEqual(tabelle(t, 'A').zeilen.map((x) => x.teamId).slice(2), [gruen, rot]);
});

test('Siebenmeter: Gleichstand im Ergebnis und fremde Mannschaften werden abgelehnt', () => {
  const t = mitGleichstand(true);
  const [gruen, rot, blau] = [id(t, 'Grün'), id(t, 'Rot'), id(t, 'Blau')];
  assert.throws(() => setzeSiebenmeter(t, 'A', [gruen, rot], [3, 3]), /Sieger/);
  assert.throws(() => setzeSiebenmeter(t, 'A', [gruen, blau], [3, 2]), /Gleichstand/);
});

test('Auswertung nennt die Entscheidung', () => {
  let t = mitGleichstand(true);
  t = setzeSiebenmeter(t, 'A', [id(t, 'Rot'), id(t, 'Grün')], [4, 3]);
  assert.deepEqual(auswertung(t).hinweise, ['Gleichstand Rot – Grün: entschieden durch Siebenmeterschießen 4:3']);
});

test('Umbenennung: Ergebnistext „n. 7m“, alte Dateien mit neunmeter werden übernommen', () => {
  assert.equal(ergebnisText({ tore: [2, 2], siebenmeter: [4, 3] }, ':'), '2:2 (4:3 n. 7m)');
  const t = liga();
  const alt = { ...t, spiele: t.spiele.map((s, i) => { const { siebenmeter, ...rest } = s; return i === 0 ? { ...rest, neunmeter: [5, 4] } : { ...rest, neunmeter: null }; }) };
  const neu = parseTurnier(alt);
  assert.deepEqual(neu.spiele[0].siebenmeter, [5, 4]);
  assert.ok(neu.spiele.every((s) => !('neunmeter' in s)));
});

test('Oberfläche: Hinweis im Spielplan, Eingabe in den Tabellen', () => {
  const t = mitGleichstand(true);
  const s = neueSeite();
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}`);
  s.app.ctx.neuZeichnen();
  assert.match(s.$('.hinweis-siebenmeter').textContent, /Gleichstand.*Grün.*Rot|Gleichstand.*Rot.*Grün/);
  assert.match(s.$('.hinweis-siebenmeter').textContent, /Siebenmeterschießen/);
  s.klick('.hinweis-siebenmeter button');
  s.klick('[data-aktion="siebenmeter"]');
  const [a, b] = s.$$('.siebenmeter-eingabe input');
  const namen = s.$$('.siebenmeter-eingabe label').map((l) => l.textContent);
  s.tippe(a, '4'); s.tippe(b, '2');
  s.klick('[data-aktion="siebenmeter-speichern"]');
  const g = ladeAlle(s.storage)[0];
  assert.equal(g.entscheidungen.length, 1);
  const sieger = namen[0].replace(/\s.*$/, '');
  const reihe = s.$$('[data-gruppe="A"] tbody tr td:nth-child(2)').map((e) => e.textContent);
  assert.equal(reihe[2], sieger);
  assert.equal(s.$('[data-aktion="siebenmeter"]'), null);
});

test('Oberfläche: Uhr und Korrektur sprechen von Siebenmeter', async () => {
  const { readFileSync } = await import('node:fs');
  for (const datei of ['src/ui/plan.js', 'src/ui/uhr-ansicht.js', 'src/core/turnier.js', 'src/core/texte.js']) {
    assert.doesNotMatch(readFileSync(new URL(`../${datei}`, import.meta.url), 'utf8'), /[Nn]eunmeter/, datei);
  }
});

test('Siegerbild nennt die Entscheidung per Siebenmeter', async () => {
  const { siegerbildDaten } = await import('../src/core/siegerbild-daten.js');
  let t = mitGleichstand(true);
  assert.deepEqual(siegerbildDaten(t).hinweise, []);
  t = setzeSiebenmeter(t, 'A', [id(t, 'Grün'), id(t, 'Rot')], [3, 4]);
  assert.deepEqual(siegerbildDaten(t).hinweise, ['Rot vor Grün nach Siebenmeterschießen 4:3']);
});

test('entschiedene Gleichstände werden zum Korrigieren gefunden', async () => {
  const { entschiedeneGleichstaende } = await import('../src/core/tabelle.js');
  const { setzeLos } = await import('../src/core/turnier.js');
  let t = mitGleichstand(true);
  const [gruen, rot] = [id(t, 'Grün'), id(t, 'Rot')];
  assert.deepEqual(entschiedeneGleichstaende(t, 'A'), []);
  t = setzeSiebenmeter(t, 'A', [gruen, rot], [2, 4]);
  assert.deepEqual(entschiedeneGleichstaende(t, 'A').map((g) => [...g].sort()), [[gruen, rot].sort()]);
  let d = mitGleichstand(false);
  const drei = tabelle(d, 'A').offen[0];
  d = setzeLos(d, 'A', [drei[2], drei[0]]); // nur teilweise entschieden → noch offen
  assert.deepEqual(entschiedeneGleichstaende(d, 'A'), []);
  d = setzeLos(d, 'A', [drei[2], drei[0], drei[1]]);
  assert.deepEqual(entschiedeneGleichstaende(d, 'A').map((g) => [...g].sort()), [[...drei].sort()]);
});

test('Oberfläche: eingetragenes Siebenmeterschießen lässt sich korrigieren', () => {
  let t = mitGleichstand(true);
  const [gruen, rot] = [id(t, 'Grün'), id(t, 'Rot')];
  t = setzeSiebenmeter(t, 'A', [gruen, rot], [5, 4]);
  const s = neueSeite();
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}/tabellen`);
  assert.match(s.$('[data-gruppe="A"]').textContent, /Grün – Rot: Siebenmeterschießen 5:4/);
  s.klick('[data-aktion="siebenmeter-korrigieren"]');
  const [a, b] = s.$$('.siebenmeter-eingabe input');
  assert.deepEqual([a.value, b.value], ['5', '4']);
  s.tippe(a, '3'); s.tippe(b, '4');
  s.klick('[data-aktion="siebenmeter-speichern"]');
  const g = ladeAlle(s.storage)[0];
  assert.deepEqual(g.entscheidungen, [{ gruppe: 'A', teams: [gruen, rot], tore: [3, 4] }]);
  const reihe = s.$$('[data-gruppe="A"] tbody tr td:nth-child(2)').map((e) => e.textContent);
  assert.deepEqual(reihe.slice(2), ['Rot', 'Grün']);
  assert.match(s.$('[data-gruppe="A"]').textContent, /Grün – Rot: Siebenmeterschießen 3:4/);
});

test('Oberfläche: angetippte Reihenfolge bei drei Gleichen lässt sich ändern', () => {
  const t = mitGleichstand(false);
  const s = neueSeite();
  speichere(s.storage, t);
  s.app.navigiere(`#/t/${t.id}/tabellen`);
  const tippe = (folge) => { for (const n of folge) s.klick(s.$$('[data-los-team]').find((b) => b.textContent === n)); };
  s.klick('[data-aktion="los"]');
  tippe(['Weiß', 'Grün', 'Rot']);
  const reihe = () => s.$$('[data-gruppe="A"] tbody tr td:nth-child(2)').map((e) => e.textContent).slice(1);
  assert.deepEqual(reihe(), ['Weiß', 'Grün', 'Rot']);
  assert.match(s.$('[data-gruppe="A"]').textContent, /Weiß → Grün → Rot/);
  s.klick('[data-aktion="los-aendern"]');
  assert.equal(s.$$('[data-los-team]').length, 3);
  tippe(['Rot', 'Weiß', 'Grün']);
  assert.deepEqual(reihe(), ['Rot', 'Weiß', 'Grün']);
  assert.deepEqual(ladeAlle(s.storage)[0].los.A.slice(0, 3), [id(t, 'Rot'), id(t, 'Weiß'), id(t, 'Grün')]);
});
