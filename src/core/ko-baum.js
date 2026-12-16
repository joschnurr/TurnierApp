// Daten für die grafische K.-o.-Übersicht (Oberfläche und PDF). Rein, ohne DOM.
import { spielTitel, seitenName, seitenTeam, teamHex, ergebnisText } from './texte.js';
import { sieger } from './ko.js';

const RUNDEN = [['vf', 'Viertelfinale'], ['hf', 'Halbfinale'], ['finale', 'Finale']];
const PLATZIERUNG = ['p3', 'p5', 'p7'];

function eintrag(turnier, s) {
  const seite = (x) => {
    const id = seitenTeam(turnier, s, x);
    return { name: seitenName(turnier, s, x), hex: id ? teamHex(turnier, id) : null, fest: Boolean(id) };
  };
  const w = sieger(s);
  return {
    id: s.id, titel: spielTitel(turnier, s), status: s.status,
    quellen: [s.heim.sieger, s.gast.sieger].filter(Boolean), // Spiele, deren Sieger hier spielen
    heim: seite('heim'), gast: seite('gast'),
    ergebnis: s.status === 'beendet' ? ergebnisText(s, ':') : '',
    sieger: w === null ? null : w === s.heimTeam ? 'heim' : 'gast',
  };
}

// { runden: [{ titel, spiele }], platzierung: [spiel…] } oder null ohne K.-o.-Spiele.
export function koBaum(turnier) {
  const ko = turnier.spiele.filter((s) => s.phase !== 'gruppe');
  if (!ko.length) return null;
  const runden = RUNDEN.map(([phase, titel]) => ({ titel, spiele: ko.filter((s) => s.phase === phase).map((s) => eintrag(turnier, s)) }))
    .filter((r) => r.spiele.length);
  // Von hinten nach vorn ordnen: die zwei Spiele, deren Sieger aufeinandertreffen, stehen untereinander
  for (let c = runden.length - 2; c >= 0; c--) {
    const vorher = runden[c].spiele;
    const geordnet = runden[c + 1].spiele.flatMap((sp) => sp.quellen.map((q) => vorher.find((v) => v.id === q)).filter(Boolean));
    runden[c].spiele = [...geordnet, ...vorher.filter((v) => !geordnet.includes(v))];
  }
  const platzierung = PLATZIERUNG.flatMap((p) => ko.filter((s) => s.phase === p)).map((s) => eintrag(turnier, s));
  return { runden, platzierung };
}
