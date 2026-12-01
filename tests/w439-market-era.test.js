// w439 - v424: market assets are priced and named only from their year; plus the card Infinite floor carried from w438.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { GLOBAL_MARKET_ASSETS, V1_WORLD_MARKETS, V1_CREDIT_CARDS, marketAssetName } from '../src/data/megaFinanceAndMarkets.js';
import { CARD_TIER_FIRST, cardsOnOffer } from '../src/data/cardEra.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';
import { marketAssetsFor, marketPositionName } from '../src/data/megaFinanceAndMarkets.js';
import { EVENTS_MONEY_HEALTH_CAREER } from '../src/data/eventsMoneyHealthCareer.js';
import { resolveEventCtx } from '../src/systems/eventEngine.js';
import { tickMegaSystemsMonthly, investInMarketAsset, liquidateMarketAsset } from '../src/systems/completeLifeSystems.js';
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
/* the real markets screen: name follows the year, holdings follow the year, assets follow the country */
const scr = (cc, y) => { const S = createNewLifeState({ seed: 4, country: cc, birthYear: y - 30, gender: 'm' }); ensureExtendedState(S); S.year = y; S.player.age = 30; S.money.cash = 1e7; return S; };
{ const h80 = renderFinanceTabHtml(scr('usa', 1980), { finSub: 'markets' }); assert.ok(/S&amp;P 500 US Index Fund|S&P 500 US Index Fund/.test(h80) && !/VOO|SPY/.test(h80), 'usa 1980 screen');
  const h15 = renderFinanceTabHtml(scr('usa', 2015), { finSub: 'markets' }); assert.ok(/VOO/.test(h15), 'usa 2015 screen shows VOO');
  const h26 = renderFinanceTabHtml(scr('usa', 2026), { finSub: 'markets' }); assert.ok(/VOO/.test(h26) && /Markets you can invest in/.test(h26)); }
for (const cc of ['deu', 'usa']) { const h = renderFinanceTabHtml(scr(cc, 2026), { finSub: 'markets' }); assert.ok(!/Tadawul|Al Rajhi|Egyptian Treasury|Nikkei|Nifty/.test(h), cc + ' 2026 screen shows no foreign home-market asset'); }
assert.equal(av('idx_sp500'), 1976); assert.equal(av('stk_alrajhi'), 1988);
assert.match(nameIn('stk_alrajhi', 1988), /Banking & Investment Corp/); assert.match(nameIn('stk_alrajhi', 2005), /Banking & Investment Corp/); assert.equal(nameIn('stk_alrajhi', 2006), 'Al Rajhi Bank Shares (1120.SR)');
const ids = (cc, y) => marketAssetsFor(scr(cc, y)).map(a => a.id);
assert.ok(ids('sau', 1988).includes('stk_alrajhi') && !ids('sau', 1987).includes('stk_alrajhi'));
for (const bad of ['idx_tasi', 'stk_alrajhi', 'tbill_egy', 'idx_nikkei225', 'idx_nifty50', 'idx_egx30', 'idx_dfm_emaar', 'sukuk_sovereign']) { assert.ok(!ids('deu', 2026).includes(bad), 'deu 2026 not offered ' + bad); assert.ok(!ids('usa', 2026).includes(bad), 'usa 2026 not offered ' + bad); }
assert.ok(ids('sau', 2026).includes('idx_tasi') && ids('sau', 2026).includes('sukuk_sovereign') && ids('uae', 2026).includes('sukuk_sovereign') && ids('egy', 2026).includes('tbill_egy') && ids('deu', 2026).includes('idx_dax40'));
for (const cc of ['usa', 'deu', 'fra', 'jpn', 'sau', 'egy', 'ind', 'gbr', 'bra']) assert.ok(ids(cc, 2026).length >= 5, cc + ' still has a market list');
assert.equal(investInMarketAsset(scr('deu', 2026), 'idx_tasi', 1000).ok, false, 'a German player cannot buy TASI');
{ const S = scr('usa', 1980); investInMarketAsset(S, 'idx_sp500', 1000); S.year = 2026;
  assert.match(marketPositionName(S, S.investments[0]), /VOO/, 'holding follows the year name');
  assert.match(renderFinanceTabHtml(S, { finSub: 'markets' }), /VOO[\s\S]*Market Value/, 'holdings row shows the era name');
  /* December tick: the dividend wallet line names the era name */
  S.month = 12; S.year = 2026; tickMegaSystemsMonthly(S);
  const allText = JSON.stringify(S);
  assert.ok(/Annual dividend\/coupon: S&P 500 US Index ETF \(VOO\)/.test(allText.replace(/\\u0026/g, '&')), 'dividend line uses era name');
  const r = liquidateMarketAsset(S, 'idx_sp500'); assert.match(r.msg, /VOO/, 'sell message follows the year name');
  const jt = JSON.stringify(S.journal || []); assert.ok(/Closed S&P 500 US Index ETF \(VOO\) position/.test(jt.replace(/\\u0026/g, '&')), 'sell journal line uses era name'); }
/* friend's tip event text */
{ const ev = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_money_investment_tip'); const S = scr('usa', 2015); const sc = ev.build(S, resolveEventCtx(S)); assert.ok(/QQQ|VOO/.test(sc.text) && !/DAX|Nifty|Nikkei/.test(sc.text), 'tip names a US asset in 2015: ' + sc.text.slice(0, 120)); }
{ const ev = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_money_investment_tip'); const S = scr('usa', 1997); const sc = ev.build(S, resolveEventCtx(S)); assert.ok(/S&P 500 US Index ETF \(SPY\)/.test(sc.text) && !/Nifty/.test(sc.text), 'usa 1997 tip names a US asset, not an Indian one: ' + sc.text.slice(0, 140)); }
/* section title count */
for (const [cc, y] of [['usa', 1980], ['usa', 2026], ['deu', 2026], ['sau', 2026]]) { const S = scr(cc, y); const m = renderFinanceTabHtml(S, { finSub: 'markets' }).match(/Markets you can invest in \((\d+)\)/); assert.equal(Number(m[1]), marketAssetsFor(S).length, cc + ' ' + y + ' title count'); }
/* carried from w438: Infinite floor */
assert.equal(CARD_TIER_FIRST.infinite, 2003);
for (const cc of Object.keys(V1_CREDIT_CARDS)) for (const y of [2002]) { const S = createNewLifeState({ seed: 4, country: cc, birthYear: 1970, gender: 'm' }); ensureExtendedState(S); S.year = y; assert.ok(!cardsOnOffer(S, V1_CREDIT_CARDS).some(c => c.tier === 'infinite'), `${cc} ${y}: no Infinite`); }
console.log('w439 ok');
