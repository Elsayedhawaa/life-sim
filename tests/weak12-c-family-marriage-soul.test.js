import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson, newCoupleRecord, syncCoupleToLegacy } from '../src/core/schema.js';
import { recordMarriageAssets, settleGameDivorce, settleChildSupportMonth, divorceBuyoutRequired, divorceLegalFee, requestSupportReview } from '../src/systems/divorceModel.js';
import { initiateDivorce, introducePartnerProspect, tickAdultChildDisagreement, buildAdultChildDisagreementScene, supportChildAfterSeparation, childSupportActionCost, teachChild } from '../src/systems/marriageFamilyEngine.js';
import { childFoodEquivalent } from '../src/systems/custodyCosts.js';
import { rememberDeed, createPromise, fulfillPromise, interactWithPerson, supportAmountLocal, handleNpcDeath, generateContextualLine } from '../src/systems/soulEngine.js';
import { tickSpouseAutonomy } from '../src/systems/spouseAutonomy.js';
import { personMind } from '../src/systems/personMind.js';

const life = (country = 'usa', seed = 77) => {
  const s = createNewLifeState({ country, seed }); ensureExtendedState(s);
  s.year = 2026; s.month = 6; s.player.age = 42; s.money.cash = 1000000; s.money.savings = 0;
  return s;
};
const marry = (s, opts = {}) => {
  const wife = createPerson(s, { gender: 'f', age: 40, role: 'spouse', nationality: s.country, residenceCountry: s.country, ...opts });
  s.people[wife.id] = wife;
  const c = newCoupleRecord(s, 'player', wife.id, { stage: 'married', country: s.country });
  s.marriage.couples.push(c); syncCoupleToLegacy(s, c); recordMarriageAssets(s, c);
  return [wife, c];
};
const kid = (s, wife, age = 8) => {
  const ch = createPerson(s, { gender: 'm', age, role: 'child', nationality: s.country, residenceCountry: s.country });
  ch.parentIds = ['player', wife.id]; s.people[ch.id] = ch; s.relations.childIds.push(ch.id);
  return ch;
};

/* Buyout quote equals charge: land counts, prenup pays fee only. */
{
  const s = life(); const [wife, c] = marry(s);
  s.housing.lands = [{ id: 'land1', name: 'Land', country: 'usa', valueInPlayerMoney: 400000, nativeValue: 400000 }];
  const quote = divorceBuyoutRequired(s, wife.id);
  assert.equal(quote, 206000, 'quote counts the kept land, the fee and half the equity');
  const before = s.money.cash;
  const order = settleGameDivorce(s, wife, c, { assetMode: 'buyout' });
  assert.equal(before - s.money.cash, quote, 'buyout cash taken equals the quote');
  assert.equal(order.spouseAward + order.legalFees, quote);
}
{
  const s = life(); const [wife, c] = marry(s);
  c.money.prenupSigned = true;
  s.housing.properties = [{ id: 'h1', name: 'House', country: 'usa', valueInPlayerMoney: 500000, nativeValue: 500000 }];
  assert.equal(divorceBuyoutRequired(s, wife.id), divorceLegalFee(s, c, false),
    'under a prenup the buyout gate asks for the legal fee, not half the home');
}
/* Egypt buyout: deferred mahr, qaima half and iddah are inside the quote. */
{
  const s = life('egy'); s.player.gender = 'm'; s.player.religion = 'muslim';
  s.housing.mode = 'owned';
  const [wife, c] = marry(s);
  c.money.mahrDeferred = 100000; c.money.mahrDeferredPaid = 0;
  c.money.qaimaSigned = true; c.money.qaimaValueLocal = 200000;
  const quote = divorceBuyoutRequired(s, wife.id);
  const before = s.money.cash + s.money.savings;
  const r = initiateDivorce(s, wife.id, 'standard', { confirmed: true, custody: 'shared', assetMode: 'buyout' });
  assert.equal(r.ok, true, r.msg);
  assert.equal(before - (s.money.cash + s.money.savings), quote,
    'Egypt buyout cash taken (mahr, qaima, iddah, fee, award) equals the quote');
  assert.equal((s.money.loans || []).some(l => l.purpose === 'divorce_cost'), false, 'no collections loan beside a solvent buyout');
}

