// v3 S5b — scripted-lives regression: three whole lives played headless
// (UK 1989 rich, Egypt 1960 poor, US 2010 middle), asserting the overhaul's
// invariants over real play, not fixtures:
//   1. Cash reconciles — the ledger's cash chain is internally consistent
//      and ends at the wallet's current cash.
//   2. No deported earner — after a deportation, no salary income line
//      keeps arriving in the old country's currency.
//   3. No dead-relative events — no scene ever opens naming a participant
//      who is already dead.
//   4. No placeholder actor names — no journal line or scene text shows a
//      machine-broken name (undefined, [object, NaN).
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { advanceSingleTurn, resolveActiveSceneChoice } = await import('../src/core/gameLoop.js');

const BROKEN_TEXT = /undefined|\[object|\bNaN\b/;

function playLife(label, opts, maxAge) {
  store.clear();
  const S = createNewLifeState(opts);
  ensureExtendedState(S);
  const seenSceneIds = new Set();
  let deportYear = null, deportCurrency = null;
  let guard = 0, scenesResolved = 0;

  while (!S.gameOver && S.player?.alive !== false && (S.player?.age ?? 0) < maxAge && guard++ < 30000) {
    if (S.activeScene) {
      const sc = S.activeScene;
      // (3) no scene names a dead participant
      for (const id of Object.values(sc.eventParticipantIds || {})) {
        const p = S.people?.[id];
        if (p) assert.ok(p.alive !== false, `${label}: scene "${sc.title}" names ${p.fullName || id}, who died in ${p.deathYear}`);
      }
      const key = `${sc.baseId || sc.title}:${S.year}:${S.month}`;
      if (!seenSceneIds.has(key)) {
        seenSceneIds.add(key);
        assert.ok(!BROKEN_TEXT.test(`${sc.title || ''} ${sc.text || ''}`), `${label}: scene text has a broken name: "${sc.title}"`);
      }
      let ok = false;
      for (let i = 0; i < (sc.choices || []).length && !ok; i++) {
        ok = resolveActiveSceneChoice(S, i).ok === true;
      }
      assert.ok(ok, `${label}: scene "${sc.title}" has no resolvable choice`);
      scenesResolved++;
      continue;
    }
    advanceSingleTurn(S);
    if (deportYear == null && (S.journal || []).some(j => j && j.year === S.year && /deport/i.test(j.text || ''))) {
      deportYear = S.year;
      deportCurrency = null; // filled on the next ledger scan below
    }
  }
  assert.ok(guard < 30000, `${label}: run finished inside the guard`);

  // (4) no journal line ever showed a broken name
  for (const j of S.journal || []) {
    assert.ok(!BROKEN_TEXT.test(j.text || ''), `${label}: journal line has a broken name: "${(j.text || '').slice(0, 80)}"`);
  }

  // (1) cash reconciles: walk the ledger newest to oldest; each cash entry's
  // balanceAfter must equal the previous entry's balanceAfter plus its own
  // delta (same-currency pairs), and the newest cash entry must land on the
  // wallet's current cash.
  const cashEntries = (S.ledger || []).filter(e => e.account === 'cash');
  if (cashEntries.length) {
    const newest = cashEntries[0];
    assert.ok(Math.abs((newest.balanceAfter ?? 0) - (S.money.cash || 0)) < 0.02,
      `${label}: newest ledger balance ${newest.balanceAfter} != wallet ${S.money.cash}`);
    for (let i = 0; i + 1 < cashEntries.length; i++) {
      const a = cashEntries[i], b = cashEntries[i + 1];
      if (a.currency !== b.currency) continue; // currency moves are converted at the line's year, never chain-summed
      if (a.balanceAfter == null || b.balanceAfter == null) continue;
      assert.ok(Math.abs(a.balanceAfter - (b.balanceAfter + a.delta)) < 0.02,
        `${label}: ledger chain break at ${a.year}/${a.month} "${a.label}" (${b.balanceAfter} + ${a.delta} != ${a.balanceAfter})`);
    }
  }

  // (2) no deported earner: after a deportation, no salary/pay income line
  // in a currency other than the one the player now lives in.
  if (deportYear != null) {
    const homeCurrency = (S.ledger || []).find(e => e.account === 'cash')?.currency;
    for (const e of S.ledger || []) {
      if (e.year < deportYear || e.delta <= 0) continue;
      if (!/salary|wage|pay\b/i.test(e.label || '')) continue;
      if (homeCurrency && e.currency && e.currency !== homeCurrency) {
        assert.fail(`${label}: post-deportation pay line in ${e.currency}: "${e.label}" ${e.delta} (${e.year})`);
      }
    }
  }

  return { S, scenesResolved, years: (S.player?.age ?? maxAge) - (opts.birthYear ? 0 : 0) };
}

const LIVES = [
  ['UK 1989 rich', { seed: 41, country: 'gbr', birthYear: 1989, familyTier: 'wealthy', gender: 'm' }, 40],
  ['Egypt 1960 poor', { seed: 42, country: 'egy', birthYear: 1960, familyTier: 'struggling', gender: 'f' }, 40],
  ['US 2010 middle', { seed: 43, country: 'usa', birthYear: 2010, familyTier: 'middle', gender: 'm' }, 40],
];

for (const [label, opts, maxAge] of LIVES) {
  const r = playLife(label, opts, maxAge);
  console.log(`${label}: played to age ${r.S.player?.age} (${r.S.gameOver ? 'life ended' : 'cap'}), ${r.scenesResolved} scenes resolved, ledger ${(r.S.ledger || []).length} lines, cash reconciles`);
}

console.log('v309 scripted lives (UK 1989 rich, Egypt 1960 poor, US 2010 middle) pass');
