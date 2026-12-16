// Bündelt src/main.js zu einem IIFE und schreibt es zusammen mit src/style.css inline in
// src/index.html → dist/index.html. Daneben liegen (ab Task 12) Manifest, Service Worker, Icons.
import { build as esbuild } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const wurzel = dirname(fileURLToPath(import.meta.url));

// Version aus package.json, dazu Commit und Datum aus git („+“ = mit Änderungen gebaut).
export function stand() {
  const { version } = JSON.parse(readFileSync(join(wurzel, 'package.json'), 'utf8'));
  const git = (...args) => execFileSync('git', args, { cwd: wurzel, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try {
    const commit = git('rev-parse', '--short', 'HEAD');
    const datum = git('log', '-1', '--format=%cs');
    const geaendert = git('status', '--porcelain', '--untracked-files=no') !== '';
    return { version, commit: commit + (geaendert ? '+' : ''), datum };
  } catch {
    return { version, commit: '', datum: '' };
  }
}

export async function build(ziel = join(wurzel, 'dist')) {
  const s = stand();
  const ergebnis = await esbuild({
    define: { __TURNIER_STAND__: JSON.stringify(s) },
    entryPoints: [join(wurzel, 'src', 'main.js')],
    bundle: true, external: ['html2canvas', 'dompurify', 'canvg'], format: 'iife', target: 'es2022', minify: true, write: false, charset: 'utf8',
  });
  const js = ergebnis.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const css = readFileSync(join(wurzel, 'src', 'style.css'), 'utf8');
  const vorlage = readFileSync(join(wurzel, 'src', 'index.html'), 'utf8');
  const html = vorlage.replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
  mkdirSync(ziel, { recursive: true });
  writeFileSync(join(ziel, 'index.html'), html);
  // Installierbar und offline: Manifest, Icons, Service Worker mit eigenem Cache je Build.
  copyFileSync(join(wurzel, 'src', 'manifest.webmanifest'), join(ziel, 'manifest.webmanifest'));
  mkdirSync(join(ziel, 'icons'), { recursive: true });
  const icons = ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
  for (const i of icons) copyFileSync(join(wurzel, 'icons', i), join(ziel, 'icons', i));
  copyFileSync(join(wurzel, 'logo', 'logo.svg'), join(ziel, 'icons', 'logo.svg'));
  icons.push('logo.svg');
  const dateien = ['./', 'index.html', 'manifest.webmanifest', ...icons.map((i) => `icons/${i}`)];
  const cache = `turnierapp-${s.version}-${(s.commit || s.datum || 'lokal').replace(/[^\w.-]/g, '')}-${Date.now().toString(36)}`;
  const sw = readFileSync(join(wurzel, 'src', 'sw.js'), 'utf8').replace('__CACHE__', cache).replace('__DATEIEN__', JSON.stringify(dateien));
  writeFileSync(join(ziel, 'sw.js'), sw);
  return { html, stand: s };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await build();
  console.log('geschrieben: dist/index.html');
}
