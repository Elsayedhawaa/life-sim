// c23/c20: no "illegal here" warning or law history for a man with no car; no chauffeur line for a man with a valid licence.
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
const s=createNewLifeState({country:'egy',seed:77}); ensureExtendedState(s); s.player.age=30; s.year=1997; s.cars=[];
s.drivingLicence={valid:true,issuedYear:1989,expiresYear:1999};
const strip=h=>h.replace(/<[^>]+>/g,' ');
const life=strip(v.renderLifestyleTabHtml(s,{lifeSub:'cars'}));
assert.ok(!/illegal here/.test(life),'uninsured warning with no car');
assert.ok(!/compulsory here since/.test(life),'law history with no car');
const fin=strip(v.renderFinanceTabHtml?v.renderFinanceTabHtml(s,{financeSub:'banks'}):'');
const re=strip(v.renderRealEstateTabHtml(s,{reSub:'myhome'}));
assert.ok(!/Chauffeur unlocks driving without a licence/.test(re+life),'old chauffeur line');
assert.ok(!/drives you without a licence/.test(re),'chauffeur line shown to a licensed driver');
console.log('c23 ok');
