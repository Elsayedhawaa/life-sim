// w439 - v424: market assets are priced and named only from their year; plus the card Infinite floor carried from w438.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { GLOBAL_MARKET_ASSETS, V1_WORLD_MARKETS, V1_CREDIT_CARDS, marketAssetName } from '../src/data/megaFinanceAndMarkets.js';
import { CARD_TIER_FIRST, cardsOnOffer } from '../src/data/cardEra.js';
import { investInMarketAsset } from '../src/systems/completeLifeSystems.js';
for (const a of GLOBAL_MARKET_ASSETS) {
  assert.ok(Number.isFinite(a.availableFrom), a.id + ': has availableFrom');
  const ys = (a.eraNames || []).map(e => e[0]); assert.deepEqual(ys, [...ys].sort((x, y) => x - y), a.id + ': eraNames sorted');
}
const walk = (v, f) => { if (Array.isArray(v)) v.forEach(x => walk(x, f)); else if (v && typeof v === 'object') { if (v.id && v.name) f(v); Object.values(v).forEach(x => walk(x, f)); } };
let wm = 0; walk(V1_WORLD_MARKETS, m => { wm++; assert.ok(Number.isFinite(m.launchYear), m.id + ': world market has launchYear'); }); assert.ok(wm > 0);
const nameIn = (id, y) => marketAssetName(GLOBAL_MARKET_ASSETS.find(a => a.id === id), y);
const ban = [[/VOO/, 2010], [/SPY/, 1993], [/QQQ/, 1999], [/DAX 40/, 2021], [/Fawry/, 2019], [/ADNOC/, 2017], [/EGX 30/, 2009], [/ETF/, 1993]];
for (const a of GLOBAL_MARKET_ASSETS) for (const y of [1960, 1976, 1985, 1992, 1993, 1998, 2000, 2008, 2009, 2010, 2016, 2018, 2020, 2021, 2026]) {
  if (y < a.availableFrom) continue;
  const n = marketAssetName(a, y);
  for (const [re, from] of ban) if (y < from) assert.ok(!re.test(n), `${a.id} ${y}: "${n}" names ${re} before ${from}`);
}
assert.equal(nameIn('idx_sp500', 1976), 'S&P 500 US Index Fund'); assert.match(nameIn('idx_sp500', 1993), /SPY/); assert.match(nameIn('idx_sp500', 2009), /SPY/); assert.match(nameIn('idx_sp500', 2010), /VOO/);
assert.match(nameIn('idx_dax40', 2020), /DAX 30/); assert.match(nameIn('idx_dax40', 2021), /DAX 40/);
assert.match(nameIn('idx_egx30', 2018), /^EGX 30.*CIB\/TMG\)$/); assert.match(nameIn('idx_egx30', 2019), /Fawry/); assert.match(nameIn('idx_egx30', 2005), /^CASE 30/);
assert.match(nameIn('idx_dfm_emaar', 2016), /\(Emaar\)$/); assert.match(nameIn('idx_dfm_emaar', 2017), /ADNOC/);
const av = id => GLOBAL_MARKET_ASSETS.find(a => a.id === id).availableFrom;
assert.equal(av('cry_btc'), 2011); assert.equal(av('cry_eth'), 2016); assert.equal(av('idx_nasdaq100'), 1999); assert.equal(av('stk_aramco'), 2019);
assert.ok(av('idx_islamic_world') >= 2007 && av('idx_dax40') >= 2000 && av('idx_nikkei225') >= 1985 && av('reit_global') >= 1995);
/* the purchase journal and result use the era name */
{ const S = createNewLifeState({ seed: 4, country: 'usa', birthYear: 1946, gender: 'm' }); ensureExtendedState(S); S.year = 1980; S.player.age = 34; S.money.cash = 1e7;
  const r = investInMarketAsset(S, 'idx_sp500', 1000); assert.equal(r.ok, true, r.msg); assert.ok(/Index Fund/.test(r.msg) && !/VOO|ETF/.test(r.msg), 'result uses 1980 name: ' + r.msg);
  S.year = 2015; const r2 = investInMarketAsset(S, 'idx_sp500', 1000); assert.ok(/VOO/.test(r2.msg), 'result uses the 2015 name: ' + r2.msg);
  S.year = 1980;
  assert.equal(investInMarketAsset(S, 'cry_btc', 1000).ok, false, 'Bitcoin not buyable in 1980'); }
/* carried from w438: Infinite floor */
assert.equal(CARD_TIER_FIRST.infinite, 2003);
for (const cc of Object.keys(V1_CREDIT_CARDS)) for (const y of [2002]) { const S = createNewLifeState({ seed: 4, country: cc, birthYear: 1970, gender: 'm' }); ensureExtendedState(S); S.year = y; assert.ok(!cardsOnOffer(S, V1_CREDIT_CARDS).some(c => c.tier === 'infinite'), `${cc} ${y}: no Infinite`); }
console.log('w439 ok');
