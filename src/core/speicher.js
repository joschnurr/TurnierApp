// Turniere im localStorage (oder einem gleichartigen Objekt) und als Sicherungsdatei.
import { farbeAusName } from './farben.js';
import { t } from './sprache.js';

const SCHLUESSEL = 'turnierapp.turniere';
const SCHLUESSEL_DEFEKT = 'turnierapp.defekt';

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

// Gelesener Turnierstand oder null, wenn der Eintrag beschädigt ist.
function lies(roh) {
  try { return gueltig(roh) ? parseTurnier(roh) : null; } catch { return null; }
}

// Alle Einträge, wie sie im Speicher stehen – auch beschädigte. unlesbar: der ganze Text, wenn er
// sich gar nicht als Liste lesen lässt.
function rohdaten(storage) {
  let text = null;
  try {
    text = storage.getItem(SCHLUESSEL);
    const liste = JSON.parse(text ?? '[]');
    if (Array.isArray(liste)) return { liste, unlesbar: '' };
  } catch { /* unten */ }
  return { liste: [], unlesbar: text ?? '' };
}

export const ladeAlle = (storage) => rohdaten(storage).liste.map(lies).filter(Boolean)
  .sort((a, b) => String(b.datum).localeCompare(String(a.datum)));

// Schreiben ändert nur das eine Turnier: Beschädigte Einträge bleiben stehen, ein unlesbarer
// Speicher wird vorher unter eigenem Schlüssel beiseitegelegt. Früher überschrieb das nächste
// Speichern alles, was sich gerade nicht lesen ließ.
function schreibe(storage, aendere) {
  const { liste, unlesbar } = rohdaten(storage);
  try {
    if (unlesbar) storage.setItem(SCHLUESSEL_DEFEKT, [storage.getItem(SCHLUESSEL_DEFEKT), unlesbar].filter(Boolean).join('\n'));
    storage.setItem(SCHLUESSEL, JSON.stringify(aendere(liste)));
  } catch {
    throw new Error(t('speicherVoll'));
  }
}

export const speichere = (storage, turnier) => schreibe(storage, (l) => [...l.filter((x) => x?.id !== turnier.id), turnier]);

export const loesche = (storage, id) => schreibe(storage, (l) => l.filter((x) => x?.id !== id));

// Was sich nicht lesen lässt, als Text für eine Sicherungsdatei; leer = alles in Ordnung.
export function defekteDaten(storage) {
  const { liste, unlesbar } = rohdaten(storage);
  let beiseite = null;
  try { beiseite = storage.getItem(SCHLUESSEL_DEFEKT); } catch { /* Speicher gesperrt */ }
  const eintraege = liste.filter((x) => !lies(x));
  return [beiseite, unlesbar, eintraege.length ? JSON.stringify(eintraege, null, 2) : ''].filter(Boolean).join('\n');
}

export function verwerfeDefekte(storage) {
  const { liste } = rohdaten(storage);
  storage.setItem(SCHLUESSEL, JSON.stringify(liste.filter(lies)));
  storage.removeItem(SCHLUESSEL_DEFEKT);
}

export const exportiere = (turnier) => JSON.stringify({ app: 'TurnierApp', formatVersion: 1, turnier }, null, 2);

export function importiere(text) {
  let daten;
  try { daten = JSON.parse(text); } catch { daten = null; }
  if (!daten || daten.app !== 'TurnierApp' || daten.formatVersion !== 1 || !gueltig(daten.turnier)) {
    throw new Error(t('keineTurnierDatei'));
  }
  return parseTurnier(daten.turnier);
}
