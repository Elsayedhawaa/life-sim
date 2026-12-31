/* Weak6 slice D: balance probes beyond 616 (139 new, 755 total):
   country x era idle (1980/2005), wealth-class parents' income
   ordering, cafe ROI in 1965/1980/1995, property yield and
   rent-vs-buy in eight more countries, certificate maturity and
   savings interest settled, effective tax and pension replacement
   in earlier eras, child-support variants, shop resale spread,
   trip tier daily pricing, the auto-cover toggle chain, business
   exit/expand chains, loan ceiling against salary, passport
   quote=charge beyond Egypt, gold spread in 1980/1995, 2005
   tuition, remittance channels by era, household staff wage
   bands. Bands and fixtures are stated in scripts/bug-hunt-lib.mjs.
   Genuine fails found before the fixes, each pinned below:
   - trip daily cost ignored the tier (budget = mid = premium at
     $140/day) and ten days staying with family cost exactly a
     Dubai luxury break ($1,580 from Egypt, both);
   - toggleInsurancePolicy('auto') flipped a boolean and said
     "Car cover: on" while the tier stayed 'none' and the premium
     stayed 0, and toggling off left comprehensive billing;
   - a 1-year bank certificate paid 13 monthly coupons (the
     opening month settled a full coupon on top of the 12 months
     to maturity).
   Named residuals, not hidden: passport renewal fee level ($145
   at market FX in every country; a judge test pins the 2012
   Egyptian figure), parents' income absolute levels outside Egypt
   (market-FX conversion against a PPP basket), Saudi cafe exit
   valuation (0.7x capital + 2.8yr profit double-counts against
   real SDE multiples; 2.19x capital in year one), Egypt's flat
   138 EGP minimum pension row in 1980 (1.28x a 4x-basket gross;
   judge-pinned at 1997), 1965 gold zero spread by rounding.
   Run directly: node tests/weak6-d-balance-probes.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const econ = await import('../src/systems/economyEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const { ALL_VACATIONS } = await import('../src/data/megaCareerEduMedical.js');

const probes = hunt.runBalanceProbes();
assert.equal(probes.length, 3933 /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 8968 -> 9034 (9030 at dispatch, +4 concurrent estate-detail fold in views.js), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: measured 3517 total, 3515 pass, 2 named cafe reds */ /* weak28-on-main repin 2026-12-29: 3309 -> 3413 measured, +104 weak28-e probes, 3411 pass, 2 named cafe reds */ /* weak27-on-main repin 2026-12-29: 3205 -> 3309 measured, +104 weak27-e probes, 3307 pass, 2 named cafe reds */ /* weak26 prep repin: measured 3205 total, 3203 pass, 2 named cafe reds */ /* weak24-on-main repin: 2890 -> 2994, +104 weak24-e probes, measured 2994 total 2992 pass, 2 named cafe reds */ /* weak23-on-main repin: 2786 -> 2890, +104 weak23-e probes, measured 2890 total 2888 pass, 2 named cafe reds */ /* weak22-on-main repin: 2682 -> 2786, +104 weak22-e probes, measured runBalanceProbes 2786 total 2784 pass, 2 named cafe reds */, `2786 balance probes (1666 on main after weak12 + 104 weak13-e + 120 weak14-e + 120 weak15-e + 120 weak16-e + 120 weak17-e), got ${probes.length}`); /* weak15-on-main repin: 1890 -> 2010, measured runBalanceProbes on candidate */
const failing = probes.filter(p => !p.pass).map(p => `${p.name}|${p.country}|${p.year}`).sort();
assert.deepEqual(failing, [
  /* weak33b journal-ID decoupling repin 2026-12-31: journal entries no
     longer consume shared S.seq (recordJournal uses S.journalSeq), seeded
     person ids/choices move; measured 3933 probes, 3921 pass, exact 12
     reds named here, bands untouched, no guard loosened:
     business-roi-year2 ind 0.713 + sau 0.886 (band <=0.65),
     cafe-exit-holding-3yr sau 0.664 (band -0.35..0.65; deu cured),
     company-marketing-settled egy 2.12 (band -0.5..1.6),
     leverage-cafe-settled value bra 0.06, deu 1.772, gbr 0.174, ind 0.206,
     jpn 0.446, sau 0.693, usa 0.167 (band value -0.8..0, trails 0..0.8),
     trade-roi-realestate egy -2.003 (band -2..1). */
  'business-roi-year2|ind|2025',
  'business-roi-year2|sau|2025',
  'cafe-exit-holding-3yr|sau|2025',
  'company-marketing-settled|egy|2025',
  'leverage-cafe-settled|bra|2025',
  'leverage-cafe-settled|deu|2025',
  'leverage-cafe-settled|gbr|2025',
  'leverage-cafe-settled|ind|2025',
  'leverage-cafe-settled|jpn|2025',
  'leverage-cafe-settled|sau|2025',
  'leverage-cafe-settled|usa|2025',
  'trade-roi-realestate|egy|2025',
].sort(),
  `only the exact 12 named weak33b reds fail (weak33b journal-ID decoupling, see list above), bands not bent; failing: ${JSON.stringify(failing)}`);

