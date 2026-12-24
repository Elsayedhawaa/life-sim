import assert from 'node:assert/strict';
import fs from 'node:fs';
/* Slice D (six-lives playtest 2026-12-19): cross-life state, UX, stats
   and medical. Four-lives D already reset searches/sub-tabs/study picks
   on a new life and put the decision before the Gazette; those are
   re-pinned here with the exact playtest terms, and the remaining gaps
   are fixed and pinned. Whole-sentence assertions where the player
   reads a sentence. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const v = await import('../src/ui/views.js');
const { resetLifeScopedUi } = await import('../src/ui/lifeScopedUi.js');
const { renderTurnResultStripHtml, renderTurnResultCardHtml, buildTurnResult, snapshotTurn } = await import('../src/ui/turnResult.js');
const { fastForwardTurns } = await import('../src/core/gameLoop.js');
const { tickHealthAndMortalityYearly, buildBurnoutScene } = await import('../src/systems/healthDirectorEngine.js');
const { tickPeopleAutonomy } = await import('../src/systems/peopleAutonomy.js');
const { vitalCauseRows } = await import('../src/systems/causeChains.js');
const { schoolStageTruth } = await import('../src/core/stateTruth.js');
const { declineHeadhunterOffer } = await import('../src/systems/careerMarket.js');
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const mk = (country, birthYear, age, seed = 42) => {
  const S = ensureExtendedState(createNewLifeState({ seed, country, birthYear }));
  S.year = birthYear + age; S.player.age = age; S.money.cash = 500000;
  return S;
};

/* 1. Cross-life: the exact playtest search terms and picks do not leak. */
{
  const u = {
    shopQuery: 'bicycle', vacQuery: 'Alps', carQuery: 'phone', furnishQuery: 'soap',
    peopleSub: 'children', workSub: 'ventures', finSub: 'markets', lifeSub: 'travel', worldSub: 'global',
    studyDest: 'che', studyLevel: 'masters', studyMajor: 'medicine', studyFunding: 'parents', studyUni: 'u9',
    devWriteOff: 'proj-old', vis3dNight: true, vis3dCutaway: true, archViewMode: 'plan', solarTime: 'night'
  };
  resetLifeScopedUi(u);
  assert.equal(u.shopQuery, '', 'bicycle search cleared');
  assert.equal(u.vacQuery, '', 'Alps search cleared');
  assert.equal(u.carQuery, '', 'phone search cleared');
  assert.equal(u.furnishQuery, '', 'soap search cleared');
  assert.equal(u.peopleSub, 'circle'); assert.equal(u.peopleSubChosen, false);
  assert.equal(u.workSub, null); assert.equal(u.finSub, 'cashflow');
  assert.equal(u.lifeSub, 'cars'); assert.equal(u.worldSub, 'passports');
  assert.equal(u.studyDest, null); assert.equal(u.studyLevel, null);
  assert.equal(u.studyMajor, null); assert.equal(u.studyFunding, null); assert.equal(u.studyUni, null);
  assert.equal(u.devWriteOff, null, 'armed write-off from the last life cleared');
  assert.equal(u.vis3dNight, false); assert.equal(u.vis3dCutaway, false);
  assert.equal(u.archViewMode, 'elevation'); assert.equal(u.solarTime, 'noon');
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(main.includes('setPersonSpendPending(null);'), 'armed person-spend confirm cleared on a new life');
}

/* 2. People does not default to Children (0); a chosen Children opens. */
{
  const S = mk('tur', 1990, 36);
  assert.equal(S.relations.childIds.length, 0);
  const leakedUi = { peopleSub: 'children' };
  resetLifeScopedUi(leakedUi);
  const leaked = plain(v.renderPeopleTabHtml(S, leakedUi));
  assert.ok(leaked.includes('Family &amp; friends'), 'a leaked Children sub-tab is reset on a new life, so People opens on Family & friends');
  const chosen = plain(v.renderPeopleTabHtml(S, { peopleSub: 'children' }));
  assert.ok(chosen.includes('No children yet.'), 'a chosen Children (0) still opens its readiness card');
}

/* 3. Gazette never hides a decision; chapter/year overlays neither. */
{
  const S = mk('usa', 2000, 26);
  const before = snapshotTurn(S);
  S.activeScene = { title: 'A decision', choices: [{ label: 'Yes' }] };
  const r = buildTurnResult(S, before, 'month');
  assert.equal(renderTurnResultStripHtml(S, { turnResult: r }), '', 'no Gazette strip follows the player while a decision waits');
  const card = plain(renderTurnResultCardHtml(S, { turnResult: r }));
  assert.ok(card.includes('A decision is waiting at the top of this page.'), 'paper names the waiting decision');
  assert.ok(card.includes('Close the paper, the decision is above it'), 'paper foot does not pretend dismissing is going to the decision');
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(main.includes('const chapterOverlay = !uiState.showNewLifeModal && !S.activeScene'), 'chapter greeting never covers a decision');
  assert.ok(main.includes('uiState.yearReview = []; uiState.yearReviewSeen = 0;'), 'advancing closes queued year reviews');
  const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
  assert.ok(css.includes('.year-review-backdrop { pointer-events: none;'), 'year review backdrop does not block the dock');
}

