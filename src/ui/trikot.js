// Trikot-Symbol (SVG) in Mannschaftsfarbe für die Oberfläche.
import { TRIKOT } from '../core/trikot-form.js';
import { verlaufVon } from '../core/farben.js';

let zaehler = 0;

const NS = 'http://www.w3.org/2000/svg';
const PFAD = `M${TRIKOT.map(([u, v]) => `${(u * 100).toFixed(1)} ${(v * 100).toFixed(1)}`).join(' L')} Z`;

export function trikotEl(doc, hex, groesse = 22) {
  const span = doc.createElement('span');
  span.className = 'trikot';
  span.setAttribute('aria-hidden', 'true');
  const svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-6 -6 112 112'); svg.setAttribute('width', String(groesse)); svg.setAttribute('height', String(groesse));
  const p = doc.createElementNS(NS, 'path');
  p.setAttribute('d', PFAD);
  const streifen = verlaufVon(hex);
  if (streifen) {
    // Bunt: senkrechte Streifen als Verlauf mit harten Übergängen
    const id = `trikot-bunt-${++zaehler}`;
    const defs = doc.createElementNS(NS, 'defs');
    const g = doc.createElementNS(NS, 'linearGradient');
    g.setAttribute('id', id); g.setAttribute('x1', '0'); g.setAttribute('x2', '1'); g.setAttribute('y1', '0'); g.setAttribute('y2', '0');
    streifen.forEach((farbe, i) => {
      for (const ende of [i, i + 1]) {
        const stop = doc.createElementNS(NS, 'stop');
        stop.setAttribute('offset', String(ende / streifen.length)); stop.setAttribute('stop-color', farbe);
        g.append(stop);
      }
    });
    defs.append(g); svg.append(defs);
    p.setAttribute('fill', `url(#${id})`);
  } else p.setAttribute('fill', hex ?? '#c4c9cf');
  // Rand aus dem Stil: dunkel im hellen Modus (Weiß sichtbar), hell im dunklen (Schwarz sichtbar)
  p.setAttribute('style', 'stroke: var(--trikot-rand)');
  p.setAttribute('stroke-width', '7'); p.setAttribute('stroke-linejoin', 'round');
  svg.append(p); span.append(svg);
  return span;
}
