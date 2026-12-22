/* Weak7 slice B: Business Start first-render performance.
   Weak6-E memoised the Start row's whole answer and cut the second
   render ~11 s -> ~0.8 s, but the first render still priced all 65
   rows the expensive way (~35-52 s measured there; 13.1 s CPU /
   14.3 s wall on this machine for the married-owner fixture below).
   Profiling that first render showed the row was paying for figures
   it never prints, four times over:
   - evaluateBusinessLaunch ends by building the shop on copies and
     settling its month in both run ways for the launch CARD; the row
     reads only the locks, the hours verdict and rev/capital, all
     settled before those quotes. Same for the press, the unit and
     district resolvers and the manager shortlist, which read
     rev/capital or the lock/capital/licence fields. They now ask
     evaluateBusinessLaunchLight, field-identical on everything they
     read (pinned below against the full evaluation).
   - launchDistrictQuote prices every street's first month with a
     press build per street for the card's street list; the row needs
     only the one door the card opens. launchDoorUnitFor resolves
     that same street/unit/rent without pricing the list (pinned
     below against the full quote).
   - the pricing memo serialised the whole save (82 KB here) for
     every one of several hundred questions in a render, and gave up
     memoising entirely whenever a venture row carried maxLevel
     Infinity - all twelve company rows, every render. A render now
     declares its save stable (it does not write to it; pinned below)
     and fingerprints it once to a content token; dry-run copies key
     on a derived token; non-finite numbers encode in the fingerprint
     instead of voiding it.
   - findVentureRow rebuilt the 65-row catalogue (regex industry and
     all) on every call inside every press; the catalogue is a
     function of the year alone and is now built once per year and
     handed out as copies.
   - the dry run pressed the launch a second time to build the steady
     month's shop, with the same options and the same carried stock
     plan as the press itself; the steady month is read off the press.
   Nothing displayed changed: renderStartScreen, the search render,
   six launch cards and three real presses (charged amount, business
   record, journal) were byte/figure-identical before and after on
   eight seeded states (egy job/2m/poor/1995/1965, usa, sau, deu)
   plus this married-owner fixture. First render here measured
   13.1 s CPU -> ~1.3 s CPU, second render ~0.8 s -> ~0.01-0.07 s.
   The remaining first-render cost is the exact dry run itself - a
   press, a first month and a steady month per row - which is what
   makes the row's figure the card's figure and the press's charge;
   deferring it would change the list's figures, so it stays.
   Timing bound below is on CPU time, generous, because wall time on
   a shared machine measures the neighbours. */
import assert from 'node:assert/strict';

globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { getHousingFor } = await import('../src/data/institutions.js');
const econ = await import('../src/systems/economyEngine.js');
const fam = await import('../src/systems/marriageFamilyEngine.js');
const biz = await import('../src/systems/businessEngine.js');
const career = await import('../src/systems/careerEducationEngine.js');
const prem = await import('../src/systems/businessPremises.js');
const bs = await import('../src/ui/businessScreens.js');
const { evaluateBusinessLaunch, evaluateBusinessLaunchLight, listAllBusinessVentures, findVentureRow } = biz;

