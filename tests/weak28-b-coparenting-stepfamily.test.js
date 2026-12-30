/* Weak28-B co-parenting / stepfamily.
   Before (measured): custody was a binary shared/sole label with fixed
   7/11/3 nights and support priced by the label, not the nights;
   arrears only waited; no relocation consent, holiday split, teen
   voice, step-parent role, blended costs or ex's new partner existed
   (co-parent / stepfamily: 0 files). Existing and kept: per-country
   support tables and age limits, arrears, estate claim on a dead ex,
   manual review. Every new number is modelled and says so. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson, newCoupleRecord, syncCoupleToLegacy } from '../src/core/schema.js';
import { recordMarriageAssets, settleGameDivorce, settleChildSupportMonth, requestSupportReview, completeSupportReviews } from '../src/systems/divorceModel.js';
import {
  COPARENT_RULES, supportTransferQuote, scheduleQuote, proposeSchedule,
  holidayQuote, setHolidaySplit, relocationQuote, requestRelocation,
  teenPreference, stepchildrenOf, stepParentQuote, stepParentAction,
  blendedHouseholdQuote, tickCoParentingMonthly, coparentSummary,
} from '../src/systems/coParenting.js';
import { familyTreeRows } from '../src/ui/familyTree.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
function life(country = 'usa', pInc = 10000, eInc = 4000, childAge = 9) {
  const S = createNewLifeState({ country, seed: 11 }); ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 38;
  S.money.cash = 200000; S.money.savings = 0; S.activeScene = null; S.sceneQueue = [];
  const ex = createPerson(S, { gender: 'f', age: 36, role: 'spouse', nationality: country, residenceCountry: country });
  S.people[ex.id] = ex;
  const c = newCoupleRecord(S, 'player', ex.id, { stage: 'married' });
  S.marriage.couples.push(c); syncCoupleToLegacy(S, c); recordMarriageAssets(S, c);
  S.career.job = { title: 'Manager', monthlyGross: pInc };
  ex.career = { ...ex.career, monthlyIncomeNative: eInc, savingsLocal: 50000 };
  const kid = createPerson(S, { gender: 'm', age: childAge, role: 'child', nationality: country, residenceCountry: country });
  kid.parentIds = ['player', ex.id]; S.people[kid.id] = kid; S.relations.childIds.push(kid.id);
  const order = settleGameDivorce(S, ex, c, { custody: 'spouse' });
  S.relations.spouseIds = [];
  return { S, ex, kid, order };
}

/* All 18 countries carry a modelled rule. */
assert.deepEqual(Object.keys(COPARENT_RULES).sort(),
  ['aus', 'bra', 'can', 'che', 'deu', 'egy', 'fra', 'gbr', 'ind', 'ita',
   'jpn', 'nld', 'sau', 'sgp', 'swe', 'tur', 'uae', 'usa']);
assert.ok(Object.values(COPARENT_RULES).every(r => r.label === 'modelled'));

/* Nights price support continuously, both directions. USA incomes
   10,000 / 4,000: more nights with the player, less the player pays,
   then the ex pays. Equal nights and equal incomes move nothing. */
{
  const { S, order } = life();
  assert.equal(order.monthlySupport, 2000, 'divorce order keeps binary pricing until a schedule is set');
  assert.deepEqual([0, 3, 7, 11, 14].map(n => supportTransferQuote(S, order, n).signed),
    [2000, 1400, 600, -200, -800]);
  const eq = life('usa', 5000, 5000);
  assert.equal(supportTransferQuote(eq.S, eq.order, 7).signed, 0);
  const deu = life('deu', 6000, 3000);
  assert.deepEqual([3, 7, 11].map(n => supportTransferQuote(deu.S, deu.order, n).signed),
    [574, 127, -574], 'needs-pool country nets the same way');
  const egy = life('egy', 20000, 8000);
  assert.deepEqual([3, 7, 11].map(n => supportTransferQuote(egy.S, egy.order, n).signed),
    [2800, 1200, -400]);
}

/* Agreeing a schedule re-prices the order and the child's record;
   the quote amount is the amount then charged monthly. */
{
  const { S, ex, kid, order } = life();
  ex.rel.trust = 90; ex.rel.affection = 90; ex.rel.resentment = 0;
  const q = scheduleQuote(S, order.id, 7, 'agree');
  assert.match(q.line, /^7 of 14 nights with you, 7 with \w+\. Support becomes 600 USD a month from you \(modelled from the nights and both incomes; to age 18\)\. Agreement costs nothing if the other parent consents\.$/);
  assert.equal(proposeSchedule(S, order.id, 7, 'agree').ok, true);
  assert.equal(order.monthlySupport, 600);
  assert.equal(order.payer, 'player');
  assert.equal(kid.custody.playerNightsPer14, 7);
  assert.equal(kid.householdWith, 'player');
  assert.equal(settleChildSupportMonth(S, 100000).outgoing, 600, 'quote = charge');
  /* A hostile ex refuses agreement; court fee is charged either way. */
  ex.rel.trust = 5; ex.rel.affection = 5; ex.rel.resentment = 90;
  assert.equal(proposeSchedule(S, order.id, 12, 'agree').ok, false);
  assert.equal(order.schedule.playerNightsPer14, 7, 'refusal keeps the schedule');
  const court = scheduleQuote(S, order.id, 12, 'court');
  const cash = S.money.cash;
  assert.equal(proposeSchedule(S, order.id, 12, 'court').ok, false);
  assert.equal(cash - S.money.cash, court.fee, 'court fee quote = charge');
}

