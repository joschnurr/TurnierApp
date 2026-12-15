// Turnieransicht mit drei Reitern: Spielplan, Tabellen, Ergebnis.
import { anstosszeiten, verschiebe } from '../core/spielplan.js';
import { tabelle, gruppeFertig } from '../core/tabelle.js';
import { loeseAuf, konflikt, endplatzierung } from '../core/ko.js';
import { setzeErgebnis, setzeLos } from '../core/turnier.js';
import { datumDeutsch } from './dom.js';

const PHASEN = { vf: 'Viertelfinale', hf: 'Halbfinale', p7: 'Spiel um Platz 7', p5: 'Spiel um Platz 5', p3: 'Spiel um Platz 3', finale: 'Finale' };

// „Halbfinale 1“, „Gruppe A“ … – Nummer nur, wenn es die Phase mehrfach gibt.
export function spielTitel(turnier, spiel) {
  if (spiel.phase === 'gruppe') return `Gruppe ${spiel.gruppe}`;
  const gleiche = turnier.spiele.filter((s) => s.phase === spiel.phase);
  return gleiche.length > 1 ? `${PHASEN[spiel.phase]} ${gleiche.indexOf(spiel) + 1}` : PHASEN[spiel.phase];
}

export const teamName = (turnier, id) => turnier.teams.find((t) => t.id === id)?.name ?? '?';

export function platzhalter(turnier, ref) {
  if ('gruppe' in ref) return `${ref.rang}. Gruppe ${ref.gruppe}`;
  const s = turnier.spiele.find((x) => x.id === (ref.sieger ?? ref.verlierer));
  return `${'sieger' in ref ? 'Sieger' : 'Verlierer'} ${s ? spielTitel(turnier, s) : '?'}`;
}

// Name der Mannschaft für eine Seite: feste Paarung, sonst Auflösung, sonst Platzhalter.
export function seitenName(turnier, spiel, seite) {
  const fest = seite === 'heim' ? spiel.heimTeam : spiel.gastTeam;
  const id = fest ?? loeseAuf(turnier, spiel[seite]);
  return id ? teamName(turnier, id) : platzhalter(turnier, spiel[seite]);
}

export function ergebnisText(spiel) {
  if (!spiel.tore) return '';
  const n = spiel.neunmeter ? ` (${spiel.neunmeter[0]}:${spiel.neunmeter[1]} n. N.)` : '';
  return `${spiel.tore[0]} : ${spiel.tore[1]}${n}`;
}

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
          el('button', { 'data-aktion': 'korrigieren', onclick: () => { offenesSpiel = s.id; zeichne(); } }, s.status === 'beendet' ? '✎ Korrigieren' : '✎ Ergebnis'),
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

  function zeichne() {
    const ansicht = reiter === 'tabellen' ? tabellenAnsicht() : reiter === 'ergebnis' ? ergebnisAnsicht() : planAnsicht();
    inhalt.replaceChildren(meldung, ansicht);
  }

  wurzel.append(
    el('header', { class: 'kopf' }, el('button', { class: 'kopf-knopf', onclick: () => ctx.navigiere('#/'), 'aria-label': 'Zurück' }, '‹'),
      el('h1', {}, t.name, el('small', {}, ` ${datumDeutsch(t.datum)}`))),
    el('nav', { class: 'reiterleiste' }, reiterKnopf('plan', 'Spielplan'), reiterKnopf('tabellen', 'Tabellen'), reiterKnopf('ergebnis', 'Ergebnis')),
    inhalt);
  zeichne();
}
