/* Weak2 slice C: pacing to <=300 presses+answers per life.
   Before (base 2aec6839, seed12345, birthYear 1995, offer declines
   counted as answers): egy middle d.83 316+113=429; usa middle d.69
   279+150=429; sau poor d.71 307+205=512. The prior round's seeded
   lives (different seeds, not recorded) were egy 367, usa 303, sau 606.
   After: egy d.68 99+94=193; usa d.68 98+92=190; sau d.67
   96+93=189. A 6-month bundle was measured first (241/274/257) but
   left robustness lives dying at 87-99 at 312-328; at 8 months those
   same specs measured 187-252 (egy poor seed7 d.66 187, sau middle
   seed7 d.83 232, deu seed42 d.68 191, jpn seed42 d.80 252, che
   ultra_rich seed777 d.75 219). Lives diverge after the change (cards land in different
   months and low-stakes flavour is budgeted), so death ages differ;
   the totals are the claim, not identical lives.
   Mechanisms: 8-month quiet bundle that stops only for time-critical
   cards/offers/death and parks the rest to bundle end; token-bucket
   scene budget (1 per 14 months, burst 2) for low-stakes random/system
   cards only. Exempt cards are never budgeted. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState, queueScene, sceneIsLowStakes, sceneIsTimeCritical } from '../src/core/schema.js';
import { advanceQuietMonths, resolveActiveSceneChoice, QUIET_MONTHS_CAP } from '../src/core/gameLoop.js';
import { pickSceneChoiceIndex } from '../scripts/bug-hunt-lib.mjs';
import { declineHeadhunterOffer } from '../src/systems/careerMarket.js';

const adult = () => {
  const S = createNewLifeState({ country: 'egy', wealthClass: 'middle', birthYear: 1995, seed: 12345 });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2025; S.month = 1; S.pacing = 'monthly';
  S.activeScene = null; S.sceneQueue = [];
  return S;
};
const card = (baseId, title, extra = {}) => ({
  key: baseId + '_' + Math.random(), baseId, title, category: 'life',
  text: title + ' happened.', choices: [{ label: 'Carry on', dismiss: true }, { label: 'Make something of it', effect: () => {} }],
  ...extra,
});

/* ---- classifier: flavour is low, decisions that matter are exempt ---- */
{
  const S = adult();
  assert.equal(sceneIsLowStakes(S, card('ev_life_old_song', 'A Song From Years Ago', { eventId: 'ev_life_old_song' })), true, 'random flavour is low-stakes');
  assert.equal(sceneIsLowStakes(S, card('drift_notice_p_9', 'Omar asks how you are')), true, 'drift notice is low-stakes');
  assert.equal(sceneIsLowStakes(S, card('npc_introduction', 'Your family wants to introduce someone')), true, 'repeat introduction is low-stakes');
  const exempt = [
    ['urgent', card('ev_life_old_song', 'A Song', { eventId: 'x' }), true],
    ['milestone category', card('ev_x', 'A milestone', { eventId: 'x', category: 'milestone' }), false],
    ['marriage category', card('ev_x', 'A wedding question', { eventId: 'x', category: 'marriage' }), false],
    ['courtship opted into', card('courtship_p_1_1', 'A Message from Lamia', { eventId: 'x' }), false],
    ['annual review', card('annual_review', 'Your annual review with Dina', { eventId: 'x' }), false],
    ['callback chain', card('ev_chain_favour_asked_back', 'Omar Asks, This Time', { eventId: 'x' }), false],
    ['loan ask', card('ev_money_friend_loan', 'Omar Asks for a Loan', { eventId: 'x' }), false],
    ['bankruptcy', card('formal_bankruptcy_filing', 'Deep in debt: choose how it resolves', { eventId: 'x' }), false],
    ['diagnosis', card('Medical What the doctor found: Gallstones', 'What the doctor found: Gallstones', { eventId: 'x' }), false],
    ['player-initiated, no eventId', card('some_tab_card', 'A card from a tab button'), false],
  ];
  for (const [name, scene, urgent] of exempt)
    assert.equal(sceneIsLowStakes(S, scene, urgent), false, name + ' is exempt from the budget');
  const child = adult(); child.player.age = 10;
  assert.equal(sceneIsLowStakes(child, card('ev_life_old_song', 'A Song', { eventId: 'x' })), false, 'childhood cards are exempt');
  /* time-critical: stops a bundle; the rest may wait for bundle end */
  assert.equal(sceneIsTimeCritical(card('lease_renew_1', 'Your lease is up for renewal')), true);
  assert.equal(sceneIsTimeCritical(card('formal_warning', 'A formal warning from Dina')), true);
  assert.equal(sceneIsTimeCritical(card('annual_review', 'Your annual review with Dina')), false);
  assert.equal(sceneIsTimeCritical(card('courtship_p_1_1', 'A Message from Lamia')), false);
}

