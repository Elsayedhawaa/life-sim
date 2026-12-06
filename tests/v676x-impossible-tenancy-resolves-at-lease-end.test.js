// P4 ruling 4 (May 1998 save). A tenancy whose rent the tenant's pay cannot carry is grandfathered - it is not ended when the gate
// arrives - and it is settled at the next lease end ON THE RENEWAL CARD: the card says the rent, the pay, the share and the rent the
// home would let for, and offers the two honest ways out (let them go, or sell with them in place). A lease that has already ended
// gets the same card on the next render, because the card is built from the life.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLandlordSectionHtml } from '../src/ui/propertyLandlord.js';
import {
  tenancyOverLine, leaseRenewalScene, reconcileLeaseRenewalScenes, tickLandlordMonth, normalizeLandlordState,
  effectiveMonthlyRentNative, endTenancy, TENANT_MAX_RENT_SHARE
} from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function life({ rent = 30000, pay = 1000, monthsLeft = 6 } = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 91, birthYear: 1970 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 27; S.money.cash = 1e6;
  S.people.p_t = { id: 'p_t', firstName: 'Karim', lastName: 'Soliman', fullName: 'Karim Soliman', alive: true, age: 40, residenceCountry: 'egy', career: { employer: 'Dar Al Fouad Hospital', title: 'Nurse', monthlyIncomeNative: pay } };
  const p = { id: 'prop_v', name: 'Test Villa', shape: 'villa', country: 'egy', nativeValue: 4000000, valueLocal: 4000000, conditionPct: 90, rentedOut: true, tenantMode: 'long_term' };
  S.housing.properties = [p];
  const L = normalizeLandlordState(S, p);
  L.tenant = { personId: 'p_t', name: 'Karim Soliman', jobTitle: 'Nurse', employer: 'Dar Al Fouad Hospital', monthlyIncomeLocal: pay, reliability: 60, relationship: 50, monthsHere: 17, lateMonths: 8, arrearsLocal: 0, arrearsNoted: true, jobLost: false, graceMonthsLeft: 0, eviction: null };
  L.lease = { termMonths: 12, monthsLeft, count: 1, renewalOffered: false, rentNative: rent, signedYear: 1998 };
  L.deposit = { months: 1, amountLocal: 30000, held: true, returnedLocal: 0, keptLocal: 0 };
  return { S, p, L };
}
const card = S => (S.activeScene && /lease_renew_/.test(String(S.activeScene.key)) ? S.activeScene
  : (S.sceneQueue || []).find(q => q && /lease_renew_/.test(String(q.key))));

/* (a) the reading: over the line is the tenant's own pay, in one currency */
{
  const { S, p, L } = life();
  const line = tenancyOverLine(S, p, L.tenant);
  assert.equal(line.over, true, 'the rent is over 40% of their pay');
  assert.equal(line.payLocal, 1000, 'pay read in the player currency');
  assert.equal(line.needPayLocal, Math.round(effectiveMonthlyRentNative(S, p) / TENANT_MAX_RENT_SHARE), 'the pay the rent would need');
  const fits = life({ rent: 300, pay: 1000 });
  assert.equal(tenancyOverLine(fits.S, fits.p, fits.L.tenant).over, false, 'a rent inside the line is not over it');
}

/* (b) grandfathered: a month rolls and the tenancy is not ended, and the card says how far over it is */
{
  const { S, p, L } = life({ monthsLeft: 6 });
  tickLandlordMonth(S, p);
  assert.ok(normalizeLandlordState(S, p).tenant, 'the sitting tenant survives the month');
  const shown = renderLandlordSectionHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(shown, /Affordability: the rent is [\d.]+ times their pay/, 'the card says how far over the line it is');
}

/* (c) the lease end opens the card, and the card is the resolution */
{
  const { S, p, L } = life({ monthsLeft: 1 });
  tickLandlordMonth(S, p);
  assert.ok(normalizeLandlordState(S, p).tenant, 'the tick does not end the tenancy');
  assert.equal(normalizeLandlordState(S, p).lease.renewalOffered, true, 'the lease end opens the offer');
  const c = card(S);
  assert.ok(c, 'the renewal card stands');
  assert.match(String(c.text), /cannot be renewed at this rent/, 'it says the renewal is not possible: ' + String(c.text).slice(0, 300));
  assert.match(String(c.text), /\d+% of their pay/, 'and prints the share');
  assert.match(String(c.text), /over the 40% line/, 'and names the line');
  assert.ok(c.choices.some(x => /Let them go/.test(x.label)), 'let them go is offered: ' + c.choices.map(x => x.label).join(' | '));
  assert.ok(c.choices.some(x => /Sell the .* with the tenant in place/.test(x.label)), 'selling with them in place is offered');
  assert.ok(!c.choices.some(x => /Renew at the same rent/.test(x.label)), 'a renewal at a rent they cannot carry is not offered');
}

/* (d) a lease that has already ended gets the card on the next render, and the choice resolves it */
{
  const { S, p, L } = life({ monthsLeft: 0 });
  L.lease.renewalOffered = true;
  const ensured = reconcileLeaseRenewalScenes(S);
  assert.ok(ensured >= 1, 'the card is rebuilt for a standing renewal');
  const c = card(S);
  assert.ok(c && /cannot be renewed at this rent/.test(String(c.text)), 'an ended lease reads the resolution card: ' + String(c && c.text).slice(0, 200));
  c.choices.find(x => /Let them go/.test(x.label)).effect(S);
  assert.equal(normalizeLandlordState(S, p).tenant, null, 'letting them go ends the tenancy');
  assert.ok(S.journal.some(j => /40% line/.test(String(j.text))), 'and the diary says why');
}

console.log('v676x an impossible tenancy resolves at the lease end on the card: OK');
