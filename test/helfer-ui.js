// jsdom-Seite mit der App, Fake-Speicher und steuerbarer Zeit.
import { JSDOM } from 'jsdom';
import { starteApp } from '../src/ui/app.js';
import { fakeStorage } from './hilfe.js';

export function neueSeite({ storage = fakeStorage(), dienste = {} } = {}) {
  const dom = new JSDOM('<!DOCTYPE html><html lang="de"><body><main id="app"></main></body></html>', { url: 'https://example.test/' });
  const zeit = { jetzt: 0 };
  const gespielt = [];
  const app = starteApp(dom.window, {
    storage, jetzt: () => zeit.jetzt,
    dienste: { freischalten() {}, spiele: (name) => gespielt.push(name), halteWach: async () => 'wakelock', loesen: async () => {}, ...dienste },
  });
  const $ = (sel) => dom.window.document.querySelector(sel);
  const $$ = (sel) => [...dom.window.document.querySelectorAll(sel)];
  const klick = (sel) => { const e = typeof sel === 'string' ? $(sel) : sel; if (!e) throw new Error(`nicht gefunden: ${sel}`); e.click(); };
  const tippe = (sel, wert) => { const e = typeof sel === 'string' ? $(sel) : sel; e.value = wert; e.dispatchEvent(new dom.window.Event('input', { bubbles: true })); e.dispatchEvent(new dom.window.Event('change', { bubbles: true })); };
  return { dom, window: dom.window, app, storage, zeit, gespielt, $, $$, klick, tippe };
}