/* 4. Retire stands on Businesses and Part-time too, founder included. */
{
  const S = mk('che', 1955, 71);
  S.career.employed = false;
  S.career.job = { title: 'Founder', employer: 'His own firm', monthlyGross: 9000 };
  S.career.business = { name: 'His own firm' };
  for (const sub of ['jobs', 'ventures', 'gigs']) {
    const html = v.renderWorkTabHtml(S, { workSub: sub });
    assert.ok(html.includes('data-action="retire"'), `Retire reachable on ${sub} for a founder with a stale job record`);
  }
  const young = mk('che', 1990, 36);
  assert.ok(!v.renderWorkTabHtml(young, { workSub: 'ventures' }).includes('data-action="retire"'), 'no Retire before pension age');
}

/* 5. A missing/stale recruiter card cannot softlock Skip Ahead. */
{
  const S = mk('usa', 1990, 36);
  S.career.employed = true;
  S.career.job = { title: 'Analyst', employer: 'Acme', track: 'finance', monthlyGross: 5000, monthsInRole: 24, performance: 70 };
  S.career.market = S.career.market || {};
  S.career.market.offer = { employer: 'Globex', title: 'Manager', recruiterName: 'Rae', monthlyGross: 7000, tradeoffs: [] };
  const res = fastForwardTurns(S, 3);
  assert.ok(res.stepsRun > 0, 'skip moves past a stale offer with no open status');
  assert.equal(S.career.market.offer, null, 'stale offer record cleared');
  S.career.market.offer = { employer: 'Globex', title: 'Manager', recruiterName: 'Rae', monthlyGross: 7000, tradeoffs: [], status: 'closed' };
  const card = plain(v.renderWorkTabHtml(S, { workSub: 'ventures' }));
  assert.ok(card.includes('A recruiter offer has lapsed'), 'lapsed offer is surfaced on Businesses too');
  assert.equal(declineHeadhunterOffer(S).ok, true, 'closing a stale offer works');
  assert.equal(S.career.market.offer, null);
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(main.includes("if (res.stopReason === 'offer' || res.fault) uiState.activeTab = 'life';"),
    'a skip stopped by an offer lands on the Timeline card that answers it (stop-freeze: offer presented where the player pressed, not folded in Career > Jobs)');
}

/* 6. Chronic conditions do not sit unresolved for decades in silence;
      acute ones heal off the active record. */
{
  const S = mk('gbr', 1980, 46);
  S.medical.conditions = [
    { id: 'hypertension', label: 'Hypertension', severity: 'moderate', chronic: true, sinceYear: S.year - 9, managed: false, treatmentStatus: 'untreated', annualHealthHit: 1, annualHappinessHit: 1 },
    { id: 'fracture', label: 'Broken arm (fracture)', severity: 'moderate', chronic: false, sinceYear: S.year - 3, managed: true, treatmentStatus: 'treated', annualHealthHit: 0, annualHappinessHit: 0 }
  ];
  S.medical.diagnosisReplies = { [`diagnosis_hypertension_${S.year - 9}`]: true };
  tickHealthAndMortalityYearly(S);
  assert.ok(!S.medical.conditions.some(c => c.id === 'fracture'), 'a three-year-old fracture is healed history');
  assert.ok(S.journal.some(j => j.text === 'Broken arm (fracture) has healed and is no longer an active condition.'),
    'healing is journalled in a whole sentence');
  const queued = [S.activeScene, ...(S.sceneQueue || [])].filter(Boolean);
  const follow = queued.find(sc => /untreated since/.test(sc.text || ''));
  assert.ok(follow, 'untreated chronic condition returns as a follow-up decision');
  assert.ok(follow.text.includes('9 years now'), 'follow-up names how long it has waited');
  assert.equal(S.medical.conditions.find(c => c.id === 'hypertension').lastFollowUpYear, S.year);
}

/* 7. Expired People requests are surfaced, with their own deadline. */
{
  const S = mk('egy', 1990, 36);
  const friend = Object.values(S.people).find(p => p && p.alive && p.role === 'friend')
    || Object.values(S.people).find(p => p && p.alive && ['sibling', 'extended_kin'].includes(p.role));
  assert.ok(friend, 'a person to ask');
  friend.mind = { history: [], ...(friend.mind || {}) };
  friend.mind.pending = { kind: 'call', at: S.year * 12 + S.month - 5, expiresAt: S.year * 12 + S.month - 2, amount: 0, country: S.country };
  const html = plain(v.renderPeopleTabHtml(S, { peopleSub: 'circle' }));
  assert.ok(html.includes(`This request from ${friend.firstName} waited 5 months without an answer and has closed unsettled.`),
    'expired request reads as closed, not an empty card');
  tickPeopleAutonomy(S);
  assert.equal(friend.mind.pending, null, 'expiry tick clears the ask');
  assert.ok(S.journal.some(j => j.text.includes(`${friend.firstName}'s request waited 5 months without an answer, so it closed unsettled.`)),
    'expiry is journalled every time, not capped away');
}

