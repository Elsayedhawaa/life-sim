/* v656 - EGYPT SOCIAL INSURANCE (NOSI) CAPS AND FLOORS BY YEAR, 2008 to 2019, NEW LIVES ONLY (S.rules.egyNosi, passed as household.nosi).
   Pins: the sourced row per year, the carried years, the gaps, the before and after payslip at gross 400 and 1,500 for 2015 to 2021,
   the gate for old saves, and that 2020 to 2026 and every year without a row did not move (hash measured on 2a27e87c, the head before this patch).
   Sources: docs/egypt-nosi-sources.md. Basic filled first up to the basic cap is an assumption, named there. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { loadGameFromStorage, advanceSingleTurn } from '../src/core/gameLoop.js';
import { computeMonthlyNetPay, egyptNosiRowFor, egyptNosiRowYear, egyptNosiEmployee, egyptHouseholdFor } from '../src/data/economy.js';
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.005, `${m}: got ${a}, expected ${b}`);
const OLD = { married: false, children: 0 }, NEW = { married: false, children: 0, nosi: true };
const c = (g, y, h) => computeMonthlyNetPay(g, 'egy', y, true, h);

/* ROWS BY YEAR: basicMin, basicMax, varMax, totalMin, totalMax. null = the source gives none, so none is applied. */
const ROWS = {
  2008: [null, 775, 500, null, null], 2011: [null, 875, 1050, null, null], 2012: [null, 900, 1200, null, null],
  2014: [141, 1012, null, null, null], 2015: [160, 1120, null, null, null],
  2018: [220, 1510, 3360, 625, null], 2019: [null, 1670, 4040, 781.25, 5710]
};
for (const [y, r] of Object.entries(ROWS)) {
  const row = egyptNosiRowFor(Number(y));
  assert.deepEqual([row.basicMin, row.basicMax, row.varMax, row.totalMin, row.totalMax], r, `row ${y}`);
  assert.equal(egyptNosiRowYear(Number(y)), Number(y));
}
/* CARRIED (legal continuity, not interpolation): 2009-10 hold 2008, 2013 holds 2012, 2016-17 hold 2015. */
for (const [y, from] of [[2009, 2008], [2010, 2008], [2013, 2012], [2016, 2015], [2017, 2015]]) { assert.equal(egyptNosiRowYear(y), from, `${y} carries ${from}`); assert.equal(egyptNosiRowFor(y), egyptNosiRowFor(from)); }
/* GAPS with nothing earlier to carry (1994 to 2007) and 2020 onward (its own rule): no row. */
for (const y of [1994, 1998, 2005, 2006, 2007, 2020, 2021, 2026]) assert.equal(egyptNosiRowFor(y), null, `no row ${y}`);
/* The basic floor is 220 (arza2), not 6.25 (Mercans unit error). */
assert.equal(egyptNosiRowFor(2018).basicMin, 220);

/* BEFORE (the flat 11% of gross, no floor) and AFTER (new life), net / insurance. Measured 4 Dec 2026 on head 2a27e87c. */
const B400 = { 2015: [356, 44], 2016: [356, 44], 2017: [356, 44], 2018: [356, 44], 2019: [356, 44], 2020: [290, 110], 2021: [268, 132] };
const A400 = { 2015: [344, 56], 2016: [344, 56], 2017: [344, 56], 2018: [312.5, 87.5], 2019: [290.62, 109.38], 2020: [290, 110], 2021: [268, 132] };
const B1500 = { 2015: [1301.5, 165], 2016: [1314, 165], 2017: [1331.97, 165], 2018: [1333.72, 165], 2019: [1333.72, 165], 2020: [1335, 165], 2021: [1335, 165] };
const A1500 = { 2015: [1271.32, 198.6], 2016: [1283.82, 198.6], 2017: [1299.05, 198.6], 2018: [1289.4, 210], 2019: [1289.4, 210], 2020: [1335, 165], 2021: [1335, 165] };
for (const y of Object.keys(B400)) {
  for (const [g, B, A] of [[400, B400, A400], [1500, B1500, A1500]]) {
    const b = c(g, Number(y), OLD), a = c(g, Number(y), NEW);
    near(b.net, B[y][0], `before net ${g}/${y}`); near(b.socialSecurity, B[y][1], `before ins ${g}/${y}`);
    near(a.net, A[y][0], `after net ${g}/${y}`); near(a.socialSecurity, A[y][1], `after ins ${g}/${y}`);
  }
}
/* THE STEP INTO 2020 AT GROSS 400: before -66.00, after -0.62. */
near(c(400, 2020, OLD).net - c(400, 2019, OLD).net, -66, 'step before'); near(c(400, 2020, NEW).net - c(400, 2019, NEW).net, -0.62, 'step after');
/* Each floor binds: 2018 insures 625, 2019 insures 781.25; 2019 caps at 5,710 total. */
near(egyptNosiEmployee(400, 2018).insured, 625, '2018 floor'); near(egyptNosiEmployee(400, 2019).insured, 781.25, '2019 floor'); near(egyptNosiEmployee(20000, 2019).insured, 5710, '2019 ceiling');
near(egyptNosiEmployee(20000, 2018).insured, 1510 + 3360, '2018 basic + variable caps');
/* 2019 gross 6,000: basic 1,670 at 14% = 233.80, variable 4,040 at 11% = 444.40 (insured 5,710), total 678.20. */
near(egyptNosiEmployee(6000, 2019).pay, 678.2, '2019 above the ceiling');
/* A non-citizen pays no insurance, new life or old. */
assert.equal(computeMonthlyNetPay(400, 'egy', 2019, false, NEW).socialSecurity, 0);

