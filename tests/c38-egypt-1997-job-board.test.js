// c38: the 1997 Cairo job board lists employers that existed, names the school where it was, and shows only the roles
// this person can apply for today (the rest sit behind one button).
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
const ce = await import('../src/systems/careerEducationEngine.js');
const s=createNewLifeState({country:'egy',seed:77}); ensureExtendedState(s); s.player.age=26; s.year=1997; s.education.degrees=['business']; s.career.employed=false; s.career.job=null;
const jobs = ce.listAvailableJobs(s);
for (const j of jobs) { assert.ok(!/Dar Al Fouad|Bain Egypt|New Cairo British|Valeo/.test(j.employer), 'not a 1997 employer: ' + j.employer); }
const t = v.renderWorkTabHtml(s, {workSub:'jobs'}).replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&');
assert.ok(!/NOT YET|Not yet:/i.test(t), 'default board shows no "not yet" rows');
assert.ok(!/Show Qualified Only|Local Job Market|\(\d+\/\d+\)|\bTracks\b/.test(t), 'no spreadsheet header or counters');
assert.ok(/Who is hiring in Egypt/.test(t) && /Also show \d+ I cannot do yet/.test(t));
const all = v.renderWorkTabHtml(s, {workSub:'jobs', jobShowAll:true}).replace(/<[^>]+>/g,' ');
assert.ok(/Not yet:/i.test(all) && /Only roles open to me/.test(all), 'the button reveals the rest');
console.log('c38 ok');
