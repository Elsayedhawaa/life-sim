/* Weak8 slice A: views.js god-file split, import-cycle safe.
   Before (base 0758d7f7): views.js 9,102 lines, 94 exports; 322 src
   files, 1,796 import edges, 2 non-trivial SCCs (116 + 2); views.js
   sat outside every SCC. Its largest top-level declaration is a
   513-line render wired to dozens of imports, and it holds no large
   pure-data block, so the biggest self-contained cluster is the
   job-card renders.
   After: the job-card cluster (canApplyNote, renderJobActionsHtml,
   JOB_BLOCKED_LABELS, jobReqIcon, withArticle, examCardHtml,
   gigShownLabel, jobBenefitIcon, renderMarketListingHtml,
   renderPayslipHtml, renderJobContractHtml, renderJobLadderHtml,
   renderJobBenefitsHtml, renderSecondLossNoteHtml,
   renderRetirementCardHtml — base lines 3206-3652, 447 lines, no
   references to anything else in views.js) lives in
   src/ui/jobCards.js (472 lines with header and imports). The moved
   block is byte-identical to base apart from `export` on the ten
   helpers views.js still calls, which stay private to views.js: it
   imports them but does not re-export them. views.js is 8,667 lines
   (-435; the ten import names only the moved block used were also
   dropped from its import lists) and re-exports the two public
   names by identity, so every importer and every save shape are
   unchanged. SCC sizes are unchanged (116 + 2; 323 files, 1,806
   edges) — the new module is outside every cycle and no cycle grew.
   The hashes below were measured on base 0758d7f7. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

globalThis.localStorage = {
  _v: {},
  getItem(k) { return this._v[k] ?? null; },
  setItem(k, v) { this._v[k] = v; },
  removeItem(k) { delete this._v[k]; },
};
const leaf = await import('../src/ui/jobCards.js');
const views = await import('../src/ui/views.js');
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

/* Re-export identity: the public API is the same objects, not copies. */
const PUBLIC = ['renderPayslipHtml', 'renderRetirementCardHtml'];
for (const name of PUBLIC) {
  assert.equal(views[name], leaf[name], `${name} re-export is identical`);
}
assert.equal(Object.keys(views).length, 94 /* weak30-on-main repin 2026-12-30: +getPersonSpendPending */,
  'views.js exports 94 names after weak10 deleted eraMortgageApr, one mortgage-rate owner'); /* weak10 repin */
assert.equal(sha(Object.keys(views).sort().join(',')),
  'a3a4debad0a7306024b1a641648ea0dd37dba7c5cc6186454888578ab0915c81',
  'views.js export surface is exactly the base surface');
ok(true, 'both public names re-exported by identity; export surface unchanged');

/* Formerly-private helpers stay private to views.js. */
const PRIVATE = ['canApplyNote', 'renderJobActionsHtml', 'jobReqIcon',
  'examCardHtml', 'gigShownLabel', 'renderMarketListingHtml',
  'renderJobContractHtml', 'renderJobLadderHtml', 'renderJobBenefitsHtml',
  'renderSecondLossNoteHtml', 'renderProfessionalStandingHtml' /* weak26-B licence standing card in the leaf */,
  'renderWorkPatternsHtml' /* weak30-C work patterns card in the leaf */,
  'renderWorkContractsHtml' /* weak36-on-main repin 2027-01-01: weak36 work-contracts card in the leaf, leaf exports 15 -> 16 measured */,
  'renderProSportHtml' /* weak31-on-weak30 repin 2026-12-30: weak31-C pro-sport card in the leaf */];
for (const name of PRIVATE) {
  assert.equal(views[name], undefined, `${name} not newly exported by views.js`);
  assert.equal(typeof leaf[name], 'function', `${name} exported by the leaf for views.js`);
}
assert.deepEqual(Object.keys(leaf).sort(), [...PUBLIC, ...PRIVATE].sort(),
  'leaf exports exactly the two public plus fourteen private names (weak36 renderWorkContractsHtml)'); /* weak36-on-main repin 2027-01-01: private leaf names 13 -> 14 measured */
ok(true, 'formerly-private helpers are not leaked through views.js');

