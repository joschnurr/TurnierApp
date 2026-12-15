import { test } from 'node:test';
import assert from 'node:assert/strict';
import { halteWach, loesen } from '../src/ui/wach.js';

const fakeDocument = () => { const h = {}; return { visibilityState: 'visible', addEventListener: (n, f) => { h[n] = f; }, removeEventListener: (n) => { delete h[n]; }, feuere: (n) => h[n]?.() }; };
class FakeNoSleep { constructor() { FakeNoSleep.an = 0; } enable() { FakeNoSleep.an++; return Promise.resolve(); } disable() { FakeNoSleep.an--; } }

test('Wake Lock vorhanden → wakelock, nach Rückkehr erneut angefordert', async () => {
  let anfragen = 0;
  const navigator = { wakeLock: { request: async () => { anfragen++; return { release: async () => {}, addEventListener() {} }; } } };
  const document = fakeDocument();
  assert.equal(await halteWach({ navigator, document, NoSleep: FakeNoSleep }), 'wakelock');
  document.feuere('visibilitychange');
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(anfragen, 2);
  await loesen();
});

test('Wake Lock schlägt fehl → stummes Video', async () => {
  const navigator = { wakeLock: { request: async () => { throw new Error('NotAllowed'); } } };
  assert.equal(await halteWach({ navigator, document: fakeDocument(), NoSleep: FakeNoSleep }), 'video');
  assert.equal(FakeNoSleep.an, 1);
  await loesen();
  assert.equal(FakeNoSleep.an, 0);
});

test('ohne Wake Lock → stummes Video', async () => {
  assert.equal(await halteWach({ navigator: {}, document: fakeDocument(), NoSleep: FakeNoSleep }), 'video');
  await loesen();
});
