/* v766 (parent ruling, 6 Dec 2026) - A UNIT'S VALUE IS IN ITS OWN CITY'S MONEY, AND THE READER CONVERTS TO THE BOOK.
   valueLocal held whichever currency the caller passed: the Manchester shop's 56,700 was GBP because its branch passed the
   business's book, the Alexandria shop's 122,337 was EGP because its caller passed Egypt. The field is now valueNative, the
   unit's own country's money, and the load moves an old record across without changing what it is worth.
   Cases: a listing's premises carries its own city's money; a business whose book is another country converts on the way in;
   his save's two shops come out with the figures they already had; and a record already on the new name is left alone. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { makeForSaleListing } from '../src/systems/businessAcquisitions.js';
import { migratePremisesValueNative } from '../src/systems/businessPremises.js';
import { convertCurrency } from '../src/data/economy.js';

const open = () => {
  const S = createNewLifeState({ country: 'egy', seed: 11 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 6; S.player.age = 34;
  S.career.businesses = []; S.career.business = null; S.career.forSaleListings = [];
  return S;
};

/* case 1: two listings, two cities, each premises in its own city's money, no old name anywhere */
{
  const S = open();
  const cairo = makeForSaleListing(S, { typeId: 'cafe', city: 'Cairo' });
  const alex = makeForSaleListing(S, { typeId: 'cafe', city: 'Alexandria' });
  for (const l of [cairo, alex]) {
    assert.equal(l.premises.valueLocal, undefined, 'a listing premises carries no valueLocal');
    assert.ok(l.premises.valueNative > 0, 'it carries a valueNative');
  }
  assert.notEqual(cairo.premises.valueNative, alex.premises.valueNative, 'and the two cities do not share one figure');
}

/* case 2: a business whose book is another country's converts the stored figure to the unit's own money */
{
  const S = open();
  const bookValue = 340000;
  S.career.businesses = [{ id: 'biz_1', name: 'Manchester shop', country: 'gbr', figuresCurrency: 'egy',
    premises: { kind: 'rented', unitId: 'comm_shop', label: 'Small shop', monthlyRentLocal: 1200, valueLocal: bookValue } }];
  assert.equal(migratePremisesValueNative(S), 1, 'one premises moved');
  const pr = S.career.businesses[0].premises;
  assert.equal(pr.valueLocal, undefined, 'the old name is gone');
  assert.equal(pr.valueNative, Math.round(convertCurrency(bookValue, 'egy', 'gbr', S.year)), 'the figure is the same money in the unit own currency');
}

/* case 3: his save's two shops come out with the figures they already had */
{
  const S = open();
  S.career.businesses = [
    { id: 'biz_mcr', name: 'Manchester shop', country: 'gbr', figuresCurrency: 'gbr',
      premises: { kind: 'rented', unitId: 'comm_shop', label: 'Small shop', monthlyRentLocal: 900, valueLocal: 56700 } },
    { id: 'biz_alx', name: 'Alexandria shop', country: 'egy', figuresCurrency: 'egy',
      premises: { kind: 'rented', unitId: 'comm_shop', label: 'Small shop', monthlyRentLocal: 565, valueLocal: 122337 } },
  ];
  assert.equal(migratePremisesValueNative(S), 2, 'both moved');
  assert.equal(S.career.businesses[0].premises.valueNative, 56700, 'Manchester stays 56,700 GBP');
  assert.equal(S.career.businesses[1].premises.valueNative, 122337, 'Alexandria stays 122,337 EGP');
  assert.equal(S.career.businesses[0].premises.valueLocal, undefined, 'and neither keeps the old name');
  assert.equal(S.career.businesses[1].premises.valueLocal, undefined, 'and neither keeps the old name');
}

/* case 4: a record already on the new name is left exactly as it is */
{
  const S = open();
  S.career.businesses = [{ id: 'biz_2', name: 'Cairo cafe', country: 'egy', figuresCurrency: 'egy',
    premises: { kind: 'rented', unitId: 'comm_shop', valueNative: 480000 } }];
  assert.equal(migratePremisesValueNative(S), 0, 'nothing to move');
  assert.equal(S.career.businesses[0].premises.valueNative, 480000, 'and the figure is untouched');
}

console.log('v766 premises value native: ok');
