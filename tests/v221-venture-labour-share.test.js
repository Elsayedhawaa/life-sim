import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{findVentureRow,evaluateBusinessLaunch,BUSINESS_HOME_REV_MULT,VENTURE_LABOUR_SHARE,VENTURE_MARGIN_BEFORE_OWNER}from'../src/systems/businessEngine.js';
function ev(country,id){const s=createNewLifeState({country,seed:5});ensureExtendedState(s);s.player.age=32;s.year=2026;s.money.cash=1e12;return evaluateBusinessLaunch(s,findVentureRow(s,id),'full_time');}
/* Published labour shares: cafe 28-35%, salon 40-55%, gym payroll median 38.4%. The starter wage bill over takings must sit in each range in every country.

   v812 - A KNOWN LIMIT, WRITTEN DOWN SO NOBODY "FIXES" IT BY MOVING SEVEN COUNTRIES AT ONCE. For salon and gym the wage estimate
   and the revenue carry the same country factor, so this ratio is country-blind by construction: measured 6 Dec 2026 on the
   Egypt fixture set, gym reads 0.173 and salon 0.383 in all seven countries to the digit. The country loop therefore cannot fail
   differently by country for those two ventures, and a change that corrects gym in Japan corrects it in all seven. Cafe and
   restaurant do vary (usa 0.417, egy 0.239, deu 0.491), because their wage and revenue do not scale together. The assertion is
   left exactly as it is - parent's ruling, 6 Dec 2026: leave the bands alone until the diagnosis is on the screen. */
const ranges={cafe:[.28,.35],restaurant:[.28,.36],salon:[.40,.55],gym:[.34,.43]};
for(const c of['usa','gbr','egy','bra','ind','deu','jpn'])for(const[id,[lo,hi]]of Object.entries(ranges)){const e=ev(c,id);const share=e.wageEstimateLocal/(e.revLocal*BUSINESS_HOME_REV_MULT);assert.ok(share>=lo&&share<=hi,c+' '+id+' labour share '+share.toFixed(3));assert.ok((e.costBaseLocal??e.costLocal)+e.wageEstimateLocal<e.revLocal*BUSINESS_HOME_REV_MULT /* costBaseLocal is launch other-costs; costLocal is quoted month other-costs since v555 */,c+' '+id+' a home-start venture covers its costs at expected takings');}
/* US takings now sit inside published monthly ranges (cafe 18-46k with a three-person paid team, gym 15-50k) instead of 99k and 153k */
assert.ok(ev('usa','cafe').revLocal<70000);assert.ok(ev('usa','gym').revLocal<=50000&&ev('usa','gym').revLocal>=15000);
assert.equal(VENTURE_MARGIN_BEFORE_OWNER,.1);assert.ok(VENTURE_LABOUR_SHARE.salon>VENTURE_LABOUR_SHARE.cafe);
console.log('ok v221 venture labour share');
