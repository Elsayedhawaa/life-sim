/* fold28-29: finance page and Life page folds only, carried from
   batch28-menus, batch28-playtest-audit, batch29-menus, batch29-playtest.
   Cars/education/people/jobs/visas assertions stay on their branches. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { renderLifeTabHtml, renderFinanceTabHtml } from '../src/ui/views.js';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<select[\s\S]*?<\/select>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function visibleHtml(h) {
  const tokens = h.split(/(<details\b[^>]*>|<\/details>|<summary\b[^>]*>|<\/summary>)/g);
  let out = ''; const stack = [];
  const hidden = () => stack.some(d => !d.open && !d.inSummary);
  for (const t of tokens) {
    if (/^<details/.test(t)) { const open = /\sopen[\s>]/.test(t); if (!hidden()) out += t; stack.push({ open, inSummary: false }); }
    else if (t === '</details>') { stack.pop(); if (!hidden()) out += t; }
    else if (/^<summary/.test(t)) { if (stack.length) stack[stack.length - 1].inSummary = true; if (!hidden()) out += t; }
    else if (t === '</summary>') { if (!hidden()) out += t; if (stack.length) stack[stack.length - 1].inSummary = false; }
    else if (!hidden()) out += t;
  }
  return out;
}
const visibleWords = h => strip(visibleHtml(h)).trim().split(' ').filter(Boolean).length;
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
function play(country, birth, tier, seed, stopYear) {
  const S = createNewLifeState({ country, birthYear: birth, seed, familyTier: tier, gender: seed % 2 ? 'f' : 'm' });
  ensureExtendedState(S); S.pacing = 'yearly';
  const seenScenes = new Map();
  /* Drive to the target year: scenes consume iterations without
     advancing the year, so an iteration cap silently compares
     different ages as content grows. The guard only stops a
     genuinely stuck life, and failing it is a failure. */
  for (let i = 0; !S.gameOver && S.year < stopYear; i++) {
    if (i > 10000) throw new Error(`play harness stuck before ${stopYear}: year ${S.year}`);
    if (S.activeScene) resolveActiveSceneChoice(S, sceneChoice(seenScenes, S));
    fastForwardTurns(S, 12);
  }
  if (!S.gameOver && S.year < stopYear) throw new Error(`play harness stopped at ${S.year}, target ${stopYear}`);
  S.activeScene = null; S.sceneQueue = [];
  return S;
}
const panelCount = (h, p) => (h.match(new RegExp(`data-panel="${p}"`, 'g')) || []).length;
function uniquePanels(h, label) {
  const names = [...h.matchAll(/data-panel="([^"]+)"/g)].map(m => m[1]);
  const dupes = names.filter((n, i) => names.indexOf(n) !== i);
  ok(dupes.length === 0, `${label}: every data-panel unique (${names.length} panels${dupes.length ? ', dupes ' + dupes : ''})`);
}

/* Child Life: 30-entry journal folds, search reopens, Next fits age. */
{
  const S = play('egy', 2013, 'middle', 13, 2025);
  const html = renderLifeTabHtml(S, {});
  ok(/<details class="journal-fold" data-panel="life-journal"><summary>Open your journal<\/summary>/.test(html),
    'a 30-entry journal folds shut');
  ok(visibleWords(html) < 350,
    `child Life tab opens short: ${visibleWords(html)} visible words (was about 1,211)`);
  ok(strip(html).includes('moments recorded') && strip(html).includes('Born in Egypt'),
    'journal count and entries still on the page inside the fold');
  const searched = renderLifeTabHtml(S, { journalQuery: 'Born' });
  ok(/<details class="journal-fold" data-panel="life-journal" open>/.test(searched), 'a search still opens the journal');
  uniquePanels(html, 'child Life');
}
{
  const S = play('egy', 2015, 'middle', 11, 2026);
  const vis = strip(visibleHtml(renderLifeTabHtml(S, {})));
  ok(S.player.age === 11 && vis.includes('Next: Keep learning at school')
    && !vis.includes('Take your secondary exams'),
    'an 11-year-old is told to keep learning, not take secondary exams');
}

