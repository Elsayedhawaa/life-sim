#!/usr/bin/env node
/* Weak / cheap / naive area audit — evidence counts, not vibes.
   Measures depth (lines, actions, tests per system), breadth
   (catalogue distribution per country), choices (scene choice
   counts), text repetition risk (template markers), dead content
   (handler-only actions), pacing (scenes per life-year from the
   bug hunt), and model simplicity markers (modelled labels).
   Usage: node scripts/weak-area-audit.mjs [--out FILE]
   Scoring rubric: docs/WEAK-AREAS.md. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const walk = d => readdirSync(join(root, d), { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const srcFiles = walk('src').filter(f => f.endsWith('.js'));
const read = f => readFileSync(join(root, f), 'utf8');
const lines = s => s.split('\n').length;
const all = srcFiles.map(f => [f, read(f)]);
const corpus = all.map(([, s]) => s).join('\n');

/* per-system depth: file, lines, distinct data-actions rendered,
   tests mentioning the module name */
const testFiles = readdirSync(join(root, 'tests')).filter(f => f.endsWith('.test.js'));
const testCorpus = testFiles.map(f => readFileSync(join(root, 'tests', f), 'utf8')).join('\n');
const systems = all.filter(([f]) => f.startsWith('src/systems/') || f.startsWith('src/ui/'))
  .map(([f, s]) => ({
    file: f, lines: lines(s),
    actions: new Set([...s.matchAll(/data-action="([^"]+)"/g)].map(m => m[1])).size,
    exports: (s.match(/export function/g) || []).length,
    testMentions: (testCorpus.match(new RegExp(f.split('/').pop().replace('.js', ''), 'g')) || []).length,
  })).sort((a, b) => b.lines - a.lines);

/* catalogue distribution: country-code mentions across data files */
const COUNTRIES = ['egy','sau','uae','gbr','usa','deu','can','aus','nld','fra','jpn','ita','sgp','bra','ind','che','swe','tur'];
const dataCorpus = all.filter(([f]) => f.startsWith('src/data/')).map(([, s]) => s).join('\n');
const distribution = COUNTRIES.map(c => ({ country: c, mentions: (dataCorpus.match(new RegExp(`['"]${c}['"]|: ${c}\\b|\\b${c}:`, 'g')) || []).length }))
  .sort((a, b) => b.mentions - a.mentions);

/* choices: scene choice-array sizes in data/systems */
const choiceBlocks = [...corpus.matchAll(/choices:\s*\[([\s\S]{0,2000}?)\n\s*\]/g)];
const choiceCounts = choiceBlocks.map(m => (m[1].match(/label:/g) || []).length).filter(n => n > 0);
const avgChoices = choiceCounts.length ? (choiceCounts.reduce((a, b) => a + b, 0) / choiceCounts.length).toFixed(2) : 'n/a';
const twoChoice = choiceCounts.filter(n => n <= 2).length;

/* dead content: actions dispatched in main.js but never rendered */
const rendered = new Set([...corpus.matchAll(/data-action="([^"]+)"/g)].map(m => m[1]));
const main = read('src/main.js');
const dispatched = new Set([...main.matchAll(/case '([a-z0-9-]+)'|action === '([a-z0-9-]+)'/g)].map(m => m[1] || m[2]));
const handlerOnly = [...dispatched].filter(a => !rendered.has(a));

const report = {
  generated: new Date().toISOString().slice(0, 10),
  totals: {
    srcFiles: srcFiles.length, srcLines: all.reduce((a, [, s]) => a + lines(s), 0),
    distinctActions: rendered.size,
    actionRenderSites: (corpus.match(/data-action="/g) || []).length,
    tests: testFiles.length,
    gateTests: read('scripts/release-gate-files.txt').split('\n').filter(l => l.trim()).length,
    modelledMarkers: (corpus.match(/modelled/gi) || []).length,
    chanceCalls: (corpus.match(/chance\(S/g) || []).length,
    sceneChoiceBlocks: choiceCounts.length, avgChoicesPerScene: Number(avgChoices),
    twoChoiceScenes: twoChoice,
    handlerOnlyActions: handlerOnly.length,
  },
  distribution,
  thinnestSystems: [...systems].sort((a, b) => a.lines - b.lines).slice(0, 15),
  largestSystems: systems.slice(0, 15),
  handlerOnlySample: handlerOnly.slice(0, 30),
};
const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : null;
const md = ['# Weak-area audit — evidence counts', '', `Generated ${report.generated}. Rubric and reading: docs/WEAK-AREAS.md.`, '',
  '## Totals', '', ...Object.entries(report.totals).map(([k, v]) => `- ${k}: ${v}`), '',
  '## Catalogue distribution (country mentions in src/data)', '',
  ...distribution.map(d => `- ${d.country}: ${d.mentions}`), '',
  '## Thinnest systems (lines / actions / exports / test mentions)', '',
  ...report.thinnestSystems.map(s => `- ${s.file}: ${s.lines} / ${s.actions} / ${s.exports} / ${s.testMentions}`), '',
  '## Largest systems', '',
  ...report.largestSystems.map(s => `- ${s.file}: ${s.lines} / ${s.actions} / ${s.exports} / ${s.testMentions}`), '',
  `## Handler-only actions (dispatched, never rendered): ${handlerOnly.length}`, '',
  handlerOnly.slice(0, 30).join(', ') || 'none', ''].join('\n');
if (out) { writeFileSync(resolve(out), md); console.log(`wrote ${resolve(out)}`); }
console.log(md);
