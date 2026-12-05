// P4 follow-up. The rent in force is priced off the home's value when the lease is set, so a home whose value is CORRECTED while the
// lease runs charges a rent the game no longer believes. The rule is a flag, not a ratio, and the flag is only ever set by a
// correction: a renovation, an improvement or a market move raises or lowers a value honestly and must never reprice a rent.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { findTenant, normalizeLandlordState, renewLease, effectiveMonthlyRentNative, marketMonthlyRentNative, correctedRentAtLeaseEvent, tickLandlordMonth, maintainProperty } from '../src/systems/propertyLandlord.js';
import { setPropertyValueLocal } from '../src/systems/propertyValue.js';
import { reconcileLeaseRenewalScenes } from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function letHome(value = 400000) {
  const S = createNewLifeState({ country: 'egy', seed: 77, birthYear: 1970 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28; S.money.cash = 1e6;
  const p = { id: 'p1', name: 'Test Flat', shape: 'flat', country: 'egy', nativeValue: value, valueLocal: value, conditionPct: 100, rentedOut: true, tenantMode: 'long_term' };
  S.housing.properties = [p];
  assert.ok(findTenant(S, p, { postNow: true }).ok, 'the home is let');
  return { S, p };
}
const renew = (S, p) => { const L = normalizeLandlordState(S, p); L.lease.monthsLeft = 0; L.lease.renewalOffered = true; return renewLease(S, p.id, 'same'); };

/* (a) a correction marks the home and moves nothing by itself; the next lease event puts the rent on the corrected value */
{
  const { S, p } = letHome();
  const rentBefore = effectiveMonthlyRentNative(S, p);
  p.nativeValue = Math.round(p.nativeValue * 1.2);
  setPropertyValueLocal(S, p, { correction: true });
  assert.equal(p.rentStaleValue, true, 'a correction marks the rent stale');
  assert.equal(effectiveMonthlyRentNative(S, p), rentBefore, 'and nothing moves mid-lease');
  assert.ok(marketMonthlyRentNative(S, p) > rentBefore, 'the market rent off the corrected value is higher');

  renew(S, p);
  assert.equal(effectiveMonthlyRentNative(S, p), marketMonthlyRentNative(S, p), 'the rent in force is the market rent off the corrected value');
  assert.equal(p.rentStaleValue, undefined, 'the mark cleared');
  assert.ok(S.journal.some(j => /worked out from a value that was wrong, so it now follows the corrected one: [\d,]+ EGP a month becomes [\d,]+ EGP/.test(String(j.text))), 'the diary says why, with both figures');

  const settled = effectiveMonthlyRentNative(S, p);
  renew(S, p);
  assert.equal(effectiveMonthlyRentNative(S, p), settled, 'a second renewal with no further correction moves nothing');
}

/* (b) an ordinary value change is not a correction: no mark, no move, ever - the case that bit us */
{
  const { S, p } = letHome();
  const rentBefore = effectiveMonthlyRentNative(S, p);
  p.nativeValue = Math.round(p.nativeValue * 1.25);
  setPropertyValueLocal(S, p);
  assert.equal(p.rentStaleValue, undefined, 'an ordinary value change sets no mark');
  maintainProperty(S, p.id);
  for (let i = 0; i < 6; i += 1) { S.month = 6 + i; tickLandlordMonth(S, p); }
  assert.equal(effectiveMonthlyRentNative(S, p), rentBefore, 'a home that was never corrected keeps its rent through maintain and six ticks');
  assert.equal(p.rentStaleValue, undefined, 'and still carries no mark');
}

/* (c) a home never corrected is untouched, and the hook is a no-op */
{
  const { S, p } = letHome();
  const rentBefore = effectiveMonthlyRentNative(S, p);
  assert.equal(p.rentStaleValue, undefined, 'a let home starts with no mark');
  renew(S, p);
  assert.equal(effectiveMonthlyRentNative(S, p), rentBefore, 'an ordinary renewal keeps the rent');
  assert.equal(correctedRentAtLeaseEvent(S, p, normalizeLandlordState(S, p)), null, 'the hook does nothing for an unmarked home');
}

/* (d) the renewal card says it in plain words, with both figures, and the buttons carry the number the engine will sign */
{
  const { S, p } = letHome();
  p.nativeValue = Math.round(p.nativeValue * 1.2);
  setPropertyValueLocal(S, p, { correction: true });
  const L = normalizeLandlordState(S, p);
  L.lease.monthsLeft = 0; L.lease.renewalOffered = true;
  reconcileLeaseRenewalScenes(S);
  const card = S.activeScene;
  assert.ok(card && /^lease_renew_/.test(String(card.key)), 'the renewal card is up');
  const text = String(card.text).replace(/\s+/g, ' ');
  assert.match(text, /This home's value was worked out wrongly, so at this renewal the rent follows the corrected one: [\d,]+ EGP a month becomes [\d,]+ EGP/, 'the card carries the correction with both figures: ' + text.slice(0, 300));
  const before = text.match(/([\d,]+) EGP a month becomes ([\d,]+) EGP/);
  assert.ok(before && before[1] !== before[2], 'the two figures differ: ' + (before && before[0]));
  assert.ok(card.choices[0].label.includes(before[2]), 'the first button carries the corrected rent, not the old one: ' + card.choices[0].label);
}

console.log('v676ab a corrected value moves the rent at the lease event, and nothing else does: OK');
