import assert from'node:assert/strict';import{createNewLifeState,ensureExtendedState,createPerson}from'../src/core/schema.js';import{getRandomLifeEventById,restoreRandomLifeScene,noteRandomLifeEventFired,eventGatePasses,resolveEventCtx,eventRelevance}from'../src/systems/eventEngine.js';
function setup(){const s=createNewLifeState({country:'gbr',seed:122});ensureExtendedState(s);s.player.age=35;s.year=2040;s.month=1;s.turn=120;s.money.cash=10000;return s;}
function scene(s,id){return restoreRandomLifeScene(s,{eventId:id,eventBuildRngState:s.rngState});}
let s=setup(),root=scene(s,'ev_family_dad_loan_request'),follow=getRandomLifeEventById('ev_family_dad_loan_repaid');assert(root);noteRandomLifeEventFired(s,root);s.year++;assert(!eventGatePasses(follow,s));root=restoreRandomLifeScene(s,JSON.parse(JSON.stringify(root)));root.choices[1].effect(s);assert.equal(s.eventOutcomes[root.eventId].choiceIndex,1);assert(!eventGatePasses(follow,s));assert.equal(s.eventHistory.length,1);root.choices[1].effect(s);assert.equal(s.eventHistory.length,1);
s=setup();root=scene(s,'ev_family_dad_loan_request');noteRandomLifeEventFired(s,root);const before=s.money.cash;root.choices[0].effect(s);assert(s.money.cash<before);assert.equal(s.eventOutcomes[root.eventId].cashDelta,s.money.cash-before);s.year++;assert(eventGatePasses(follow,s));assert.deepEqual(JSON.parse(JSON.stringify(s)).eventOutcomes,s.eventOutcomes);
s=setup();s.money.cash=500000;for(let i=0;i<2;i++){const p=createPerson(s,{role:'sibling',age:30,nationality:'gbr',residenceCountry:'gbr'});s.people[p.id]=p;s.relations.siblingIds.push(p.id);}root=scene(s,'ev_family_sib_borrows_money');assert(root);const original=root.eventParticipantIds.sib;noteRandomLifeEventFired(s,root);root.choices[0].effect(s);s.relations.siblingIds.reverse();s.year++;const ev=getRandomLifeEventById('ev_family_sib_money_never_back');assert.equal(resolveEventCtx(s,ev).sib.id,original);assert(eventGatePasses(ev,s));s.people[original].alive=false;assert(!eventGatePasses(ev,s));
console.log('Event resolved choice/cash/participants history, queued-not-completed gate, refusal blocks fabricated loan sequel, pinned sibling and death guard, reload/once pass');

s=setup();root=scene(s,'ev_family_dad_loan_request');noteRandomLifeEventFired(s,root);root.choices[0].effect(s);s.year++;assert(eventRelevance(s,follow).score>eventRelevance(s,getRandomLifeEventById('ev_life_stray_cat')).score);assert.equal(eventRelevance(s,follow).evidence[0].choiceIndex,0);

import fs from'node:fs';s=setup();s.activeScene=scene(s,'ev_family_dad_loan_request');noteRandomLifeEventFired(s,s.activeScene);s.sceneQueue=[];fs.writeFileSync((process.env.TMPDIR||'/tmp')+'/event-history-fixture.json',JSON.stringify(s));

{const s=setup(),ev=getRandomLifeEventById('ev_family_mom_call_more'),mom=s.people[s.relations.motherId];mom.rel.lastContactYear=s.year;mom.rel.lastContactMonth=s.month;assert(!eventGatePasses(ev,s));mom.rel.lastContactYear=s.year-1;assert(eventGatePasses(ev,s));mom.rel.lastContactUnknown=true;assert(!eventGatePasses(ev,s));mom.rel.lastContactUnknown=false;const call=scene(s,ev.id);assert(call);call.choices[0].effect(s);assert(!eventGatePasses(ev,s,{ignoreHistory:true}));assert.equal(mom.rel.memories[0].kind,'contact');}

{const s=setup(),ev={gates:{requiredPeople:['child'],people:{child:{minAge:6,maxAge:17,sameCountry:true}}}},baby=createPerson(s,{role:'child',age:2,nationality:'gbr',residenceCountry:'gbr'}),teen=createPerson(s,{role:'child',age:14,nationality:'gbr',residenceCountry:'gbr'});s.people[baby.id]=baby;s.people[teen.id]=teen;s.relations.childIds=[baby.id,teen.id];assert.equal(resolveEventCtx(s,ev).child.id,teen.id);assert(eventGatePasses(ev,s));teen.residenceCountry='usa';assert(!eventGatePasses(ev,s));}

{const s=setup(),mom=s.people[s.relations.motherId];mom.rel.lastContactYear=s.year-1;mom.rel.lastContactMonth=s.month;mom.rel.lastContactUnknown=false;s.activeScene=scene(s,'ev_family_mom_call_more');s.sceneQueue=[];noteRandomLifeEventFired(s,s.activeScene);fs.writeFileSync((process.env.TMPDIR||'/tmp')+'/event-person-facts-fixture.json',JSON.stringify(s));}

{ // W126 loans are real receivables from the player's recorded choice
  const {loanOutstanding}=await import('../src/systems/familyLoans.js');
  let s=setup(),root=scene(s,'ev_family_dad_loan_request');noteRandomLifeEventFired(s,root);s.eventHistory=[];
  const before=s.money.cash;root.choices[2].effect(s);const lent=before-s.money.cash;assert(lent>0);
  s.year++;const f=getRandomLifeEventById('ev_family_dad_loan_repaid');assert(eventGatePasses(f,s));
  const rs=scene(s,'ev_family_dad_loan_repaid');const c0=s.money.cash;rs.choices[0].effect(s);assert.equal(s.money.cash-c0,lent,'repays exactly what was lent');
  assert(!loanOutstanding(s,'ev_family_dad_loan_request'));assert(!eventGatePasses(getRandomLifeEventById('ev_family_dad_loan_unpaid'),s));
  s=setup();s.money.cash=500000;{const p=createPerson(s,{role:'friend',age:30,nationality:'gbr',residenceCountry:'gbr'});s.people[p.id]=p;s.relations.friendIds.push(p.id);}root=scene(s,'ev_friend_asks_loan');noteRandomLifeEventFired(s,root);root.choices[1].effect(s);s.year+=2;assert(!eventGatePasses(getRandomLifeEventById('ev_friend_loan_repaid'),s),'refused friend loan is not repaid');
  assert(!/shop/i.test(root.text||''));
  console.log('W126 loan receivable checks pass');
}
