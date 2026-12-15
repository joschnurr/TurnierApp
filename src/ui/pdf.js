// PDF-Auswertung mit jsPDF (A4 hoch) und Weitergabe über das Teilen-Menü des Handys.
import { jsPDF } from 'jspdf';
import { auswertung, pdfText } from '../core/auswertung.js';

const RAND = 15; const BREITE = 210; const UNTEN = 280;
const GRUEN = [11, 107, 58];

export function erstellePdf(turnier) {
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
  // Tabelle mit festen Spalten: spalten = [{ titel, breite, rechts?, mitte? }]
  const tabelleZeichnen = (spalten, zeilen, { fett = () => false } = {}) => {
    const zeile = (werte, kopf) => {
      platz(6.5);
      doc.setFont('helvetica', kopf ? 'bold' : 'normal'); doc.setFontSize(kopf ? 9 : 10);
      let x = RAND;
      werte.forEach((w, i) => {
        const s = spalten[i]; const text = doc.splitTextToSize(pdfText(w), s.breite - 2)[0] ?? '';
        if (!kopf && fett(werte, i)) doc.setFont('helvetica', 'bold'); else if (!kopf) doc.setFont('helvetica', 'normal');
        if (s.mitte) doc.text(text, x + s.breite / 2, y + 4.5, { align: 'center' });
        else doc.text(text, s.rechts ? x + s.breite - 1 : x + 1, y + 4.5, s.rechts ? { align: 'right' } : undefined);
        x += s.breite;
      });
      y += 6.5;
      doc.setDrawColor(210); doc.line(RAND, y - 0.8, BREITE - RAND, y - 0.8);
    };
    zeile(spalten.map((s) => s.titel), true);
    zeilen.forEach((w) => zeile(w, false));
    y += 4;
  };

  doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
  doc.text(a.titel, RAND, y + 7); y += 12;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(90);
  doc.text(`${a.datum}${a.vorlaeufig ? ' · vorläufiger Stand' : ''}`, RAND, y); doc.setTextColor(0); y += 8;

  ueberschrift(a.vorlaeufig ? 'Platzierung (vorläufig)' : 'Endplatzierung');
  tabelleZeichnen([{ titel: 'Platz', breite: 18, rechts: true }, { titel: 'Mannschaft', breite: 120 }],
    a.platzierung.map((p) => [`${p.rang}.`, p.name]), { fett: (w) => w[0] === '1.' });

  const tabSpalten = [{ titel: 'Pl.', breite: 10, rechts: true }, { titel: 'Mannschaft', breite: 72 }, ...['Sp', 'S', 'U', 'N'].map((t) => ({ titel: t, breite: 11, rechts: true })),
    { titel: 'Tore', breite: 18, rechts: true }, { titel: 'Diff', breite: 14, rechts: true }, { titel: 'Pkt', breite: 14, rechts: true }];
  for (const t of a.tabellen) {
    ueberschrift(a.tabellen.length > 1 ? `Gruppe ${t.gruppe}` : 'Tabelle');
    tabelleZeichnen(tabSpalten, t.zeilen.map((z) => [z.rang, z.name, z.sp, z.s, z.u, z.n, z.tore, z.diff, z.punkte]), { fett: (_, i) => i === 8 });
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
  const datei = new fenster.File([blob], dateiname, { type: 'application/pdf' });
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
