/* The tenant line printed "0 late payments" beside "Owes 11,580", "There 7 months", and a Driver "earning" a salary after losing the job. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5; S.player.age = 28;
const tenant = (over) => ({ personId: 'p_x', name: 'Sophie Turner', jobTitle: 'Driver', employer: 'City Cabs', monthlyIncomeLocal: 20000, reliability: 48, relationship: 46, monthsHere: 7, lateMonths: 0, arrearsLocal: 11580, arrearsNoted: false, jobLost: true, graceMonthsLeft: 0, eviction: null, ...over });
const prop = (t) => ({ id: 'prop_1', name: 'Terrace', shape: 'villa', country: 'egy', valueLocal: 2000000, rentedOut: true, tenantMode: 'long_term', conditionPct: 90,
  landlord: { tenant: t, deposit: { months: 2, amountLocal: 20000, held: true, returnedLocal: 0, keptLocal: 0 }, lease: { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false }, damage: [], pendingMoves: [], voidMonths: 0, monthsSinceMaintenance: 3, baseValueLocal: 2000000, depositSettlement: null } });
const text = (t) => { S.housing.properties = [prop(t)]; return renderLandlordSectionHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
let x = text(tenant({}));
assert.ok(/Tenant: Sophie Turner , out of work, was a Driver/.test(x), 'a tenant out of work says so: ' + (x.match(/Tenant:.{0,120}/) || [''])[0]);
assert.ok(!/earning/.test(x), 'and earns nothing');
assert.ok(!/0 late payments/.test(x), 'no zero late payments beside money owed');
assert.ok(/In the property 7 months/.test(x) && !/There 7 months/.test(x));
assert.ok(/Owes 11,580/.test(x));
x = text(tenant({ jobLost: false, lateMonths: 3, arrearsLocal: 20000 }));
assert.ok(/Driver at City Cabs, earning/.test(x) && /3 late payments/.test(x), 'a tenant in work keeps the job and his late count');
console.log('v223 T-tenant: the tenant line reads true - OK');
