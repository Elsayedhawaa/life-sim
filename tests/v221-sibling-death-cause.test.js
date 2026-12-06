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
  assert.ok(biz.dead, 'it closed'); assert.match(biz.deathCause, /used up the owner's savings/); assert.doesNotMatch(biz.deathCause, /Inherited/);
}
console.log('PASS v221-sibling-death-cause');
