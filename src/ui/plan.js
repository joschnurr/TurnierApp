// Turnieransicht mit drei Reitern: Spielplan, Tabellen, Ergebnis.
import { anstosszeiten, verschiebe, rundenVon, rundeDes, uhrzeit } from '../core/spielplan.js';
import { tabelle, gruppeFertig } from '../core/tabelle.js';
import { konflikt, endplatzierung } from '../core/ko.js';
import { setzeErgebnis, setzeLos, neueRunde, rundeFertig, setzeSiebenmeter } from '../core/turnier.js';
import { datumDeutsch, mmss, sekAus } from './dom.js';
import { restMs, formatiere } from '../core/uhr.js';
import { spielTitel, teamName, seitenName, ergebnisText, teamHex, seitenTeam } from '../core/texte.js';
import { trikotEl } from './trikot.js';
import { zeitwahl } from './zeitwahl.js';
import { koBaum } from '../core/ko-baum.js';
import { siegerbildDaten } from '../core/siegerbild-daten.js';

export { spielTitel, teamName, platzhalter, seitenName, ergebnisText } from '../core/texte.js';

export function zeigePlan(wurzel, ctx, id, reiter = 'plan') {
  const { el } = ctx;
  let t = ctx.laden(id);
  if (!t) { ctx.navigiere('#/'); return; }
  let offenesSpiel = null; // Spiel-ID mit offener Ergebnis-Eingabe
  let losGruppe = null; let losFolge = [];
  let siebenmeterOffen = null; // „Gruppe|a|b“ mit offener Eingabe
  let rundeFormular = false;
  const inhalt = el('section', { class: 'inhalt' });
  const reiterleiste = el('nav', { class: 'reiterleiste' });
  const meldung = el('div', { class: 'fehler', role: 'alert' });

  const aendere = (neu) => { t = neu; ctx.speichern(t); zeichne(); };
  const versuche = (f) => { try { meldung.textContent = ''; f(); } catch (e) { meldung.textContent = e.message; } };

  const reiterKnopf = (r, text) => el('button', { class: `reiter${r === reiter ? ' aktiv' : ''}`, 'data-reiter': r, 'aria-selected': String(r === reiter), onclick: () => { reiter = r; ctx.fenster.history?.replaceState?.(null, '', `#/t/${t.id}/${r}`); zeichne(); } }, text);

  function ergebnisEingabe(s) {
    const zahl = (wert, label) => el('input', { type: 'number', min: '0', inputmode: 'numeric', value: String(wert ?? 0), 'aria-label': label });
    const h = zahl(s.tore?.[0], 'Tore Heim'); const g = zahl(s.tore?.[1], 'Tore Gast');
    const nh = zahl(s.siebenmeter?.[0], 'Siebenmeter Heim'); const ng = zahl(s.siebenmeter?.[1], 'Siebenmeter Gast');
    const nmZeile = el('div', { class: 'siebenmeter' }, el('span', {}, 'Siebenmeter:'), nh, el('span', {}, ':'), ng);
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

  // Formular für die nächste Runde: Spielzeit/Pause wie zuletzt, Start direkt nach dem letzten Spiel.
  function rundeAnlegen() {
    const runden = rundenVon(t);
    const letzte = runden[runden.length - 1];
    const zeiten = anstosszeiten(t);
    const [h, m] = zeiten.get(t.spiele[t.spiele.length - 1].id).split(':').map(Number);
    const vorschlag = uhrzeit((h * 60 + m) * 60 + letzte.spielzeitSek + letzte.pauseSek);
    if (!rundeFormular) {
      return el('button', { class: 'gross primaer', 'data-aktion': 'naechste-runde', onclick: () => { rundeFormular = true; zeichne(); } }, `+ Nächste Runde (Runde ${runden.length + 1})`);
    }
    const feld = (label, eingabe) => el('label', { class: 'feld' }, el('span', {}, label), eingabe);
    const spielzeitWahl = zeitwahl(ctx, { id: 'r-spielzeit', name: 'Spielzeit', sek: letzte.spielzeitSek, min: 30, vorschlaege: [5, 6, 7, 8, 10, 12] });
    const pauseWahl = zeitwahl(ctx, { id: 'r-pause', name: 'Pause', sek: letzte.pauseSek, min: 0, vorschlaege: [0, 1, 2, 3, 5] });
    const spielzeit = spielzeitWahl.eingabe; const pause = pauseWahl.eingabe;
    const start = el('input', { id: 'r-start', type: 'time', value: vorschlag });
    return el('div', { class: 'runde-formular formular' },
      el('h2', {}, `Runde ${runden.length + 1} – jeder gegen jeden`),
      feld('Spielzeit je Spiel', spielzeitWahl), feld('Pause zwischen den Spielen', pauseWahl), feld('Anstoß', start),
      el('div', { class: 'knopfreihe' },
        el('button', { onclick: () => { rundeFormular = false; zeichne(); } }, 'Abbrechen'),
        el('button', { class: 'primaer', 'data-aktion': 'runde-anlegen', onclick: () => versuche(() => {
          const sz = sekAus(spielzeit.value); const ps = sekAus(pause.value);
          if (Number.isNaN(sz) || Number.isNaN(ps)) throw new Error('Spielzeit und Pause bitte als mm:ss eingeben.');
          const neu = neueRunde(t, { spielzeitSek: sz, pauseSek: ps, start: start.value }, ctx.fenster.Math?.random ?? Math.random);
          rundeFormular = false;
          aendere(neu);
        }) }, 'Runde anlegen')));
  }

  function planAnsicht() {
    const zeiten = anstosszeiten(t);
    const runden = rundenVon(t);
    const liste = el('ol', { class: 'spielplan' }, t.spiele.flatMap((s, i) => {
      const kopf = runden.length > 1 && (i === 0 || rundeDes(t.spiele[i - 1]) !== rundeDes(s))
        ? [el('li', { class: 'runde-kopf' }, `Runde ${rundeDes(s)} · ${mmss(runden[rundeDes(s) - 1].spielzeitSek)} min`)] : [];
      const gleicheRunde = (j) => t.spiele[j] && rundeDes(t.spiele[j]) === rundeDes(s);
      return [...kopf, spielZeile(s, i, zeiten, gleicheRunde)];
    }));
    return el('div', {}, gleichstandHinweis(), liste, t.modus === 'liga' && rundeFertig(t) ? rundeAnlegen() : null);
  }

  const trikot = (id) => (id ? trikotEl(ctx.doc, teamHex(t, id)) : null);
  const mitTrikot = (s, seite) => trikot(seitenTeam(t, s, seite));

  function spielZeile(s, i, zeiten, gleicheRunde) {
    const k = konflikt(t, s);
    const verschiebbar = s.status === 'offen';
    return el('li', { class: `spiel ${s.status}${k ? ' konflikt' : ''}${t.uhr?.spielId === s.id ? ' aktuell' : ''}`, 'data-spiel': s.id },
      el('div', { class: 'spiel-kopf' }, el('span', { class: 'zeit' }, zeiten.get(s.id)), el('span', { class: 'phase' }, spielTitel(t, s))),
      el('div', { class: 'paarung' },
        el('span', { class: 'heim' }, mitTrikot(s, 'heim'), seitenName(t, s, 'heim')),
        el('span', { class: 'stand' }, ergebnisText(s) || '–'),
        el('span', { class: 'gast' }, seitenName(t, s, 'gast'), mitTrikot(s, 'gast'))),
      k ? el('p', { class: 'hinweis' }, 'Die Paarung passt nicht mehr zu den korrigierten Ergebnissen – bitte prüfen.') : null,
      offenesSpiel === s.id ? ergebnisEingabe(s) : el('div', { class: 'knopfreihe' },
        s.status !== 'beendet' ? el('button', { class: 'primaer', 'data-aktion': 'uhr', onclick: () => ctx.navigiere(`#/t/${t.id}/spiel/${s.id}`) }, s.status === 'laeuft' ? '▶ Zur Uhr' : '▶ Anpfiff') : null,
        el('button', { 'data-aktion': 'korrigieren', onclick: () => {
          if (s.status === 'laeuft' && !ctx.fenster.confirm('Das Spiel läuft noch. Ergebnis jetzt eintragen und die Uhr beenden?')) return;
          offenesSpiel = s.id; zeichne();
        } }, s.status === 'beendet' ? '✎ Korrigieren' : '✎ Ergebnis'),
        verschiebbar ? el('button', { class: 'klein', 'data-aktion': 'hoch', 'aria-label': 'früher', disabled: !gleicheRunde(i - 1), onclick: () => aendere({ ...t, spiele: verschiebe(t.spiele, s.id, i - 1) }) }, '↑') : null,
        verschiebbar ? el('button', { class: 'klein', 'data-aktion': 'runter', 'aria-label': 'später', disabled: !gleicheRunde(i + 1), onclick: () => aendere({ ...t, spiele: verschiebe(t.spiele, s.id, i + 1) }) }, '↓') : null));
  }

  function tabellenAnsicht() {
    const runden = rundenVon(t);
    if (runden.length > 1) {
      return el('div', {},
        tabellenBlock('A', 'Tageswertung', { 'data-runde': 'gesamt' }, true),
        runden.map((r) => tabellenBlock('A', `Runde ${r.nr} · ${mmss(r.spielzeitSek)} min`, { 'data-runde': String(r.nr) }, false, r.nr)));
    }
    return el('div', {}, Object.keys(t.gruppen).map((g) => tabellenBlock(g, Object.keys(t.gruppen).length > 1 ? `Gruppe ${g}` : 'Tabelle', {}, true)));
  }

  // Eine Tabelle; das Los gibt es nur in der maßgeblichen (Gruppe bzw. Tageswertung).
  function tabellenBlock(g, titel, attrs, mitLos, runde) {
    const tab = tabelle(t, g, { runde });
    const fertig = gruppeFertig(t, g, { runde });
    const losTeams = mitLos ? tab.offen.flat() : [];
    return el('div', { class: 'gruppe', 'data-gruppe': mitLos ? g : null, ...attrs },
      el('h2', {}, titel, fertig ? '' : el('small', {}, ' (läuft)')),
      el('table', { class: 'tabelle' },
        el('thead', {}, el('tr', {}, ['Pl.', 'Mannschaft', 'Sp', 'S', 'U', 'N', 'Tore', 'Diff', 'Pkt'].map((x) => el('th', {}, x)))),
        el('tbody', {}, tab.zeilen.map((z) => el('tr', {},
          el('td', {}, String(z.rang)), el('td', {}, trikot(z.teamId), teamName(t, z.teamId)),
          [z.sp, z.s, z.u, z.n, `${z.tore}:${z.gegen}`, z.diff > 0 ? `+${z.diff}` : z.diff, z.punkte].map((x) => el('td', {}, String(x))))))),
      // Gleichstand nach allen Regeln: zwei Mannschaften → Entscheidungs-Siebenmeterschießen mit
      // Ergebnis; drei oder mehr → Reihenfolge antippen (nach Siebenmeterschießen oder Los).
      fertig ? tab.offen.map((gleich) => (gleich.length === 2 ? siebenmeterBlock(g, gleich) : losGruppe !== g
        ? el('button', { class: 'gross', 'data-aktion': 'los', onclick: () => { losGruppe = g; losFolge = []; zeichne(); } },
          `Gleichstand: ${gleich.map((x) => teamName(t, x)).join(', ')} – Reihenfolge nach Siebenmeterschießen eintragen`)
        : null)) : null,
      losGruppe === g ? el('div', { class: 'los' },
        el('p', {}, 'Mannschaften in der Reihenfolge antippen, die das Siebenmeterschießen (notfalls das Los) ergeben hat:'),
        el('div', { class: 'knopfreihe' }, losTeams.filter((x) => !losFolge.includes(x)).map((x) => el('button', { 'data-los-team': x, onclick: () => {
          losFolge.push(x);
          if (losFolge.length === losTeams.length) {
            const rest = (t.los[g] ?? []).filter((y) => !losTeams.includes(y));
            losGruppe = null;
            aendere(setzeLos(t, g, [...losFolge, ...rest]));
          } else zeichne();
        } }, teamName(t, x)))),
        losFolge.length ? el('p', {}, `Bisher: ${losFolge.map((x) => teamName(t, x)).join(' → ')}`) : null) : null);
  }

  function siebenmeterBlock(g, [a, b]) {
    const schluessel = `${g}|${a}|${b}`;
    if (siebenmeterOffen !== schluessel) {
      return el('button', { class: 'gross primaer', 'data-aktion': 'siebenmeter', onclick: () => { siebenmeterOffen = schluessel; zeichne(); } },
        `Gleichstand: ${teamName(t, a)} und ${teamName(t, b)} – Entscheidungs-Siebenmeterschießen eintragen`);
    }
    const zahl = (id) => el('input', { type: 'number', min: '0', inputmode: 'numeric', value: '0', 'aria-label': `Siebenmeter ${teamName(t, id)}` });
    const ea = zahl(a); const eb = zahl(b);
    return el('div', { class: 'siebenmeter-eingabe' },
      el('p', {}, 'Entscheidungs-Siebenmeterschießen – Treffer eintragen:'),
      el('div', { class: 'tore' }, el('label', {}, trikot(a), teamName(t, a)), ea, el('span', {}, ':'), eb, el('label', {}, trikot(b), teamName(t, b))),
      el('div', { class: 'knopfreihe' },
        el('button', { onclick: () => { siebenmeterOffen = null; zeichne(); } }, 'Abbrechen'),
        el('button', { class: 'primaer', 'data-aktion': 'siebenmeter-speichern', onclick: () => versuche(() => {
          const neu = setzeSiebenmeter(t, g, [a, b], [Number(ea.value), Number(eb.value)]);
          siebenmeterOffen = null;
          aendere(neu);
        }) }, 'Speichern')));
  }

  // Hinweis im Spielplan, sobald eine fertige Tabelle einen Gleichstand hat.
  function gleichstandHinweis() {
    const offen = Object.keys(t.gruppen).filter((g) => gruppeFertig(t, g)).flatMap((g) => tabelle(t, g).offen);
    if (!offen.length) return null;
    return el('div', { class: 'hinweis-siebenmeter' },
      el('p', {}, ...offen.map((gleich) => `Gleichstand: ${gleich.map((x) => teamName(t, x)).join(', ')} – bitte ein Entscheidungs-Siebenmeterschießen durchführen. `)),
      el('button', { class: 'primaer', onclick: () => { reiter = 'tabellen'; ctx.fenster.history?.replaceState?.(null, '', `#/t/${t.id}/tabellen`); zeichne(); } }, 'Ergebnis eintragen ›'));
  }

  // K.-o.-Runde als Turnierbaum: Spalten Viertelfinale → Halbfinale → Finale, darunter die
  // Platzierungsspiele. Sieger fett, Platzhalter („1. Gruppe A“) kursiv.
  function koSpielKarte(sp) {
    const zeileVon = (x) => el('div', { class: `ko-team${sp.sieger === x ? ' sieger' : ''}${sp[x].fest ? '' : ' platzhalter'}` },
      sp[x].fest ? trikotEl(ctx.doc, sp[x].hex, 18) : null, el('span', {}, sp[x].name));
    return el('button', { class: `ko-spiel ${sp.status}`, 'data-ko-spiel': sp.id, onclick: () => { reiter = 'plan'; zeichne(); ctx.doc.querySelector(`[data-spiel="${sp.id}"]`)?.scrollIntoView?.({ block: 'center' }); } },
      el('div', { class: 'ko-titel' }, sp.titel, sp.ergebnis ? el('strong', {}, ` ${sp.ergebnis}`) : null),
      zeileVon('heim'), zeileVon('gast'));
  }
  function koAnsicht() {
    const b = koBaum(t);
    return el('div', {},
      el('div', { class: 'ko-baum' }, b.runden.map((r) => el('div', { class: 'ko-spalte' }, el('h3', {}, r.titel), el('div', { class: 'ko-spiele' }, r.spiele.map(koSpielKarte))))),
      b.platzierung.length ? el('div', { class: 'ko-platzierung' }, el('h3', {}, 'Platzierungsspiele'), el('div', { class: 'ko-reihe' }, b.platzierung.map(koSpielKarte))) : null);
  }

  function ergebnisAnsicht() {
    const fertig = t.spiele.every((s) => s.status === 'beendet');
    return el('div', {},
      el('h2', {}, `${rundenVon(t).length > 1 ? 'Tageswertung: ' : ''}${fertig ? 'Endplatzierung' : 'Platzierung (vorläufig)'}`),
      // Punkte und Torverhältnis wie im Siegerbild (Tageswertung bzw. eigene Gruppe)
      el('ol', { class: 'platzierung' }, ((zeilen) => endplatzierung(t).map((p, i) => el('li', { value: String(p.rang) },
        trikot(p.teamId), el('span', { class: 'name' }, teamName(t, p.teamId)),
        el('span', { class: 'werte' }, `${zeilen[i].punkte} Pkt · ${zeilen[i].tore}`))))(siegerbildDaten(t).zeilen)),
      (t.entscheidungen ?? []).map((e) => el('p', { class: 'entscheidung' }, `${teamName(t, e.teams[0])} – ${teamName(t, e.teams[1])}: Siebenmeterschießen ${e.tore[0]}:${e.tore[1]}`)),
      el('button', { class: 'gross primaer', 'data-aktion': 'siegerbild', onclick: () => versuche(() => ctx.dienste.siegerbild?.(t)) }, '🏆 Siegerbild teilen'),
      el('button', { class: 'gross', 'data-aktion': 'pdf', onclick: () => versuche(() => ctx.dienste.pdf?.(t)) }, 'PDF erstellen und teilen'));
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
    const mitKo = Boolean(koBaum(t));
    if (reiter === 'ko' && !mitKo) reiter = 'plan';
    reiterleiste.replaceChildren(...[reiterKnopf('plan', 'Spielplan'), reiterKnopf('tabellen', 'Tabellen'), mitKo ? reiterKnopf('ko', 'Finalrunde') : null, reiterKnopf('ergebnis', 'Ergebnis')].filter(Boolean));
    const ansicht = reiter === 'tabellen' ? tabellenAnsicht() : reiter === 'ergebnis' ? ergebnisAnsicht() : reiter === 'ko' ? koAnsicht() : planAnsicht();
    inhalt.replaceChildren(meldung, ansicht);
  }

  wurzel.append(
    el('header', { class: 'kopf' }, el('button', { class: 'kopf-knopf', onclick: () => ctx.navigiere('#/'), 'aria-label': 'Zurück' }, '‹'),
      el('h1', {}, t.name, el('small', {}, ` ${datumDeutsch(t.datum)}`))),
    reiterleiste,
    laufend, inhalt);
  zeichne();
  return ctx.beimTakt?.(zeigeLaufend);
}
