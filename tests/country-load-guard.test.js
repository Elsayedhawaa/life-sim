import assert from'node:assert/strict';import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
/* v627 - THE LOAD PATH IS THE CASE THAT FAILED, SO THE LOAD PATH IS WHAT THIS TESTS.
   With the guard after ensureExtendedState, one bad top-level country was copied into the world's school and bank
   records by the seeding before the guard looked, so one changed field honestly reported three repairs. Measured on
   his own save: three paths before the move, one path after it. This fixture has no world, which is what makes the
   ordering testable: if the guard runs after the seeding, the world it builds carries the bad code. */
function store(save){const st=new Map([['world_life_2_save_v1',JSON.stringify(save)]]);globalThis.localStorage={getItem:k=>st.get(k)??null,setItem:(k,v)=>st.set(k,v),removeItem:k=>st.delete(k)};return st;}
const {loadGameFromStorage}=await import('../src/core/gameLoop.js');
const s=createNewLifeState({country:'egy',seed:21});ensureExtendedState(s);s.career.businesses=[{id:'b1',name:'Cafe',country:'egy',cash:500}];
const save=JSON.parse(JSON.stringify(s));delete save.world;save.country='zzz';
store(save);const loaded=loadGameFromStorage();
assert.ok(loaded);
assert.equal(loaded.country,'egy');
assert.equal((loaded.countryRepairs||[]).length,1);
assert.equal(loaded.countryRepairs[0].path,'country');
assert.equal((loaded.repairLog||[]).filter(j=>/could not be priced/.test(j.text)).length,1);
assert.match((loaded.repairLog||[]).find(j=>/could not be priced/.test(j.text)).text,/has been set to Egypt\./);
const bad=[];const walk=(o,p)=>{if(!o||typeof o!=='object')return;for(const k of Object.keys(o)){const v=o[k];const here=p?p+'.'+k:k;if(typeof v==='string'&&/country/i.test(k)&&v==='zzz')bad.push(here);else if(v&&typeof v==='object')walk(v,here);}};walk(loaded,'');
assert.deepEqual(bad,[]);
const g=createNewLifeState({country:'gbr',seed:22});ensureExtendedState(g);const gsave=JSON.parse(JSON.stringify(g));delete gsave.world;
store(gsave);const gloaded=loadGameFromStorage();
assert.equal((gloaded.countryRepairs||[]).length,0);
assert.equal((gloaded.repairLog||[]).filter(j=>/could not be priced/.test(j.text)).length,0);
assert.equal(gloaded.country,'gbr');
console.log('Load path repairs one bad country once, seeds no world record from it, and leaves a good save untouched pass');