/* Dead former spouse: support ends both ways, arrears owed are paid to the estate (weak20-d), custody full-time. */
{
  const s = life(); s.career.job = { monthlyGross: 10000 };
  const [wife] = marry(s); const child = kid(s, wife);
  assert.equal(initiateDivorce(s, wife.id, 'standard', { confirmed: true, custody: 'spouse' }).ok, true);
  const o = s.marriage.divorceOrders[0];
  assert.ok(o.monthlySupport > 0); assert.equal(childFoodEquivalent(s), 0.8 * 3 / 14); /* weak15-d: an 8-year-old eats 0.8 of an adult basket, before the 3/14 custody share */
  o.arrears = 500;
  wife.alive = false;
  const exSavings = wife.career.savingsLocal || 0;
  const pay = settleChildSupportMonth(s, 100000);
  assert.deepEqual(pay, { outgoing: 500, incoming: 0 }, 'no monthly support to a dead former spouse; the 500 arrears owed go to her estate (weak20-d)');
  assert.equal(wife.career.savingsLocal || 0, exSavings + 500, 'arrears land in the estate savings record');
  assert.equal(o.arrears, 0, 'arrears cleared by the estate payment');
  assert.equal(o.active, false);
  assert.equal(childFoodEquivalent(s), 0.8, 'child eats here full time once the other parent has died (0.8 age share, weak15-d)');
  const journals = s.journal.filter(j => j.text.includes('Child support with')).length;
  settleChildSupportMonth(s, 100000);
  assert.equal(s.journal.filter(j => j.text.includes('Child support with')).length, journals, 'ended support is named once');
  assert.equal(requestSupportReview(s, o.id).ok, false, 'no review of an ended order');
}
{
  const s = life(); const [wife] = marry(s); const child = kid(s, wife);
  child.householdWith = wife.id; child.custody = { arrangement: 'spouse', otherParentId: wife.id, playerNightsPer14: 3 };
  handleNpcDeath(s, wife);
  assert.equal(child.householdWith, 'player', 'child does not stay in a dead parent household');
  assert.equal(child.custody.playerNightsPer14, 14);
}

/* Adult children argue about more than university; dead/minor scenes refuse. */
{
  const topics = new Set();
  for (let seed = 0; seed < 200; seed++) {
    const s = life('usa', seed); s.activeScene = null; s.sceneQueue = [];
    const ch = createPerson(s, { age: 22, role: 'child', residenceCountry: 'usa' });
    s.people[ch.id] = ch; s.relations.childIds = [ch.id];
    tickAdultChildDisagreement(s);
    const sc = s.activeScene?.adultChildDisagreement ? s.activeScene
      : (s.sceneQueue || []).find(x => x.adultChildDisagreement);
    if (sc) topics.add(sc.adultChildDisagreement.topicId);
  }
  assert.ok(topics.size > 1, `adult-child topics vary, saw ${[...topics]}`);
  const s = life(); const ch = createPerson(s, { age: 17, role: 'child', residenceCountry: 'usa' });
  s.people[ch.id] = ch;
  assert.equal(buildAdultChildDisagreementScene(s, ch.id, 'work', 1), null, 'no adult disagreement for a minor');
  ch.age = 24; const scene = buildAdultChildDisagreementScene(s, ch.id, 'work', 1);
  ch.alive = false; const aff = ch.rel.affection;
  scene.choices[0].effect(s);
  assert.equal(ch.rel.affection, aff, 'a dead adult child does not react to the choice');
}

/* Spouse autonomy: untold spending varies in size; a dead baby blocks nothing. */
{
  const costs = new Set();
  for (let seed = 0; seed < 60; seed++) {
    const s = life('usa', seed); s.money.cash = 10000000;
    const [wife] = marry(s); const m = personMind(s, wife); m.thrift = 10;
    wife.residenceCountry = 'usa';
    for (let i = 0; i < 36 && !wife.untoldSpending?.length; i++) {
      tickSpouseAutonomy(s); s.month++; if (s.month > 12) { s.month = 1; s.year++; }
    }
    if (wife.untoldSpending?.length) costs.add(wife.untoldSpending[0].costLocal);
  }
  assert.ok(costs.size > 1, `untold spending sizes vary, saw ${[...costs]}`);
}
{
  const s = life(); const [wife] = marry(s); const m = personMind(s, wife);
  Object.assign(m, { wantsChildren: true, family: 90, thrift: 50, ambition: 10, adventure: 10, independence: 10 });
  wife.age = 30; wife.rel.trust = 90; wife.rel.respect = 90; wife.rel.affection = 90;
  const dead = kid(s, wife, 0); dead.alive = false;
  let asked = false;
  for (let i = 0; i < 240 && !asked; i++) {
    wife.rel.lastContactYear = s.year; wife.rel.lastContactMonth = s.month;
    tickSpouseAutonomy(s);
    asked = m.pending?.kind === 'kids';
    if (m.pending && !asked) m.pending = null;
    m.lastDecision = null;
    s.month++; if (s.month > 12) { s.month = 1; s.year++; }
  }
  assert.equal(asked, true, 'spouse still raises children after a baby died');
}

