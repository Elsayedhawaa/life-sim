/* Weak-area slice D: balance probes + money sinks.
   Own test file, deliberately NOT in scripts/release-gate-files.txt
   (slice instruction: tests own, no gate, no push). Run directly:
   node tests/weak-d-money-sinks.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const econ = await import('../src/systems/economyEngine.js');
const sinks = await import('../src/systems/moneySinks.js');
const hunt = await import('../scripts/bug-hunt-lib.mjs');
const { computeMonthlyStatement } = await import('../src/ui/documents.js');

function adult(country = 'egy', year = 2025, wealth = 'rich') {
  const S = createNewLifeState({ country, birthYear: year - 35, seed: 99, wealthClass: wealth });
  ensureExtendedState(S);
  S.player.age = 35; S.year = year; S.month = 6;
  S.legal.citizenships = [country];
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  return S;
}

/* 1. A poor household with no property, business or surplus quotes
   zero on every sink — sinks never tax poverty. */
{
  const S = adult('egy', 2025, 'poor');
  S.money.cash = 500; S.money.savings = 0;
  const q = sinks.moneySinkQuote(S, { incomeMonthly: 3000, basketMonthly: 5159, available: 500 });
  assert.equal(q.total, 0, `poor household sink total is 0, got ${JSON.stringify(q.lines)}`);
}

/* 2. Rich idle household: every applicable sink fires, lines sum to
   the total, and the total is capped by available cash. */
{
  const S = adult();
  const basket = econ.livingBasketPreview(S, 'comfortable');
  S.money.cash = basket * 12 * 20; S.money.savings = basket * 12 * 10;
  S.willPlan = { charityPct: 10, primaryHeirId: null, draftedYear: 2025 };
  S.housing.properties = [{ id: 'h1', name: 'Home', country: 'egy', valueInPlayerMoney: basket * 12 * 15, nativeValue: basket * 12 * 15, conditionPct: 90 }];
  const q = sinks.moneySinkQuote(S, { incomeMonthly: basket * 6, basketMonthly: basket, available: 100000000 });
  const ids = q.lines.map(l => l.id);
  for (const id of ['maintenance', 'wealth_fees', 'family_obligations', 'charity', 'lifestyle_creep'])
    assert.ok(ids.includes(id), `rich quote includes ${id}: ${ids.join(',')}`);
  assert.equal(q.lines.reduce((n, l) => n + l.amount, 0), q.total, 'sink lines sum to sink total');
  const capped = sinks.moneySinkQuote(S, { incomeMonthly: basket * 6, basketMonthly: basket, available: 100 });
  assert.equal(capped.total, 100, 'sink total is capped by available cash, never creates debt');
  assert.ok(capped.unpaidMaintenance > 0, 'unpaid maintenance is named, not forgiven');
}

/* 3. No will percentage, no forced charity. Frugal creeps less. */
{
  const S = adult();
  const basket = econ.livingBasketPreview(S, 'comfortable');
  S.money.cash = basket * 12 * 20;
  const noWill = sinks.moneySinkQuote(S, { incomeMonthly: basket * 6, basketMonthly: basket, available: 1e9 });
  assert.ok(!noWill.lines.some(l => l.id === 'charity'), 'no charity sink without a will percentage');
  S.money.lifestyleMode = 'frugal';
  const frugal = sinks.moneySinkQuote(S, { incomeMonthly: basket * 6, basketMonthly: basket, available: 1e9 });
  const creep = q => q.lines.find(l => l.id === 'lifestyle_creep')?.amount || 0;
  assert.ok(creep(frugal) < creep(noWill), `frugal creep ${creep(frugal)} < comfortable creep ${creep(noWill)}`);
}

