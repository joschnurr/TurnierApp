// Erzeugt die App-Icons (PNG) ohne Fremdbibliothek: grüne Fläche, weißer Ball mit dunklem
// Fünfeck. Kantenglättung durch 4×4-Überabtastung. Aufruf: node scripts/icons.mjs
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const block = (typ, daten) => {
  const laenge = Buffer.alloc(4); laenge.writeUInt32BE(daten.length);
  const inhalt = Buffer.concat([Buffer.from(typ, 'ascii'), daten]);
  const pruef = Buffer.alloc(4); pruef.writeUInt32BE(crc32(inhalt));
  return Buffer.concat([laenge, inhalt, pruef]);
};

export function png(groesse, farbeBei) {
  const roh = Buffer.alloc(groesse * (groesse * 3 + 1));
  for (let y = 0; y < groesse; y++) {
    roh[y * (groesse * 3 + 1)] = 0;
    for (let x = 0; x < groesse; x++) {
      const [r, g, b] = farbeBei(x, y, groesse);
      const o = y * (groesse * 3 + 1) + 1 + x * 3;
      roh[o] = r; roh[o + 1] = g; roh[o + 2] = b;
    }
  }
  const kopf = Buffer.alloc(13);
  kopf.writeUInt32BE(groesse, 0); kopf.writeUInt32BE(groesse, 4);
  kopf[8] = 8; kopf[9] = 2; // 8 Bit, RGB
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), block('IHDR', kopf), block('IDAT', deflateSync(roh)), block('IEND', Buffer.alloc(0))]);
}

const GRUEN = [11, 107, 58]; const WEISS = [255, 255, 255]; const DUNKEL = [20, 30, 25];
const fuenfeck = Array.from({ length: 5 }, (_, i) => { const w = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return [Math.cos(w), Math.sin(w)]; });
const imFuenfeck = (x, y, r) => fuenfeck.every(([ax, ay], i) => {
  const [bx, by] = fuenfeck[(i + 1) % 5];
  return (bx - ax) * r * (y - ay * r) - (by - ay) * r * (x - ax * r) >= 0;
});

// Ein Punkt in Einheitskoordinaten (−1…1, Mitte 0): Farbe des Motivs.
function motiv(u, v) {
  const d = Math.hypot(u, v);
  if (d > 0.62) return GRUEN;
  if (d > 0.585) return DUNKEL; // Rand des Balls
  if (imFuenfeck(u, v, 0.24)) return DUNKEL;
  // fünf Nähte vom Fünfeck nach außen
  for (const [ax, ay] of fuenfeck) {
    const t = u * ax + v * ay;
    if (t > 0.24 && t < 0.6 && Math.abs(u * ay - v * ax) < 0.018) return DUNKEL;
  }
  return WEISS;
}

export function icon(groesse) {
  const n = 4;
  return png(groesse, (x, y, g) => {
    const summe = [0, 0, 0];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const c = motiv(((x + (i + 0.5) / n) / g) * 2 - 1, ((y + (j + 0.5) / n) / g) * 2 - 1);
      summe[0] += c[0]; summe[1] += c[1]; summe[2] += c[2];
    }
    return summe.map((s) => Math.round(s / (n * n)));
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const ziel = join(dirname(fileURLToPath(import.meta.url)), '..', 'icons');
  mkdirSync(ziel, { recursive: true });
  for (const [name, g] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) writeFileSync(join(ziel, name), icon(g));
  console.log('Icons geschrieben:', ziel);
}
