import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { buyProperty } from '../src/systems/economyEngine.js';
import { homeSaleQuote } from '../src/systems/propertyLandlord.js';
import { sellOwnedProperty } from '../src/systems/completeLifeSystems.js';
import { getHousingFor } from '../src/data/institutions.js';

const s = createNewLifeState({ country: 'egy', seed: 519 }); ensureExtendedState(s);
s.money.cash = 5e9; s.player.age = 35; s.city = 'Alexandria'; s.year = 2026;
assert(buyProperty(s, getHousingFor('egy', 2026)[0].id, 'egy', false, false).ok);
const prop = s.housing.properties.slice(-1)[0];
prop.conditionPct = 66; prop.valueInPlayerMoney = 12469103;
const q = homeSaleQuote(s, prop);
assert(q.netProceeds < prop.valueInPlayerMoney * 0.9, 'net is below the gross Value line');
assert.equal(q.grossSale, Math.round(12469103 * (0.72 + 0.66 * 0.28)));
// list, let the condition wear, then close: the price printed at listing is the price paid
assert(sellOwnedProperty(s, prop.id).ok);
/* the listing carries the printed market, not the load-repaired value:
   asking is the rounded printed gross, never 815,000 from the repair */
assert.equal(prop.salePending.printedGrossSale, 11282044);
assert.equal(prop.salePending.asking, 11300000);
prop.conditionPct = 60;
const cash0 = s.money.cash;
assert(sellOwnedProperty(s, prop.id, { complete: true }).ok);
assert.equal(Math.round(s.money.cash - cash0), q.netProceeds, 'cash that lands equals the printed figure');
console.log('PASS v519-sale-net');