/* Teen voice: heard from the modelled age, named in the quote. */
{
  const { S, ex, kid, order } = life('usa', 8000, 8000, 15);
  kid.rel.affection = 95; kid.rel.trust = 95; kid.rel.resentment = 0;
  ex.rel.affection = 40; ex.rel.trust = 40;
  const teen = teenPreference(S, order);
  assert.equal(teen.wants, 'player');
  assert.equal(teen.age, 14);
  assert.match(scheduleQuote(S, order.id, 10, 'agree').line,
    /old enough to be heard here \(from 14, modelled\) and would choose more nights with you\./);
  const young = life('usa', 8000, 8000, 9);
  assert.equal(teenPreference(young.S, young.order).wants, null, 'a 9-year-old is not asked to choose');
}

/* Holiday split: quote shares are the December charges, both homes. */
{
  const { S, ex, order } = life();
  const q = holidayQuote(S, order.id, 'alternate');
  assert.match(q.line, /Holidays alternate by year between the two homes\. The modelled holiday cost is 480 USD a year, split by income: you pay 343 USD each December, \w+ pays 137 USD\./);
  assert.equal(setHolidaySplit(S, order.id, 'alternate').ok, true);
  S.month = 12;
  const cash = S.money.cash, exSavings = ex.career.savingsLocal;
  assert.ok(tickCoParentingMonthly(S).includes('holiday'));
  assert.equal(cash - S.money.cash, 343);
  assert.equal(exSavings - ex.career.savingsLocal, 137);
}

