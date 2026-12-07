#!/usr/bin/env node
// After `pnpm build`: fail if the 10x10 price table leaked into the browser bundle.
//
// The estimator used to import lib/estimator/ten-by-ten-prices.ts (668 rows) into a client
// component. Prices now arrive as props from the server, so the only place a workbook program
// name may appear in client chunks is the LINES config in lib/estimator/ten-by-ten.ts (a handful
// of mentions). Anything beyond that means the table is back in the bundle.
//
//   pnpm build && node scripts/check-estimator-bundle.mjs

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..', '.next', 'static', 'chunks');
const NEEDLE = 'Framed Star Assembled';
// LINES lists the program twice (defaultProgram + variant) and the BOM/tier helpers name it once
// or twice more; the full table would add hundreds.
const MAX_ALLOWED = 8;

function walk(dir, out = []) {
  readdirSync(dir).forEach((name) => {
    const path = join(dir, name);

    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.js$/.test(name)) out.push(path);
  });

  return out;
}

let files;

try {
  files = walk(ROOT);
} catch {
  console.error(`No client chunks at ${ROOT}; run "pnpm build" first.`);
  process.exit(2);
}

let total = 0;
const hits = [];

files.forEach((file) => {
  const count = readFileSync(file, 'utf8').split(NEEDLE).length - 1;

  if (count > 0) {
    total += count;
    hits.push(`${file.replace(ROOT, '')}: ${count}`);
  }
});

console.log(`"${NEEDLE}" appears ${total} time(s) across ${files.length} client chunks`);
hits.forEach((h) => console.log('  ', h));

if (total > MAX_ALLOWED) {
  console.error(
    `FAIL: more than ${MAX_ALLOWED} mentions; the price table is in the client bundle.`,
  );
  process.exit(1);
}

console.log('OK: the 10x10 price table is not shipped to the browser.');
