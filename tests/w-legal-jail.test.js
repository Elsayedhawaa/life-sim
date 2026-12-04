/* Prison, the first sentence in the game, and the fine ladder it sits on.
   (Play-test, deploy 17.) Severity is monotonic by construction: the fine and the
   months rise together down the list, so no two crimes can disagree about which
   is worse. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { commitRiskyCrime, crimeSentenceFor, crimeConvictionPreview, CRIME_SENTENCE } from '../src/systems/completeLifeSystems.js';
import { isInJail, jailMonthsLeft, sendToPrison, tickJail } from '../src/systems/jail.js';
import { resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { applyForJob } from '../src/systems/careerEducationEngine.js';
import { renderCourtsAndCrimeSubtabHtml, renderHudHtml, renderWorkTabHtml } from '../src/ui/views.js';

const ORDER = ['shoplift', 'pickpocket', 'bike', 'burgle', 'deal', 'car', 'fraud', 'hack', 'smuggle', 'assault', 'robbery'];

function life(seed, patch = {}) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1980 });
  ensureExtendedState(S);
  S.player.age = 40; S.year = 2020; S.month = 3;
  Object.assign(S.career, patch.career || { employed: true, job: { title: 'Accountant', monthlyIncomeLocal: 3000 } });
  if (patch.housing) S.housing = patch.housing;
  return S;
}

/* 1. The ladder rises in both columns. */
let prevFine = 0, prevMonths = 0;
for (const id of ORDER) {
  const row = CRIME_SENTENCE[id];
  assert.ok(row, `${id} is on the ladder`);
  assert.ok(row.fineU > prevFine, `${id} costs more than the crime above it`);
  assert.ok(row.months >= prevMonths, `${id} carries at least the months of the crime above it`);
  prevFine = row.fineU; prevMonths = row.months;
}
assert.equal(CRIME_SENTENCE.robbery.months, 36, 'armed robbery is the top of the ladder, in time');

/* 2. The fine is a country price level, not the rent he happens to pay: a man in
   his parents' flat and a man renting next door are fined the same, and neither
   prints a figure borrowed from somebody else's lease. */
const renter = life(1, { housing: { mode: 'rent', monthlyRent: 9000 } });
const atHome = life(1, { housing: { mode: 'parents', monthlyRent: 0 } });
const noHome = life(1, { housing: { mode: 'none' } });
for (const id of ORDER) {
  const a = crimeSentenceFor(renter, id).fine, b = crimeSentenceFor(atHome, id).fine, c = crimeSentenceFor(noHome, id).fine;
  assert.equal(a, b, `${id}: the fine does not depend on his rent`);
  assert.equal(a, c, `${id}: a character with no home is fined the same as one renting`);
  assert.ok(a > 0, `${id}: the fine is a real figure`);
}
assert.deepEqual(crimeConvictionPreview(renter, 'robbery').months, 36, 'the card can print the months too');

/* 3. A conviction charges the whole fine, sends him inside, and leaves the unpaid
   part as a debt instead of quietly shrinking the fine to his wallet. */
const S = life(7);
S.money.cash = 100;
commitRiskyCrime(S, 'robbery');
if (S.activeScene) resolveActiveSceneChoice(S, 2);
assert.equal(S.legal.criminalRecord, true, 'a conviction is on the record');
assert.ok(isInJail(S), 'armed robbery puts him inside');
assert.equal(jailMonthsLeft(S), 36, 'for the months the ladder says');
assert.ok(S.money.cash < 0, 'the fine is charged in full, so the unpaid part is a debt');
assert.ok(S.legal.cases[0].fine > 100, 'the recorded fine is the crime\'s, not his cash');

/* 4. Months count down and release him. */
const months = jailMonthsLeft(S);
for (let i = 0; i < months; i++) { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } tickJail(S); }
assert.equal(isInJail(S), false, 'the sentence ends when the months are served');
assert.equal(S.legal.criminalRecord, true, 'the record stays after release');
const journal = (S.journal || []).map(j => (typeof j === 'string' ? j : j.text || ''));
assert.ok(journal.some(t => /Released after 36 months/.test(t)), 'release is recorded');

