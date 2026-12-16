// Anzeigetexte für Spiele und Mannschaften (Oberfläche und PDF). Rein, ohne DOM.
import { loeseAuf } from './ko.js';
import { farbeVon } from './farben.js';

const PHASEN = { vf: 'Viertelfinale', hf: 'Halbfinale', p7: 'Spiel um Platz 7', p5: 'Spiel um Platz 5', p3: 'Spiel um Platz 3', finale: 'Finale' };

// „Halbfinale 1“, „Gruppe A“ … – Nummer nur, wenn es die Phase mehrfach gibt.
export function spielTitel(turnier, spiel) {
  if (spiel.phase === 'gruppe' && turnier.modus === 'liga') {
    return (turnier.runden?.length ?? 1) > 1 ? `Runde ${spiel.runde ?? 1}` : 'Jeder gegen jeden';
  }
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

export function ergebnisText(spiel, trenner = ' : ') {
  if (!spiel.tore) return '';
  const n = spiel.siebenmeter ? ` (${spiel.siebenmeter[0]}:${spiel.siebenmeter[1]} n. 7m)` : '';
  return `${spiel.tore[0]}${trenner}${spiel.tore[1]}${n}`;
}

export const teamHex = (turnier, id) => farbeVon(turnier.teams.find((t) => t.id === id)?.farbe)?.hex ?? null;

// Team-ID einer Spielseite, sofern schon bekannt (feste Paarung oder aufgelöster Platzhalter).
export const seitenTeam = (turnier, spiel, seite) => (seite === 'heim' ? spiel.heimTeam : spiel.gastTeam) ?? loeseAuf(turnier, spiel[seite]);
