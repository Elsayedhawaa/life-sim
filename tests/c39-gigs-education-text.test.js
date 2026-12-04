// c39: a gig says who pays (not "the shop that hires you"), names no made-up client, and the Education tab has no empty headings or leaked "living parents".
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
for (const country of ['egy','usa','gbr']) {
  const s=createNewLifeState({country,seed:77}); ensureExtendedState(s); s.player.age=26; s.year=1997; s.education.degrees=['business']; s.education.degreeCountries={business:'gbr'}; s.education.stage='completed';
  const gigs = v.renderWorkTabHtml(s,{workSub:'gigs'}).replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&');
  assert.ok(!/hires you|Client:|Valeo|delivery platform/.test(gigs), country+': gig placeholder or made-up client: '+(gigs.match(/.{30}(hires you|Client:|Valeo).{20}/)||[''])[0]);
  const edu = v.renderEducationTabHtml(s,{}).replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&');
  assert.ok(!/living parents|Living parents/i.test(edu), country+': leaked "living parents"');
  assert.ok(!/Your progress|Studies completed\s+Your progress/.test(edu), country+': empty "Your progress" heading');
  assert.ok(!/\bEducation\s+Studies completed/.test(edu), country+': empty Education heading');
}
console.log('c39 ok');
