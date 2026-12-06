// P4 item 3 (play tester, May 1998 save, pin af5bffd0): the diary said Sophie Turner had found a job "and is paying the rent on
// ... in full again", and over the months that followed she missed the rent three more times with nothing said, while the card's
// late payments climbed from 6 to 9 and the balance stayed at 536,702 (it is above the six-month cap, so nothing is added to it).
//
// Three faults, one class: a money claim that is not true, and a change that says nothing.
// (a) The return-to-work line claimed the rent was being paid. It now states what the job does to the rent and names the back rent.
// (b) A miss at the cap repeated a balance that had not moved, as if it had. It now says the rent did not come in and that the
//     balance is at the cap.
// (c) A miss after a clean month was silent unless it happened to be the sixth. It is said now, so a claim about paying is
//     always followed by the truth when it breaks.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { rand } from '../src/core/rng.js';
import { tickLandlordMonth, landlordRentForMonth, arrearsCeilingLocal, effectiveMonthlyRentLocal, tenantArrearsLocal, setTenancyArrearsLocal } from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function saveLike(over = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 41, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28; S.pacing = 'monthly'; S.money.cash = 2197204;
  S.people['p_sophie'] = { id: 'p_sophie', firstName: 'Sophie', lastName: 'Turner', alive: true, age: 34, career: { employer: 'John Lewis', jobTitle: 'Shop assistant', monthlyIncomeNative: 0, previousIncomeNative: 40000 } };
  const tenant = {
    personId: 'p_sophie', name: 'Sophie Turner', jobTitle: 'Shop assistant', employer: 'John Lewis',
    monthlyIncomeLocal: 0, reliability: 52, relationship: 50, monthsHere: 40, lateMonths: 6, arrearsLocal: 536702,
    arrearsNoted: true, jobLost: true, graceMonthsLeft: 0, eviction: null, ...over
  };
  S.housing.properties = [{
    id: 'prop_84', name: 'New Town Georgian Terrace', shape: 'terrace', country: 'gbr', valueLocal: 900000, nativeValue: 900000, valueBaseLocal: 900000,
    rentedOut: true, tenantMode: 'long_term', conditionPct: 60, nativeMonthlyRent: 11643,
    landlord: { tenant, deposit: { months: 1, amountLocal: 11643, held: true, returnedLocal: 0, keptLocal: 0 }, lease: { termMonths: 12, monthsLeft: 6, count: 1, renewalOffered: false, rentNative: 11643, legacyRentFrozen: true }, damage: [], pendingMoves: [], voidMonths: 0, monthsSinceMaintenance: 2, baseValueLocal: 900000, depositSettlement: null }
  }];
  /* a3 - the rent these arrears were booked at, in the player's money: the month's charge on this home. */
  S.housing.properties[0].landlord.tenant.arrearsBookedRentLocal = effectiveMonthlyRentLocal(S, S.housing.properties[0]);
  return S;
}
const lines = (S, re) => (S.journal || []).filter(e => re.test(String(e.text)));

/* (a) A tenant back in work: the line says what the job does to the rent, never that the rent is being paid. */
{
  let found = null, S = null;
  for (let st = 1; st < 4000 && !found; st += 1) {
    const C = structuredClone(saveLike());
    C.rngState = st;
    tickLandlordMonth(C, C.housing.properties[0], null);
    const hit = lines(C, /found a new job at /);
    if (hit.length) { found = hit; S = C; }
  }
  assert.ok(found && found.length === 1, 'a tenant who finds work gets one line about it');
  const text = String(found[0].text);
  assert.ok(!/paying the rent/.test(text), 'the line does not claim the rent is being paid: ' + text);
  assert.ok(!/in full again/.test(text), 'and not "in full again": ' + text);
  assert.match(text, /found a new job at /, 'it says who took them on: ' + text);
  assert.match(text, /(Their pay covers the .* rent on New Town Georgian Terrace again from this month|does not cover the .* rent on New Town Georgian Terrace)/, 'it says whether the pay covers the rent: ' + text);
  assert.match(text, /The 536,702 EGP of back rent is still owed\./, 'and names the back rent a new job does not clear: ' + text);
  const t = S.housing.properties[0].landlord.tenant;
  assert.equal(tenantArrearsLocal(S, S.housing.properties[0], t), 536702, 'the back rent is untouched by the job line');
}

