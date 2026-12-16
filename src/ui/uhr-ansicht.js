// Spieluhr im Vollbild: große Restzeit, Spielstand mit +/-, Start/Pause, Abpfiff, Töne.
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
  const nmH = el('input', { type: 'number', min: '0', inputmode: 'numeric', value: '0', 'aria-label': 'Siebenmeter Heim' });
  const nmG = el('input', { type: 'number', min: '0', inputmode: 'numeric', value: '0', 'aria-label': 'Siebenmeter Gast' });
  const siebenmeter = el('div', { class: 'siebenmeter', hidden: true }, el('span', {}, 'Siebenmeterschießen:'), nmH, el('span', {}, ':'), nmG);
  const tonHinweis = el('div', { class: 'ton-hinweis-platz' });
  const rahmen = el('div', { class: 'uhr' });

  const aendere = (neu) => { t = neu; ctx.speichern(t); zeichne(); };
  const versuche = (f) => { try { meldung.textContent = ''; f(); } catch (e) { meldung.textContent = e.message; } };
  const torKnopf = (seite, delta) => el('button', { class: `tor ${delta > 0 ? 'plus' : 'minus'}`, 'data-aktion': `tor-${seite}-${delta > 0 ? 'plus' : 'minus'}`, 'aria-label': `${seite === 'heim' ? 'Heim' : 'Gast'} ${delta > 0 ? 'Tor' : 'Tor zurück'}`,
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
    stand.replaceChildren(
      el('div', { class: 'seite' }, el('div', { class: 'name' }, seitenTeam(t, s, 'heim') ? trikotEl(ctx.doc, teamHex(t, seitenTeam(t, s, 'heim')), 44) : null, seitenName(t, s, 'heim')), s.status === 'laeuft' ? el('div', { class: 'tor-knoepfe' }, torKnopf('heim', -1), torKnopf('heim', 1)) : null),
      el('div', { class: 'tore' }, `${tore[0]} : ${tore[1]}`),
      el('div', { class: 'seite' }, el('div', { class: 'name' }, seitenTeam(t, s, 'gast') ? trikotEl(ctx.doc, teamHex(t, seitenTeam(t, s, 'gast')), 44) : null, seitenName(t, s, 'gast')), s.status === 'laeuft' ? el('div', { class: 'tor-knoepfe' }, torKnopf('gast', -1), torKnopf('gast', 1)) : null));
    siebenmeter.hidden = !(s.status === 'laeuft' && s.phase !== 'gruppe' && tore[0] === tore[1]);
    const anderes = t.uhr && t.uhr.spielId !== sid;
    const start = (text) => el('button', { class: 'gross primaer', 'data-aktion': 'start', onclick: () => versuche(() => {
      dienste.freischalten?.();
      aendere(anpfiff(t, sid, ctx.jetzt()));
    }) }, text);
    steuerung.replaceChildren(...[
      anderes ? el('p', { class: 'hinweis' }, 'Es läuft noch ein anderes Spiel.') : null,
      s.status === 'offen' && !anderes ? start('▶ Anpfiff') : null,
      s.status === 'laeuft' && uhrVon() && laeuft(uhrVon()) && !ende ? el('button', { class: 'gross', 'data-aktion': 'pause', onclick: () => aendere(pause(t, ctx.jetzt())) }, '❚❚ Pause') : null,
      s.status === 'laeuft' && (!uhrVon() || !laeuft(uhrVon())) && !ende ? start('▶ Weiter') : null,
      s.status === 'laeuft' ? el('button', { class: `gross${ende ? ' primaer' : ''}`, 'data-aktion': 'abpfiff', onclick: () => versuche(() => {
        if (!ende && !ctx.fenster.confirm('Spiel vor Ablauf der Zeit beenden?')) return;
        const nm = siebenmeter.hidden ? null : [Number(nmH.value), Number(nmG.value)];
        aendere(abpfiff(t, sid, nm));
      }) }, ende ? 'Abpfiff übernehmen' : 'Spiel beenden') : null,
      s.status === 'laeuft' ? el('button', { class: 'gross', 'data-aktion': 'abbrechen', onclick: () => {
        if (!ctx.fenster.confirm('Spiel abbrechen? Ergebnis und Zeit werden verworfen, das Spiel ist wieder offen.')) return;
        aendere(abbrechen(t, sid));
      } }, 'Spiel abbrechen') : null,
      s.status === 'beendet' ? el('button', { class: 'gross primaer', 'data-aktion': 'naechstes', onclick: () => {
        const n = naechstesSpiel();
        ctx.navigiere(n ? `#/t/${t.id}/spiel/${n.id}` : `#/t/${t.id}`);
      } }, naechstesSpiel() ? 'Nächstes Spiel ›' : 'Zum Spielplan') : null,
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
    } }, leise ? '🔇 Lautstärke steht auf 0 – hier ändern' : '🔇 Ton ist gesperrt – hier antippen')] : []));
  }

  rahmen.append(
    el('div', { class: 'uhr-kopf' },
      el('button', { class: 'kopf-knopf', onclick: () => ctx.navigiere(`#/t/${t.id}`), 'aria-label': 'Zum Spielplan' }, '‹'),
      el('span', {}, `${spielTitel(t, spiel())} · ${t.name}`)),
    tonHinweis, anzeige, stand, siebenmeter, meldung, steuerung);
  wurzel.append(rahmen);
  zeichne();

  return ctx.beimTakt(takt);
}
