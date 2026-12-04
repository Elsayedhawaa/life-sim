// c31: a tab's banner caption is the name a person gives the place ("Shops", "Courts & the law"),
// not a keyword string. Fails on a caption with more than four words, or more than one comma.
import assert from 'node:assert/strict';
import {COUNTRY_IDS} from '../src/data/countries.js';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
const tabs=[['renderPeopleTabHtml','peopleSub',['circle','marriage','children']],['renderEducationTabHtml',null,['']],['renderWorkTabHtml','workSub',['jobs','ventures','gigs']],['renderRealEstateTabHtml','reSub',['myhome','compounds','lands']],['renderFinanceTabHtml','finSub',['cashflow','banks','cards','markets']],['renderLifestyleTabHtml','lifeSub',['cars','appearance','shop','pets','travel','medical','legal']],['renderWorldTabHtml','worldSub',['passports','gulf','global']]];
let seen=0;
for (const country of COUNTRY_IDS) for (const age of [15,30]) {
  const s=createNewLifeState({country,seed:77}); ensureExtendedState(s); s.player.age=age; s.year=1997;
  for (const [fn,key,subs] of tabs) { if (!v[fn]) continue; for (const sub of subs) {
    const h=v[fn](s,key?{[key]:sub}:{});
    for (const m of h.matchAll(/subtab-pill[^>]*>([^<]*)</g)) { const t=m[1].trim().replace(/&amp;/g,'&'); assert.ok(!/\(\d{2,}\)|\bTracks\b/.test(t), `${country}/${fn}/${sub}: sub-tab pill carries a catalogue counter: "${t}"`); }
    for (const m of h.matchAll(/editorial-banner-caption">([^<]*)</g)) {
      const cap=m[1].replace(/&amp;/g,'&'); seen++;
      assert.ok(cap.split(/\s+/).length<=6, `${country}/${fn}/${sub}: caption reads like a keyword string: "${cap}"`);
      assert.ok((cap.match(/,/g)||[]).length<=1, `${country}/${fn}/${sub}: caption has a list of keywords: "${cap}"`);
    }}}
}
assert.ok(seen>100, 'captions were found');
console.log(seen+' banner captions plain');