/* Memory: the dead form none, identical deeds in one month are one memory. */
{
  const s = life(); const p = createPerson(s, { age: 30, role: 'friend', residenceCountry: 'usa' });
  s.people[p.id] = p;
  rememberDeed(s, p, 'visited', 'Spent quality time together.', { affection: 5 });
  rememberDeed(s, p, 'visited', 'Spent quality time together.', { affection: 5 });
  assert.equal(p.rel.memories.filter(x => x.summary === 'Spent quality time together.').length, 1);
  const pr = createPromise(s, p, 'money_help', 'Help with rent', 100, 12);
  p.alive = false;
  const memCount = p.rel.memories.length; const aff = p.rel.affection;
  rememberDeed(s, p, 'gift', 'A gift.', { affection: 10 });
  assert.equal(p.rel.memories.length, memCount, 'no post-mortem memory');
  assert.equal(p.rel.affection, aff, 'dead regard does not move');
  assert.equal(fulfillPromise(s, p, pr.id).ok, false, 'no paying a promise into a dead record');
  assert.equal(createPromise(s, p, 'money_help', 'More', 50, 12), null);
}
/* Contextual line: stable in a year, other words in later years. */
{
  const s = life(); const p = createPerson(s, { age: 40, role: 'sibling', residenceCountry: 'usa' });
  s.people[p.id] = p;
  rememberDeed(s, p, 'broke_promise', 'You broke your word about the loan.', { weight: 3 });
  const lines = new Set();
  for (let y = 2026; y < 2036; y++) { s.year = y; lines.add(generateContextualLine(s, p)); }
  assert.ok(lines.size > 1, 'the same memory is not quoted word-for-word for a decade');
}

/* Repeat taps are not repeat afternoons; support charges its printed amount once. */
{
  const s = life(); s.player.age = 30;
  const p = createPerson(s, { age: 30, role: 'friend', residenceCountry: 'usa' });
  s.people[p.id] = p; p.rel.resentment = 60;
  assert.equal(interactWithPerson(s, p.id, 'talk_visit').ok, true);
  const aff1 = p.rel.affection;
  interactWithPerson(s, p.id, 'talk_visit');
  const aff2 = p.rel.affection;
  interactWithPerson(s, p.id, 'talk_visit');
  assert.equal(p.rel.affection, aff2, 'third tap in a month gains nothing');
  assert.ok(aff2 > aff1, 'one small repeat gain still lands');
  const amt = supportAmountLocal(s); const cash = s.money.cash;
  assert.equal(interactWithPerson(s, p.id, 'financial_support').ok, true);
  assert.equal(cash - s.money.cash, amt, 'Send Support charges the printed amount');
  assert.equal(interactWithPerson(s, p.id, 'financial_support').ok, false, 'support sent once a month');
  assert.equal(interactWithPerson(s, p.id, 'reconcile').ok, true);
  const resent = p.rel.resentment;
  assert.equal(interactWithPerson(s, p.id, 'reconcile').ok, false);
  assert.equal(p.rel.resentment, resent, 'clearing the air once a month');
}

/* Child actions: printed price charged, adult education funding priced, abroad teaching refused. */
{
  const s = life(); const [wife] = marry(s); const child = kid(s, wife, 10);
  const cost = childSupportActionCost(s, 'gift'); const cash = s.money.cash;
  assert.equal(supportChildAfterSeparation(s, child.id, 'gift').ok, true);
  assert.equal(cash - s.money.cash, cost, 'gift charges the printed price');
  child.age = 30;
  assert.equal(supportChildAfterSeparation(s, child.id, 'education').ok, true, 'funding an adult child education stays allowed, at the printed price');
  child.age = 10; child.residenceCountry = 'gbr';
  assert.equal(teachChild(s, child.id).ok, false, 'no table teaching across countries');
}

/* A dead spouse on a legacy list does not block meeting someone new. */
{
  const s = life(); s.player.gender = 'm';
  const dead = createPerson(s, { gender: 'f', age: 40, role: 'widowed_spouse', residenceCountry: 'usa' });
  dead.alive = false; s.people[dead.id] = dead; s.relations.spouseIds = [dead.id];
  const r = introducePartnerProspect(s, 'social');
  assert.equal(r.ok, true, r.msg);
  assert.equal(r.partner.gender, 'f', 'partner path stays opposite-sex as decided');
}

console.log('weak12-c: buyout quote=charge (land/prenup/mahr), dead-ex support ends, custody full-time, adult topics vary, spouse autonomy varies, memory dead/dedupe, repeat caps, printed prices charged.');