/* (b) A miss while the balance is at the cap: the rent did not come in, and the balance did not grow. The line says both. */
function lateState(over) {
  const S = saveLike({ jobLost: false, monthlyIncomeLocal: 120000, lateMonths: 6, ...over });
  S.people.p_sophie.career.monthlyIncomeNative = 120000;
  const prop = S.housing.properties[0];
  setTenancyArrearsLocal(S, prop, prop.landlord.tenant, arrearsCeilingLocal(S, prop));
  return { S, prop };
}
function stateRollingOver(limit) {
  for (let st = 1; st < 100000; st += 1) if (rand({ rngState: st }) > limit) return st;
  throw new Error('no rng state over ' + limit);
}
function stateRollingUnder(limit) {
  for (let st = 1; st < 100000; st += 1) if (rand({ rngState: st }) < limit) return st;
  throw new Error('no rng state under ' + limit);
}
{
  /* The first miss after a clean month, with the balance already at the cap: this is the month the player is told the rent did not
     come in and why the figure he watches did not move. */
  const { S, prop } = lateState({ lateMonths: 7, paidOnTimeLastMonth: true });
  const cap = arrearsCeilingLocal(S, prop);
  assert.equal(tenantArrearsLocal(S, prop, prop.landlord.tenant), cap, 'the balance sits exactly at the six-month cap');
  S.rngState = stateRollingUnder(0.1);
  const before = tenantArrearsLocal(S, prop, prop.landlord.tenant);
  const r = landlordRentForMonth(S, prop);
  assert.equal(r.amount, 0, 'the rent did not land this month');
  assert.equal(prop.landlord.tenant.lateMonths, 8, 'the miss is counted on the card');
  assert.equal(tenantArrearsLocal(S, prop, prop.landlord.tenant), before, 'the balance does not grow past the cap');
  const hit = lines(S, /did not pay the .* rent on New Town Georgian Terrace/);
  assert.equal(hit.length, 1, 'one line says the rent did not come in: ' + (S.journal || []).map(e => e.text).join(' | '));
  const text = String(hit[0].text);
  assert.match(text, /already at the six-month cap, so it does not grow/, 'and says why the balance did not move: ' + text);
  assert.match(text, /this month\./, 'and what it costs him: ' + text);
  assert.ok(!/now owed/.test(text), 'it does not repeat an unchanged balance as if it had grown: ' + text);
}

/* (c) A miss after a clean month is said, even when the count is nowhere near the sixth. */
{
  const { S, prop } = lateState({ lateMonths: 7 });
  setTenancyArrearsLocal(S, prop, prop.landlord.tenant, 0); /* below the cap, so the balance grows and the ordinary line applies */
  prop.landlord.tenant.paidOnTimeLastMonth = true;
  S.rngState = stateRollingUnder(0.1);
  const r = landlordRentForMonth(S, prop);
  assert.equal(prop.landlord.tenant.lateMonths, 8, 'the eighth miss');
  assert.ok(r.amount === 0);
  const hit = lines(S, /did not pay the .* rent on New Town Georgian Terrace/);
  assert.equal(hit.length, 1, 'a miss after a clean month is said: ' + (S.journal || []).map(e => e.text).join(' | '));
  assert.match(String(hit[0].text), /now owed/, 'with the balance it has grown to: ' + String(hit[0].text));
  assert.equal(prop.landlord.tenant.paidOnTimeLastMonth, false, 'and the clean month is behind us');
}

/* (c2) v676u: a second miss in a row is said as well. The old rule kept the diary quiet until the sixth miss, which left a tenancy
   that never caught up with three lines for nineteen missed months. */
{
  const { S, prop } = lateState({ lateMonths: 7 });
  prop.landlord.tenant.paidOnTimeLastMonth = false;
  prop.landlord.tenant.capLineMonth = S.year * 12 + S.month - 1; /* the first miss at the cap was said last month: this is the one after it */
  S.rngState = stateRollingUnder(0.1);
  landlordRentForMonth(S, prop);
  assert.equal(prop.landlord.tenant.lateMonths, 8, 'the eighth miss');
  assert.equal(lines(S, /did not pay the .* rent on/).length, 1, 'a second miss in a row is said too: ' + (S.journal || []).map(e => e.text).join(' | '));
}

/* (c3) An on-time month records that it was paid, which is what makes the next miss worth saying. */
{
  const { S, prop } = lateState({ lateMonths: 3, paidOnTimeLastMonth: false });
  setTenancyArrearsLocal(S, prop, prop.landlord.tenant, 0);
  S.rngState = stateRollingOver(0.999);
  const r = landlordRentForMonth(S, prop);
  assert.equal(r.amount, Math.round(effectiveMonthlyRentLocal(S, prop) * 0.88), 'the rent lands in full, net of the management cut');
  assert.equal(prop.landlord.tenant.paidOnTimeLastMonth, true, 'and the month is recorded as paid');
}
