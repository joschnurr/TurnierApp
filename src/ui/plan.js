// Turnieransicht mit drei Reitern: Spielplan, Tabellen, Ergebnis.
import { anstosszeiten, verschiebe } from '../core/spielplan.js';
import { tabelle, gruppeFertig } from '../core/tabelle.js';
import { konflikt, endplatzierung } from '../core/ko.js';
import { setzeErgebnis, setzeLos } from '../core/turnier.js';
import { datumDeutsch } from './dom.js';
import { restMs, formatiere } from '../core/uhr.js';
import { spielTitel, teamName, seitenName, ergebnisText } from '../core/texte.js';

export { spielTitel, teamName, platzhalter, seitenName, ergebnisText } from '../core/texte.js';

export function zeigePlan(wurzel, ctx, id, reiter = 'plan') {
  const { el } = ctx;
  let t = ctx.laden(id);
  if (!t) { ctx.navigiere('#/'); return; }
  let offenesSpiel = null; // Spiel-ID mit offener Ergebnis-Eingabe
  let losGruppe = null; let losFolge = [];
  const inhalt = el('section', { class: 'inhalt' });
  const meldung = el('div', { class: 'fehler', role: 'alert' });

  const aendere = (neu) => { t = neu; ctx.speichern(t); zeichne(); };
  const versuche = (f) => { try { meldung.textContent = ''; f(); } catch (e) { meldung.textContent = e.message; } };

  const reiterKnopf = (r, text) => el('button', { class: `reiter${r === reiter ? ' aktiv' : ''}`, 'data-reiter': r, 'aria-selected': String(r === reiter), onclick: () => { reiter = r; ctx.fenster.history?.replaceState?.(null, '', `#/t/${t.id}/${r}`); zeichne(); } }, text);

  function ergebnisEingabe(s) {
    const zahl = (wert, label) => el('input', { type: 'number', min: '0', inputmode: 'numeric', value: String(wert ?? 0), 'aria-label': label });
    const h = zahl(s.tore?.[0], 'Tore Heim'); const g = zahl(s.tore?.[1], 'Tore Gast');
    const nh = zahl(s.neunmeter?.[0], 'Neunmeter Heim'); const ng = zahl(s.neunmeter?.[1], 'Neunmeter Gast');
    const nmZeile = el('div', { class: 'neunmeter' }, el('span', {}, 'Neunmeter:'), nh, el('span', {}, ':'), ng);
    const pruefeNm = () => { nmZeile.hidden = s.phase === 'gruppe' || h.value !== g.value; };
    h.addEventListener('input', pruefeNm); g.addEventListener('input', pruefeNm); pruefeNm();
    return el('div', { class: 'ergebnis-eingabe' },
      el('div', { class: 'tore' }, h, el('span', {}, ':'), g), nmZeile,
      el('div', { class: 'knopfreihe' },
        el('button', { onclick: () => { offenesSpiel = null; zeichne(); } }, 'Abbrechen'),
        el('button', { class: 'primaer', 'data-aktion': 'ergebnis-speichern', onclick: () => versuche(() => {
          const nm = nmZeile.hidden ? null : [Number(nh.value), Number(ng.value)];
          offenesSpiel = null;
          aendere(setzeErgebnis(t, s.id, [Number(h.value), Number(g.value)], nm));
        }) }, 'Speichern')));
  }

  function planAnsicht() {
    const zeiten = anstosszeiten(t);
    return el('ol', { class: 'spielplan' }, t.spiele.map((s, i) => {
      const k = konflikt(t, s);
      const verschiebbar = s.status === 'offen';
      return el('li', { class: `spiel ${s.status}${k ? ' konflikt' : ''}${t.uhr?.spielId === s.id ? ' aktuell' : ''}`, 'data-spiel': s.id },
        el('div', { class: 'spiel-kopf' }, el('span', { class: 'zeit' }, zeiten.get(s.id)), el('span', { class: 'phase' }, spielTitel(t, s))),
        el('div', { class: 'paarung' },
          el('span', { class: 'heim' }, seitenName(t, s, 'heim')),
          el('span', { class: 'stand' }, ergebnisText(s) || '–'),
          el('span', { class: 'gast' }, seitenName(t, s, 'gast'))),
        k ? el('p', { class: 'hinweis' }, 'Die Paarung passt nicht mehr zu den korrigierten Ergebnissen – bitte prüfen.') : null,
        offenesSpiel === s.id ? ergebnisEingabe(s) : el('div', { class: 'knopfreihe' },
          s.status !== 'beendet' ? el('button', { class: 'primaer', 'data-aktion': 'uhr', onclick: () => ctx.navigiere(`#/t/${t.id}/spiel/${s.id}`) }, s.status === 'laeuft' ? '▶ Zur Uhr' : '▶ Anpfiff') : null,
          el('button', { 'data-aktion': 'korrigieren', onclick: () => {
            if (s.status === 'laeuft' && !ctx.fenster.confirm('Das Spiel läuft noch. Ergebnis jetzt eintragen und die Uhr beenden?')) return;
            offenesSpiel = s.id; zeichne();
          } }, s.status === 'beendet' ? '✎ Korrigieren' : '✎ Ergebnis'),
          verschiebbar ? el('button', { class: 'klein', 'data-aktion': 'hoch', 'aria-label': 'früher', disabled: i === 0, onclick: () => aendere({ ...t, spiele: verschiebe(t.spiele, s.id, i - 1) }) }, '↑') : null,
          verschiebbar ? el('button', { class: 'klein', 'data-aktion': 'runter', 'aria-label': 'später', disabled: i === t.spiele.length - 1, onclick: () => aendere({ ...t, spiele: verschiebe(t.spiele, s.id, i + 1) }) }, '↓') : null));
    }));
  }

  function tabellenAnsicht() {
    return el('div', {}, Object.keys(t.gruppen).map((g) => {
      const tab = tabelle(t, g);
      const fertig = gruppeFertig(t, g);
      const losTeams = tab.offen.flat();
      return el('div', { class: 'gruppe', 'data-gruppe': g },
        el('h2', {}, Object.keys(t.gruppen).length > 1 ? `Gruppe ${g}` : 'Tabelle', fertig ? '' : el('small', {}, ' (läuft)')),
        el('table', { class: 'tabelle' },
          el('thead', {}, el('tr', {}, ['Pl.', 'Mannschaft', 'Sp', 'S', 'U', 'N', 'Tore', 'Diff', 'Pkt'].map((x) => el('th', {}, x)))),
          el('tbody', {}, tab.zeilen.map((z) => el('tr', {},
            el('td', {}, String(z.rang)), el('td', {}, teamName(t, z.teamId)),
            [z.sp, z.s, z.u, z.n, `${z.tore}:${z.gegen}`, z.diff > 0 ? `+${z.diff}` : z.diff, z.punkte].map((x) => el('td', {}, String(x))))))),
        fertig && losTeams.length && losGruppe !== g
          ? el('button', { class: 'gross', 'data-aktion': 'los', onclick: () => { losGruppe = g; losFolge = []; zeichne(); } }, `Gleichstand: ${losTeams.map((x) => teamName(t, x)).join(', ')} – Los entscheiden`)
          : null,
        losGruppe === g ? el('div', { class: 'los' },
          el('p', {}, 'Mannschaften in der ausgelosten Reihenfolge antippen:'),
          el('div', { class: 'knopfreihe' }, losTeams.filter((x) => !losFolge.includes(x)).map((x) => el('button', { 'data-los-team': x, onclick: () => {
            losFolge.push(x);
            if (losFolge.length === losTeams.length) {
              const rest = (t.los[g] ?? []).filter((y) => !losTeams.includes(y));
              losGruppe = null;
              aendere(setzeLos(t, g, [...losFolge, ...rest]));
            } else zeichne();
          } }, teamName(t, x)))),
          losFolge.length ? el('p', {}, `Bisher: ${losFolge.map((x) => teamName(t, x)).join(' → ')}`) : null) : null);
    }));
  }

  function ergebnisAnsicht() {
    const fertig = t.spiele.every((s) => s.status === 'beendet');
    return el('div', {},
      el('h2', {}, fertig ? 'Endplatzierung' : 'Platzierung (vorläufig)'),
      el('ol', { class: 'platzierung' }, endplatzierung(t).map((p) => el('li', { value: String(p.rang) }, teamName(t, p.teamId)))),
      el('button', { class: 'gross primaer', 'data-aktion': 'pdf', onclick: () => versuche(() => ctx.dienste.pdf?.(t)) }, 'PDF erstellen und teilen'));
  }

  // Leiste mit der laufenden Uhr: Restzeit sichtbar, ein Tipp führt zurück zur Uhr.
  const laufend = el('div', { class: 'laufend-platz' });
  function zeigeLaufend() {
    const frisch = ctx.laden(t.id);
    const u = frisch?.uhr;
    const s = u && frisch.spiele.find((x) => x.id === u.spielId);
    if (!s) { laufend.replaceChildren(); return; }
    const r = restMs(u, ctx.jetzt());
    laufend.replaceChildren(el('button', { class: `laufend${r === 0 ? ' abgelaufen' : ''}`, onclick: () => ctx.navigiere(`#/t/${t.id}/spiel/${s.id}`) },
      el('span', {}, `${spielTitel(frisch, s)}: ${seitenName(frisch, s, 'heim')} – ${seitenName(frisch, s, 'gast')}`),
      el('strong', {}, r === 0 ? 'Zeit abgelaufen ›' : `${formatiere(r)} ›`)));
  }

  function zeichne() {
    zeigeLaufend();
    const ansicht = reiter === 'tabellen' ? tabellenAnsicht() : reiter === 'ergebnis' ? ergebnisAnsicht() : planAnsicht();
    inhalt.replaceChildren(meldung, ansicht);
  }

  wurzel.append(
    el('header', { class: 'kopf' }, el('button', { class: 'kopf-knopf', onclick: () => ctx.navigiere('#/'), 'aria-label': 'Zurück' }, '‹'),
      el('h1', {}, t.name, el('small', {}, ` ${datumDeutsch(t.datum)}`))),
    el('nav', { class: 'reiterleiste' }, reiterKnopf('plan', 'Spielplan'), reiterKnopf('tabellen', 'Tabellen'), reiterKnopf('ergebnis', 'Ergebnis')),
    laufend, inhalt);
  zeichne();
  return ctx.beimTakt?.(zeigeLaufend);
}
