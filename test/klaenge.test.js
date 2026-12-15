import { test } from 'node:test';
import assert from 'node:assert/strict';
import { klangPlan, END_KLAENGE, COUNTDOWN_KLAENGE } from '../src/core/klaenge.js';
import { ladeToene, speichereToene, spiele } from '../src/ui/toene.js';
import { fakeStorage } from './hilfe.js';

test('jeder Klang hat einen Plan mit hörbaren Teilen', () => {
  for (const name of [...Object.keys(END_KLAENGE), ...Object.keys(COUNTDOWN_KLAENGE), 'piep-letzter']) {
    const plan = klangPlan(name);
    assert.ok(plan.length > 0, name);
    for (const t of plan) {
      assert.ok(t.dauer > 0 && t.freq > 0 && t.start >= 0 && t.lautstaerke > 0 && t.lautstaerke <= 1, name);
      assert.ok(['sine', 'square', 'sawtooth', 'triangle'].includes(t.typ), name);
    }
  }
  const ende = (n) => Math.max(...klangPlan(n).map((t) => t.start + t.dauer));
  assert.ok(ende('pfiff') > 1 && ende('pfiff') < 1.5);
  assert.ok(ende('gong') >= 2);
  assert.ok(ende('piep') < 0.3);
  assert.throws(() => klangPlan('trompete'), /unbekannt/i);
});

test('Toneinstellungen: Standard und Speichern', () => {
  const st = fakeStorage();
  assert.deepEqual(ladeToene(st), { endKlang: 'pfiff', countdownSek: 10, countdownKlang: 'piep', lautstaerke: 0.8 });
  speichereToene(st, { endKlang: 'gong', countdownSek: 5, countdownKlang: 'holz', lautstaerke: 0.5 });
  assert.equal(ladeToene(st).endKlang, 'gong');
  st.setItem('turnierapp.toene', '{"endKlang":"trompete","countdownSek":99}');
  const t = ladeToene(st);
  assert.equal(t.endKlang, 'pfiff'); assert.equal(t.countdownSek, 30);
});

test('spiele erzeugt je Klangteil einen Oszillator', () => {
  const erzeugt = [];
  const param = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const ctx = {
    currentTime: 0, destination: {},
    createOscillator: () => { const o = { type: '', frequency: param(), connect() {}, start() {}, stop() {} }; erzeugt.push(o); return o; },
    createGain: () => ({ gain: param(), connect() {} }),
  };
  spiele('gong', 0.5, ctx);
  assert.equal(erzeugt.length, klangPlan('gong').length);
});