/* The weak6-E fixture: employed married owner, Egypt 2025. */
function base(country, year, age, wealth = 'middle', seed = 77) {
  const S = createNewLifeState({ country, birthYear: year - age, seed, wealthClass: wealth });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = 6;
  S.education.stage = 'completed'; S.education.highSchoolScore = 85;
  return S;
}
const hireBest = S => {
  const elig = career.listAvailableJobs(S)
    .filter(j => career.jobEligibility(S, j).eligible)
    .sort((a, b) => b.monthlyGross - a.monthlyGross);
  if (elig.length) career.applyForJob(S, elig[0]);
};
function marriedOwner() {
  const S = base('egy', 2025, 38, 'rich', 1234);
  S.money.cash = 5e7;
  fam.introducePartnerProspect(S);
  const partner = S.people[S.relations.partnerId];
  partner.courtship = { startedAt: S.year * 12 + S.month - 12, lastTimeAt: S.year * 12 + S.month, deferrals: 0, history: [], serial: 0 };
  if (partner.rel) { partner.rel.affection = 90; partner.rel.trust = 90; }
  partner.mind = { ...(partner.mind || {}), wantsChildren: true };
  hireBest(S);
  if (S.legal.military) S.legal.military = { ...S.legal.military, status: 'completed', travelPermitted: true };
  try { econ.rentHousingUnit(S, getHousingFor('egy', 2025)[0].id); } catch (_) { /* housing is not the fixture */ }
  fam.proposeEngagement(S); S.month = 8; fam.celebrateWedding(S);
  biz.createBusiness(S, 'cafe', 'Probe Cafe');
  return S;
}
function egyFixture(cash = 2000000) {
  const S = createNewLifeState({ country: 'egy', seed: 23 });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 6; S.money.cash = cash;
  S.education.stage = 'completed';
  return S;
}
const cpuMs = (fn) => {
  const cpu = process.cpuUsage(); const t = Date.now();
  const out = fn();
  const used = process.cpuUsage(cpu);
  return { out, wall: Date.now() - t, cpu: Math.round((used.user + used.system) / 1000) };
};

/* ---- first render: fast, complete, and the save untouched ---- */
{
  const S = marriedOwner();
  const ventures = listAllBusinessVentures(S);
  assert.equal(ventures.length, 65, 'the fixture lists 65 ventures');
  ensureExtendedState(S);
  const snapshot = JSON.stringify(S);
  const first = cpuMs(() => bs.renderStartScreen(S, ventures, {}));
  assert.equal(JSON.stringify(S), snapshot, 'the Start render does not write to the save it prices');
  const rows = [...first.out.matchAll(/data-action="biz-plan" data-type="([^"]+)"/g)].map(m => m[1]);
  assert.equal(rows.length, 65, `the first render drew every row (${rows.length})`);
  assert.ok(/A shop you run · 53/.test(first.out), 'the shop fold head is drawn');
  assert.ok(/from [\d,]+ EGP/.test(first.out), 'the fold head carries its cheapest price');
  assert.ok(first.cpu < 2500, `first render CPU ${first.cpu} ms is under the generous 2500 ms bound (wall ${first.wall} ms)`);
  const second = cpuMs(() => bs.renderStartScreen(S, ventures, {}));
  assert.equal(second.out, first.out, 'the second render is byte-identical to the first');
  assert.ok(second.cpu < Math.max(250, first.cpu / 2),
    `second render is served from the memo (${second.cpu} ms CPU after ${first.cpu} ms)`);
  console.log(`weak7-b: married-owner first render ${first.wall} ms wall / ${first.cpu} ms CPU, second ${second.wall} ms wall / ${second.cpu} ms CPU`);
}

/* ---- the light evaluation is the full one on every field its
   callers read, across shop, company and tech rows ---- */
{
  const S = egyFixture();
  for (const id of ['cafe', 'retail', 'bookstore', 'law_firm', 'fruit_stall', 'roastery_chain',
    'enterprise_food', 'enterprise_clinic', 'enterprise_retail', 'tech_founder', 'software_studio', 'clinic']) {
    const bp = findVentureRow(S, id);
    const light = evaluateBusinessLaunchLight(S, bp);
    const full = evaluateBusinessLaunch(S, bp);
    for (const field of ['ok', 'capitalLocal', 'revLocal', 'premisesLicenceFeeLocal', 'premisesLicenceLabel',
      'managerWageEstimateLocal', 'selfRunFullTimeOk', 'selfRunPartTimeOk', 'ownerHoursFree'])
      assert.equal(light[field], full[field], `${id}: light ${field} is the full evaluation's`);
    assert.deepEqual(light.locks, full.locks, `${id}: light locks are the full evaluation's`);
    assert.deepEqual(light.managerWageRangeLocal, full.managerWageRangeLocal, `${id}: light manager wage range`);
    assert.equal(light.costBaseLocal, full.costBaseLocal ?? full.costLocal,
      `${id}: the base cost the press stores is the same either way`);
    assert.equal(light.monthQuote, undefined, `${id}: the light answer carries no month quote to print by mistake`);
  }
}

