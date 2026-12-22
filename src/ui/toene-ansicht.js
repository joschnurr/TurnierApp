// Toneinstellungen mit Probehören.
import { t } from '../core/sprache.js';
import { SPRACH_WAHL, ladeSprachwahl, setzeSprachwahl } from './sprachwahl.js';
import { END_KLAENGE, COUNTDOWN_KLAENGE } from '../core/klaenge.js';
import { ladeToene, speichereToene } from './toene.js';
import { THEMEN, ladeThema, setzeThema } from './thema.js';

export function zeigeToene(wurzel, ctx) {
  const { el, dienste } = ctx;
  let toene = ladeToene(ctx.storage);
  const merke = (aenderung) => { toene = { ...toene, ...aenderung }; speichereToene(ctx.storage, toene); };
  const probe = (art, name) => el('button', { class: 'probe', 'data-probe': art, 'aria-label': t('probehoeren'), onclick: () => { dienste.freischalten?.(); dienste.spiele?.(name(), toene.lautstaerke); } }, '▶');
  const auswahl = (id, liste, wert, feld) => el('select', { id, onchange: (e) => merke({ [feld]: e.target.value }) },
    Object.entries(liste).map(([k, text]) => el('option', { value: k, selected: k === wert }, text)));
  const feld = (label, ...inhalt) => el('label', { class: 'feld' }, el('span', {}, label), el('div', { class: 'mit-probe' }, ...inhalt));

  wurzel.append(
    el('header', { class: 'kopf' }, el('button', { class: 'kopf-knopf', onclick: () => ctx.fenster.history.length > 1 ? ctx.fenster.history.back() : ctx.navigiere('#/'), 'aria-label': t('zurueck') }, '‹'), el('h1', {}, t('einstellungen'))),
    el('section', { class: 'inhalt formular' },
      el('h2', {}, t('darstellung')),
      el('label', { class: 'feld' }, el('span', {}, t('hellDunkel')),
        el('select', { id: 'e-thema', onchange: (e) => setzeThema(ctx.storage, ctx.doc, e.target.value) },
          Object.entries(THEMEN).map(([k, text]) => el('option', { value: k, selected: k === ladeThema(ctx.storage) }, text)))),
      el('label', { class: 'feld' }, el('span', {}, t('sprache')),
        el('select', { id: 'e-sprache', onchange: (e) => { setzeSprachwahl(ctx.storage, ctx.doc, e.target.value); ctx.neuZeichnen(); } },
          Object.entries(SPRACH_WAHL).map(([k, text]) => el('option', { value: k, selected: k === ladeSprachwahl(ctx.storage) }, text)))),
      el('h2', {}, t('toene')),
      feld(t('endsignal'), auswahl('t-end', END_KLAENGE, toene.endKlang, 'endKlang'), probe('end', () => toene.endKlang)),
      feld(t('countdownSek'), el('input', { id: 't-countdown-sek', type: 'number', min: '0', max: '30', inputmode: 'numeric', value: String(toene.countdownSek),
        onchange: (e) => merke({ countdownSek: Math.max(0, Math.min(30, Math.round(Number(e.target.value) || 0))) }) })),
      feld(t('countdownKlang'), auswahl('t-countdown-klang', COUNTDOWN_KLAENGE, toene.countdownKlang, 'countdownKlang'), probe('countdown', () => toene.countdownKlang)),
      feld(t('lautstaerke'), el('input', { id: 't-lautstaerke', type: 'range', min: '0', max: '1', step: '0.05', value: String(toene.lautstaerke), onchange: (e) => merke({ lautstaerke: Number(e.target.value) }) }), probe('letzter', () => 'piep-letzter')),
      el('p', { class: 'hinweis-text' }, t('tonHinweis'))),
  );
}
