// Kleiner DOM-Helfer: el('button', { class: 'x', onclick }, 'Text', kind…).
import { datumText } from '../core/sprache.js';
export function el(doc, tag, attrs = {}, ...kinder) {
  const e = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'text') e.textContent = v;
    else if (k in e && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kinder.flat()) if (k !== null && k !== undefined && k !== false) e.append(k instanceof doc.defaultView.Node ? k : doc.createTextNode(String(k)));
  return e;
}

// mm:ss ↔ Sekunden; „7“ heißt 7 Minuten.
export function sekAus(text) {
  const m = /^\s*(\d{1,3})(?::(\d{1,2}))?\s*$/.exec(String(text));
  if (!m) return NaN;
  return Number(m[1]) * 60 + Number(m[2] ?? 0);
}
export const mmss = (sek) => `${Math.floor(sek / 60)}:${String(sek % 60).padStart(2, '0')}`;

// Datum in der aktiven Sprache (Name bleibt für die Aufrufer).
export const datumDeutsch = (iso) => datumText(iso);

// Heutiges Datum in Ortszeit (toISOString wäre UTC – kurz nach Mitternacht noch „gestern“).
export const heuteLokal = (fenster = globalThis) => { const d = new fenster.Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// Startzeit-Vorschlag: jetzt, aufgerundet auf die nächsten 5 Minuten (hh:mm).
export function naechsteFuenfMinuten(datum) {
  const min = Math.ceil((datum.getHours() * 60 + datum.getMinutes() + (datum.getSeconds() > 0 ? 1 : 0)) / 5) * 5 % (24 * 60);
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}
