/* Country-law divorce and inheritance, extracted from the logic remodel
   (1338c675) logic-b2 sections: separate-property divorce does not also
   split 50/50; custody/support follow the marriage country; heirs come
   from records, all wives inherit, Turkey succession is civil. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson, newCoupleRecord, syncCoupleToLegacy } from '../src/core/schema.js';
import { initiateDivorce } from '../src/systems/marriageFamilyEngine.js';
import { recordMarriageAssets, divorceLawFor, settleChildSupportMonth } from '../src/systems/divorceModel.js';
import { heirsOf, estateLawFor, estateSettlement, deferredMahrDebt } from '../src/systems/estateShares.js';
import { childFoodEquivalent } from '../src/systems/custodyCosts.js';


function marriedLife(country, { gender = 'm', year = 2026, seed = 11 } = {}) {
  const S = createNewLifeState({ country, seed, gender });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = 38; S.money.cash = 200000; S.money.savings = 0;
  const spouse = createPerson(S, { gender: gender === 'm' ? 'f' : 'm', age: 36, role: 'spouse', nationality: country, residenceCountry: country });
  spouse.career.monthlyIncomeNative = 3000; spouse.career.savingsLocal = 5000;
  S.people[spouse.id] = spouse;
  const couple = newCoupleRecord(S, 'player', spouse.id, { stage: 'married', country });
  S.marriage.couples.push(couple); syncCoupleToLegacy(S, couple);
  recordMarriageAssets(S, couple);
  S.money.cash = 400000;
  S.housing.properties = [{ id: 'home', name: 'Home', country, valueLocal: 300000, nativeValue: 300000 }];
  S.housing.currentHomeId = 'home'; S.housing.mode = 'owned';
  S.cars = [{ id: 'car', name: 'Car', valueLocal: 40000 }];
  S.career.job = { monthlyGross: 10000 };
  return { S, spouse, couple };
}
function addChild(S, spouse, age) {
  const ch = createPerson(S, { gender: 'f', age, role: 'child', nationality: S.country, residenceCountry: S.country });
  ch.parentIds = ['player', spouse.id]; ch.householdWith = 'player';
  S.people[ch.id] = ch; S.relations.childIds.push(ch.id);
  return ch;
}

/* --- Divorce law follows the marriage country --- */
assert.equal(divorceLawFor(marriedLife('egy').S, { country: 'egy' }).kind, 'separate');
assert.equal(divorceLawFor(marriedLife('ind').S, { country: 'ind' }).kind, 'separate');
assert.equal(divorceLawFor(marriedLife('gbr').S, { country: 'gbr' }).kind, 'discretionary');
assert.equal(divorceLawFor(marriedLife('deu').S, { country: 'deu' }).kind, 'shared_gains');
assert.equal(divorceLawFor(marriedLife('egy').S, {}).countryRecorded, false, 'missing marriage country is named, not masked');

{ /* Egypt: separate property — home, car and savings are not force-sold
     on top of the contract settlement; custody to mother, father pays. */
  const { S, spouse } = marriedLife('egy');
  const kid = addChild(S, spouse, 8);
  const r = initiateDivorce(S, spouse.id, 'standard', { confirmed: true, custody: 'player' });
  assert.ok(r.ok, r.msg);
  assert.equal(S.housing.properties.length, 1, 'Egyptian home in his name is not sold for a 50/50 split');
  assert.equal(S.cars.length, 1);
  const o = S.marriage.divorceOrders[0];
  assert.equal(o.lawKind, 'separate'); assert.equal(o.spouseAward, 0);
  assert.equal(o.custody, 'spouse', 'hadana: mother keeps custody under 15 even when player asked otherwise');
  assert.equal(o.custodyRequested, 'player');
  assert.equal(o.payer, 'player', 'father pays child support');
  assert.ok(o.monthlySupport > 0);
  assert.equal(kid.householdWith, spouse.id);
}
{ /* Germany: shared gains still split. */
  const { S, spouse } = marriedLife('deu');
  assert.ok(initiateDivorce(S, spouse.id, 'standard', { confirmed: true, custody: 'shared' }).ok);
  assert.equal(S.housing.properties.length, 0, 'marital home sold under shared-gains');
  assert.ok(S.marriage.divorceOrders[0].spouseAward > 0);
}
{ /* Italy: a prenup the law does not enforce does not zero the split,
     and signing one is refused up front. */
  const { S, spouse, couple } = marriedLife('ita');
  couple.money.prenupSigned = true;
  assert.ok(initiateDivorce(S, spouse.id, 'standard', { confirmed: true }).ok);
  assert.ok(S.marriage.divorceOrders[0].spouseAward > 0, 'unenforceable prenup does not protect');
  assert.equal(S.marriage.divorceOrders[0].prenupEnforceability, 'none');
}
{ /* Shared custody support is the income gap, not a tax on the earner. */
  const { S, spouse } = marriedLife('usa');
  addChild(S, spouse, 9);
  spouse.career.monthlyIncomeNative = 10000;
  assert.ok(initiateDivorce(S, spouse.id, 'standard', { confirmed: true, custody: 'shared' }).ok);
  assert.equal(S.marriage.divorceOrders[0].monthlySupport, 0, 'equal incomes, equal nights: no support either way');
}
{ /* Support to a spouse with no recorded country is held, not guessed. */
  const { S, spouse } = marriedLife('usa');
  addChild(S, spouse, 9);
  assert.ok(initiateDivorce(S, spouse.id, 'standard', { confirmed: true, custody: 'spouse' }).ok);
  delete spouse.residenceCountry;
  const pay = settleChildSupportMonth(S, 100000);
  assert.ok(pay.outgoing > 0);
  assert.ok(spouse.divorceAwardHeld?.amount > 0 && spouse.divorceAwardHeld.country === 'usa');
}