/* Relocation: no consent, no move; approved move re-prices nights. */
{
  const { S, ex, kid, order } = life();
  ex.rel.trust = 10; ex.rel.affection = 10; ex.rel.resentment = 80;
  const q = relocationQuote(S, order.id, { mover: 'player', toCountry: 'can', via: 'agree' });
  assert.match(q.line, /needs \w+'s consent or a court order \(modelled\); without it the children do not move\./);
  assert.equal(requestRelocation(S, order.id, { mover: 'player', toCountry: 'can', via: 'agree' }).ok, false);
  assert.equal(kid.residenceCountry, 'usa', 'refused relocation moves nobody');
  ex.rel.trust = 95; ex.rel.affection = 95; ex.rel.resentment = 0;
  assert.equal(requestRelocation(S, order.id, { mover: 'player', toCountry: 'can', via: 'agree' }).ok, true);
  assert.equal(kid.residenceCountry, 'can');
  assert.equal(order.schedule.playerNightsPer14, 11, 'long distance: fewer, longer stays');
  assert.equal(order.payer, 'spouse', 'support direction follows the new nights');
  assert.equal(order.monthlySupport, 200);
}

/* Arrears enforcement: wage garnishment after the modelled wait,
   capped, through the same ledger both ways. */
{
  const { S, ex, order } = life('usa', 10000, 4000);
  order.arrears = 9000; order.payer = 'player';
  assert.deepEqual(tickCoParentingMonthly(S), [], 'first month: no garnishment yet');
  const cash = S.money.cash, exSavings = ex.career.savingsLocal;
  assert.ok(tickCoParentingMonthly(S).includes('garnished'));
  assert.equal(cash - S.money.cash, 5000, '50% of gross pay cap (modelled)');
  assert.equal(ex.career.savingsLocal - exSavings, 5000, 'ex receives through the same ledger');
  assert.equal(order.arrears, 4000);
  tickCoParentingMonthly(S);
  assert.equal(order.arrears, 0);
  const gb = life('gbr', 2000, 6000);
  gb.order.payer = 'spouse'; gb.order.arrears = 5000;
  tickCoParentingMonthly(gb.S); tickCoParentingMonthly(gb.S);
  const gbCash = gb.S.money.cash;
  assert.ok(tickCoParentingMonthly(gb.S).includes('garnished'));
  assert.equal(gb.S.money.cash - gbCash, 2400, 'UK modelled cap 40% of the ex wages');
  assert.equal(gb.order.arrears, 2600);
}

/* Recalculation triggers: income change (ex files), remarriage and a
   new child mark a review due; a new child lowers assessed income;
   a new spouse's income is never counted. */
{
  const ic = life('usa', 10000, 4000);
  ic.S.career.job.monthlyGross = 16000;
  assert.ok(tickCoParentingMonthly(ic.S).includes('ex-review'));
  assert.equal(ic.order.reviewDue.reason, 'income_change');
  assert.equal(ic.order.reviewPending.filedBy, 'ex');
  const rm = life();
  const sp = createPerson(rm.S, { gender: 'f', age: 34, role: 'spouse', nationality: 'usa', residenceCountry: 'usa' });
  rm.S.people[sp.id] = sp; rm.S.relations.spouseIds = [sp.id];
  assert.ok(tickCoParentingMonthly(rm.S).includes('review-due'));
  assert.equal(rm.order.reviewDue.reason, 'remarriage');
  const nc = life();
  nc.ex.rel.trust = 90; nc.ex.rel.affection = 90; nc.ex.rel.resentment = 0;
  proposeSchedule(nc.S, nc.order.id, 7, 'agree');
  assert.equal(nc.order.monthlySupport, 600);
  const baby = createPerson(nc.S, { gender: 'f', age: 1, role: 'child', nationality: 'usa', residenceCountry: 'usa' });
  baby.parentIds = ['player']; nc.S.people[baby.id] = baby;
  assert.equal(supportTransferQuote(nc.S, nc.order, 7).signed, 480,
    'new child: assessed income down 12% (modelled)');
  assert.ok(tickCoParentingMonthly(nc.S).includes('review-due'));
  assert.equal(nc.order.reviewDue.reason, 'new_child');
  /* Review completion re-prices by the same nights. */
  nc.S.month += 1;
  assert.equal(requestSupportReview(nc.S, nc.order.id).ok, true);
  nc.S.month += 1;
  completeSupportReviews(nc.S);
  assert.equal(nc.order.monthlySupport, 480);
}

/* Stepfamily: truthful tree label, blended cost charged monthly,
   bond builds with no legal duty, adoption needs the other birth
   parent's consent and ends their support duty. */
{
  const { S, ex, order } = life('usa', 8000, 3000);
  const spouse = createPerson(S, { gender: 'f', age: 35, role: 'spouse', nationality: 'usa', residenceCountry: 'usa' });
  S.people[spouse.id] = spouse; S.relations.spouseIds = [spouse.id];
  const step = createPerson(S, { gender: 'f', age: 10, role: 'child', nationality: 'usa', residenceCountry: 'usa' });
  step.parentIds = [spouse.id, ex.id]; step.householdWith = 'player'; S.people[step.id] = step;
  assert.deepEqual(stepchildrenOf(S).map(p => p.id), [step.id]);
  const labels = familyTreeRows(S).find(r => r.id === 'children').entries.map(e => e.label);
  assert.ok(labels.includes('Stepdaughter'), `tree says stepdaughter, got ${labels}`);
  assert.ok(!labels.includes('Daughter'));
  const blended = blendedHouseholdQuote(S);
  assert.equal(blended.total, 255);
  assert.match(blended.line, /A step-parent owes no legal support unless they adopt; this is household cost, not an order\.$/);
  const bond = stepParentQuote(S, step.id, 'bond');
  const cash = S.money.cash;
  assert.equal(stepParentAction(S, step.id, 'bond').ok, true);
  assert.equal(cash - S.money.cash, bond.cost, 'bond quote = charge');
  assert.ok(!(step.parentIds || []).includes('player'), 'bond creates no legal parentage');
  /* Adoption refused without consent, fee not taken. */
  ex.rel.trust = 5; ex.rel.affection = 5; ex.rel.resentment = 90;
  const adopt = stepParentQuote(S, step.id, 'adopt');
  assert.equal(adopt.needsConsent, true);
  const cash2 = S.money.cash;
  assert.equal(stepParentAction(S, step.id, 'adopt').ok, false);
  assert.equal(S.money.cash, cash2);
  /* With consent: legal parent, ex duty for this child ends. */
  order.childIds.push(step.id);
  ex.rel.trust = 90; ex.rel.affection = 90; ex.rel.resentment = 0;
  assert.equal(stepParentAction(S, step.id, 'adopt').ok, true);
  assert.equal(cash2 - S.money.cash, adopt.cost, 'adoption quote = charge');
  assert.ok(step.parentIds.includes('player'));
  assert.ok(S.relations.childIds.includes(step.id));
  assert.ok(!order.childIds.includes(step.id), 'other birth parent support duty ended');
  const labels2 = familyTreeRows(S).find(r => r.id === 'children').entries.map(e => e.label);
  assert.ok(labels2.includes('Daughter (adopted)'));
}

/* Ex's new partner named once; summary line is plain and modelled. */
{
  const { S, ex, order } = life();
  const partner = createPerson(S, { gender: 'm', age: 40, role: 'spouse', nationality: 'usa', residenceCountry: 'usa' });
  S.people[partner.id] = partner; ex.spouseIds = [partner.id]; ex.maritalStatus = 'married';
  assert.ok(tickCoParentingMonthly(S).includes('ex-partner'));
  assert.ok(!tickCoParentingMonthly(S).includes('ex-partner'), 'named once');
  const sum = coparentSummary(S, order);
  assert.match(sum.line, /3 of 14 nights with you, 11 with \w+\./);
  assert.match(sum.line, /arrears can be taken from wages after 1 month, at most 50% of gross pay \(modelled\)/);
}

console.log('Weak28-B co-parenting/stepfamily: nights price support both ways, garnishment, triggers, relocation, holidays, teen voice, step-parent and adoption all hold.');
