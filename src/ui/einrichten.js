// Turnier einrichten: Einstellungen, Mannschaften, Modus, Auslosung.
import { neuesTurnier, pruefeEinstellungen } from '../core/turnier.js';
import { sekAus } from './dom.js';

export function zeigeEinrichten(wurzel, ctx) {
  const { el } = ctx;
  const heute = new ctx.fenster.Date().toISOString().slice(0, 10);
  const zustand = { teams: Array.from({ length: 8 }, (_, i) => ({ name: `Mannschaft ${i + 1}`, gruppe: i < 4 ? 'A' : 'B' })), vonHand: false };

  const feld = (label, eingabe) => el('label', { class: 'feld' }, el('span', {}, label), eingabe);
  const name = el('input', { id: 'f-name', value: 'Turnier', autocomplete: 'off' });
  const datum = el('input', { id: 'f-datum', type: 'date', value: heute });
  const start = el('input', { id: 'f-start', type: 'time', value: '10:00' });
  const spielzeit = el('input', { id: 'f-spielzeit', value: '7:00', inputmode: 'numeric' });
  const pause = el('input', { id: 'f-pause', value: '2:00', inputmode: 'numeric' });
  const modus = el('select', { id: 'f-modus' }, el('option', { value: 'gruppen-ko' }, 'Gruppen + K.-o.-Runde'), el('option', { value: 'liga' }, 'Jeder gegen jeden'));
  const gruppen = el('select', { id: 'f-gruppen' }, el('option', { value: '2' }, '2 Gruppen'), el('option', { value: '4' }, '4 Gruppen'));
  const finale = el('input', { id: 'f-finale', type: 'checkbox' });
  const platzierung = el('input', { id: 'f-platzierung', type: 'checkbox', checked: true });
  const zufall = el('input', { id: 'f-zufall', type: 'radio', name: 'auslosung', checked: true });
  const hand = el('input', { id: 'f-hand', type: 'radio', name: 'auslosung' });
  const teamListe = el('ol', { class: 'teams' });
  const fehler = el('div', { class: 'fehler', role: 'alert' });
  const gruppenNamen = () => ['A', 'B', 'C', 'D'].slice(0, Number(gruppen.value));

  const zeichneTeams = () => {
    teamListe.replaceChildren(...zustand.teams.map((t, i) => el('li', {},
      el('input', { class: 'team-name', value: t.name, 'aria-label': `Mannschaft ${i + 1}`, oninput: (e) => { t.name = e.target.value; } }),
      zustand.vonHand && modus.value !== 'liga'
        ? el('select', { class: 'team-gruppe', 'aria-label': 'Gruppe', onchange: (e) => { t.gruppe = e.target.value; } },
          gruppenNamen().map((g) => el('option', { value: g, selected: t.gruppe === g }, g)))
        : null,
      el('button', { class: 'klein', 'data-aktion': 'team-weg', 'aria-label': 'Mannschaft entfernen', onclick: () => { zustand.teams.splice(i, 1); zeichneTeams(); } }, '✕'))));
  };
  const zeigeOptionen = () => {
    const liga = modus.value === 'liga';
    gruppenZeile.hidden = liga; platzZeile.hidden = liga || gruppen.value !== '2'; finaleZeile.hidden = !liga; auslosungZeile.hidden = liga;
    zeichneTeams();
  };
  modus.addEventListener('change', zeigeOptionen);
  gruppen.addEventListener('change', zeigeOptionen);
  zufall.addEventListener('click', () => { zustand.vonHand = false; zeichneTeams(); });
  hand.addEventListener('click', () => { zustand.vonHand = true; zeichneTeams(); });

  const gruppenZeile = feld('Gruppen', gruppen);
  const platzZeile = el('label', { class: 'schalter' }, platzierung, ' Spiele um Platz 5 und 7');
  const finaleZeile = el('label', { class: 'schalter' }, finale, ' Finale 1. gegen 2.');
  const auslosungZeile = el('fieldset', { class: 'auslosung' }, el('legend', {}, 'Gruppen auslosen'),
    el('label', { class: 'schalter' }, zufall, ' zufällig'), el('label', { class: 'schalter' }, hand, ' von Hand'));

  const einstellungen = () => {
    const e = {
      name: name.value, datum: datum.value, start: start.value, spielzeitSek: sekAus(spielzeit.value), pauseSek: sekAus(pause.value),
      modus: modus.value, gruppenAnzahl: modus.value === 'liga' ? 1 : Number(gruppen.value),
      finale: finale.checked, platzierungsspiele: platzierung.checked, teamNamen: zustand.teams.map((t) => t.name),
    };
    if (zustand.vonHand && e.modus !== 'liga') {
      e.gruppenVonHand = Object.fromEntries(gruppenNamen().map((g) => [g, zustand.teams.filter((t) => t.gruppe === g).map((t) => t.name)]));
    }
    return e;
  };
  const speichern = () => {
    const e = einstellungen();
    const meldungen = pruefeEinstellungen(e);
    if (Number.isNaN(e.spielzeitSek)) meldungen.unshift('Spielzeit bitte als mm:ss eingeben, z. B. 7:00.');
    fehler.replaceChildren(...meldungen.map((m) => el('p', {}, m)));
    if (meldungen.length) { fehler.scrollIntoView?.(); return; }
    const t = neuesTurnier(e);
    ctx.speichern(t);
    ctx.navigiere(`#/t/${t.id}`);
  };

  wurzel.append(
    el('header', { class: 'kopf' }, el('button', { class: 'kopf-knopf', onclick: () => ctx.navigiere('#/'), 'aria-label': 'Zurück' }, '‹'), el('h1', {}, 'Neues Turnier')),
    el('section', { class: 'inhalt formular' },
      feld('Name', name), el('div', { class: 'zeile' }, feld('Datum', datum), feld('Anstoß', start)),
      el('div', { class: 'zeile' }, feld('Spielzeit (mm:ss)', spielzeit), feld('Pause (mm:ss)', pause)),
      feld('Modus', modus), gruppenZeile, platzZeile, finaleZeile, auslosungZeile,
      el('h2', {}, 'Mannschaften'), teamListe,
      el('button', { 'data-aktion': 'team-plus', onclick: () => { zustand.teams.push({ name: `Mannschaft ${zustand.teams.length + 1}`, gruppe: 'A' }); zeichneTeams(); } }, '+ Mannschaft'),
      fehler,
      el('button', { id: 'f-speichern', class: 'gross primaer', onclick: speichern }, 'Turnier anlegen')),
  );
  zeigeOptionen();
}
