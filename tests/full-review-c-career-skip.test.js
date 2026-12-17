// Slice C: Skip Ahead protection, recruiter card, current-post truth,
// promotion beyond Senior, scene-waiting, part-time age text.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { fastForwardTurns } = await import('../src/core/gameLoop.js');
const { renderRecruiterOfferHtml, offerExpiryLabel } = await import('../src/ui/careerMarket.js');
const { renderWorkTabHtml } = await import('../src/ui/views.js');
const { promotionTenureSkillBonus, applyPromotion } = await import('../src/systems/careerActions.js');
const { buildTurnResult, snapshotTurn } = await import('../src/ui/turnResult.js');
const { walletMove } = await import('../src/core/schema.js');

function adult(seed = 11) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1990, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 36; S.money.cash = 500000;
  return S;
}
function employ(S, over = {}) {
  S.career.employed = true;
  S.career.job = {
    employer: 'Nile Bank', title: 'Senior Analyst', track: 'finance', level: 3,
    monthlyGross: 30000, performance: 90, monthsInRole: 24, monthsAtFirm: 96,
    performanceHistory: [88, 90, 92], workMode: 'normal', startYear: 2018, ...over
  };
  return S.career.job;
}

// 1. Skip Ahead stops on an open recruiter offer, time does not move.
{
  const S = adult(); employ(S);
  S.career.market = S.career.market || {};
  S.career.market.offer = { employer: 'Delta Capital', title: 'Principal Analyst', recruiterName: 'Mona', monthlyGross: 45000, city: S.city, tradeoffs: [], status: 'open', expiresTurn: S.turn + 3, expiresMonthIndex: S.year * 12 + S.month + 3, offeredYear: S.year, offeredMonth: S.month };
  const turnBefore = S.turn;
  const r = fastForwardTurns(S, 6);
  assert.equal(r.stepsRun, 0);
  assert.equal(r.stopReason, 'offer');
  assert.equal(r.stopTitle, 'Recruiter offer from Delta Capital');
  assert.equal(S.turn, turnBefore);
  assert.ok(S.career.market.offer, 'offer still open');
}

// 2. Offer card: expiry date named, Accept/Refuse present, on Career landing.
{
  const S = adult(); employ(S);
  S.career.market = S.career.market || {};
  S.career.market.offer = { employer: 'Delta Capital', title: 'Principal Analyst', recruiterName: 'Mona', monthlyGross: 45000, city: S.city, tradeoffs: [{ text: 'Longer hours' }], status: 'open', expiresTurn: S.turn + 3, expiresMonthIndex: 2026 * 12 + 6, offeredYear: 2026, offeredMonth: 3 };
  assert.equal(offerExpiryLabel(S, S.career.market.offer), 'Answer by June 2026 (3 months left), then they hire someone else.');
  const card = renderRecruiterOfferHtml(S);
  assert.match(card, /Answer by June 2026 \(3 months left\)/);
  assert.match(card, /data-action="cm-offer-accept"/);
  assert.match(card, /data-action="cm-offer-decline">Refuse</);
  assert.match(card, /You are now Senior Analyst at Nile Bank\./);
  const page = renderWorkTabHtml(S, {});
  assert.ok(page.includes('data-recruiter-offer="open"'), 'offer card on Career landing');
  assert.equal(page.split('data-recruiter-offer="open"').length - 1, 1, 'exactly one offer card');
}

// 3. Current-post line after promotion: same employer, new title.
{
  const S = adult(); employ(S, { title: 'Principal Analyst' });
  S.career.applications = [{ employer: 'Nile Bank', title: 'Senior Analyst', hired: true, year: 2024, month: 5 }];
  const page = renderWorkTabHtml(S, { workSub: 'applications' });
  assert.ok(!page.includes('not in the post now'), 'promoted player is not "not in the post"');
}

// 4. Tenure + skills count toward promotion.
{
  const S = adult(); employ(S);
  S.career.workSkills = { analysis: { level: 84 }, modelling: { level: 80 } };
  const b = promotionTenureSkillBonus(S);
  assert.equal(b.yearsAtFirm, 8);
  assert.equal(b.tenureBonus, 12);
  assert.equal(b.avgSkill, 82);
  assert.equal(b.skillBonus, 6);
}

// 5. A waiting scene never blocks a promotion application.
{
  const S = adult(); employ(S, { performance: 95 });
  S.career.trackExperience = { finance: 20 };
  S.activeScene = { key: 'other_card', baseId: 'other', title: 'Something else', text: 'x', choices: [{ label: 'OK', effect: () => {} }] };
  const r = applyPromotion(S);
  assert.equal(r.ok, true, r.msg);
  assert.ok((S.sceneQueue || []).some(q => q.baseId === 'promotion_interview'), 'interview queued behind waiting scene');
}

// 6. Aggregated skip money is labelled with its month count.
{
  const S = adult(); employ(S);
  const before = snapshotTurn(S);
  for (let i = 0; i < 3; i++) walletMove(S, -5000, `Monthly rent (${i + 1}/2026)`, 'monthly_settlement');
  const res = buildTurnResult(S, before, 'fastforward', 3);
  const text = JSON.stringify(res);
  assert.match(text, /3 months together/);
}

// 7. Part-time text matches the youngest era gig gate (15 in 2026),
// not a hardcoded 16 the list contradicts.
{
  const S = adult(); S.player.age = 13; S.career.employed = false; S.career.job = null;
  const page = renderWorkTabHtml(S, { workSub: 'jobs' });
  assert.match(page, /Part-time work starts from age 15; each gig lists its own age\./);
}

console.log('PASS full-review-c-career-skip');
