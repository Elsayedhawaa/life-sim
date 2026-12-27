/* Weak19-A: company-group / multi-business operating depth.
   Measured before the fix (Egypt 2026, seed 771 fixtures below):
   - Sell-more and product launches were dead money on catalogue shops:
     cafe paid 37,110 and settled identical takings for three months;
     salon, gym, bookstore, bakery and fruit stall the same, and
     equipment saved nothing on any type measured. A zero-takings month
     priced every upgrade at 0 and a negative monthlyRev paid the
     player 1,000 to rebrand.
   - Opening abroad had no screen at all, its quote left the seeded
     team's 638,137 a month out of the monthly bill, and repairs
     double-converted the rent: 1,703,122 a month on 305,055 of rent,
     net about -2,350,000 a month against quote sales of 3,813,189.
     A UAE subsidiary could be quoted in 1965.
   - Consolidating sites crashed when a site record was gone and went
     NaN with no retainedEarnings; restock crashed on old-save shapes;
     co-owner percentages past the room paid external -1,400 on a
     1,000 residual; a half-capacity two-month contract took the whole
     month and delivered in one, and a never-delivered order owed no
     penalty ever; training a skill-100 employee charged 1,500 for +0;
     six recipe taps in a month thinned milk by 74%; branch floor
     space counted people who were not there; rivals/risk state from
     before the cut kept charging with no exit. */
import assert from 'node:assert/strict';

globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const imp = await import('../src/systems/businessImprovements.js');
const prod = await import('../src/systems/businessProducts.js');
const intl = await import('../src/systems/businessInternational.js');
const grp = await import('../src/systems/companyGroup.js');
const restock = await import('../src/systems/companyRestock.js');
const liab = await import('../src/systems/companyLiability.js');
const contracts = await import('../src/systems/companyContracts.js');
const hire = await import('../src/systems/companyHiring.js');
const rec = await import('../src/systems/companyRecipes.js');
const space = await import('../src/systems/companySpace.js');
const comp = await import('../src/systems/companyCompetition.js');
const compl = await import('../src/systems/companyCompliance.js');
const { businessCostTotal } = await import('../src/systems/businessCostLines.js');

function setup(type = 'cafe', seed = 771) {
  const s = createNewLifeState({ country: 'egy', seed }); ensureExtendedState(s);
  s.year = 2026; s.month = 3; s.player.age = 35; s.money.cash = 5e7; s.city = 'Alexandria';
  createBusiness(s, type, 'Test ' + type, { unitId: 'comm_shop', unitLabel: 'Small shop' });
  return { s, biz: s.career.businesses.find(b => b.typeId === type) };
}
function settledDelta(type, act) {
  const a = setup(type), b = setup(type);
  for (let m = 4; m <= 5; m++) { a.s.month = m; b.s.month = m; computeBusinessMonthFull(a.s, a.biz); computeBusinessMonthFull(b.s, b.biz); }
  const cash = b.s.money.cash; act(b);
  let dRev = 0, dNet = 0;
  for (let m = 6; m <= 8; m++) {
    a.s.month = m; b.s.month = m;
    const pa = computeBusinessMonthFull(a.s, a.biz), pb = computeBusinessMonthFull(b.s, b.biz);
    assert.equal(pb.revenue - pb.costs, pb.profit, `${type} month ${m}: revenue minus costs is profit after the upgrade.`);
    assert.equal(businessCostTotal(pb), pb.costs, `${type} month ${m}: the cost rows still sum to the month after the upgrade.`);
    dRev += pb.revenue - pa.revenue; dNet += pb.net - pa.net;
  }
  return { charged: cash - b.s.money.cash, dRev, dNet };
}

