// c21: the hospital screen offers no Book button that cannot book, no second names for one operation, no sleeve gastrectomy in 1997, and says the fertility rule once.
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
const s=createNewLifeState({country:'egy',seed:77}); ensureExtendedState(s); s.player.age=30; s.year=1997; s.money.cash=10000000;
const h=v.renderLifestyleTabHtml(s,{lifeSub:'medical'});
const t=h.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&');
assert.ok(!/No matching active condition/.test(t),'dead explanation under a Book button');
assert.equal((t.match(/living spouse|spouse of the opposite sex/g)||[]).length,1,'fertility rule said once');
assert.ok(!/Femto-SMILE|Phaco|Laparoscopic|Shockwave|Mesh|Gastric Sleeve/.test(t),'second names or post-1997 operations');
const books=(h.match(/data-action="surgery-ivf" data-kind="surgery"[^>]*>/g)||[]);
for (const b of books) if (/disabled/.test(b)) assert.ok(false,'a disabled Book button');
/* test updated for neutral wording (v225), not a fault fixed: the summary said "once he has found the cause", which read as though every player is a man. */
assert.ok(/Operations a doctor books once the cause is found/.test(t),'the held-back operations are in one collapsed list');
console.log('c21 ok', books.length);
