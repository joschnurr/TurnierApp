// Feste Liste der Trikotfarben – 16 einfarbige (eine je Mannschaft bis zur Höchstzahl) und „Bunt“. id bleibt stabil (gespeichert),
// name/en sind die Anzeige auf Deutsch bzw. Englisch (farbName wählt nach der aktiven Sprache).
import { sprache } from './sprache.js';

export const FARBEN = Object.freeze([
  { id: 'blau', name: 'Blau', en: 'Blue', hex: '#1f5fd6' },
  { id: 'gruen', name: 'Grün', en: 'Green', hex: '#1fa84a' },
  { id: 'weiss', name: 'Weiß', en: 'White', hex: '#f4f4f4' },
  { id: 'rot', name: 'Rot', en: 'Red', hex: '#d62828' },
  { id: 'gelb', name: 'Gelb', en: 'Yellow', hex: '#f5c400' },
  { id: 'schwarz', name: 'Schwarz', en: 'Black', hex: '#1b1b1b' },
  { id: 'orange', name: 'Orange', en: 'Orange', hex: '#f07c12' },
  { id: 'lila', name: 'Lila', en: 'Purple', hex: '#7b3fbf' },
  { id: 'hellblau', name: 'Hellblau', en: 'Light blue', hex: '#5cc2f2' },
  { id: 'pink', name: 'Pink', en: 'Pink', hex: '#ec4f9a' },
  { id: 'grau', name: 'Grau', en: 'Grey', hex: '#8a8f96' },
  { id: 'bordeaux', name: 'Bordeaux', en: 'Burgundy', hex: '#7a1f3d' },
  { id: 'tuerkis', name: 'Türkis', en: 'Turquoise', hex: '#14b8a6' },
  { id: 'braun', name: 'Braun', en: 'Brown', hex: '#8b5a2b' },
  { id: 'dunkelblau', name: 'Dunkelblau', en: 'Navy', hex: '#1e2f7a' },
  { id: 'hellgruen', name: 'Hellgrün', en: 'Lime', hex: '#9be22d' },
  // Bunt: Trikot in Regenbogen-Streifen; hex ist nur der Stellvertreter für Text und Ränder.
  { id: 'bunt', name: 'Bunt', en: 'Multicolour', hex: '#c13fb0', verlauf: ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'] },
]);

export const BUNT = FARBEN.find((f) => f.id === 'bunt');
// Streifenfarben zu einem Farbwert, falls es „Bunt“ ist (sonst null).
export const verlaufVon = (hex) => (hex && hex === BUNT.hex ? BUNT.verlauf : null);

export const farbeVon = (id) => FARBEN.find((f) => f.id === id) ?? null;
// Name in der aktiven Sprache.
export const farbName = (f) => (f ? (sprache() === 'en' ? f.en : f.name) : null);
// Farbe zu einem Namen – deutsch oder englisch (ältere Turniere, Sprachwechsel).
const klein = (x) => String(x ?? '').trim().toLocaleLowerCase('de');
export const farbeAusName = (name) => FARBEN.find((f) => klein(f.name) === klein(name) || klein(f.en) === klein(name)) ?? null;
// Helle Farben brauchen einen dunklen Rand bzw. dunkle Schrift.
export const istHell = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) > 186; };
