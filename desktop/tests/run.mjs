// run.mjs — runs every desktop test file and prints a summary.
// Usage (in desktop/):  npm test            -> all tests
//                       npm test -- breaks  -> only files whose name contains "breaks"
// Exit code 1 if any check failed, so CI marks the pull request red.
import { readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { results, cleanTemps } from './helpers.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const filter = process.argv[2] ?? '';
const files = readdirSync(here).filter((f) => f.endsWith('.test.mjs') && f.includes(filter)).sort();

for (const f of files) {
  console.log(`\n=== ${f} ===`);
  try {
    await import(pathToFileURL(`${here}/${f}`).href);
  } catch (e) {
    results.fail++;
    results.failed.push(`${f} crashed: ${e.message}`);
    console.log(`FAIL  ${f} crashed — ${e.stack}`);
  } finally {
    cleanTemps();
  }
}
console.log(`\n${results.pass} passed, ${results.fail} failed (${files.length} files)`);
if (results.fail) {
  console.log('Failed:\n - ' + results.failed.join('\n - '));
  process.exitCode = 1;
}
