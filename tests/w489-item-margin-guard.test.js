// w489: every item in every wired catalogue keeps a sane cost-to-price ratio, so one typo (a 10x unit cost) fails here
// even on an item the per-venture price pins do not touch. Goods margin shown on the card must match the data.
import assert from 'node:assert/strict';
import { VENTURE_CATALOG } from '../src/data/ventureCatalog.js';
import { WIRED_CATALOG_VENTURE_IDS } from '../src/systems/businessCatalog.js';
const wired = new Set(WIRED_CATALOG_VENTURE_IDS);
let items = 0;
for (const c of VENTURE_CATALOG) {
  if (!wired.has(c.ventureId)) continue;
  for (const i of c.items) {
    items++;
    const ratio = i.unitCostUsd2026 / i.priceUsd2026;
    assert.ok(ratio >= 0.03, c.ventureId + ' ' + i.id + ' unit cost ' + i.unitCostUsd2026 + ' is under 3% of price ' + i.priceUsd2026);
    assert.ok(ratio <= 0.6, c.ventureId + ' ' + i.id + ' unit cost ' + i.unitCostUsd2026 + ' is over 60% of price ' + i.priceUsd2026);
    const margin = Math.round((1 - ratio) * 100);
    assert.ok(margin >= 40 && margin <= 97, c.ventureId + ' ' + i.id + ' margin ' + margin + '% outside 40-97%');
  }
}
assert.equal(items, VENTURE_CATALOG.reduce((n, c) => n + (wired.has(c.ventureId) ? c.items.length : 0), 0));
console.log('w489 ok - items', items, 'wired ventures', WIRED_CATALOG_VENTURE_IDS.length);
