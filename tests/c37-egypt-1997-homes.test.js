// c37: Egypt 1997 "where to live" is a short list of real places, with no bank mortgage (law 148 of 2001),
// no site that was not yet a place, no commercial unit in a home list, no raw shape ids, no "0 EGP/yr" upkeep.
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
function html(year, ui = {}) { const s=createNewLifeState({country:'egy',seed:77}); ensureExtendedState(s); s.player.age=30; s.year=year; return v.renderRealEstateTabHtml(s,{reSub:'compounds',...ui}); }
const h97 = html(1997);
const text = h97.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&');
for (const bad of [/Mortgage/i, /Al Rehab|Al Rabwa|Virginia Beach|May Fair|Beverly Hills|iVilla|Mountain View/, /New Cairo|Fifth Settlement/, /Medical Plaza|Grade-A|Retail Strip/, /Outdoor upkeep 0 /, /\b(twin_house|modern_villa|courtyard_single|courtyard_double|family_duplex|chalet_one|commercial)\b/, /Compounds & Districts|\(\d{3}\)/])
  assert.ok(!bad.test(text), '1997 Egypt where-to-live still shows ' + bad);
assert.ok(/Katameya Heights/.test(text) && /Zamalek/.test(text) && /Maadi/.test(text), 'real places are kept');
const h10 = html(2010).replace(/<[^>]+>/g,' ');
assert.ok(/Bank Mortgage/.test(h10), 'the mortgage returns once the 2001 law has passed');
// the buy path refuses a mortgage plan in 1997 as well
const {buyCompoundOrDistrictUnit} = await import('../src/systems/completeLifeSystems.js');
{ const s=createNewLifeState({country:'egy',seed:77}); ensureExtendedState(s); s.player.age=30; s.year=1997; s.money.cash=9e9; const r=buyCompoundOrDistrictUnit(s,{devId:'egy_katameya_heights',unitId:(await import('../src/data/megaRealEstate.js')).PROPERTY_UNITS[4].id,planId:'mortgage_bank',finishId:'standard',country:'egy'}); assert.equal(r.ok,false); assert.ok(/no bank mortgage/i.test(r.msg||''), 'buy path refuses a 1997 mortgage: '+r.msg); }
const r2=buyCompoundOrDistrictUnit(s0(),{devId:'egy_rehab',unitId:(await import('../src/data/megaRealEstate.js')).PROPERTY_UNITS[4].id,planId:'cash',finishId:'standard',country:'egy'}); assert.equal(r2.ok,false, 'Al Rehab was a building site in 1997');
function s0(){const s=createNewLifeState({country:'egy',seed:77}); ensureExtendedState(s); s.player.age=30; s.year=1997; s.money.cash=9e9; return s;}
console.log('c37 ok');
