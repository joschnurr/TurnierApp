// Turnier einrichten: Einstellungen, Mannschaften, Modus, Auslosung.
import { t as tx } from '../core/sprache.js';
import { neuesTurnier, pruefeEinstellungen, einstellungenVon, bearbeite, spielAnzahl, turnierDauerSek } from '../core/turnier.js';
import { sekAus, mmss, heuteLokal, naechsteFuenfMinuten } from './dom.js';
import { zeitwahl } from './zeitwahl.js';
import { platzierungsText } from '../core/ko.js';
import { FARBEN, farbeVon, farbName, farbeAusName } from '../core/farben.js';
import { trikotEl } from './trikot.js';

// Vorgabe für ein neues Turnier: vier Mannschaften Orange, Grün, Blau, Hellblau in dieser
// Reihenfolge, jeder gegen jeden. „+ Mannschaft“ nimmt danach Bunt, dann die übrigen Farben der Liste.
const VORGABE = ['orange', 'gruen', 'blau', 'hellblau'];
const FARBFOLGE = [...VORGABE, 'bunt', ...FARBEN.map((f) => f.id).filter((x) => x !== 'bunt' && !VORGABE.includes(x))];

// Fisher-Yates für die sichtbare Gruppenauslosung.
function mische(liste, zufall) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}