/* 1. Paid upgrades and launches move the settled month. */
for (const type of ['cafe', 'salon', 'bakery', 'gym', 'bookstore']) {
  const sell = settledDelta(type, ({ s, biz }) => imp.improveBusiness(s, biz, 'catalog'));
  assert.ok(sell.charged > 0 && sell.dRev > 0, `${type}: sell-more charged ${sell.charged} and settled takings rose ${sell.dRev} over three months, not zero.`);
  const equip = settledDelta(type, ({ s, biz }) => imp.improveBusiness(s, biz, 'equipment'));
  assert.ok(equip.charged > 0 && equip.dNet > 0, `${type}: equipment charged ${equip.charged} and settled net rose ${equip.dNet} over three months, not zero.`);
  const launch = settledDelta(type, ({ s, biz }) => { biz.staff = biz.staff.map(e => ({ ...e, skill: 80 })); prod.launchBusinessProduct(s, biz, 'launch_0'); });
  assert.ok(launch.charged > 0 && launch.dRev > 0, `${type}: a launched line charged ${launch.charged} and settled takings rose ${launch.dRev} over three months, not zero.`);
}
{
  const opts = prod.productLaunchOptions({ typeId: 'cafe' });
  assert.equal(opts.map(o => `${o.demandShare}/${o.costShare}`).join(' '), '0.04/0.02 0.06/0.04 0.09/0.07',
    'The three launch sizes carry three different sell and running-cost trades, not one choice with three names.');
}

/* 2. No free or paid-to-upgrade quote. */
{
  const { s, biz } = setup();
  biz.monthlyRev = 0; biz.lastPL = null;
  const cash = s.money.cash;
  assert.equal(imp.improveBusiness(s, biz, 'catalog').ok, false, 'A shop with no trading month cannot buy sell-more for nothing.');
  assert.equal(s.money.cash, cash, 'The refused upgrade took no cash.');
  biz.monthlyRev = -5000;
  assert.equal(imp.improvementQuote(biz, 'rebrand'), 0, 'A negative takings field prices the upgrade at zero, never below it.');
  assert.equal(imp.improveBusiness(s, biz, 'rebrand').ok, false, 'A negative takings field cannot pay the player to rebrand.');
  assert.equal(s.money.cash, cash, 'The refused rebrand took no cash and paid none.');
  biz.lastPL = { revenue: 80000 };
  assert.equal(imp.improvementQuote(biz, 'catalog'), 40000, 'A quiet month still prices sell-more from the last settled month of 80,000.');
}

/* 3. Abroad: honest quote, era gate, one country a year, settled loss
      is the modelled kind, not the double-converted kind. */
{
  const S = createNewLifeState({ country: 'egy', seed: 93 }); ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 35; S.money.cash = 1e9;
  const b = { id: 'parent', typeId: 'cafe', name: 'Local Coffee', country: 'egy', figuresCurrency: 'egy', city: 'Alexandria', level: 3, monthlyRev: 500000, monthlyCost: 200000, capitalInvested: 2e6, totalCapitalIn: 2e6, staff: [{ id: 'emp', name: 'Worker', role: 'barista', skill: 75, wageLocal: 8000, morale: 75 }], history: Array.from({ length: 6 }, (_, i) => ({ net: 1000, year: 2026, month: i + 1 })), manager: { name: 'Director', wage: 15000, skill: 70, loyalty: 70 }, premises: { kind: 'owned', monthlyRentLocal: 0, conditionPct: 90 }, foundedYear: 2020, foundedMonth: 1 };
  S.career.businesses = [b]; S.career.business = b;
  const q = intl.internationalQuote(S, b, 'usa');
  assert.equal(q.monthlyFixed, q.rent + q.managerWage + q.staffWages + q.other,
    'The monthly bill abroad includes rent, director, team and other costs, each once.');
  assert.ok(q.staffWages > 0 && q.modelledResult < 0,
    `The quote shows the team wage bill of ${q.staffWages} and a modelled first-year loss of ${q.modelledResult}, labelled modelled.`);
  S.year = 1965;
  assert.equal(intl.internationalQuote(S, b, 'uae'), null, 'No UAE subsidiary is quoted in 1965, before the country exists.');
  S.year = 2026;
  const html = intl.renderInternational(S, b);
  assert.ok(html.includes('data-action="biz-international"') && html.includes('Modelled first-year takings'),
    'The growth screen offers the opening with its modelled figures named as modelled.');
  const cash = S.money.cash, r = intl.openInternationalBusiness(S, b, 'usa');
  assert.ok(r.ok, 'The USA opening succeeds for a ready parent: ' + r.msg);
  assert.equal(cash - S.money.cash, q.total, 'The opening charges exactly the quoted total.');
  let net = 0;
  for (let m = 1; m <= 6; m++) { S.month = m; net += computeBusinessMonthFull(S, r.biz).net; }
  assert.ok(net > -6000000, `Six settled months abroad net ${net}, not the double-converted -14,006,779.`);
  S.month = 7;
  assert.equal(intl.openInternationalBusiness(S, b, 'gbr').ok, false,
    'A second new country in the same year is refused; the last opening needs a year of management.');
}