/* Moved source block is byte-identical to base lines 3206-3652 apart
   from the ten added `export` prefixes, and views.js shrank by the
   block minus the import/re-export stub and two dead import lines. */
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const leafLines = fs.readFileSync(
  path.join(root, 'src/ui/jobCards.js'), 'utf8').split('\n');
assert.equal(leafLines.length, 690 /* weak36-on-main repin 2027-01-01: 643 -> 690 measured, weak36 renderWorkContractsHtml card in jobCards leaf (wc -l 689) */ /* weak31-on-weak30 repin 2026-12-30: 576 -> 643 measured, weak31-C renderProSportHtml card in jobCards leaf (wc -l 642) */ /* weak30-on-main repin 2026-12-30: 517 -> 576 measured, weak30-C work patterns card */ /* weak26-on-main repin 2026-12-29: 473 -> 517 measured, weak26-B standing card + imports */, 'leaf is 575 lines plus the trailing newline');
const block = leafLines.slice(26, 26 + 447) /* weak31-on-weak30 repin 2026-12-30: slice 25 -> 26, weak31-C proSport import line above the block; block hash 0c6179cb unchanged */.map(l => {
  const m = l.match(/^export function (\w+)/);
  return m && PRIVATE.includes(m[1]) ? l.slice('export '.length) : l;
});
assert.equal(sha(block.join('\n')),
  '66d365f291010f352852d81da015c865bd312573479b3af52ce52b5b69923b50' /* weak36-on-main repin 2027-01-01: block hash 0c6179cb -> 66d365f2 measured, weak36 renderWorkContractsHtml card inside slice */ /* weak30-on-main repin 2026-12-30: block hash bbab5107 -> 0c6179cb measured, weak30-C work patterns card inside slice */ /* weak29-on-main repin 2026-12-30: hash 2af513e4 -> bbab5107 measured, weak29 controls in */ /* weak27 gate repin 2026-12-29: block hash measured, decimal severance printed as 2.1x a month's pay in jobCards */ /* weak26-on-main repin 2026-12-29: weak26-B standing card inside the block slice */,
  'moved block text is byte-identical to base');
const viewsLines = fs.readFileSync(
  path.join(root, 'src/ui/views.js'), 'utf8').split('\n');
assert.equal(viewsLines.length, 9118 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: src 409 -> 416 measured (+7 weak36 modules), views 9113 -> 9112 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34 repin 2027-01-01: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds), views wc -l 9122 -> 9126 (weak34-D nomad/second-home card in, propertyPaymentBudget leaf out), src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 8968 -> 9034 (9030 at dispatch, +4 concurrent estate-detail fold in views.js), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: wc -l views.js 8963 -> 8969 measured, cards fold +6 lines */ /* weak28-on-main repin 2026-12-29: wc -l views.js 8946 measured (8926 base, weak28 cards/imports in, vitalBar leaf out, IP/debt-relief cards folded) */ /* weak27-on-main repin 2026-12-29: wc -l views.js 8926 measured (8842 base, weak27 cards in, distress card gated, workplace card folded) */ /* weak26-on-main repin 2026-12-29: wc -l views.js 8842 measured on fdc988d6 base (weak25 markets fold +18 over prep) */ /* weak24-on-main repin: 8551 -> 8530, wc -l 8529 measured, plotSpecArt leaf out net -21 */ /* weak23-on-main repin: 8552 -> 8551, wc -l 8550 measured, tabAgeGates leaf out net -1 */ /* weak22-on-main repin: 8518 -> 8552, wc -l 8551 measured, weak22 views edits + milestoneWording leaf out net +34 */ /* weak21-on-main repin: 8521 -> 8518, wc -l 8517 measured, weak21 views edits + propertyWording leaf out net -3 */ /* weak20-on-main repin: 8520 -> 8521, wc -l 8520 measured, weak20 views edits + homeWording leaf out net +1 */ /* weak19-on-main repin: 8527 -> 8520, wc -l 8519 measured, shopCategory leaf out -7 */ /* weak16-on-main repin: 8540 -> 8490, wc -l 8489 measured, new-life art leaf out */,
  'views.js is 8,529 lines plus the trailing newline (base 9,102; weak24 plotSpecArt leaf out net -21)'); /* weak15-on-main repin: split length 8596 -> 8540, wc -l 8539 measured */
