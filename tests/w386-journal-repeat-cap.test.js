// v386: over ten full played lives, no journal line repeats more than 3 times in one life,
// except the named yearly ledger lines below (one line per year, each carries that year's
// real figures: pay review, annual review). Design call, disclosed: those are yearly records.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
// Also exempt: per-person relationship drift lines (one person, years apart, three rotating wordings: a 4th repeat can occur).
/* Opening pass, deploy 9: the childhood changes moved the RNG stream, which surfaced two more
   wordings of the same two exempt kinds — a yearly pay-review record and a per-person
   relationship line years apart. Same exemption, wider wording; nothing new is allowed to repeat. */
/* WHAT IS EXEMPT HERE, AND WHY (repeat audit, deploy 10). The lines in LEDGER
   fall into two kinds, and both are correct behaviour:
   1. Yearly records that print that year's real figures: the annual pay review,
      the yearly rent review, tuition. They look identical to this test only
      because it strips digits. Rent review fired 49 times in one lifelong
      renter's life and that is right: one record per year, each with that
      year's number. Nobody should "fix" these.
   2. Lines that are now stamped with the year they belong to, so a situation
      that recurs is a new record and not a repeat: tuition, friendship drift,
      a rival holding a promotion seat, a request still unanswered.
   Anything else that repeats more than three times in a life is a fault in the
   writing or in the mechanic. Do not add a pattern here to make a number go
   down: find where the line is written first. */
const LEDGER = /^(Annual pay review at|.{1,40} asked for a pay review|Your parents paid another year of tuition|At your review you asked|After about # years of silence|.{1,30} has gone quiet|You and .{1,40} are drifting apart|Rent is reviewed yearly|You (called|rang) .{1,40} after about)/;
/* A YEARLY RECORD THAT PRINTS ITS OWN YEAR IS NOT A REPEAT. settleSchoolFee writes one
   school-fee line per school year (v719: one charge, one record), and the line carries the
   school year and that year's fee, so one childhood fills thirteen of them and every one is
   a different record. Stripping the digits made all thirteen a single key, which is why this
   file read them as spam. The writer is right and the counting was wrong: the fee line is
   the same kind of record as the tuition line already exempt above. It is counted by its
   school year rather than exempted outright, so two fee lines for the SAME school year are
   still a fault and still reported. */
const SCHOOL_FEE_YEAR = /^School fees: .*\(school year (\d+)\)/;
function repeatsOf(journal) {
  const per = new Map();
  for (const e of journal || []) {
    const raw = String(e.text || e.msg || e.line || '');
    const feeYear = (raw.match(SCHOOL_FEE_YEAR) || [])[1];
    /* the school year goes at the FRONT of the key, where slicing cannot drop it */
    const key = (feeYear ? `[school year ${feeYear}] ` : '') + raw.replace(/[\d,.]+/g, '#').slice(0, 90);
    per.set(key, (per.get(key) || 0) + 1);
  }
  return [...per].filter(([k, n]) => n > 3 && !LEDGER.test(k));
}
/* The cap still bites, checked on a journal built to trip it: four fee lines for one school
   year are a repeat, four for four school years are four records. */
const feeLine = y => ({ text: `School fees: 100 EGP for A School (school year ${y}), paid from your family's savings.` });
assert.equal(repeatsOf([2001, 2001, 2001, 2001].map(feeLine)).length, 1, 'the cap still catches one school year charged four times');
assert.equal(repeatsOf([2001, 2002, 2003, 2004].map(feeLine)).length, 0, 'and four school years are four records, not a repeat');
/* Deterministic scene choice, seeded by the scene itself: a hash of
   the life seed, the scene identity and how many times THIS scene
   has been answered in this life. Neither the iteration counter nor
   the total scene count enters it, so adding unrelated scenes cannot
   shift the choice made on a later scene the way i % 3 did; a scene
   that repeats, or whose first answer is unavailable, still rotates
   through its choices via its own count, so a many-choice card
   cannot cycle on one answer forever. */
const sceneChoice = (seen, S) => {
  const sc = S.activeScene, n = sc.choices?.length || 1;
  const id = `${sc.baseId || sc.key || sc.title || 'scene'}|${sc.speakerId || ''}`;
  const k = seen.get(id) || 0; seen.set(id, k + 1);
  let h = 2166136261;
  for (const ch of `${S.seed}|${id}|${k}`) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return (h >>> 0) % n;
};
const bad = [];
['egy','usa','gbr','deu','ind','bra','jpn','fra','can','aus'].forEach((c, i) => {
  const S = createNewLifeState({ seed: 7000 + i, country: c, birthYear: 1990, gender: i % 2 ? 'f' : 'm' }); ensureExtendedState(S); S.pacing = 'monthly'; const seenScenes = new Map();
  /* Drive to age 70, not an iteration cap (GBR stopped at 26 under
     g < 900); choice is scene-seeded, not the iteration counter. */
  for (let g = 0; S.player.age < 70 && !S.gameOver; g++) { if (g > 20000) throw new Error(`${c} harness stuck at age ${S.player.age}`); if (S.activeScene) resolveActiveSceneChoice(S, sceneChoice(seenScenes, S)); else advanceSingleTurn(S); }
  if (!S.gameOver && S.player.age < 70) throw new Error(`${c} harness stopped at age ${S.player.age}, target 70`);
  for (const [k, n] of repeatsOf(S.journal)) bad.push(`${c}: x${n} ${k}`);
});
assert.equal(bad.length, 0, 'repeated journal lines:\n' + bad.join('\n'));
console.log('w386 ok');