/* 5. He cannot be hired from inside. */
const S2 = life(9); sendToPrison(S2, 6, 'armed robbery');
const hired = applyForJob(S2, { employer: 'Nile Textiles', title: 'Accountant', monthlyIncomeLocal: 3000 });
assert.equal(hired.ok, false, 'no employer hires from a cell');
assert.match(hired.msg, /inside/i, 'and the refusal says why');

/* 6. Assault stops paying: a zero share is a zero share, not eight percent. */
let gotAway = 0;
for (let seed = 1; seed <= 60 && !gotAway; seed++) {
  const A = life(seed); A.money.cash = 0;
  const r = commitRiskyCrime(A, 'assault');
  if (!r.ok) continue;
  gotAway++;
  assert.equal(A.money.cash, 0, 'beating someone up pays nothing');
  assert.equal((A.ledger || []).filter(e => /Illicit proceeds/.test(e.label || '')).length, 0, 'no proceeds line for assault');
}
assert.equal(gotAway, 1, 'saw an assault that was not caught');

/* 8. Prison and employment cannot coexist, and the card never offers a job to a man
   who is inside. The capture that showed "inside for 36 more months" next to "your
   job goes too" was a state the conviction path cannot produce, so this pins the
   path and then forces the bad state to prove the screen survives it. */
const S3 = life(11); S3.money.cash = 50;
commitRiskyCrime(S3, 'robbery');
if (S3.activeScene) resolveActiveSceneChoice(S3, 2);
assert.equal(isInJail(S3), true, 'the sentence starts');
assert.equal(S3.career.employed, false, 'the job ends the same turn the sentence starts');
assert.equal(S3.career.job, null, 'and the job record is cleared');
const card = renderCourtsAndCrimeSubtabHtml(S3);
assert.doesNotMatch(card, /Your job goes too/, 'no job line for a man inside');
assert.doesNotMatch(card, /costs you your job/, 'and the intro does not claim one either');
assert.match(card, /inside for 36 more months/i, 'the card says how long');

const S4 = life(12); sendToPrison(S4, 6, 'armed robbery');
S4.career.employed = true; S4.career.job = { title: 'Accountant' }; /* a save the engine no longer writes */
const card4 = renderCourtsAndCrimeSubtabHtml(S4);
assert.doesNotMatch(card4, /Your job goes too/, 'even a contradictory save prints no job line');
assert.doesNotMatch(card4, /costs you your job/, 'nor the intro');

/* 8b. The header and the tab strip say what is true while he is inside: no
   "Seeking Next Step" over a sentence, and no listing counts on a closed market. */
const SJ = life(21); sendToPrison(SJ, 36, 'armed robbery');
const hud = renderHudHtml(SJ, {});
assert.match(hud, /In prison until \d{4}/, 'the pill says he is inside, with the year he is out');
assert.doesNotMatch(hud, /Seeking Next Step/, 'and never that he is seeking a next step');
const work = renderWorkTabHtml(SJ, {});
assert.doesNotMatch(work, /Job Market \(\d+ Tracks\)/, 'no listing count on the job market tab');
assert.doesNotMatch(work, /Enterprises \(\d+\)/, 'no count on the enterprises tab');
assert.match(work, /Job Market/, 'the tab is still there, without the promise');

/* 7. The screens say so: months on the card, prison in the Career tab, and the
   money statement explains the missing pay. */
const views = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
assert.match(views, /months inside/, 'the crime row prints the months with the fine');
assert.match(views, /<h3>In prison<\/h3>/, 'the Career tab has a prison card');
assert.match(views, /No listings while you are inside/, 'listings are gone while he is inside');
const tr = fs.readFileSync(new URL('../src/ui/turnResult.js', import.meta.url), 'utf8');
assert.match(tr, /Inside this month: no pay came in/, 'the money statement says why nothing came in');

console.log('w-legal jail ok');
