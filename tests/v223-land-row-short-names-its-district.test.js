import assert from 'node:assert/strict';
/* v223 - A LAND ROW'S SHORT LABEL NAMES WHERE THE PLOT IS. The New Cairo ordinary row printed "building plots" on the company's land card:
   short took the text after the first comma of its place, and for a place that opens with the district itself that is a description with no place in it. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { districtLandOffers } = await import('../src/systems/propertyDev.js');
const rows = districtLandOffers('egy', 2026).filter(o => !o.premium && !o.cityFallback);
const first = (d) => String(d).split(/[ /]/)[0].toLowerCase();
const bare = rows.filter(o => !String(o.short).toLowerCase().includes(first(o.district)));
assert.deepEqual(bare.map(o => `${o.district}: ${o.short}`), [], 'every own-price row names its district');
assert.equal(rows.find(o => o.district.startsWith('New Cairo')).short, 'New Cairo / Fifth Settlement');
console.log('Passed v223 land row short names its district');
