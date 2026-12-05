/* A let villa with no tenant read "(let to a tenant)" on its row and "No tenant right now ... the empty flat" on its card. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5; S.player.age = 28;
const prop = (shape, tenant) => ({ id: 'prop_1', name: 'Villa K', shape, country: 'egy', areaM2: shape === 'villa' ? 200 : 90, valueLocal: 2000000, rentedOut: true, tenantMode: 'long_term', conditionPct: 90, monthsLeft: 0,
  landlord: { tenant, deposit: { months: 0, amountLocal: 0, held: false, returnedLocal: 0, keptLocal: 0 }, lease: { termMonths: 12, monthsLeft: 0, count: 0, renewalOffered: false }, damage: [], pendingMoves: [], voidMonths: 2, monthsSinceMaintenance: 3, baseValueLocal: 2000000, depositSettlement: null } });
const flat = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
S.housing.properties = [prop('villa', null)];
let row = flat(renderRealEstateTabHtml(S, {})), card = flat(renderLandlordSectionHtml(S));
assert.ok(/No tenant right now/.test(card), 'the card says it is empty');
assert.ok(!/let to a tenant/.test(row), 'so the row does not say it is let to a tenant: ' + (row.match(/Villa K.{0,300}/) || [''])[0]);
assert.ok(/let, no tenant yet/.test(row));
assert.ok(/the empty villa still costs/.test(card) && !/empty flat/.test(card), 'a villa is not a flat');
S.housing.properties = [prop('apartment', null)];
assert.ok(/the empty flat still costs/.test(flat(renderLandlordSectionHtml(S))), 'a flat is still a flat');
S.housing.properties = [prop('villa', { personId: 'p_x', name: 'Karim', jobTitle: 'Nurse', employer: 'Hospital', monthlyIncomeLocal: 20000, reliability: 60, relationship: 60, monthsHere: 3, lateMonths: 0, arrearsLocal: 0, jobLost: false, graceMonthsLeft: 0, eviction: null })];
row = flat(renderRealEstateTabHtml(S, {}));
assert.ok(/let to a tenant/.test(row) && !/no tenant yet/.test(row), 'with a tenant the row says so');
console.log('v223 T-void: the property row and its card agree - OK');
