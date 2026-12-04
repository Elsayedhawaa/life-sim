/* Four faults on Courts and Crime, all of the same class: a screen claiming
   something the record does not support. (Play-test, deploy 16.) */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { commitRiskyCrime, crimeConvictionPreview } from '../src/systems/completeLifeSystems.js';
import { resolveActiveSceneChoice } from '../src/core/gameLoop.js';

function life(seed, patch) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1990 });
  ensureExtendedState(S);
  S.player.age = 40; S.year = 2030; S.month = 3;
  Object.assign(S.career, patch.career || {});
  return S;
}
const linesOf = S => (S.journal || []).map(j => (typeof j === 'string' ? j : j.text || '')).filter(Boolean);

/* 1. The price is on the card, and it is the same arithmetic the conviction charges. */
const S0 = life(1, {});
const price = crimeConvictionPreview(S0, 'shoplift');
assert.ok(price && price.baseFine > 0, 'a conviction has a fine the card can print');
assert.ok(price.lawyerFee > 0 && price.lawyerFee < price.baseFine, 'the lawyer costs less than the fine');

/* 2. A retired character is never told his job is gone, and an employed one is. */
let retiredConvictions = 0, employedConvictions = 0;
for (let seed = 1; seed <= 400 && (retiredConvictions < 3 || employedConvictions < 3); seed++) {
  for (const retired of [true, false]) {
    const S = life(seed, { career: retired
      ? { retired: true, employed: false, job: null, yearsExperience: 30, monthlyPension: 400 }
      : { retired: false, employed: true, job: { title: 'Accountant', monthlyIncomeLocal: 3000 } } });
    commitRiskyCrime(S, 'shoplift');
    /* An arrest opens the charge card; facing it without a lawyer always convicts,
       which is the branch that writes the line. */
    if (S.activeScene) resolveActiveSceneChoice(S, 2);
    const convicted = linesOf(S).filter(t => /You were convicted of/.test(t));
    if (!convicted.length) continue;
    if (retired) { retiredConvictions++; assert.doesNotMatch(convicted[0], /Your job is gone/, 'a retired character is not told his job is gone'); }
    else { employedConvictions++; assert.match(convicted[0], /Your job is gone/, 'an employed character loses the job and is told so'); }
  }
}
assert.ok(retiredConvictions >= 3 && employedConvictions >= 3, `saw both outcomes (${retiredConvictions} retired, ${employedConvictions} employed)`);

/* 3. The wiring: the heading cannot claim a clean record with a charge open, the
   card prints the fine, and the pension names one total with its parts. */
const views = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
assert.match(views, /some\(c => c\.status === 'charged'\) \? 'Charged · no record yet'/, 'a charged case changes the heading');
assert.match(views, /crimeConvictionPreview\(S, cr\.id\)/, 'the crime row prints the price');
assert.match(views, /const head = hasJob \? 'A conviction costs you your job' : 'A conviction goes on your record'/, 'the section intro matches the character');
assert.doesNotMatch(views, />A conviction costs you your job, makes visas harder and shakes your family\.</, 'the intro is not a fixed sentence');
/* Render the card, not the source: a retired man whose 5,000 EGP/mo pension is 3,000 from the state and 2,000 from his pot. */
{
  const store = new Map(); globalThis.localStorage = globalThis.localStorage || { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const { renderWorkTabHtml } = await import('../src/ui/views.js');
  const R = createNewLifeState({ seed: 77, country: 'egy', birthYear: 1960 }); ensureExtendedState(R);
  R.year = 2025; R.month = 3; R.player.age = 64; R.activeScene = null;
  Object.assign(R.career, { retired: true, employed: false, job: null, monthlyPension: 5000, statePensionMonthly: 3000, retirementCountry: 'egy' });
  const card = renderWorkTabHtml(R, { workSub: 'jobs' }).replace(/<br>/g, ' | ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(card, /Next pension: 5,000 EGP\/mo \| 3,000 EGP from the state and 2,000 EGP from your pot/, 'the pension card names one total and both parts');
  R.career.statePensionMonthly = 5000;
  assert.doesNotMatch(renderWorkTabHtml(R, { workSub: 'jobs' }).replace(/<[^>]+>/g, ' '), /from your pot/, 'with no pot the card names no second part');
}

const market = fs.readFileSync(new URL('../src/systems/careerMarket.js', import.meta.url), 'utf8');
assert.match(market, /Your pension is now \$\{formatMoney\(stateNow \+ monthlyTopUp/, 'the payout line names the total, not a second figure');
const engine = fs.readFileSync(new URL('../src/systems/careerEducationEngine.js', import.meta.url), 'utf8');
assert.match(engine, /with a state pension of/, 'the retirement line says which part it is quoting');

console.log('w-legal crime costs ok');