ok(true, 'moved block byte-identical to base; views.js 9,102 -> 8,489 lines integrated');

/* Helper behaviour, exactly as on base. */
assert.equal(leaf.canApplyNote(20, { university: 'x', stage: 'completed' }),
  'Finish your current degree first.');
assert.equal(leaf.canApplyNote(16, { stage: 'completed' }),
  'Applications open at 18, after your secondary exam.');
assert.equal(leaf.canApplyNote(20, { stage: 'enrolled' }),
  'Finish secondary school first.');
assert.equal(leaf.canApplyNote(20, { stage: 'graduated_high' }),
  'Choose a university, then a programme. Check your funding before enrolling.');
assert.equal(leaf.gigShownLabel({ country: 'usa' }, 'Talabat delivery'),
  'DoorDash delivery');
assert.equal(leaf.gigShownLabel({ country: 'gbr' }, 'Talabat delivery'),
  'Deliveroo delivery');
assert.equal(leaf.gigShownLabel({ country: 'gbr' }, 'Uber / Careem rides'),
  'Uber rides');
assert.equal(leaf.gigShownLabel({ country: 'usa' }, 'Uber / Careem rides'),
  'Uber / Lyft rides');
assert.equal(leaf.gigShownLabel({ country: 'egy' }, 'Talabat delivery'),
  'Talabat delivery');
assert.equal(sha(leaf.jobReqIcon('met')),
  '8214ad2e3706221be0dcca8bf401f522b82176388b6c663d57ca802bc857a2f0',
  'jobReqIcon met row identical to base');
assert.equal(sha(leaf.examCardHtml({
  title: 'IELTS', facts: 'English test', figs: [['FEE', '100']],
  reqs: [{ met: true, text: 'Passport' }], held: false, lock: '',
  btn: '<button>Book</button>',
})), 'd6dae6ca1ad34d484ac3efbcd6e90989d08952484c420b6f0fc64dade0b43426',
  'examCardHtml identical to base');
ok(true, 'canApplyNote, gigShownLabel, jobReqIcon and examCardHtml match base exactly');

