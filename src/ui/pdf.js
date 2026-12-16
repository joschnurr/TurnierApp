// PDF-Auswertung mit jsPDF (A4 hoch) und Weitergabe über das Teilen-Menü des Handys.
import { jsPDF } from 'jspdf';
import { auswertung, pdfText } from '../core/auswertung.js';
import { trikotPunkte } from '../core/trikot-form.js';
import { istHell } from '../core/farben.js';

const RAND = 15; const BREITE = 210; const UNTEN = 280;
const GRUEN = [11, 107, 58];

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
function pdfTrikot(doc, x, y, g, hex) {
  if (!hex) return;
  const p = trikotPunkte(x, y, g);
  const segmente = p.slice(1).map(([px, py], i) => [px - p[i][0], py - p[i][1]]);
  doc.setFillColor(...rgb(hex)); doc.setDrawColor(...(istHell(hex) ? [110, 116, 128] : rgb(hex))); doc.setLineWidth(0.2);
  doc.lines(segmente, p[0][0], p[0][1], [1, 1], 'FD', true);
}

// siegerbild: optional ein PNG (data-URL) als erste Seite.
export function erstellePdf(turnier, { siegerbild } = {}) {
  const a = auswertung(turnier);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const roh = doc.text.bind(doc);
  doc.text = (t, ...rest) => roh(Array.isArray(t) ? t.map(pdfText) : pdfText(t), ...rest);
  let y = RAND;
  const platz = (h) => { if (y + h > UNTEN) { doc.addPage(); y = RAND; } };
  const ueberschrift = (text) => {
    platz(14);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(...GRUEN);
    doc.text(text, RAND, y + 5); y += 9; doc.setTextColor(0);
  };
  // Tabelle mit festen Spalten: spalten = [{ titel, breite, rechts?, mitte?, trikot? }];
  // farben[i] = Trikotfarbe der Zeile i, gezeichnet vor dem Text der Spalte mit trikot: true.
  const tabelleZeichnen = (spalten, zeilen, { fett = () => false, farben = [] } = {}) => {
    const zeile = (werte, kopf, nr) => {
      platz(6.5);
      doc.setFont('helvetica', kopf ? 'bold' : 'normal'); doc.setFontSize(kopf ? 9 : 10);
      let x = RAND;
      werte.forEach((w, i) => {
        const s = spalten[i]; const text = doc.splitTextToSize(pdfText(w), s.breite - 2)[0] ?? '';
        if (!kopf && fett(werte, i)) doc.setFont('helvetica', 'bold'); else if (!kopf) doc.setFont('helvetica', 'normal');
        const versatz = s.trikot && !kopf && farben[nr] ? 6 : 0;
        if (versatz) pdfTrikot(doc, x + 1, y + 1.2, 4.2, farben[nr]);
        if (s.mitte) doc.text(text, x + s.breite / 2, y + 4.5, { align: 'center' });
        else doc.text(text, s.rechts ? x + s.breite - 1 : x + 1 + versatz, y + 4.5, s.rechts ? { align: 'right' } : undefined);
        x += s.breite;
      });
      y += 6.5;
      doc.setDrawColor(210); doc.line(RAND, y - 0.8, BREITE - RAND, y - 0.8);
    };
    zeile(spalten.map((s) => s.titel), true);
    zeilen.forEach((w, i) => zeile(w, false, i));
    y += 4;
  };

  if (siegerbild) {
    const b = BREITE - 2 * RAND; const h = (b * 1350) / 1080; // Seitenverhältnis des Siegerbilds
    doc.addImage(siegerbild, 'PNG', RAND, (297 - h) / 2, b, h);
    doc.addPage();
  }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
  doc.text(a.titel, RAND, y + 7); y += 12;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(90);
  doc.text(`${a.datum}${a.vorlaeufig ? ' · vorläufiger Stand' : ''}`, RAND, y); doc.setTextColor(0); y += 8;

  ueberschrift(`${a.mehrereRunden ? 'Tageswertung – ' : ''}${a.vorlaeufig ? 'Platzierung (vorläufig)' : 'Endplatzierung'}`);
  tabelleZeichnen([{ titel: 'Platz', breite: 18, rechts: true }, { titel: 'Mannschaft', breite: 120, trikot: true }],
    a.platzierung.map((p) => [`${p.rang}.`, p.name]), { fett: (w) => w[0] === '1.', farben: a.platzierung.map((p) => p.hex) });

  const tabSpalten = [{ titel: 'Pl.', breite: 10, rechts: true }, { titel: 'Mannschaft', breite: 72, trikot: true }, ...['Sp', 'S', 'U', 'N'].map((t) => ({ titel: t, breite: 11, rechts: true })),
    { titel: 'Tore', breite: 18, rechts: true }, { titel: 'Diff', breite: 14, rechts: true }, { titel: 'Pkt', breite: 14, rechts: true }];
  for (const t of a.tabellen) {
    ueberschrift(t.titel);
    tabelleZeichnen(tabSpalten, t.zeilen.map((z) => [z.rang, z.name, z.sp, z.s, z.u, z.n, z.tore, z.diff, z.punkte]), { fett: (_, i) => i === 8, farben: t.zeilen.map((z) => z.hex) });
  }

  if (a.hinweise.length) {
    doc.setFont('helvetica', 'italic'); doc.setFontSize(9); doc.setTextColor(70);
    for (const h of a.hinweise) { platz(5); doc.text(h, RAND, y + 3); y += 5; }
    doc.setTextColor(0);
  }

  doc.addPage(); y = RAND;
  ueberschrift('Alle Spiele');
  tabelleZeichnen([{ titel: 'Zeit', breite: 14 }, { titel: 'Runde', breite: 36 }, { titel: 'Heim', breite: 50 }, { titel: 'Ergebnis', breite: 30, mitte: true }, { titel: 'Gast', breite: 50 }],
    a.spiele.map((s) => [s.zeit, s.phaseText, s.heim, s.ergebnis || '-', s.gast]));

  const seiten = doc.getNumberOfPages();
  for (let i = 1; i <= seiten; i++) {
    doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120);
    doc.text(`${a.titel} · ${a.datum}`, RAND, 290);
    doc.text(`Seite ${i} von ${seiten} · TurnierApp`, BREITE - RAND, 290, { align: 'right' });
  }
  return doc.output('blob');
}

// Teilen-Menü (WhatsApp, Mail …), wo der Browser Dateien teilen kann; sonst Download.
export async function teile(blob, dateiname, fenster = globalThis) {
  const datei = new fenster.File([blob], dateiname, { type: blob.type || 'application/pdf' });
  if (fenster.navigator?.canShare?.({ files: [datei] })) {
    try {
      await fenster.navigator.share({ files: [datei], title: dateiname });
      return 'geteilt';
    } catch (e) {
      if (e?.name === 'AbortError') return 'abgebrochen';
    }
  }
  const url = fenster.URL.createObjectURL(blob);
  const a = fenster.document.createElement('a');
  a.href = url; a.download = dateiname;
  fenster.document.body.append(a); a.click(); a.remove();
  fenster.setTimeout(() => fenster.URL.revokeObjectURL(url), 2000);
  return 'geladen';
}
