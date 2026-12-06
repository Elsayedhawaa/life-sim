import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { buyProperty, tickAssetsAnnually } from '../src/systems/economyEngine.js';
import { tickLandlordMonth, computeMarketState } from '../src/systems/propertyLandlord.js';
import { sellOwnedProperty } from '../src/systems/completeLifeSystems.js';
import { keepCapitalCurrent, businessValuation, businessSalvage } from '../src/data/businessValuation.js';
import { gearSalePrice } from '../src/systems/companyConstruction.js';
import { housePriceFactor, wageFactor } from '../src/data/economy.js';
import { getHousingFor } from '../src/data/institutions.js';

const s = createNewLifeState({ country: 'egy', seed: 518 }); ensureExtendedState(s);
s.money.cash = 5e9; s.player.age = 35; s.city = 'Alexandria';

/* --- 1. HOUSING: a home's value follows the house-price curve from the year it was bought --- */
s.year = 2026;
const list = getHousingFor('egy', 2026);
const item = list[0];
const bought = buyProperty(s, item.id, 'egy', false, false);
assert(bought.ok, 'buy: ' + bought.msg);
const prop = s.housing.properties.slice(-1)[0];
assert.equal(prop.valueYear, 2026, 'the home records the year its money is in');
const atPurchase = prop.valueInPlayerMoney;

// twelve months of the real landlord tick: the number on the card must not move because of the stamp
for (let m = 1; m <= 12; m++) { s.month = m; tickLandlordMonth(s, prop); }
assert(Math.abs(prop.valueInPlayerMoney - atPurchase) / atPurchase < 0.06,
  `a home bought this year does not jump on the tick: ${atPurchase} -> ${prop.valueInPlayerMoney}`);

// played forward to 2035 the value follows the country's own house-price curve
s.year = 2035; s.month = 1; tickLandlordMonth(s, prop);
/* e16c89e9: the stored figure is rewritten by the year turn through the one owner (tickAssetsAnnually), not by the landlord month tick. */
tickAssetsAnnually(s);
/* e16c89e9: the district index feeds rent only; capital value follows the house-price curve alone, in the year's money. */
const expected = atPurchase * (housePriceFactor('egy', 2035) / housePriceFactor('egy', 2026));
assert(Math.abs(prop.valueInPlayerMoney - expected) / expected < 0.03,
  `the value follows the house curve: ${prop.valueInPlayerMoney} against ${Math.round(expected)}`);
assert(prop.valueInPlayerMoney > atPurchase * 2, `a 2026 home is worth more than twice as much in 2035: ${atPurchase} -> ${prop.valueInPlayerMoney}`);

// and the sale pays it, not the 2026 figure
const cashBefore = s.money.cash;
const sold = sellOwnedProperty(s, prop.id, { complete: true });
assert(sold.ok, 'sale: ' + sold.msg);
const moved = s.money.cash - cashBefore;
assert(moved > atPurchase * 1.6, `the sale pays the 2035 value, not the 2026 one: ${moved} on a ${atPurchase} home`);

/* --- 1b. an old save's home has no recorded year: its figure does not move, it just starts the clock --- */
const s2 = createNewLifeState({ country: 'egy', seed: 519 }); ensureExtendedState(s2);
s2.money.cash = 5e9; s2.player.age = 40; s2.city = 'Alexandria'; s2.year = 2032;
const bought2 = buyProperty(s2, item.id, 'egy', false, false);
assert(bought2.ok);
const old = s2.housing.properties.slice(-1)[0];
delete old.valueYear; delete old.valueBaseLocal;
const legacy = old.valueInPlayerMoney;
tickLandlordMonth(s2, old);
assert.equal(old.valueYear, 2032, 'the clock starts at the year it is first seen');
assert(Math.abs(old.valueInPlayerMoney - legacy) / legacy < 0.06, `no jump on load: ${legacy} -> ${old.valueInPlayerMoney}`);

/* --- 2. BUSINESS CAPITAL: the figure is money from the year it went in --- */
const biz = { id: 'b1', name: 'Harbour cafe', capitalInvested: 100000, retainedCash: 0, staff: [], country: 'egy', foundedYear: 2026, capitalYear: 2026 };
const before = businessValuation(biz);
const S35 = { year: 2035, country: 'egy' };
keepCapitalCurrent(S35, biz);
assert.equal(biz.capitalYear, 2035);
const ratio = wageFactor('egy', 2035) / wageFactor('egy', 2026);
assert(Math.abs(biz.capitalInvested - Math.round(100000 * ratio)) <= 2, `capital moves with the wage index: ${biz.capitalInvested}`);
assert(businessValuation(biz) > before, 'the valuation rises with it');
assert(businessSalvage(biz) > Math.round(100000 * 0.5), 'the salvage rises with it');
// called again in the same year, nothing moves twice
const once = biz.capitalInvested;
keepCapitalCurrent(S35, biz);
assert.equal(biz.capitalInvested, once, 'idempotent within the year');

/* --- 2b. an old save's business has no recorded year: left alone, clock starts now --- */
const legacyBiz = { id: 'b2', capitalInvested: 50000, retainedCash: 0, staff: [], country: 'egy' };
keepCapitalCurrent(S35, legacyBiz);
assert.equal(legacyBiz.capitalInvested, 50000, 'an unrecorded year leaves the figure alone');
assert.equal(legacyBiz.capitalYear, 2035, 'and the clock starts at the year it is first seen');

/* --- 3. GEAR: a lot's book value reads in the played year's money --- */
const lot = { id: 'asset_1', type: 'machine', bookValue: 200000, cost: 200000, condition: 80, bought: 2026 * 12 + 3, leased: false };
const gear2026 = gearSalePrice(lot, { year: 2026, country: 'egy' });
assert.equal(gear2026, Math.round(200000 * 0.8 * 0.6), 'the 2026 sale is the stored book value');
const gear2035 = gearSalePrice(lot, { year: 2035, country: 'egy' });
assert(Math.abs(gear2035 - Math.round(200000 * ratio * 0.8 * 0.6)) <= 2, `the 2035 sale is the same lot in 2035 money: ${gear2035}`);
assert(gear2035 > gear2026 * 2, 'and it is more than twice the 2026 figure');
const noMonth = { id: 'asset_2', bookValue: 1000, condition: 100 };
assert.equal(gearSalePrice(noMonth, { year: 2035, country: 'egy' }), 600, 'a lot with no purchase month keeps its stored figure');

/* --- 2c. the real business month is what keeps the capital current --- */
const s3 = createNewLifeState({ country: 'egy', seed: 520 }); ensureExtendedState(s3);
s3.year = 2026; s3.month = 3; s3.money.cash = 5e9; s3.city = 'Alexandria'; s3.player.age = 35;
const made = createBusiness(s3, 'cafe', 'Month cafe', {});
const b3 = (s3.career.businesses || []).filter(b => b.typeId === 'cafe').slice(-1)[0] || made.business;
b3.capitalInvested = 100000; b3.capitalYear = 2026;
s3.year = 2030; s3.month = 3;
computeBusinessMonthFull(s3, b3);
const want = Math.round(100000 * (wageFactor('egy', 2030) / wageFactor('egy', 2026)));
assert(Math.abs(b3.capitalInvested - want) <= 2, `the monthly run moves the capital to 2030 money: ${b3.capitalInvested} against ${want}`);
assert.equal(b3.capitalYear, 2030);

console.log('v518 money year ok');
