// v721 - the full-time board stops at the country's retirement age, a retired man gets none,
// and the board says what work after retirement does to a pension.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k,v)=>store.set(k,String(v)), removeItem: k=>store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { statutoryRetirementAge } = await import('../src/data/economy.js');
const E = await import('../src/systems/careerEducationEngine.js');
const V = await import('../src/ui/views.js');

// 1. Egypt's own step: 60 now, 65 from 1 July 2040 (Law 148/2019 art 1(10), art 41)
assert.equal(statutoryRetirementAge('egy', 'm', 2039), 60, 'Egypt retires at 60 before 2040');
assert.equal(statutoryRetirementAge('egy', 'm', 2041), 65, 'Egypt retires at 65 from 2040');

function life(age, extra = {}) {
  const S = createNewLifeState({ seed: 4242, country: 'egy', birthYear: 2061 - age, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2061; S.month = 6; S.player.age = age;
  Object.assign(S.career, extra);
  return S;
}

// 2. both directions of Egypt's step: 62 is past 60 in 2039, and inside 65 in 2061
{
  const anyJob = { title: 'Customer Advisor', employer: 'Etisalat Misr', track: 'corporate', level: 1 };
  const old = life(62); old.year = 2039;
  const e = E.jobEligibility(old, anyJob);
  assert.equal(e.eligible, false, 'in 2039 Egypt retires at 60, so 62 gets no full-time post');
  assert.ok(/retirement age/i.test(e.blockedBy.join(' ')), 'the reason names the retirement age: ' + e.blockedBy.join(' '));
  const now = life(62);
  assert.equal(E.jobEligibility(now, anyJob).eligible, true, 'in 2061 the age is 65, so 62 is still inside it');
}

// 3. a retired man of 55 gets none either, and the board says what that means for the pension
{
  const S = life(55, { retired: true, monthlyPension: 4200, statePensionMonthly: 3600 });
  const e = E.jobEligibility(S, { title: 'Customer Advisor', employer: 'Etisalat Misr', track: 'corporate', level: 1 });
  assert.equal(e.eligible, false, 'a retired man is offered no full-time post');
  const text = String(V.renderWorkTabHtml(S, {})).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.ok(!/Taking a post ends your pension/.test(text), 'the old sentence is gone');
  assert.ok(/earns no further pension rights/.test(text), 'the board says work adds no pension rights: ' + (text.match(/You are retired[^.]{0,160}/) || [''])[0]);
}

console.log('v721 board retirement: all checks passed');
