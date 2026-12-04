// The deposit line prints the money actually held and says it was taken at signing; it does not claim months of today's rent.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { findTenant, normalizeLandlordState } = await import('../src/systems/propertyLandlord.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const { formatMoney } = await import('../src/data/countries.js');
const s = createNewLifeState({ country: 'usa', seed: 1 }); ensureExtendedState(s); s.year = 2026; s.month = 3; s.player.age = 30; s.money.cash = 1e7; s.career.businesses = [];
const p = { id: 'owned', name: 'Fixture home', country: 'usa', nativeValue: 100000, valueLocal: 100000, nativeMonthlyRent: 1000, rentedOut: true, tenantMode: 'long_term', conditionPct: 100 };
s.housing.properties = [p]; {const _r=findTenant(s, p);assert.ok(_r.ok,"findTenant(s, p) refused: "+_r.msg);}
const held = normalizeLandlordState(s, p).deposit.amountLocal;
p.nativeMonthlyRent = 2000; /* the rent is reindexed after signing */
const text = renderLandlordSectionHtml(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.ok(text.includes('Deposit held: ' + formatMoney(held, s.country)), 'the figure is the deposit held: ' + text);
assert.match(text, /held since signing/);
assert.ok(!/months? of rent/.test(text), 'no months-of-rent claim beside a reindexed rent');
console.log('PASS v222-deposit-held-since-signing');
