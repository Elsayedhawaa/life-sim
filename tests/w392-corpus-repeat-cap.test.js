// v388: corpus run. Journal lines are drained after every turn (the journal itself is capped at 350,
// so reading it at the end would hide repeats). Two policies: first-choice and random choices.
// No journal string may fire more than 3 times in one life, except the yearly ledger lines that
// carry that year's real figures or a named person (pay review, rent review, tuition, promotion
// answers, relationship drift) which occur at most once per year.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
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
/* School fees are NOT on this list, deliberately. One record per school year is correct, and it
   is the year that makes it a new record, so the year stays in the key below: thirteen school
   years read as thirteen records, and a second charge in the same year still reads as a repeat.
   An exemption on "School fees: " would have hidden that second charge. */
const LEDGER = /^(Annual pay review at|Rent is reviewed yearly|Your parents paid another year of tuition|You and .* are drifting apart|.{1,30} has gone quiet|You called .* after about|You rang .* after about|After about # years|It has been about|Your landlord .{1,40} raised the rent on)/;
const C = ['egy', 'usa', 'gbr', 'deu', 'ind', 'bra', 'jpn', 'fra', 'can', 'aus', 'tur', 'uae'];
let rs = 12345; const rnd = () => { rs = (rs * 1103515245 + 12345) & 0x7fffffff; return rs / 0x7fffffff; };
const bad = [];
for (const POL of ['fix', 'rnd']) C.forEach((c, i) => {
  const S = createNewLifeState({ seed: (POL === 'rnd' ? 9500 : 9000) + i, country: c, birthYear: 1990, gender: i % 2 ? 'f' : 'm' }); ensureExtendedState(S); S.pacing = 'monthly';
  const per = new Map(); let lastId = null;
  /* A record's identity is not always its words with the digits taken out: a school fee is
   stamped with the school year it belongs to, and that year is what makes it a new record. */
const keyOf = (t) => {
  const s = String(t || '');
  const year = (s.match(/\(school year (\d{4})\)/) || [])[1] || '';
  const body = s.replace(/[\d,.]+/g, '#').slice(0, 80);
  return year ? `${body} @${year}` : body;
};
const drain = () => { const out = []; for (const e of S.journal) { if (e.id === lastId) break; out.push(e); } if (S.journal[0]) lastId = S.journal[0].id; for (const e of out) { const k = keyOf(e.text); per.set(k, (per.get(k) || 0) + 1); } };
  for (let g = 0; g < 900 && S.player.age < 70 && !S.gameOver; g++) {
    if (S.activeScene) { try { resolveActiveSceneChoice(S, POL === 'rnd' ? Math.floor(rnd() * (S.activeScene.choices?.length || 1)) : (i % 3 ? 0 : (g % 2))); } catch (e) { S.activeScene = null; } } else advanceSingleTurn(S);
    drain();
  }
  for (const [k, n] of per) if (n > 3 && !LEDGER.test(k)) bad.push(`${POL} ${c}: x${n} ${k}`);
});
assert.equal(bad.length, 0, 'journal lines fired more than 3 times in a life:\n' + bad.join('\n'));
console.log('w392 ok');
