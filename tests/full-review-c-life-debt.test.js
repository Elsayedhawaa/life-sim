// Slice C: creator growth/smoothing, autonomous retirement, NPC dating/
// proposal consent, debt resolution bites, jobHistory endYear, skip auto-work.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { growCreatorOrExpertChannel } = await import('../src/systems/completeLifeSystems.js');
const { tickCareerMonthly } = await import('../src/systems/careerEducationEngine.js');
const { statutoryRetirementAge } = await import('../src/data/economy.js');
const { maybeNpcRelationshipOpportunity } = await import('../src/systems/marriageFamilyEngine.js');
const { buildInsolvencyScene, applyCollectionsPlan, applyFamilyRescue, familyRescueOffer } = await import('../src/systems/economyEngine.js');
const { closeOpenJobHistoryIfUnemployed, recordJobStart } = await import('../src/systems/deedRecords.js');
const { beginSkipAhead, endSkipAhead } = await import('../src/core/skipAhead.js');
const { maybeAssignCareerWork } = await import('../src/systems/careerWork.js');

function adult(seed = 31) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1990, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 36; S.money.cash = 100000;
  return S;
}

// 1. Creator: first post is small; silence loses followers with a named
// reason; income steps down gradually, never collapses in one month.
{
  const S = adult(); S.player.age = 16; S.year = 2026;
  S.player.vitals.smarts = 80; S.player.vitals.looks = 70;
  const r1 = growCreatorOrExpertChannel(S, 'tech_finance');
  assert.equal(r1.ok, true, r1.msg);
  assert.ok(S.creatorChannel.followers < 200, `first post small, got ${S.creatorChannel.followers}`);
  // Established channel, then 8 quiet months.
  S.creatorChannel.followers = 50000;
  S.creatorChannel.monthlyIncomeLocal = 45000;
  S.creatorChannel.lastPostMonthIndex = S.year * 12 + S.month;
  S.month += 8;
  const r2 = growCreatorOrExpertChannel(S, 'tech_finance');
  assert.match(r2.msg, /followers drifted away during 7 quiet months/);
  assert.ok(S.creatorChannel.monthlyIncomeLocal >= 36000, 'income smoothed, not collapsed');
  assert.ok(S.creatorChannel.monthlyIncomeLocal <= 45000);
}

// 2. Autonomous retirement at pension age.
{
  const S = adult();
  const retireAge = statutoryRetirementAge('egy', 'm', 2026);
  S.player.age = retireAge;
  S.career.employed = true;
  S.career.yearsExperience = 35;
  S.career.job = { employer: 'Nile Bank', title: 'Senior Analyst', track: 'finance', level: 3, monthlyGross: 30000, performance: 85, monthsInRole: 60, monthsAtFirm: 240, workMode: 'normal' };
  tickCareerMonthly(S);
  assert.equal(S.career.retired, true);
  assert.equal(S.career.employed, false);
  assert.equal(S.career.job, null);
  assert.ok(S.career.monthlyPension > 0);
  const journal = (S.journal || []).map(j => j.text || j).join(' ');
  assert.match(journal, new RegExp(`reached pension age \\(${retireAge}\\) and retired from Nile Bank`));
}

// 3. NPC dating opportunity is consent-based; proposal talk likewise.
{
  let queued = null;
  for (let seed = 1; seed < 60 && !queued; seed++) {
    const S = adult(seed);
    S.relations.partnerId = null; S.relations.spouseIds = [];
    S.activeScene = null; S.sceneQueue = [];
    if (maybeNpcRelationshipOpportunity(S)) queued = S.sceneQueue[0] || S.activeScene;
  }
  assert.ok(queued, 'an introduction opportunity is offered');
  assert.deepEqual(queued.choices.map(c => c.label).slice(1), ['Not now', 'No, do not arrange introductions']);
  assert.match(queued.text, /Meeting is not a promise\./);
}
{
  let queued = null;
  for (let seed = 1; seed < 80 && !queued; seed++) {
    const S = adult(seed);
    const partner = Object.values(S.people).find(p => p.alive && p.id !== 'player');
    partner.rel = { ...(partner.rel || {}), affection: 85, trust: 80, respect: 80 };
    partner.courtship = { startedAt: (S.year * 12 + S.month) - 18 };
    S.relations.partnerId = partner.id; S.relations.spouseIds = [];
    S.activeScene = null; S.sceneQueue = [];
    if (maybeNpcRelationshipOpportunity(S)) queued = S.sceneQueue[0] || S.activeScene;
  }
  assert.ok(queued, 'partner raises marriage');
  assert.match(queued.text, /been together 18 months/);
  assert.match(queued.text, /The answer is yours\./);
  assert.deepEqual(queued.choices.map(c => c.label).slice(1), ['Not yet, keep dating', 'End the relationship']);
}

