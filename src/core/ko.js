// K.-o.-Phase: Spiele mit Platzhaltern, Auflösung der Platzhalter, Sieger, Konflikte nach
// nachträglichen Korrekturen und die Endplatzierung. Rein, ohne DOM.
import { tabelle, gruppeFertig } from './tabelle.js';
import { GRUPPEN_NAMEN } from './spielplan.js';
import { t } from './sprache.js';

const g = (gruppe, rang) => ({ gruppe, rang });

// Welche Platzierungsspiele bei 2 Gruppen dieser Größen möglich sind (für die Einrichten-Ansicht).
export function platzierungsText(groessen) {
  if (groessen.length !== 2) return null;
  const kleinste = Math.min(...groessen);
  if (kleinste >= 4) return t('spieleUmPlatz5und7');
  if (kleinste >= 3) return t('spielUmPlatz5');
  return null;
}

export function koSpiele(turnier) {
  const roh = []; // [phase, heim, gast] – Verweise auf frühere K.-o.-Spiele als Index
  const groesse = (gr) => turnier.gruppen[gr]?.length ?? 0;
  if (turnier.modus === 'liga') {
    if (turnier.finale && groesse('A') >= 2) roh.push(['finale', g('A', 1), g('A', 2)]);
  } else if (turnier.gruppenAnzahl === 2) {
    if (turnier.platzierungsspiele) {
      for (const rang of [4, 3]) if (groesse('A') >= rang && groesse('B') >= rang) roh.push([rang === 4 ? 'p7' : 'p5', g('A', rang), g('B', rang)]);
    }
    const hf1 = roh.push(['hf', g('A', 1), g('B', 2)]) - 1;
    const hf2 = roh.push(['hf', g('B', 1), g('A', 2)]) - 1;
    roh.push(['p3', { verlierer: hf1 }, { verlierer: hf2 }], ['finale', { sieger: hf1 }, { sieger: hf2 }]);
  } else if (turnier.gruppenAnzahl === 4) {
    const vf = [['A', 'B'], ['B', 'A'], ['C', 'D'], ['D', 'C']].map(([x, y]) => roh.push(['vf', g(x, 1), g(y, 2)]) - 1);
    const hf1 = roh.push(['hf', { sieger: vf[0] }, { sieger: vf[2] }]) - 1;
    const hf2 = roh.push(['hf', { sieger: vf[1] }, { sieger: vf[3] }]) - 1;
    roh.push(['p3', { verlierer: hf1 }, { verlierer: hf2 }], ['finale', { sieger: hf1 }, { sieger: hf2 }]);
  }
  const id = (i) => `k${i + 1}`;
  const ref = (r) => ('sieger' in r ? { sieger: id(r.sieger) } : 'verlierer' in r ? { verlierer: id(r.verlierer) } : r);
  return roh.map(([phase, heim, gast], i) => ({
    id: id(i), phase, gruppe: null, platz: 1, heim: ref(heim), gast: ref(gast),
    heimTeam: null, gastTeam: null, tore: null, siebenmeter: null, status: 'offen',
  }));
}

export function sieger(spiel) {
  if (spiel.status !== 'beendet' || !spiel.tore || !spiel.heimTeam || !spiel.gastTeam) return null;
  const [h, a] = spiel.tore;
  if (h !== a) return h > a ? spiel.heimTeam : spiel.gastTeam;
  if (!spiel.siebenmeter || spiel.siebenmeter[0] === spiel.siebenmeter[1]) return null;
  return spiel.siebenmeter[0] > spiel.siebenmeter[1] ? spiel.heimTeam : spiel.gastTeam;
}

export function verlierer(spiel) {
  const s = sieger(spiel);
  return s === null ? null : s === spiel.heimTeam ? spiel.gastTeam : spiel.heimTeam;
}

export function loeseAuf(turnier, ref) {
  if ('team' in ref) return ref.team;
  if ('gruppe' in ref) {
    // K.-o.-Spiele gibt es nur in Runde 1; spätere Runden ändern ihre Paarungen nicht.
    if (!gruppeFertig(turnier, ref.gruppe, { runde: 1 })) return null;
    const t = tabelle(turnier, ref.gruppe, { runde: 1 });
    if (t.offen.length) return null;
    return t.zeilen[ref.rang - 1]?.teamId ?? null;
  }
  const spiel = turnier.spiele.find((s) => s.id === (ref.sieger ?? ref.verlierer));
  if (!spiel) return null;
  return 'sieger' in ref ? sieger(spiel) : verlierer(spiel);
}

// Angepfiffene K.-o.-Spiele behalten ihre Paarung; passt sie nicht mehr zur Auflösung
// (Ergebnis davor korrigiert), meldet das Spiel einen Konflikt, statt still zu tauschen.
export function konflikt(turnier, spiel) {
  if (spiel.phase === 'gruppe' || spiel.heimTeam === null) return false;
  return loeseAuf(turnier, spiel.heim) !== spiel.heimTeam || loeseAuf(turnier, spiel.gast) !== spiel.gastTeam;
}

// Endplatzierung als Stufen: jede Stufe eine Liste von Teams, die sich einen Platz teilen.
export function endplatzierung(turnier) {
  const spiel = (phase) => turnier.spiele.filter((s) => s.phase === phase);
  const stufen = [];
  const gruppen = GRUPPEN_NAMEN.filter((x) => turnier.gruppen[x]);
  const rangListe = (gr) => tabelle(turnier, gr).zeilen.map((z) => z.teamId);
  const paar = (s) => [sieger(s), verlierer(s)];
  const vergeben = new Set();
  const nimm = (...teams) => { const neu = teams.filter((x) => x && !vergeben.has(x)); neu.forEach((x) => vergeben.add(x)); if (neu.length) stufen.push(neu); };

  for (const phase of ['finale', 'p3']) for (const s of spiel(phase)) paar(s).forEach((x) => nimm(x));
  if (turnier.modus !== 'liga') {
    for (const s of spiel('hf')) if (!spiel('p3').length) nimm(verlierer(s));
    const vfVerlierer = spiel('vf').map(verlierer);
    if (vfVerlierer.length) nimm(...vfVerlierer);
    for (const phase of ['p5', 'p7']) for (const s of spiel(phase)) paar(s).forEach((x) => nimm(x));
  }
  // Übrige nach Gruppenrang; gleicher Rang aus verschiedenen Gruppen teilt sich den Platz.
  const listen = gruppen.map(rangListe);
  const tiefe = Math.max(0, ...listen.map((l) => l.length));
  for (let r = 0; r < tiefe; r++) {
    const teams = listen.map((l) => l[r]).filter(Boolean);
    if (turnier.modus === 'liga') teams.forEach((x) => nimm(x)); else nimm(...teams);
  }
  const out = []; let rang = 1;
  for (const stufe of stufen) { for (const teamId of stufe) out.push({ rang, teamId }); rang += stufe.length; }
  return out;
}