/* 4. Group consolidation survives old-save shapes and runs once. */
{
  const S = { year: 2026, month: 3 };
  const b = { name: 'P', enterprise: { reserve: 0, investorShare: 0 } };
  const pl = { revenue: 0, costs: 100, profit: -100, tax: 0, net: -100, fundingUsed: 100, other: 100, lines: [] };
  const out = grp.consolidateSites(S, b, pl, [{ siteId: 'gone', name: 'Gone', revenue: 1000, costs: 0, profit: 1000, tax: 0, net: 1000, fundingUsed: 0, other: 0, lines: [] }], () => ({ tax: 0, label: 't' }));
  assert.equal(out.net, 900, 'A group month with a missing site record still settles to net 900 instead of crashing.');
  assert.ok(Number.isFinite(b.retainedEarnings), 'Retained earnings stay a number when the parent had none recorded.');
  const again = grp.consolidateSites(S, b, out, [{ siteId: 'gone', name: 'Gone', revenue: 1000, costs: 0, profit: 1000, tax: 0, net: 1000, fundingUsed: 0, other: 0, lines: [] }], () => ({ tax: 0, label: 't' }));
  assert.equal(again.net, 900, 'Consolidating the same month twice does not add the sites a second time.');
}

/* 5. Restock, liability, space old-save and arithmetic guards. */
{
  assert.deepEqual(restock.tickRestock({ year: 2026, month: 3 }, { inputs: { inputs: { a: { id: 'a', quantity: 0, autoTarget: 1 } } }, enterprise: { reserve: 1000 } }, 1), [],
    'Restock with no catalogue orders nothing instead of crashing the month.');
  assert.equal(restock.restockPlanQuantity({}, 'milk'), 0, 'A restock plan with no books is zero, not a crash.');
  const w = liab.exitWaterfall({ equityOwned: 80, debtLocal: 0, familyCoOwners: [{ equityPercent: 80 }], divorceCoOwners: [{ equityPercent: 80 }] }, 800);
  assert.equal(w.proceeds + w.others.reduce((n, c) => n + c.amount, 0) + w.external, w.residual,
    'Exit proceeds, co-owner shares and the external share sum to the residual, never past it.');
  assert.ok(w.external >= 0, 'The external share of an exit is never negative money.');
  const plan = space.spacePlan({ id: 'x', enterprise: { sector: 'food', office: 0 }, staff: [{ id: 1 }], manager: {}, growth: { locations: [{ site: { staff: [{}, {}, {}], manager: {} } }] }, history: [] });
  assert.equal(plan.people, 6, 'Branch floor space counts the split site team by hours and the manager, not the owner as well: 6 people, not 3.'); /* weak21-on-main: space by hours, manager-run site owner not double-counted */
  const html = space.renderSpace({}, { id: 'x', enterprise: { sector: 'food', office: 0 }, staff: [], manager: null, growth: { locations: [{}] }, history: [] }, 'overview');
  assert.ok(html.includes('1 extra location') && !html.includes('1 extra locations') && !html.includes('1 people'),
    'The space panel uses singular counts: 1 extra location, never 1 locations or 1 people.');
}

