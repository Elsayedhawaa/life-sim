/* Weak26-D: the chosen funeral is charged to the player's estate
   exactly once, quote = charge, through the one estate record.
   With no recorded wish and no plan there is no charge at all, so
   every estate figure from before this slice stands unchanged. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const fw = await import('../src/systems/funeralWishes.js');
const { buildPlayerEstateRecord } = await import('../src/systems/companyEstate.js');

const mk = (country, cash = 500000) => {
  const S = createNewLifeState({ country, birthYear: 1980, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = 70; S.year = 2025; S.month = 6; S.country = country; S.money.cash = cash;
  return S;
};

/* 1. No wish, no plan: no funeral charge, estate as before. */
{
  const S = mk('gbr');
  const rec = buildPlayerEstateRecord(S);
  assert.equal(rec.funeral, null, 'no recorded wish means no funeral line on the estate');
  assert.equal(rec.settlement.funeral, null, 'the settlement carries no funeral charge either');
  assert.equal(fw.funeralEstateQuote(S).applies, false, 'the estate quote does not apply without wishes');
}

/* 2. Recorded wish: preview quote = death charge, once. */
{
  const S = mk('gbr');
  const before = buildPlayerEstateRecord(S).settlement.distributableCash;
  fw.recordFuneralWish(S, 'cremation', 'standard');
  const q = fw.funeralEstateQuote(S);
  assert.deepEqual([q.total, q.covered, q.due], [2327, 0, 2327], 'the estate quote is the full modelled cremation price');
  const preview = buildPlayerEstateRecord(S);
  assert.equal(preview.funeral.paid, q.due, 'the alive preview charges exactly the quote');
  assert.equal(preview.settlement.funeral.due, q.due, 'the settlement preview carries the same due');
  S.gameOver = true; S.player.alive = false;
  const dead = buildPlayerEstateRecord(S);
  assert.equal(dead.funeral.paid, 2327, 'at death the estate is charged the quoted 2,327 GBP');
  assert.equal(dead.funeral.unpaid, 0, 'nothing of the funeral is left unpaid');
  assert.ok(before > dead.settlement.distributableCash, 'the heirs receive less by the funeral charge net of tax relief');
  assert.equal(S.funeralWishes.settled.due, 2327, 'the charge is stamped on the record at death');
  const again = buildPlayerEstateRecord(S);
  assert.equal(again, dead, 'a rebuilt record is the frozen one, so the funeral cannot charge twice');
  assert.equal(fw.settleFuneralAtDeath(S).due, 2327, 'settling again reads the stamp, same figure');
  const journalLines = S.journal.filter(j => String(j.text || j).includes('charged to the estate, once'));
  assert.equal(journalLines.length, 1, 'the funeral charge is journalled exactly once');
}

/* 3. Prepaid plan coverage: locked share scaled by what was paid. */
{
  const S = mk('gbr');
  fw.buyPrepaidFuneralPlan(S, 'cremation', 'standard', 12);
  /* Pay the plan off through the monthly tick. */
  for (let i = 0; i < 12; i++) { S.month = (S.month % 12) + 1; if (S.month === 1) S.year++; fw.tickFuneralWishesMonthly(S); }
  assert.equal(S.funeralWishes.plan.paidLocal, S.funeralWishes.plan.planPriceLocal, 'the plan is paid in full');
  const q = fw.funeralEstateQuote(S);
  assert.equal(q.covered, 1862, 'a paid-up plan covers its locked 80% share, 1,862 GBP modelled');
  assert.equal(q.due, q.total - 1862, 'the estate owes only the unlocked remainder at the price of the day');
  S.gameOver = true; S.player.alive = false;
  const dead = buildPlayerEstateRecord(S);
  assert.equal(dead.funeral.covered, 1862, 'the estate record prints the plan coverage');
  assert.equal(dead.funeral.paid, q.due, 'the estate charge equals the quote due exactly');
  /* Half-paid plan covers half its locked share. */
  const S2 = mk('gbr');
  fw.buyPrepaidFuneralPlan(S2, 'cremation', 'standard', 36);
  const q2 = fw.funeralEstateQuote(S2);
  assert.equal(q2.covered, 52, 'one instalment of 36 covers 52 GBP of the locked share, no more');
  assert.equal(q2.due, 2327 - 52, 'the due is the price less the small coverage');
}

/* 4. A small estate: the charge is capped, shortfall printed. */
{
  const S = mk('egy', 5000);
  fw.recordFuneralWish(S, 'burial', 'grand');
  S.gameOver = true; S.player.alive = false;
  const dead = buildPlayerEstateRecord(S);
  assert.ok(dead.funeral.due > dead.funeral.paid, 'a grand burial outruns a small estate');
  assert.equal(dead.funeral.unpaid, dead.funeral.due - dead.funeral.paid, 'the unpaid shortfall is printed, not invented from the heirs');
  assert.ok(dead.settlement.distributableCash >= 0, 'the distributable cash never goes below zero for the funeral');
}
console.log('weak26-d estate funeral: all assertions passed');