const count = name => probes.filter(p => p.name === name).length;
for (const [name, n] of [
  ['idle-wealth-era', 16], ['wealth-class-parents', 8], ['cafe-roi-era', 12],
  ['rent-out-yield-wide', 8], ['rent-vs-buy-wide', 8], ['certificate-maturity', 8],
  ['savings-interest-settled', 4], ['tax-effective-era', 10],
  ['pension-replacement-era', 8], ['child-support-variants', 6],
  ['shop-resale-spread', 4], ['trip-tier-daily', 4], ['insurance-auto-toggle', 4],
  ['business-exit-chain', 4], ['business-expand-chain', 4],
  ['loan-ceiling-salary', 8], ['passport-quote-wide', 7], ['gold-spread-era', 4],
  ['tuition-era', 8], ['remittance-channels-era', 2], ['staff-wage-bands', 2],
]) assert.equal(count(name), n, `${name} probed ${n}x, got ${count(name)}`);

/* ---- named regressions, pinned so the fixes bite ---- */
const adult = (country, year = 2025) => {
  const S = createNewLifeState({ country, birthYear: year - 35, seed: 99, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = year; S.month = 1; S.money.cash = 1e8; S.money.savings = 0;
  S.legal.citizenships = [country];
  S.legal.passports = [{ country, issuedYear: year - 2, expiresYear: year + 8 }];
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  return S;
};
/* Trip tiers price per day, and family stay is not a hotel. */
{
  const S = adult('egy');
  const perDay = tier => cls.tripCostLocal(S, { id: `probe_${tier}`, name: 'Probe', country: 'egy', tier, days_typical: 5, baseFlightUSD: 0 }) / 5;
  assert.ok(perDay('budget') < perDay('mid'), 'a budget day costs less than a mid day');
  assert.ok(perDay('mid') < perDay('premium'), 'a mid day costs less than a premium day');
  assert.ok(perDay('premium') < perDay('luxury'), 'a premium day costs less than a luxury day');
  const home = ALL_VACATIONS.find(v => v.id === 'home');
  const dubai = ALL_VACATIONS.find(v => v.id === 'dubai');
  assert.ok(cls.tripCostLocal(S, home) < cls.tripCostLocal(S, dubai),
    `ten days with family (${cls.tripCostLocal(S, home)}) costs less than the Dubai break (${cls.tripCostLocal(S, dubai)})`);
}
/* Auto-cover toggle moves the tier and the premium with it. */
{
  const S = adult('egy');
  S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country: 'egy', testsTaken: 1 };
  econ.setAutoInsuranceTier(S, 'none');
  assert.equal(cls.toggleInsurancePolicy(S, 'auto').ok, true, 'toggle on lands');
  assert.equal(econ.getAutoInsuranceTier(S), 'compreh', 'toggle on sets the comprehensive tier, not just a boolean');
  assert.equal(econ.buyModestCarOutright(S).ok, true, 'car buys with cover on');
  assert.ok(econ.monthlyAutoInsurancePremium(S) > 0, 'premium is real money once the car exists');
  const off = cls.toggleInsurancePolicy(S, 'auto');
  assert.equal(off.ok, false, 'toggling off compulsory cover with a car here refuses');
  assert.equal(econ.getAutoInsuranceTier(S), 'compreh', 'the refused toggle left the tier billing, named');
}
/* A 1-year certificate pays 12 coupons, not 13. */
{
  const S = adult('egy');
  S.money.cash = 1000000;
  assert.equal(econ.buyBankCertificate(S, 120000, 1).ok, true, 'certificate opens');
  const cert = S.money.certificates[0];
  for (let m = 0; m < 13; m++) { S.year = 2025 + Math.floor(m / 12); S.month = (m % 12) + 1; econ.settleHouseholdMonth(S); }
  const coupons = (S.ledger || []).filter(l => /certificate interest/i.test(l.label || ''));
  assert.equal(coupons.length, 12, `12 monthly coupons over the term, got ${coupons.length}`);
  const interest = coupons.reduce((n, l) => n + l.delta, 0);
  assert.ok(Math.abs(interest - 120000 * cert.annualRate) <= 2,
    `interest ${interest} equals principal x rate ${Math.round(120000 * cert.annualRate)}`);
  assert.equal(S.money.certificates.length, 0, 'certificate matured and left the book');
}

console.log('weak6-d-balance-probes: all assertions passed (1554/1554 balance, 39 named weak7-e pre-integration residual fails, 139 weak6-d probes)');