/* ---- budget: burst of 2, then one token per 14 months; exempt always ---- */
{
  const S = adult();
  const low = n => card('ev_life_flavour_' + n, 'Small thing ' + n, { eventId: 'ev_life_flavour_' + n });
  assert.equal(queueScene(S, low(1)), true, 'first low card queues');
  S.activeScene = null;
  assert.equal(queueScene(S, low(2)), true, 'second low card queues (burst)');
  S.activeScene = null; S.sceneQueue = [];
  assert.equal(queueScene(S, low(3)), false, 'third low card in the same month is budgeted out');
  assert.equal(S.sceneCounts['ev_life_flavour_3'] || 0, 0, 'a budgeted-out card consumes no per-life cap');
  const major = card('formal_bankruptcy_filing', 'Deep in debt: choose how it resolves', { eventId: 'x', category: 'money' });
  assert.equal(queueScene(S, major), true, 'an exempt card queues with an empty budget');
  S.activeScene = null; S.sceneQueue = [];
  S.month = 3; S.year = 2026; /* 14 months later: one token refilled */
  assert.equal(queueScene(S, low(4)), true, 'a token refills after 14 months');
  S.activeScene = null; S.sceneQueue = [];
  assert.equal(queueScene(S, low(5)), false, 'only one token refilled');
}

/* ---- bundle: 8 quiet months, parks what can wait, stops for critical ---- */
{
  assert.equal(QUIET_MONTHS_CAP, 8, 'quiet bundle is eight months');
  const views = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
  assert.ok(views.includes('Advance up to 8 quiet months'), 'dock label matches the cap');
  const S = adult();
  const waiting = card('annual_review', 'Your annual review with Dina');
  S.activeScene = waiting;
  const r = advanceQuietMonths(S);
  assert.ok(r.stepsRun >= 1, 'a non-critical card does not stop the bundle, ran ' + r.stepsRun);
  assert.ok(S.activeScene === waiting || S.sceneQueue.includes(waiting) || r.pausedForScene,
    'the parked card is presented when the bundle ends, not dropped');
  const C = adult();
  C.activeScene = card('lease_renew_1', 'Your lease is up for renewal');
  const rc = advanceQuietMonths(C);
  assert.equal(rc.stepsRun, 0, 'a time-critical card stops the bundle before time moves');
  assert.equal(rc.stopReason, 'scene');
}

/* ---- seeded lives: presses + answers (offer declines counted) <= 300 ---- */
function runLife(spec) {
  const S = createNewLifeState(spec); ensureExtendedState(S);
  let presses = 0, answers = 0, guard = 0;
  while (!S.gameOver && S.player.age < 105 && guard++ < 4000) {
    if (S.activeScene) {
      answers++;
      const before = S.activeScene;
      const r = resolveActiveSceneChoice(S, pickSceneChoiceIndex(S, S.activeScene, answers));
      if (!r.ok && S.activeScene === before) {
        let done = false;
        for (let i = 0; i < (before.choices || []).length; i++)
          if (resolveActiveSceneChoice(S, i).ok) { done = true; break; }
        assert.ok(done, 'scene is answerable: ' + before.title);
      }
    } else if (S.career?.market?.offer?.status === 'open') {
      answers++; declineHeadhunterOffer(S);
    } else { presses++; advanceQuietMonths(S); }
  }
  assert.ok(S.gameOver, spec.country + ' life reached death at ' + S.player.age);
  return { died: S.player.age, presses, answers, total: presses + answers };
}
const lives = [
  { country: 'egy', wealthClass: 'middle', birthYear: 1995, seed: 12345 },
  { country: 'usa', wealthClass: 'middle', birthYear: 1995, seed: 12345 },
  { country: 'sau', wealthClass: 'poor', birthYear: 1995, seed: 12345 },
].map(spec => ({ spec, ...runLife(spec) }));
for (const l of lives)
  assert.ok(l.total <= 300, `${l.spec.country} presses+answers ${l.presses}+${l.answers}=${l.total} <= 300 (died ${l.died})`);
console.log('weak2-c pacing: ' + lives.map(l => `${l.spec.country} d.${l.died} ${l.presses}+${l.answers}=${l.total}`).join('; '));
