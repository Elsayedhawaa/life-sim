#!/usr/bin/env node
/* Automated bug hunt — seeded lives + invariants + action matrix + ledger.
   Usage:
     node scripts/bug-hunt.mjs [--lives N] [--seed N] [--countries egy,usa]
       [--wealth poor,middle,rich,ultra_rich] [--eras 1965,1980,1995,2005]
       [--out DIR] [--actions-only] [--max-age N] [--balance]
   --balance adds the balance probes (wealth snowball, rent and
   insurance floors, tuition, business ROI, money-sink ledger) for
   eight countries across 1965/1995/2025; failures are reported in
   the ledger files and console but do not change the exit code,
   which stays about critical/high bugs.
   Default: one life per country (18), wealth/era rotated. Writes
   bug-ledger.md + bug-ledger.json into --out (default: cwd).
   Exit: 0 no critical/high bugs, 1 critical/high found, 2 usage. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { planLives, runLife, runActionMatrix, runBalanceProbes, balanceMarkdown, buildLedger, ledgerMarkdown, COUNTRY_IDS, WEALTH, ERAS } from './bug-hunt-lib.mjs';

const argv = process.argv.slice(2);
const argOf = (name, fb = null) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : fb; };
const csv = (v, fb) => v ? v.split(',').map(s => s.trim()).filter(Boolean) : fb;
const countries = csv(argOf('--countries'), COUNTRY_IDS);
const unknown = countries.filter(c => !COUNTRY_IDS.includes(c));
if (unknown.length) { console.error(`bug-hunt: unknown countries ${unknown.join(',')} (known: ${COUNTRY_IDS.join(',')})`); process.exit(2); }
const plan = planLives({
  countries,
  wealth: csv(argOf('--wealth'), WEALTH),
  eras: csv(argOf('--eras'), ERAS.map(String)).map(Number),
  lives: argOf('--lives') ? Number(argOf('--lives')) : null,
  seedBase: argOf('--seed') ? Number(argOf('--seed')) : 20261219,
});
const maxAge = Number(argOf('--max-age', 105));
const outDir = resolve(argOf('--out', '.'));
mkdirSync(outDir, { recursive: true });

const probes = runActionMatrix();
const balance = argv.includes('--balance') ? runBalanceProbes() : [];
const results = [];
if (!argv.includes('--actions-only')) {
  for (const spec of plan) {
    const t = Date.now();
    const r = runLife(spec, { maxAge });
    results.push(r);
    console.log(`${spec.country} ${spec.wealthClass} b${spec.birthYear} seed${spec.seed}: ${r.diedAge != null ? 'died ' + r.diedAge : 'alive@' + r.finalAge + ' (' + r.endedBy + ')'}, steps ${r.steps}, scenes ${r.scenes}, findings ${r.findings.length} (${((Date.now() - t) / 1000).toFixed(1)}s)`);
  }
}
const ledger = buildLedger(results.flatMap(r => r.findings), probes);
const summary = {
  date: new Date().toISOString().slice(0, 10),
  lives: results.length,
  deaths: results.filter(r => r.diedAge != null).length,
  probesPass: probes.filter(p => p.pass).length,
  probesTotal: probes.length,
};
if (balance.length) summary.balance = { pass: balance.filter(p => p.pass).length, total: balance.length };
writeFileSync(resolve(outDir, 'bug-ledger.md'), ledgerMarkdown(ledger, summary) + (balance.length ? `\n${balanceMarkdown(balance)}` : ''));
writeFileSync(resolve(outDir, 'bug-ledger.json'), JSON.stringify({ summary, probes, balance, lives: results.map(r => ({ ...r.spec, diedAge: r.diedAge, finalAge: r.finalAge, endedBy: r.endedBy, steps: r.steps, scenes: r.scenes, netWorth: r.netWorth })), ledger }, null, 2));
const bySev = s => ledger.filter(e => e.severity === s).length;
console.log(`\nbug-hunt: ${summary.lives} lives, ${summary.deaths} deaths, probes ${summary.probesPass}/${summary.probesTotal} pass`);
console.log(`distinct bugs: ${ledger.length} (critical ${bySev('critical')}, high ${bySev('high')}, medium ${bySev('medium')}, low ${bySev('low')})`);
if (balance.length) {
  console.log(`balance probes: ${summary.balance.pass}/${summary.balance.total} pass`);
  for (const p of balance.filter(p => !p.pass)) console.log(`  FAIL ${p.name} ${p.country} ${p.year}: ${p.detail}`);
}
console.log(`ledger: ${resolve(outDir, 'bug-ledger.md')}`);
process.exit(bySev('critical') + bySev('high') > 0 ? 1 : 0);
