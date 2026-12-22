// Hell/Dunkel: „auto“ folgt der Einstellung des Handys (prefers-color-scheme), „hell“ und
import { t } from '../core/sprache.js';
// „dunkel“ legen es fest. Gespeichert im localStorage, angewendet als data-thema am <html>.
const SCHLUESSEL = 'turnierapp.thema';
const NAMEN = { auto: 'themaAuto', hell: 'themaHell', dunkel: 'themaDunkel' };
// Anzeigenamen in der aktiven Sprache (Getter).
export const THEMEN = Object.defineProperties({}, Object.fromEntries(Object.entries(NAMEN).map(([k, s]) => [k, { get: () => t(s), enumerable: true }])));

export const ladeThema = (storage) => { const w = storage.getItem(SCHLUESSEL); return w in THEMEN ? w : 'auto'; };

export function wendeThemaAn(doc, wert) {
  if (wert === 'hell' || wert === 'dunkel') doc.documentElement.dataset.thema = wert;
  else delete doc.documentElement.dataset.thema;
}

export function setzeThema(storage, doc, wert) {
  storage.setItem(SCHLUESSEL, wert in THEMEN ? wert : 'auto');
  wendeThemaAn(doc, ladeThema(storage));
}
