// c40: no glass-office or glass-tower banner on any 1997 Egypt tab; 2026 keeps them.
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
const modern=/business_office|era_modern_city|passport_world|airport_departure|city_gulf_skyline/;
const mk=(y,t)=>{const s=createNewLifeState({country:'egy',seed:77});ensureExtendedState(s);s.player.age=30;s.year=y;s.turn=t;return s;};
let seen26=false;
for (let t=0;t<12;t++) for (const sec of ['life','work','education','passport','lifestyle','finance','realestate']) for (const sub of ['','cars','jobs','travel']) {
  assert.ok(!modern.test(v.pickDynamicBanner(mk(1997,t),sec,sub)), `1997 ${sec}/${sub} turn ${t} shows a modern banner`);
  if (modern.test(v.pickDynamicBanner(mk(2026,t),sec,sub))) seen26=true;
}
assert.ok(seen26,'2026 still uses them');
console.log('c40 ok');
