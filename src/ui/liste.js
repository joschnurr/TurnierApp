// Startseite: gespeicherte Turniere, neues Turnier, Sicherung, Töne.
import { t as tx } from '../core/sprache.js';
import { ladeAlle, loesche, exportiere, importiere } from '../core/speicher.js';
import { dupliziere, neueId, begonnen } from '../core/turnier.js';
import { datumDeutsch, heuteLokal } from './dom.js';

export function ladeHerunter(ctx, inhalt, dateiname, typ) {
  const url = ctx.fenster.URL.createObjectURL?.(new ctx.fenster.Blob([inhalt], { type: typ }));
  if (!url) return;
  const a = ctx.el('a', { href: url, download: dateiname });
  ctx.doc.body.append(a); a.click(); a.remove();
  setTimeout(() => ctx.fenster.URL.revokeObjectURL(url), 1000);
}

export function zeigeListe(wurzel, ctx) {
  const { el } = ctx;
  const turniere = ladeAlle(ctx.storage);
  const meldung = el('p', { class: 'fehler', role: 'alert' });
  const datei = el('input', {
    type: 'file', accept: '.json,application/json', hidden: true,
    onchange: async () => {
      const f = datei.files[0]; if (!f) return;
      try {
        const t = importiere(await f.text());
        if (ctx.laden(t.id) && !ctx.fenster.confirm(tx('alsKopieImportieren', t.name))) return;
        if (ctx.laden(t.id)) t.id = neueId();
        ctx.speichern(t); ctx.neuZeichnen();
      } catch (e) { meldung.textContent = e.message; }
    },
  });
  const eintrag = (t) => {
    const fertig = t.spiele.filter((s) => s.status === 'beendet').length;
    return el('li', { class: 'karte' },
      el('button', { class: 'karte-titel', 'data-aktion': 'oeffnen', onclick: () => ctx.navigiere(`#/t/${t.id}`) },
        el('strong', {}, t.name), el('span', {}, tx('eintragZeile', datumDeutsch(t.datum), t.teams.length, fertig, t.spiele.length))),
      el('div', { class: 'knopfreihe' },
        begonnen(t) ? null : el('button', { 'data-aktion': 'bearbeiten', onclick: () => ctx.navigiere(`#/bearbeiten/${t.id}`) }, tx('bearbeiten')),
        el('button', { 'data-aktion': 'duplizieren', onclick: () => {
          const name = ctx.fenster.prompt(tx('nameNeuesTurnier'), tx('kopieName', t.name));
          if (name === null) return;
          ctx.speichern(dupliziere(t, name, { datum: heuteLokal(ctx.fenster) })); ctx.neuZeichnen();
        } }, tx('duplizieren')),
        el('button', { 'data-aktion': 'sichern', onclick: () => ladeHerunter(ctx, exportiere(t), `${t.name.replace(/[^\p{L}\p{N}]+/gu, '_')}_${t.datum}.turnier.json`, 'application/json') }, tx('sichern')),
        el('button', { class: 'gefahr', 'data-aktion': 'loeschen', onclick: () => {
          if (!ctx.fenster.confirm(tx('wirklichLoeschen', t.name))) return;
          loesche(ctx.storage, t.id); ctx.neuZeichnen();
        } }, tx('loeschen'))));
  };
  wurzel.append(
    el('header', { class: 'kopf' }, el('h1', {}, 'TurnierApp'), el('button', { class: 'kopf-knopf', 'data-aktion': 'toene', onclick: () => ctx.navigiere('#/toene'), 'aria-label': tx('einstellungen') }, '⚙️')),
    el('section', { class: 'inhalt' },
      el('button', { class: 'gross primaer', 'data-aktion': 'neu', onclick: () => ctx.navigiere('#/neu') }, tx('neuesTurnierKnopf')),
      turniere.length ? el('ul', { class: 'liste' }, turniere.map(eintrag)) : el('p', { class: 'leer' }, tx('keineTurniere')),
      el('button', { 'data-aktion': 'import', onclick: () => datei.click() }, tx('sicherungImportieren')), datei, meldung,
      el('p', { class: 'stand' }, tx('version', ctx.dienste.stand?.version ?? ''))),
  );
}
