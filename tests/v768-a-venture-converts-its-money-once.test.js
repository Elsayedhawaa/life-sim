/* v768 - A VENTURE'S BASE REVENUE IS MULTIPLIED BY A WAGE RATIO THAT IS ITSELF RELATIVE TO EGYPT.
   That sentence is true, it is deliberate, and it is the model. What was wrong was the arithmetic around it:
     1. THE MONEY WAS CONVERTED TWICE. A v1 row's takings are Egyptian money - retail_shop's row says 120,000 EGP a month. The row was
        normalised by dividing that by a FIXED 50 into dollars; v2.18 then converted those dollars into the trading country at the game's
        own rate (55.83 EGP to the dollar in 2026) and multiplied by the wage ratio. For Egypt itself the 50 and the 55.83 are two nominal
        conversions in opposite directions, so the Egyptian shop was priced 143,388 EGP against its own row's 120,000.
     2. THE FLOOR FACTOR WAS ANCHORED AT THE 6 m2 MARKET STALL, so a real 250 m2 floor multiplied the trade's shop month by 41.7. A
        120,000 EGP month is a shop's month, not a stall's. That is where 896,042 came from in New York.
   Removing the wage ratio was measured and rejected: 39 of 50 trades in the United States and 33 of 50 in Japan went from profitable to
   loss-making without it, because it is the only thing in the tree that scales an Egyptian takings row to a country with other wages.
   Honest and playable beats honest and empty (parent ruling, 6 Dec 2026). So the ratio stays, the card says it is modelled, the money is
   converted once from the money it was written in, and the anchor is the trade's own 45 m2 shop. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { convertCurrency, REFERENCE_YEAR } from '../src/data/economy.js';
import { ventureLocalPricingIn, ventureEraFactor, localEraFactor, ventureWageScale, findVentureRow, evaluateBusinessLaunch, floorReferenceAreaFor, createBusiness, shopCeilingForAreaV783 } from '../src/systems/businessEngine.js';
import { REFERENCE_ROTA_AREA } from '../src/data/ventureCatalog.js';

const state = (country, city) => { const s = createNewLifeState({ country, seed: 768 }); ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e12; s.city = city; return s; };
const sEgy = state('egy', 'Cairo');
const retail = findVentureRow(sEgy, 'retail_shop');

/* THE ROW CARRIES THE MONEY IT WAS WRITTEN IN. */
assert.equal(retail.baseCurrency, 'egy');
assert.equal(retail.baseRevEgp, 120000, 'the row says 120,000 EGP a month, and that figure rides with it');

/* EGYPT IS PRICED AT ITS OWN ROW, NOT 19 PER CENT ABOVE IT: one conversion (egy to egy is the identity), the wage ratio (1.0 in
   Egypt), and the era factor. */
const era = ventureEraFactor(2026);
const egy = ventureLocalPricingIn(sEgy, retail, 'egy');
assert.equal(egy.revLocal, Math.round(120000 * ventureWageScale('egy', 2026) * era));
assert.ok(egy.revLocal < 143388, 'the live tree priced Egypt at 143,388 EGP against its own row of 120,000');

/* A COUNTRY OUTSIDE EGYPT: converted once from Egyptian money, then scaled by that country's wage level. No fixed 50 anywhere. */
const sUsa = state('usa', 'New York');
const usa = ventureLocalPricingIn(sUsa, retail, 'usa');
assert.equal(usa.revLocal, Math.round(convertCurrency(120000, 'egy', 'usa', 2026) * ventureWageScale('usa', 2026) * era));
assert.ok(usa.revLocal < 48967, `a New York shop's shop month is ${usa.revLocal}, below the 48,967 the fixed 50 produced`);
assert.ok(usa.revLocal > 30000, 'and it is still a New York shop month, because the wage ratio is the model and it stays');

/* THE INVARIANT THAT MAKES "PRICED AT ITS OWN ROW" MEAN SOMETHING (parent, 6 Dec 2026): played in the row's own reference year, a
   row prices at its own figure EXACTLY, not within a tolerance. The rows are 2026 figures - the fields are named ...Usd2026 and
   REFERENCE_YEAR is 2026 - so an era factor anchored anywhere else multiplies every row by a one-year step for no reason. This fails
   loudly if anyone re-anchors the factor: it was dividing by 2025, which put this 120,000 EGP row at 145,631 in 2026. */
assert.equal(REFERENCE_YEAR, 2026, 'the rows are 2026 figures');
assert.equal(ventureEraFactor(2026), 1, 'played in its own year, the dollar era factor is exactly one');
assert.equal(localEraFactor('egy', 2026), 1, 'and so is the Egyptian one');
assert.equal(egy.revLocal, 120000, 'so the Egyptian retail row prices at its own 120,000 EGP, exactly');
const s2026usa = state('usa', 'New York');
assert.equal(ventureLocalPricingIn(s2026usa, retail, 'usa').revLocal,
  Math.round(convertCurrency(120000, 'egy', 'usa', 2026) * ventureWageScale('usa', 2026)),
  'and a New York shop is one conversion and one wage level, with nothing left over');

/* THE FLOOR FACTOR IS ANCHORED AT THE TRADE'S OWN SHOP, NOT AT THE STALL. The stall stays rentable and stays 6 m2. */
assert.equal(floorReferenceAreaFor(sUsa, retail), 6, 'the market stall is still the smallest rentable unit');
assert.equal(REFERENCE_ROTA_AREA, 45, 'the anchor is the unit the rota is anchored at');
const ev = evaluateBusinessLaunch(sUsa, retail);
assert.ok(Math.abs(ev.revLocal - usa.revLocal) <= 1, 'the launch reads the same figure the pricing owner produces');
/* a launch on a 250 m2 floor books the country's sourced ceiling per square metre times the floor (v782), not the 250/45 the
   v768 floor factor produced and not the 41.7 the stall anchor produced before it. v782 SUPERSEDED the floor factor for this
   trade: its takings now come from shopCeilingForAreaV783, so 227,667 is a figure that no longer exists in the model and must
   not be restored. The 250 m2 unit and the one conversion above are still what this test is about. */
const s2 = state('usa', 'New York');
const made = createBusiness(s2, 'retail_shop', 'T', { mode: 'full_time' });
const biz = made.biz;
assert.equal(Math.round(biz.premises.areaM2), 250, 'the shop opens on the 250 m2 unit');
assert.equal(Math.round(biz.monthlyRev), Math.round(shopCeilingForAreaV783('usa', 250, 'retail_shop')),
  'the floor factor is the country\'s ceiling per square metre over the floor (v782 superseded the 250/45 factor)');
assert.ok(Math.round(biz.monthlyRev) < 2040292 / 5, 'and nowhere near the 2,040,292 the stall anchor booked');

console.log('v768: a venture\'s money is converted once from the money it was written in, the floor factor is anchored at the trade\'s own shop, and the wage ratio stays as the stated model.');
