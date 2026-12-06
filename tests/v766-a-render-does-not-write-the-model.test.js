/* v766 - THE RENDER WROTE TO THE MODEL. Drawing the Businesses list called listBranches -> resolveBusiness -> migrateBusinesses,
   which normalised every business in the save as the screen printed it. A stored record with no mode came back as full time and
   its owner hours went 18 -> 40 between one render and the next, so the model changed under a player who only looked at a screen.
   The fix: load migrates (gameLoop) and creation normalises (normalizeBusiness); a reader reads what is stored. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { managementCapacityInfo } = await import('../src/systems/businessCapacity.js');
const { renderBusinessesScreen } = await import('../src/ui/businessScreens.js');
const { renderWorkTabHtml } = await import('../src/ui/views.js');
const { computeWorkload, resolveBusiness } = await import('../src/systems/businessEngine.js');
const { listBranches } = await import('../src/systems/businessBranches.js');

const S = createNewLifeState({ country: 'egy', seed: 21 }); ensureExtendedState(S);
S.year = 1998; S.month = 8; S.career.businesses = []; S.career.business = null;
const mk = (id, name, extra = {}) => ({ id, typeId: 'cafe', name, country: 'egy', figuresCurrency: 'egy', level: 1, brandValue: 1000,
  repeatRate: 0.5, monthlyRev: 30000, monthlyCost: 20000, capitalInvested: 50000, totalCapitalIn: 50000, staff: [], debtLocal: 0,
  history: [], lastPL: { year: 1998, month: 7, revenue: 30000, costs: 20000, tax: 0, net: 10000, profit: 10000 },
  premises: { kind: 'rented', unitId: 'comm_shop', label: 'Shop', monthlyRentLocal: 565, valueNative: 101700, conditionPct: 90 }, ...extra });
/* One record as an old save stores it: no mode field, the 18 hours it was run at. One as the model now stores it. */
const oldRecord = mk('runs', 'Corner Cafe', { ownerHours: 18 });
const newRecord = mk('moded', 'Northside Workshop', { mode: 'full_time', ownerHours: 40 });
S.career.businesses = [oldRecord, newRecord];
const stored = JSON.stringify(S.career.businesses);
const hoursBefore = managementCapacityInfo(S).ownerHoursUsed;
assert.equal(hoursBefore, 58, 'stored hours before the render: 18 + 40 = 58, got ' + hoursBefore);

/* Every read the screen makes, then the two screens themselves. */
const html = renderBusinessesScreen(S, S.career.businesses, {});
renderWorkTabHtml(S, {});
computeWorkload(S); resolveBusiness(S, 'runs'); listBranches(S, 'moded');

assert.ok(/Corner Cafe/.test(html), 'the list did render the stored record');
assert.equal(JSON.stringify(S.career.businesses), stored, 'a render left every business byte-identical to what was stored');
assert.equal(S.career.businesses[0].mode, undefined, 'the record with no mode still has no mode after a render');
assert.equal(S.career.businesses[0].ownerHours, 18, 'and its hours are still 18, not 40');
const hoursAfter = managementCapacityInfo(S).ownerHoursUsed;
assert.equal(hoursAfter, 58, 'the hours a render reads are the hours that were stored: 58, got ' + hoursAfter);
console.log('v766 T-RW: a render reads the model and never writes it - OK (58 hours before and after, no mode invented)');
