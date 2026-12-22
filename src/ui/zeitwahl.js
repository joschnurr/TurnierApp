// Touch-freundliche Zeiteingabe: große −/+-Knöpfe (30 s), Schnellwahl in Minuten, Feld mm:ss
// zum direkten Eintippen. Gibt das Element zurück; das Eingabefeld (eingabe) trägt die id.
import { t } from '../core/sprache.js';
import { mmss, sekAus } from './dom.js';

export function zeitwahl(ctx, { id, sek, min = 0, schritt = 30, vorschlaege = [], name }) {
  const { el } = ctx;
  const eingabe = el('input', { id, class: 'zeit-eingabe', value: mmss(sek), inputmode: 'numeric', autocomplete: 'off', 'aria-label': t('zeitFeld', name) });
  const chips = vorschlaege.map((m) => el('button', { type: 'button', class: 'chip', 'data-vorschlag': String(m), 'aria-label': t('minuten', m), onclick: () => setze(m * 60) }, String(m)));
  const markiere = () => { const v = sekAus(eingabe.value); chips.forEach((c) => c.classList.toggle('aktiv', Number(c.dataset.vorschlag) * 60 === v)); };
  const setze = (wert) => {
    eingabe.value = mmss(Math.max(min, wert));
    markiere();
    eingabe.dispatchEvent(new ctx.fenster.Event('change', { bubbles: true }));
  };
  const schrittKnopf = (richtung) => el('button', {
    type: 'button', class: 'schritt', 'data-schritt': richtung,
    'aria-label': t(richtung === '+' ? 'schrittMehr' : 'schrittWeniger', name),
    onclick: () => { const v = sekAus(eingabe.value); setze((Number.isNaN(v) ? sek : v) + (richtung === '+' ? schritt : -schritt)); },
  }, richtung === '+' ? '+' : '−');
  eingabe.addEventListener('input', markiere);
  markiere();
  const w = el('div', { class: 'zeitwahl' },
    el('div', { class: 'zeit-zeile' }, schrittKnopf('-'), eingabe, schrittKnopf('+')),
    chips.length ? el('div', { class: 'chips', 'aria-label': t('schnellwahl', name) }, chips, el('span', { class: 'chip-einheit' }, t('min'))) : null);
  w.eingabe = eingabe;
  return w;
}