/* GATE: a save without S.rules.egyNosi keeps today's numbers; a new life has the flag. */
{
  const fresh = ensureExtendedState(createNewLifeState({ seed: 5, country: 'egy', birthYear: 1990 }));
  assert.equal(egyptHouseholdFor(fresh).nosi, true);
  const old = JSON.parse(JSON.stringify(fresh)); delete old.rules.egyNosi;
  const reloaded = ensureExtendedState(old);
  assert.notEqual(reloaded.rules.egyNosi, true, 'a loaded old save must not gain the flag');
  assert.equal(egyptHouseholdFor(reloaded).nosi, false);
  near(c(400, 2019, egyptHouseholdFor(reloaded)).net, 356, 'old save 2019 at 400');
  near(c(400, 2019, egyptHouseholdFor(fresh)).net, 290.62, 'new life 2019 at 400');
}

/* THE FLAG SURVIVES A SAVE: a new life, settle three months, serialise, load through the game's own loader, and the NOSI numbers are still the NOSI numbers.
   An old save loaded the same way still has the old numbers. */
{
  const reload = (S) => { globalThis.localStorage = { getItem: () => JSON.stringify(S), setItem() {} }; return loadGameFromStorage(); };
  const mk = () => { const S = ensureExtendedState(createNewLifeState({ seed: 21, country: 'egy', birthYear: 1990 })); S.year = 2019; S.month = 3; S.player.age = 29; S.pacing = 'monthly'; S.activeScene = null; S.sceneQueue = []; S.career.employed = true; S.career.job = { title: 'Clerk', employer: 'Test Co', monthlyGross: 400, weeklyHours: 40, track: 'business' }; return S; };
  const S = mk();
  for (let i = 0; i < 3; i++) { S.activeScene = null; S.sceneQueue = []; advanceSingleTurn(S); }
  assert.equal(S.year, 2019, 'three months stayed in 2019');
  const R = reload(S);
  assert.equal(R.rules.egyNosi, true, 'the flag is in the saved life');
  assert.equal(egyptHouseholdFor(R).nosi, true);
  near(c(400, 2019, egyptHouseholdFor(R)).net, 290.62, 'new life after reload, 2019 at 400');
  near(c(400, 2019, egyptHouseholdFor(R)).socialSecurity, 109.38, 'new life after reload, insurance');
  const O = mk(); delete O.rules.egyNosi;
  for (let i = 0; i < 3; i++) { O.activeScene = null; O.sceneQueue = []; advanceSingleTurn(O); }
  const RO = reload(O);
  assert.notEqual(RO.rules.egyNosi, true);
  near(c(400, 2019, egyptHouseholdFor(RO)).net, 356, 'old save after reload, 2019 at 400');
}

/* UNMOVED: hashes measured on 2a27e87c, same grid. 2021-2026 with and without the flag, 2020 with the flag, every no-row year with the flag, 1994-2019 without. */
const H = (y0, y1, nosi) => { const h = crypto.createHash('sha256'); for (let y = y0; y <= y1; y++) for (let g = 0; g <= 60000; g += (g < 3000 ? 7 : g < 20000 ? 113 : 997)) for (const cit of [true, false]) for (const hh of [null, { married: true, children: 2, nosi }, { married: false, children: 0, nosi }]) h.update(JSON.stringify(computeMonthlyNetPay(g, 'egy', y, cit, hh))); return h.digest('hex').slice(0, 16); };
assert.equal(H(2021, 2026, true), '66ddd7511b6788e8'); assert.equal(H(2021, 2026, false), '66ddd7511b6788e8');
assert.equal(H(2020, 2020, true), '8d28e2c6332827bd'); assert.equal(H(1994, 2007, true), '566055df73320b3c');
assert.equal(H(1994, 2019, false), 'e8c5f43b4169cfb2');
console.log('v656 pass');
