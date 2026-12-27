import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  oldAgeCareQuote, chooseOldAgeCare, tickOldAgeCareMonthly, familyCarerCapacity,
  adoptCompanionPet, rehomePet, petRehomeQuote, setEstateWillPlan
} from '../src/systems/completeLifeSystems.js';
import { livingBasketParts, settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { settleChildSupportMonth } from '../src/systems/divorceModel.js';

/* Weak20-D — eldercare/pets residuals. Probes on base 40726f09 found:
   1. A care-home resident still carried the whole home basket
      (food 390 + utilities 270 + transport 110 in Germany) and rent.
   2. A 95-year-old spouse at 10% health was offered as a free daily
      family carer.
   3. No pet rehome/surrender verb existed; upkeep ran until death.
   4. 3,000 arrears at an ex-spouse's death stayed on the record with
      50,000 sitting in the estate, uncollected.
   5. A 10% charity will paid +6 reputation and setting 0% kept it. */
function mk(country = 'deu', birthYear = 1955, seed = 11) {
  const s = createNewLifeState({ country, seed, birthYear });
  ensureExtendedState(s);
  s.year = 2026; s.month = 6; s.player.age = 71; s.money.cash = 1000000;
  return s;
}
function addRelative(s, { age, health, role = 'spouse' }) {
  const p = createPerson(s, { age, role, gender: 'f', residenceCountry: s.country });
  p.vitals = { ...(p.vitals || {}), health };
  s.people[p.id] = p;
  if (role === 'spouse') s.relations.spouseIds = [p.id];
  else if (role === 'child') s.relations.childIds = [...(s.relations.childIds || []), p.id];
  return p;
}

/* 1. Detailed modelled quote, and the quote is the charge. */
{
  const s = mk();
  const q = oldAgeCareQuote(s);
  assert.equal(q.basis, 'modelled');
  assert.equal(q.basisLabel, 'Modelled from the local standard rent, not a sourced care price.');
  for (const offer of [q.homeCarer, q.careHome]) {
    assert.equal(offer.basis, 'modelled');
    assert.equal(offer.breakdown.reduce((n, p) => n + p.amount, 0), offer.monthly,
      'the printed breakdown adds up to the quoted month');
  }
  assert.deepEqual(q.careHome.breakdown.map(p => p.label),
    ['Room', 'Meals', 'Nursing and care', 'Utilities and laundry']);
  assert.equal(chooseOldAgeCare(s, 'care_home').msg, 'Care arranged.');
  assert.equal(s.oldAgeCare.monthly, q.careHome.monthly, 'the charge is the quote');
  const cash0 = s.money.cash;
  tickOldAgeCareMonthly(s);
  assert.equal(cash0 - s.money.cash, q.careHome.monthly, 'the month charges exactly the quoted fee');
  assert.ok(s.journal.some(j => j.text.includes('modelled') && j.text.includes('replaces your own rent, food and utilities')),
    'the journal names the modelled fee and what it replaces');
}

/* 2. Care home replaces the home basket and solo rent; family at home
      keep their costs. */
{
  const s = mk();
  s.housing.mode = 'rent'; s.housing.monthlyRent = 1200;
  const before = livingBasketParts(s, 'comfortable');
  assert.ok(before.food > 0 && before.utilities > 0);
  chooseOldAgeCare(s, 'care_home');
  const after = livingBasketParts(s, 'comfortable');
  assert.equal(after.inCareHome, true);
  assert.equal(after.food, 0, 'meals are in the fee, not bought twice');
  assert.equal(after.utilities, 0, 'utilities are in the fee for a resident living alone');
  assert.ok(after.transport < before.transport, 'transport shrinks to outings');
  assert.ok(after.flat < before.flat);

  const settle = (care) => {
    const st = mk();
    st.housing.mode = 'rent'; st.housing.monthlyRent = 1200;
    st.money.savings = 0; st.career.employed = false;
    if (care) chooseOldAgeCare(st, 'care_home');
    settleHouseholdMonth(st);
    return st.money.lastMonthSummary;
  };
  const atHome = settle(false);
  const inCare = settle(true);
  assert.equal(atHome.rentDue, 1200);
  assert.equal(inCare.rentDue, 0, 'a solo care-home resident does not pay rent on the empty home');
  assert.equal(inCare.careHomeRentReplaced, 1200);

  const withSpouse = mk();
  addRelative(withSpouse, { age: 68, health: 80 });
  withSpouse.housing.mode = 'rent'; withSpouse.housing.monthlyRent = 1200;
  chooseOldAgeCare(withSpouse, 'care_home');
  const parts = livingBasketParts(withSpouse, 'comfortable');
  assert.ok(parts.food > 0, 'the spouse still at home still eats from the basket');
  assert.ok(parts.utilities > 0, 'the home the spouse lives in still has a utility bill');
  settleHouseholdMonth(withSpouse);
  assert.equal(withSpouse.money.lastMonthSummary.rentDue, 1200,
    'rent stands while family still live in the home');
}

/* 3. Family carer capacity by age and health. */
{
  assert.equal(familyCarerCapacity({ alive: true, age: 60, vitals: { health: 80 } }).level, 'full');
  assert.equal(familyCarerCapacity({ alive: true, age: 80, vitals: { health: 80 } }).level, 'part');
  assert.equal(familyCarerCapacity({ alive: true, age: 60, vitals: { health: 40 } }).level, 'part');
  assert.equal(familyCarerCapacity({ alive: true, age: 95, vitals: { health: 10 } }).level, 'none');
  assert.equal(familyCarerCapacity({ alive: true, age: 60, vitals: { health: 20 } }).level, 'none');

  const s = mk();
  const frail = addRelative(s, { age: 95, health: 10 });
  const q = oldAgeCareQuote(s);
  assert.equal(q.family, null, 'a 95-year-old at 10% health is not offered as daily care');
  assert.equal(q.familyBlocked.name, frail.firstName);
  assert.equal(chooseOldAgeCare(s, 'family').msg,
    `${frail.firstName} cannot give daily care: at 95 with health 10% they need care themselves. Choose a home carer or a care home.`);
  assert.ok(!s.oldAgeCare, 'no arrangement was made');

  /* Part capacity: quoted top-up is charged monthly. */
  const part = mk();
  const carer = addRelative(part, { age: 80, health: 80 });
  const pq = oldAgeCareQuote(part);
  assert.equal(pq.family.capacity, 'part');
  assert.equal(pq.family.monthly, Math.round(pq.homeCarer.monthly * 0.4));
  assert.equal(chooseOldAgeCare(part, 'family').msg, 'Care arranged.');
  const cash0 = part.money.cash;
  tickOldAgeCareMonthly(part);
  assert.equal(cash0 - part.money.cash, pq.family.monthly, 'the top-up charge is the quoted top-up');

  /* Capacity is re-read: turning 85 ends it, named. */
  carer.age = 85;
  tickOldAgeCareMonthly(part);
  assert.equal(part.oldAgeCare, null, 'daily care ends when the carer reaches 85');
  assert.equal(part.journal[0].text,
    `${carer.firstName} can no longer give daily care (at 85 with health 80% they need care themselves), so the family care has ended. Choose a new arrangement on the Medical tab.`);

  /* A full carer is preferred over a part-capacity one. */
  const both = mk();
  addRelative(both, { age: 80, health: 80 });
  const child = addRelative(both, { age: 40, health: 90, role: 'child' });
  const bq = oldAgeCareQuote(both);
  assert.equal(bq.family.personId, child.id);
  assert.equal(bq.family.capacity, 'full');
  assert.equal(bq.family.monthly, 0);
}

/* 4. Pet rehome/surrender: modelled fee, quote is charge, no farm. */
{
  const s = mk('deu', 1990);
  s.player.age = 36;
  assert.equal(adoptCompanionPet(s, 'cat_mau').ok, true);
  assert.equal(s.pets.length, 1);
  const pt = s.pets[0];
  const quote = petRehomeQuote(s, pt);
  assert.equal(quote.basis, 'modelled');
  assert.ok(quote.fee > 0, 'surrender is never a money-back swap');
  const cash0 = s.money.cash;
  const hap0 = s.player.vitals.happiness;
  const r = rehomePet(s, pt.id);
  assert.equal(r.ok, true);
  assert.equal(cash0 - s.money.cash, quote.fee, 'the charged fee is the quoted fee');
  assert.equal(s.pets.length, 0, 'the animal leaves the household and its upkeep');
  assert.equal(s.petRehomings.length, 1);
  assert.equal(s.petRehomings[0].fee, quote.fee);
  assert.ok(s.player.vitals.happiness < hap0, 'giving an animal up is not a lift to farm');
  assert.equal(rehomePet(s, pt.id).msg, 'Pet not found.', 'the same animal cannot be surrendered twice');
  assert.equal(adoptCompanionPet(s, 'cat_mau').msg,
    'You surrendered an animal recently. The shelter asks you to wait three months before adopting again.');
  s.turn += 3;
  assert.equal(adoptCompanionPet(s, 'cat_mau').ok, true, 'adoption opens again after the wait');

  const broke = mk('deu', 1990);
  broke.player.age = 36;
  adoptCompanionPet(broke, 'cat_mau');
  broke.money.cash = 0;
  const refused = rehomePet(broke, broke.pets[0].id);
  assert.equal(refused.ok, false);
  assert.equal(broke.pets.length, 1, 'an unpaid surrender does not remove the animal');
}

/* 5. Arrears at an ex-spouse's death are collected from the estate. */
{
  const s = mk();
  const ex = addRelative(s, { age: 70, health: 0, role: 'child' });
  ex.alive = false;
  ex.career = { savingsLocal: 50000, monthlyIncomeNative: 0 };
  s.marriage.divorceOrders = [{ id: 'd1', spouseId: ex.id, country: 'deu', childIds: [], payer: 'spouse', monthlySupport: 500, arrears: 3000, active: true }];
  const settled = settleChildSupportMonth(s, 100000);
  assert.equal(settled.incoming, 3000, 'the estate pays the arrears owed');
  assert.equal(s.marriage.divorceOrders[0].arrears, 0);
  assert.equal(ex.career.savingsLocal, 47000);
  assert.equal(s.marriage.divorceOrders[0].estateClaim.collected, 3000);
  assert.ok(s.journal[0].text.includes('was collected from') && s.journal[0].text.includes('estate'),
    'the collection is journalled with its source');
  /* Once only: a second month collects nothing again. */
  assert.equal(settleChildSupportMonth(s, 100000).incoming, 0);
  assert.equal(ex.career.savingsLocal, 47000);

  /* An estate that cannot cover it: partial collection, remainder named. */
  const poor = mk();
  const ex2 = addRelative(poor, { age: 70, health: 0, role: 'child' });
  ex2.alive = false;
  ex2.career = { savingsLocal: 1000, monthlyIncomeNative: 0 };
  ex2.divorcePension = { balance: 500, country: 'deu' };
  poor.marriage.divorceOrders = [{ id: 'd2', spouseId: ex2.id, country: 'deu', childIds: [], payer: 'spouse', monthlySupport: 500, arrears: 3000, active: true }];
  const settled2 = settleChildSupportMonth(poor, 100000);
  assert.equal(settled2.incoming, 1500, 'savings and pension are both reached');
  assert.equal(poor.marriage.divorceOrders[0].arrears, 1500);
  assert.ok(poor.journal[0].text.includes('remains unpaid because the estate could not cover it'));

  /* Arrears the player owes are collected by the estate as money allows. */
  const owing = mk();
  const ex3 = addRelative(owing, { age: 70, health: 0, role: 'child' });
  ex3.alive = false;
  ex3.career = { savingsLocal: 0, monthlyIncomeNative: 0 };
  owing.marriage.divorceOrders = [{ id: 'd3', spouseId: ex3.id, country: 'deu', childIds: [], payer: 'player', monthlySupport: 500, arrears: 3000, active: true }];
  assert.equal(settleChildSupportMonth(owing, 1200).outgoing, 1200);
  assert.equal(owing.marriage.divorceOrders[0].arrears, 1800);
  assert.equal(settleChildSupportMonth(owing, 5000).outgoing, 1800, 'the estate collects the rest next month');
  assert.equal(owing.marriage.divorceOrders[0].arrears, 0);
  assert.equal(ex3.career.savingsLocal, 3000);
}

/* 6. Will charity reputation follows the actual share, down to 0. */
{
  const s = mk();
  s.reputation = 40;
  setEstateWillPlan(s, 10);
  assert.equal(s.reputation, 46);
  setEstateWillPlan(s, 0);
  assert.equal(s.willPlan.charityPct, 0);
  assert.equal(s.reputation, 40, 'setting charity to 0 takes the name back');
  setEstateWillPlan(s, 5);
  assert.equal(s.reputation, 42, 'a small share earns the small award');
  setEstateWillPlan(s, 33);
  assert.equal(s.reputation, 46, 'raising the share swaps the award, never stacks it');
  for (let i = 0; i < 5; i++) { setEstateWillPlan(s, 0); setEstateWillPlan(s, 33); }
  assert.equal(s.reputation, 46, 'toggling the share cannot farm reputation');
  setEstateWillPlan(s, 0);
  assert.equal(s.reputation, 40);
}

console.log('weak20-d eldercare/pets: all assertions passed');
