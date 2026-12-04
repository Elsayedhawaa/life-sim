import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {getMacroEconomicRegime} from '../src/systems/completeLifeSystems.js';
import {describeJobOffer,listAvailableJobs} from '../src/systems/careerEducationEngine.js';
import * as v from '../src/ui/views.js';
/* 1. job contract location is the country only, never a city */
const s=createNewLifeState({country:'egy',seed:5});ensureExtendedState(s);s.player.age=20;s.city='Cairo';
const job=listAvailableJobs(s)[0];
assert.equal(describeJobOffer(s,job).location,'Egypt');
/* 2. the neutral fallback macro regime is marked generic so the header hides it */
assert.equal(getMacroEconomicRegime('usa',2005).generic,true);
assert.notEqual(getMacroEconomicRegime('egy',2016).generic,true);
/* 3. Education card says how much tuition a year and who pays when parents pay */
s.education.university={name:'Alexandria University',majorLabel:'Business and Finance',fundingSource:'family',familyMonthsRemaining:11,annualTuition:200,totalYears:4,yearInProgram:1,elapsedMonths:1,country:'egy'};
const html=v.renderEducationTabHtml(s,{});
assert.match(html,/Funding: family · 200 EGP a year, paid by your parents · 11 prepaid months/);
console.log('ui-wording-fixes ok');
/* 3. the macro label is not printed on a player's own header: an 18-year-old in 2016 saw "Hard-Asset Hedge Supercycle" */
{
  const h=createNewLifeState({country:'egy',seed:5});ensureExtendedState(h);h.player.age=18;h.year=2016;
  const html=v.renderHudHtml(h);
  assert.ok(!/Macro:/.test(html)&&!/Hedge Supercycle/.test(html),'the header carries no macro pill');
  assert.notEqual(getMacroEconomicRegime('egy',2016).generic,true,'the regime that sets property growth is unchanged');
}
