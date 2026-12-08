// A closed company's death cause names the cause that actually killed it, and an inherited one keeps its inherited
// wording. Two writers can close a company and each writes its own sentence: the distress writer in businessGrowth.js
// (checkDistressAndDeath -> killBusiness, "months of losses that ate all its capital") and the estate writer in
// companyEstate.js (settleNpcCompanyHoldings, the owner-savings sentence for a company its owner founded and the
// inherited sentence otherwise). Which writer reaches a fixture first depends on the fixture's economics, and the
// economics move whenever a cost or a takings line moves, so this test asserts the RELATIONSHIP the two writers owe:
// the sentence on the company is the sentence the writer that killed it writes, and the state at death agrees with it
// (its own capital gone for the capital sentence; the owner's savings missed three times for the estate sentences).
// Each branch is driven on purpose so neither wording can go untested:
//   branch 1 - no cushion, a losing month finds the company's own equity gone -> distress writer -> capital sentence
//   branch 2 - a capital cushion it cannot burn through, owner's savings zero -> estate writer -> owner-savings sentence
//   branch 3 - the same month on a company the owner did not found -> estate writer -> inherited sentence
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const C = await import('../src/systems/siblingCompanies.js');
const { settleNpcCompanyHoldings } = await import('../src/systems/companyEstate.js');
const { checkDistressAndDeath, businessEquity } = await import('../src/systems/businessGrowth.js');
const mk = (tier = 'very_wealthy') => { let S; for (let sd = 1; sd < 120; sd++) { S = createNewLifeState({ seed: sd, country: 'usa', birthYear: 1990, familyTier: tier, gender: 'm' }); ensureExtendedState(S); if (S.relations.siblingIds.length >= 2) break; } S.year = 2025; return S; };

/* The fixture: a sibling-founded fruit stall carrying a payroll its takings cannot pay, on an owner whose savings are
   zero, so nothing outside the company can carry it. `cushion` is capital the company itself holds. */
function stallFixture({ inherited = false, cushion = 0 } = {}) {
  const S = mk(); const [a] = S.relations.siblingIds; const p = S.people[a];
  p.age = 40; p.alive = true; p.career = { title: 'Senior Teacher', employer: 'X LLP', monthlyIncomeNative: 9000, savingsLocal: 5e6 };
  const r = C.foundSiblingCompany(S, a, 'fruit_stall');
  assert.ok(r.ok, "C.foundSiblingCompany(S, a, 'fruit_stall') refused: " + r.msg);
  const biz = p.ownedBusinesses[0];
  biz.mode = 'part_time'; /* so this test does not depend on full-time opening economics */
  /* The wording this test asserts is the death cause the engine writes, not a type's economics: construct the loss
     directly with a payroll the takings cannot carry. */
  for (const s of biz.staff) s.wageLocal = 12000;
  p.career.savingsLocal = 0;
  if (inherited) biz.foundedByOwner = false; /* the company came to this owner rather than being founded by them */
  if (cushion) { biz.capitalInvested = cushion; biz.totalCapitalIn = cushion; }
  return { S, p, biz };
}

/* BRANCH 1 - the distress writer. A losing month on a company with no equity left is what checkDistressAndDeath closes
   on, and the sentence it writes is the cause it computed for that month. Driven directly so this branch is reached
   whatever the stall's opening economics are. */
{
  const { S, biz } = stallFixture();
  S.career.businesses = S.career.businesses || [];
  if (!S.career.businesses.includes(biz)) S.career.businesses.push(biz); /* killBusiness only closes a company the career owns */
  /* Drain the company's own books so the losing month finds its equity gone. */
  for (const k of ['capitalInvested', 'retainedEarnings', 'accountBalance', 'cashLocal', 'reserveLocal', 'totalCapitalIn']) if (k in biz) biz[k] = 0;
  assert.ok(businessEquity(biz) <= 0, 'fixture must leave the company with no equity, measured ' + businessEquity(biz));
  const res = checkDistressAndDeath(S, biz, { net: -5000, revenue: 0, costs: 5000, capacity: [] });
  assert.ok(res.died, 'a losing month with no equity left closes the company');
  assert.equal(biz.dead, true);
  /* THE RELATIONSHIP: the sentence on the company is the cause the writer reported for the month it closed on. */
  assert.equal(biz.deathCause, res.cause, 'the death cause is the cause the distress writer reported');
  assert.match(biz.deathCause, /your money could not cover/, 'v889: the household-cover rule writes its own cause');
  assert.doesNotMatch(biz.deathCause, /Inherited/, 'a company its owner founded is never called inherited');
}

/* BRANCH 2 - the estate writer, founded company. The cushion is large enough that the company's own equity never runs
   out, so the distress writer has nothing to close on; the months are paid out of the owner's savings, which the
   fixture keeps at zero, and after three misses the estate writer closes it and writes the founded sentence. */
{
  const { S, p, biz } = stallFixture({ cushion: 5e6 });
  assert.equal(biz.foundedByOwner, true);
  for (let i = 0; i < 8 && !biz.dead; i++) { S.month = (S.month % 12) + 1; if (S.month === 1) S.year++; settleNpcCompanyHoldings(S); p.career.savingsLocal = 0; }
  assert.ok(biz.dead, 'it closed');
  /* The state agrees with the sentence: the company still holds capital (so nothing ate it) and the estate writer's own
     counter says the owner's savings came up short three times. */
  assert.ok(businessEquity(biz) > 0, 'the estate branch needs a company whose own capital survived, measured ' + businessEquity(biz));
  assert.ok(Number(biz.npcMisses) >= 3, 'the estate writer closes after three misses, counted ' + biz.npcMisses);
  /* THE RELATIONSHIP: the sentence is the one the estate writer writes for this company's own founded flag. */
  assert.equal(biz.deathCause, biz.foundedByOwner ? "months of losses used up the owner's savings" : 'Inherited company ran out of operating funds');
  assert.match(biz.deathCause, /used up the owner's savings/);
  assert.doesNotMatch(biz.deathCause, /ate all its capital/, 'its capital is still there, so nothing ate it');
}

/* BRANCH 3 - the estate writer, inherited company. The same month on a company the owner did not found keeps the
   inherited wording: the distinction this test exists for is the flag, not the wording of the day. */
{
  const { S, p, biz } = stallFixture({ inherited: true, cushion: 5e6 });
  assert.equal(biz.foundedByOwner, false);
  for (let i = 0; i < 8 && !biz.dead; i++) { S.month = (S.month % 12) + 1; if (S.month === 1) S.year++; settleNpcCompanyHoldings(S); p.career.savingsLocal = 0; }
  assert.ok(biz.dead, 'it closed');
  assert.ok(Number(biz.npcMisses) >= 3, 'the estate writer closes after three misses, counted ' + biz.npcMisses);
  assert.equal(biz.deathCause, biz.foundedByOwner ? "months of losses used up the owner's savings" : 'Inherited company ran out of operating funds');
  assert.match(biz.deathCause, /Inherited/, 'an inherited company says so');
}
console.log('PASS v221-sibling-death-cause');