// Ohne id: neues Turnier. Mit id (#/bearbeiten/<id>): vorbelegt, gespeichert wird unter derselben ID.
export function zeigeEinrichten(wurzel, ctx, id) {
  const { el } = ctx;
  const heute = heuteLokal(ctx.fenster);
  const vorlage = id ? ctx.laden(id) : null;
  if (id && !vorlage) { ctx.navigiere('#/'); return; }
  const v = vorlage ? einstellungenVon(vorlage) : null;
  const zustand = v
    ? { teams: v.teamNamen.map((n, i) => {
      const farbe = v.teamFarben?.[i] ?? null;
      return { name: farbe && farbeAusName(n)?.id === farbe ? '' : n, farbe, gruppe: Object.entries(v.gruppenVonHand).find(([, l]) => l.includes(n))?.[0] ?? 'A' };
    }), vonHand: v.modus !== 'liga' }
    : { teams: VORGABE.map((farbe, i) => ({ name: '', farbe, gruppe: i % 2 ? 'B' : 'A' })), vonHand: false };
  const anzeige = (t) => t.name.trim() || farbName(farbeVon(t.farbe)) || '';

  const feld = (label, eingabe) => el('label', { class: 'feld' }, el('span', {}, label), eingabe);
  const name = el('input', { id: 'f-name', value: v?.name ?? tx('standardTurnier'), autocomplete: 'off' });
  const datum = el('input', { id: 'f-datum', type: 'date', value: v?.datum ?? heute });
  const start = el('input', { id: 'f-start', type: 'time', value: v?.start ?? naechsteFuenfMinuten(new ctx.fenster.Date(ctx.jetzt())) });
  const spielzeitWahl = zeitwahl(ctx, { id: 'f-spielzeit', name: tx('spielzeit'), sek: v ? v.spielzeitSek : 420, min: 30, vorschlaege: [5, 6, 7, 8, 10, 12] });
  const pauseWahl = zeitwahl(ctx, { id: 'f-pause', name: tx('pause'), sek: v ? v.pauseSek : 60, min: 0, vorschlaege: [0, 1, 2, 3, 5] });
  const spielzeit = spielzeitWahl.eingabe; const pause = pauseWahl.eingabe;
  const gruppenOption = el('option', { value: 'gruppen-ko' }, tx('gruppenKo'));
  const modus = el('select', { id: 'f-modus' }, el('option', { value: 'liga' }, tx('jederGegenJeden')), gruppenOption);
  const vierGruppen = el('option', { value: '4' }, tx('gruppenAnzahl', 4));
  const gruppen = el('select', { id: 'f-gruppen' }, el('option', { value: '2' }, tx('gruppenAnzahl', 2)), vierGruppen);
  const finale = el('input', { id: 'f-finale', type: 'checkbox', checked: Boolean(v?.finale) });
  const platzierung = el('input', { id: 'f-platzierung', type: 'checkbox', checked: v ? Boolean(v.platzierungsspiele) : true });
  const zufall = el('input', { id: 'f-zufall', type: 'radio', name: 'auslosung', checked: !zustand.vonHand });
  const hand = el('input', { id: 'f-hand', type: 'radio', name: 'auslosung', checked: zustand.vonHand });
  if (v) { modus.value = v.modus; if (v.modus !== 'liga') gruppen.value = String(v.gruppenAnzahl); }
  const teamListe = el('ol', { class: 'teams' });
  const MAX_TEAMS = 16;
  const plusKnopf = el('button', { 'data-aktion': 'team-plus', onclick: () => {
    if (zustand.teams.length >= MAX_TEAMS) return;
    zustand.teams.push({ name: '', farbe: FARBFOLGE.find((f) => !zustand.teams.some((t) => t.farbe === f)) ?? null, gruppe: 'A' });
    zeichneTeams();
  } }, tx('mannschaftPlus'));
  const plusPlatz = el('div', {});
  const fehler = el('div', { class: 'fehler', role: 'alert' });
  // Vorschau: wie viele Spiele, wie lange, voraussichtliches Ende – folgt jeder Änderung
  const vorschau = el('p', { class: 'turnier-vorschau', 'aria-live': 'polite' });
  const dauerText = (sek) => { const min = Math.ceil(sek / 60); return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`; };
  const aktualisiereVorschau = () => {
    const e = einstellungen();
    const anzahl = spielAnzahl(e);
    if (!anzahl || Number.isNaN(e.spielzeitSek) || Number.isNaN(e.pauseSek)) { vorschau.textContent = ''; return; }
    const dauer = turnierDauerSek(anzahl, e.spielzeitSek, e.pauseSek);
    const [h, m] = (e.start || '00:00').split(':').map(Number);
    const ende = Math.floor((h * 3600 + m * 60 + dauer) / 60) % (24 * 60);
    vorschau.textContent = tx('vorschau', anzahl, dauerText(dauer), `${String(Math.floor(ende / 60)).padStart(2, '0')}:${String(ende % 60).padStart(2, '0')}`);
  };
  const gruppenNamen = () => ['A', 'B', 'C', 'D'].slice(0, Number(gruppen.value));

  // Zufällige Auslosung: sichtbar, gespeichert wird genau sie. Neu gelost wird auf Knopfdruck und
  // wenn sich Mannschafts- oder Gruppenzahl ändern (sonst bleibt sie stehen, z. B. bei Namen).
  let losStand = null;
  const lose = () => {
    const zufall = ctx.fenster.Math?.random ?? Math.random;
    const namen = gruppenNamen();
    const reihe = mische(zustand.teams.map((_, i) => i), zufall);
    reihe.forEach((idx, k) => { zustand.teams[idx].gruppe = namen[k % namen.length]; });
    losStand = `${zustand.teams.length}|${gruppen.value}`;
  };
  const losPlatz = el('div', {});
  const zeichneAuslosung = () => {
    if (modus.value === 'liga' || zustand.vonHand) { losPlatz.replaceChildren(); return; }
    losPlatz.replaceChildren(el('div', { class: 'auslosung-vorschau' },
      el('div', { class: 'los-gruppen' }, gruppenNamen().map((g) => el('div', { class: 'los-gruppe' },
        el('strong', {}, tx('gruppe', g)),
        zustand.teams.filter((t) => t.gruppe === g).map((t) => el('div', { class: 'los-team' }, trikotEl(ctx.doc, farbeVon(t.farbe)?.hex, 20), anzeige(t)))))),
      el('button', { type: 'button', 'data-aktion': 'neu-auslosen', onclick: () => { lose(); zeichneTeams(); } }, tx('neuAuslosen'))));
  };

  const zeichneTeams = () => {
    if (!zustand.vonHand && losStand !== `${zustand.teams.length}|${gruppen.value}`) lose();
    teamListe.replaceChildren(...zustand.teams.map((t, i) => el('li', {},
      el('select', { class: 'team-farbe', 'aria-label': tx('farbeMannschaft', i + 1), onchange: (e) => { t.farbe = e.target.value || null; zeichneTeams(); } },
        el('option', { value: '', selected: !t.farbe }, tx('farbeWaehlen')),
        // nur freie Farben und die eigene – vergebene fehlen ganz (iOS zeigt ausgegraute trotzdem)
        FARBEN.filter((f) => f.id === t.farbe || !zustand.teams.some((o) => o !== t && o.farbe === f.id))
          .map((f) => el('option', { value: f.id, selected: t.farbe === f.id }, farbName(f)))),
      trikotEl(ctx.doc, farbeVon(t.farbe)?.hex, 30),
      el('input', { class: 'team-name', value: t.name, placeholder: farbName(farbeVon(t.farbe)) ?? tx('name'), 'aria-label': tx('nameMannschaft', i + 1), oninput: (e) => { t.name = e.target.value; zeichneAuslosung(); } }),
      zustand.vonHand && modus.value !== 'liga'
        ? el('select', { class: 'team-gruppe', 'aria-label': tx('gruppen'), onchange: (e) => { t.gruppe = e.target.value; zeigePlatzierung(); } },
          gruppenNamen().map((g) => el('option', { value: g, selected: t.gruppe === g }, g)))
        : null,
      el('button', { class: 'klein', 'data-aktion': 'team-weg', 'aria-label': tx('mannschaftEntfernen'), onclick: () => { zustand.teams.splice(i, 1); zeichneTeams(); } }, '✕'))));
    plusPlatz.replaceChildren(...(zustand.teams.length < MAX_TEAMS ? [plusKnopf] : [ctx.el('p', { class: 'hinweis-text' }, tx('hoechstzahl', MAX_TEAMS))]));
    zeichneAuslosung();
    zeigePlatzierung();
  };
  // Spiele um Platz 5/7 nur anbieten, wenn beide Gruppen groß genug sind.
  // Gruppen + K.-o. erst ab 5 Mannschaften; Platzierungsspiele nur, wenn möglich – ausgeblendet
  // heißt auch ausgeschaltet. Läuft bei jeder Änderung der Mannschaften oder des Modus.
  const MIN_GRUPPEN = 5;
  const zeigePlatzierung = () => {
    const n = zustand.teams.length;
    // Unter 5 Mannschaften gar nicht anbieten (eine nur ausgegraute Option zeigt iOS trotzdem an).
    if (n < MIN_GRUPPEN) {
      if (modus.value === 'gruppen-ko') modus.value = 'liga';
      gruppenOption.remove();
    } else if (!gruppenOption.parentNode) modus.append(gruppenOption);
    // 4 Gruppen erst ab 8 Mannschaften (2 je Gruppe)
    if (n < 8) {
      if (gruppen.value === '4') gruppen.value = '2';
      vierGruppen.remove();
    } else if (!vierGruppen.parentNode) gruppen.append(vierGruppen);
    const liga = modus.value === 'liga';
    gruppenZeile.hidden = liga; finaleZeile.hidden = !liga; auslosungZeile.hidden = liga;
    const groessen = gruppen.value !== '2' ? [] : zustand.vonHand
      ? ['A', 'B'].map((g) => zustand.teams.filter((t) => t.gruppe === g).length)
      : [Math.ceil(n / 2), Math.floor(n / 2)];
    const text = modus.value === 'liga' ? null : platzierungsText(groessen);
    if (!text) platzierung.checked = false;
    else if (platzZeile.hidden) platzierung.checked = true; // wieder möglich → Vorgabe an
    platzZeile.hidden = !text;
    platzText.textContent = text ? ` ${text}` : '';
    aktualisiereVorschau(); // jede Änderung an Mannschaften, Gruppen oder Modus läuft hier durch
  };
  const zeigeOptionen = () => zeichneTeams();
  modus.addEventListener('change', zeigeOptionen);
  gruppen.addEventListener('change', zeigeOptionen);
  zufall.addEventListener('click', () => { zustand.vonHand = false; zeichneTeams(); });
  hand.addEventListener('click', () => { zustand.vonHand = true; zeichneTeams(); });

  const gruppenZeile = feld(tx('gruppen'), gruppen);
  const platzText = el('span', {});
  const platzZeile = el('label', { class: 'schalter' }, platzierung, platzText);
  const finaleZeile = el('label', { class: 'schalter' }, finale, tx('finaleErsterZweiter'));
  const auslosungZeile = el('fieldset', { class: 'auslosung' }, el('legend', {}, tx('gruppenAuslosen')),
    el('label', { class: 'schalter' }, zufall, tx('zufaellig')), el('label', { class: 'schalter' }, hand, tx('vonHand')), losPlatz);

  const einstellungen = () => {
    const e = {
      name: name.value, datum: datum.value, start: start.value, spielzeitSek: sekAus(spielzeit.value), pauseSek: sekAus(pause.value),
      modus: modus.value, gruppenAnzahl: modus.value === 'liga' ? 1 : Number(gruppen.value),
      finale: finale.checked, platzierungsspiele: platzierung.checked, teamNamen: zustand.teams.map((t) => t.name), teamFarben: zustand.teams.map((t) => t.farbe),
    };
    // Gruppen kommen immer aus der angezeigten Einteilung – ausgelost oder von Hand
    if (e.modus !== 'liga') {
      e.gruppenVonHand = Object.fromEntries(gruppenNamen().map((g) => [g, zustand.teams.filter((t) => t.gruppe === g).map(anzeige)]));
    }
    return e;
  };
  const speichern = () => {
    const e = einstellungen();
    const meldungen = pruefeEinstellungen(e);
    if (Number.isNaN(e.spielzeitSek)) meldungen.unshift(tx('spielzeitFormat'));
    fehler.replaceChildren(...meldungen.map((m) => el('p', {}, m)));
    if (meldungen.length) { fehler.scrollIntoView?.(); return; }
    let t;
    try { t = vorlage ? bearbeite(vorlage, e) : neuesTurnier(e); } catch (err) { fehler.replaceChildren(el('p', {}, err.message)); return; }
    try { ctx.speichern(t); } catch (err) { fehler.replaceChildren(el('p', {}, err.message)); fehler.scrollIntoView?.(); return; }
    ctx.navigiere(`#/t/${t.id}`);
  };

  wurzel.append(
    el('header', { class: 'kopf' }, el('button', { class: 'kopf-knopf', onclick: () => ctx.navigiere('#/'), 'aria-label': tx('zurueck') }, '‹'), el('h1', {}, vorlage ? tx('turnierBearbeiten') : tx('neuesTurnier'))),
    el('section', { class: 'inhalt formular' },
      feld(tx('name'), name), el('div', { class: 'zeile' }, feld(tx('datum'), datum), feld(tx('anstoss'), start)),
      feld(tx('spielzeitJeSpiel'), spielzeitWahl), feld(tx('pauseZwischen'), pauseWahl),
      feld(tx('modus'), modus), gruppenZeile, platzZeile, finaleZeile, auslosungZeile,
      el('h2', {}, tx('mannschaften')), teamListe,
      plusPlatz,
      vorschau, fehler,
      el('button', { id: 'f-speichern', class: 'gross primaer', onclick: speichern }, vorlage ? tx('speichern') : tx('turnierAnlegen'))),
  );
  for (const feldEl of [spielzeit, pause, start, finale, platzierung, gruppen, modus]) {
    feldEl.addEventListener('input', aktualisiereVorschau); feldEl.addEventListener('change', aktualisiereVorschau);
  }
  zeigeOptionen();
}
