import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {createBusiness} from '../src/systems/businessEngine.js';
import {techAction,TECH_NICHES,TECH_ARR_PER_EMPLOYEE,TECH_ARR_BAND_SWITCH,techArrBandKey,techArrPerEmployee,techHeads,techPayingAccountCeiling,computeTechMonth} from '../src/systems/techStartup.js';
const S=createNewLifeState({country:'usa',seed:94});ensureExtendedState(S);S.year=2026;S.month=1;S.player.age=30;S.money.cash=1e8;S.money.savings=0;
const launched=createBusiness(S,'tech_founder','Ceiling Labs',{mode:'full_time'});assert.ok(launched.ok,launched.msg);const b=launched.biz;
{const _r=techAction(S,b,'niche','saas');assert.ok(_r.ok,_r.msg);}
/* The two figures the rule is built on, and the switch between them, are the survey's numbers and are not to be nudged to fit a test. */
assert.equal(TECH_ARR_PER_EMPLOYEE.belowOneMillion,71429);assert.equal(TECH_ARR_PER_EMPLOYEE.atOrAboveOneMillion,141125);assert.equal(TECH_ARR_BAND_SWITCH,1000000);
assert.equal(techArrBandKey(999999),'belowOneMillion');assert.equal(techArrBandKey(1000000),'atOrAboveOneMillion');
/* The two sourced figures are the ends of a ramp, and the ramp is the game's device: flat at 71,429 to 500k, straight to 141,125
   at 1.5M, flat above. The midpoint is the average of the two, so a company halfway across reads 106,277 a head. */
assert.equal(Math.round(techArrPerEmployee(400000)),71429);
assert.equal(Math.round(techArrPerEmployee(500000)),71429);
assert.equal(Math.round(techArrPerEmployee(1000000)),106277);
assert.equal(Math.round(techArrPerEmployee(1500000)),141125);
assert.equal(Math.round(techArrPerEmployee(2000000)),141125);
assert.ok(techArrPerEmployee(900000)<techArrPerEmployee(1100000),'the ramp rises with ARR');
/* The prices this change must not touch (one figure, one owner: TECH_NICHES.price). */
assert.deepEqual(Object.fromEntries(Object.entries(TECH_NICHES).map(([k,v])=>[k,v.price])),{saas:.18,apps:.02,games:.04,ai:.28,social:.0006,marketplace:.05,fintech:.1});
/* Sign-ups converting to paying customers: the two sourced rates, and apps at RevenueCat's day-35 freemium median. */
assert.equal(TECH_NICHES.saas.payRate,.08);assert.equal(TECH_NICHES.ai.payRate,.08);assert.equal(TECH_NICHES.apps.payRate,.022);
/* People are counted the way capacity counts them: a full-time founder is one, a part-time one 0.45, plus every employee's rota share. */
assert.equal(techHeads({mode:'full_time',staff:[]}),1);assert.equal(techHeads({mode:'part_time',staff:[]}),.45);
assert.equal(techHeads({mode:'full_time',staff:[{role:'developer',hoursPerWeek:20},{role:'sales',hoursPerWeek:40}]}),2.5);
/* The ceiling is accounts per person: band divided by what one account is worth for a year, times the people. A 2026 US SaaS seat at
   the realised 1,229 dollars a month is 14,748 dollars a year, so a sub-1M company carries 71,429/14,748 = 4.84 accounts a person. */
const ceil=(payers)=>techPayingAccountCeiling(S,b,TECH_NICHES.saas,1229,payers,true);
const low=ceil(10);assert.equal(low.key,'belowOneMillion');assert.equal(Math.round(low.accountValueUsd),14748);assert.equal(Math.round(low.accountsPerHead*100)/100,4.84);assert.equal(low.heads,1);assert.equal(low.accounts,4);
const high=ceil(1000);assert.equal(high.key,'atOrAboveOneMillion');assert.equal(high.accounts,9);
/* The switch is the 1M ARR line itself: 67 accounts of 14,748 is 987,876 and stays under, 68 is 1,002,864 and crosses. */
assert.equal(ceil(67).key,'belowOneMillion');assert.equal(ceil(68).key,'atOrAboveOneMillion');
/* At three people the same company carries floor(4.84 x 3) = 14 accounts under the line and floor(9.57 x 3) = 28 over it. */
assert.equal(techPayingAccountCeiling(S,b,TECH_NICHES.saas,1229,10,true).accounts,4);
const three={...b,mode:'full_time',staff:[{role:'developer',hoursPerWeek:40},{role:'sales',hoursPerWeek:40}]};
assert.equal(techPayingAccountCeiling(S,three,TECH_NICHES.saas,1229,10,true).accounts,14);
assert.equal(techPayingAccountCeiling(S,three,TECH_NICHES.saas,1229,1000,true).accounts,28);
/* Revenue per head cannot pass the band however good the product is: the cap binds the month itself, not a report of it. */
const copy=JSON.parse(JSON.stringify(b));copy.tech.niche='saas';copy.tech.stage='live';copy.tech.lastMonth=null;copy.tech.price=1229;copy.tech.users=5000;copy.tech.payers=0;copy.tech.billable=0;
const out=computeTechMonth(S,copy,()=>({tax:0,label:'test'}));
assert.ok(copy.tech.payCeiling,'a live SaaS month records the ceiling it applied');
/* The audience itself stops where the paying capacity stops: a company that cannot serve another customer stops acquiring one, so
   users = accounts / conversion, and cloud is still charged per served user, so cost and revenue grow together. */
assert.equal(copy.tech.users,copy.tech.payCeiling.audienceCeiling,'the audience stops where the paying capacity stops');
assert.equal(copy.tech.users,Math.floor(copy.tech.payCeiling.accounts/TECH_NICHES.saas.payRate));
assert.equal(out.payers,copy.tech.payCeiling.accounts);
assert.equal(out.revenue,Math.round(out.payers*out.price));/* margin rules: month revenue whole units, unit price keeps piastres */
assert.ok(out.payers*out.price*12/copy.tech.payCeiling.heads<=copy.tech.payCeiling.perEmployee,'revenue per head is inside the band');
/* A one-off sale and an advertising audience are not accounts that recur, so the ceiling does not touch them. */
for(const niche of ['social','games']){const c2=JSON.parse(JSON.stringify(b));c2.tech.niche=niche;c2.tech.stage='live';c2.tech.lastMonth=null;c2.tech.price=100;c2.tech.users=5000;c2.tech.payers=0;c2.tech.billable=0;c2.tech.payCeiling=undefined;const o2=computeTechMonth(S,c2,()=>({tax:0,label:'test'}));assert.equal(c2.tech.payCeiling,undefined,niche+' has no paying accounts to cap');assert.ok(Number.isFinite(o2.revenue));}
console.log('v674h: the two survey bands and the 1M switch, untouched prices, sourced conversion rates, people counted as capacity counts them, the accounts-per-head arithmetic at one and three people, the month clamped to the ceiling, and no cap on one-off sales or advertising pass.');
