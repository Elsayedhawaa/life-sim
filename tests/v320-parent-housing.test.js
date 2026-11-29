// v320: a FIRST family home is reachable for ordinary parents (60% of savings
// bar, disclosed GAME DESIGN); the 25%/4x upgrade rule and estate path are unchanged.
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {getHousingFor} from '../src/data/institutions.js';
import {eraLocalHouseCost} from '../src/data/economy.js';
import {syncParentAssets,parentAssetsLine} from '../src/systems/familyFortune.js';

function life(){
  const s=createNewLifeState({country:'egy',year:2010,month:3,name:'Probe',gender:'male'});
  ensureExtendedState(s);
  return s;
}
const father=s=>s.people[s.relations.fatherId];
const cheapest=Y=>getHousingFor('egy',Y).map(h=>Math.round(eraLocalHouseCost(h.price2026,'egy',Y))).sort((a,b)=>a-b)[0];

// 1. first home: savings just past the 60% bar -> keeper buys, money conserved, journalled
{
  const s=life();
  const f=father(s);
  const Y=s.year, CH=cheapest(Y);
  f.age=45; f.alive=true; f.assets=f.assets||{}; delete f.assets.home;
  const savings=Math.ceil(CH/0.60)+1000;
  f.career.savingsLocal=savings;
  s.parentAssetsSeeded=true; // seeded already; journals should record changes
  const before=f.career.savingsLocal;
  syncParentAssets(s);
  assert.ok(f.assets.home,'expected the keeper to buy a first home');
  assert.ok(f.assets.home.price<=Math.floor(savings*0.60),'price respects the 60% bar');
  assert.equal(f.career.savingsLocal, before-f.assets.home.price,'price left savings, nothing created');
  assert.match(parentAssetsLine(s,s.relations.fatherId),/Lives in the family home/);
  const jl=(s.journal||[]).map(j=>typeof j==='string'?j:j.text).join('\n');
  assert.match(jl,/bought a home/);
}
// 2. under the bar: no buy
{
  const s=life();
  const f=father(s); const Y=s.year, CH=cheapest(Y);
  f.age=45; f.alive=true; f.assets=f.assets||{}; delete f.assets.home;
  f.career.savingsLocal=Math.floor(CH*0.5); // 60% of this is under every listing
  s.parentAssetsSeeded=true;
  syncParentAssets(s);
  assert.equal(f.assets.home,undefined);
}
// 3. upgrade rule unchanged: a family WITH a home still needs the old 25%/4x room
{
  const s=life();
  const f=father(s); const Y=s.year, CH=cheapest(Y);
  f.age=45; f.alive=true;
  f.assets=f.assets||{};
  f.assets.home={id:'lm_sadat',kind:'apartment',tier:'modest',price:CH,country:'egy',year:Y};
  f.career.savingsLocal=CH*3; // 60% rule would allow 1.8x cheapest; the 2x/25% upgrade rule must not
  s.parentAssetsSeeded=true;
  const before=f.career.savingsLocal;
  syncParentAssets(s);
  assert.equal(f.assets.home.id,'lm_sadat','no upgrade under the old rule');
  assert.equal(f.career.savingsLocal,before,'no money moved');
}
// 4. estate keeper unchanged: 60% first-home exception must NOT reach the estate path
{
  const s=life();
  const f=father(s); const Y=s.year, CH=cheapest(Y);
  f.age=45; f.alive=true; f.assets=f.assets||{}; delete f.assets.home;
  s.familyFortune={otherLocal:Math.ceil(CH/0.30),fundLocal:0,inherited:false,own:{parents:100,pool:0,player:0,siblings:{},heirs:0},trust:{released:{}},gifts:[]};
  s.parentAssetsSeeded=true;
  syncParentAssets(s);
  // 30% of otherLocal > cheapest home > 25% of it: old rule says no buy; if the 60%
  // exception leaked into the estate branch, he would buy here.
  assert.equal(f.assets.home,undefined,'estate first home still follows the 25% estate rule');
}
// 5. a gift reaches the home: the player's support feeds the same pool
{
  const s=life();
  const f=father(s); const Y=s.year, CH=cheapest(Y);
  f.age=45; f.alive=true; f.assets=f.assets||{}; delete f.assets.home;
  f.career.savingsLocal=Math.floor(CH*0.5);
  s.parentAssetsSeeded=true;
  syncParentAssets(s);
  assert.equal(f.assets.home,undefined,'nothing before support');
  // a gift lands in the same savings pool givePersonalMoney writes to
  f.career.savingsLocal+=Math.ceil(CH/0.6);
  syncParentAssets(s);
  assert.ok(f.assets.home,'support made the first home reachable');
}
console.log('v320 parent-housing OK');
