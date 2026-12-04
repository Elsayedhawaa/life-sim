/* A closed business (dead: true) is on no screen that counts or warns, and an open one is always on all of them.
   Fixture: the two closed records from his May 1998 save (Hawaa Tech 7/1997, Hawaa Construction 12/1997), which kept a frozen
   lastPL and monthsLosing after they closed. */
import assert from 'node:assert/strict';
import { createNewLifeState } from '../src/core/schema.js';
import { businessesLastMonthNet } from '../src/systems/moneyTruth.js';
import { computeStakes } from '../src/systems/progressEngine.js';
import { openBusinesses } from '../src/systems/businessPremises.js';
import { buildSpouseReactionScene, buildBankCallScene, buildFriendJobScene } from '../src/systems/businessFate.js';

const s = createNewLifeState({ country: 'egy', seed: 7 });
const mk = (id, name, extra) => ({ id, name, typeId: 'roastery_chain', country: 'egy', figuresCurrency: 'egy', staff: [], history: [], level: 1, capitalInvested: 1000,
  lastPL: { year: 1998, month: 5, revenue: 100, costs: 90, tax: 0, net: 10 }, monthsLosing: 0, ...extra });
const open = mk('b_open', 'Hawaa Specialty');
const tech = mk('b_tech', 'Hawaa Tech', { dead: true, deathCause: 'closed for want of funding. It was 12,712 EGP short a month and its reserve held 0 EGP', monthsLosing: 32, lastPL: { year: 1997, month: 7, revenue: 0, costs: 12712, tax: 0, net: -12712 } });
const cons = mk('b_cons', 'Hawaa Construction', { dead: true, deathCause: 'closed for want of funding', monthsLosing: 26, lastPL: { year: 1997, month: 12, revenue: 0, costs: 21874, tax: 0, net: -21874 } });
s.career.businesses = [tech, cons, open];
s.career.business = tech;

const strip = businessesLastMonthNet(s);
assert.deepEqual(strip.perBusiness.map(r => r.name), ['Hawaa Specialty'], 'a closed business never appears in the strip');
assert.equal(strip.totalNet, 10, 'the total counts only open businesses');
assert.deepEqual(openBusinesses(s).map(b => b.name), ['Hawaa Specialty'], 'one list of open businesses');
const stakes = computeStakes(s).filter(x => x.section === 'Business');
assert.equal(stakes.filter(x => /Hawaa (Tech|Construction)/.test(x.title)).length, 0, 'a closed business has no stake card');

/* open businesses are always counted by the strip, and the strip and the openBusinesses list agree */
open.dead = false;
assert.equal(businessesLastMonthNet(s).perBusiness.length, openBusinesses(s).length);

/* the spouse card about a closed business never offers to trim its costs */
const spouse = { id: 'sp', firstName: 'Hoda', fullName: 'Hoda Test', rel: { affection: 80, trust: 60 }, alive: true };
const costBefore = tech.monthlyCost = 500;
const scene = buildSpouseReactionScene(s, tech, spouse);
assert.ok(scene && scene.choices.every(c => !/trim|cut costs/i.test(c.label)), 'no cost-cut choice on a closed business');
console.log('v224 closed business test: pass');

/* the card body does not stutter: "has closed, closed for want of funding" */
{
  const sc = buildSpouseReactionScene(s, tech, spouse);
  assert.ok(!/closed,? closed/i.test(sc.text), 'no "closed, closed" in the card body: ' + sc.text);
  assert.match(sc.text, /Hawaa Tech has closed for want of funding\. It was 12,712 EGP short a month and its reserve held 0 EGP, and the income it brought in is gone\./);
  assert.match(sc.text, /So that is that\. The business is gone, and the money went with it\. Let us see what is left\./);
  const other = buildSpouseReactionScene(s, { ...tech, deathCause: 'sold off after three missed payments' }, spouse);
  assert.match(other.text, /has closed, sold off after three missed payments, and the income/);
  console.log('v224 card wording: pass');
}

/* the bank-call card about a closed business says "closed" once too */
{
  const t2 = { ...tech, debtLocal: 4000, misses: 2 };
  const bank = buildBankCallScene(s, t2);
  assert.ok(bank && !/closed,? closed/i.test(bank.text), 'no "closed, closed" in the bank card: ' + (bank && bank.text));
  assert.match(bank.text, /^Hawaa Tech has closed for want of funding\. It was 12,712 EGP short a month and its reserve held 0 EGP\. Your bank is on the phone/);
  const bank2 = buildBankCallScene(s, { ...t2, deathCause: 'sold off after three missed payments' });
  assert.match(bank2.text, /^Hawaa Tech has closed, sold off after three missed payments\. Your bank/);
  console.log('v224 bank card wording: pass');
}

/* the friend job-offer card reads as clean sentences, same closed clause as the other two */
{
  const friend = { id: 'fr', firstName: 'Karim', fullName: 'Karim Test', alive: true, career: { employer: 'Fixture Hospital', title: 'Surgeon', track: 'medicine' }, rel: { affection: 70, trust: 60 } };
  const card = buildFriendJobScene(s, tech, friend);
  assert.ok(card && /^Hawaa Tech has closed for want of funding\. It was 12,712 EGP short a month and its reserve held 0 EGP\. Karim knows it\./.test(card.text), card && card.text);
  assert.ok(!/finished,/.test(card.text));
  console.log('v224 friend card wording: pass');
}
