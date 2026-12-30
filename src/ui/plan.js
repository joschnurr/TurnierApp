// Turnieransicht mit drei Reitern: Spielplan, Tabellen, Ergebnis.
import { t as tx } from '../core/sprache.js';
import { anstosszeiten, verschiebe, rundenVon, rundeDes, uhrzeit } from '../core/spielplan.js';
import { tabelle, gruppeFertig, entschiedeneGleichstaende } from '../core/tabelle.js';
import { konflikt, endplatzierung } from '../core/ko.js';
import { setzeErgebnis, setzeLos, neueRunde, rundeFertig, setzeSiebenmeter, alsNaechstes, offeneRunde, setzeStartpaarung, mischeRunde } from '../core/turnier.js';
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
  let losAuswahl = null; let losFolge = []; // { gruppe, teams } beim Antippen der Reihenfolge
  let siebenmeterOffen = null; // „Gruppe|a|b“ mit offener Eingabe
  let rundeFormular = false;
  const inhalt = el('section', { class: 'inhalt' });
  const reiterleiste = el('nav', { class: 'reiterleiste' });
  const meldung = el('div', { class: 'fehler', role: 'alert' });

  // Scheitert das Speichern (Speicher voll), geht das Spiel auf dem Bildschirm weiter – mit Meldung.
  const aendere = (neu) => {
    t = neu;
    let fehler = '';
    try { ctx.speichern(t); } catch (e) { fehler = e.message; }
    zeichne();
    meldung.textContent = fehler;
  };
  const versuche = (f) => { try { meldung.textContent = ''; f(); } catch (e) { meldung.textContent = e.message; } };

  const reiterKnopf = (r, text) => el('button', { class: `reiter${r === reiter ? ' aktiv' : ''}`, 'data-reiter': r, 'aria-selected': String(r === reiter), onclick: () => { reiter = r; ctx.fenster.history?.replaceState?.(null, '', `#/t/${t.id}/${r}`); zeichne(); } }, text);

  function ergebnisEingabe(s) {
    const zahl = (wert, label) => el('input', { type: 'number', min: '0', inputmode: 'numeric', value: String(wert ?? 0), 'aria-label': label });
    const h = zahl(s.tore?.[0], tx('toreHeim')); const g = zahl(s.tore?.[1], tx('toreGast'));
    const nh = zahl(s.siebenmeter?.[0], tx('siebenmeterHeim')); const ng = zahl(s.siebenmeter?.[1], tx('siebenmeterGast'));
    const nmZeile = el('div', { class: 'siebenmeter' }, el('span', {}, tx('siebenmeterDoppelpunkt')), nh, el('span', {}, ':'), ng);
    const pruefeNm = () => { nmZeile.hidden = s.phase === 'gruppe' || h.value !== g.value; };
    h.addEventListener('input', pruefeNm); g.addEventListener('input', pruefeNm); pruefeNm();
    return el('div', { class: 'ergebnis-eingabe' },
      el('div', { class: 'tore' }, h, el('span', {}, ':'), g), nmZeile,
      el('div', { class: 'knopfreihe' },
        el('button', { onclick: () => { offenesSpiel = null; zeichne(); } }, tx('abbrechen')),
        el('button', { class: 'primaer', 'data-aktion': 'ergebnis-speichern', onclick: () => versuche(() => {
          const nm = nmZeile.hidden ? null : [Number(nh.value), Number(ng.value)];
          offenesSpiel = null;
          aendere(setzeErgebnis(t, s.id, [Number(h.value), Number(g.value)], nm));
        }) }, tx('speichern'))));
  }

  // Formular für die nächste Runde: Spielzeit/Pause wie zuletzt, Start direkt nach dem letzten Spiel.
  function rundeAnlegen() {
    const runden = rundenVon(t);
    const letzte = runden[runden.length - 1];
    const zeiten = anstosszeiten(t);
    const [h, m] = zeiten.get(t.spiele[t.spiele.length - 1].id).split(':').map(Number);
    const vorschlag = uhrzeit((h * 60 + m) * 60 + letzte.spielzeitSek + letzte.pauseSek);
    if (!rundeFormular) {
      return el('button', { class: 'gross primaer', 'data-aktion': 'naechste-runde', onclick: () => { rundeFormular = true; zeichne(); } }, tx('naechsteRunde', runden.length + 1));
    }
    const feld = (label, eingabe) => el('label', { class: 'feld' }, el('span', {}, label), eingabe);
    const spielzeitWahl = zeitwahl(ctx, { id: 'r-spielzeit', name: tx('spielzeit'), sek: letzte.spielzeitSek, min: 30, vorschlaege: [5, 6, 7, 8, 10, 12] });
    const pauseWahl = zeitwahl(ctx, { id: 'r-pause', name: tx('pause'), sek: letzte.pauseSek, min: 0, vorschlaege: [0, 1, 2, 3, 5] });
    const spielzeit = spielzeitWahl.eingabe; const pause = pauseWahl.eingabe;
    const start = el('input', { id: 'r-start', type: 'time', value: vorschlag });
    return el('div', { class: 'runde-formular formular' },
      el('h2', {}, tx('rundeJederGegenJeden', runden.length + 1)),
      feld(tx('spielzeitJeSpiel'), spielzeitWahl), feld(tx('pauseZwischen'), pauseWahl), feld(tx('anstoss'), start),
      el('div', { class: 'knopfreihe' },
        el('button', { onclick: () => { rundeFormular = false; zeichne(); } }, tx('abbrechen')),
        el('button', { class: 'primaer', 'data-aktion': 'runde-anlegen', onclick: () => versuche(() => {
          const sz = sekAus(spielzeit.value); const ps = sekAus(pause.value);
          if (Number.isNaN(sz) || Number.isNaN(ps)) throw new Error(tx('spielzeitPauseFormat'));
          const neu = neueRunde(t, { spielzeitSek: sz, pauseSek: ps, start: start.value });
          rundeFormular = false;
          aendere(neu);
        }) }, tx('rundeAnlegen'))));
  }

  function planAnsicht() {
    const zeiten = anstosszeiten(t);
    const runden = rundenVon(t);
    // je Runde das erste offene Gruppenspiel – es braucht kein „Als Nächstes“
    const erstesOffenes = new Set(runden.map((r) => t.spiele.find((s) => s.phase === 'gruppe' && s.status === 'offen' && rundeDes(s) === r.nr)?.id));
    const liste = el('ol', { class: 'spielplan' }, t.spiele.flatMap((s, i) => {
      const kopf = runden.length > 1 && (i === 0 || rundeDes(t.spiele[i - 1]) !== rundeDes(s))
        ? [el('li', { class: 'runde-kopf' }, tx('rundeMitZeit', rundeDes(s), mmss(runden[rundeDes(s) - 1].spielzeitSek)))] : [];
      const gleicheRunde = (j) => t.spiele[j] && rundeDes(t.spiele[j]) === rundeDes(s);
      return [...kopf, spielZeile(s, i, zeiten, gleicheRunde, !erstesOffenes.has(s.id))];
    }));
    return el('div', {}, gleichstandHinweis(), startpaarungWahl(), liste, t.modus === 'liga' && rundeFertig(t) ? rundeAnlegen() : null);
  }

  // Startpaarung wählen, solange in der Runde nichts angepfiffen ist. Vorbelegt mit dem ersten Spiel;
  // als Gast stehen nur Mannschaften derselben Gruppe zur Wahl.
  function startpaarungWahl() {
    const nr = offeneRunde(t);
    if (nr === null) return null;
    const erstes = t.spiele.find((s) => s.phase === 'gruppe' && rundeDes(s) === nr);
    const gruppeVon = (id) => Object.keys(t.gruppen).find((g) => t.gruppen[g].includes(id));
    const auswahl = (label, ids, wert) => el('select', { 'aria-label': label },
      ids.map((id) => el('option', { value: id, selected: id === wert }, teamName(t, id))));
    const heim = auswahl(tx('startHeim'), t.teams.map((x) => x.id).filter(gruppeVon), erstes.heim.team);
    const gastPlatz = el('span', {});
    let gast;
    const gastNeu = (wert) => {
      const ids = t.gruppen[gruppeVon(heim.value)].filter((id) => id !== heim.value);
      gast = auswahl(tx('startGast'), ids, ids.includes(wert) ? wert : ids[0]);
      gastPlatz.replaceChildren(gast);
    };
    gastNeu(erstes.gast.team);
    heim.addEventListener('change', () => gastNeu(gast.value));
    return el('div', { class: 'startpaarung' },
      el('span', { class: 'titel' }, tx('startpaarung')),
      el('div', { class: 'wahl' }, heim, el('span', {}, tx('gegen')), gastPlatz),
      el('div', { class: 'knopfreihe' },
        el('button', { 'data-aktion': 'mischen', onclick: () => versuche(() => aendere(mischeRunde(t, ctx.fenster.Math?.random ?? Math.random))) }, tx('neuMischen')),
        el('button', { class: 'primaer', 'data-aktion': 'startpaarung', onclick: () => versuche(() => aendere(setzeStartpaarung(t, heim.value, gast.value))) }, tx('uebernehmen'))));
  }

  const trikot = (id) => (id ? trikotEl(ctx.doc, teamHex(t, id)) : null);
  const mitTrikot = (s, seite) => trikot(seitenTeam(t, s, seite));

  function spielZeile(s, i, zeiten, gleicheRunde, vorziehbar) {
    const k = konflikt(t, s);
    const verschiebbar = s.status === 'offen';
    return el('li', { class: `spiel ${s.status}${k ? ' konflikt' : ''}${t.uhr?.spielId === s.id ? ' aktuell' : ''}`, 'data-spiel': s.id },
      el('div', { class: 'spiel-kopf' }, el('span', { class: 'zeit' }, zeiten.get(s.id)), el('span', { class: 'phase' }, spielTitel(t, s))),
      el('div', { class: 'paarung' },
        el('span', { class: 'heim' }, mitTrikot(s, 'heim'), seitenName(t, s, 'heim')),
        el('span', { class: 'stand' }, ergebnisText(s) || '–'),
        el('span', { class: 'gast' }, seitenName(t, s, 'gast'), mitTrikot(s, 'gast'))),
      k ? el('p', { class: 'hinweis' }, tx('paarungPruefen')) : null,
      offenesSpiel === s.id ? ergebnisEingabe(s) : el('div', { class: 'knopfreihe' },
        s.status !== 'beendet' ? el('button', { class: 'primaer', 'data-aktion': 'uhr', onclick: () => ctx.navigiere(`#/t/${t.id}/spiel/${s.id}`) }, s.status === 'laeuft' ? tx('zurUhr') : tx('anpfiff')) : null,
        el('button', { 'data-aktion': 'korrigieren', onclick: () => {
          if (s.status === 'laeuft' && !ctx.fenster.confirm(tx('laeuftNochEintragen'))) return;
          offenesSpiel = s.id; zeichne();
        } }, s.status === 'beendet' ? tx('korrigieren') : tx('ergebnis')),
        verschiebbar && vorziehbar && s.phase === 'gruppe' ? el('button', { class: 'klein', 'data-aktion': 'vor', onclick: () => versuche(() => aendere(alsNaechstes(t, s.id))) }, tx('alsNaechstes')) : null,
        verschiebbar ? el('button', { class: 'klein', 'data-aktion': 'hoch', 'aria-label': tx('frueher'), disabled: !gleicheRunde(i - 1), onclick: () => aendere({ ...t, spiele: verschiebe(t.spiele, s.id, i - 1) }) }, '↑') : null,
        verschiebbar ? el('button', { class: 'klein', 'data-aktion': 'runter', 'aria-label': tx('spaeter'), disabled: !gleicheRunde(i + 1), onclick: () => aendere({ ...t, spiele: verschiebe(t.spiele, s.id, i + 1) }) }, '↓') : null));
  }

  function tabellenAnsicht() {
    const runden = rundenVon(t);
    if (runden.length > 1) {
      return el('div', {},
        tabellenBlock('A', tx('tageswertung'), { 'data-runde': 'gesamt' }, true),
        runden.map((r) => tabellenBlock('A', tx('rundeMitZeit', r.nr, mmss(r.spielzeitSek)), { 'data-runde': String(r.nr) }, false, r.nr)));
    }
    return el('div', {}, Object.keys(t.gruppen).map((g) => tabellenBlock(g, Object.keys(t.gruppen).length > 1 ? tx('gruppe', g) : tx('tabelle'), {}, true)));
  }

  // Eine Tabelle; das Los gibt es nur in der maßgeblichen (Gruppe bzw. Tageswertung).
  function tabellenBlock(g, titel, attrs, mitLos, runde) {
    const tab = tabelle(t, g, { runde });
    const fertig = gruppeFertig(t, g, { runde });
    const entschieden = mitLos && fertig ? entschiedeneGleichstaende(t, g, { runde }) : [];
    return el('div', { class: 'gruppe', 'data-gruppe': mitLos ? g : null, ...attrs },
      el('h2', {}, titel, fertig ? '' : el('small', {}, tx('laeuftNoch'))),
      el('table', { class: 'tabelle' },
        el('thead', {}, el('tr', {}, ['spaltePlatzKurz', 'spalteMannschaft', 'spalteSpiele', 'spalteSiege', 'spalteUnentschieden', 'spalteNiederlagen', 'spalteTore', 'spalteDiff', 'spaltePunkte'].map((x) => el('th', {}, tx(x))))),
        el('tbody', {}, tab.zeilen.map((z) => el('tr', {},
          el('td', {}, String(z.rang)), el('td', {}, trikot(z.teamId), teamName(t, z.teamId)),
          [z.sp, z.s, z.u, z.n, `${z.tore}:${z.gegen}`, z.diff > 0 ? `+${z.diff}` : z.diff, z.punkte].map((x) => el('td', {}, String(x))))))),
      // Gleichstand nach allen Regeln: zwei Mannschaften → Entscheidungs-Siebenmeterschießen mit
      // Ergebnis; drei oder mehr → Reihenfolge antippen (nach Siebenmeterschießen oder Los).
      mitLos && fertig ? tab.offen.map((gleich) => (gleich.length === 2 ? siebenmeterBlock(g, gleich)
        : istLosAuswahl(g, gleich) ? null
          : el('button', { class: 'gross', 'data-aktion': 'los', onclick: () => { losAuswahl = { gruppe: g, teams: gleich }; losFolge = []; zeichne(); } },
            tx('gleichstandReihenfolge', gleich.map((x) => teamName(t, x)).join(', '))))) : null,
      // Schon entschiedene Gleichstände lassen sich nachträglich korrigieren.
      entschieden.map((gleich) => {
        const e = gleich.length === 2 && (t.entscheidungen ?? []).find((x) => x.gruppe === g && gleich.every((y) => x.teams.includes(y)));
        if (e) return siebenmeterBlock(g, e.teams, e.tore);
        if (istLosAuswahl(g, gleich)) return null;
        return el('div', { class: 'entscheidung' },
          el('p', {}, tx('losReihenfolge', gleich.map((x) => teamName(t, x)).join(' → '))),
          el('button', { 'data-aktion': 'los-aendern', onclick: () => { losAuswahl = { gruppe: g, teams: gleich }; losFolge = []; zeichne(); } }, tx('reihenfolgeAendern')));
      }),
      losAuswahl?.gruppe === g ? losBlock(g) : null);
  }

  const istLosAuswahl = (g, teams) => losAuswahl?.gruppe === g && teams.every((x) => losAuswahl.teams.includes(x));

  // Mannschaften eines Gleichstands in der Reihenfolge antippen, die Siebenmeterschießen oder Los ergeben haben.
  function losBlock(g) {
    const losTeams = losAuswahl.teams;
    return el('div', { class: 'los' },
      el('p', {}, tx('reihenfolgeAntippen')),
      el('div', { class: 'knopfreihe' }, losTeams.filter((x) => !losFolge.includes(x)).map((x) => el('button', { 'data-los-team': x, onclick: () => {
        losFolge.push(x);
        if (losFolge.length === losTeams.length) {
          const rest = (t.los[g] ?? []).filter((y) => !losTeams.includes(y));
          losAuswahl = null;
          aendere(setzeLos(t, g, [...losFolge, ...rest]));
        } else zeichne();
      } }, teamName(t, x)))),
      el('div', { class: 'knopfreihe' },
        el('button', { onclick: () => { losAuswahl = null; losFolge = []; zeichne(); } }, tx('abbrechen'))),
      losFolge.length ? el('p', {}, tx('bisher', losFolge.map((x) => teamName(t, x)).join(' → '))) : null);
  }

  // Entscheidungs-Siebenmeterschießen zweier Mannschaften; mit `tore` ist es schon eingetragen
  // und lässt sich korrigieren.
  function siebenmeterBlock(g, [a, b], tore = null) {
    const schluessel = `${g}|${a}|${b}`;
    if (siebenmeterOffen !== schluessel) {
      if (tore) {
        return el('div', { class: 'entscheidung' },
          el('p', {}, tx('entscheidung', teamName(t, a), teamName(t, b), tore[0], tore[1])),
          el('button', { 'data-aktion': 'siebenmeter-korrigieren', onclick: () => { siebenmeterOffen = schluessel; zeichne(); } }, tx('korrigieren')));
      }
      return el('button', { class: 'gross primaer', 'data-aktion': 'siebenmeter', onclick: () => { siebenmeterOffen = schluessel; zeichne(); } },
        tx('gleichstandZwei', teamName(t, a), teamName(t, b)));
    }
    const zahl = (id, wert) => el('input', { type: 'number', min: '0', inputmode: 'numeric', value: String(wert ?? 0), 'aria-label': tx('siebenmeterVon', teamName(t, id)) });
    const ea = zahl(a, tore?.[0]); const eb = zahl(b, tore?.[1]);
    return el('div', { class: 'siebenmeter-eingabe' },
      el('p', {}, tx('entscheidungTreffer')),
      el('div', { class: 'tore' }, el('label', {}, trikot(a), teamName(t, a)), ea, el('span', {}, ':'), eb, el('label', {}, trikot(b), teamName(t, b))),
      el('div', { class: 'knopfreihe' },
        el('button', { onclick: () => { siebenmeterOffen = null; zeichne(); } }, tx('abbrechen')),
        el('button', { class: 'primaer', 'data-aktion': 'siebenmeter-speichern', onclick: () => versuche(() => {
          const neu = setzeSiebenmeter(t, g, [a, b], [Number(ea.value), Number(eb.value)]);
          siebenmeterOffen = null;
          aendere(neu);
        }) }, tx('speichern'))));
  }

  // Hinweis im Spielplan, sobald eine fertige Tabelle einen Gleichstand hat.
  function gleichstandHinweis() {
    const offen = Object.keys(t.gruppen).filter((g) => gruppeFertig(t, g)).flatMap((g) => tabelle(t, g).offen);
    if (!offen.length) return null;
    return el('div', { class: 'hinweis-siebenmeter' },
      el('p', {}, ...offen.map((gleich) => tx('gleichstandDurchfuehren', gleich.map((x) => teamName(t, x)).join(', ')))),
      el('button', { class: 'primaer', onclick: () => { reiter = 'tabellen'; ctx.fenster.history?.replaceState?.(null, '', `#/t/${t.id}/tabellen`); zeichne(); } }, tx('ergebnisEintragen')));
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
      b.platzierung.length ? el('div', { class: 'ko-platzierung' }, el('h3', {}, tx('platzierungsspiele')), el('div', { class: 'ko-reihe' }, b.platzierung.map(koSpielKarte))) : null);
  }

  function ergebnisAnsicht() {
    const fertig = t.spiele.every((s) => s.status === 'beendet');
    return el('div', {},
      el('h2', {}, `${rundenVon(t).length > 1 ? tx('tageswertungVor') : ''}${fertig ? tx('endplatzierung') : tx('platzierungVorlaeufig')}`),
      // Punkte und Torverhältnis wie im Siegerbild (Tageswertung bzw. eigene Gruppe)
      el('ol', { class: 'platzierung' }, ((zeilen) => endplatzierung(t).map((p, i) => el('li', { value: String(p.rang) },
        trikot(p.teamId), el('span', { class: 'name' }, teamName(t, p.teamId)),
        el('span', { class: 'werte' }, tx('punkteUndTore', zeilen[i].punkte, zeilen[i].tore)))))(siegerbildDaten(t).zeilen)),
      (t.entscheidungen ?? []).map((e) => el('p', { class: 'entscheidung' }, tx('entscheidung', teamName(t, e.teams[0]), teamName(t, e.teams[1]), e.tore[0], e.tore[1]))),
      el('button', { class: 'gross primaer', 'data-aktion': 'siegerbild', onclick: () => versuche(() => ctx.dienste.siegerbild?.(t)) }, tx('siegerbildTeilen')),
      el('button', { class: 'gross', 'data-aktion': 'pdf', onclick: () => versuche(() => ctx.dienste.pdf?.(t)) }, tx('pdfTeilen')));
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
      el('strong', {}, r === 0 ? tx('zeitAbgelaufen') : `${formatiere(r)} ›`)));
  }

  function zeichne() {
    zeigeLaufend();
    const mitKo = Boolean(koBaum(t));
    if (reiter === 'ko' && !mitKo) reiter = 'plan';
    reiterleiste.replaceChildren(...[reiterKnopf('plan', tx('reiterPlan')), reiterKnopf('tabellen', tx('reiterTabellen')), mitKo ? reiterKnopf('ko', tx('reiterKo')) : null, reiterKnopf('ergebnis', tx('reiterErgebnis'))].filter(Boolean));
    const ansicht = reiter === 'tabellen' ? tabellenAnsicht() : reiter === 'ergebnis' ? ergebnisAnsicht() : reiter === 'ko' ? koAnsicht() : planAnsicht();
    inhalt.replaceChildren(meldung, ansicht);
  }

  wurzel.append(
    el('header', { class: 'kopf' }, el('button', { class: 'kopf-knopf', onclick: () => ctx.navigiere('#/'), 'aria-label': tx('zurueck') }, '‹'),
      el('h1', {}, t.name, el('small', {}, ` ${datumDeutsch(t.datum)}`))),
    reiterleiste,
    laufend, inhalt);
  zeichne();
  return ctx.beimTakt?.(zeigeLaufend);
}
