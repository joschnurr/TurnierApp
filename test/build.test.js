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
  assert.match(html, /0\.1\.0/);
});
