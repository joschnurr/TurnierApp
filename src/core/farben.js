// Feste Liste der Trikotfarben – 16 einfarbige (eine je Mannschaft bis zur Höchstzahl) und „Bunt“. id bleibt stabil (gespeichert), name ist die Anzeige.
export const FARBEN = Object.freeze([
  { id: 'blau', name: 'Blau', hex: '#1f5fd6' },
  { id: 'gruen', name: 'Grün', hex: '#1fa84a' },
  { id: 'weiss', name: 'Weiß', hex: '#f4f4f4' },
  { id: 'rot', name: 'Rot', hex: '#d62828' },
  { id: 'gelb', name: 'Gelb', hex: '#f5c400' },
  { id: 'schwarz', name: 'Schwarz', hex: '#1b1b1b' },
  { id: 'orange', name: 'Orange', hex: '#f07c12' },
  { id: 'lila', name: 'Lila', hex: '#7b3fbf' },
  { id: 'hellblau', name: 'Hellblau', hex: '#5cc2f2' },
  { id: 'pink', name: 'Pink', hex: '#ec4f9a' },
  { id: 'grau', name: 'Grau', hex: '#8a8f96' },
  { id: 'bordeaux', name: 'Bordeaux', hex: '#7a1f3d' },
  { id: 'tuerkis', name: 'Türkis', hex: '#14b8a6' },
  { id: 'braun', name: 'Braun', hex: '#8b5a2b' },
  { id: 'dunkelblau', name: 'Dunkelblau', hex: '#1e2f7a' },
  { id: 'hellgruen', name: 'Hellgrün', hex: '#9be22d' },
  // Bunt: Trikot in Regenbogen-Streifen; hex ist nur der Stellvertreter für Text und Ränder.
  { id: 'bunt', name: 'Bunt', hex: '#c13fb0', verlauf: ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'] },
]);

export const BUNT = FARBEN.find((f) => f.id === 'bunt');
// Streifenfarben zu einem Farbwert, falls es „Bunt“ ist (sonst null).
export const verlaufVon = (hex) => (hex && hex === BUNT.hex ? BUNT.verlauf : null);

export const farbeVon = (id) => FARBEN.find((f) => f.id === id) ?? null;
export const farbeAusName = (name) => FARBEN.find((f) => f.name.toLocaleLowerCase('de') === String(name ?? '').trim().toLocaleLowerCase('de')) ?? null;
// Helle Farben brauchen einen dunklen Rand bzw. dunkle Schrift.
export const istHell = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) > 186; };