/* 4. Settlement integration: sink lines post to the ledger by name,
   settlement rows sum to the statement net, cash moves by the net,
   family money lands in a recipient's savings, charity totals. */
{
  const S = adult();
  const basket = econ.livingBasketPreview(S, 'comfortable');
  S.money.cash = basket * 12 * 20; S.money.savings = 0;
  S.willPlan = { charityPct: 10, primaryHeirId: null, draftedYear: 2025 };
  S.housing.properties = [{ id: 'h1', name: 'Home', country: 'egy', valueInPlayerMoney: basket * 12 * 15, nativeValue: basket * 12 * 15, conditionPct: 90 }];
  const parent = S.people[S.relations.motherId] || S.people[S.relations.fatherId];
  const parentSavingsBefore = parent?.career?.savingsLocal || 0;
  const cashBefore = S.money.cash;
  econ.settleHouseholdMonth(S);
  const sum = S.money.lastMonthSummary;
  assert.ok(sum.sinkTotal > 0, 'settlement charges money sinks');
  assert.equal(sum.moneySinks.reduce((n, l) => n + l.amount, 0), sum.sinkTotal, 'summary sink lines sum to sinkTotal');
  const ledgerNet = (S.ledger || []).filter(r => r.settlement && r.month === 6 && r.year === 2025)
    .reduce((n, r) => n + r.delta, 0);
  assert.equal(Math.round(ledgerNet), Math.round(sum.net), 'settlement ledger rows sum to statement net');
  /* weak34 fix 2027-01-01: cash also moves by the after-settlement
     ticks economyEngine runs after the summary (weak30 tenure,
     weak32 leisure, weak33 youth/retrofit, weak34-D nomad/second
     home). On this fixture exactly one such row posts: the owned
     'Home' is not the current home (housing mode 'parents'), so
     weak34-D charges its second-home standing utilities, 430 EGP
     (tax line 0 in Egypt 2025, property tax stays its own 77 EGP
     settlement line — no double charge). Pin that row exactly and
     account cash as net plus after-settlement rows, never a blind
     repin of the cash delta. */
  const afterRows = (S.ledger || []).filter(r => !r.settlement && r.month === 6 && r.year === 2025);
  assert.deepEqual(afterRows.map(r => [r.delta, r.label]),
    [[-430, 'Second-home standing costs, Home (modelled)']],
    'exactly the weak34-D second-home standing-cost row posts after settlement');
  assert.equal(Math.round(S.money.cash - cashBefore),
    Math.round(sum.net) + afterRows.reduce((n, r) => n + r.delta, 0),
    'cash moves by exactly the net plus after-settlement rows');
  for (const l of sum.moneySinks.filter(l => l.amount > 0))
    assert.ok((S.ledger || []).some(r => r.delta === -l.amount && r.label.startsWith(l.label)),
      `ledger names sink line "${l.label}"`);
  if (parent && parent.alive)
    assert.ok((parent.career.savingsLocal || 0) > parentSavingsBefore, 'family obligation lands in recipient savings');
  assert.ok((S.money.charityGivenTotal || 0) > 0, 'charitable giving is totalled');
  const st = computeMonthlyStatement(S);
  assert.equal(st.sinkTotal, sum.sinkTotal, 'statement carries the sink total');
  assert.equal(st.remainder, 0, `statement remainder is 0 with sink rows printed, got ${st.remainder}`);
}

/* 5. Unpaid maintenance becomes a backlog and wears the home down;
   next month's quote carries it. */
{
  const S = adult();
  S.money.cash = 0; S.money.savings = 0;
  S.housing.properties = [{ id: 'h1', name: 'Home', country: 'egy', valueInPlayerMoney: 1200000, nativeValue: 1200000, conditionPct: 90 }];
  econ.settleHouseholdMonth(S);
  assert.ok(S.money.maintenanceBacklogLocal > 0, `backlog recorded: ${S.money.maintenanceBacklogLocal}`);
  assert.ok(S.housing.properties[0].conditionPct <= 89, `condition falls while repairs wait: ${S.housing.properties[0].conditionPct}`);
  const q = sinks.moneySinkQuote(S, { incomeMonthly: 0, basketMonthly: 5159, available: 1e9 });
  const maint = q.lines.find(l => l.id === 'maintenance');
  assert.ok(maint.due > 1200000 * 0.008 / 12, 'next quote carries the backlog on top of the monthly reserve');
}

/* 6. Business reserve: profitable month only, less reinvestment
   already charged, into capital whose salvage is half (no printer). */
{
  const S = adult();
  const basket = econ.livingBasketPreview(S, 'comfortable');
  S.money.cash = basket * 12 * 5;
  S.career.businesses = [{ id: 'b1', name: 'Cafe', country: 'egy', capitalInvested: 360000, lastPL: { net: 50000, reinvest: 4000 } }];
  const q = sinks.moneySinkQuote(S, { incomeMonthly: 50000, basketMonthly: basket, available: 1e9 });
  const reserve = q.lines.find(l => l.id === 'business_reserve');
  assert.equal(reserve.amount, 1000, `reserve is 10% of net less reinvest already charged: ${reserve.amount}`);
  sinks.applyMoneySinkEffects(S, q);
  assert.equal(S.career.businesses[0].capitalInvested, 361000, 'reserve becomes equipment capital');
  S.career.businesses[0].lastPL = { net: -5000, reinvest: 0 };
  const losing = sinks.moneySinkQuote(S, { incomeMonthly: 0, basketMonthly: basket, available: 1e9 });
  assert.ok(!losing.lines.some(l => l.id === 'business_reserve'), 'a losing month reserves nothing');
}

