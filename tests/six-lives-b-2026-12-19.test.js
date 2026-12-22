// Slice B six-lives fix: money/credit/housing/business.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const eco = await import('../src/systems/economyEngine.js');
const { creditCardLimitLocal, convertCurrency, eraLocalCost } = await import('../src/data/economy.js');
const { childSupportQuote } = await import('../src/data/childSupportTables.js');
const { businessValuation, businessValueParts } = await import('../src/data/businessValuation.js');
const { hospitalVisitCost } = await import('../src/systems/healthDirectorEngine.js');
const { remittanceQuote, remittanceRecipient, sendInternationalRemittance } = await import('../src/systems/completeLifeSystems.js');
const { marriageSteadyStanding } = await import('../src/systems/marriageFamilyEngine.js');
const { getHousingFor } = await import('../src/data/institutions.js');
const { getCountry } = await import('../src/data/countries.js');

function adult(country = 'egy', seed = 7) {
  const S = createNewLifeState({ seed, country, birthYear: 1990, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 36;
  return S;
}

// 1. Collections: one standing plan, no stacking, no double-count, one credit hit.
{
  const S = adult(); S.money.cash = -60000; S.money.creditScore = 700;
  const r1 = eco.applyCollectionsPlan(S);
  assert.equal(r1.ok, true);
  assert.equal(S.money.cash, 0);
  assert.equal(S.money.loans.filter(l => l.inCollections).length, 1);
  assert.equal(S.money.creditScore, 580);
  for (let i = 0; i < 41; i++) { S.money.cash = -10000; eco.applyCollectionsPlan(S, { courtOrdered: true }); }
  const plans = S.money.loans.filter(l => l.inCollections);
  assert.equal(plans.length, 1, `42 shortfalls, one plan, got ${plans.length}`);
  assert.equal(plans[0].balance, 60000 + 41 * 10000, 'balance is the sum, never double-counted');
  assert.equal(S.money.creditScore, 580, 'credit hit lands once, not per plan');
  assert.ok(plans[0].monthlyPayment >= Math.ceil(plans[0].balance / 60));
}

// 2. Credit recovery after debt cleared: clean months rebuild.
{
  const S = adult(); S.money.cash = 50000; S.money.savings = 0; S.money.loans = [];
  S.money.creditScore = 500; S.money.bankruptUntilYear = 2020;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  const before = S.money.creditScore;
  for (let i = 0; i < 6; i++) { S.month = 3 + i; eco.settleHouseholdMonth(S); S.money.cash = Math.max(S.money.cash, 50000); }
  assert.ok(S.money.creditScore > before + 10, `score recovers monthly, ${before} -> ${S.money.creditScore}`);
}

// 3. Card limit vs savings: liquid money counts.
{
  const noWage = creditCardLimitLocal({ monthlyGross: 0, age: 40, score: 700, floor: 5000, cap: 500000, liquidLocal: 0 });
  const saver = creditCardLimitLocal({ monthlyGross: 0, age: 40, score: 700, floor: 5000, cap: 500000, liquidLocal: 2000000 });
  assert.equal(noWage, 5000);
  assert.equal(saver, 200000, 'a tenth of liquid savings, inside cap');
}

// 4. Phantom home: mortgage rejection leaves no property, no charge (Brazil).
{
  const S = adult('bra'); S.money.cash = 1000000; S.money.creditScore = 400;
  const item = getHousingFor('bra', 2026)[0];
  const cashBefore = S.money.cash, nBefore = S.housing.properties.length;
  const r = eco.buyProperty(S, item.id, 'bra', true, true);
  assert.equal(r.ok, false, r.msg);
  assert.equal(S.housing.properties.length, nBefore, 'no phantom home after rejection');
  assert.equal(S.money.cash, cashBefore, 'nothing charged on rejection');
}

// 5. District carried from listing to deed.
{
  const S = adult('egy'); S.money.cash = 100000000;
  const item = getHousingFor('egy', 2026).find(h => h.name === 'Agami') || getHousingFor('egy', 2026)[0];
  const r = eco.buyProperty(S, item.id, 'egy', false, true);
  assert.equal(r.ok, true, r.msg);
  assert.equal(r.prop.district, item.name, 'deed district is the listing district');
  assert.equal(S.housing.currentDistrict, item.name);
}

// 6. Home prices sane vs rent basket, every country, 2026.
for (const id of Object.keys(getCountry('egy') ? { egy:1,sau:1,uae:1,gbr:1,usa:1,deu:1,can:1,aus:1,nld:1,fra:1,jpn:1,ita:1,sgp:1,bra:1,ind:1,che:1,swe:1,tur:1 } : {})) {
  const list = getHousingFor(id, 2026);
  const rentStd = getCountry(id).monthlyBasket2026.rentStandard;
  const ratios = list.map(h => h.price2026 / (h.monthlyRent2026 * 12)).sort((a, b) => a - b);
  const medRatio = ratios[Math.floor(ratios.length / 2)];
  assert.ok(medRatio > 8 && medRatio < 45, `${id} median price/rent years sane, got ${medRatio}`);
  for (const h of list) {
    assert.ok(h.price2026 > rentStd * 12, `${id} ${h.name} price not absurdly tiny`);
    assert.ok(h.monthlyRent2026 > 0 && h.monthlyRent2026 < rentStd * 40, `${id} ${h.name} rent sane`);
  }
}

// 7. TRY redenomination: sign kept, cards/business scaled, no billions to AED.
{
  const S = adult('tur'); S.year = 2004; S.money.cash = -500000000; S.money.savings = 2000000000;
  S.creditCards = [{ id: 'cc1', name: 'Card', country: 'tur', balance: 300000000, limit: 1000000000 }];
  S.career.businesses = [{ id: 'b1', name: 'Shop', country: 'tur', figuresCurrency: 'tur', capitalInvested: 5000000000, monthlyRev: 100000000, monthlyCost: 80000000, retainedCash: 0, debtLocal: 0 }];
  S.year = 2005;
  eco.redenominateTurkishLiraAt2005(S, 2004);
  assert.equal(S.money.cash, -500, 'negative cash survives redenomination as debt');
  assert.equal(S.money.savings, 2000);
  assert.equal(S.creditCards[0].balance, 300);
  assert.equal(S.creditCards[0].limit, 1000);
  assert.equal(S.career.businesses[0].capitalInvested, 5000);
  const aed = convertCurrency(S.money.savings, 'tur', 'uae', 2005);
  assert.ok(aed < 10000, `TRY->AED sane, got ${aed}`);
  // Era scaling: 2000 rent is old lira, ratio to salary-era basket sane.
  const rent2000 = eraLocalCost(getCountry('tur').monthlyBasket2026.rentStandard, 'tur', 2000);
  const food2000 = eraLocalCost(getCountry('tur').monthlyBasket2026.foodAdult, 'tur', 2000);
  assert.ok(rent2000 / food2000 > 2 && rent2000 / food2000 < 6, 'era ratios preserved');
}

// 8. Tiny amounts: utility/insurance/rent are real shares of the basket.
for (const id of ['egy', 'bra', 'tur', 'jpn', 'usa', 'che']) {
  const b = getCountry(id).monthlyBasket2026;
  assert.ok(eraLocalCost(b.utilities, id, 2026) >= b.foodAdult * 0.2, `${id} utilities not tiny`);
  assert.ok(eraLocalCost(b.foodAdult * 0.22, id, 2026) > 0, `${id} health premium not zero`);
  assert.ok(eraLocalCost(b.rentModest, id, 2026) > eraLocalCost(b.utilities, id, 2026), `${id} rent above utilities`);
}

// 9. Medical: private never undercuts public on same cover.
for (const id of ['usa', 'egy', 'bra', 'che', 'jpn']) {
  const S = adult(id); S.insurance = { health: true };
  const priv = hospitalVisitCost(S, 'private'), pub = hospitalVisitCost(S, 'public');
  assert.ok(priv >= pub, `${id} private ${priv} >= public ${pub} insured`);
  S.insurance = {};
  assert.ok(hospitalVisitCost(S, 'private') >= hospitalVisitCost(S, 'public'), `${id} uninsured order`);
}

// 10. Remittance: entered amount is sent; recipient location is theirs.
{
  const S = adult('uae'); S.homeCountry = 'egy'; S.money.cash = 100000;
  const mother = S.people[S.relations.motherId];
  mother.alive = true; mother.age = 60; delete mother.residenceCountry; mother.nationality = 'egy';
  const rec = remittanceRecipient(S, mother.id);
  assert.equal(rec.country, 'egy', 'mother at home reads Egypt, not UAE');
  const q = remittanceQuote(S, 'swift_wire', 500, mother.id);
  assert.equal(q.ok, true, q.msg);
  assert.equal(q.amount, 500, 'entered 500, not a default');
  const cashBefore = S.money.cash;
  const r = sendInternationalRemittance(S, 'swift_wire', 500, mother.id);
  assert.equal(r.ok, true, r.msg);
  assert.equal(cashBefore - S.money.cash, 500, 'exactly 500 left the account');
}

// 11. Business launch refused without free hours (already-fixed, verified).
{
  const { createBusiness } = await import('../src/systems/businessEngine.js');
  const S = adult('egy'); S.money.cash = 10000000;
  S.career.employed = true;
  S.career.job = { title: 'Clerk', employer: 'Bank', monthlyGross: 20000, weeklyHours: 70 };
  const r = createBusiness(S, 'cafe', 'No Hours Cafe', { runBy: 'self', mode: 'part_time' });
  assert.equal(r.ok, false, 'no free hours, no launch');
  assert.match(r.msg, /free/);
  assert.equal((S.career.businesses || []).filter(b => !b.dead).length, 0, 'nothing left behind');
}

// 12. Zombie business: dormant valuation discounted, no stale earnings.
{
  const biz = { name: 'Zombie', capitalInvested: 1000000, retainedCash: 0, equityOwned: 100,
    foundedYear: 2020, foundedMonth: 1,
    history: [{ year: 2024, month: 1, net: 50000 }, { year: 2024, month: 2, net: 50000 }] };
  const trading = businessValuation(biz, { year: 2024, month: 3 });
  const zombie = businessValuation(biz, { year: 2026, month: 3 });
  assert.equal(trading, 500000, 'trading valuation is the 0.5x capital floor under the SDE rule');
  assert.equal(zombie, 300000, 'zombie valuation is the 0.3x dormant capital figure');
  assert.ok(zombie < trading, `zombie ${zombie} under trading ${trading}`);
  assert.equal(businessValueParts(biz, { year: 2026, month: 3 }).earnings, 0);
  assert.equal(businessValueParts(biz, { year: 2026, month: 3 }).dormant, true);
}

// 13. Child support: shared custody, equal incomes, nothing transfers.
for (const id of ['egy', 'gbr', 'usa', 'tur', 'bra', 'deu']) {
  const q = childSupportQuote({ country: id, year: 2026, children: 1, custody: 'shared', payerIncome: 10000, recipientIncome: 10000 });
  assert.equal(q.monthly, 0, `${id} shared equal incomes -> 0, got ${q.monthly}`);
  const gap = childSupportQuote({ country: id, year: 2026, children: 1, custody: 'shared', payerIncome: 20000, recipientIncome: 10000 });
  const sole = childSupportQuote({ country: id, year: 2026, children: 1, custody: 'spouse', payerIncome: 20000, recipientIncome: 10000 });
  assert.ok(gap.monthly >= 0 && gap.monthly < sole.monthly, `${id} shared gap below sole`);
}

// 14. Travel ban: engine refuses move home (button disabled in views).
{
  const { returnToHomeCountry } = await import('../src/systems/visaMigrationEngine.js');
  const S = adult('uae'); S.homeCountry = 'egy'; S.legal.travelBanInCountry = 'uae';
  const r = returnToHomeCountry(S);
  assert.equal(r.ok, false);
  assert.match(r.msg, /travel ban/i);
  const views = await import('node:fs').then(fs => fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8'));
  assert.match(views, /travelBanInCountry === S\.country[\s\S]{0,200}return-home" disabled/, 'button disabled under ban');
}

// 15. Remarriage gate counts owned Agami home, even unstamped.
{
  const S = adult('egy');
  S.career.employed = false; S.career.job = null; S.career.business = null; S.money.cash = 0;
  S.housing.properties = [{ id: 'p1', name: 'Agami Apartment', district: 'Agami', city: 'Alexandria' }];
  S.housing.mode = 'owned';
  const st = marriageSteadyStanding(S);
  assert.equal(st.ok, true, 'owned Agami home counts');
  assert.equal(st.ownsLocalHome, true);
}

console.log('six-lives-b: all assertions passed');
