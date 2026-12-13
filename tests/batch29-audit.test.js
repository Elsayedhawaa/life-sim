/* Batch29 slice B audit logic/simple: seeded lives played headless
   (Egypt rich to 39, plus the same life read on Travel, Education,
   Courts and Markets), read for long straight pages, hard words,
   doubled names, singular counts and sentences that fight the record.
   Roots found and fixed:
   - The Life page opened at about 479 visible words at 39 (571 at 49,
     647 at 44 in other lives): four history charts printed straight
     under the stakes. History is not a decision, so "Your life by age"
     folds with the ages and worth-about-now on the head; every chart
     stays inside. Stakes, numbers and the cast stay open.
   - Travel said "1 destinations": a region of 21 split 20 + 1. The
     split balances now (19 + 2, still inside the 20 cap the catalogue
     pin holds), and the head word is singular-aware besides. "Hajj
     Unfulfilled", and "calendar days spent travelling are limited each
     month". Singular now, and plain: not done yet, so many days a month.
   - Education printed "Language exams" and "Professional licences"
     twice each, a heading over a fold with the same name. The heading
     goes; the note moves inside the fold, count stays on the head.
     A degree with no association read a hard list of eight fields with
     "professional syndicate"; it now says so in one plain line.
   - Courts: "a breach you can prove" is plain now (the pinned first
     sentence stands). Markets: the fold head ended "in one" and now
     finishes, "in one market".
   - A home's yearly line said "Egypt house prices rose 0.0% in 2026"
     beside a value up 14.1%: the reason read the market cycle while
     the value rides housePriceFactor. The reason now reads the series
     the value moved on; a flat year says flat. No figure changes.
     Deeper gap left for a ruling: Egypt's value rides the CPI proxy
     in housePriceFactor while its market label rides the cycle
     (era-c1 pin), so the card's real-change line can still disagree
     with the worth beside it.
   Left, named: the shop "New this year" shelf stays open
   (catalogue-grouping pin), Gulf PASSPORT EXPIRED on every route
   (w425 pin), "No dispute is on file." (c36/w424 pins), the medical
   "no cover, a serious illness" warning (doctors-cover pin), the
   owned-home plan and first furnish room (plan/furnish pins), baby
   chance in the readiness chain while single (batch28 pin), and
   nav-pill-beside-heading neighbours (Pets, Children). */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { tickAssetsAnnually } from '../src/systems/economyEngine.js';
import { setPropertyValueLocal } from '../src/systems/propertyValue.js';
import { renderLifeTabHtml, renderEducationTabHtml, renderFinanceTabHtml,
  renderLifestyleTabHtml, renderWorldTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<title>[\s\S]*?<\/title>/g, ' ')
  .replace(/<select[\s\S]*?<\/select>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/\s+/g, ' ');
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
function play(country, birth, tier, seed, stopYear) {
  const S = createNewLifeState({ country, birthYear: birth, seed, familyTier: tier, gender: seed % 2 ? 'f' : 'm' });
  ensureExtendedState(S); S.pacing = 'yearly';
  for (let i = 0; i < 400 && !S.gameOver && S.year < stopYear; i++) {
    if (S.activeScene) resolveActiveSceneChoice(S, i % 3);
    fastForwardTurns(S, 12);
  }
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

const S = play('egy', 1986, 'rich', 3, 2026);

/* Life: history charts fold, head carries ages and worth about now. */
{
  const html = renderLifeTabHtml(S, {});
  const vis = strip(visibleHtml(html)), txt = strip(html);
  ok(html.includes('data-panel="life-by-age"')
    && /Your life by age \(18 to 39\) Worth about [\d.]+M EGP now/.test(vis),
    'life-by-age is a tap card, ages and worth about now on the head');
  ok(txt.includes('Age along the bottom, one point a year.')
    && txt.includes('Family & friends') && txt.includes('Net worth'),
    'every chart stays on the page inside the fold');
  ok(vis.includes('What Is At Stake Right Now') && vis.includes('Your numbers'),
    'stakes and numbers stay open, they are the decision');
  ok(visibleWords(html) < 440,
    `life page opens shorter: ${visibleWords(html)} visible words (was about 479)`);
}

/* Travel: singular count, plain words. */
{
  const html = renderLifestyleTabHtml(S, { lifeSub: 'travel' });
  const vis = strip(visibleHtml(html));
  ok(/Middle East and North Africa · 19 destinations/.test(vis)
    && /Middle East and North Africa, more places · 2 destinations/.test(vis)
    && !/\b1 destinations\b/.test(vis),
    'a region of 21 splits 19 + 2, never a one-place section');
  ok(vis.includes('Hajj not done yet · Umrah: 0') && !vis.includes('Unfulfilled'),
    'Hajj not done yet, plain');
  ok(vis.includes('111 destinations · you can only travel so many days a month'),
    'travel days limit said plain, whole sentence');
}

/* Education: each fold name once, association lock plain. */
{
  const html = renderEducationTabHtml(S, {});
  const vis = strip(visibleHtml(html)), txt = strip(html);
  ok((vis.match(/Language exams/g) || []).length === 1
    && (vis.match(/Professional licences/g) || []).length === 1,
    'language exams and licences each named once on the open page');
  ok(/Language exams 5 exams/.test(vis) && /Professional licences 12 licences/.test(vis)
    && txt.includes('For visas, study and work abroad.')
    && txt.includes('A licence is for the country named. It does not let you work everywhere.'),
    'counts stay on the heads, notes stay inside the folds');
  ok(vis.includes('Your degree has no professional association to join.')
    && !txt.includes('professional syndicate'),
    'no-association line plain, hard list gone');
}

/* Courts and Markets: plain, finished sentences. */
{
  const legal = strip(visibleHtml(renderWorldTabHtml(S, { worldSub: 'legal' })));
  ok(legal.includes('No dispute is on file. A case shows here when someone broke a deal and you can prove the loss.'),
    'courts sentence whole and plain, pinned first half stands');
  const markets = strip(visibleHtml(renderFinanceTabHtml(S, { finSub: 'markets' })));
  ok(/Markets you can invest in \(\d+\) Invest [\d,]+ EGP in one market/.test(markets),
    'markets head finishes its sentence: in one market');
}

/* A flat house-price year never reads "rose 0.0%". */
{
  const T = createNewLifeState({ country: 'egy', seed: 782, birthYear: 1972 });
  ensureExtendedState(T);
  T.year = 2025; T.player.age = 53;
  T.housing.properties = [{ id: 'Flat', name: 'Flat', country: 'egy', nativeValue: 10000000, valueYear: 2020, valueInPlayerMoney: 0, rentable: false, tenantRent: 0 }];
  setPropertyValueLocal(T, T.housing.properties[0]);
  T.year = 2026; T.journal = [];
  tickAssetsAnnually(T);
  const line = T.journal.find(e => /is now worth/.test(e.text));
  ok(line && /Egypt house prices rose 14\.1% in 2026/.test(line.text)
    && !/rose 0\.0%|fell 0\.0%/.test(line.text),
    `reason agrees with the move it explains: ${line ? line.text : 'no line'}`);
}
console.log('batch29 audit ok');
