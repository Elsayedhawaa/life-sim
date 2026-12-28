/* THE JOURNAL CORPUS, shared by the three census shards.
   This module owns everything tests/journal-line-census.test.js and
   tests/w392-corpus-repeat-cap.test.js used to duplicate: the same twelve
   countries in the same order, the same two policies (fix and rnd), the same
   seeds, the same keyOf, the same LEDGER pattern,
   the same CAP, the same drain and the same turn loop. The two verdicts below
   are the two old files' verdicts: censusVerdict is the census (worst case
   per line across the lives it is given, offenders and near-cap count) and
   repeatVerdict is w392's flat list of lines over the cap. Because both
   verdicts read the same LEDGER pattern from here, the patterns cannot drift
   apart the way the census header used to warn about.

   Why it is a gate and not a report: a branch that changes which scenes fire
   changes how often every other line is reached, and the last two reds in
   this area arrived exactly that way - the deportation sentence surfaced
   under the adult-child work, the kin job line and the mother's car under
   the placeholder-kin work. A branch that can push a line to a fourth saying
   should go red in the same run that caused it.

   WHAT IS EXEMPT HERE, AND WHY (repeat audit, deploy 10). The lines in LEDGER
   fall into two kinds, and both are correct behaviour:
   1. Yearly records that print that year's real figures: the annual pay
      review, the yearly rent review, tuition. They look identical to this
      test only because it strips digits. Rent review fired 49 times in one
      lifelong renter's life and that is right: one record per year, each
      with that year's number. Nobody should "fix" these.
   2. Lines that are now stamped with the year they belong to, so a situation
      that recurs is a new record and not a repeat: tuition, friendship
      drift, a rival holding a promotion seat, a request still unanswered.
   Anything else that repeats more than three times in a life is a fault in
   the writing or in the mechanic. Do not add a pattern here to make a number
   go down: find where the line is written first.

   School fees are NOT on this list, deliberately. One record per school year
   is correct, and it is the year that makes it a new record, so the year
   stays in the key below: thirteen school years read as thirteen records,
   and a second charge in the same year still reads as a repeat. An exemption
   on "School fees: " would have hidden that second charge. */
import { createNewLifeState, ensureExtendedState } from '../../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../../src/core/gameLoop.js';

