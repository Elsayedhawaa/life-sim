// w489: every item in every wired catalogue keeps a sane cost-to-price ratio, so one typo (a 10x unit cost) fails here
// even on an item the per-venture price pins do not touch. Goods margin shown on the card must match the data.
//
// v624 - ONE EXEMPTION, AND IT PRINTS. The retail shelf is priced off the company retail menu's own unitless multipliers
// (ventureCatalog.js, v554), and that file's rule is that the catalogue must reproduce the venture's existing monthly
// cost: cost = sum(units x unitCost) + fixed. A small shop's shelf really is a 1.4x to 1.7x markup, so six of its eight
// rows sat over the 60% typo net, and the net was asking for six derived costs to be falsified - and the shop's monthly
// cost with them - to make itself green. The net is the wrong instrument for that shelf, so retail gets its own band.
// It is a BAND, not a ceiling: a row absurdly cheap is the same class of typo as one absurdly dear, and a one-sided net
// misses half of them. 0.80 is chosen from the data (the real maximum is 0.72), not from a round number, and a 0.73 typed
// as 7.3 or 0.073 still fails. The exemption prints on every run with the venture, the band and the reason, so it cannot
// become a hiding place.
import assert from 'node:assert/strict';
import { VENTURE_CATALOG } from '../src/data/ventureCatalog.js';
import { WIRED_CATALOG_VENTURE_IDS } from '../src/systems/businessCatalog.js';
const wired = new Set(WIRED_CATALOG_VENTURE_IDS);
/* the band each exempt venture is held to, with the reason printed beside it */
const EXEMPT = {
  retail: {
    floor: 0.45, ceiling: 0.80, marginFloor: 20, marginCeiling: 55,
    reason: "the shelf's costs are the menu's own multipliers and must reproduce the venture's monthly cost (v554)"
  },
  retail_shop: {
    floor: 0.45, ceiling: 0.80, marginFloor: 20, marginCeiling: 55,
    reason: "modelled shelf-pack prices keep the retail catalogue's own cost ratios (margin rules)"
  }
};
let items = 0;
const printed = new Set();
for (const c of VENTURE_CATALOG) {
  if (!wired.has(c.ventureId)) continue;
  const ex = EXEMPT[c.ventureId] || null;
  if (ex && !printed.has(c.ventureId)) {
    printed.add(c.ventureId);
    console.log(`w489 exempt: ${c.ventureId} held to a cost share of ${ex.floor} to ${ex.ceiling} - ${ex.reason}`);
  }
  for (const i of c.items) {
    items++;
    const ratio = i.unitCostUsd2026 / i.priceUsd2026;
    const margin = Math.round((1 - ratio) * 100);
    if (ex) {
      assert.ok(ratio >= ex.floor, c.ventureId + ' ' + i.id + ' unit cost ' + i.unitCostUsd2026 + ' is under ' + ex.floor + ' of price ' + i.priceUsd2026 + ' (the exempt band is ' + ex.floor + ' to ' + ex.ceiling + ')');
      assert.ok(ratio <= ex.ceiling, c.ventureId + ' ' + i.id + ' unit cost ' + i.unitCostUsd2026 + ' is over ' + ex.ceiling + ' of price ' + i.priceUsd2026 + ' (the exempt band is ' + ex.floor + ' to ' + ex.ceiling + ')');
      assert.ok(margin >= ex.marginFloor && margin <= ex.marginCeiling, c.ventureId + ' ' + i.id + ' margin ' + margin + '% outside ' + ex.marginFloor + '-' + ex.marginCeiling + '%');
    } else {
      assert.ok(ratio >= 0.03, c.ventureId + ' ' + i.id + ' unit cost ' + i.unitCostUsd2026 + ' is under 3% of price ' + i.priceUsd2026);
      assert.ok(ratio <= 0.6, c.ventureId + ' ' + i.id + ' unit cost ' + i.unitCostUsd2026 + ' is over 60% of price ' + i.priceUsd2026);
      assert.ok(margin >= 40 && margin <= 97, c.ventureId + ' ' + i.id + ' margin ' + margin + '% outside 40-97%');
    }
  }
}
/* THE EVIDENCE FOR 0.80, IN THE TEST. These are the retail shelf's real cost shares on the day the exemption was cut. If
   a row moves out of this table the next person should read why before moving the band: the maximum here (0.72) is what
   set the ceiling, and the minimum (0.533) is what the floor leaves room under. */
{
  const retail = VENTURE_CATALOG.find(c => c.ventureId === 'retail');
  const ratios = Object.fromEntries(retail.items.map(i => [i.id, Math.round(i.unitCostUsd2026 / i.priceUsd2026 * 1000) / 1000]));
  const expected = { laundry: 0.664, paper: 0.7, tissue: 0.72, storage: 0.641, binbag: 0.62, dish: 0.6, soap: 0.556, cloth: 0.533 };
  for (const [id, r] of Object.entries(expected)) {
    assert.equal(ratios[id], r, `retail ${id} cost share moved: ${ratios[id]} (the band is set from this table)`);
  }
  const worst = Math.max(...Object.values(ratios));
  assert.equal(worst, 0.72, 'the real maximum on the shelf is what sets the 0.80 ceiling');
  console.log('w489 retail shelf cost shares: ' + Object.entries(ratios).map(([k, v]) => k + ' ' + v).join(', ') + ' - max ' + worst + ', band 0.45 to 0.80');
}
assert.equal(items, VENTURE_CATALOG.reduce((n, c) => n + (wired.has(c.ventureId) ? c.items.length : 0), 0));
console.log('w489 ok - items', items, 'wired ventures', WIRED_CATALOG_VENTURE_IDS.length);
