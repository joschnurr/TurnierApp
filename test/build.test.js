import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../build.mjs';

test('build schreibt eine deutsche index.html mit eingebettetem Code und Version', async () => {
  const ziel = mkdtempSync(join(tmpdir(), 'turnier-'));
  await build(ziel);
  const html = readFileSync(join(ziel, 'index.html'), 'utf8');
  assert.match(html, /<html lang="de">/);
  assert.match(html, /<meta name="viewport"/);
  assert.doesNotMatch(html, /\/\*JS\*\//);
  assert.doesNotMatch(html, /\/\*CSS\*\//);
  const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.ok(html.includes(version));
});

const png = (datei) => { const b = readFileSync(datei); return { sig: b.subarray(1, 4).toString(), breite: b.readUInt32BE(16), hoehe: b.readUInt32BE(20) }; };

test('build legt Manifest, Service Worker und Icons dazu (installierbar, offline)', async () => {
  const ziel = mkdtempSync(join(tmpdir(), 'turnier-'));
  const { stand } = await build(ziel);
  const m = JSON.parse(readFileSync(join(ziel, 'manifest.webmanifest'), 'utf8'));
  assert.equal(m.display, 'standalone');
  assert.equal(m.lang, 'de');
  assert.equal(m.start_url, './');
  assert.deepEqual(m.icons.map((i) => `${i.sizes} ${i.purpose}`).sort(), ['192x192 any', '512x512 any', '512x512 maskable']);
  for (const [datei, groesse] of [['icons/icon-192.png', 192], ['icons/icon-512.png', 512], ['icons/icon-maskable-512.png', 512], ['icons/apple-touch-icon.png', 180]]) {
    assert.deepEqual(png(join(ziel, datei)), { sig: 'PNG', breite: groesse, hoehe: groesse }, datei);
  }
  const sw = readFileSync(join(ziel, 'sw.js'), 'utf8');
  assert.match(sw, new RegExp(`turnierapp-${stand.version.replace(/\./g, '\\.')}`));
  assert.doesNotMatch(sw, /__CACHE__|__DATEIEN__/);
  assert.match(sw, /icons\/icon-512\.png/);
  assert.match(sw, /icons\/icon-maskable-512\.png/);
  assert.ok(readFileSync(join(ziel, 'icons/logo.svg'), 'utf8').startsWith('<svg'));
  const html = readFileSync(join(ziel, 'index.html'), 'utf8');
  assert.match(html, /<link rel="icon" type="image\/svg\+xml" href="icons\/logo\.svg">/);
  assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/);
  assert.match(html, /apple-touch-icon/);
  assert.match(html, /apple-mobile-web-app-capable/);
  assert.match(html, /name="theme-color"/);
  assert.match(html, /serviceWorker/);
});
