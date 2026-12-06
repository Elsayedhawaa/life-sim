import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{eraSalary}from'../src/data/economy.js';
import{getCountry}from'../src/data/countries.js';
import*as B from'../src/systems/businessEngine.js';
// GAME DESIGN: venture takings and capital follow local pay across eras, not the exchange rate. Takings over Egypt's mid salary stay in a narrow band from 1990 to 2040 (before, it swung about 5x).
const r=[];
for(const y of[1990,1995,2005,2010,2016,2025,2033,2040]){
  const S=createNewLifeState({seed:3,country:'egy',birthYear:y-30,familyTier:'wealthy',gender:'m'});ensureExtendedState(S);S.year=y;
  const bp=B.findVentureRow(S,'accounting_firm');const e=B.evaluateBusinessLaunch(S,bp);
  r.push(e.capitalLocal/eraSalary(getCountry('egy').annualSalaryTiers2026.mid/12,'egy',y));
}
const mx=Math.max(...r),mn=Math.min(...r);assert.ok(mx/mn<1.35,'capital follows pay: '+r.map(x=>x.toFixed(1)).join(','));
/* v778 - THE ANCHOR IS THE YEAR THE ROWS ARE WRITTEN IN, NOT 2025. This line pinned 2025, and the code's own comment above
   ventureEraFactor has said "an anchor of 2026, so 2026 is exactly 1" since v2.21: the rows are ...Usd2026 figures, so playing their
   own year must return exactly 1 and playing 2025 must return slightly less. Pinning 2025 encoded the drift it was meant to catch,
   which is why a 120,000 EGP row read 145,631 in 2026 instead of its own figure. */
assert.equal(B.ventureEraFactor(2026),1);
assert.ok(B.ventureEraFactor(2025) < 1, 'and 2025 sits below the rows own year: ' + B.ventureEraFactor(2025));
console.log('ok v221 venture era scale');
