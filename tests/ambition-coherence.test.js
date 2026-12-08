import assert from 'node:assert/strict';import fs from 'node:fs';
import {createNewLifeState,ensureExtendedState,ambitionProgress,createPerson} from '../src/core/schema.js';
import {refreshGoalsProgress} from '../src/core/gameLoop.js';import {ambitionStatus} from '../src/systems/storyLibrary.js';import {getMergedCareerTracks} from '../src/systems/careerEducationEngine.js';import {goalIsComplete} from '../src/systems/goalFacts.js';
function life(ambition){const s=createNewLifeState({country:'gbr',seed:114,ambition});ensureExtendedState(s);s.year=2068;s.player.age=70;s.money.cash=10000000;s.relations.childIds=[];s.housing.properties=[];s.activeScene=null;s.sceneQueue=[];for(const g of s.goals)g.done=false;return s;}
for(const name of ['family_dynasty','entrepreneur','global_passport']){const s=life(name);refreshGoalsProgress(s);assert.equal(s.goals.find(g=>g.id==='g_ambition').done,false);assert.equal(ambitionStatus(s).state,'in_progress');assert.equal(ambitionStatus(s).canFail,false);}
/* The balanced ambition counts goals the save still holds. Both directions are
   asserted, so this test cannot pass on ticks alone: flags over nothing behind
   them are not milestones, and a life that really holds the four is. */
let s=life('balanced');refreshGoalsProgress(s);assert.equal(s.goals.find(g=>g.id==='g_ambition').done,false);assert(ambitionStatus(s).pct<100);
s.money.cash=100;for(const g of s.goals)if(g.id!=='g_ambition')g.done=true;refreshGoalsProgress(s);assert.notEqual(ambitionStatus(s).state,'achieved','a tick with nothing behind it is not a milestone');
s=life('balanced');
s.education.schoolId='school-1';s.education.highSchoolScore=88;s.education.degrees=[{name:'BSc'}];s.education.stage='graduated_high';
s.career.job={track:Object.keys(getMergedCareerTracks(s.year))[0],level:1,monthlyGross:4000,monthsInRole:24};s.career.yearsExperience=3;
s.money.savings=5000;s.housing.mode='owned';s.housing.properties=[{id:'home',valueLocal:100,furnishedRooms:{living:1}}];
s.relations.spouseIds=['sp'];for(const id of ['sp','a','b','c'])s.people[id]={id,alive:true,rel:{affection:90}};
refreshGoalsProgress(s);
for(const id of ['g_grad','g_income','g_home','g_family'])assert.equal(goalIsComplete(s,s.goals.find(g=>g.id===id)),true,'the fixture really holds '+id);
assert.equal(ambitionStatus(s).state,'achieved');assert(ambitionStatus(s).reason.includes('milestones'));
/* v332 W108 rebalance: family_dynasty completes on its four quarters —
   marriage, children, a recorded act of honoring a parent, an estate asset.
   Kids+home alone no longer completes it. */
s=life('family_dynasty');s.relations.childIds=['child'];s.housing.properties=[{id:'home',valueLocal:100}];refreshGoalsProgress(s);assert.equal(ambitionStatus(s).state,'in_progress');
s.relations.spouseIds=['sp'];s.people[s.relations.fatherId].rel.memories=[{kind:'visited'}];refreshGoalsProgress(s);assert.equal(ambitionStatus(s).state,'achieved');s.housing.properties=[];assert(ambitionStatus(s).reason.includes('Reached earlier'));assert.equal(ambitionStatus(s).pct,100);
s=life('entrepreneur');s.career.retired=true;assert.equal(ambitionStatus(s).state,'in_progress');s.career.business={employees:6};refreshGoalsProgress(s);assert.equal(ambitionStatus(s).state,'achieved');
/* v332 W108 rebalance: career_wealth no longer completes on wealth alone —
   it needs the top rung of a real track too. */
s=life('career_wealth');refreshGoalsProgress(s);assert.equal(ambitionStatus(s).state,'in_progress');assert(ambitionStatus(s).reason.includes('career rank'));
const tracks=getMergedCareerTracks(s.year);const trackId=Object.keys(tracks)[0];const top=Math.max(...tracks[trackId].rungs.map(r=>r.level));
s.career.job={track:trackId,level:top,monthlyGross:50000};refreshGoalsProgress(s);assert.equal(ambitionStatus(s).state,'achieved');
s=life('balanced');const goal=s.goals.find(g=>g.id==='g_ambition');goal.done=true;goal.label='Old wealth goal';delete goal.balancedDefinition;ensureExtendedState(s);assert(goal.done);assert(goal.label.includes('Trusted Circle'));assert(!goal.stages.some(st=>st.check==='worth_6x_salary'));
s=life('family_dynasty');s.money.cash=10000;fs.writeFileSync((process.env.TMPDIR||'/tmp')+'/ambition-family-fixture.json',JSON.stringify(s));console.log('Unified ambition: no rich fall-through, no age verdict, balanced existing milestones, selected wealth goal, earned history retained pass');
