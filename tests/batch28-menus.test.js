/* Batch28 slice C logic/simple/menus/long text: seeded lives played
   headless across countries, eras and wealth (6 lives, every tab and
   subtab rendered in the lived-in state), read for long straight pages,
   hard words, doubled text and exact money that is not a real charge.
   Roots found and fixed:
   - A child's Life tab printed the whole journal straight (30 entries,
     about 1,211 visible words) because a journal of 40 or fewer stayed
     open. Only 8 or fewer stays open; a search still opens it (265).
   - People printed a pending ask twice: once in a card at the top and
     again on the person's own card, which already starts open when they
     wait on an answer. The top copy goes; the ask and its buttons stay
     on the card, once. The portrait wall repeated every name and role
     the cards print, so the frames fold (no count on the head: the list
     heading owns the count, v223). Bond and last-seen stay inside.
   - Parents' money printed its whole table, trust terms and gift
     history straight on two Finance pages (about 180 words before the
     statement or the banks). It folds with wealth class and trust state
     on the head. Family net worth is an estimate and now reads "about";
     your own net worth keeps its full book figure (batch18 pin) and
     balances/gifts already paid stay exact.
   - Who is hiring printed every listing straight (22 rows). The list
     folds with the count on the head; a search opens it. Personal loans
     printed 3 sizes plus a staff loan straight: they fold with rate and
     term on the head, active loans stay open above. Tourist/business
     visas and the work-abroad country grid fold the same way, with the
     expired-passport line and any common lock said once, outside, in
     plain words.
   - Car cover choices printed every tier straight under the current
     cover; they fold, current cover on the head, the compulsory-cover
     sentence stays open. An adult's school file and reviews printed
     straight years after leaving; they fold once school is behind him
     and stay open while he is in school.
   - Plain words: "eligible-local cap model", "legacy contract",
     "on trial period at work" (a fees award), "After your first degree
     student", and a purposeless clinical-coverage sentence are gone.
   Left, named: chart hover titles and map dots are not visible text;
   the shop/travel first shelf and first region stay open (catalogue
   pins), the owned-home plan labels and first furnish room (batch27),
   exact prices the player pays on the tap (loans, visa fees, cover
   tiers, job pay inside the folds), and "Entry index" in the engine's
   own course label (w-b1 pin). */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderEducationTabHtml,
  renderWorkTabHtml, renderFinanceTabHtml, renderLifestyleTabHtml,
  renderWorldTabHtml } from '../src/ui/views.js';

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
function play(country, birth, tier, seed, stopYear) {
  const S = createNewLifeState({ country, birthYear: birth, seed, familyTier: tier, gender: seed % 2 ? 'f' : 'm' });
  ensureExtendedState(S); S.pacing = 'yearly';
  for (let i = 0; i < 90 && !S.gameOver && S.year < stopYear; i++) {
    if (S.activeScene) resolveActiveSceneChoice(S, i % 3);
    fastForwardTurns(S, 12);
  }
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* Child: journal folds, page opens short, entries stay inside. */
{
  const S = play('egy', 2013, 'middle', 13, 2025);
  const html = renderLifeTabHtml(S, {});
  ok(html.includes('<details class="journal-fold"><summary>Open your journal</summary>'),
    'a 30-entry journal folds shut');
  ok(visibleWords(html) < 350,
    `child Life tab opens short: ${visibleWords(html)} visible words (was about 1,211)`);
  ok(strip(html).includes('moments recorded') && strip(html).includes('Born in Egypt'),
    'journal count and entries still on the page inside the fold');
  const searched = renderLifeTabHtml(S, { journalQuery: 'Born' });
  ok(searched.includes('<details class="journal-fold" open>'), 'a search still opens the journal');
}

/* People: ask once, portrait wall folds. */
{
  const S = play('deu', 1995, 'middle', 19, 2025);
  const html = renderPeopleTabHtml(S, { peopleSub: 'circle' });
  const asks = (strip(html).match(/Could you help me with something\?/g) || []).length;
  const pending = Object.values(S.people).filter(p => p && p.alive && p.role !== 'spouse' && p.mind?.pending).length;
  ok(pending >= 1 && asks === pending,
    `each pending ask prints once, on the person's card: ${asks} asks for ${pending} pending`);
  ok(html.includes('data-panel="portrait-wall"') && strip(html).includes('Bond:'),
    'portrait wall is a tap card, bond lines stay inside');
  ok(visibleWords(html) < 470,
    `people page opens shorter: ${visibleWords(html)} visible words (was about 554)`);
}

/* Parents' money folds; family net worth reads about, own stays full. */
{
  const S = play('egy', 1986, 'rich', 3, 2026);
  for (const sub of ['cashflow', 'banks']) {
    const html = renderFinanceTabHtml(S, { finSub: sub });
    const vis = strip(visibleHtml(html)), txt = strip(html);
    ok(html.includes('data-panel="fin-parents"') && vis.includes("Parents' money")
      && vis.includes('trust fund paid out'),
      `${sub}: parents' money head carries class and trust state`);
    ok(!vis.includes('Recent gifts and help') && txt.includes('Recent gifts and help'),
      `${sub}: gift history inside the fold, still on the page`);
    ok(/Family net worth \(the company, the cash fund and the rest of the estate\) about /.test(txt),
      `${sub}: family net worth is an estimate, reads about`);
    ok(/Your net worth \(as in the header\) [\d,]+ EGP/.test(txt),
      `${sub}: own net worth keeps its full book figure`);
  }
  const banks = renderFinanceTabHtml(S, { finSub: 'banks' });
  ok(banks.includes('data-panel="fin-loans"')
    && strip(visibleHtml(banks)).includes('Personal loans (3 sizes)')
    && strip(banks).includes('Large personal loan'),
    'loan sizes fold with rate on the head, cards stay inside');
  ok(visibleWords(banks) < 260,
    `banks page opens shorter: ${visibleWords(banks)} visible words (was about 442)`);
}

/* Jobs, visas, work abroad and car cover fold with counts on heads. */
{
  const S = play('gbr', 1990, 'poor', 5, 2025);
  const jobs = renderWorkTabHtml(S, { workSub: 'jobs' });
  ok(jobs.includes('data-panel="jobs-hiring"')
    && /See the \d+ jobs listed/.test(strip(visibleHtml(jobs)))
    && strip(jobs).includes('Customer Advisor'),
    'hiring list folds with its count, listings stay inside');
  ok(visibleWords(jobs) < 380,
    `jobs page opens shorter: ${visibleWords(jobs)} visible words (was about 518)`);
  const searched = renderWorkTabHtml(S, { workSub: 'jobs', jobQuery: 'Designer' });
  ok(/data-panel="jobs-hiring" open/.test(searched), 'a job search opens the list');

  const egy = play('egy', 1986, 'rich', 3, 2026);
  const pass = renderWorldTabHtml(egy, { worldSub: 'passports' });
  ok(pass.includes('data-panel="tourist-visas"')
    && strip(visibleHtml(pass)).includes('Your passport is expired')
    && strip(pass).includes('Embassy fee'),
    'visa list folds, expired line plain and outside, fees stay inside');
  const global = renderWorldTabHtml(egy, { worldSub: 'global' });
  ok(global.includes('data-panel="work-abroad"')
    && /See the \d+ countries/.test(strip(visibleHtml(global)))
    && strip(global).includes('stay for good after'),
    'work-abroad grid folds with its count, countries stay inside');
  const cars = renderLifestyleTabHtml(egy, { lifeSub: 'cars' });
  ok(cars.includes('data-panel="car-cover-choices"')
    && strip(visibleHtml(cars)).includes('Change your cover')
    && strip(cars).includes('Comprehensive + add-ons'),
    'car cover choices fold, tiers stay inside');
}

/* Education: past school file folds, plain words, in-school stays open. */
{
  const S = play('egy', 1986, 'rich', 3, 2026);
  const html = renderEducationTabHtml(S, {});
  ok(html.includes('data-panel="edu-school-file"')
    && strip(visibleHtml(html)).includes('Your school file')
    && strip(html).includes('School reviews'),
    'finished school file and reviews fold, still on the page');
  ok(visibleWords(html) < 240,
    `adult education page opens shorter: ${visibleWords(html)} visible words (was about 314)`);
  const child = play('egy', 2013, 'middle', 13, 2025);
  const childHtml = renderEducationTabHtml(child, {});
  ok(!childHtml.includes('data-panel="edu-school-file"')
    && strip(visibleHtml(childHtml)).includes('School file'),
    'a child in school keeps the file open');
  for (const hard of ['eligible-local cap model', 'legacy contract',
    'on trial period at work', 'After your first degree student',
    'Clinical coverage is limited']) {
    ok(!strip(html).includes(hard) && !strip(childHtml).includes(hard),
      `hard words gone: ${hard}`);
  }
}
console.log('batch28 menus ok');
