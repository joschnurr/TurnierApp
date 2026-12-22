// Hash-Router und gemeinsamer Kontext der Ansichten.
//   #/            Turnierliste           #/neu        Turnier einrichten
//   #/t/<id>      Spielplan/Tabellen     #/t/<id>/spiel/<sid>   Uhr
//   #/toene       Toneinstellungen       #/bearbeiten/<id>      Einstellungen ändern
//
// Der Taktgeber läuft hier, nicht in der Uhr-Ansicht: Countdown und Abpfiff ertönen auf jeder
// Seite, auch wenn der Bediener gerade im Spielplan oder in den Tabellen ist.
import { wendeSprachwahlAn } from './sprachwahl.js';
import { ladeAlle, speichere } from '../core/speicher.js';
import { zeigeListe } from './liste.js';
import { zeigeEinrichten } from './einrichten.js';
import { zeigePlan } from './plan.js';
import { zeigeUhr } from './uhr-ansicht.js';
import { zeigeToene } from './toene-ansicht.js';
import { el } from './dom.js';
import { restMs, faelligeSignale } from '../core/uhr.js';
import { ladeToene } from './toene.js';
import { ladeThema, wendeThemaAn } from './thema.js';

const standardTakt = (fenster) => (fn) => { const h = fenster.setInterval(fn, 250); return () => fenster.clearInterval(h); };

export function starteApp(fenster, { storage = fenster.localStorage, jetzt = () => Date.now(), dienste = {}, ansichten = {} } = {}) {
  const doc = fenster.document;
  wendeThemaAn(doc, ladeThema(storage));
  wendeSprachwahlAn(storage, doc);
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
    beimTakt: (fn) => { beobachter.add(fn); return () => beobachter.delete(fn); },
  };

  // Restzeit je laufender Uhr beim letzten Takt. Eine Uhr, die erst jetzt auftaucht (Neuladen,
  // gerade angepfiffen), startet ohne nachgeholte Töne; eine verschwundene (Abpfiff) fällt raus.
  const beobachter = new Set();
  const letzte = new Map();
  function takt() {
    const toene = ladeToene(storage);
    const jetztMs = jetzt();
    const aktiv = new Set();
    for (const t of ladeAlle(storage)) {
      if (!t.uhr) continue;
      const k = `${t.id}/${t.uhr.spielId}`;
      aktiv.add(k);
      const r = restMs(t.uhr, jetztMs);
      for (const sig of faelligeSignale(letzte.get(k) ?? r, r, toene.countdownSek)) {
        if (sig.art === 'ende') dienste.spiele?.(toene.endKlang, toene.lautstaerke);
        else dienste.spiele?.(sig.sek === 1 ? 'piep-letzter' : toene.countdownKlang, toene.lautstaerke);
      }
      letzte.set(k, r);
    }
    for (const k of [...letzte.keys()]) if (!aktiv.has(k)) letzte.delete(k);
    for (const f of [...beobachter]) f();
  }

  const routen = [
    [/^#\/?$/, () => zeigeListe],
    [/^#\/neu$/, () => zeigeEinrichten],
    [/^#\/bearbeiten\/([^/]+)$/, () => zeigeEinrichten],
    [/^#\/toene$/, () => ansichten.toene ?? zeigeToene],
    [/^#\/t\/([^/]+)\/spiel\/([^/]+)$/, () => ansichten.uhr ?? zeigeUhr],
    [/^#\/t\/([^/]+)(?:\/(plan|tabellen|ko|ergebnis))?$/, () => ansichten.plan ?? zeigePlan],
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
  (dienste.takt ?? standardTakt(fenster))(takt);
  return { navigiere, ctx };
}