/* ---- the row's door is the card's door, without the street list ---- */
{
  const S = egyFixture();
  for (const id of ['cafe', 'retail', 'bookstore', 'fruit_stall', 'salon', 'gym', 'pharmacy', 'law_firm', 'ecommerce', 'bakery']) {
    const door = prem.launchDoorUnitFor(S, id, null, S.city, null);
    const quote = prem.launchDistrictQuote(S, id, door ? door.district : null, S.city, null, null);
    assert.equal(!!door, !!quote, `${id}: door and quote agree on whether a door exists`);
    if (!door) continue;
    assert.equal(door.unitId, quote.unitId, `${id}: the row opens the unit the card opens`);
    assert.equal(door.rent, quote.rent, `${id}: the row's rent is the card's rent`);
    assert.equal(door.unit && door.unit.label, quote.unit && quote.unit.label, `${id}: the row's unit is the card's unit`);
    assert.equal(door.usable, !!(quote.ok || quote.usable), `${id}: usable means what the row read off the quote`);
    assert.equal(door.district, prem.defaultLaunchStreet(S, id, S.city), `${id}: no street picked is the street the card names`);
  }
}

/* ---- row figure = card figure = what the press charges ---- */
{
  const S = egyFixture();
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
  for (const id of ['cafe', 'retail', 'bookstore', 'fruit_stall', 'enterprise_food', 'tech_founder']) {
    const bp = findVentureRow(S, id);
    const card = bs.renderLaunchScreen(S, bp, {});
    const open = ((card.match(/To open<\/span><strong>([^<]*)<\/strong>/) || [])[1] || '').trim();
    const firstMonth = ((card.match(/First month[\s\S]{0,240}?<span class="bd-row-value">([^<]*)<\/span>/) || [])[1] || '').trim();
    const row = rowOf(id);
    if (open) assert.equal(row.cost, open, `${id}: row quotes ${row.cost}, card To open is ${open}`);
    if (firstMonth && row.month)
      assert.equal(row.month.replace(/ · (part-time|manager-run)$/, ''), `${firstMonth} first month`,
        `${id}: row month is the card's first month`);
    /* quote = charge: the press, given the door and way the row
       priced, takes exactly the row's cost. */
    const facts = bs.startRowFacts(S, bp, evaluateBusinessLaunchLight(S, bp), {});
    const door = prem.launchDoorUnitFor(S, id, null, S.city, null);
    const C = structuredClone(S);
    C.money.cash = 1e12; C.career.businesses = []; C.career.business = null;
    C.career.employed = false; C.career.job = null;
    const opts = { mode: facts.way.mode, runBy: facts.way.runBy };
    if (facts.way.manager) opts.manager = facts.way.manager;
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
}

/* ---- the catalogue cache hands out copies, era-filtered ---- */
{
  const S = egyFixture();
  const list = listAllBusinessVentures(S);
  list[0].label = 'Written On';
  list[0].capitalUsd2026 = 1;
  const again = listAllBusinessVentures(S);
  assert.notEqual(again[0].label, 'Written On', 'writing on a venture row does not write on the catalogue');
  assert.notEqual(again[0].capitalUsd2026, 1, 'the catalogue figures survive a caller writing on its copy');
  const old = egyFixture(); old.year = 1965;
  assert.ok(!listAllBusinessVentures(old).some(v => v.id === 'tech_founder'), 'no tech founder in 1965');
  assert.ok(listAllBusinessVentures(S).some(v => v.id === 'tech_founder'), 'tech founder in 2026');
  assert.equal(findVentureRow(S, 'cafe').id, 'cafe', 'findVentureRow still finds the row');
  assert.equal(findVentureRow(S, 'no_such_trade'), null, 'findVentureRow still answers null for no trade');
}

console.log('weak7-b bizstart perf: pass');