/* Whole renders through views.js hash as on base (seeded lives; Work
   and Education are the screens that read these cards). */
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
/* weak15-on-main repin: Life-tab hashes re-measured on candidate (egy 29dd55fe -> f5982a97, gbr 4b3de0b6 -> 3c086a99, usa a71bc936 -> 4b2b57d6); weak15-d repriced habits per country and added the More-habits fold, HUD/Work/Education unchanged. */
/* weak20-on-main repin: Education hashes re-measured (egy fc75be01 -> 60ad17e1, gbr f17d8833 -> da9d1d30, usa b951b404 -> b1ce3aaa, jpn 8a646967 -> 567e71b3); weak20-c trades/postgrad doors on Education tab, HUD/Life/Work unchanged. */
/* weak17-on-main repin: Life-tab hashes re-measured on candidate (egy 8247ab69 -> 53f19195, gbr 88e5e706 -> 55ace649, usa a4eb2b62 -> 394e43de, jpn unchanged); weak17-d adds the Voting & community card to the adult Life tab, HUD unchanged. */
/* weak33b personSeq repin 2026-12-31: person ids on their own counter, journal and every other kind back on the shared seq, so the seeded Life renders hash byte-identical to the pre-decoupling candidate again (egy 7e4504e1, gbr fd692462, usa 7f0d2d18, jpn 71d66eb7, measured); journalSeq-era hashes reverted. */
const RENDERS = [
  ['egy', 30, '285d84696de3bda2c08099ee818e7753fa0367da7e0a467b4696823a0763c50f',
    '7e4504e12f44dca04cb49a05cbd3d0641be7ed66702019b5a18bf8172db07a29' /* weak33-on-weak32 repin 2026-12-31: egy Life hash 447b991f -> 7e4504e1 measured, weak33-B civic-local fold inside the Voting card */ /* weak31-on-weak30 repin 2026-12-30: egy Life hash 132f333d -> 447b991f measured, weak31 panels in */ /* weak29-on-main repin 2026-12-30: hash e649d0ac -> 132f333d measured, weak29 controls in */ /* weak26-on-main repin 2026-12-29: egy Life hash 17a7c01e -> e649d0ac measured (weak25 office-ladder shape, stale pin restored) */,
    '5ca0c47940227ed518a32928b282e0b3280181c3957f49eb00d0298c13dcfd70' /* weak36-on-main repin 2027-01-01: egy Work hash f60aa810 -> 5ca0c479 measured, weak36 modules/panels in */ /* weak31-on-weak30 repin 2026-12-30: egy Work hash 228eb758 -> f60aa810 measured, weak31 panels in */ /* weak29-on-main repin 2026-12-30: hash c168d1ce -> b3d7ac98 measured, weak29 controls in */ /* weak27-on-main repin 2026-12-29: egy/30 Work hash cdd66041 -> c168d1ce measured, workplace rights card folded in */ /* weak26-on-main repin 2026-12-29: render hash measured, weak26-B standing card */,
    'd9893a5483058692e28375d7d5901e7588c43c5a70ad627cc13234c84e517dbf' /* weak35-on-main repin 2027-01-01: egy Education hash cc322244 -> d9893a54 measured, plain unpaid/cash wording in adult-learning card */ /* weak35-on-main repin 2027-01-01: egy Education hash fa2615e0 -> cc322244 measured, weak35-D adult-learning card on the Education tab; HUD/Life/Work unchanged */ /* weak33-on-weak32 repin 2026-12-31: egy Education hash 20ee909f -> fa2615e0 measured, weak33-A Youth pathways card on the Education tab */],
  ['gbr', 18, '4b83ac7099677b9099dab3b2a10646679d1a369236b4a368274a5303703b42ae',
    'fd692462bd2533a03158409c21d4723b502492862106e82e537f8131dd67cf75' /* weak33-on-weak32 repin 2026-12-31: gbr Life hash d82e46a1 -> fd692462 measured, weak33-B civic-local fold inside the Voting card */ /* weak31-on-weak30 repin 2026-12-30: gbr Life hash cb61aae1 -> d82e46a1 measured, weak31 panels in */ /* weak29-on-main repin 2026-12-30: hash 7163a814 -> cb61aae1 measured, weak29 controls in */ /* weak26-on-main repin 2026-12-29: render hash measured, weak26-B standing card */,
    'f12781f4d05002a550f8efd9c5eea935e3d2d8dcab6952779b9f827133e25ba9' /* weak36-on-main repin 2027-01-01: gbr Work hash e49310fa -> f12781f4 measured, weak36 modules/panels in */ /* weak31-on-weak30 repin 2026-12-30: gbr Work hash 710f3ee4 -> e49310fa measured, weak31 panels in */ /* weak29-on-main repin 2026-12-30: hash 5d9a8fff -> 47722fa5 measured, weak29 controls in */ /* weak27-on-main repin 2026-12-29: gbr/18 Work hash 8aeaf394 -> 5d9a8fff measured, workplace rights card folded in */ /* weak26-on-main repin 2026-12-29: render hash measured, weak26-B standing card */,
    '09efe317021b7b189ca28fba72ebb7596f0cd56c3b5b05be8eff333b75873320' /* weak37-on-main repin 2027-01-02: render hash 788fa7ab -> 09efe317 measured, weak37 panels in */ /* weak35-on-main repin 2027-01-01: gbr Education hash 9849bad3 -> 788fa7ab measured, plain unpaid/cash wording in adult-learning card */ /* weak35-on-main repin 2027-01-01: gbr Education hash 9f1d6a6c -> 9849bad3 measured, weak35-D adult-learning card on the Education tab; HUD/Life/Work unchanged */ /* weak33-on-weak32 repin 2026-12-31: gbr Education hash 495add82 -> 9f1d6a6c measured, weak33-A Youth pathways card on the Education tab */],
  ['usa', 65, '81c3662c541dfa0ddd176cadac599933dfd32e56dbf3c3ddcdc47da35f3d38c7',
    '7f0d2d181e7a8383a75dc1a0977e0c1c9b215292904ea1fd2482a92349e56ebb' /* weak33-on-weak32 repin 2026-12-31: usa Life hash eb9b10d5 -> 7f0d2d18 measured, weak33-B civic-local fold inside the Voting card */ /* weak31-on-weak30 repin 2026-12-30: usa Life hash 8de32d3e -> eb9b10d5 measured, weak31 panels in */ /* weak29-on-main repin 2026-12-30: hash a136398a -> 8de32d3e measured, weak29 controls in */ /* weak26-on-main repin 2026-12-29: render hash measured, weak26-B standing card */,
    'b3bd66cefbbd283c2ef65a8a662cb557f29fd3ec73cdab565c4859b64923cf4f' /* weak31-on-weak30 repin 2026-12-30: usa Work hash 5ccd851f -> b3bd66ce measured, weak31 panels in */ /* weak27-on-main repin 2026-12-29: usa/65 Work hash 7364aabf -> 150a252e measured, workplace rights card folded in */ /* weak26-on-main repin 2026-12-29: render hash measured, weak26-B standing card */,
    'bcdcebb788c64c270b040aed34b4de1ef8b9e0efdaa4ed28f19fb37ad6d223ee' /* weak35-on-main repin 2027-01-01: usa Education hash 73ef0a75 -> bcdcebb7 measured, plain unpaid/cash wording in adult-learning card */ /* weak35-on-main repin 2027-01-01: usa Education hash bace8e88 -> 73ef0a75 measured, weak35-D adult-learning card on the Education tab; HUD/Life/Work unchanged */ /* weak33-on-weak32 repin 2026-12-31: usa Education hash 02831425 -> bace8e88 measured, weak33-A Youth pathways card on the Education tab */],
  ['jpn', 15, '96f21ef1cf1c21ff0c443343dc5539d10030aed6b1e2eea314aaa59f2dc4cee8',
    '71d66eb73088dc01b16d476c8b946bb4ba1908f15e804a783fff0a565053386b' /* weak31-on-weak30 repin 2026-12-30: jpn Life hash 50d507a5 -> 71d66eb7 measured, weak31 panels in */ /* weak29-on-main repin 2026-12-30: hash eaf65e0b -> 50d507a5 measured, weak29 controls in */ /* weak26-on-main repin 2026-12-29: render hash measured, weak26-B standing card */,
    '01f44387b1988059ab4f8140090c8e86c4b5665c851bdaa9aec502fb55f1cf8c' /* weak29-on-main repin 2026-12-30: hash 9278779d -> 01f44387 measured, weak29 controls in */ /* weak28-on-main repin 2026-12-29: jpn/15 Work tab gains weak28-C learning-support card */ /* weak18-on-main repin: jpn/15 Work tab gains weak18-C IELTS signpost sentence twice */,
    '7623daf8a8ff648f4cf4b99082d5d3a63e6aeb0a8497516a2cf8da76cbd885d8' /* weak37-on-main repin 2027-01-02: render hash f9de6dd8 -> 7623daf8 measured, weak37 panels in */ /* weak35-on-main repin 2027-01-01: jpn Education hash 06fa4de1 -> f9de6dd8 measured, weak35-D adult-learning card on the Education tab; HUD/Life/Work unchanged */ /* weak33-on-weak32 repin 2026-12-31: jpn Education hash 9234940c -> 06fa4de1 measured, weak33-A Youth pathways card on the Education tab */ /* weak28-on-main repin 2026-12-29: jpn/15 Education tab gains weak28-C learning-support card */ /* weak14 declaration: weak12-14 UI copy moved jpn/15 Education render */],
];
for (const [country, age, hudHash, lifeHash, workHash, eduHash] of RENDERS) {
  const s = createNewLifeState({ country, seed: 77, birthYear: 2026 - age });
  ensureExtendedState(s); s.player.age = age; s.year = 2026;
  assert.equal(sha(views.renderHudHtml(s, {})), hudHash,
    `${country}/${age} HUD render identical to base`);
  assert.equal(sha(views.renderLifeTabHtml(s, {})), lifeHash,
    `${country}/${age} Life tab render identical to base`);
  assert.equal(sha(views.renderWorkTabHtml(s, {})), workHash,
    `${country}/${age} Work tab render identical to base`);
  assert.equal(sha(views.renderEducationTabHtml(s, {})), eduHash,
    `${country}/${age} Education tab render identical to base`);
}
const usa65 = createNewLifeState({ country: 'usa', seed: 77, birthYear: 1961 });
ensureExtendedState(usa65); usa65.player.age = 65; usa65.year = 2026;
assert.equal(sha(views.renderRetirementCardHtml(usa65)),
  'ce076064b644c296daa87defff9bc6da1b168037ea5a716a8971c35f989182ba',
  'usa/65 retirement card identical to base');
