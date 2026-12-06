/* v766 (play tester + parent, 6 Dec 2026) - A HOME'S VALUE IS TODAY'S MONEY ON A PRICE FROM ITS OWN YEAR.
   nativeValue is the price in valueYear's money; valueInPlayerMoney is that price moved to the played year by housePriceFactor and
   then converted. On his save the London flat read 479,441 native and 3,187,220 local, which is 6.6478 to the pound, and
   the 1998 rate is 5.2876: the gap is the 1995-to-1998 London index (1.257239 to six decimals). The villa read 11,641,669
   and 13,056,469 in a country converting to itself, and the gap is the 1996-to-1998 Egyptian index (1.121529). Both were
   read as two exchange rates inside one tenancy because neither record showed the year its price belongs to.
   So the row says which year the price came from, and says nothing when that year is the one being played. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { housePriceFactor, convertCurrency } = await import('../src/data/economy.js');
const { propertyValueLocal, setPropertyValueLocal } = await import('../src/systems/propertyValue.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');

const S = createNewLifeState({ country: 'egy', seed: 9 }); ensureExtendedState(S);
S.year = 1998; S.month = 8; S.player.age = 30; S.money.cash = 5e8;
const flat = {
  id: 'prop_t1', name: 'Probe Flat', country: 'gbr', city: 'London', shape: 'apartment', areaM2: 140,
  nativeValue: 479441, valueYear: 1995, conditionPct: 100, monthsLeft: 0, finishing: 'standard'
};
const home = {
  id: 'prop_t2', name: 'Probe Villa', country: 'egy', city: 'Katameya / Eastern Cairo', shape: 'villa', areaM2: 390,
  nativeValue: 11641669, valueYear: 1996, conditionPct: 100, monthsLeft: 0, finishing: 'standard'
};
const now = { ...home, id: 'prop_t3', name: 'Probe Now', nativeValue: 1000000, valueYear: 1998 };
S.housing.properties = [flat, home, now];
setPropertyValueLocal(S, flat); setPropertyValueLocal(S, home); setPropertyValueLocal(S, now);

/* the arithmetic the label explains, proved rather than asserted */
const gbr = flat.valueInPlayerMoney / flat.nativeValue;
assert.ok(Math.abs(gbr - convertCurrency(1, 'gbr', 'egy', 1998) * (housePriceFactor('gbr', 1998) / housePriceFactor('gbr', 1995))) < 1e-4,
  'the flat reads the 1998 rate times the 1995-to-1998 London index: ' + gbr);
const egy = home.valueInPlayerMoney / home.nativeValue;
assert.ok(Math.abs(egy - (housePriceFactor('egy', 1998) / housePriceFactor('egy', 1996))) < 1e-4,
  'the villa reads the 1996-to-1998 Egyptian index and no conversion: ' + egy);

const html = String(renderRealEstateTabHtml(S));
const text = html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
assert.match(text, /Probe Flat/, 'the row is on the tab');
assert.match(text, /Value: 3,187,\d+ EGP \(from a 1995 price\)/, 'a 1995 price says so: ' + (text.match(/Probe Flat[^|]{0,200}/) || [''])[0].slice(0, 160));
assert.match(text, /Value: 13,056,\d+ EGP \(from a 1996 price\)/, 'and a 1996 price says so');
const nowRow = text.slice(text.indexOf('Probe Now'));
assert.doesNotMatch(nowRow.slice(0, 200), /\(from a \d{4} price\)/, 'a price from the year being played says nothing');

/* the value itself is untouched: the label explains the figure, it does not move it */
assert.ok(Math.abs(flat.valueInPlayerMoney - 479441 * (housePriceFactor('gbr', 1998) / housePriceFactor('gbr', 1995)) * convertCurrency(1, 'gbr', 'egy', 1998)) < 5,
  'the flat\'s value is what the owner computed, to the rounding: ' + flat.valueInPlayerMoney);
assert.ok(Math.abs(home.valueInPlayerMoney - 11641669 * (housePriceFactor('egy', 1998) / housePriceFactor('egy', 1996))) < 5,
  'and the villa reads its own index, to the rounding: ' + home.valueInPlayerMoney);
console.log('v766 value year: ok');
