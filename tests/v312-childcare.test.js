/* v312 — nursery / childcare bill: eligibility rules, per-country anchors
   (egyptke Sep 2025, Coram Childcare Survey 2025, Care.com 2025), and the
   settlement's own ledger line. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { childcareMonthlyCost, settleHouseholdMonth } from '../src/systems/economyEngine.js';

function mk(country, year, { employed = true, spouseWorks = null, kidAges = [3] } = {}) {
  const S = createNewLifeState({ country, seed: 4, familyTier: 'middle', birthYear: 1990, age: 30 });
  ensureExtendedState(S);
  S.year = year;
  S.player.age = 30;
  if (employed) { S.career.employed = true; S.career.job = { title: 'Engineer', employer: 'Test Co', monthlyGross: 20000 }; }
  S.relations.childIds = [];
  kidAges.forEach((age, i) => {
    const id = 'kid' + i;
    S.people[id] = { id, fullName: 'Kid ' + i, age, alive: true, residenceCountry: country, relationLabel: 'child' };
    S.relations.childIds.push(id);
  });
  if (spouseWorks !== null) {
    S.relations.spouseIds = ['sp'];
    S.people.sp = { id: 'sp', fullName: 'Spouse', age: 29, alive: true, residenceCountry: country, relationshipProgress: { stage: 'married' }, career: { monthlyIncomeNative: spouseWorks ? 15000 : 0 } };
  }
  return S;
}

// Eligibility
assert.equal(childcareMonthlyCost(mk('egy', 2025, { employed: false })).total, 0, 'not employed: no bill');
assert.equal(childcareMonthlyCost(mk('egy', 2025, { spouseWorks: false })).total, 0, 'stay-at-home spouse covers care');
assert.equal(childcareMonthlyCost(mk('egy', 2025, { kidAges: [7] })).total, 0, 'school-age child: no bill');
assert.equal(childcareMonthlyCost(mk('egy', 2025, { kidAges: [] })).total, 0, 'no kids: no bill');
const egy25 = childcareMonthlyCost(mk('egy', 2025));
assert.equal(egy25.kids, 1);
assert.ok(egy25.total >= 1400 && egy25.total <= 1600, 'egy 2025 near 1,500: ' + egy25.total);
assert.equal(childcareMonthlyCost(mk('egy', 2025, { kidAges: [1, 4] })).total, egy25.total * 2, 'two kids cost double');
assert.ok(childcareMonthlyCost(mk('egy', 2025, { spouseWorks: true })).total === egy25.total, 'working spouse: bill applies');

// Anchors
const gbr24 = childcareMonthlyCost(mk('gbr', 2024)).total;
const gbr25 = childcareMonthlyCost(mk('gbr', 2025)).total;
assert.ok(gbr24 >= 650 && gbr24 <= 730, 'gbr 2024 near £691: ' + gbr24);
assert.ok(gbr25 >= 285 && gbr25 <= 325, 'gbr 2025 near £305 after funded hours: ' + gbr25);
const usa24 = childcareMonthlyCost(mk('usa', 2024)).total;
assert.ok(usa24 >= 750 && usa24 <= 850, 'usa 2024 near $800: ' + usa24);
assert.ok(childcareMonthlyCost(mk('jpn', 2026)).total > 0, 'unlisted country: flat disclosed default applies');
assert.match(childcareMonthlyCost(mk('jpn', 2026)).sourceNote, /no country source read/, 'default is labelled unsourced');

// Settlement: the bill lands as its own ledger line and inside summary.living
const S = mk('egy', 2025);
S.money.cash = 50000;
const before = S.money.cash;
settleHouseholdMonth(S);
const line = (S.ledger || []).find(l => /Nursery \/ childcare for 1 child under 6/.test(l.label || ''));
assert.ok(line, 'dedicated nursery/childcare ledger line exists');
assert.equal(-line.delta, egy25.total, 'ledger line carries the bill exactly');
assert.ok(S.money.lastMonthSummary.living >= egy25.total, 'summary.living includes the bill');
console.log('v312 childcare OK — egy 2025:', egy25.total, 'gbr 2024:', gbr24, 'gbr 2025:', gbr25, 'usa 2024:', usa24);
