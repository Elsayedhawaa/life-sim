import assert from 'node:assert/strict';
import { districtLandOffers } from '../src/systems/propertyDev.js';
import { getMarket } from '../src/data/propertyMarket.js';
/* v525: a district priced on the city's own median is not a district row, so it does not move the city's median */
const rows = districtLandOffers('egy', 2026).filter(o => /Alexandria/.test(o.place || o.cityName || '') && !o.premium && !o.cityFallback).map(o => o.perPlotSqm).sort((a, b) => a - b);
const median = rows[Math.floor(rows.length / 2)];
const m = getMarket('egy', 2026, 'alexandria');
assert.ok(rows.length >= 2, 'Alexandria keeps district rows of its own');
/* v525: most Alexandria districts are now priced on the city median, so the city figure is asserted against the rows
   that are still a district's own price rather than against a median of the whole list */
assert.ok(rows.includes(m.landPricePerSqm), 'the Alexandria city plot figure is one of its own district rows');
assert.ok(m.landPricePerSqm >= rows[0] && m.landPricePerSqm <= rows[rows.length - 1], 'the city figure sits inside its district rows');
assert.ok(m.buildNote && /Cairo/.test(m.buildNote) && m.landCityNote, 'the city card names the shared build band and the land basis');
console.log('v508 alex city ok', rows.length, median);