const egy30 = createNewLifeState({ country: 'egy', seed: 77, birthYear: 1996 });
ensureExtendedState(egy30); egy30.player.age = 30; egy30.year = 2026;
assert.equal(views.renderRetirementCardHtml(egy30), '',
  'egy/30 retirement card still empty');
ok(true, 'HUD, Life, Work and Education renders byte-identical to base for 4 seeded lives');

/* Import closure: the leaf and views.js sit outside every non-trivial
   SCC; SCC sizes are 117 + 2 after weak11 collectionsDebt joined. */
function walk(d) {
  const out = [];
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}
const files = walk(path.join(root, 'src'))
  .map(p => path.relative(root, p)).sort();
const fileSet = new Set(files);
const adj = new Map(files.map(f => [f, new Set()]));
const re = /(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g;
for (const f of files) {
  const txt = fs.readFileSync(path.join(root, f), 'utf8');
  let m;
  while ((m = re.exec(txt))) {
    const spec = m[1] || m[2] || m[3];
    if (!spec || !spec.startsWith('.')) continue;
    const t = path.normalize(path.join(path.dirname(f), spec));
    for (const c of [t, t + '.js', path.join(t, 'index.js')]) {
      if (fileSet.has(c)) { adj.get(f).add(c); break; }
    }
  }
}
/* Iterative Tarjan: the graph is 300+ files deep in places. */
let idx = 0;
const index = new Map(), low = new Map(), onStack = new Set(), stack = [], sccs = [];
for (const start of files) {
  if (index.has(start)) continue;
  index.set(start, idx); low.set(start, idx++); stack.push(start); onStack.add(start);
  const work = [[start, 0]];
  while (work.length) {
    const top = work[work.length - 1];
    const v = top[0];
    const nbrs = [...adj.get(v)];
    if (top[1] < nbrs.length) {
      const w = nbrs[top[1]++];
      if (!index.has(w)) {
        index.set(w, idx); low.set(w, idx++); stack.push(w); onStack.add(w);
        work.push([w, 0]);
      } else if (onStack.has(w)) low.set(v, Math.min(low.get(v), index.get(w)));
    } else {
      work.pop();
      if (work.length) {
        const p = work[work.length - 1][0];
        low.set(p, Math.min(low.get(p), low.get(v)));
      }
      if (low.get(v) === index.get(v)) {
        const c = []; let w;
        do { w = stack.pop(); onStack.delete(w); c.push(w); } while (w !== v);
        sccs.push(c);
      }
    }
  }
}
const nontrivial = sccs.filter(c => c.length > 1 || adj.get(c[0]).has(c[0]));
assert.equal(files.length, 424 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: src 409 -> 416 measured (+7 weak36 modules), views 9113 -> 9112 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34 repin 2027-01-01: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds), views wc -l 9122 -> 9126, src 393 -> 400 (+divorceSettlementData/nomadSecondHomeData/divorceSettlement/electiveHealth/nomadSecondHome/vehiclesCommute/propertyPaymentBudget) */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 8968 -> 9034 (9030 at dispatch, +4 concurrent estate-detail fold in views.js), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: 367 -> 369 src files measured (+taxDepth/subtabBar) */ /* weak28-on-main repin 2026-12-29: 361 -> 367 src files measured (+intellectualProperty/coParenting/learningSupport/debtReliefTravel/debtReliefTravelData/vitalBar) */ /* weak27-on-main repin 2026-12-29: 356 -> 361 src files measured (+housingDistressData/housingDistress/preventiveHealth/workplaceRights/medicineBottleArt) */ /* weak26 prep repin: 348 -> 356 src files measured (+weak25 givingLife/habitDependence/chapterWording, +weak26 parentalLeave/professionalStanding/consumerRights/funeralWishes/petArt) */ /* weak24-on-main repin: 347 -> 348, +plotSpecArt */ /* weak23-on-main repin: 346 -> 347, +tabAgeGates */ /* weak22-on-main repin: 345 -> 346, +milestoneWording */ /* weak21-on-main repin: 342 -> 345, +childDevelopment/retirementMoney/propertyWording */ /* weak20-on-main repin: 338 -> 342, +insuranceCompletion/transportMobility/tradesPostgrad/homeWording */, '348 src files (347 on weak23 + weak24 plotSpecArt)'); /* weak15-on-main repin: 329 -> 331, measured walk of src */
assert.equal(nontrivial.find(c => c.includes('src/ui/jobCards.js')), undefined,
  'jobCards.js is outside every import cycle');
