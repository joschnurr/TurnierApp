// Inhalt der Auswertung (für das PDF): Platzierung, Tabellen, alle Spiele. Rein, ohne DOM.
import { tabelle } from './tabelle.js';
import { endplatzierung } from './ko.js';
import { anstosszeiten, rundenVon } from './spielplan.js';
import { spielTitel, teamName, seitenName, ergebnisText, teamHex } from './texte.js';

const datumDeutsch = (iso) => { const [j, m, t] = String(iso).split('-'); return t ? `${t}.${m}.${j}` : String(iso); };

const mmss = (sek) => `${Math.floor(sek / 60)}:${String(sek % 60).padStart(2, '0')}`;

// Bei mehreren Runden: Tageswertung über alles, dann je Runde eine Tabelle.
function tabellenListe(turnier, gruppen, zeile) {
  const runden = rundenVon(turnier);
  if (runden.length > 1) {
    return [
      { gruppe: 'A', titel: 'Tageswertung', zeilen: tabelle(turnier, 'A').zeilen.map(zeile) },
      ...runden.map((r) => ({ gruppe: 'A', titel: `Runde ${r.nr} (${mmss(r.spielzeitSek)} min)`, zeilen: tabelle(turnier, 'A', { runde: r.nr }).zeilen.map(zeile) })),
    ];
  }
  return gruppen.map((g) => ({ gruppe: g, titel: gruppen.length > 1 ? `Gruppe ${g}` : 'Tabelle', zeilen: tabelle(turnier, g).zeilen.map(zeile) }));
}

export function auswertung(turnier) {
  const zeile = (z) => ({
    rang: z.rang, name: teamName(turnier, z.teamId), hex: teamHex(turnier, z.teamId), sp: z.sp, s: z.s, u: z.u, n: z.n,
    tore: `${z.tore}:${z.gegen}`, diff: z.diff > 0 ? `+${z.diff}` : String(z.diff), punkte: z.punkte,
  });
  const zeiten = anstosszeiten(turnier);
  const gruppen = Object.keys(turnier.gruppen);
  return {
    titel: turnier.name,
    datum: datumDeutsch(turnier.datum),
    vorlaeufig: !turnier.spiele.every((s) => s.status === 'beendet'),
    mitGruppen: turnier.modus !== 'liga' || gruppen.length > 1,
    mehrereRunden: rundenVon(turnier).length > 1,
    hinweise: (turnier.entscheidungen ?? []).map((e) => `Gleichstand ${teamName(turnier, e.teams[0])} – ${teamName(turnier, e.teams[1])}: entschieden durch Siebenmeterschießen ${e.tore[0]}:${e.tore[1]}`),
    platzierung: endplatzierung(turnier).map((p) => ({ rang: p.rang, name: teamName(turnier, p.teamId), hex: teamHex(turnier, p.teamId) })),
    tabellen: tabellenListe(turnier, gruppen, zeile),
    spiele: turnier.spiele.map((s) => ({
      zeit: zeiten.get(s.id), phaseText: spielTitel(turnier, s),
      heim: seitenName(turnier, s, 'heim'), gast: seitenName(turnier, s, 'gast'),
      ergebnis: s.status === 'beendet' ? ergebnisText(s, ':') : '',
    })),
  };
}

export function dateiname(turnier) {
  const name = String(turnier.name).replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '');
  return `Turnier_${name}_${turnier.datum}.pdf`;
}

// jsPDF-Standardschriften kennen nur Latin-1: Typografie ersetzen, fremde Buchstaben ohne
// Akzent schreiben (Beşiktaş → Besiktas). Umlaute und ß sind Latin-1 und bleiben.
const ERSATZ = { '–': '-', '—': '-', '„': '"', '“': '"', '”': '"', '‚': "'", '‘': "'", '’': "'", '€': 'EUR', '…': '...',
  Ł: 'L', ł: 'l', Đ: 'D', đ: 'd', Œ: 'OE', œ: 'oe', ı: 'i' };
export function pdfText(text) {
  return [...String(text ?? '')].map((z) => {
    if (z.charCodeAt(0) <= 255) return z;
    if (ERSATZ[z]) return ERSATZ[z];
    const ohne = z.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return [...ohne].every((c) => c.charCodeAt(0) <= 255) ? ohne : '?';
  }).join('');
}
