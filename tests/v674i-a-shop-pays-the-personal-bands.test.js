/* v674i - THE PLAYER'S SHOP IS A SOLE TRADE. One person trading in his own name: his profit takes the personal bands with the 20,000 a
   year personal exemption applied before the brackets, and carries no social insurance, because insurance is charged on wages. The flat
   22.5% corporate rate stays in the tree for a registered company, which nothing he owns today is. Bands: PwC Egypt individual summary,
   read 5 December 2026. Exemption: Law 7 of 2024, Deloitte Middle East, 4 April 2024, read 5 December 2026. */
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {computeBusinessTax} from '../src/systems/businessEngine.js';
import {computeMonthlyNetPay,egyptCorporateProfitTaxAnnual} from '../src/data/economy.js';
import {businessTaxLineLabel} from '../src/systems/economyEngine.js';
const S=(y,country='egy')=>{const s=ensureExtendedState(createNewLifeState({seed:7,country,birthYear:1970}));s.year=y;s.month=6;return s;};
/* 2026, 6,000 a month: 72,000 less the 20,000 exemption leaves 52,000; 40,000 at 0% and 12,000 at 10% is 1,200 a year, 100 a month. */
assert.equal(computeBusinessTax(S(2026),6000).tax,100);
/* Below the exempt total (20,000 + the 40,000 zero band) there is no tax at all, and the line says so rather than naming a jurisdiction. */
const low=computeBusinessTax(S(2026),4000);assert.equal(low.tax,0);assert.match(low.label,/no tax was due/);
/* The bands are era-scaled in this game and the printed line says so: it must never read as the statute. */
const line=computeBusinessTax(S(2026),6000).label;assert.match(line,/personal bands/);assert.match(line,/adjusted for the era/);
/* The player line carries no meta vocabulary: no game, no statute, nothing that breaks the fiction (w388 and w383 own that guard). */
assert.ok(!/game/i.test(line),'the player line never says game');assert.ok(!/statute/i.test(line),'the player line never says statute');
/* The ledger line leads with the shop and the month, then a colon, then the sentence: the shop name never trails the tax sentence
   as a comma clause. v674i recut, the append the publisher flagged. */
const ledgerLine=businessTaxLineLabel({name:'Hawaa Specialty',taxLabel:line},5,1999);
assert.equal(ledgerLine,`Hawaa Specialty (5/1999): ${line}`);
assert.ok(ledgerLine.startsWith('Hawaa Specialty (5/1999): '),'the shop and the month lead the line');
assert.ok(!/, Hawaa Specialty/.test(ledgerLine),'the shop name does not trail the tax sentence');
assert.match(ledgerLine,/adjusted for the era/);
/* No social insurance on a profit tax. */

assert.equal(computeMonthlyNetPay(6000,'egy',2026,true,null,{profitTax:true}).socialSecurity,0);
/* A wage still pays its insurance, so the exemption and the zero social are the profit path only. */
assert.ok(computeMonthlyNetPay(6000,'egy',2026,true,null).socialSecurity>0);
/* The company model is untouched: 22.5% of 72,000 is 16,200 a year, which is what a registered company would pay. */
assert.equal(egyptCorporateProfitTaxAnnual(72000,2026),16200);
/* Only Egypt's exemption applies. A US business keeps its own brackets with no 20,000 deduction. */
{
  const us=computeBusinessTax(S(2026,'usa'),6000).tax;
  const usPay=Math.round(computeMonthlyNetPay(6000,'usa',2026,true,null,{profitTax:true}).incomeTax);
  assert.equal(us,usPay);
}
/* Earlier years scale the bands and the exemption by wageFactor, a game device: 1996 at 6,000 is 1,432 a month, hand-derived. */
assert.equal(computeBusinessTax(S(1996),6000).tax,1432);
console.log('v674i: the sole trade path takes the personal bands and the 20,000 exemption with no insurance, the line says the bands are adjusted for the era and carries no meta vocabulary, the ledger line leads with the shop so the name never trails the sentence, the company rate is untouched, and other countries keep their own brackets.');