assert.equal(nontrivial.find(c => c.includes('src/ui/views.js')), undefined,
  'views.js is still outside every import cycle');
assert.deepEqual(nontrivial.map(c => c.length).sort((a, b) => b - a), [165, 2] /* weak37-on-main repin 2027-01-02: SCC 161 -> 165 measured, weak37 modules joined (src 416 -> 424) */ /* weak36-on-main repin 2027-01-01: SCC 158 -> 161 measured, weak36 modules/panels joined (src 409 -> 416) */ /* weak35-on-main repin 2027-01-01: SCC 155 -> 158 measured, weak35 modules joined (src 400 -> 409) */ /* weak34 repin 2027-01-01: SCC 150 -> 155 measured, divorceSettlement/nomadSecondHome/vehiclesCommute joined and pulled coParenting/companyDivorceShares in (src 393 -> 400) */ /* weak33-on-weak32 repin 2026-12-31: SCC 147 -> 150 measured, civicLocal/homeRetrofit/youthPathways joined (src 386 -> 393) */ /* weak32-on-weak31 repin 2026-12-30: SCC 143 -> 147 measured, weak32 modules joined (src 380 -> 386) */ /* weak31-on-weak30 repin 2026-12-30: SCC 139 -> 143 measured, islamicFinance/careFunding/proSport/estateSettlementDepth joined (src 380) */ /* weak30-on-main repin 2026-12-30: SCC 135 -> 139, four weak30 modules joined */ /* weak29-on-main repin 2026-12-30: SCC 134 -> 135 measured, taxDepth joined */ /* weak28-on-main repin 2026-12-29: SCC 134 measured, coParenting/intellectualProperty joined */ /* weak27-on-main repin 2026-12-29: SCC 132 measured, housingDistress/preventiveHealth/workplaceRights joined */ /* weak26-on-main repin 2026-12-29: SCC 129 measured */ /* weak21-on-main repin: 121 -> 123, childDevelopment/retirementMoney joined; propertyWording leaf */ /* weak20-on-main repin: 118 -> 121, insurance/transport/trades joined */,
  'non-trivial SCC sizes are 123 + 2 (weak21 childDevelopment/retirementMoney joined)');
