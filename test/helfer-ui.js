// jsdom-Seite mit der App, Fake-Speicher und steuerbarer Zeit.
import { JSDOM } from 'jsdom';
import { starteApp } from '../src/ui/app.js';
import { fakeStorage } from './hilfe.js';

// sprachen: Spracheinstellung des simulierten Handys (jsdom meldet sonst en-US).
export function neueSeite({ storage = fakeStorage(), dienste = {}, sprachen = ['de-DE'] } = {}) {
  const dom = new JSDOM('<!DOCTYPE html><html lang="de"><body><main id="app"></main></body></html>', { url: 'https://example.test/' });
  Object.defineProperty(dom.window.navigator, 'languages', { value: sprachen, configurable: true });
  Object.defineProperty(dom.window.navigator, 'language', { value: sprachen[0], configurable: true });
  const zeit = { jetzt: 0 };
  const gespielt = [];
  const takte = new Set();
  const wach = { an: 0 };
  const app = starteApp(dom.window, {
    storage, jetzt: () => zeit.jetzt,
    dienste: {
      freischalten() {}, spiele: (name) => gespielt.push(name),
      halteWach: async () => { wach.an++; return 'wakelock'; }, loesen: async () => { wach.an--; },
      takt: (fn) => { takte.add(fn); return () => takte.delete(fn); }, ...dienste,
    },
  });
  const $ = (sel) => dom.window.document.querySelector(sel);
  const $$ = (sel) => [...dom.window.document.querySelectorAll(sel)];
  const klick = (sel) => { const e = typeof sel === 'string' ? $(sel) : sel; if (!e) throw new Error(`nicht gefunden: ${sel}`); e.click(); };
  const tippe = (sel, wert) => { const e = typeof sel === 'string' ? $(sel) : sel; e.value = wert; e.dispatchEvent(new dom.window.Event('input', { bubbles: true })); e.dispatchEvent(new dom.window.Event('change', { bubbles: true })); };
  // Zeit in 250-ms-Schritten vorspulen; jeder Schritt ruft die registrierten Takte.
  const spule = (bisMs) => { while (zeit.jetzt < bisMs) { zeit.jetzt = Math.min(bisMs, zeit.jetzt + 250); [...takte].forEach((f) => f()); } };
  return { takte, wach, spule, dom, window: dom.window, app, storage, zeit, gespielt, $, $$, klick, tippe };
}
