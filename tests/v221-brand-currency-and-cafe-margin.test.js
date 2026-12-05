import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import*as B from'../src/systems/businessEngine.js';
import*as M from'../src/systems/businessManager.js';
import{computeBusinessMonthFull}from'../src/systems/businessMonthly.js';
function run(country,id,seed,months){
  const S=createNewLifeState({country,seed,familyTier:'wealthy',birthYear:1995});ensureExtendedState(S);S.year=2025;S.month=3;S.player.age=30;S.money.cash=1e12;
  const bp=B.listAllBusinessVentures(S).find(b=>b.id===id);const ev=B.evaluateBusinessLaunch(S,bp);
  const sl=M.managerShortlist(S,{country,monthlyRev:ev.revLocal,capitalInvested:ev.capitalLocal,staffRoles:[]});
  B.createBusiness(S,id,'T',{runBy:'manager',manager:sl[2]||sl[0],mode:'full_time'});const biz=S.career.businesses.at(-1);
  const rows=[];
  for(let m=0;m<months;m++){S.month=(S.month%12)+1;if(S.month===1)S.year++;
    for(const a of [...(biz.managerAsks||[])]){try{M.answerManagerAsk(S,biz,a.id,true)}catch(e){}}
    const pl=computeBusinessMonthFull(S,biz);biz.lastPL=null;if(!pl)break;rows.push(pl);}
  return{biz,rows};
}
/* Brand: after a year the brand value is the same order of size in every country (it used to be 50x larger in Japan).
   v2xx: BRAND NEEDS A PROFITABLE MONTH. applyBrandMonth subtracts a base plus a share of the loss in a month that
   loses money and floors the value at zero, so a country whose cafe loses every month ends the year at 0 and the
   parity check above is not what is being measured there. The parity assertion is kept, over the countries that
   actually made a profit, and the rule itself is asserted for all four: brand is zero exactly where the year lost
   money. Nothing here is a currency fault: the brand figure is in home money and it is the month that decides it. */
/* v664 - BRAND FOLLOWS CUSTOMERS, NOT MONEY, AND THIS TEST FOLLOWS THE RULE. Parent ruling, 4 Dec 2026: brand measures
   recognition, which grows with the customers a shop actually served and how satisfied they were, not with the profit it
   made - a shop can earn a lot from few customers at high prices and must not look famous for it. What was here before:
   `assert.equal(year[c].brand, 0, c+' lost money every month, so its brand is zero')` and a half-to-twice band between the
   profitable countries. Both asserted the money rule, and the band failed at 2.12 because Japan earned four times Turkey's
   profit and came out with half its brand. The money rule is gone for a shop launched now (brandCustomersV664), so the
   assertions below are re-derived line by line rather than nudged:
     1. every country that served customers carries a brand - losing money no longer erases a name (egy loses every month
        of the year and still has a brand, which the old rule forbade);
     2. the ORDER of brands matches the ORDER of customers served, country by country - that is the rule, stated directly;
     3. the high-profit, low-volume year does not win: Japan earns four times Turkey's profit and has the smaller brand,
        and the country with the most customers, not the most money, carries the biggest brand.
   Measured on this fixture, one year, cafe, seed 5 (brand / profit / items served): egy 1,861 / -367,246 / 43,028;
   tur 2,002 / 1,059,757 / 50,112; jpn 2,168 / 4,198,838 / 58,451; usa 2,625 / -103,777 / 81,250. */
const year={};const servedOf=(r)=>r.rows.reduce((a,x)=>a+(Array.isArray(x.items)?x.items.reduce((n,i)=>n+(Number(i.units)||0),0):0),0);
for(const c of['egy','usa','tur','jpn']){const r=run(c,'cafe',5,12);year[c]={brand:r.biz.brandValue,profit:r.rows.reduce((a,x)=>a+x.profit,0),served:servedOf(r)};}
const cs=['egy','usa','tur','jpn'];
/* 1. a shop that served customers is recognised, whether or not the year made money */
for(const c of cs)assert.ok(year[c].served>0,`${c} served customers`),assert.ok(year[c].brand>0,`${c} served ${Math.round(year[c].served)} items and carries a brand (${year[c].brand})`);
/* 2. the order of brands is the order of customers */
const byServed=[...cs].sort((a,b)=>year[a].served-year[b].served);
for(let i=1;i<byServed.length;i++)assert.ok(year[byServed[i]].brand>year[byServed[i-1]].brand,`${byServed[i]} served more (${Math.round(year[byServed[i]].served)} against ${Math.round(year[byServed[i-1]].served)}) and its brand is larger (${year[byServed[i]].brand} against ${year[byServed[i-1]].brand})`);
/* 3. money does not buy recognition. The rule, stated without naming a country: wherever the year that earned the most is not the year that
   served the most, the one that earned the most does not carry the bigger brand. Which country that is depends on the cost model (v686 removed
   21 dead catalogue constants and Turkey, not Japan, became the most profitable fixture), so no league table is pinned here. */
const brandBeatsMoney = (y) => { const ks = Object.keys(y); const rich = [...ks].sort((a, b) => y[b].profit - y[a].profit)[0], busy = [...ks].sort((a, b) => y[b].served - y[a].served)[0];
  return rich === busy ? { vacuous: true } : { ok: y[rich].brand < y[busy].brand, rich, busy }; };
const verdict = brandBeatsMoney(year);
if (!verdict.vacuous) assert.ok(verdict.ok, `the highest-profit year (${verdict.rich}) does not carry a bigger brand than the busiest (${verdict.busy}): ${year[verdict.rich].brand} against ${year[verdict.busy].brand}`);
assert.equal(byServed.at(-1), [...cs].sort((a, b) => year[b].brand - year[a].brand)[0], 'the most customers, not the most money, carry the biggest brand');
/* PLANTED: the rule is not vacuous. A brand that followed profit fails it; one that follows customers passes it; and when the richest year is also
   the busiest the rule makes no claim, rather than failing on a coincidence of the fixture. */
assert.equal(brandBeatsMoney({ a: { brand: 5, profit: 100, served: 10 }, b: { brand: 9, profit: 1, served: 50 } }).ok, true);
assert.equal(brandBeatsMoney({ a: { brand: 9, profit: 100, served: 10 }, b: { brand: 5, profit: 1, served: 50 } }).ok, false);
assert.equal(brandBeatsMoney({ a: { brand: 5, profit: 100, served: 50 }, b: { brand: 9, profit: 1, served: 10 } }).vacuous, true);
console.log('ok v221 brand currency and cafe margin');