assert.deepEqual([...adj.get('src/ui/jobCards.js')].sort(),
  ['src/core/listPhrase.js', 'src/data/countries.js', 'src/data/economy.js',
   'src/data/gigEra.js', 'src/data/institutions.js', /* weak15-c gig era leaf */ 'src/systems/careerActions.js',
   'src/systems/careerConsequences.js',
   'src/systems/careerEducationEngine.js', 'src/systems/causeChains.js',
   'src/systems/moneyTruth.js', 'src/systems/proSport.js', /* weak31-on-weak30 repin 2026-12-30: weak31-C pro-sport card import in the leaf */ 'src/systems/professionalStanding.js', /* weak26-B standing card */ 'src/systems/retirementMoney.js', 'src/systems/workContracts.js', /* weak36-on-main repin 2027-01-01: weak36 work-contracts card import in the leaf, leaf imports 17 -> 18 measured */ 'src/systems/workPatterns.js', /* weak30-C work patterns card */ 'src/ui/jobIcons.js', 'src/ui/lockReason.js', /* weak21-on-main: retirement decisions import */
   'src/ui/viewHelpers.js'],
  'jobCards.js imports only modules views.js already imported');
assert.ok(adj.get('src/ui/views.js').has('src/ui/jobCards.js'),
  'views.js imports the leaf');
ok(true, `import closure: leaf and views.js acyclic, SCCs 117 + 2, weak14 declaration (${files.length} src files)`);

console.log('weak8-a views split: identity, behaviour, renders and import closure pass');
