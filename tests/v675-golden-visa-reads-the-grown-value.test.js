// v675 - A THRESHOLD TESTS WHAT THE HOME IS WORTH NOW, NOT WHAT IT COST. Both
// golden-visa rules read nativeValue, the price in valueYear's money, so a home
// bought in 1995 was judged by its 1995 price for ever: its appreciation never
// crossed the line, and a home that had fallen still qualified. The rules now
// read the value the owner computes for this year, converted into the home's own
// country, improvements included.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { checkRealEstateResidencyUnlocks } = await import('../src/systems/completeLifeSystems.js');
const { propertyValueLocal } = await import('../src/systems/propertyValue.js');
const { eraLocalHouseCost, convertCurrency, housePriceFactor } = await import('../src/data/economy.js');

const grown = (S, prop) => Math.round(convertCurrency(propertyValueLocal(S, prop), S.country, prop.country, S.year));
function uaeState() {
  const S = createNewLifeState({ seed: 31, country: 'uae', birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.legal.citizenships = [];
  S.year = 2019; S.month = 6;
  return S;
}
function flat(boughtYear, nativeValue) {
  return { id: 'p1', name: 'A Dubai Marina flat', country: 'uae', city: '', areaM2: 140, shape: 'apartment',
    rooms: 3, conditionPct: 100, valueYear: boughtYear, nativeValue, improvementNative: 0, monthsLeft: 0 };
}

// 1. Bought in 1995, held: the old read never moves off the 1995 price, so the
//    flat could never qualify. The grown value misses in 2019 by a whisker and
//    passes in 2024.
{
  const S = uaeState();
  const prop = flat(1995, Math.round(eraLocalHouseCost(2400000, 'uae', 1995)));
  S.housing.properties = [prop];
  assert.equal(prop.nativeValue, 701210, 'the 1995 price of that flat');

  const at2019 = grown(S, prop);
  assert.ok(at2019 < 2000000, 'in 2019 it is still under the 2,000,000 line: ' + at2019);
  assert.ok(at2019 > 1990000, 'and only just: ' + (2000000 - at2019) + ' short');
  checkRealEstateResidencyUnlocks(S, prop);
  assert.notEqual(S.legal.residency?.kind, 'golden_visa', 'a near miss is not a pass');

  S.year = 2024;
  const at2024 = grown(S, prop);
  assert.equal(at2024, 2655568, 'in 2024 it is worth 2,655,568');
  assert.ok(at2024 >= 2000000);
  checkRealEstateResidencyUnlocks(S, prop);
  assert.equal(S.legal.residency?.kind, 'golden_visa', 'the grown value crosses the line and the visa is granted');
  assert.equal(prop.nativeValue, 701210, 'and the stored 1995 price is untouched by any of it');
}

// 2. The reverse defect: a home bought above the line whose value has since
//    fallen no longer qualifies on its old price.
{
  const S = uaeState();
  const prop = flat(2019, 2050000);
  S.housing.properties = [prop];
  S.year = 2020;
  const at2020 = grown(S, prop);
  assert.ok(prop.nativeValue > 2000000, 'it was bought above the line: ' + prop.nativeValue);
  assert.ok(at2020 < 2000000, 'and it is worth less than that now: ' + at2020);
  assert.ok(housePriceFactor('uae', 2020) < housePriceFactor('uae', 2019), 'because the country index fell');
  checkRealEstateResidencyUnlocks(S, prop);
  assert.notEqual(S.legal.residency?.kind, 'golden_visa', 'a home that has fallen does not qualify on what it cost');
}

// 3. The Saudi rule reads the same grown value: a villa bought in 1995 passes in
//    2024 at 4,048,818 where the stored price of 2,271,680 never would.
{
  const S = uaeState();
  S.country = 'sau';
  const prop = { ...flat(1995, Math.round(eraLocalHouseCost(4200000, 'sau', 1995))), country: 'sau' };
  S.housing.properties = [prop];
  S.year = 2024;
  assert.equal(prop.nativeValue, 2271680, 'the 1995 price of that villa');
  const at2024 = grown(S, prop);
  assert.equal(at2024, 4048818, 'the grown value in 2024');
  assert.ok(at2024 >= 4000000 && prop.nativeValue < 4000000, 'the two reads disagree and the grown one is the right one');
  checkRealEstateResidencyUnlocks(S, prop);
  assert.equal(S.legal.residency?.kind, 'golden_visa', 'Saudi premium residency on the grown value');
}
console.log('v675 golden visa: near miss, pass, reverse case, Saudi rule');
