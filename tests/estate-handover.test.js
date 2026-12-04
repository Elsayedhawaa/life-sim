import assert from 'node:assert/strict';
/* v709 - THE HAND-OVER PAYS WHAT THE SETTLEMENT SAYS, OR IT DOES NOT MOVE.
   The generational hand-over paid the continuing child by the fara'id lines,
   paid the other children from a pool of its own and sent the whole remainder
   to the spouses; it also read an undeclared `kidsPool`, which threw as soon
   as a spouse survived, and it marked the life continued and moved the
   businesses before it knew the estate could be divided at all. Now the
   settlement is asked first and every heir is credited once from its lines.
   Fixture sets the birth year, never the age. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

const { createNewLifeState, ensureExtendedState, createPerson, computeNetWorthLocal } = await import('../src/core/schema.js');
const { continueAsChild } = await import('../src/systems/healthDirectorEngine.js');
const { estateSettlement, estateLawFor } = await import('../src/systems/estateShares.js');

function build(country, religion) {
  const S = ensureExtendedState(createNewLifeState({ seed: 12, country, birthYear: 1940 }));
  S.year = 2024; S.month = 6; S.player.religion = religion; S.money.cash = 900000; S.money.savings = 600000;
  const wife = createPerson(S, { firstName: 'Nour', familyName: S.player.familyName, gender: 'f', role: 'wife', birthYear: S.year - 74 });
  S.people[wife.id] = wife; S.relations.spouseIds = [wife.id];
  const son = createPerson(S, { firstName: 'Karim', familyName: S.player.familyName, gender: 'm', role: 'child', birthYear: S.year - 40 });
  son.alive = true; S.people[son.id] = son; S.relations.childIds.push(son.id);
  const daughter = createPerson(S, { firstName: 'Salma', familyName: S.player.familyName, gender: 'f', role: 'child', birthYear: S.year - 38 });
  daughter.alive = true; S.people[daughter.id] = daughter; S.relations.childIds.push(daughter.id);
  S.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: S.year };
  S.player.alive = false; S.gameOver = true; S.player.deathCause = 'natural causes';
  return { S, wife, son, daughter };
}

/* 1. Egypt: every heir is paid their own line, once, and the lines add up. */
{
  const { S, wife, son, daughter } = build('egy', 'muslim');
  assert.equal(estateLawFor(S, 'player').law, 'faraid');
  const pool = Math.round(computeNetWorthLocal(S));
  const expected = estateSettlement(S, 'player', { pool, chargesApplied: true });
  assert.ok(expected.ok, 'the shares are computable before anything moves');
  const savingsOf = (person) => (person?.career?.savingsLocal || 0);
  const before = new Map(expected.lines.map(l => [l.id, savingsOf(S.people[l.id])]));
  const wifeBefore = savingsOf(wife);
  const sonBefore = savingsOf(son);
  const daughterBefore = savingsOf(daughter);
  const next = continueAsChild(S, son.id);
  assert.ok(next, 'the life continues');
  const lineOf = (id) => expected.lines.find(l => l.id === id).amount;
  const credited = (person) => (next.people[person.id]?.career?.savingsLocal || 0);
  assert.equal(credited(wife) - wifeBefore, lineOf(wife.id), 'the wife is credited her eighth, not the remainder');
  assert.equal(credited(daughter) - daughterBefore, lineOf(daughter.id), 'the daughter is credited her own line');
  assert.equal(credited(son) - sonBefore, 0, 'the continuing child is not also paid as a sibling');
  assert.equal(Number(next.money.cash || 0) + Number(next.money.savings || 0), lineOf(son.id), 'the continuing child carries exactly their line');
  /* Every line the settlement printed reached the person it named, and the
     lines add to the pool that was divided. The fixture's own parents are
     alive, so they take their sixth too: no heir is paid by a rule of the
     hand-over's own. */
  for (const line of expected.lines) {
    if (line.id === son.id) continue;
    assert.equal(credited({ id: line.id }) - (before.get(line.id) || 0), line.amount, `${line.name} is credited exactly their line`);
  }
  assert.equal(expected.lines.reduce((n, l) => n + l.amount, 0), expected.distributable, 'the paid lines add to what was divided');
}

/* 2. A country whose shares are not modelled divides by the will: the family
   takes it, the life continues, and no line tells the player the estate
   cannot be settled. */
{
  const { S, wife, son, daughter } = build('usa', 'christian');
  assert.equal(estateLawFor(S, 'player').law, 'will');
  const st = estateSettlement(S, 'player');
  assert.ok(st.ok, 'the shares are computable before anything moves');
  assert.equal(st.lines.length, 3, 'the spouse and both children take a line');
  const half = Math.round(st.distributable / 2);
  assert.equal(st.lines.find(l => l.id === wife.id).amount, half, 'the spouse takes half');
  assert.equal(st.lines.find(l => l.id === son.id).amount, st.lines.find(l => l.id === daughter.id).amount, 'the children share the other half equally');
  assert.equal(st.lines.reduce((n, l) => n + l.amount, 0), st.distributable, 'the paid lines add to what was divided');
  const next = continueAsChild(S, son.id);
  assert.ok(next, 'the life continues');
  assert.ok(!(S.journal || []).some(j => /cannot be settled/.test(String(j.text || ''))), 'no line tells the player the estate cannot be settled');
  assert.ok((S.journal || []).some(j => /divided by your will/.test(String(j.text || ''))), 'the journal names the law that divided it');
}

/* 3. The deferred mahr is a debt off the top, paid once, and the charity base
   is struck after it. Dar al-Ifta 8301: burial, debts, bequest, shares. */
{
  const { S, wife, son } = build('egy', 'muslim');
  const couple = { id: 'cpl_test', partners: ['player', wife.id], stage: 'married', money: { mahrDeferred: 200000, mahrDeferredPaid: 0 } };
  S.marriage.couples = [couple];
  S.willPlan = { charityPct: 10, primaryHeirId: null, draftedYear: S.year };
  const pool = Math.round(computeNetWorthLocal(S));
  const st = estateSettlement(S, 'player', { pool });
  assert.equal(st.mahr.owed, 200000, 'the deferred mahr is read as a debt');
  assert.equal(st.charity, Math.round((pool - 200000) * 0.10), 'the charity is struck after the debt, not before it');
  assert.equal(st.distributable, pool - 200000 - st.charity, 'the shares are computed on what remains');
  assert.equal(st.widowTotal, 200000 + st.lines.find(l => l.id === wife.id).amount, 'the widow total is her debt plus her share');

  const wifeBefore = wife.career?.savingsLocal || 0;
  const next = continueAsChild(S, son.id);
  assert.ok(next, 'the life continues');
  const widow = next.people[wife.id];
  assert.equal((widow.career?.savingsLocal || 0) - wifeBefore, st.mahr.owed + st.lines.find(l => l.id === wife.id).amount,
    'she is paid the mahr and her share, once each');
  assert.equal(couple.money.mahrDeferredPaid, couple.money.mahrDeferred, 'the debt is marked paid');
  assert.equal(estateSettlement(S, 'player', { pool }).mahr.owed, 0, 'a second settlement finds nothing owed');
}

console.log('estate handover OK');
