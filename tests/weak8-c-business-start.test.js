/* Weak8 slice C: Business Start first render under 500 ms, exactness
   kept, and the repair counter's capital checked against the weak7
   valuation.
   The first render priced every row the expensive way three times
   over: a serve-probe press and a plan press before the press itself
   (for trades whose press measures its own shelf inside
   createBusiness, and for trades with no stock plan at any size),
   a steady month for rows that never print it (locked rows print
   their lock, company rows print no month), and variance-cause
   replays inside serve-probe settles that read only the units.
   All three are gone where they cannot move a printed figure; the
   gym and software studio keep the probe because their press does
   not measure and the measured monthUnits sizes their shelf.
   Measured on this machine, Egypt 2026 fixture below (65 rows):
   first render 812-860 ms -> 461-506 ms wall, second render ~6 ms;
   USA rich 376-412 -> 260-285, Saudi 364 -> 233-257, Germany poor
   337-352 -> 180-229. Start HTML byte-identical on seven states
   (egy 2m/50m/1965, usa, sau, deu, ind); launch cards identical
   except data-stock-month, which now carries 0 where the probe no
   longer runs - the button's press measures its own shelf exactly
   as the quote press did, so quote = charge is unchanged (pinned
   below). A locked or company row's facts.steady is null now.
   Repair counter: weak7 raised capital 1,500 -> 4,000 USD 2026.
   On the balance-probe fixture (Egypt 2025) that is a 204,215 EGP
   launch charge, immediate sale 95,433 (0.467x, the 0.5x capital
   floor on 190,865 capital invested), year-one household net
   35,638 + SDE sale 447,984 (2.4x annual net) = 2.368x launch
   cash - under the 2.5x printer line, in line with the other
   fifteen trades weak7 repriced to 2.33-2.40x, and not dead:
   the counter clears money from month one. No capital change.
   Named residual: the same fixture in Saudi/ USA/ India reads
   4.29x / 2.94x / 2.94x because the kiosk's fallback rent there
   is a national-average figure far under the counter's takings;
   that is the premises rent model, not this row's capital, and
   raising the capital to fit Saudi would price the Egypt bottom
   rung out of a salary's reach. */
import assert from 'node:assert/strict';

globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const econ = await import('../src/systems/economyEngine.js');
const biz = await import('../src/systems/businessEngine.js');
const prem = await import('../src/systems/businessPremises.js');
const bs = await import('../src/ui/businessScreens.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { listAllBusinessVentures, findVentureRow, evaluateBusinessLaunchLight } = biz;

function fixture(country, cash, seed = 23, year = 2026, age = 30, wealth) {
  const S = createNewLifeState({ country, seed, ...(wealth ? { wealthClass: wealth } : {}) });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = 6; S.money.cash = cash;
  S.education.stage = 'completed';
  return S;
}

/* ---- first render: complete, memoised second render, loose ceiling ---- */
{
  const S = fixture('egy', 2000000);
  const ventures = listAllBusinessVentures(S);
  assert.equal(ventures.length, 65, 'the Egypt fixture lists 65 ventures');
  ensureExtendedState(S);
  const snapshot = JSON.stringify(S);
  const t0 = performance.now();
  const first = bs.renderStartScreen(S, ventures, {});
  const firstMs = performance.now() - t0;
  assert.equal(JSON.stringify(S), snapshot, 'the Start render does not write to the save it prices');
  const rows = [...first.matchAll(/data-action="biz-plan" data-type="([^"]+)"/g)].map(m => m[1]);
  assert.equal(rows.length, 65, `the first render drew every row (${rows.length})`);
  assert.ok(/A shop you run · 53/.test(first), 'the shop fold head is drawn');
  assert.ok(/Loses money as it opens/.test(first), 'the steady-month note still prints where it printed');
  /* Generous ceiling: the measured first render is ~0.5 s here and
     the second is memoised; the bound catches a return to pricing
     every row several presses over, not a slow neighbour. */
  assert.ok(firstMs < 2500, `first render ${Math.round(firstMs)} ms is under the generous 2500 ms bound`);
  const t1 = performance.now();
  const second = bs.renderStartScreen(S, ventures, {});
  const secondMs = performance.now() - t1;
  assert.equal(second, first, 'the second render is byte-identical to the first');
  assert.ok(secondMs < Math.max(250, firstMs / 2),
    `second render is served from the memo (${Math.round(secondMs)} ms after ${Math.round(firstMs)} ms)`);
  console.log(`weak8-c: egypt first render ${Math.round(firstMs)} ms, second ${Math.round(secondMs)} ms`);
}

/* ---- the steady month is settled only where the row prints it ---- */
{
  const S = fixture('egy', 2000000);
  let steadyRows = 0, lockedRows = 0, companyRows = 0;
  for (const bp of listAllBusinessVentures(S)) {
    const ev = evaluateBusinessLaunchLight(S, bp);
    const facts = bs.startRowFacts(S, bp, ev, {});
    const company = bp.id.startsWith('enterprise_') || bp.id === 'tech_founder';
    if (company) { companyRows++; assert.equal(facts.steady, null, `${bp.id}: a company row settles no steady month it never prints`); }
    else if (!ev.ok) { lockedRows++; assert.equal(facts.steady, null, `${bp.id}: a locked row settles no steady month it never prints`); }
    else if (facts.steady) steadyRows++;
    assert.ok(facts.cost > 0, `${bp.id}: every row still prices its cost`);
    if (!company && ev.ok) assert.ok(facts.first && Number.isFinite(facts.first.net), `${bp.id}: every openable shop row still prices its first month`);
  }
  assert.equal(companyRows, 12, 'twelve company rows');
  assert.ok(lockedRows >= 20, `locked rows are the majority of the saving (${lockedRows})`);
  assert.ok(steadyRows >= 10, `unlocked shop rows still settle the steady month the note reads (${steadyRows})`);
}

/* ---- row figure = card figure = what the press charges, across
   a footfall trade (press measures its own shelf), a catalogue
   trade that keeps the probe (gym), the bottom rung and a company ---- */
{
  const S = fixture('egy', 2000000);
  const html = bs.renderStartScreen(S, listAllBusinessVentures(S), {});
  const rowOf = (id) => {
    const m = html.match(new RegExp(`data-type="${id}">([\\s\\S]*?)</button>`));
    assert.ok(m, `${id}: row drawn`);
    const fig = (m[1].match(/<span class="bd-start-fig">([\s\S]*?)<\/span>/) || [])[1] || '';
    return {
      cost: ((fig.match(/<strong>([^<]*)<\/strong>/) || [])[1] || '').trim(),
      month: ((fig.match(/<small>([^<]*)<\/small>/) || [])[1] || '').trim()
    };
  };
  for (const id of ['cafe', 'gym', 'repair_counter', 'enterprise_food']) {
    const bp = findVentureRow(S, id);
    const card = bs.renderLaunchScreen(S, bp, {});
    const open = ((card.match(/To open<\/span><strong>([^<]*)<\/strong>/) || [])[1] || '').trim();
    const firstMonth = ((card.match(/First month[\s\S]{0,240}?<span class="bd-row-value">([^<]*)<\/span>/) || [])[1] || '').trim();
    const row = rowOf(id);
    if (open) assert.equal(row.cost, open, `${id}: row quotes ${row.cost}, card To open is ${open}`);
    if (firstMonth && row.month)
      assert.equal(row.month.replace(/ · (part-time|manager-run)$/, ''), `${firstMonth} first month`,
        `${id}: row month is the card's first month`);
    const facts = bs.startRowFacts(S, bp, evaluateBusinessLaunchLight(S, bp), {});
    const door = prem.launchDoorUnitFor(S, id, null, S.city, null);
    const C = structuredClone(S);
    C.money.cash = 1e12; C.career.businesses = []; C.career.business = null;
    C.career.employed = false; C.career.job = null;
    const opts = { mode: facts.way.mode, runBy: facts.way.runBy };
    if (facts.way.manager) opts.manager = facts.way.manager;
    /* the press the button makes carries the card's stockMonthUnits:
       for the gym that figure sizes the shelf the row quoted, for
       the cafe it is 0 now and the press measures its own shelf -
       either way the charge is the row's figure */
    const stockMonth = Number((card.match(/data-stock-month="([^"]*)"/) || [])[1]) || 0;
    if (stockMonth > 0) opts.stockMonthUnits = stockMonth;
    if (door && door.usable && !id.startsWith('enterprise_') && id !== 'tech_founder') {
      opts.district = door.district; opts.unitId = door.unitId;
      opts.unitLabel = door.unit && door.unit.label; opts.unitRent = door.rent;
      opts.rentUpfrontLocal = door.rent; opts.unitCondition = 90;
    }
    const cash0 = C.money.cash;
    const made = biz.createBusiness(C, id, 'Probe', opts);
    assert.equal(made.ok, true, `${id}: the press opens (${made.msg || ''})`);
    assert.equal(cash0 - C.money.cash, facts.cost,
      `${id}: the press charges ${cash0 - C.money.cash}, the row quoted ${facts.cost}`);
  }
  /* the shelf the card reports is the shelf the press bought */
  const preview = bs.launchPreviewMonth(S, 'cafe', null, { mode: 'full_time', runBy: 'self' });
  assert.ok(preview && preview.plan && preview.plan.ok && preview.plan.units > 0,
    'the cafe card still reports a real opening shelf plan');
  const gymPreview = bs.launchPreviewMonth(S, 'gym', null, { mode: 'full_time', runBy: 'self' });
  assert.ok(gymPreview && gymPreview.monthUnits > 0,
    'the gym keeps its serve probe: its press does not measure, so monthUnits still sizes the shelf');
}

/* ---- a probe settle that skips the variance lines settles the
   same month on every figure it reads ---- */
{
  const S = fixture('egy', 50000000, 99);
  const made = biz.createBusiness(S, 'cafe', 'Probe Cafe');
  assert.equal(made.ok, true, 'cafe opens for the variance probe');
  const settle = (skip) => {
    const C = structuredClone(S);
    C.month = 7;
    const b = C.career.businesses[0];
    b.rngLock = 1;
    return computeBusinessMonthFull(C, b, skip ? { skipVarianceLines: true } : {});
  };
  const full = settle(false);
  const probe = settle(true);
  for (const field of ['revenue', 'costs', 'net', 'wages', 'rent'])
    assert.equal(Math.round(probe[field]), Math.round(full[field]),
      `skipVarianceLines ${field}: probe ${probe[field]}, full ${full[field]}`);
  const units = pl => (pl.items || []).reduce((a, x) => a + (Number(x.units) || 0), 0);
  assert.equal(units(probe), units(full), 'the serve probe reads the same units either way');
  assert.equal(probe.varianceLines, undefined, 'the probe carries no variance annotation it would discard');
}

/* ---- repair counter: capital vs net, ROI and exit under the
   weak7 valuation (0.5x capital floor, 2.4x annual net) ---- */
{
  const S = createNewLifeState({ country: 'egy', birthYear: 2025 - 35, seed: 99, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2025; S.month = 1;
  S.legal.citizenships = ['egy'];
  S.legal.passports = [{ country: 'egy', issuedYear: 2023, expiresYear: 2033, renewals: 1 }];
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  const bp = findVentureRow(S, 'repair_counter');
  assert.equal(bp.capitalUsd2026, 4000, 'the bottom rung stands at the weak7 capital, 4,000 USD 2026');
  const { BUSINESS_TYPES } = await import('../src/data/institutions.js');
  const others = BUSINESS_TYPES.filter(b => b.id !== 'repair_counter' && Number(b.capitalUsd2026) > 0);
  assert.ok(bp.capitalUsd2026 < Math.min(...others.map(b => Number(b.capitalUsd2026))),
    'and is still below every other priced entry in its catalogue');
  const ev = biz.evaluateBusinessLaunch(S, bp);
  S.money.cash = Math.max(econ.livingBasketPreview(S, 'comfortable') * 12 * 30, (ev.capitalLocal || 0) * 4);
  S.money.savings = 0;
  const c0 = S.money.cash;
  const made = biz.createBusiness(S, 'repair_counter', 'Balance Probe Trade');
  assert.equal(made.ok, true, `the counter launches (${made.msg || ''})`);
  const capital = c0 - S.money.cash;
  const imm = structuredClone(S);
  const ci = imm.money.cash;
  const ri = biz.sellBusiness(imm, imm.career.businesses[0].id);
  assert.equal(ri.ok, true, 'an immediate sale is possible');
  const immRatio = (imm.money.cash - ci) / capital;
  assert.ok(immRatio <= 0.85, `immediate sale ${immRatio.toFixed(3)}x launch cash is under the 0.85 printer line`);
  assert.ok(immRatio > 0.35, `immediate sale ${immRatio.toFixed(3)}x is the 0.5x capital floor, not a wipeout`);
  let net = 0;
  for (let i = 0; i < 12; i++) { S.month = i + 1; econ.settleHouseholdMonth(S); net += S.money.lastMonthSummary?.net || 0; }
  const alive = S.career.businesses[0];
  assert.ok(alive, 'the counter is still trading after a year - not dead');
  const c1 = S.money.cash;
  const rs = biz.sellBusiness(S, alive.id);
  assert.equal(rs.ok, true, 'the year-one sale goes through');
  const proceeds = S.money.cash - c1;
  const total = (net + proceeds) / capital;
  assert.ok(net > 0, `year-one household net ${Math.round(net)} is positive`);
  assert.ok(proceeds > 0.5 * capital, 'the year-one sale beats the 0.5x capital floor: the SDE line, not salvage');
  assert.ok(total <= 2.5, `year-one net + sale ${total.toFixed(3)}x launch cash is under the 2.5x printer line`);
  assert.ok(total >= 1.5, `year-one net + sale ${total.toFixed(3)}x is a living bottom rung, not a dead one`);
  console.log(`weak8-c: repair_counter launch ${Math.round(capital)} EGP, immediate ${immRatio.toFixed(3)}x, ` +
    `year-one net ${Math.round(net)} + sale ${Math.round(proceeds)} = ${total.toFixed(3)}x`);
}

console.log('weak8-c business start: pass');
