// Spieluhr im Vollbild: große Restzeit, Spielstand mit +/-, Start/Pause, Abpfiff, Töne.
import { restMs, abgelaufen, laeuft, faelligeSignale, formatiere } from '../core/uhr.js';
import { anpfiff, pause, tor, abpfiff } from '../core/turnier.js';
import { loeseAuf } from '../core/ko.js';
import { ladeToene } from './toene.js';
import { spielTitel, seitenName } from './plan.js';

const standardTakt = (fenster) => (fn) => { const h = fenster.setInterval(fn, 250); return () => fenster.clearInterval(h); };

export function zeigeUhr(wurzel, ctx, id, sid) {
  const { el, dienste } = ctx;
  let t = ctx.laden(id);
  const spiel = () => t?.spiele.find((s) => s.id === sid);
  if (!t || !spiel()) { ctx.navigiere(t ? `#/t/${id}` : '#/'); return; }
  const toene = ladeToene(ctx.storage);
  const uhrVon = () => (t.uhr?.spielId === sid ? t.uhr : null);
  const rest = () => (uhrVon() ? restMs(uhrVon(), ctx.jetzt()) : spiel().status === 'beendet' ? 0 : t.spielzeitSek * 1000);
  let letzteRest = rest();

  const anzeige = el('div', { id: 'restzeit', class: 'restzeit', 'aria-live': 'off' });
  const stand = el('div', { class: 'spielstand' });
  const steuerung = el('div', { class: 'steuerung' });
  const meldung = el('div', { class: 'fehler', role: 'alert' });
  const nmH = el('input', { type: 'number', min: '0', inputmode: 'numeric', value: '0', 'aria-label': 'Neunmeter Heim' });
  const nmG = el('input', { type: 'number', min: '0', inputmode: 'numeric', value: '0', 'aria-label': 'Neunmeter Gast' });
  const neunmeter = el('div', { class: 'neunmeter', hidden: true }, el('span', {}, 'Neunmeterschießen:'), nmH, el('span', {}, ':'), nmG);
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
    const ende = s.status === 'laeuft' && uhrVon() && abgelaufen(uhrVon(), ctx.jetzt());
    rahmen.classList.toggle('abgelaufen', Boolean(ende));
    rahmen.classList.toggle('pausiert', Boolean(uhrVon() && !laeuft(uhrVon()) && !ende));
    const tore = s.tore ?? [0, 0];
    stand.replaceChildren(
      el('div', { class: 'seite' }, el('div', { class: 'name' }, seitenName(t, s, 'heim')), s.status === 'laeuft' ? el('div', { class: 'tor-knoepfe' }, torKnopf('heim', -1), torKnopf('heim', 1)) : null),
      el('div', { class: 'tore' }, `${tore[0]} : ${tore[1]}`),
      el('div', { class: 'seite' }, el('div', { class: 'name' }, seitenName(t, s, 'gast')), s.status === 'laeuft' ? el('div', { class: 'tor-knoepfe' }, torKnopf('gast', -1), torKnopf('gast', 1)) : null));
    neunmeter.hidden = !(s.status === 'laeuft' && s.phase !== 'gruppe' && tore[0] === tore[1]);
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
        const nm = neunmeter.hidden ? null : [Number(nmH.value), Number(nmG.value)];
        aendere(abpfiff(t, sid, nm));
      }) }, ende ? 'Abpfiff übernehmen' : 'Spiel beenden') : null,
      s.status === 'beendet' ? el('button', { class: 'gross primaer', 'data-aktion': 'naechstes', onclick: () => {
        const n = naechstesSpiel();
        ctx.navigiere(n ? `#/t/${t.id}/spiel/${n.id}` : `#/t/${t.id}`);
      } }, naechstesSpiel() ? 'Nächstes Spiel ›' : 'Zum Spielplan') : null,
    ].filter(Boolean));
  }

  function takt() {
    const r = rest();
    for (const sig of faelligeSignale(letzteRest, r, toene.countdownSek)) {
      if (sig.art === 'ende') dienste.spiele?.(toene.endKlang, toene.lautstaerke);
      else dienste.spiele?.(sig.sek === 1 ? 'piep-letzter' : toene.countdownKlang, toene.lautstaerke);
    }
    const vorher = formatiere(letzteRest);
    letzteRest = r;
    if (formatiere(r) !== vorher || (r === 0 && !rahmen.classList.contains('abgelaufen'))) zeichne();
  }

  rahmen.append(
    el('div', { class: 'uhr-kopf' },
      el('button', { class: 'kopf-knopf', onclick: () => ctx.navigiere(`#/t/${t.id}`), 'aria-label': 'Zum Spielplan' }, '‹'),
      el('span', {}, `${spielTitel(t, spiel())} · ${t.name}`)),
    anzeige, stand, neunmeter, meldung, steuerung);
  wurzel.append(rahmen);
  zeichne();

  const stopTakt = (dienste.takt ?? standardTakt(ctx.fenster))(takt);
  return stopTakt;
}