export const LEDGER = /^(Annual pay review at|Rent is reviewed yearly|Your parents paid another year of tuition|You and .* are drifting apart|.{1,30} has gone quiet|You called .* after about|You rang .* after about|After about # years|It has been about|Your landlord .{1,40} raised the rent on)/;
export const COUNTRIES = ['egy', 'usa', 'gbr', 'deu', 'ind', 'bra', 'jpn', 'fra', 'can', 'aus', 'tur', 'uae'];
export const POLICIES = ['fix', 'rnd'];
export const CAP = 3;

/* The twenty-four lives, in the same order the old files walked them:
   every fix life first, then every rnd life, countries in COUNTRIES order. */
export const PAIRS = POLICIES.flatMap((policy) => COUNTRIES.map((country, index) => ({ policy, country, index })));

/* The three shards: shard n takes every third pair, by position modulo 3.
   tests/journal-corpus-coverage.test.js proves these three lists are
   disjoint and together are the twenty-four pairs once each. */
export const SHARDS = [0, 1, 2].map((shard) => PAIRS.filter((_, position) => position % 3 === shard));

/* Choice policy: fix answers from the fixed clock sequence below,
   rnd from the scene-seeded hash; they walk different lives, but
   neither draws from a stream an extra scene can shift, and a shard
   boundary cannot change a life. */

/* A record's identity is not always its words with the digits taken out: a school fee is
   stamped with the school year it belongs to, and that year is what makes it a new record. */
export const keyOf = (t) => {
  const s = String(t || '');
  const year = (s.match(/\(school year (\d{4})\)/) || [])[1] || '';
  const body = s.replace(/[\d,.]+/g, '#').slice(0, 80);
  return year ? `${body} @${year}` : body;
};

/* Deterministic scene choice. The fix policy answers from a fixed
   sequence: the life's own clock (the turn) plus how many times THIS
   scene has been answered in this life. The rnd policy answers from
   a hash seeded by the life seed, the scene identity and that same
   per-scene count. Neither enters the iteration counter or the total
   scene count, so adding unrelated scenes cannot shift the choice
   made on a later scene the way g % n or a draw stream did; a scene
   that repeats still rotates via its own count. */
const sceneChoice = (seen, S, salt = '') => {
  const sc = S.activeScene, n = sc.choices?.length || 1;
  const id = `${sc.baseId || sc.key || sc.title || 'scene'}|${sc.speakerId || ''}`;
  const k = seen.get(id) || 0; seen.set(id, k + 1);
  if (salt !== 'rnd') return ((S.turn || 0) + k) % n;
  let h = 2166136261;
  for (const ch of `${S.seed}|${salt}|${id}|${k}`) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return (h >>> 0) % n;
};

/* Walk the given pairs exactly as the old files walked the corpus. Journal
   lines are drained after every turn (the journal itself is capped at 350,
   so reading it at the end would hide repeats). Returns the per-life line
   counts and the merged worst-case map across those lives. */
export function runPairs(pairs) {
  const counts = [];
  const worst = new Map();
  for (const pair of pairs) {
    const { policy: POL, country: c, index: i } = pair;
    const S = createNewLifeState({ seed: (POL === 'rnd' ? 9500 : 9000) + i, country: c, birthYear: 1990, gender: i % 2 ? 'f' : 'm' });
    ensureExtendedState(S); S.pacing = 'monthly';
    const per = new Map(); let lastId = null; const seenScenes = new Map();
    const drain = () => {
      const out = [];
      for (const e of S.journal) { if (e.id === lastId) break; out.push(e); }
      if (S.journal[0]) lastId = S.journal[0].id;
      for (const e of out) { const k = keyOf(e.text); per.set(k, (per.get(k) || 0) + 1); }
    };
    /* Drive to age 70, not an iteration cap: scenes eat iterations
       without advancing the month, so g < 900 silently truncated
       scene-heavy lives. Guard only stops a stuck life, loudly. */
    for (let g = 0; S.player.age < 70 && !S.gameOver; g++) {
      if (g > 20000) throw new Error(`${POL} ${c} harness stuck at age ${S.player.age}`);
      if (S.activeScene) { try { resolveActiveSceneChoice(S, sceneChoice(seenScenes, S, POL)) /* fix: clock sequence; rnd: scene-seeded hash; neither shifts when a scene is added */; } catch (e) { S.activeScene = null; } }
      else advanceSingleTurn(S);
      drain();
    }
    if (!S.gameOver && S.player.age < 70) throw new Error(`${POL} ${c} harness stopped at age ${S.player.age}, target 70`);
    counts.push({ policy: POL, country: c, index: i, per });
    for (const [k, n] of per) {
      const w = worst.get(k);
      if (!w || n > w.n) worst.set(k, { n, where: `${POL} ${c}` });
    }
  }
  return { counts, worst };
}

/* The census verdict: worst case per line across the given lives, the
   offenders outside the ledger over the cap, and how many lines sit at it. */
export function censusVerdict(counts) {
  const worst = new Map();
  for (const { policy: POL, country: c, per } of counts) {
    for (const [k, n] of per) {
      const w = worst.get(k);
      if (!w || n > w.n) worst.set(k, { n, where: `${POL} ${c}` });
    }
  }
  const offenders = [...worst.entries()].filter(([k, w]) => w.n > CAP && !LEDGER.test(k)).sort((a, b) => b[1].n - a[1].n);
  const near = [...worst.entries()].filter(([k, w]) => w.n === CAP && !LEDGER.test(k)).length;
  return { offenders, near, worst };
}

/* The w392 verdict: the flat list of lines that fired more than CAP times
   in one of the given lives, outside the ledger exemptions. */
export function repeatVerdict(counts) {
  const bad = [];
  for (const { policy: POL, country: c, per } of counts) {
    for (const [k, n] of per) if (n > CAP && !LEDGER.test(k)) bad.push(`${POL} ${c}: x${n} ${k}`);
  }
  return bad;
}
