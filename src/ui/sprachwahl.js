// Sprachwahl: „auto“ folgt den Spracheinstellungen des Handys, „de“ und „en“ legen sie fest.
// Gespeichert im localStorage wie das Thema, angewendet als aktive Sprache und lang am <html>.
import { t, setzeSprache, ermittleSprache, sprache } from '../core/sprache.js';

const SCHLUESSEL = 'turnierapp.sprache';
const WERTE = ['auto', 'de', 'en'];

// Anzeigenamen; „Deutsch“ und „English“ stehen immer in ihrer eigenen Sprache.
export const SPRACH_WAHL = Object.defineProperties({}, {
  auto: { get: () => t('spracheAuto'), enumerable: true },
  de: { value: 'Deutsch', enumerable: true },
  en: { value: 'English', enumerable: true },
});

export const ladeSprachwahl = (storage) => { const w = storage.getItem(SCHLUESSEL); return WERTE.includes(w) ? w : 'auto'; };

export function wendeSprachwahlAn(storage, doc) {
  const nav = doc.defaultView?.navigator;
  setzeSprache(ermittleSprache(ladeSprachwahl(storage), nav?.languages?.length ? nav.languages : [nav?.language]));
  doc.documentElement.lang = sprache();
}

export function setzeSprachwahl(storage, doc, wert) {
  storage.setItem(SCHLUESSEL, WERTE.includes(wert) ? wert : 'auto');
  wendeSprachwahlAn(storage, doc);
}
