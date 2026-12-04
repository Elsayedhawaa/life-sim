/* era-c1 0045: a country's statutory week is not optional, and it is never silently 40.
   The office-week cap in careerEducationEngine's TRACK_WEEKLY_HOURS is deliberate: desk roles read min(statutory, 40) and
   academia min(statutory, 34), and both figures are estimates by the code's own comment, not sourced. This test holds the
   other half, the part that used to be silent: the statutory week itself has to arrive. It was `Number(x) || 40` in two
   places, and 40 is the office cap, so a country with no weeklyHours would have looked right on every desk row and wrong on
   every other row without saying anything. It is a loud failure now. */
import assert from 'node:assert/strict';
import { contractRuleFor, statutoryWeekFor } from '../src/data/economy.js';
import { weeklyHoursForTrack, listAvailableJobs, describeJobOffer } from '../src/systems/careerEducationEngine.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';

const COUNTRIES = ['usa', 'egy', 'gbr', 'deu', 'sau', 'uae', 'can', 'aus', 'nld', 'fra', 'jpn', 'ita', 'sgp', 'bra', 'ind', 'che', 'swe', 'tur'];
for (const c of COUNTRIES) {
  assert.equal(statutoryWeekFor(c), Number(contractRuleFor(c).weeklyHours), c + ' reads its own statutory week');
  assert.ok(statutoryWeekFor(c) > 0, c + ' has a week');
}
/* the loud part */
assert.throws(() => statutoryWeekFor('atlantis'), /no contract rules for country atlantis/);
assert.throws(() => weeklyHoursForTrack('software', undefined), /no statutory week for track software/);
assert.throws(() => weeklyHoursForTrack('software', 0), /no statutory week/);
assert.throws(() => weeklyHoursForTrack('software', 'x'), /no statutory week/);
/* the office cap, named as the deliberate rule it is, and a shorter statutory week is never raised */
assert.equal(weeklyHoursForTrack('software', 48), 40, 'an Egyptian desk role reads 40, the office cap');
assert.equal(weeklyHoursForTrack('software', 38), 38, 'a 38-hour statutory week is not raised');
assert.equal(weeklyHoursForTrack('academia', 48), 34, 'a university post reads 34');
assert.equal(weeklyHoursForTrack('surgery', 48), 64, 'a resident reads 64');
assert.equal(weeklyHoursForTrack('teaching', 48), 32, 'a teacher reads 32');
assert.equal(weeklyHoursForTrack('trades', 48), 48, 'a shop role keeps the statutory week');
/* and the board reads the same rule the function states, on every row */
const S = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1960, gender: 'm' });
ensureExtendedState(S); S.year = 2026; S.player.age = 66;
const jobs = listAvailableJobs(S);
const sw = statutoryWeekFor('egy');
for (const j of jobs) {
  const h = describeJobOffer(S, j).hoursPerWeek;
  assert.equal(h, weeklyHoursForTrack(j.track, sw), j.title + ': the card reads the same rule the listing does');
  assert.ok(Number.isFinite(h) && h > 0, j.title + ': a real week');
}
console.log('statutory week ok - egy', jobs.length, 'rows, statutory', sw);
