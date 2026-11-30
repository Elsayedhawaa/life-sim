// v393: one commute choice per job, stored on the record, small stress effect, car only with a car and licence.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { jobReach, tickCommute, commuteModes, commuteMinutes, taxiMonthly } from '../src/systems/commute.js';
const all = s => [s.activeScene, ...(s.sceneQueue || [])].filter(x => x && x.key === 'commute_choice');
const mk = (settlement) => { const s = createNewLifeState({ country: 'gbr', seed: 3 }); ensureExtendedState(s); s.player.age = 30; s.housing.settlement = settlement; s.career.employed = true; s.career.job = { id: 'j1', employer: 'Acme', monthlyGross: 3000, performance: 70, bossId: null }; s.money.cash = 1e6; return s; };
let s = mk('village');
assert.deepEqual(commuteModes(s), ['bus', 'taxi'], 'village: no walking, no car without one');
tickCommute(s);
assert.equal(all(s).length, 1);
tickCommute(s); tickCommute(s);
assert.equal(all(s).length, 1, 'asked once, not every month');
const sc = all(s)[0];
sc.choices[0].effect(s);
assert.equal(s.career.job.commute.mode, 'bus'); assert.equal(s.career.job.commute.minutesEach, commuteMinutes(s, 'bus'));
const st0 = s.player.vitals.stress; tickCommute(s); assert.equal(s.player.vitals.stress, Math.min(100, st0 + 1), 'long days wear on you (110 minutes a day)');
s = mk('small_town'); assert.ok(commuteModes(s).includes('walk'));
tickCommute(s); all(s)[0].choices[0].effect(s);
const st1 = s.player.vitals.stress; tickCommute(s); assert.ok(s.player.vitals.stress <= st1, 'a 20 minute day takes a little off');
s = mk('suburb'); s.career.job.commute = { mode: 'taxi', minutesEach: 25, since: 1998 }; const c0 = s.money.cash; tickCommute(s); assert.equal(s.money.cash, c0 - taxiMonthly(s));
s = mk('suburb'); s.career.job.commute = { mode: 'car', minutesEach: 25, since: 1998 }; tickCommute(s); assert.equal(s.career.job.commute, null, 'no car or licence: the choice is cleared');
s = mk('village'); assert.equal(jobReach(s, { track: 'software' }).met, false, 'village, no car: city work is out of reach');
assert.equal(jobReach(s, { track: 'entry' }).met, true);
s = mk('suburb'); assert.equal(jobReach(s, { track: 'software' }).met, true);
console.log('w399 ok');
for (const t of ['software', 'finance', 'law', 'business', 'investment', 'tech']) { s = mk('village'); assert.equal(jobReach(s, { track: t }).met, false, 'village, no car: ' + t); }
for (const t of ['entry', 'nursing', 'teaching', 'trades']) { s = mk('village'); assert.equal(jobReach(s, { track: t }).met, true, 'village keeps local ' + t); }
s = mk('small_town'); assert.equal(jobReach(s, { track: 'finance' }).met, true, 'small towns reach city work by bus');
console.log('w399 tracks ok');
{ const { createNewLifeState: c2, ensureExtendedState: e2 } = await import('../src/core/schema.js'); const { getMergedCareerTracks } = await import('../src/systems/careerEducationEngine.js'); const { CITY_TRACKS } = await import('../src/systems/commute.js');
  const real = new Set(); for (const y of [1900, 1950, 1980, 2000, 2026]) for (const k of Object.keys(getMergedCareerTracks(y))) real.add(k); for (const id of CITY_TRACKS) assert.ok(real.has(id), 'CITY_TRACKS id is a real track: ' + id);
  for (const id of ['data_analyst', 'ai_automation', 'mobile_app_development', 'ecommerce_growth', 'cybersecurity_analyst', 'web_development', 'legacy_pc_support', 'product', 'product_design', 'business', 'finance', 'investment', 'international_arb', 'diplomacy_policy']) assert.ok(CITY_TRACKS.has(id), id + ' is city work');
  console.log('w399 real track ids ok'); }
