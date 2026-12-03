#!/usr/bin/env node
/* eslint-disable no-console */
/*
 * Copies the public distribution of the BSDS Lib Component core from the BS CDN
 * into vendor/bsds/<version>/, so blocks load it from the site's own origin
 * (the CDN serves the ESM loader without CORS headers).
 *
 * Usage: node tools/bsds/vendor-bsds.mjs <version>
 * Icons: names listed in tools/bsds/icons.txt (from the Storybook icon gallery).
 */
import {
  mkdir, writeFile, rm, readFile,
} from 'node:fs/promises';
import { dirname, join } from 'node:path';

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(version || '')) {
  console.error('usage: node tools/bsds/vendor-bsds.mjs <x.y.z>');
  process.exit(1);
}
const base = `https://static.bradescoseguros.com.br/@bsds-lib-component/core/${version}/`;
const out = join('vendor', 'bsds', version);
const roots = [
  'dist/bsds-lib-component/bsds-lib-component.esm.js',
  'dist/bsds-lib-component/bsds-lib-component.css',
  'css/typography.css',
];

const matches = (text, re) => [...text.matchAll(re)].map((m) => m[1]);

/** Relative files referenced by a JS or CSS file, as paths under the version root. */
function refs(path, text) {
  const dir = path.slice(0, path.lastIndexOf('/') + 1);
  let found = [];
  if (path.endsWith('.js')) {
    found = [
      ...matches(text, /["'`](\.{1,2}\/[^"'`\s]+?\.(?:js|css|json|svg|woff2?))["'`]/g),
      // Stencil lazy-load manifest: bundle ids loaded as `${id}.entry.js`
      ...matches(text, /(?:\[\[|\]\],\[)"(p-[\w-]+)",\[/g).map((id) => `./${id}.entry.js`),
    ];
  } else if (path.endsWith('.css')) {
    found = [
      ...matches(text, /url\(\s*["']?([^"')]+)["']?\s*\)/g).filter((u) => !/^(data:|https?:|#)/.test(u)),
      ...matches(text, /@import\s+["']([^"']+)["']/g),
    ];
  }
  return found
    .filter((r) => !r.includes('$'))
    .map((r) => new URL(r, `https://x/${dir}`).pathname.slice(1).split('?')[0]);
}

const seen = new Set();
const missing = [];
let bytes = 0;

async function copy(path) {
  const res = await fetch(base + path);
  if (!res.ok) {
    missing.push(`${res.status} ${path}`);
    return [];
  }
  const buf = Buffer.from(await res.arrayBuffer());
  bytes += buf.length;
  const file = join(out, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, buf);
  return /\.(js|css)$/.test(path) ? refs(path, buf.toString('utf8')) : [];
}

/** Copies the given paths and, level by level, everything they reference. */
async function crawl(paths) {
  const next = paths.filter((p) => !seen.has(p));
  if (!next.length) return;
  next.forEach((p) => seen.add(p));
  const found = await Promise.all(next.map(copy));
  await crawl([...new Set(found.flat())]);
}

/** Copies independent files in batches, to keep the number of open requests low. */
async function copyBatches(paths, size = 25) {
  if (!paths.length) return;
  await crawl(paths.slice(0, size));
  await copyBatches(paths.slice(size), size);
}

const icons = (await readFile(new URL('./icons.txt', import.meta.url), 'utf8'))
  .split('\n').map((l) => l.trim()).filter(Boolean)
  .map((n) => `dist/bsds-lib-component/svg/${n}.svg`);

await rm(out, { recursive: true, force: true });
await crawl(roots);
await copyBatches(icons);
console.log(`${seen.size - missing.length} files, ${(bytes / 1024).toFixed(0)} KiB in ${out}`);
if (missing.length) console.log(`not found:\n  ${missing.join('\n  ')}`);
