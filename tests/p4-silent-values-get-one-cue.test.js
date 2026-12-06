// P4 item 7 (play tester, May 1998 save): condition falls every month and tenancy standing moves with every rent outcome, with nothing
// in the diary. Both decide money: the rent a home commands (0.55 + 0.5 x condition of market), the sale price (0.72 + 0.28 x
// condition), and whether a renewal is accepted (0.55 + standing/200 - raise/20). The ruling: one line when condition crosses below
// 70, one when it reaches its 25 floor, one when the standing word changes band. The monthly drift itself stays on the card.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { rand } from '../src/core/rng.js';
import { tickLandlordMonth, landlordRentForMonth, tenancyStandingWord } from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const lines = (S, re) => (S.journal || []).filter(e => re.test(String(e.text)));

function saveLike(over = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 41, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28; S.money.cash = 2197204;
  S.people.p_karim = { id: 'p_karim', firstName: 'Karim', lastName: 'Soliman', alive: true, age: 40, career: { employer: 'Dar Al Fouad', jobTitle: 'Nurse', monthlyIncomeNative: 112069 } };
  S.housing.properties = [{
    id: 'prop_1751', name: 'Custom-Built Villa', shape: 'villa', country: 'egy', valueLocal: 13056469, nativeValue: 13056469, valueBaseLocal: 9000000,
    rentedOut: true, tenantMode: 'long_term', conditionPct: 72, nativeMonthlyRent: 73513, monthsSinceMaintenance: 2,
    landlord: { tenant: { personId: 'p_karim', name: 'Karim Soliman', jobTitle: 'Nurse', employer: 'Dar Al Fouad', monthlyIncomeLocal: 112069, reliability: 48, relationship: 60, monthsHere: 17, lateMonths: 8, arrearsLocal: 0, arrearsNoted: true, jobLost: false, graceMonthsLeft: 0, eviction: null, ...over }, deposit: { months: 2, amountLocal: 140086, held: true }, lease: { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false, rentNative: 73513, legacyRentFrozen: true }, damage: [], pendingMoves: [], voidMonths: 0, baseValueLocal: 9000000, depositSettlement: null }
  }];
  return S;
}
function stateRollingUnder(limit) {
  for (let st = 1; st < 100000; st += 1) if (rand({ rngState: st }) < limit) return st;
  throw new Error('no state');
}
function stateRollingOver(limit) {
  for (let st = 1; st < 100000; st += 1) if (rand({ rngState: st }) > limit) return st;
  throw new Error('no state');
}

/* (1) Crossing below 70: one line, naming what the shape costs, and never again while it stays down. */
{
  const S = saveLike();
  S.rngState = stateRollingOver(0.999);
  const prop = S.housing.properties[0];
  let ticks = 0;
  while (prop.conditionPct >= 70 && ticks < 10) { tickLandlordMonth(S, prop, null); ticks += 1; }
  assert.ok(prop.conditionPct < 70, 'the home fell below 70%: ' + prop.conditionPct);
  const hit = lines(S, /has slipped under 70% condition/);
  assert.equal(hit.length, 1, 'one line when it crosses: ' + (S.journal || []).map(e => e.text).join(' | '));
  assert.match(String(hit[0].text), /lets for about .* a month and sells for about \d+% of its value/, 'and it names what the shape costs: ' + String(hit[0].text));
  for (let i = 0; i < 6; i += 1) tickLandlordMonth(S, prop, null);
  assert.equal(lines(S, /has slipped under 70% condition/).length, 1, 'and it is not repeated month after month');
}

/* (2) The floor: the number stops moving, so the diary says so, once. */
{
  const S = saveLike();
  S.rngState = stateRollingOver(0.999);
  const prop = S.housing.properties[0];
  prop.conditionPct = 26;
  let ticks = 0;
  while (prop.conditionPct > 25 && ticks < 10) { tickLandlordMonth(S, prop, null); ticks += 1; }
  assert.equal(prop.conditionPct, 25, 'condition reaches its floor');
  const hit = lines(S, /is at its floor of 25% condition|down to 25% condition/);
  assert.equal(hit.length, 1, 'one line says it will not fall further: ' + (S.journal || []).map(e => e.text).join(' | '));
  tickLandlordMonth(S, prop, null);
  assert.equal(lines(S, /25% condition/).length, 1, 'and never again');
}

/* (3) The standing word: one line when the band changes, naming why and what it decides. */
{
  const S = saveLike({ relationship: 51 });
  const prop = S.housing.properties[0];
  assert.equal(tenancyStandingWord(51), 'fair', 'the word comes from one owner');
  S.rngState = stateRollingUnder(0.1);
  const r = landlordRentForMonth(S, prop);
  assert.equal(r.amount, 0, 'a missed month');
  assert.equal(Math.round(prop.landlord.tenant.relationship), 47, 'the standing falls with the miss');
  const hit = lines(S, /tenancy standing at Custom-Built Villa has slipped to strained/);
  assert.equal(hit.length, 1, 'one line says the word changed: ' + (S.journal || []).map(e => e.text).join(' | '));
  assert.match(String(hit[0].text), /the rent was missed/, 'it names why');
  assert.match(String(hit[0].text), /whether they accept a rent rise at the next renewal/, 'and what it decides');
  /* and a month that stays in the band says nothing more */
  const before = (S.journal || []).length;
  S.rngState = stateRollingUnder(0.1);
  landlordRentForMonth(S, prop);
  assert.equal((S.journal || []).filter(e => /tenancy standing at/.test(String(e.text))).length, 1, 'no second line while the word holds');
  assert.ok((S.journal || []).length >= before, 'the miss itself may still be said');
}

/* (4) Coming back up over a band is said too. */
{
  const S = saveLike({ relationship: 49 });
  const prop = S.housing.properties[0];
  S.rngState = stateRollingOver(0.999);
  const r = landlordRentForMonth(S, prop);
  assert.ok(r.amount > 0, 'the rent landed');
  const hit = lines(S, /has come back up to fair/);
  assert.equal(hit.length, 1, 'one line when the word comes back up: ' + (S.journal || []).map(e => e.text).join(' | '));
}
