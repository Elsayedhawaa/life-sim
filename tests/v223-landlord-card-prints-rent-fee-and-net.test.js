import assert from 'node:assert/strict';
/* v223 - THE LANDLORD CARD PRINTS WHAT LANDS. The card printed the gross rent while the ledger paid the rent less the agent's cut, so a
   landlord read one figure on the card and another on the statement. The card now prints rent, agent fee and what you receive, all from
   rentNetOfManagement through landlordSummary(...).rentNet, computes nothing itself, and names no percentage. Asserted on the rendered card:
   the three figures on the page add up, and the third is what the month's settlement pays. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const L = await import('../src/systems/propertyLandlord.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const plain = (h) => String(h).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const num = (x) => Number(String(x).replace(/,/g, ''));
const S = createNewLifeState({ country: 'egy', seed: 5 }); ensureExtendedState(S);
S.year = 2026; S.month = 1; S.city = 'Cairo';
/* v676w - the fixture home is one a tenant can carry: since the 40% rule a tenancy does not start on a rent above 40% of the
   tenant's pay, and an 8.9m EGP villa in 2026 lets for 34,930 EGP/mo against a 26,522 ceiling. The mechanics under test (rent,
   fee, net, arrears, the ceiling gating letting only) are unchanged by the figure. */
const v = 4000000;
const p = { id: 'prop_t', name: 'Custom-Built Villa', country: 'egy', city: 'Cairo', shape: 'villa', valueLocal: v, nativeValue: v, nativeMonthlyRent: 0, rentedOut: true, areaM2: 390, rooms: 8, conditionPct: 100, monthsLeft: 0, furnishedRooms: {}, upgrades: [] };
S.housing.properties.push(p);
assert.ok(L.findTenant(S, p, { postNow: true }).ok);
const text = plain(renderLandlordSectionHtml(S));
const m = text.match(/Rent ([\d,]+) EGP\/mo, agent fee ([\d,]+) EGP, you receive ([\d,]+) EGP/);
assert.ok(m, 'the card prints rent, agent fee and what you receive: ' + (text.match(/Condition[^·]*·[^·]*·/) || [''])[0]);
const [gross, fee, net] = [num(m[1]), num(m[2]), num(m[3])];
assert.equal(gross, fee + net, `the three figures on the page add up (${gross} = ${fee} + ${net})`);
const r = L.rentNetOfManagement(S, p);
assert.deepEqual([gross, fee, net], [r.gross, r.fee, r.net], 'the card prints the function, nothing else');
assert.ok(fee > 0 && net < gross);
assert.ok(!/\d\s*%\s*(agent|management|cut)|(agent|management)[^.·]{0,20}\d+\s*%/i.test(text), 'no percentage is printed as a fact about the agent');
/* the third figure is what the month's settlement pays */
const t = L.normalizeLandlordState(S, p).tenant; t.reliability = 100; t.arrearsLocal = 0;
let paid = null;
for (let i = 0; i < 12 && paid == null; i++) { S.month++; const res = L.landlordRentForMonth(S, p); if (!res.late && res.amount > 0) paid = res.amount; }
assert.equal(paid, net, 'an on-time month pays the figure the card says you receive');
console.log('Passed v223 landlord card prints rent, fee and net');
