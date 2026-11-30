// v3 S5b follow-up — a scripted life that FORCES a deportation, so the
// "no deported earner" assertion actually fires: an Egyptian working in
// London whose permit has expired is caught, appeals, and is removed.
// After the move home: the local job is ended, no pay line arrives in the
// old currency, and the cash ledger still reconciles.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { advanceSingleTurn, resolveActiveSceneChoice } = await import('../src/core/gameLoop.js');

const BROKEN_TEXT = /undefined|\[object|\bNaN\b/;

const S = createNewLifeState({ seed: 77, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);

// Twenty years old, working in London on an expired permit.
S.year = 1990; S.month = 1; S.player.age = 20;
S.country = 'gbr'; S.city = 'London';
S.money.cash = 20000;
S.career.employed = true;
S.career.job = {
  id: 'gbr_bpo_0', employer: 'Thames Call Co', title: 'Customer Advisor',
  employmentFraction: 1, track: 'bpo', level: 0, monthlyGross: 1500,
  startYear: 1989, payIndexYear: 1989, monthsInRole: 6, performance: 65,
  workMode: 'normal', leave: { annualDays: 21, usedDays: 0, year: 1990, extraDays: 0 },
};
/* The residency record tracks the country of residence: set it to the
   expired-permit state directly (transitionResidency refuses a citizen
   taking a permit for his own citizenship country, which is correct). */
S.legal.residency = {
  kind: 'undocumented', country: 'gbr', permitName: 'Expired Status (Overstay)',
  sponsorName: null, sponsorArchetype: null, expiresYear: null, expiresMonth: null,
  graceMonthsLeft: 0, yearsInCountryLegally: 1, familySponsored: false,
};

let moveYear = null, moveMonth = null, jobEndedAtMove = null, guard = 0, scenesResolved = 0;
const scenePolicy = (sc) => {
  // Deportation scene: fight with the lawyer when affordable, else leave on
  // own terms; never "stay", so the removal always lands. Everything else:
  // first available choice (business scenes: keep/manage from abroad is first).
  const pref = sc.baseId === 'deportation_case' ? [1, 0, 2] : [0, 1, 2, 3];
  for (const i of pref) {
    if (i < (sc.choices || []).length && resolveActiveSceneChoice(S, i).ok) return true;
  }
  return false;
};

while (guard++ < 500) {
  if (S.activeScene) {
    const sc = S.activeScene;
    for (const id of Object.values(sc.eventParticipantIds || {})) {
      const p = S.people?.[id];
      if (p) assert.ok(p.alive !== false, `scene "${sc.title}" names ${p.fullName || id}, who is dead`);
    }
    assert.ok(!BROKEN_TEXT.test(`${sc.title || ''} ${sc.text || ''}`), `scene text broken: "${sc.title}"`);
    assert.ok(scenePolicy(sc), `scene "${sc.title}" has no resolvable choice`);
    scenesResolved++;
  } else {
    advanceSingleTurn(S);
  }
  if (moveYear == null && S.country === 'egy') {
    moveYear = S.year; moveMonth = S.month;
    jobEndedAtMove = S.career.employed === false && S.career.job === null;
  }
  // Two more years of play after the move, so any phantom pay has time to land.
  if (moveYear != null && (S.year - moveYear) * 12 + (S.month - moveMonth) >= 24) break;
  if (S.gameOver || S.player?.alive === false) break;
}

assert.ok(guard < 500, 'removal landed inside the guard');
assert.ok(moveYear != null, 'the life was removed back to Egypt');
assert.ok((S.journal || []).some(j => j && /deport|chose to leave|returned permanently/i.test(j.text || '')), 'the removal is explained in the journal');
assert.ok(jobEndedAtMove === true, 'the London job ended with the removal');
if (S.career.employed && S.career.job) {
  assert.ok(S.career.job.employer !== 'Thames Call Co', 'any later job is a new local job at home, never the old London employer');
}

// No deported earner: after the move month, no income line in the old
// currency (a GBP line dated the move month itself was earned in London
// before the removal that month — legitimately old-currency).
for (const e of S.ledger || []) {
  if (e.year < moveYear || (e.year === moveYear && (e.month || 1) <= moveMonth)) continue;
  if (e.delta > 0 && e.currency === 'GBP') {
    assert.fail(`post-removal income in GBP: "${e.label}" ${e.delta} (${e.year}/${e.month})`);
  }
}

// Cash still reconciles through the whole episode (lawyer fee, conversion, life after).
const cashEntries = (S.ledger || []).filter(e => e.account === 'cash');
assert.ok(cashEntries.length > 0, 'ledger has cash lines');
assert.ok(Math.abs((cashEntries[0].balanceAfter ?? 0) - (S.money.cash || 0)) < 0.02,
  `newest ledger balance ${cashEntries[0].balanceAfter} != wallet ${S.money.cash}`);
for (let i = 0; i + 1 < cashEntries.length; i++) {
  const a = cashEntries[i], b = cashEntries[i + 1];
  if (a.currency !== b.currency || a.balanceAfter == null || b.balanceAfter == null) continue;
  assert.ok(Math.abs(a.balanceAfter - (b.balanceAfter + a.delta)) < 0.02,
    `ledger chain break at ${a.year}/${a.month} "${a.label}"`);
}

for (const j of S.journal || []) {
  assert.ok(!BROKEN_TEXT.test(j.text || ''), `journal line broken: "${(j.text || '').slice(0, 80)}"`);
}

console.log(`v310 forced deportation: removed to Egypt ${moveYear}/${moveMonth} after ${scenesResolved} scenes, 24 months played after, no GBP income, cash reconciles`);
