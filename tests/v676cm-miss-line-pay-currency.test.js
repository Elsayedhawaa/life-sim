// v676cm - THE MISS LINE PRINTS THE PAY IN THE MONEY IT IS IN.
// Found in the v676ci render: a UK tenancy in an Egyptian save printed "They earn 5,356 GBP a month" - 5,356 is her pay in EGP,
// labelled with the home's currency. missReasonClause formatted the player-money figure (rentPayRatio's payLocal) with the home's
// country code, so every tenancy abroad whose pay is over a third of the rent read a wage in the wrong currency.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { normalizeLandlordState, missReasonClause, tenancyOverLine } from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

const S = createNewLifeState({ country: 'egy', seed: 33, birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 28;
const v = 900000;
const p = { id: 'prop_l', name: 'London Flat', shape: 'apartment', country: 'gbr', city: 'London', valueLocal: v, nativeValue: v, valueYear: 1998,
  conditionPct: 80, rentedOut: true, tenantMode: 'long_term', areaM2: 80, rooms: 2, footprintM2: 80 };
S.housing.properties = [p]; S.housing.currentHomeId = 'elsewhere';
const st = normalizeLandlordState(S, p);
st.tenant = { personId: 'tp', name: 'Sophie Turner', jobTitle: 'Driver', employer: 'Firm', monthlyIncomeNative: 1013, reliability: 52,
  relationship: 55, monthsHere: 20, lateMonths: 6, arrearsLocal: 5000, arrearsNoted: true, jobLost: false, graceMonthsLeft: 0, eviction: null };
st.lease = { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false, rentNative: 2202, signedYear: 1998, legacyRentFrozen: { year: 1998, month: 5 } };
p.nativeMonthlyRent = 2202;
S.people = { tp: { id: 'tp', firstName: 'Sophie', fullName: 'Sophie Turner', alive: true, age: 33, role: 'tenant',
  nationality: 'gbr', residenceCountry: 'gbr', career: { title: 'Driver', employer: 'Firm', wageModel: 1, monthlyIncomeNative: 1013 }, rel: {}, traits: {} } };
S.journal = []; S.sceneQueue = []; S.activeScene = null;

const over = tenancyOverLine(S, p, st.tenant);
assert.ok(over.payLocal > 0, 'her pay converts into the player\'s money');
assert.ok(over.rentLocal > over.payLocal / 3, 'and the rent is over a third of it, which is when the line names the pay');
const line = missReasonClause(S, p, st.tenant);
assert.ok(new RegExp(`${over.payLocal.toLocaleString('en-US')} EGP`).test(line), `the pay is printed in the money it is in: ${line}`);
assert.ok(!/GBP/.test(line), `and not labelled with the home's currency: ${line}`);
console.log('v676cm miss-line-pay-currency: ok');