/* 8. Goal counts agree: bar, chip, count and the ambition beside them. */
{
  const S = mk('usa', 1990, 36);
  const html = v.renderLifeTabHtml(S, {});
  const text = plain(html);
  const m = text.match(/Life Goals \((\d+)\/(\d+) done\)/);
  assert.ok(m, 'goals head prints its count');
  const doneChips = (html.match(/>DONE</g) || []).length;
  assert.equal(doneChips, Number(m[1]), 'DONE chips equal the head count');
  if (text.includes('Your ambition:')) {
    assert.ok(text.includes(`It is shown beside your goals and is not counted in the ${m[1]}/${m[2]} above.`),
      'the ambition card says it is not in the count');
  }
}

/* 9. Peace/Happiness words match the numbers that triggered them. */
{
  const S = mk('usa', 1990, 36);
  S.player.vitals.stress = 10; S.player.vitals.happiness = 8;
  const scene = buildBurnoutScene(S, { stageId: 'burnout_stage_1', stageTitle: 'Emotional Exhaustion & Burnout Point' });
  assert.ok(scene.text.startsWith('Happiness has fallen to 8, even though strain is not high (stress 10, peace of mind 90%).'),
    'low happiness with low stress is not called high strain');
  const peaceRows = vitalCauseRows(S, 'peace').map(r => r.detail).join(' ');
  assert.ok(peaceRows.includes('Your mind is fairly calm (peace of mind 90%) while happiness is low (8%).'),
    'peace rows explain the disagreement');
  S.player.vitals.stress = 95; S.player.vitals.happiness = 70;
  const scene2 = buildBurnoutScene(S, { stageId: 'burnout_stage_1', stageTitle: 'Emotional Exhaustion & Burnout Point' });
  assert.ok(scene2.text.startsWith('Strain is high (stress 95, peace of mind 5%), even though happiness is 70.'),
    'high stress with steady happiness is named as strain');
}

/* 10. Switzerland: no crash rendering every tab across ages/wealth.
       (The playtest crash did not reproduce in code; this pins it.) */
{
  for (const age of [0, 2, 6, 17, 25, 65, 99]) {
    const S = mk('che', 2026 - age, age);
    S.year = 2026; S.money.cash = 2e9;
    for (const fn of ['renderLifeTabHtml', 'renderPeopleTabHtml', 'renderWorkTabHtml', 'renderFinanceTabHtml',
      'renderLifestyleTabHtml', 'renderWorldTabHtml', 'renderEducationTabHtml', 'renderRealEstateTabHtml', 'renderMedicalTabHtml']) {
      assert.ok(typeof v[fn](S, { peopleSub: 'children', workSub: 'ventures', lifeSub: 'travel' }) === 'string',
        `che age ${age} ${fn} renders`);
    }
  }
}

/* 11. Burak, age 2, has not finished primary school. */
{
  const S = mk('tur', 2024, 2); S.month = 6;
  S.education.stage = 'completed';
  assert.equal(schoolStageTruth(S).label, 'Not at school yet', 'age wins over a stale completed stage');
  const child = createPerson(S, { firstName: 'Burak', birthYear: S.year - 2, birthMonth: 1, role: 'child' });
  assert.equal(child.age, 2);
  assert.equal(child.career.title, 'Infant / Preschool', 'a toddler created by birth year is not titled for an adult stage');
}

/* 12. Year review net worth: January to January, in context. */
{
  const S = mk('che', 1960, 66);
  S.year = 2026; S.month = 1; S.money.cash = 2000010000; S.money.savings = 0;
  S.financeHistory = [{ year: 2025, month: 1, age: 65, netWorth: 2000000000, currency: 'CHF' }];
  const html = plain(v.renderYearReviewHtml(S, 2025));
  assert.ok(html.includes('over the year, from'), 'year change names where it started');
  assert.ok(html.includes('under 0.1% of what you had'), 'a 10,000 move on billions reads in context');
  /* A mid-year first snapshot is not a year. */
  S.financeHistory = [{ year: 2025, month: 6, age: 65, netWorth: 1000000000, currency: 'CHF' }];
  const html2 = plain(v.renderYearReviewHtml(S, 2025));
  assert.ok(!html2.includes('over the year'), 'a June snapshot is never labelled the ended year');
}

console.log('six-lives-d ok');
