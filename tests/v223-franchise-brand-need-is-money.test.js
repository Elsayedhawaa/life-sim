/* The franchise line printed "a brand of 4000 (yours 4,464 EGP)": the need bare, the figure beside it in money. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderExitsHtml, franchiseBusiness, FRANCHISE_MIN_BRAND } = await import('../src/systems/businessExits.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5;
const biz = { id: 'b1', typeId: 'cafe', name: 'Cafe', country: 'egy', figuresCurrency: 'egy', level: 2, brandValue: 1160, repeatRate: 0.5, monthlyRev: 30000, monthlyCost: 20000, capitalInvested: 50000, totalCapitalIn: 50000, staff: [], history: [], openedYear: 1997, openedMonth: 1 };
S.career.businesses = [biz];
const line = renderExitsHtml(S, biz).replace(/<[^>]+>/g, ' ');
const m = line.match(/a brand of ([^(]*)\(yours ([^)]*)\)/);
assert.ok(m, 'the franchise line carries the brand need: ' + line.slice(0, 300));
assert.match(m[1], /EGP/, 'the need carries a currency code like the figure beside it: "' + m[1] + '"');
assert.match(m[2], /EGP/);
assert.ok(m[1].includes('4,000'), 'and a separator: "' + m[1] + '"');
const r = franchiseBusiness(S, biz);
assert.ok(/needs 4,000 EGP/.test(r.msg) || !/brand/.test(r.msg), 'the refusal prints the need as money too: ' + r.msg);
console.log('v223 T6b: franchise brand need prints as money - OK');
