// Trikot-Symbol (SVG) in Mannschaftsfarbe für die Oberfläche.
import { TRIKOT } from '../core/trikot-form.js';
import { istHell } from '../core/farben.js';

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
  p.setAttribute('stroke', !hex || istHell(hex) ? '#6b7480' : 'rgba(0,0,0,0.35)');
  p.setAttribute('stroke-width', '6'); p.setAttribute('stroke-linejoin', 'round');
  svg.append(p); span.append(svg);
  return span;
}
