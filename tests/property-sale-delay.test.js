import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { sellOwnedProperty } from '../src/systems/completeLifeSystems.js';
import { tickSaleOffers, acceptSaleOffer } from '../src/systems/propertyLandlord.js';

/* Realistic sale (intended change from main): listing no longer auto-closes
   in 3 months at the printed 100,000 gross (old cash 87,500 = 10,000 +
   100,000 - 2,500 fee - 20,000 debt). Buyers offer; the accepted offer is
   the price that closes. Here the offer is 91,000, so cash lands at
   78,725 = 10,000 + 91,000 - 2,275 fee - 20,000 debt. */
const s = createNewLifeState({ country: 'usa', seed: 7 });
ensureExtendedState(s);
s.year = 2026; s.month = 1; s.player.age = 30; s.money.cash = 10000;
s.housing.properties = [{ id: 'h', name: 'Home', country: 'usa', valueInPlayerMoney: 100000, installmentRemaining: 20000, conditionPct: 100 }];

const listed = sellOwnedProperty(s, 'h');
assert.ok(listed.ok, "sellOwnedProperty(s,'h') refused: " + listed.msg);
assert.equal(s.housing.properties.length, 1);
assert.equal(s.money.cash, 10000);
assert.equal(s.housing.properties[0].salePending.asking, 100000);
assert.equal(s.housing.properties[0].salePending.printedGrossSale, 100000);
assert.ok(s.housing.properties[0].salePending.dueAt > 2026 * 12 + 12, 'no auto-close date: sale waits for an accepted offer');
assert.equal(sellOwnedProperty(s, 'h').ok, false);

s.month = 2;
tickSaleOffers(s);
assert.equal(s.housing.properties[0].salePending.bestOffer.amount, 91000);
assert.ok(acceptSaleOffer(s, 'h').ok);
const closed = sellOwnedProperty(s, 'h', { complete: true });
assert.ok(closed.ok, "sellOwnedProperty(s,'h',{complete:true}) refused: " + closed.msg);
assert.equal(s.money.cash, 78725);
assert.equal(s.housing.properties.length, 0);
console.log('Listing preserves property/cash, buyer offer 91,000 accepted, closes at that price less 2.5% fee and debt.');
