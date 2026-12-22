// Spieluhr im Vollbild: große Restzeit, Spielstand mit +/-, Start/Pause, Abpfiff, Töne.
import { t as tx } from '../core/sprache.js';
import { restMs, abgelaufen, laeuft, formatiere } from '../core/uhr.js';
import { anpfiff, pause, tor, abpfiff, abbrechen } from '../core/turnier.js';
import { loeseAuf } from '../core/ko.js';
import { rundeVonSpiel } from '../core/spielplan.js';
import { ladeToene } from './toene.js';
import { spielTitel, seitenName } from './plan.js';
import { teamHex, seitenTeam } from '../core/texte.js';
import { trikotEl } from './trikot.js';

export function zeigeUhr(wurzel, ctx, id, sid) {
  const { el, dienste } = ctx;
  let t = ctx.laden(id);
  const spiel = () => t?.spiele.find((s) => s.id === sid);
  if (!t || !spiel()) { ctx.navigiere(t ? `#/t/${id}` : '#/'); return; }
  const toene = ladeToene(ctx.storage);
  const uhrVon = () => (t.uhr?.spielId === sid ? t.uhr : null);
  const rest = () => (uhrVon() ? restMs(uhrVon(), ctx.jetzt()) : spiel().status === 'beendet' ? 0 : rundeVonSpiel(t, spiel()).spielzeitSek * 1000);
  let letzteAnzeige = null;

  const anzeige = el('div', { id: 'restzeit', class: 'restzeit', 'aria-live': 'off' });
  const stand = el('div', { class: 'spielstand' });
  const steuerung = el('div', { class: 'steuerung' });
  const meldung = el('div', { class: 'fehler', role: 'alert' });
  const nmH = el('input', { type: 'number', min: '0', inputmode: 'numeric', value: '0', 'aria-label': tx('siebenmeterHeim') });
  const nmG = el('input', { type: 'number', min: '0', inputmode: 'numeric', value: '0', 'aria-label': tx('siebenmeterGast') });
  const siebenmeter = el('div', { class: 'siebenmeter', hidden: true }, el('span', {}, tx('siebenmeterschiessen')), nmH, el('span', {}, ':'), nmG);
  const tonHinweis = el('div', { class: 'ton-hinweis-platz' });
  const rahmen = el('div', { class: 'uhr' });

  // Scheitert das Speichern (Speicher voll), geht das Spiel auf dem Bildschirm weiter – mit Meldung.
  const aendere = (neu) => {
    t = neu;
    let fehler = '';
    try { ctx.speichern(t); } catch (e) { fehler = e.message; }
    zeichne();
    meldung.textContent = fehler;
  };
  const versuche = (f) => { try { meldung.textContent = ''; f(); } catch (e) { meldung.textContent = e.message; } };
  const torKnopf = (seite, delta) => el('button', { class: `tor ${delta > 0 ? 'plus' : 'minus'}`, 'data-aktion': `tor-${seite}-${delta > 0 ? 'plus' : 'minus'}`, 'aria-label': tx(`tor${seite === 'heim' ? 'Heim' : 'Gast'}${delta > 0 ? '' : 'Zurueck'}`),
    onclick: () => versuche(() => aendere(tor(t, sid, seite, delta))) }, delta > 0 ? '+' : '−');

  function naechstesSpiel() {
    return t.spiele.find((s) => s.status !== 'beendet' && s.id !== sid && (s.heimTeam || (loeseAuf(t, s.heim) && loeseAuf(t, s.gast))));
  }

  function zeichne() {
    const s = spiel();
    const r = rest();
    anzeige.textContent = formatiere(r);
    letzteAnzeige = anzeige.textContent;
    zeigeTonHinweis();
    const ende = s.status === 'laeuft' && uhrVon() && abgelaufen(uhrVon(), ctx.jetzt());
    rahmen.classList.toggle('abgelaufen', Boolean(ende));
    rahmen.classList.toggle('pausiert', Boolean(uhrVon() && !laeuft(uhrVon()) && !ende));
    const tore = s.tore ?? [0, 0];
    // Je Mannschaft eine Spalte: Trikot, Name, Torzahl, +/-; in der Mitte nur der Doppelpunkt.
    const seite = (x, i) => {
      const id = seitenTeam(t, s, x);
      return el('div', { class: 'seite' },
        el('div', { class: 'name' }, id ? trikotEl(ctx.doc, teamHex(t, id), 44) : null, seitenName(t, s, x)),
        el('div', { class: 'tore-zahl' }, String(tore[i])),
        s.status === 'laeuft' ? el('div', { class: 'tor-knoepfe' }, torKnopf(x, -1), torKnopf(x, 1)) : null);
    };
    stand.replaceChildren(seite('heim', 0), el('div', { class: 'trenner' }, ':'), seite('gast', 1));
    siebenmeter.hidden = !(s.status === 'laeuft' && s.phase !== 'gruppe' && tore[0] === tore[1]);
    const anderes = t.uhr && t.uhr.spielId !== sid;
    const start = (text) => el('button', { class: 'gross primaer', 'data-aktion': 'start', onclick: () => versuche(() => {
      dienste.freischalten?.();
      aendere(anpfiff(t, sid, ctx.jetzt()));
    }) }, text);
    steuerung.replaceChildren(...[
      anderes ? el('p', { class: 'hinweis' }, tx('anderesSpiel')) : null,
      s.status === 'offen' && !anderes ? start(tx('anpfiff')) : null,
      s.status === 'laeuft' && uhrVon() && laeuft(uhrVon()) && !ende ? el('button', { class: 'gross', 'data-aktion': 'pause', onclick: () => aendere(pause(t, ctx.jetzt())) }, tx('pauseKnopf')) : null,
      s.status === 'laeuft' && (!uhrVon() || !laeuft(uhrVon())) && !ende ? start(tx('weiter')) : null,
      s.status === 'laeuft' ? el('button', { class: `gross${ende ? ' primaer' : ''}`, 'data-aktion': 'abpfiff', onclick: () => versuche(() => {
        if (!ende && !ctx.fenster.confirm(tx('vorAblaufBeenden'))) return;
        const nm = siebenmeter.hidden ? null : [Number(nmH.value), Number(nmG.value)];
        aendere(abpfiff(t, sid, nm));
      }) }, ende ? tx('abpfiffUebernehmen') : tx('spielBeenden')) : null,
      s.status === 'laeuft' ? el('button', { class: 'gross', 'data-aktion': 'abbrechen', onclick: () => {
        if (!ctx.fenster.confirm(tx('spielAbbrechenFrage'))) return;
        aendere(abbrechen(t, sid));
      } }, tx('spielAbbrechen')) : null,
      s.status === 'beendet' ? el('button', { class: 'gross primaer', 'data-aktion': 'naechstes', onclick: () => {
        const n = naechstesSpiel();
        ctx.navigiere(n ? `#/t/${t.id}/spiel/${n.id}` : `#/t/${t.id}`);
      } }, naechstesSpiel() ? tx('naechstesSpiel') : tx('zumSpielplan')) : null,
    ].filter(Boolean));
  }

  // Töne spielt der Taktgeber der App; hier wird nur die Anzeige nachgeführt.
  function takt() {
    const neu = formatiere(rest());
    if (neu !== letzteAnzeige || (rest() === 0 && !rahmen.classList.contains('abgelaufen'))) zeichne();
  }

  function zeigeTonHinweis() {
    const gesperrt = dienste.tonBereit && !dienste.tonBereit();
    const leise = toene.lautstaerke <= 0;
    tonHinweis.replaceChildren(...(gesperrt || leise ? [el('button', { class: 'ton-hinweis', onclick: () => {
      if (leise) { ctx.navigiere('#/toene'); return; }
      dienste.freischalten?.(); zeichne();
    } }, leise ? tx('lautstaerkeNull') : tx('tonGesperrt'))] : []));
  }

  rahmen.append(
    el('div', { class: 'uhr-kopf' },
      el('button', { class: 'kopf-knopf', onclick: () => ctx.navigiere(`#/t/${t.id}`), 'aria-label': tx('zumSpielplan') }, '‹'),
      el('span', {}, `${spielTitel(t, spiel())} · ${t.name}`)),
    tonHinweis, anzeige, stand, siebenmeter, meldung, steuerung);
  wurzel.append(rahmen);
  zeichne();

  return ctx.beimTakt(takt);
}
