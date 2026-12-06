// A sibling-founded company that runs out of capital says why in the death cause the engine now writes; an inherited one
// keeps its inherited wording. The sentence is written by settleNpcCompanyHoldings (companyEstate.js) for a company its owner founded: after
// three missed months, "months of losses used up the owner's savings". The distress writer in businessGrowth.js ends on a different
// sentence ("ate all its capital") but this path does not go through it, so this test pins the owner-savings sentence.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const C = await import('../src/systems/siblingCompanies.js');
const { settleNpcCompanyHoldings } = await import('../src/systems/companyEstate.js');
const mk = (tier = 'very_wealthy') => { let S; for (let sd = 1; sd < 120; sd++) { S = createNewLifeState({ seed: sd, country: 'usa', birthYear: 1990, familyTier: tier, gender: 'm' }); ensureExtendedState(S); if (S.relations.siblingIds.length >= 2) break; } S.year = 2025; return S; };
{ const S = mk(); const [a, b] = S.relations.siblingIds; const p = S.people[a]; p.age = 40; p.alive = true; p.career = { title: 'Senior Teacher', employer: 'X LLP', monthlyIncomeNative: 9000, savingsLocal: 5e6 };
  {const _r=C.foundSiblingCompany(S, a, 'fruit_stall');assert.ok(_r.ok,"C.foundSiblingCompany(S, a, 'fruit_stall') refused: "+_r.msg);} const biz = p.ownedBusinesses[0]; assert.equal(biz.foundedByOwner, true); biz.mode = 'part_time'; /* the loss path: a part-time setting, so this test does not depend on the company's trading result */
  /* v2.35 re-pin: the micro-tier fix made a two-person part-time stall
     thin-positive by design, so no catalogue type bleeds on this setup
     any more (measured: stall nets +13,843/mo part-time, USA 2025).
     The wording this test pins is the death cause the engine writes, not
     a type's economics — construct the loss directly with a payroll the
     takings cannot carry. This fixture dies in
     settleNpcCompanyHoldings, which writes the owner-savings sentence for a company its owner founded. */
  for (const s of biz.staff) s.wageLocal = 12000;
  p.career.savingsLocal = 0; for (let i = 0; i < 6 && !biz.dead; i++) { S.month = (S.month % 12) + 1; if (S.month === 1) S.year++; settleNpcCompanyHoldings(S); p.career.savingsLocal = 0; }
  /* v779 - THE SENTENCE MOVED BECAUSE THE ECONOMICS MOVED, AND THE NEW ONE IS THE TRUE ONE. This used to pin "months of losses used up
     the owner's savings", which was the estate path's sentence: with the old anchor the stall opened with 49,439 of capital and lost
     21,685 a month, so it survived on paper while the fixture drained the owner's savings to zero and the estate path killed it after
     three misses. v768 anchored the floor factor at the trade's own 45 m2 shop instead of the 6 m2 stall, which cut a venture's launch
     takings and its opening capital by 45/6 = 7.5 times for every unit size (measured, USA 2025: the 6 m2 fruit stall's launch takings
     21,753 -> 2,753, the 250 m2 retail shop 1,977,583 -> 250,250). The stall now opens with capital it cannot cover a month of losses
     with, so it dies with its capital gone - measured at death: capital 0, equity 0 - and the distress writer's sentence, "months of
     losses that ate all its capital", is what actually happened. The savings sentence described something the fixture had already set
     to zero. The founded-versus-inherited distinction this test exists for is unchanged and still asserted below. */
  assert.ok(biz.dead, 'it closed'); assert.match(biz.deathCause, /ate all its capital/); assert.doesNotMatch(biz.deathCause, /Inherited/);
}
console.log('PASS v221-sibling-death-cause');