/* --- Estate: heirs from records, all wives, Turkey is civil --- */
{
  const { S, spouse } = marriedLife('tur');
  S.player.religion = 'muslim'; S.player.residenceCountry = 'tur';
  assert.equal(estateLawFor(S, 'player').law, 'will', 'Turkey succession is civil, not faraid');
  const sib = createPerson(S, { gender: 'm', age: 40, role: 'sibling', nationality: 'egy', residenceCountry: 'egy' });
  sib.parentIds = ['dad-x', 'mum-x'];
  const niece = createPerson(S, { gender: 'f', age: 10, role: 'niece', nationality: 'egy', residenceCountry: 'egy' });
  niece.parentIds = [sib.id];
  const myKid = addChild(S, spouse, 7);
  S.people[sib.id] = sib; S.people[niece.id] = niece;
  const h = heirsOf(S, sib.id);
  assert.deepEqual(h.children.map(c => c.id), [niece.id], "a sibling's heirs are his own children, not the player's");
  assert.ok(!h.children.some(c => c.id === myKid.id));
  delete sib.residenceCountry;
  assert.equal(estateLawFor(S, sib.id).ok, false, 'missing death country refuses instead of guessing');
}
{ /* Two wives: deferred mahr is owed to both, wife share split. */
  const { S, spouse, couple } = marriedLife('egy');
  S.player.religion = 'muslim'; S.player.residenceCountry = 'egy';
  couple.money.mahrDeferred = 100000; couple.money.mahrDeferredPaid = 0;
  const wife2 = createPerson(S, { gender: 'f', age: 30, role: 'spouse', nationality: 'egy', residenceCountry: 'egy' });
  S.people[wife2.id] = wife2;
  const c2 = newCoupleRecord(S, 'player', wife2.id, { stage: 'married', country: 'egy' });
  c2.money.mahrDeferred = 50000; S.marriage.couples.push(c2);
  S.relations.spouseIds.push(wife2.id);
  assert.equal(deferredMahrDebt(S, 'player').owed, 150000, 'both wives\' deferred mahr is a debt');
  const st = estateSettlement(S, 'player', { pool: 800000 });
  const wifeLines = st.lines.filter(l => l.relation === 'wife');
  assert.equal(wifeLines.length, 2, 'both wives inherit');
  assert.equal(wifeLines[0].amount, wifeLines[1].amount, 'the wife share is shared equally');
}

/* --- Custody age --- */
{
  const s = { country: 'usa', relations: { childIds: ['kid'] }, people: { kid: { alive: true, age: 18, residenceCountry: 'usa', householdWith: 'player' } } };
  assert.equal(childFoodEquivalent(s), 0, 'an 18-year-old is not a custody child');
}

/* --- Playtest: dating -> marriage -> child -> divorce across countries --- */
for (const country of ['egy', 'gbr', 'usa', 'deu', 'ind']) {
  const { S, spouse } = marriedLife(country, { seed: 21 });
  addChild(S, spouse, 6);
  const r = initiateDivorce(S, spouse.id, 'standard', { confirmed: true, custody: 'shared' });
  assert.ok(r.ok, `${country} divorce: ${r.msg}`);
  const o = S.marriage.divorceOrders[0];
  assert.equal(o.lawCountry, country);
  assert.ok(Number.isFinite(o.monthlySupport) && o.monthlySupport >= 0);
  assert.equal(S.relations.spouseIds.length, 0, `${country}: marriage closed`);
}
console.log('country-law divorce/inheritance ok');