/* 7. Balance probes across countries/eras: snowball, rent,
   insurance, tuition and sink-ledger all pass; business ROI is
   measured and its failures are named, not hidden. */
{
  const probes = hunt.runBalanceProbes();
  assert.equal(probes.length, 4349 /* weak37-on-main repin 2027-01-02: probes 4245 -> 4349 measured (+104 weak37-e, 4347 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9112 -> 9117, src 416 -> 424 */ /* weak36-on-main repin 2027-01-01: probes 4141 -> 4245 measured (+104 weak36-e, 4243 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9113 -> 9112, src 409 -> 416 */ /* weak35-on-main repin 2027-01-01: probes 4037 -> 4141 measured (+104 weak35-e, 4139 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9126 -> 9113, src 400 -> 409 */ /* weak34 repin 2027-01-01: probes 3933 -> 4037 measured (+104 weak34-e, 4035 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9122 -> 9126, src 393 -> 400 */ /* weak33-on-weak32 repin 2026-12-31: probes 3829 -> 3933 measured (+104 weak33-e, 3931 pass, exact 2 cafe reds), views wc -l 9127 -> 9122, src 386 -> 393 */  /* weak32-on-weak31 repin 2026-12-30: probes 3725 -> 3829 measured (+104 weak32-e, 3827 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 9034 -> 9127, src 380 -> 386 */ /* weak31-on-weak30 repin 2026-12-30: probes 3621 -> 3725 measured (+104 weak31-e, 3723 pass, exact 2 cafe reds cafe-exit-holding-3yr|deu|2025 + leverage-cafe-settled|sau|2025), views wc -l 8968 -> 9034 (9030 at dispatch, +4 concurrent estate-detail fold in views.js), src 375 -> 380 */ /* weak30-on-main repin 2026-12-30: probes 3517 -> 3621 measured (+104 weak30-e, 3619 pass, exact 2 cafe reds), views wc -l 8969 -> 8968, src 369 -> 375 */  /* weak29-on-main repin 2026-12-30: measured 3517 total, 3515 pass, 2 named cafe reds */ /* weak28-on-main repin 2026-12-29: 3309 -> 3413 measured, +104 weak28-e probes, 3411 pass, 2 named cafe reds */ /* weak27-on-main repin 2026-12-29: 3205 -> 3309 measured, +104 weak27-e probes, 3307 pass, 2 named cafe reds */ /* weak26 prep repin: measured 3205 total, 3203 pass, 2 named cafe reds */ /* weak24-on-main repin: 2890 -> 2994, +104 weak24-e probes, measured 2994 total 2992 pass, 2 named cafe reds */ /* weak23-on-main repin: 2786 -> 2890, +104 weak23-e probes, measured 2890 total 2888 pass, 2 named cafe reds */ /* weak22-on-main repin: 2682 -> 2786, +104 weak22-e probes, measured runBalanceProbes 2786 total 2784 pass, 2 named cafe reds */, `2786 balance probes (1666 on main after weak12 + 104 weak13-e + 120 weak14-e + 120 weak15-e + 120 weak16-e + 120 weak17-e), got ${probes.length}`); /* weak15-on-main repin: 1890 -> 2010, measured runBalanceProbes on candidate */
  for (const name of ['wealth-snowball', 'rent-floor', 'insurance-floor', 'tuition', 'money-sink-ledger']) {
    const rows = probes.filter(p => p.name === name);
    const failing = rows.filter(p => !p.pass);
    assert.equal(failing.length, 0, `${name} all pass; failing: ${JSON.stringify(failing)}`);
  }
  const roi = probes.filter(p => p.name === 'business-roi');
  assert.equal(roi.length, 24, 'business ROI probed in 8 countries x 3 eras');
  for (const p of roi) assert.ok(Number.isFinite(p.value), `ROI measured for ${p.country} ${p.year}`);
  const egy2025 = probes.find(p => p.name === 'wealth-snowball' && p.country === 'egy' && p.year === 2025);
  assert.ok(egy2025.value < 0, `Egypt idle rich no longer grows doing nothing: ${egy2025.value}%/yr`);
}

console.log('weak-d-money-sinks: all assertions passed');
