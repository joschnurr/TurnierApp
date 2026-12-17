// Trikot-Symbol (SVG) in Mannschaftsfarbe für die Oberfläche.
import { TRIKOT } from '../core/trikot-form.js';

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
  p.setAttribute('fill', hex ?? '#c4c9cf');
  // Rand aus dem Stil: dunkel im hellen Modus (Weiß sichtbar), hell im dunklen (Schwarz sichtbar)
  p.setAttribute('style', 'stroke: var(--trikot-rand)');
  p.setAttribute('stroke-width', '7'); p.setAttribute('stroke-linejoin', 'round');
  svg.append(p); span.append(svg);
  return span;
}
