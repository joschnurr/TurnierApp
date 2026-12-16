// Turniere im localStorage (oder einem gleichartigen Objekt) und als Sicherungsdatei.
import { farbeAusName } from './farben.js';

const SCHLUESSEL = 'turnierapp.turniere';

// Ältere Turniere nachziehen: Teams ohne Farbe bekommen sie aus dem Namen („Blau“ → blau).
// Und: bis 0.3 hieß das Feld „neunmeter“, seitdem „siebenmeter“.
export function parseTurnier(t) {
  let neu = t;
  if (!t.teams.every((x) => 'farbe' in x)) {
    neu = { ...neu, teams: t.teams.map((x) => ('farbe' in x ? x : { ...x, farbe: farbeAusName(x.name)?.id ?? null })) };
  }
  if (t.spiele.some((s) => 'neunmeter' in s)) {
    neu = { ...neu, spiele: t.spiele.map(({ neunmeter, ...s }) => ('siebenmeter' in s ? s : { ...s, siebenmeter: neunmeter ?? null })) };
  }
  return neu;
}

// Mindestform eines Turniers – unvollständige Einträge würden die Oberfläche zum Absturz bringen.
export const gueltig = (t) => Boolean(t && typeof t.id === 'string' && Array.isArray(t.teams) && Array.isArray(t.spiele)
  && t.gruppen && typeof t.gruppen === 'object' && typeof t.name === 'string');

export function ladeAlle(storage) {
  try {
    const liste = JSON.parse(storage.getItem(SCHLUESSEL) ?? '[]');
    return Array.isArray(liste) ? liste.filter(gueltig).map(parseTurnier).sort((a, b) => String(b.datum).localeCompare(String(a.datum))) : [];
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
  return parseTurnier(daten.turnier);
}
