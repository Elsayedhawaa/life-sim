// A count of one reads in the singular ("Owned Real Estate Portfolio (1)", never "1 properties"), and a one-month deposit is "1 month's rent".
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { findTenant } = await import('../src/systems/propertyLandlord.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
const s = createNewLifeState({ country: 'usa', seed: 1 }); ensureExtendedState(s); s.year = 2026; s.month = 3; s.player.age = 30; s.money.cash = 1e7; s.career.businesses = [];
const p = { id: 'owned', name: 'Fixture home', country: 'usa', nativeValue: 100000, valueLocal: 100000, nativeMonthlyRent: 1000, rentedOut: true, tenantMode: 'long_term', conditionPct: 100 };
s.housing.properties = [p];
{const _r=findTenant(s, p);assert.ok(_r.ok,"findTenant(s, p) refused: "+_r.msg);}
const text = renderRealEstateTabHtml(s, {}).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
/* v223 RE: the count prints once, in the portfolio heading; the old 'N property owned' prose is gone */
assert.match(text, /Owned Real Estate Portfolio \(1\)/); assert.ok(!/\b1 propert(y|ies) (owned|held)\b/.test(text)); assert.ok(!/\b1 properties\b/.test(text));
const line = s.journal.map(j => j.text || j).find(t => /as your tenant/.test(t));
assert.match(line, /\(1 month's rent\)/); assert.ok(!/1 months/.test(line));
const q = { id: 'q', name: 'Second', country: 'usa', nativeValue: 100000, valueLocal: 100000, nativeMonthlyRent: 1000, rentedOut: false, conditionPct: 100 };
s.housing.properties = [p, q];
{ const t2 = renderRealEstateTabHtml(s, {}).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
  assert.match(t2, /Owned Real Estate Portfolio \(2\)/); assert.ok(!/\b2 properties (owned|held)\b/.test(t2)); }
console.log('PASS v222-one-property-plural');
