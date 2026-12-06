/* v766 (parent ruling, 6 Dec 2026) - A LISTING STANDS IN ITS OWN CITY, IN ITS OWN TRADE'S KIND OF PLACE.
   The generator asked the commercial catalogue with no city and no trade and took the small shop it found, so four businesses in
   four cities all read one shop's label, rent and value (the tester's four listings, all 122,337 and 565 a month). The unit is
   now the one a launch in that city for that trade would be offered, at that city's rent.
   Three cases: two listings in different cities carry their own city's rent; a trade whose place is an office gets an office, not
   the shop; and a save written while every listing shared one shop is repaired once, without moving an offer or taking a draw. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { makeForSaleListing, repairForSaleListingPremises } from '../src/systems/businessAcquisitions.js';
import { getCountry } from '../src/data/countries.js';

const open = () => {
  const S = createNewLifeState({ country: 'egy', seed: 7 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 8; S.player.age = 30;
  S.journal = []; S.repairLog = []; S.sceneQueue = []; S.activeScene = null;
  S.migrations = {};
  S.career.forSaleListings = [];
  return S;
};
const CITIES = getCountry('egy').cities || [];

/* case 1: the same trade in two cities pays each city's rent */
{
  const S = open();
  const a = makeForSaleListing(S, { typeId: 'cafe', city: 'Cairo' });
  const b = makeForSaleListing(S, { typeId: 'cafe', city: 'Alexandria' });
  assert.equal(a.premises.city, 'Cairo', 'the Cairo listing trades in Cairo');
  assert.equal(b.premises.city, 'Alexandria', 'the Alexandria listing trades in Alexandria');
  assert.notEqual(a.premises.monthlyRentLocal, b.premises.monthlyRentLocal,
    `one shop's rent is not both cities' rent: ${a.premises.monthlyRentLocal} vs ${b.premises.monthlyRentLocal}`);
  assert.ok(a.premises.monthlyRentLocal > 0 && b.premises.monthlyRentLocal > 0, 'both carry a rent the P&L can charge');
  assert.notEqual(a.premises.valueNative, b.premises.valueNative, 'and the premises value follows the city too');
}

/* case 2: a trade that trades from an office is offered an office, not a shop */
{
  const S = open();
  const office = makeForSaleListing(S, { typeId: 'consulting', city: CITIES[0] });
  const shop = makeForSaleListing(S, { typeId: 'cafe', city: CITIES[0] });
  assert.match(String(office.premises.unitId), /office/, `a consultancy stands in an office: ${office.premises.unitId}`);
  assert.equal(shop.premises.unitId, 'comm_shop', 'a cafe still stands in a shop');
  assert.notEqual(office.premises.label, shop.premises.label, 'and the two do not read the same place');
}

/* case 3: a save written while every listing shared one shop is repaired once, and nothing else about the offer moves */
{
  const S = open();
  const stale = { kind: 'rented', unitId: 'comm_shop', label: 'Small shop', monthlyRentLocal: 565, conditionPct: 90, valueNative: 122337, leaseMonthsLeft: 12 };
  S.career.forSaleListings = [
    { id: 'lst_1', name: 'Nile Roast', typeId: 'cafe', typeLabel: 'Cafe', country: 'egy', city: 'Alexandria', ask: 900000, statedAnnualProfit: 120000, premises: { ...stale } },
    { id: 'lst_2', name: 'Delta Bake', typeId: 'bakery', typeLabel: 'Bakery', country: 'egy', city: 'Mansoura', ask: 640000, statedAnnualProfit: 80000, premises: { ...stale } },
  ];
  const rng = S.rngState;
  const fixed = repairForSaleListingPremises(S);
  assert.equal(fixed, 2, 'both listings were placed');
  assert.equal(S.rngState, rng, 'the repair takes no draw, so nothing about the life shifts');
  const [one, two] = S.career.forSaleListings;
  assert.equal(one.premises.city, 'Alexandria', 'the Alexandria business trades in Alexandria');
  assert.equal(two.premises.city, 'Mansoura', 'and the Mansoura one in Mansoura');
  assert.notEqual(one.premises.monthlyRentLocal, two.premises.monthlyRentLocal, 'each pays its own city rent');
  assert.equal(one.ask, 900000, "the seller's ask does not move");
  assert.equal(two.statedAnnualProfit, 80000, "nor the seller's claim");
  assert.equal((S.repairLog || []).filter(r => r.key === 'for-sale-listing-premises').length, 1, 'the repair is recorded once');
  assert.equal(repairForSaleListingPremises(S), 0, 'the next load repairs nothing');
  assert.equal(one.premises.monthlyRentLocal, S.career.forSaleListings[0].premises.monthlyRentLocal, 'and the figure is stable');
}

console.log('v766 for-sale listing premises: ok');
