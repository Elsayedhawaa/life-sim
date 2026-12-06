import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { retirementSupportQuote, fundParentRetirement, cancelParentRetirementSupport, RETIREMENT_TOPUP_SHARE } = await import('../src/systems/parentRetirement.js');
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
const { convertCurrency } = await import('../src/data/economy.js');

/* A working father, 62, thin savings: the model would keep him working. */
const mk = () => {
  const s = createNewLifeState({ country: 'usa', seed: 77, birthYear: 1960 }); ensureExtendedState(s);
  s.year = 2026; s.month = 1; s.player.age = 40; s.money.cash = 2_000_000; s.money.savings = 0;
  const dad = s.people[s.relations.fatherId];
  dad.age = 62; dad.alive = true;
  dad.career = { title: 'Accountant', monthlyIncomeNative: 4000, savingsLocal: 10000 };
  return { s, dad };
};

/* Quote: 48% top-up in the parent's currency, converted to the player's. */
{
  const { s, dad } = mk();
  const q = retirementSupportQuote(s, dad.id);
  assert.ok(q.ok, q.reason);
  assert.equal(q.monthlyNative, Math.round(4000 * RETIREMENT_TOPUP_SHARE));
  assert.equal(q.monthlyPlayer, Math.round(convertCurrency(q.monthlyNative, 'usa', 'usa', s.year)));
  assert.equal(q.retiresNow, true, '62 with a pledge can stop now');
  console.log('quote pass');
}

/* Gates: already retired, too young a parent, duplicate pledge. */
{
  const { s, dad } = mk();
  dad.career.title = 'Retired';
  assert.equal(retirementSupportQuote(s, dad.id).ok, false);
  dad.career.title = 'Accountant'; dad.age = 55;
  assert.equal(retirementSupportQuote(s, dad.id).ok, false);
  dad.age = 62;
  {const _r=fundParentRetirement(s, dad.id);assert.ok(_r.ok,"fundParentRetirement(s, dad.id) refused: "+_r.msg);}
  assert.equal(retirementSupportQuote(s, dad.id).ok, false, 'no double pledge');
  console.log('gates pass');
}

/* The pledge lets a thin-savings parent retire at the next yearly check, recorded as relying on the player. */
{
  const { s, dad } = mk();
  {const _r=fundParentRetirement(s, dad.id);assert.ok(_r.ok,"fundParentRetirement(s, dad.id) refused: "+_r.msg);}
  const { tickNpcAutonomyYearly } = await import('../src/systems/soulEngine.js');
  tickNpcAutonomyYearly(s);
  assert.equal(dad.career.title, 'Retired', 'the pledge carried him into retirement his savings could not');
  assert.equal(dad.career.monthlyIncomeNative, Math.round(4000 * 0.52), 'pension is 52% of the last income');
  assert.equal(dad.career.retirementSupport.relied, true, 'recorded as relying on the pledge');
  /* without the pledge, the same money picture keeps him working */
  const m2 = mk();
  tickNpcAutonomyYearly(m2.s);
  assert.equal(m2.dad.career.title, 'Accountant', 'no pledge, no retirement at 62 on thin savings');
  console.log('retirement integration pass');
}

/* Monthly settlement: the pledge charges the player and credits the parent; misses count and cancel at three. */
{
  const { s, dad } = mk();
  {const _r=fundParentRetirement(s, dad.id);assert.ok(_r.ok,"fundParentRetirement(s, dad.id) refused: "+_r.msg);}
  const sup = dad.career.retirementSupport;
  const sav0 = dad.career.savingsLocal;
  const cash0 = s.money.cash;
  settleHouseholdMonth(s);
  const charge = Math.round(convertCurrency(sup.monthlyNative, 'usa', 'usa', s.year));
  assert.ok(dad.career.savingsLocal >= sav0 + sup.monthlyNative, 'parent savings credited');
  assert.ok(s.money.cash <= cash0 - charge, 'player charged the converted top-up');
  assert.equal(sup.missed, 0);
  /* broke player: three missed months cancel the pledge */
  s.money.cash = 0; s.money.savings = 0;
  dad.career.savingsLocal = 0;
  settleHouseholdMonth(s); settleHouseholdMonth(s);
  assert.ok(sup.active, 'still active after two misses');
  assert.equal(sup.missed, 2);
  settleHouseholdMonth(s);
  assert.equal(sup.active, false, 'third miss cancels');
  assert.ok(dad.rel.memories.some(m => /stopped the retirement support/.test(m.summary)), 'cancel deed recorded');
  console.log('settlement + lapse pass');
}

/* Lapse after a relied-upon retirement: recorded part-time return to work at 35%. */
{
  const { s, dad } = mk();
  {const _r=fundParentRetirement(s, dad.id);assert.ok(_r.ok,"fundParentRetirement(s, dad.id) refused: "+_r.msg);}
  /* simulate the retirement the pledge enabled (the soulEngine path) */
  dad.career.retiredYear = s.year; dad.career.previousIncomeLocal = 4000;
  dad.career.title = 'Retired'; dad.career.monthlyIncomeNative = Math.round(4000 * 0.52);
  dad.career.retirementSupport.relied = true;
  s.money.cash = 0; s.money.savings = 0; dad.career.savingsLocal = 0;
  settleHouseholdMonth(s); settleHouseholdMonth(s); settleHouseholdMonth(s);
  assert.equal(dad.career.retirementSupport.active, false);
  assert.equal(dad.career.title, 'Part-time (out of retirement)');
  assert.equal(dad.career.monthlyIncomeNative, Math.round(4000 * 0.35), 'real recorded part-time income');
  console.log('return-to-work pass');
}

/* Cancel route: deeds recorded; relied-upon retiree goes back to work. */
{
  const { s, dad } = mk();
  {const _r=fundParentRetirement(s, dad.id);assert.ok(_r.ok,"fundParentRetirement(s, dad.id) refused: "+_r.msg);}
  dad.career.retiredYear = s.year; dad.career.previousIncomeLocal = 4000;
  dad.career.title = 'Retired'; dad.career.retirementSupport.relied = true;
  {const _r=cancelParentRetirementSupport(s, dad.id);assert.ok(_r.ok,"cancelParentRetirementSupport(s, dad.id) refused: "+_r.msg);}
  assert.equal(dad.career.retirementSupport.active, false);
  assert.equal(dad.career.title, 'Part-time (out of retirement)');
  assert.ok(dad.rel.memories.some(m => /ended the retirement support/.test(m.summary)));
  console.log('cancel pass');
}
console.log('w105 funded parent retirement: all pass');
