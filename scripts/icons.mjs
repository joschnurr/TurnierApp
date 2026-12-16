// Erzeugt die App-Icons (PNG) aus logo/logo.svg bzw. logo/logo-maskable.svg (Android, mit Rand).
// Braucht das Paket „canvas“ (Cairo), das nicht zu den Abhängigkeiten gehört – die PNGs liegen
// fertig im Repo. Neu erzeugen, z. B. in einem node:22-slim-Container mit installiertem canvas:
//   CANVAS_MODUL=/pfad/zu/node_modules/canvas/index.js node scripts/icons.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const wurzel = join(dirname(fileURLToPath(import.meta.url)), '..');
const { createCanvas, loadImage } = (await import(process.env.CANVAS_MODUL ?? 'canvas')).default ?? await import(process.env.CANVAS_MODUL ?? 'canvas');

async function png(svgDatei, groesse) {
  const bild = await loadImage(readFileSync(join(wurzel, 'logo', svgDatei)));
  const c = createCanvas(groesse, groesse);
  c.getContext('2d').drawImage(bild, 0, 0, groesse, groesse);
  return c.toBuffer('image/png');
}

const ziel = join(wurzel, 'icons');
mkdirSync(ziel, { recursive: true });
for (const [name, quelle, g] of [['icon-192.png', 'logo.svg', 192], ['icon-512.png', 'logo.svg', 512], ['apple-touch-icon.png', 'logo.svg', 180], ['icon-maskable-512.png', 'logo-maskable.svg', 512]]) {
  writeFileSync(join(ziel, name), await png(quelle, g));
}
console.log('Icons geschrieben:', ziel);
