// Toneinstellungen mit Probehören.
import { END_KLAENGE, COUNTDOWN_KLAENGE } from '../core/klaenge.js';
import { ladeToene, speichereToene } from './toene.js';
import { THEMEN, ladeThema, setzeThema } from './thema.js';

export function zeigeToene(wurzel, ctx) {
  const { el, dienste } = ctx;
  let toene = ladeToene(ctx.storage);
  const merke = (aenderung) => { toene = { ...toene, ...aenderung }; speichereToene(ctx.storage, toene); };
  const probe = (art, name) => el('button', { class: 'probe', 'data-probe': art, 'aria-label': 'Probehören', onclick: () => { dienste.freischalten?.(); dienste.spiele?.(name(), toene.lautstaerke); } }, '▶');
  const auswahl = (id, liste, wert, feld) => el('select', { id, onchange: (e) => merke({ [feld]: e.target.value }) },
    Object.entries(liste).map(([k, text]) => el('option', { value: k, selected: k === wert }, text)));
  const feld = (label, ...inhalt) => el('label', { class: 'feld' }, el('span', {}, label), el('div', { class: 'mit-probe' }, ...inhalt));

  wurzel.append(
    el('header', { class: 'kopf' }, el('button', { class: 'kopf-knopf', onclick: () => ctx.fenster.history.length > 1 ? ctx.fenster.history.back() : ctx.navigiere('#/'), 'aria-label': 'Zurück' }, '‹'), el('h1', {}, 'Einstellungen')),
    el('section', { class: 'inhalt formular' },
      el('h2', {}, 'Darstellung'),
      el('label', { class: 'feld' }, el('span', {}, 'Hell oder dunkel'),
        el('select', { id: 'e-thema', onchange: (e) => setzeThema(ctx.storage, ctx.doc, e.target.value) },
          Object.entries(THEMEN).map(([k, text]) => el('option', { value: k, selected: k === ladeThema(ctx.storage) }, text)))),
      el('h2', {}, 'Töne'),
      feld('Endsignal', auswahl('t-end', END_KLAENGE, toene.endKlang, 'endKlang'), probe('end', () => toene.endKlang)),
      feld('Countdown: letzte Sekunden (0 = aus)', el('input', { id: 't-countdown-sek', type: 'number', min: '0', max: '30', inputmode: 'numeric', value: String(toene.countdownSek),
        onchange: (e) => merke({ countdownSek: Math.max(0, Math.min(30, Math.round(Number(e.target.value) || 0))) }) })),
      feld('Countdown-Klang', auswahl('t-countdown-klang', COUNTDOWN_KLAENGE, toene.countdownKlang, 'countdownKlang'), probe('countdown', () => toene.countdownKlang)),
      feld('Lautstärke', el('input', { id: 't-lautstaerke', type: 'range', min: '0', max: '1', step: '0.05', value: String(toene.lautstaerke), onchange: (e) => merke({ lautstaerke: Number(e.target.value) }) }), probe('letzter', () => 'piep-letzter')),
      el('p', { class: 'hinweis-text' }, 'iPhone: Lautstärketasten prüfen. Der Ton erklingt erst, nachdem einmal ein Knopf in der App angetippt wurde. Während die Uhr läuft, bleibt der Bildschirm an.')),
  );
}