/* 6. Contracts take their share of each month and late means paid. */
{
  const s = createNewLifeState({ country: 'usa', seed: 90 }); ensureExtendedState(s);
  s.year = 2026; s.month = 1; s.money.cash = 10000;
  const b = { id: 'contracts', name: 'ServiceCo', country: 'usa', figuresCurrency: 'usa', typeId: 'kiosk', staff: [], capitalInvested: 1000, equityOwned: 100, enterprise: { capacity: 100, sector: 'education' }, catalog: { items: [{ id: 'item_0', name: 'Delivery', price: 100, input: 10, load: 2, cycle: 2, active: true, stock: 0, stockValue: 0 }] } };
  s.career.businesses = [b];
  assert.ok(contracts.contractAction(s, b, 'accept', 'item_0', .5).ok, 'A half-capacity contract is accepted.');
  s.month = 2;
  const first = contracts.settleContracts(s, b, 100, 1);
  assert.equal(first.capacityUsed, 50, 'A half-capacity two-month order uses 50 of 100 capacity in its first month, not all of it.');
  assert.equal(b.contracts.orders[0].status, 'working', 'The two-month order is still working after one month.');
  s.month = 3;
  const second = contracts.settleContracts(s, b, 100, 1);
  assert.equal(second.revenue, 2500, 'The order delivers in its second month for the locked 2,500.');
  const s2 = createNewLifeState({ country: 'usa', seed: 90 }); ensureExtendedState(s2);
  s2.year = 2026; s2.month = 1; s2.money.cash = 10000;
  const b2 = structuredClone(b); b2.contracts = undefined; s2.career.businesses = [b2];
  contracts.contractAction(s2, b2, 'accept', 'item_0', .5);
  let penalties = 0;
  for (let m = 2; m <= 8; m++) { s2.month = m; penalties += contracts.settleContracts(s2, b2, 0, 1).penalties; }
  assert.equal(penalties, 250, 'An order that never delivers pays its 250 late penalty once when the due month passes.');
}

/* 7. Hiring and recipes: no dead spend, no same-month thinning farm. */
{
  const { s, biz } = setup();
  biz.catalog = { items: [{ id: 'item_0', role: 'barista', active: true }] };
  hire.hiringAction(s, biz, 'enable');
  biz.staff = [{ id: 'e1', name: 'Max', role: 'barista', skill: 100, wageLocal: 10000, hoursPerWeek: 40, hiredYear: 2025, hiredMonth: 1 }];
  const cash = s.money.cash;
  assert.equal(hire.hiringAction(s, biz, 'train', 'e1').ok, false, 'Training a skill-100 employee is refused, not charged for +0.');
  assert.equal(s.money.cash, cash, 'The refused course took no cash.');
  const b = { id: 'r', catalog: { items: [{ id: 'item_0', name: 'Soup', active: true, load: 1 }] }, inputs: { recipes: [{ milk: 2, protein: 1 }], inputs: { milk: { id: 'milk', name: 'Milk', quantity: 100, value: 100, suppliers: [{ name: 'Dairy', unit: 10 }] }, protein: { id: 'protein', name: 'Protein', quantity: 50, value: 50, suppliers: [{ name: 'Farm', unit: 20 }] } } } };
  const S = { year: 2026, month: 3 };
  assert.ok(rec.editRecipe(S, b, 'item_0', 'quantity', 'milk', 'down').ok, 'The first recipe quantity change of the month lands.');
  assert.equal(rec.editRecipe(S, b, 'item_0', 'quantity', 'milk', 'down').ok, false, 'A second thinning tap in the same month is refused.');
  S.month = 4;
  assert.ok(rec.editRecipe(S, b, 'item_0', 'quantity', 'milk', 'down').ok, 'Next month the recipe can be thinned again, with the demand cost that carries.');
}

/* 8. Cut desks leave an exit for saves that enabled them. */
{
  const { s, biz } = setup();
  biz.enterprise = { sector: 'food', capacity: 1000 };
  comp.competitionAction(s, biz, 'enable');
  assert.ok(comp.renderCompetition(s, biz, 'growth').includes('Stop tracking rivals'),
    'A save with rival tracking on is shown the way out.');
  assert.ok(comp.competitionAction(s, biz, 'disable').ok && !biz.competition,
    'Stopping rival tracking ends the pressure state.');
  compl.complianceAction(s, biz, 'enable');
  compl.complianceAction(s, biz, 'insure');
  s.month = 4;
  assert.ok(compl.renderCompliance(s, biz, 'money').includes('Close risk record book'),
    'A save with a live policy is shown the way out.');
  assert.ok(compl.complianceAction(s, biz, 'disable').ok && !biz.compliance,
    'Closing the risk book ends the premium state.');
}

console.log('Weak19-A group operating: paid upgrades/launches move settled months, no free quote, honest modelled abroad quote with era and yearly gates, group/restock/liability/space guards, contract monthly share and late penalty, no dead training or recipe farm, cut-desk exits pass.');
