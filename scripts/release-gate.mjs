#!/usr/bin/env node
/* THE RELEASE GATE - THE MONEY AND COMPANY PATHS, IN ONE COMMAND.
   Parent ruling, 7 Dec 2026: a full run of the 1,283 files takes twenty to twenty-five minutes on one core, and four of
   those ran in one night, half of it spent on files that never touch a settlement. The gate is the files that settle a month
   or price a cost row - those that import businessMonthly, companyLifecycle, companyGroup, businessCostLines, companyCatalog,
   companyBranches or businessOverheads - plus the as-saved four-shop probe, with one full run per release rather than per
   change.
   A GATE THAT SILENTLY SHRINKS IS WORSE THAN NO GATE, so this refuses to report green when the count it ran is not the count
   the list says. A missing file is a hard failure, not a skipped one.
   Usage: node scripts/release-gate.mjs [--part i/n] [--list FILE]
          --part i/n runs slice i of n of the list (for a box that cannot hold the whole run in one call).
   Exit: 0 green, 1 red or count mismatch or missing file, 2 usage. */
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const argv = process.argv.slice(2);
const argOf = (name, fallback = null) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : fallback; };
const listPath = resolve(root, argOf('--list', 'scripts/release-gate-files.txt'));
const partArg = argOf('--part', null);

if (!existsSync(listPath)) { console.error(`release-gate: the list is missing: ${listPath}`); process.exit(2); }
const listed = readFileSync(listPath, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
if (!listed.length) { console.error('release-gate: the list is empty; that is not a green gate.'); process.exit(2); }

/* every listed file must exist: a renamed or deleted test is a hard failure, never a quiet drop from the set */
const missing = listed.filter(f => !existsSync(resolve(root, 'tests', f)));
if (missing.length) {
  console.error(`release-gate: ${missing.length} listed file(s) do not exist - fix the list or restore the file, the gate will not run short:`);
  for (const m of missing) console.error('  tests/' + m);
  process.exit(1);
}

let run = listed;
let partLabel = '';
if (partArg) {
  const m = /^(\d+)\/(\d+)$/.exec(partArg);
  if (!m) { console.error('release-gate: --part wants i/n, e.g. --part 1/3'); process.exit(2); }
  const i = Number(m[1]), n = Number(m[2]);
  if (i < 1 || n < 1 || i > n) { console.error('release-gate: --part out of range'); process.exit(2); }
  const size = Math.ceil(listed.length / n);
  run = listed.slice((i - 1) * size, i * size);
  partLabel = ` part ${i}/${n}`;
}

console.log(`release-gate${partLabel}: list ${listed.length} files, running ${run.length}${partArg ? ' (this slice; the gate needs every slice)' : ''}`);

/* 1. the settlement files */
const res = spawnSync(process.execPath, ['--test', ...run.map(f => 'tests/' + f)], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
const out = (res.stdout || '') + (res.stderr || '');
const num = (label) => { const m = new RegExp('^# ' + label + ' (\\d+)$', 'm').exec(out); return m ? Number(m[1]) : null; };
const tests = num('tests'), pass = num('pass'), fail = num('fail');
const reds = out.split('\n').filter(l => l.startsWith('not ok ')).map(l => l.replace(/^not ok \d+ - /, '').trim());
if (tests === null) {
  console.error('release-gate: the test run produced no summary line, so nothing can be called green. Output follows.');
  console.error(out.split('\n').slice(-40).join('\n'));
  process.exit(1);
}
if (tests !== run.length) {
  console.error(`release-gate: ran ${tests} files but the list says ${run.length} for this slice - a gate that runs fewer files than it lists is not a gate. RED.`);
  process.exit(1);
}
console.log(`release-gate${partLabel}: ${tests} of ${run.length} files settled, ${pass} passed, ${fail} failed`);
if (fail) { console.error('release-gate: RED. Failing files:'); for (const r of reds) console.error('  ' + r); process.exit(1); }

/* 2. the four-shop as-saved probe: the only check that reads the player's own shops */
const probe = resolve(root, 'scripts/four-shops-probe.mjs');
const save = process.env.WL_SAVE || '/downloads/p4-save-30925aa7.json';
if (!existsSync(probe)) { console.error('release-gate: the four-shop probe is missing: ' + probe); process.exit(1); }
if (!existsSync(save)) { console.error(`release-gate: the as-saved probe needs the save at ${save} (set WL_SAVE to point elsewhere); without it the gate cannot see his shops. RED.`); process.exit(1); }
const shop = spawnSync(process.execPath, [probe, root, save], { cwd: root, encoding: 'utf8' });
process.stdout.write(shop.stdout || '');
if (shop.status !== 0) { console.error('release-gate: the four-shop probe failed. RED.'); console.error((shop.stderr || '').split('\n').slice(-20).join('\n')); process.exit(1); }
console.log('release-gate: GREEN - every listed settlement file settled and the four shops priced.');
