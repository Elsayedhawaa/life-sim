// v721 — the hand-over keeps the job the shelf promised, stays in the family's city, and the
// year-in-review never covers years this life did not live.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k,v)=>store.set(k,String(v)), removeItem: k=>store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const H = await import('../src/systems/healthDirectorEngine.js');

function dyingParent(heir = {}) {
  const S = createNewLifeState({ seed: 4242, country: 'egy', birthYear: 1991, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2061; S.month = 6; S.player.age = 70; S.city = 'Cairo'; S.homeCity = 'Cairo';
  const person = (id, name, age, gender, role) => ({
    id, fullName: name, firstName: name.split(' ')[0], familyName: 'Zaki', age, gender, alive: true, role,
    vitals: { health: 70, smarts: 58, happiness: 60, stress: 30 }, career: {}, education: {},
  });
  S.people.p_heir = Object.assign(person('p_heir', 'Wael Zaki', 30, 'm', 'child'), heir);
  S.people.p_wife = person('p_wife', 'Nour Zaki', 68, 'f', 'wife');
  S.relations.childIds = ['p_heir']; S.relations.spouseIds = ['p_wife'];
  S.gameOver = true; S.player.alive = false; S.legacyContinued = false;
  S.money.cash = 400000; S.money.bank = 200000;
  return S;
}

// 1. the job survives when the wage lives on the job record, and the wage comes with it
{
  const S = dyingParent({ career: { employed: true, job: { title: 'Operations Coordinator', employer: 'Nile Logistics', monthlyIncomeLocal: 9000, bossId: null } }, education: { degree: 'bachelor', highSchoolScore: 65 } });
  const out = H.continueAsChild(S, 'p_heir');
  assert.ok(out, 'the hand-over happens');
  assert.equal(out.career.employed, true, 'the heir is still employed');
  assert.equal(out.career.job?.title, 'Operations Coordinator', 'the job is the one the shelf named');
  assert.equal(out.career.monthlyIncomeNative, 9000, 'the wage comes with the job');
  assert.equal(out.career.job.monthlyGross, 9000, 'the payslip has the wage to print, not the legal floor');
  assert.equal(out.education.highSchoolScore, 65, 'the recorded leaving score is kept, not re-derived from smarts');
}

// 2. the heir stays in the family home's city when his own record has none
{
  const S = dyingParent();
  const out = H.continueAsChild(S, 'p_heir');
  assert.equal(out.city, 'Cairo', 'the city is the family home city, not a default');
}

// 3. the review run starts at the year the life became the player's, and a missing birthYear cannot walk a century
{
  const S = dyingParent({ birthYear: undefined });
  const out = H.continueAsChild(S, 'p_heir');
  assert.equal(out.lifeStartYear, 2061, 'the hand-over records where this life starts');
  assert.equal(out.player.birthYear, 2031, 'a missing birth year is the death year minus his age, not the schema default');
}

// 4. a retired heir arrives retired, with his own pension, and is not offered work again
{
  const S = dyingParent({ career: { title: 'Retired', retiredYear: 2055, monthlyIncomeNative: 4200, monthlyPension: 4200, statePensionMonthly: 3600, pensionIndexedYear: 2056 } });
  const out = H.continueAsChild(S, 'p_heir');
  assert.equal(out.career.retired, true, 'the heir is retired, not looking for work');
  assert.equal(out.career.employed, false, 'no job is invented');
  assert.equal(out.career.monthlyPension, 4200, 'his own pension comes across');
  assert.equal(out.career.statePensionMonthly, 3600, 'the state part comes across too');
  assert.equal(out.career.pensionIndexedYear, 2056, 'indexation keeps its own year');
  assert.equal(out.career.retiredYear, 2055, 'the year he retired is kept');
  assert.equal(out.career.retirementCountry, 'egy', 'the country the pension is paid from is recorded');
}

console.log('v721 hand-over: all checks passed');
