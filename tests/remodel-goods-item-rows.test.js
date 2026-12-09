import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { launchDistrictQuote } from '../src/systems/businessPremises.js';
import { launchPreviewMonth } from '../src/ui/businessScreens.js';
import { launchSmallBusiness } from '../src/systems/careerEducationEngine.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { worldEventEffects } from '../src/systems/worldEvents.js';
import { hashSeed } from '../src/core/rng.js';
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
/* Goods route (a): goods is the item rows the shop sold, not a stock share
   of takings laid over them. Egypt cafe fixture measured before the fix:
   goods 75,419 against item rows 46,822, net 19,124. */
function fixture(country, city) {
  const S = createNewLifeState({ country, seed: 5 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e12; S.city = city;
  return S;
}
for (const [id, district, city, country] of [['cafe','Heliopolis','Cairo','egy'],['bakery','Heliopolis','Cairo','egy'],['cafe','Camden','London','gbr']]) {
  const S = fixture(country, city);
  const quote = launchDistrictQuote(S, id, district, city, null, 'comm_shop');
  const card = launchPreviewMonth(S, id, district, { mode:'full_time', runBy:'self', unitId:'comm_shop', unitRent:quote.rent, unitLabel:quote.unit.label, unitCondition:90 });
  const P = fixture(country, city); P.quoteMode = true;
  const opts = { mode:'full_time', runBy:'self', district, unitId:'comm_shop', unitLabel:quote.unit.label, unitRent:quote.rent, rentUpfrontLocal:quote.rent, unitCondition:90, stockMonthUnits:card.monthUnits };
  launchSmallBusiness(P, id, 'Preview', opts) || createBusiness(P, id, 'Preview', opts);
  const biz = (P.career.businesses || []).slice(-1)[0];
  P.month = 4;
  P.rngState = hashSeed(`${P.seed}|launch-preview|${id}|${district}|comm_shop|full_time|self`);
  biz.rngLock = 1;
  const pl = computeBusinessMonthFull(P, biz, { worldRevenueMult: worldEventEffects(P, P.country).businessRevenue, varianceOff: true });
  const itemGoods = Math.round((pl.items || []).reduce((n, i) => n + (Number(i.cogs) || 0), 0));
  assert.ok(itemGoods > 0, `${id} ${country}: item rows carry goods`);
  assert.equal(Math.round(pl.goods), itemGoods, `${id} ${country}: goods ${pl.goods} != item rows ${itemGoods}`);
  assert.equal(Math.round(pl.net), Math.round(card.pl.net), `${id} ${country}: card and press agree`);
  console.log(id, country, 'goods', itemGoods, 'net', Math.round(pl.net));
}
console.log('PASS remodel-goods-item-rows');
