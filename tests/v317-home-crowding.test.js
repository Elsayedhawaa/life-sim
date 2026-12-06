// v317: home crowding feeds household vitals (settleHouseholdMonth).
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {settleHouseholdMonth} from '../src/systems/economyEngine.js';

function life(){
  const s=createNewLifeState({country:'gbr',seed:55});ensureExtendedState(s);
  s.player.age=30;s.year=2026;s.month=1;s.turn=1;
  s.housing.mode='rent';s.housing.currentShape='apartment'; // 3 rooms allowance
  s.money.cash=100000; // keep insolvency stress out of the crowding assertions
  s.player.vitals.happiness=70;s.player.vitals.stress=40;
  return s;
}
function addKid(s,id,age=5){
  s.people[id]={id,firstName:id,fullName:id,gender:'m',age,alive:true,role:'child',
    residenceCountry:'gbr',traits:{ambition:50,materialism:50,reliability:50},
    vitals:{smarts:60},rel:{affection:70,trust:70,resentment:0,memories:[],promises:[]},
    career:{title:'',monthlyIncomeNative:0}};
  s.relations.childIds.push(id);
}
const housingJournals=s=>s.journal.filter(j=>j.category==='housing');

// 1. couple + 1 kid in 3 rooms: ratio 1 -> no hit, no journal
{
  const s=life();addKid(s,'k1');
  settleHouseholdMonth(s);
  assert.equal(s.housing.crowdingTier,'none');
  assert.equal(s.player.vitals.happiness,70);
  assert.equal(housingJournals(s).length,0);
}
// 2. player + 6 kids in 3 rooms: 7/3 = 2.33 -> light hit, journal once per tier change
{
  const s=life();for(let i=1;i<=6;i++)addKid(s,'k'+i);
  settleHouseholdMonth(s);
  assert.equal(s.housing.crowdingTier,'light');
  assert.equal(s.player.vitals.happiness,69);
  assert.equal(s.player.vitals.stress,41);
  assert.equal(housingJournals(s).length,1);
  assert.match(housingJournals(s)[0].text,/7 of you in 3 rooms/);
  settleHouseholdMonth(s); // same tier: no second line
  assert.equal(housingJournals(s).length,1);
  assert.equal(s.player.vitals.happiness,68);
}
// 3. studio with 4 residents: ratio 4 -> heavy hit
{
  const s=life();s.housing.currentShape='studio';
  for(let i=1;i<=3;i++)addKid(s,'k'+i);
  settleHouseholdMonth(s);
  assert.equal(s.housing.crowdingTier,'heavy');
  assert.equal(s.player.vitals.happiness,68);
  assert.equal(s.player.vitals.stress,42);
}
// 4. owned home uses its recorded rooms, not the shape allowance
{
  const s=life();s.housing.mode='owned';s.housing.currentHomeId='p1';
  s.housing.properties.push({id:'p1',name:'Semi',shape:'apartment',rooms:6,country:'gbr'});
  for(let i=1;i<=5;i++)addKid(s,'k'+i); // 7 people, 6 rooms -> no hit
  settleHouseholdMonth(s);
  assert.equal(s.housing.crowdingTier,'none');
  assert.equal(s.player.vitals.happiness,70);
}
// 5. kids leave home -> tier lifts, journal records the lift
{
  const s=life();for(let i=1;i<=6;i++)addKid(s,'k'+i);
  settleHouseholdMonth(s);
  for(let i=1;i<=6;i++){s.people['k'+i].leftHome=true;s.people['k'+i].residenceCountry='usa';}
  settleHouseholdMonth(s);
  assert.equal(s.housing.crowdingTier,'none');
  assert.match(housingJournals(s).at(0).text,/has lifted/); // journal newest-first
}
// 6. spouse at home counts; separated spouse does not
{
  const s=life();
  s.relations.spouseIds=['sp1'];
  s.people.sp1={id:'sp1',firstName:'Jo',fullName:'Jo',gender:'f',age:30,alive:true,role:'spouse',
    residenceCountry:'gbr',relationshipProgress:{stage:'married'},
    traits:{ambition:50,materialism:50,reliability:50},vitals:{smarts:60},
    rel:{affection:70,trust:70,resentment:0,memories:[],promises:[]},career:{title:'',monthlyIncomeNative:0}};
  for(let i=1;i<=4;i++)addKid(s,'k'+i); // 6 with spouse, 5 without
  settleHouseholdMonth(s);
  assert.equal(s.housing.crowdingHousehold,6); // 2.0 exactly -> no hit (rule is >2)
  assert.equal(s.housing.crowdingTier,'none');
  s.people.sp1.relationshipProgress.stage='separated';
  settleHouseholdMonth(s);
  assert.equal(s.housing.crowdingHousehold,5);
}
console.log('v317 home-crowding OK');
