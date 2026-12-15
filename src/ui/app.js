// Hash-Router und gemeinsamer Kontext der Ansichten.
//   #/            Turnierliste           #/neu        Turnier einrichten
//   #/t/<id>      Spielplan/Tabellen     #/t/<id>/spiel/<sid>   Uhr
//   #/toene       Toneinstellungen
import { ladeAlle, speichere } from '../core/speicher.js';
import { zeigeListe } from './liste.js';
import { zeigeEinrichten } from './einrichten.js';
import { zeigePlan } from './plan.js';
import { zeigeUhr } from './uhr-ansicht.js';
import { zeigeToene } from './toene-ansicht.js';
import { el } from './dom.js';

export function starteApp(fenster, { storage = fenster.localStorage, jetzt = () => Date.now(), dienste = {}, ansichten = {} } = {}) {
  const doc = fenster.document;
  const wurzel = doc.getElementById('app');
  let aufraeumen = null;
  let aktuell = null;
  let wach = false; // Bildschirm bleibt an, solange ein Turnier offen ist (Spec, Ziel 6)

  const ctx = {
    fenster, doc, storage, jetzt, dienste,
    el: (...a) => el(doc, ...a),
    laden: (id) => ladeAlle(storage).find((t) => t.id === id) ?? null,
    speichern: (t) => speichere(storage, t),
    navigiere: (hash) => navigiere(hash),
    neuZeichnen: () => zeichne(true),
  };

  const routen = [
    [/^#\/?$/, () => zeigeListe],
    [/^#\/neu$/, () => zeigeEinrichten],
    [/^#\/toene$/, () => ansichten.toene ?? zeigeToene],
    [/^#\/t\/([^/]+)\/spiel\/([^/]+)$/, () => ansichten.uhr ?? zeigeUhr],
    [/^#\/t\/([^/]+)(?:\/(plan|tabellen|ergebnis))?$/, () => ansichten.plan ?? zeigePlan],
  ];

  function zeichne(erzwingen = false) {
    const hash = fenster.location.hash || '#/';
    if (!erzwingen && hash === aktuell) return;
    aktuell = hash;
    const imTurnier = hash.startsWith('#/t/');
    if (imTurnier !== wach) {
      wach = imTurnier;
      Promise.resolve(imTurnier ? dienste.halteWach?.() : dienste.loesen?.()).catch(() => {});
    }
    if (typeof aufraeumen === 'function') aufraeumen();
    aufraeumen = null;
    wurzel.replaceChildren();
    for (const [muster, ansicht] of routen) {
      const m = muster.exec(hash);
      if (!m) continue;
      const zeige = ansicht();
      if (zeige) { aufraeumen = zeige(wurzel, ctx, ...m.slice(1)); return; }
    }
    zeigeListe(wurzel, ctx);
  }

  function navigiere(hash) {
    if (fenster.location.hash !== hash) fenster.location.hash = hash;
    zeichne();
  }

  fenster.addEventListener('hashchange', () => zeichne());
  zeichne();
  return { navigiere, ctx };
}
