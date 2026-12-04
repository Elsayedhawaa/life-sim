// c35: 1997 trips. No per-row "+12 Happiness, -18 Stress" that every trip repeats, no Visit Family for someone who lives with family,
// no AlUla or Ras El Hekma holiday, no Nusuk platform before 2023.
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
const cl = await import('../src/systems/completeLifeSystems.js');
function life(year){ const s=createNewLifeState({country:'egy',seed:77}); ensureExtendedState(s); s.player.age=30; s.year=year; s.player.religion='muslim'; return s; }
const s97=life(1997);
const t97 = v.renderLifestyleTabHtml(s97,{lifeSub:'travel'}).replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&');
assert.ok(!/\+12 Happiness/.test(t97), 'identical mood line on every row');
assert.ok(!/Visit Family/.test(t97), 'Visit Family for a man living in his home country');
assert.ok(!/AlUla|Ras El Hekma/.test(t97), 'AlUla or Ras El Hekma holiday in 1997');
assert.ok(!/Nusuk/.test(t97), 'Nusuk platform in 1997');
assert.ok(/Hajj/.test(t97), 'Hajj stays');
const t26 = v.renderLifestyleTabHtml(life(2026),{lifeSub:'travel'}).replace(/<[^>]+>/g,' ');
assert.ok(/Nusuk/.test(t26) && /AlUla/.test(t26), '2026 keeps Nusuk and AlUla');
const q=cl.tripExecutionQuote(s97,{id:'alula',name:'AlUla',country:'sau',baseFlightUSD:450,days_typical:4});
assert.equal(q.ok,false,'AlUla cannot be booked in 1997');
console.log('c35 ok');
