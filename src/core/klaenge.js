// Klangbeschreibungen für Web Audio: Liste von Tönen { typ, freq, bis?, start, dauer, lautstaerke }
// (Sekunden ab Abspielbeginn; „bis“ = Zielfrequenz für ein Gleiten). Rein, ohne Audio-API.
import { t } from './sprache.js';

// Anzeigenamen in der aktiven Sprache (Getter: der Name wird erst beim Anzeigen gelesen).
const namen = (paare) => Object.defineProperties({}, Object.fromEntries(paare.map(([k, s]) => [k, { get: () => t(s), enumerable: true }])));
export const END_KLAENGE = namen([['pfiff', 'klangPfiff'], ['hupe', 'klangHupe'], ['gong', 'klangGong']]);
export const COUNTDOWN_KLAENGE = namen([['piep', 'klangPiep'], ['klick', 'klangKlick'], ['holz', 'klangHolz']]);

// Schiedsrichterpfiff: zwei Stöße mit schnellem Triller (Wechsel 2,7/3,1 kHz alle 40 ms).
function pfiff() {
  const teile = [];
  for (const [beginn, laenge] of [[0, 0.45], [0.6, 0.6]]) {
    for (let t = 0, i = 0; t < laenge - 0.001; t += 0.04, i++) {
      teile.push({ typ: 'sine', freq: i % 2 ? 3100 : 2700, start: beginn + t, dauer: Math.min(0.04, laenge - t), lautstaerke: 0.9 });
    }
  }
  return teile;
}

const PLAENE = {
  pfiff,
  hupe: () => [{ typ: 'sawtooth', freq: 420, start: 0, dauer: 1.5, lautstaerke: 0.7 }, { typ: 'sawtooth', freq: 525, start: 0, dauer: 1.5, lautstaerke: 0.5 }],
  gong: () => [{ typ: 'sine', freq: 520, start: 0, dauer: 2.5, lautstaerke: 1 }, { typ: 'sine', freq: 1040, start: 0, dauer: 1.6, lautstaerke: 0.4 }, { typ: 'sine', freq: 1560, start: 0, dauer: 0.8, lautstaerke: 0.2 }],
  piep: () => [{ typ: 'sine', freq: 1000, start: 0, dauer: 0.12, lautstaerke: 0.9 }],
  klick: () => [{ typ: 'square', freq: 2000, start: 0, dauer: 0.03, lautstaerke: 0.6 }],
  holz: () => [{ typ: 'triangle', freq: 800, bis: 600, start: 0, dauer: 0.08, lautstaerke: 1 }],
  'piep-letzter': () => [{ typ: 'sine', freq: 1500, start: 0, dauer: 0.4, lautstaerke: 1 }],
};

export function klangPlan(name) {
  const plan = PLAENE[name];
  if (!plan) throw new Error(`Unbekannter Klang „${name}“.`);
  return plan();
}
