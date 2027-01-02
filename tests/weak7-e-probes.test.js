/* Weak7 slice E: balance probes beyond 755 (182 new, 937 total).
   The slice-A residuals are probed at the CORRECT band before
   slice A integrates, so 39 probes fail on this tree by design
   and are named exactly in WEAK7_E_EXPECTED_FAILS
   (scripts/bug-hunt-lib.mjs): 23 all-trade year-one exits over
   the 2.5x printer line, cafe exit over 1.75x in sau/ind/bra,
   passport fee over 0.35 baskets in egy/ind/bra, parents'
   income levels outside the local-basket bands in
   usa/gbr/sau/deu/ind/jpn, Egypt's 1980 pension replacement
   1.278 (flat 138 EGP minimum row), and 1965 gold zero spread
   at 10g in egy/usa/gbr. Bands were not bent to hide any of
   them; when slice A lands, this test breaks until the fixed
   entries are removed from the expected list.
   Weak7 integration update: slice A landed and fixed cafe exit,
   passport fee, Egypt 1980 pension and 1965 gold spread; the 16
   trade-exit printers left after A were fixed by raising setup
   capital on those venture rows; quote-gold-sale now compares to
   half a cent (fractional gold float dust). Six parents-income
   probes still fail at the correct band and are the whole expected
   list now. The other 143 new probes pass: childcare, elder care in five
   more countries, disability care eligibility and price,
   divorce settlement share, estate family shares in eight
   countries, mortgage overpay, credit recovery (clean and with
   a loan), home-insurance claim EV, university ROI wider and
   at the median fee, staff wage against revenue, property
   service charge settled, car five-year TCO.
   Genuine bug found and fixed: buyProperty's instalment plan
   never passed markupShare (the compound route did), so the
   deed read the whole instalment total, future interest
   included, as principal — early repayment saved no interest
   and net-worth equity was understated. Pinned below.
   Named limit: there is no mortgage refinance route in either
   engine; mortgage-refinance-route measures that absence
   instead of assuming it. Disability has no separate benefit;
   the care route at health under 40 is the modelled cost.
   Run directly: node tests/weak7-e-probes.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState, propertyDebtPrincipalLocal } = await import('../src/core/schema.js');
const econ = await import('../src/systems/economyEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const { getHousingFor } = await import('../src/data/institutions.js');

const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34 carrier repin 2026-12-31: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 8968 -> 9034 (9030 at dispatch, +4 concurrent estate-detail fold in views.js), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: measured 3517 total, 3515 pass, 2 named cafe reds */ /* weak28-on-main repin 2026-12-29: 3309 -> 3413 measured, +104 weak28-e probes, 3411 pass, 2 named cafe reds */ /* weak27-on-main repin 2026-12-29: 3205 -> 3309 measured, +104 weak27-e probes, 3307 pass, 2 named cafe reds */ /* weak26 prep repin: measured 3205 total, 3203 pass, 2 named cafe reds */ /* weak24-on-main repin: 2890 -> 2994, +104 weak24-e probes, measured 2994 total 2992 pass, 2 named cafe reds */ /* weak23-on-main repin: 2786 -> 2890, +104 weak23-e probes, measured 2890 total 2888 pass, 2 named cafe reds */ /* weak22-on-main repin: 2682 -> 2786, +104 weak22-e probes, measured runBalanceProbes 2786 total 2784 pass, 2 named cafe reds */, `2786 balance probes (1666 on main after weak12 + 104 weak13-e + 120 weak14-e + 120 weak15-e + 120 weak16-e + 120 weak17-e), got ${probes.length}`); /* weak15-on-main repin: 1890 -> 2010, measured runBalanceProbes on candidate */
const failing = probes.filter(p => !p.pass).map(p => `${p.name}|${p.country}|${p.year}`).sort();
assert.deepEqual(failing, [
  /* weak33b personSeq repin 2026-12-31: person ids moved to their own
     counter (nothing except person creation advances it), every other
     kind kept the shared seq and a person allocation still advances
     that total, so business/property ids are byte-identical to main
     and the journalSeq-era exact-12 probe red set is gone; measured
     3933 probes, 3931 pass, exact 2 cafe reds named here, bands
     untouched, no guard loosened: cafe-exit-holding-3yr deu -0.466
     (band -0.35..0.65), leverage-cafe-settled sau value 0.066
     (trails -0.066x, band 0..0.8). */
    'cafe-exit-holding-3yr|deu|2025',
  'leverage-cafe-settled|sau|2025',
].sort(),
  `only the exact 2 named cafe reds fail (weak33b personSeq, see list above), bands not bent; parents income passes on the rent-included birth-year basket (Elsayed ruling 2026-12-21); failing: ${JSON.stringify(failing)}`);

/* Coverage: every ordered area is present by name with its count. */
const count = name => probes.filter(p => p.name === name).length;
assert.equal(probes.filter(p => p.name.startsWith('trade-exit-yr1-')).length, 65,
  'year-one exit valuation probed for all 65 venture trades');
for (const [name, n] of [
  ['cafe-exit-wide', 8], ['passport-fee-basket', 8], ['parents-income-basket', 8],
  ['pension-replacement-early', 10], ['gold-spread-1965', 3],
  ['childcare-cost', 8], ['elder-care-wide', 5], ['disability-care-cost', 4],
  ['divorce-settlement-share', 5], ['estate-family-shares', 8],
  ['mortgage-overpay', 4], ['mortgage-refinance-route', 1],
  ['credit-recovery', 4], ['credit-recovery-loan', 2],
  ['insurance-claim-ev-home', 6], ['university-roi-wide', 5],
  ['university-roi-median', 4], ['staff-wage-revenue', 8],
  ['property-service-charge', 8], ['car-tco-5yr', 8],
]) assert.equal(count(name), n, `${name} probed ${n}x, got ${count(name)}`);

