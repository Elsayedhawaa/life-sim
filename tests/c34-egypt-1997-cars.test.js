// c34: Egypt 1997 showroom lists only cars with an Egyptian price, no "converted price / availability unconfirmed", no percent trims, no "a sedan with 4 seats".
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
const s=createNewLifeState({country:'egy',seed:77}); ensureExtendedState(s); s.player.age=30; s.year=1997;
const h=v.renderLifestyleTabHtml(s,{lifeSub:'cars'});
const t=h.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&');
for (const bad of [/converted price/, /availability unconfirmed/, /\+\d+% price/, /\ba sedan with\b/, /Trim: (Comfort|Sport|Premium|Luxury|Off-Road|Track|Signature|Black)/]) assert.ok(!bad.test(t), 'still shows '+bad);
const rows=(h.match(/data-action="buy-showroom-car" data-id="[^"]+" data-loan="0"/g)||[]).length;
assert.equal(rows,0,'no 1997 Egyptian price exists, so no priced new car');
assert.ok(/no new-car price list for 1997/.test(t));
s.year=2026;const t26=v.renderLifestyleTabHtml(s,{lifeSub:'cars'});
assert.ok(/data-action="buy-showroom-car"/.test(t26),'2026 showroom keeps its priced cars');
console.log('c34 ok', rows);
