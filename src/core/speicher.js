// Turniere im localStorage (oder einem gleichartigen Objekt) und als Sicherungsdatei.
const SCHLUESSEL = 'turnierapp.turniere';

// Mindestform eines Turniers – unvollständige Einträge würden die Oberfläche zum Absturz bringen.
export const gueltig = (t) => Boolean(t && typeof t.id === 'string' && Array.isArray(t.teams) && Array.isArray(t.spiele)
  && t.gruppen && typeof t.gruppen === 'object' && typeof t.name === 'string');

export function ladeAlle(storage) {
  try {
    const liste = JSON.parse(storage.getItem(SCHLUESSEL) ?? '[]');
    return Array.isArray(liste) ? liste.filter(gueltig).sort((a, b) => String(b.datum).localeCompare(String(a.datum))) : [];
  } catch {
    return [];
  }
}

const schreibe = (storage, liste) => storage.setItem(SCHLUESSEL, JSON.stringify(liste));

export function speichere(storage, turnier) {
  const liste = ladeAlle(storage).filter((t) => t.id !== turnier.id);
  schreibe(storage, [...liste, turnier]);
}

export function loesche(storage, id) {
  schreibe(storage, ladeAlle(storage).filter((t) => t.id !== id));
}

export const exportiere = (turnier) => JSON.stringify({ app: 'TurnierApp', formatVersion: 1, turnier }, null, 2);

export function importiere(text) {
  let daten;
  try { daten = JSON.parse(text); } catch { daten = null; }
  if (!daten || daten.app !== 'TurnierApp' || daten.formatVersion !== 1 || !gueltig(daten.turnier)) {
    throw new Error('Das ist keine TurnierApp-Datei (oder eine neuere Version).');
  }
  return daten.turnier;
}