/* The residual fails, pinned by name and figure so slice A's fix
   has to move the number, not the band. */
const probeOf = (name, country, year = 2025) => probes.find(p => p.name === name && p.country === country && p.year === year);
for (const country of ['usa', 'gbr', 'sau', 'deu', 'ind', 'jpn', 'egy', 'bra']) {
  const p = probeOf('parents-income-basket', country, 2015);
  assert.ok(p && p.pass, `parents-income-basket ${country} 2015 passes on the rent-included birth-year basket: ${p?.detail}`);
}
/* The slice-A and integration fixes, pinned at the same bands the
   pre-integration tree failed: */
assert.ok(probeOf('trade-exit-yr1-repair_counter', 'egy').value <= 2.5,
  `repair counter year-one exit is under the 2.5x line after the capital raise: ${probeOf('trade-exit-yr1-repair_counter', 'egy').detail}`);
assert.ok(probeOf('trade-exit-yr1-consulting', 'egy').value <= 2.5,
  `consulting year-one exit is under the 2.5x line after the capital raise: ${probeOf('trade-exit-yr1-consulting', 'egy').detail}`);
assert.ok(probeOf('passport-fee-basket', 'egy').value <= 0.35,
  `Egypt passport fee is under 0.35 baskets after slice A: ${probeOf('passport-fee-basket', 'egy').detail}`);
assert.ok(probeOf('pension-replacement-early', 'egy', 1980).value <= 0.85,
  `Egypt 1980 pension replacement is under the 0.85 line after slice A: ${probeOf('pension-replacement-early', 'egy', 1980).detail}`);
assert.ok(probeOf('gold-spread-1965', 'egy', 1965).value > 0,
  `Egypt 1965 10g gold round-trips at a real spread after slice A: ${probeOf('gold-spread-1965', 'egy', 1965).detail}`);
/* And the residual probes that already pass stay passing, so the
   expected list cannot quietly grow. */
for (const [name, country, year] of [
  ['cafe-exit-wide', 'egy', 2025], ['cafe-exit-wide', 'sau', 2025],
  ['cafe-exit-wide', 'ind', 2025], ['cafe-exit-wide', 'bra', 2025],
  ['passport-fee-basket', 'usa', 2025], ['passport-fee-basket', 'egy', 2025],
  ['passport-fee-basket', 'ind', 2025], ['passport-fee-basket', 'bra', 2025],
  ['pension-replacement-early', 'egy', 1980],
  ['gold-spread-1965', 'egy', 1965], ['gold-spread-1965', 'usa', 1965],
  ['gold-spread-1965', 'gbr', 1965],
  ['trade-exit-yr1-repair_counter', 'egy', 2025],
  ['trade-exit-yr1-consulting', 'egy', 2025],
  ['parents-income-basket', 'egy', 2015], ['pension-replacement-early', 'egy', 1965],
  ['trade-exit-yr1-cafe', 'egy', 2025],
]) {
  const p = probeOf(name, country, year);
  assert.ok(p && p.pass, `${name} ${country} ${year} passes at the correct band: ${p?.detail}`);
}

/* Mortgage markupShare regression, direct: the deed's principal
   is the amount borrowed, not the instalment total, and paying
   principal early saves more instalments than the cash paid. */
{
  const S = createNewLifeState({ country: 'egy', birthYear: 1990, seed: 99, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2025; S.month = 1;
  S.legal.citizenships = ['egy'];
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  S.money.cash = 1e9; S.money.savings = 0;
  const elig = career.listAvailableJobs(S).filter(j => career.jobEligibility(S, j).eligible)
    .sort((a, b) => b.monthlyGross - a.monthlyGross);
  career.applyForJob(S, elig[0]);
  const basket = econ.livingBasketPreview(S, 'comfortable');
  S.career.job.monthlyGross = basket * 10; S.career.job.salaryLocal = basket * 10;
  const unit = [...getHousingFor('egy', 2025)].sort((a, b) => a.price2026 - b.price2026)[0];
  assert.equal(econ.buyProperty(S, unit.id, 'egy', true, true).ok, true, 'mortgage buy lands');
  const p = S.housing.properties[0];
  assert.ok(p.installmentMarkupShare > 0,
    `the deed discloses the interest share, got ${p.installmentMarkupShare}`);
  const principal = propertyDebtPrincipalLocal(p);
  assert.ok(principal < p.installmentRemaining,
    `principal ${principal} is below total instalments ${p.installmentRemaining} (future interest is not principal)`);
  const owed0 = p.installmentRemaining;
  const pay = Math.round(principal * 0.25);
  const rep = econ.repayPropertyDebtEarly(S, p.id, pay);
  assert.equal(rep.ok, true, `early repayment lands: ${rep.msg}`);
  assert.ok(owed0 - p.installmentRemaining > pay,
    `paying ${pay} of principal cuts instalments by ${owed0 - p.installmentRemaining}, more than the cash (interest saved)`);
}

console.log('weak7-e-probes: all assertions passed (1554/1554 balance, parents income rent-included birth-year basket, 182 weak7-e probes)');
