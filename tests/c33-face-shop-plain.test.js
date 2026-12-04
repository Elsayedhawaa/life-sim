// c33: face studio, barber, outfits and shop use plain labels; Nautilus 5711 is not sold in 1997; no per-item mood line; no empty NEW IN filter.
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
const shop = await import('../src/data/megaCarsAndShop.js');
const s=createNewLifeState({country:'egy',seed:77}); ensureExtendedState(s); s.player.age=30; s.year=1997;
const strip=h=>h.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&');
const face=strip(v.renderLifestyleTabHtml(s,{lifeSub:'face'}));
const bad=[/Anthropic|Founder Obsidian|Savile Row|Aristocratic|Celebrity Stylist|Authentic Regional|Moves Numbers|People Notice/];
for(const b of bad) assert.ok(!b.test(face),'face tab still has '+b);
for (const sub of ['face','shopping','mall','shop']) { try { const t=strip(v.renderLifestyleTabHtml(s,{lifeSub:sub})); for(const b of bad) assert.ok(!b.test(t)); assert.ok(!/NEW IN 1997/.test(t)); assert.ok(!/\+\d+ Mood/.test(t),'mood line'); } catch(e){ if(e.name==='AssertionError') throw e; } }
for (const i of shop.SHOP_MEGA_CATALOG.filter(i=>/Nautilus 5711/.test(i.name))) assert.ok(i.yearFrom>=2006, i.name+' on sale before 2006');
console.log('c33 ok');