// 4. Debt: collections plan bites, secured debts survive; family rescue
// moves exact savings; scene offers all doors and is recurring.
{
  const S = adult();
  S.money.cash = -120000;
  S.money.loans = [{ id: 'car1', label: 'Car loan', balance: 80000, monthlyPayment: 3000, country: 'egy', secured: true }];
  const scene = buildInsolvencyScene(S);
  assert.equal(scene.recurring, true);
  assert.match(scene.text, /none of this erases them/);
  assert.ok(scene.choices.some(c => /Collections plan/.test(c.label)));
  const r = applyCollectionsPlan(S, { courtOrdered: true });
  assert.equal(r.ok, true);
  assert.equal(S.money.cash, 0);
  const coll = S.money.loans.find(l => l.inCollections);
  assert.equal(coll.balance, 120000);
  assert.equal(coll.monthlyPayment, 2000);
  assert.equal(S.money.loans.find(l => l.id === 'car1').balance, 80000, 'secured loan survives');
}
{
  const S = adult();
  S.money.cash = -50000;
  const mother = S.people[S.relations.motherId];
  assert.ok(mother && mother.alive);
  mother.career = { ...(mother.career || {}), savingsLocal: 100000 };
  const offer = familyRescueOffer(S);
  assert.ok(offer);
  assert.equal(offer.amount, 50000);
  const r = applyFamilyRescue(S);
  assert.equal(r.ok, true);
  assert.equal(S.money.cash, 0);
  assert.equal(mother.career.savingsLocal, 50000);
}

// 5. jobHistory endYear on direct job end via central repair.
{
  const S = adult();
  S.career.employed = true;
  S.career.job = { employer: 'Nile Bank', title: 'Analyst', track: 'finance', startYear: 2020, startMonth: 1 };
  recordJobStart(S, S.career.job);
  // Direct-assignment job end (jail/undocumented/relocation shape):
  S.career.employed = false; S.career.job = null;
  const closed = closeOpenJobHistoryIfUnemployed(S);
  assert.equal(closed.endYear, 2026);
  assert.equal(closed.endMonth, 3);
  assert.equal(closeOpenJobHistoryIfUnemployed(S), null, 'closed once only');
}

// 6. Skip Ahead auto-works a task at capped recent average, never misses it.
{
  const S = adult();
  S.career.employed = true;
  S.career.job = { employer: 'Nile Bank', title: 'Analyst', track: 'finance', level: 2, monthlyGross: 30000, performance: 95, monthsInRole: 12, monthsAtFirm: 24, performanceHistory: [95, 95], workMode: 'normal' };
  S.career.currentWork = { id: 'w1', title: 'Quarterly report', status: 'open', monthsLeft: 0, deadlineMonths: 1, overdue: false, skillId: 'analysis', trackId: 'finance', employer: 'Nile Bank' };
  beginSkipAhead(S);
  /* Weak18-D: only work assigned inside the bundle is auto-worked;
     pre-existing open work is the player's to choose on. */
  S.career.currentWork.assignedAbsMonth = S.year * 12 + S.month + 1;
  try { maybeAssignCareerWork(S); } finally { endSkipAhead(S); }
  assert.equal(S.career.lastWork.status, 'done');
  assert.equal(S.career.lastWork.outcome, 'done-while-skipping');
  assert.equal(S.career.lastWork.overdue, false);
  assert.ok(S.career.job.performance <= 95, 'skipping never beats playing');
}

console.log('PASS full-review-c-life-debt');
