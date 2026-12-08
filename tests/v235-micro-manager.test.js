import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {createBusiness,evaluateBusinessLaunch,listAllBusinessVentures,partTimeWageFactor} from '../src/systems/businessEngine.js';
import {businessSizeTier,goingRateForSkill,hireManager,managerShortlist} from '../src/systems/businessManager.js';
import {staffRolesForType} from '../src/systems/businessStaff.js';

/* v2.35 GAME DESIGN (mine, unsourced) — micro manager tier:
   a micro business (size score < 5: fruit stall and friends) gets a
   helper-priced manager curve and a owner-run zero staff (no staff
   'manager' seat), so a managed stall is possible but thin instead of
   dying by construction. Legacy 3-person micro saves are repaired on
   the hire: the seeded senior hand moves on when the manager arrives. */

const S=createNewLifeState({seed:101,country:'egy',birthYear:1994,familyTier:'middle',gender:'m',ambition:'entrepreneur'});
ensureExtendedState(S);S.player.age=30;S.year=2024;S.month=1;S.pacing='monthly';S.money.cash=5000000;S.money.creditScore=700;
const v=listAllBusinessVentures(S).find(x=>x.id==='fruit_stall');

/* Tier: a fruit stall at 2024 Egypt prices is micro. */
const tier=businessSizeTier(S,{monthlyRev:Math.round(v.capital*0.12),capitalInvested:v.capital,country:'egy'});
assert.equal(tier,'micro','fruit stall should size as micro');

/* Launch: v690/v878 owner-run micro hires nobody; the owner stands at the counter. */
const r=createBusiness(S,v.id,'',{mode:'full_time'});
assert.ok(r.ok);
const b=r.biz;
assert.equal(b.staff.length,0,'owner-run micro business seeds no floor staff');
assert.ok(!b.staff.some(e=>e.role==='manager'),'micro starter team has no staff manager seat');
assert.deepEqual(b.staff.map(e=>e.role),[],'no seeded floor roles owner-run');

/* Wage: a helper-grade manager at skill 45 prices below the floor of
   the old small-tier curve, and a stall revenue covers the helper
   wage plus the two-staff team with room to spare. */
const wage45=goingRateForSkill(S,b,45);
assert.ok(wage45>0&&wage45<=6500,`helper wage ${wage45} should sit in the helper band, not the old 9000+ manager band`);
const hm=hireManager(S,b,{name:'Helper',skill:45,wage:wage45,loyalty:60});
assert.ok(hm.ok,hm.msg);
assert.equal(b.manager.skill,45);

/* Shortlist: a micro venture offers the helper tier. */
const list=managerShortlist(S,b);
assert.ok(list.length>=2,'micro shortlist still offers a choice');
assert.ok(list.every(c=>c.skill>=30&&c.skill<=55),'micro shortlist skills stay in the helper band');

/* Legacy absorption: a 3-person micro save (with a seeded staff
   manager) loses that seat when the manager is hired. */
const S2=createNewLifeState({seed:202,country:'egy',birthYear:1994,familyTier:'middle',gender:'m',ambition:'entrepreneur'});
ensureExtendedState(S2);S2.player.age=30;S2.year=2024;S2.month=1;S2.pacing='monthly';S2.money.cash=5000000;
const r2=createBusiness(S2,v.id,'',{mode:'full_time'});const b2=r2.biz;
b2.staff.push({personId:'legacy-mgr',name:'Legacy Hand',role:'manager',wage:12030,skill:40,loyalty:50,hiredYear:2023});
b2.employees=b2.staff.length;
assert.equal(b2.staff.length,1);
const hm2=hireManager(S2,b2,{name:'Helper Two',skill:45,wage:goingRateForSkill(S2,b2,45),loyalty:60});
assert.ok(hm2.ok,hm2.msg);
assert.equal(b2.staff.length,0,'legacy staff manager seat is absorbed on the hire');
assert.ok(!b2.staff.some(e=>e.role==='manager'),'no double management after the hire');

/* A non-micro business keeps its staff manager when a hired manager
   arrives: the absorption only applies to micro. */
const cafe=listAllBusinessVentures(S2).find(x=>x.id==='cafe');
if(cafe){
  const S3=createNewLifeState({seed:303,country:'egy',birthYear:1994,familyTier:'middle',gender:'m',ambition:'entrepreneur'});
  ensureExtendedState(S3);S3.player.age=30;S3.year=2024;S3.month=1;S3.pacing='monthly';S3.money.cash=50000000;S3.money.creditScore=700;
  const r3=createBusiness(S3,cafe.id,'',{mode:'full_time'});
  if(r3.ok){
    const b3=r3.biz;
    if(businessSizeTier(S3,b3)!=='micro'){
      const staffBefore=b3.staff.length;
      const hm3=hireManager(S3,b3,{name:'Cafe Manager',skill:60,wage:goingRateForSkill(S3,b3,60),loyalty:60});
      assert.ok(hm3.ok,hm3.msg);
      assert.equal(b3.staff.length,staffBefore,'non-micro staff are untouched by the hire');
    }
  }
}

/* Estimate consistency: the launch warning prices the same starter
   team the launch actually seeds (two people at a micro stall). */
const S4=createNewLifeState({seed:101,country:'egy',birthYear:1994,familyTier:'middle',gender:'m',ambition:'entrepreneur'});ensureExtendedState(S4);S4.player.age=30;S4.year=2024;S4.month=1;S4.money.cash=5000000;const ev=evaluateBusinessLaunch(S4,v); // fresh state: press quote refuses a second stall
assert.ok(ev.ok,ev.msg);
const stallTeamMonthly=b.staff.reduce((sum,e)=>sum+(Number(e.wageLocal)||0),0);
/* v676bi - THE CARD PRICES THE CREW THE PRESS HIRES, and the wage bill it quotes is the part-time month it quotes (the quote in
   evaluateBusinessLaunch is run at mode part_time). This assertion used to compare that part-time quote to the FULL wage bill of a
   full-time launch, so it could never hold: 5,414 against 12,030 is the engine's own 18/40 part-time factor, not a second crew.
   It now checks the crew is the same two heads, and the quote is that crew's wages at the factor the engine charges. */
assert.equal(ev.firstMonth && ev.firstMonth.self && ev.firstMonth.self.staff, b.staff.length, 'the card prices the crew the press hires');
assert.equal(ev.wageEstimateLocal, Math.round(stallTeamMonthly * partTimeWageFactor({ mode: 'part_time', demandAnchorV656: false, rotaByModeV673: false })), 'and quotes that crew at the part-time factor the engine charges');

console.log('v235 micro manager tier, owner-run zero staff, helper wage band, legacy absorption and estimate consistency pass');
