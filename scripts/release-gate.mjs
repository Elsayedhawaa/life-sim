#!/usr/bin/env node
/* THE RELEASE GATE - THE MONEY AND COMPANY PATHS, IN ONE COMMAND.
   Parent ruling, 7 Dec 2026: a full run of the 1,283 files takes twenty to twenty-five minutes on one core, and four of those
   ran in one night, half of it spent on files that never touch a settlement. The gate is the files that settle a month or
   price a cost row - those importing businessMonthly, companyLifecycle, companyGroup, businessCostLines, companyCatalog,
   companyBranches or businessOverheads - plus the as-saved four-shop probe, with one full run per release, not per change.
   A GATE THAT SILENTLY SHRINKS IS WORSE THAN NO GATE. So each file is run on its own and counted by its own exit status: the
   count that ran must equal the count the list says, a missing file is a hard failure, and a file that dies without a verdict
   counts as red. node's own TAP summary cannot be trusted for this - it counts the test() calls inside the files, so a
   thirty-four file slice read as eighty-five.
   Usage: node scripts/release-gate.mjs [--part i/n] [--list FILE] [--timeout SECONDS] (per-file timeout, default 180; WL_GATE_TIMEOUT overrides)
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

const missing = listed.filter(f => !existsSync(resolve(root, 'tests', f)));
if (missing.length) {
  console.error(`release-gate: ${missing.length} listed file(s) do not exist - fix the list or restore the file, the gate will not run short:`);
  for (const m of missing) console.error('  tests/' + m);
  process.exit(1);
}

let run = listed, partLabel = '';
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

/* 1. every settlement file, one process each, counted by its own verdict */
const timeoutSecs = Math.max(5, Number(argOf('--timeout', process.env.WL_GATE_TIMEOUT || 180)) || 180);
const reds = [], slow = [];
let ran = 0, passed = 0;
const started = Date.now();
for (const file of run) {
  const t0 = Date.now();
  const res = spawnSync(process.execPath, ['--test', 'tests/' + file], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, timeout: timeoutSecs * 1000, killSignal: 'SIGKILL' });
  const secs = (Date.now() - t0) / 1000;
  ran++;
  const timedOut = res.error && res.error.code === 'ETIMEDOUT';
  if (res.status === 0 && !timedOut) passed++; else reds.push(`${file} (${timedOut ? `timed out after ${timeoutSecs}s` : `exit ${res.status === null ? 'killed' : res.status}`})`);
  if (secs >= 10) slow.push(`${file} ${secs.toFixed(0)}s`);
  if (ran % 20 === 0) console.log(`  ... ${ran}/${run.length}, ${reds.length} red so far`);
}
const elapsed = ((Date.now() - started) / 1000).toFixed(0);
if (ran !== run.length) {
  console.error(`release-gate: ran ${ran} files but the list says ${run.length} for this slice - a gate that runs fewer files than it lists is not a gate. RED.`);
  process.exit(1);
}
console.log(`release-gate${partLabel}: ${ran} of ${run.length} files settled in ${elapsed}s, ${passed} passed, ${reds.length} failed`);
if (slow.length) console.log('  slow files: ' + slow.join(', '));
if (reds.length) { console.error('release-gate: RED. Failing files:'); for (const r of reds) console.error('  ' + r); process.exit(1); }

/* 2. the four-shop as-saved probe: the only check that reads the player's own shops */
const probe = resolve(root, 'scripts/four-shops-probe.mjs');
const save = process.env.WL_SAVE || '/downloads/p4-save-30925aa7.json';
if (!existsSync(probe)) { console.error('release-gate: the four-shop probe is missing: ' + probe); process.exit(1); }
if (!existsSync(save)) {
  /* Honest wording: the listed files passed, but the probe did not run.
     That is a skipped probe, not a green gate and not a red test file. */
  console.error(`release-gate: SKIPPED PROBE - the as-saved four-shop probe did not run: no save at ${save} (set WL_SAVE to point elsewhere). The ${passed} listed files passed; the gate as a whole is NOT green without the probe.`);
  process.exit(1);
}
const shop = spawnSync(process.execPath, [probe, root, save], { cwd: root, encoding: 'utf8', timeout: timeoutSecs * 1000, killSignal: 'SIGKILL' });
process.stdout.write(shop.stdout || '');
if (shop.status !== 0) { console.error('release-gate: the four-shop probe failed. RED.'); console.error((shop.stderr || '').split('\n').slice(-20).join('\n')); process.exit(1); }
console.log('release-gate: GREEN - every listed settlement file settled and the four shops priced.');