/* Finance: parents, banks, loans and cards fold; choices stay open. */
{
  const S = play('egy', 1986, 'rich', 3, 2026);
  const banks = renderFinanceTabHtml(S, { finSub: 'banks' });
  const cashflow = renderFinanceTabHtml(S, { finSub: 'cashflow' });
  const cards = renderFinanceTabHtml(S, { finSub: 'cards' });
  for (const [html, panel] of [[banks, 'fin-loans'], [banks, 'fin-parents'],
    [cashflow, 'fin-parents'], [cards, 'fin-card-list']]) {
    ok(panelCount(html, panel) === 1, `${panel} appears exactly once`);
  }
  ok(visibleWords(banks) < 250 && visibleWords(cashflow) < 320 && visibleWords(cards) < 90,
    `finance opens short: banks ${visibleWords(banks)}, cashflow ${visibleWords(cashflow)}, cards ${visibleWords(cards)}`);
  const bvis = strip(visibleHtml(banks)), btxt = strip(banks);
  /* Exact head shape for this seeded life driven to its target
     year 2026 (age 39; father died 2019, mother alive), answering
     scenes by the scene-seeded choice above: parents hold about
     6.67M, trust fund paid out in full. No alternation: a regression
     to another shape must fail here. The old 90-iteration cap stopped
     this life in 2021, and i % 3 then moved its choices whenever a
     batch added scenes; both pinned accidents, not this life. */
  ok(bvis.includes("Parents' money Rich · parents hold about 6.67M EGP · trust fund paid out in full")
    && /Personal loans \(3 sizes\) [\d.]+% a year · paid back over 36 months/.test(bvis),
    'fold heads carry the fact: parents, trust state, loan sizes');
  ok(btxt.includes('Your parents hold (the family cash fund, split between them) 6,665,823 EGP' /* weak37-on-main repin 2027-01-02: 6,522,180 -> 6,665,823 measured, same seeded life driven to 2026 (age 39). Cause: weak37-C schoolConductYear (src/systems/schoolYouth.js, called from tickSchoolYouthYearly on the yearly childhood turn) gives this life one detention in 1999 at 13 - hashPct('player:conduct:1999') under its risk - and standingMove -1 with happiness -1 shifts the school/career trajectory from there (car Hyundai Elantra XD -> Mitsubishi Lancer CS in fold-pages, 24 -> 32 people kept). Bisected by slice on the landed tree: disabling the A household-admin, B credit-enforcement or D death-admin tick leaves 6,665,823; disabling tickSchoolYouthYearly, or schoolConductYear alone inside it, restores exactly 6,522,180 and the Hyundai. No draw stream is consumed: the conduct roll is hash-seeded by person and year. */ /* weak33b-on-main repin 2026-12-31: 6,522,512 -> 6,522,180 measured, same seeded life driven to 2026 (age 39). Cause: the personSeq stand-in write-back in src/systems/careerMarket.js - after a stand-in person is created it now writes S.personSeq back, where before every stand-in person reissued the same p_ id and overwrote the last one in S.people. The life holds 332 EGP less because it now keeps every person it creates instead of overwriting them. Bisected on 258de6e4 by reverting each changed src file to 2235d64d one at a time: careerMarket.js restores exactly 6,522,512, no other file moves it. */ /* weak30-on-main repin 2026-12-30: 6,522,337 -> 6,522,512 measured, same seeded life driven to 2026 (age 39); bisected by slice: weak30-A/B/C unchanged at 6,522,337, weak30-D moves it (tickTenureAfterSettlement in economyEngine settleHouseholdMonthRows: late building-charge fees/noise/review journal in the shared Sidi Gaber flat shift this life) */ /* weak27-on-main repin 2026-12-29: 6,522,512 -> 6,522,337 measured, weak27-D preventive-health in this life (bisected: A/B/C unchanged at 6,522,512, D moves it) */ /* weak26-on-main repin 2026-12-29: 6,521,623 -> 6,522,512 measured, weak26-C consumer recovery in this life (bisected: A/B unchanged, C moves it) */),
    'inside the fold, the parents holding is named exactly');
  ok(btxt.includes('Your trust fund has paid out in full.'),
    'inside the fold, the paid-out trust is named exactly');
  ok(btxt.includes('Recent gifts and help') && /Large .*personal loan/.test(btxt),
    'gift history and loan cards still inside the folds');
  ok(/Family net worth \(the company, the cash fund and the rest of the estate\) [\d,]+ EGP/.test(btxt)
    && /Your net worth \(as in the header\) [\d,]+ EGP/.test(btxt),
    'net worth rows keep full book figures inside the fold');
  const ctxt = strip(cards), cvis = strip(visibleHtml(cards));
  ok(/Credit cards you can apply for \(\d+\)/.test(cvis) && ctxt.includes('REQ SCORE'),
    'card count on the head, every card still inside the fold');
  uniquePanels(banks, 'banks'); uniquePanels(cashflow, 'cashflow'); uniquePanels(cards, 'cards');
}

/* Adult Life: charts, shelf and cast fold, heads carry facts. */
{
  const S = play('egy', 1986, 'rich', 3, 2026);
  const html = renderLifeTabHtml(S, {});
  const vis = strip(visibleHtml(html)), txt = strip(html);
  for (const panel of ['life-by-age', 'life-so-far', 'life-world']) {
    ok(panelCount(html, panel) === 1, `${panel} appears exactly once`);
  }
  ok(/Your life by age \(\d+ to \d+\).*Worth about .* now/.test(vis),
    'life charts fold, age span and net worth about today on the head');
  ok(/Your life so far .*chapter \d+ of \d+/.test(vis), 'chapter on the shelf head');
  ok(/Your world.*\d+ in your life/.test(vis), 'cast folds with its count on the head');
  ok(!vis.includes('Age along the bottom') && txt.includes('Age along the bottom'),
    'chart rows inside the fold, still on the page');
  /* weak30-on-main repin 2026-12-30: 534 measured, ceilings 525/520
     -> 541/536 (same +7/+2 offsets over measured, never equality).
     No weak30 card lands on the Life tab; the words move because the
     life does (bisected by slice at the same target year 2026, age
     39: weak30-A/B/C leave this life at 518 words, weak30-D's
     tickTenureAfterSettlement late-fee/noise/review entries in the
     shared flat shift it), so the visible state lines are longer.
     weak27-on-main repin 2026-12-29: 518 measured, ceilings 505/500
     -> 525/520, same mechanism. */
  ok(visibleWords(html) < 575 /* weak32-on-weak31 repin 2026-12-30: 568 measured, ceilings 541/536 -> 575/570 same +7/+2 offsets, life trajectory moved by weak32 ticks, no weak32 card on Life tab */,
    `adult Life opens short: ${visibleWords(html)} visible words (ceiling just above the 568 measured for this seeded life driven to 2026 under the scene-seeded choice, so a real addition trips it and a one-word copy fix does not; the old < 470 ceiling was measured on the i % 3 life)`);
  ok(visibleWords(html) < 570, 'adult Life under the menus check too');
  uniquePanels(html, 'adult Life');
}
console.log('fold28-29 finance+life ok');
