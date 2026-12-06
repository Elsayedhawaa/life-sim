/* Batch 2 of the second audit pass. Four screen faults, and one the numbers
   answered instead of the screen:
   - a Cairo life told "You live in a village." under a Cairo header;
   - "In this simulation" on a screen at 15;
   - a help request that asked for help without saying it would cost time;
   - the father card's savings and pension-half figures, checked against the
     arithmetic before anything was changed (no change was needed);
   - and the doubled "pass to you to you", which is not in the source or the
     served bundle any more. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderGettingAroundHtml, renderPeopleTabHtml } from '../src/ui/views.js';
import { tickEducationYearly } from '../src/systems/careerEducationEngine.js';
import { retirementSupportQuote, RETIREMENT_TOPUP_SHARE } from '../src/systems/parentRetirement.js';
import { PEOPLE_REQUESTS } from '../src/systems/peopleAutonomy.js';

/* 1. Where you live names the city, so a village settlement in Cairo reads as a
   village near Cairo, not as the game forgetting the city. */
{
  for (const [settlement, expected] of [['village', 'a village near Cairo'], ['small_town', 'a small town near Cairo'], ['suburb', 'a suburb of Cairo'], ['city_centre', 'the centre of Cairo']]) {
    const S = createNewLifeState({ seed: 4, country: 'egy' });
    ensureExtendedState(S);
    S.city = 'Cairo'; S.housing.settlement = settlement;
    const html = renderGettingAroundHtml(S);
    assert.ok(html.includes(expected), `${settlement}: expected "${expected}"`);
    assert.ok(!/>You live in a village\.</.test(html), 'the bare village sentence must be gone');
  }
  /* A save with no city recorded still says the settlement and nothing false. */
  const S = createNewLifeState({ seed: 4, country: 'egy' });
  ensureExtendedState(S);
  S.city = ''; S.housing.settlement = 'village';
  assert.ok(renderGettingAroundHtml(S).includes('You live in a village.'));
}

/* 2. No "in this simulation" on a 15-year-old's screen; the sentence still says
   when the score arrives. */
{
  const S = createNewLifeState({ seed: 11, country: 'egy' });
  ensureExtendedState(S);
  S.player.age = 15; S.education.stage = 'middle'; S.activeScene = null; S.sceneQueue = [];
  tickEducationYearly(S);
  assert.ok(!/in this simulation/i.test(S.activeScene.text));
  assert.ok(S.activeScene.text.includes('admission score at 18'));
}

/* 3. A help request says it will take time, and the button says what accepting
   does. (The request is not dead: it spends social energy and moves affection,
   trust and respect in answerPeopleDecision.) */
{
  assert.ok(/time/.test(PEOPLE_REQUESTS.help));
  const S = createNewLifeState({ seed: 21, country: 'egy' });
  ensureExtendedState(S);
  S.player.age = 30;
  const person = Object.values(S.people).find(p => p && p.alive && p.id !== 'player' && p.role !== 'spouse');
  assert.ok(person, 'a life should hold a person to ask');
  person.mind = { ...(person.mind || {}), pending: { kind: 'help', at: S.year * 12 + S.month, amount: 0, country: S.country } };
  const html = renderPeopleTabHtml(S, {});
  assert.ok(html.includes('It would take some of your time'), 'the request must say what it costs');
  assert.ok(html.includes('Make the time'), 'the accept button must name what it does');
}

/* 4. The father card's figures agree with the arithmetic: the pension rule pays
   52%, the pledge is the other 48%, and the monthly figure is that share of the
   income printed on the same line. */
{
  const S = createNewLifeState({ seed: 33, country: 'egy' });
  ensureExtendedState(S);
  S.player.age = 30;
  const dad = Object.values(S.people).find(p => p && p.alive && p.id !== 'player' && p.role === 'father');
  assert.ok(dad, 'a life should hold a father');
  dad.age = 60; dad.career.title = 'Driver'; dad.career.monthlyIncomeNative = 9000;
  dad.career.savingsLocal = 0; dad.career.retiredYear = null; dad.residenceCountry = 'egy';
  const q = retirementSupportQuote(S, dad.id);
  assert.ok(q.ok, q.reason);
  assert.equal(q.monthlyNative, Math.round(9000 * RETIREMENT_TOPUP_SHARE));
  assert.ok(q.monthlyPlayer > 0);
  assert.equal(q.monthlyPlayer, q.monthlyNative); /* same country, same currency */
}
console.log('Passed batch-2 copy checks.');
