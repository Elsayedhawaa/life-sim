import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as B from '../src/systems/businessEngine.js';
import { convertCurrency } from '../src/data/economy.js';

/* v787 - A ROW READ IN A PAST YEAR OUTSIDE ITS OWN COUNTRY IS BROUGHT TO THAT YEAR IN ITS OWN PRICE LEVEL FIRST, THEN CONVERTED.
   v768's principle is that a row is converted once, in the money it was written in. The cross-country path was converting a
   2026 Egyptian amount at the reading year's exchange rate and multiplying by the DOLLAR era factor, so Egypt's own deflator
   was never applied and a historical exchange rate did its work instead. The size of the error is the exchange rate's: the same
   55,000 EGP fruit-stall row buys 768 pounds at the 2026 rate and 10,402 at the 1998 rate, so the stall read in Britain 1998
   took 81,831 where Britain 2026 takes 10,533. The guard is the row's own arithmetic: the past-year figure is the row brought to
   that year in Egypt's price level, converted at that year's rate, and scaled by the wage ratio - nothing else. */
const mk = (country, year) => {
  const S = createNewLifeState({ country, seed: 1, familyTier: 'wealthy', birthYear: year - 29 });
  ensureExtendedState(S); S.year = year; S.month = 3; S.player.age = 29; S.money.cash = 1e9;
  return S;
};
const stall = B.findVentureRow(mk('egy', 1998), 'fruit_stall');
const baseEgp = 55000;
assert.equal(stall.baseRevEgp, baseEgp, 'the stall row is 55,000 EGP a month');

/* the Egyptian price level in 1998, from the game's own era factor */
const egyEra1998 = B.localEraFactor('egy', 1998);
assert.ok(egyEra1998 > 0 && egyEra1998 < 0.2, 'Egypt in 1998 is a small fraction of its 2026 price level (' + egyEra1998 + ')');

/* BRITAIN 1998: the row in Egypt's 1998 money, converted at 1998's rate, times the wage ratio - and no dollar era factor */
const gbr1998 = mk('gbr', 1998);
const expected1998 = Math.round(
  convertCurrency(Math.round(baseEgp * egyEra1998), 'egy', 'gbr', 1998) * B.ventureWageScale('gbr', 1998)
);
const priced1998 = Math.round(B.ventureLocalPricingIn(gbr1998, stall, 'gbr').revLocal);
assert.equal(priced1998, expected1998, 'the 1998 British stall is the row in 1998 Egyptian money, converted once (' + priced1998 + ')');
assert.ok(priced1998 < 6000, 'and nowhere near the 71,452 the dollar era factor left it at (' + priced1998 + ')');

/* BRITAIN 2026: the reading year is the year the row was written, so nothing moves */
const gbr2026 = mk('gbr', 2026);
const expected2026 = Math.round(convertCurrency(baseEgp, 'egy', 'gbr', 2026) * B.ventureWageScale('gbr', 2026));
assert.equal(Math.round(B.ventureLocalPricingIn(gbr2026, stall, 'gbr').revLocal), expected2026,
  'a row read in its own year outside its country is unchanged (' + expected2026 + ')');

/* A HOME ROW IS UNTOUCHED: the identity path his own shops take. Egypt's row in Egypt 1998, exactly as before. */
const egy1998 = mk('egy', 1998);
const home = Math.round(B.ventureLocalPricingIn(egy1998, stall, 'egy').revLocal);
assert.equal(home, Math.round(convertCurrency(baseEgp, 'egy', 'egy', 1998) * B.ventureWageScale('egy', 1998) * egyEra1998),
  'the Egyptian stall read in Egypt 1998 is the identity path, unchanged (' + home + ')');

/* EVERY LEGACY TRADE, NOT JUST THE STALL: a firm read abroad in 1998 is brought down by the same rule, and the rule is one line */
const firm = B.findVentureRow(mk('egy', 1998), 'law_firm');
if (firm) {
  const priced = Math.round(B.ventureLocalPricingIn(mk('gbr', 1998), firm, 'gbr').revLocal);
  const expected = Math.round(convertCurrency(Math.round(Number(firm.baseRevEgp || 0) * egyEra1998), 'egy', 'gbr', 1998) * B.ventureWageScale('gbr', 1998));
  assert.equal(priced, expected, 'a law firm read in Britain 1998 follows the same rule (' + priced + ')');
}
console.log('v787: a row read in a past year outside its own country is brought to that year in its own price level before it is converted, and a home row does not move.');
