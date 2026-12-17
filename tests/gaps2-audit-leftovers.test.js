/* gaps2 audit leftovers: Looks says the current choice once, the portrait
   wall and the visa lists fold, and a trip row does not repeat its price. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLifestyleTabHtml, renderPeopleTabHtml, renderWorldTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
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
const visible = h => strip(visibleHtml(h));

const S = createNewLifeState({ country: 'egy', birthYear: 1986, seed: 3, familyTier: 'rich', gender: 'm' });
ensureExtendedState(S);
S.year = 2026; S.month = 6; S.player.age = 40; S.age = 40;
S.money.cash = 5000000; S.player.religion = 'christian';
S.career.employed = false; S.career.job = null;
S.player.appearance = { ...(S.player.appearance || {}),
  haircut: { styleId: 'classic_trim', label: 'Classic Trim', year: 2026 },
  outfit: { styleId: 'power', label: 'Business Power Suit', year: 2026 } };

/* Looks: the card head names the current cut and outfit once. */
{
  const html = renderLifestyleTabHtml(S, { lifeSub: 'appearance' });
  const txt = strip(html);
  ok(txt.includes('Current: Classic Trim (2026)'), 'haircut head names the current cut and its year');
  ok(txt.includes('Wearing: Business Power Suit (2026)'), 'clothes head names the outfit worn and its year');
  ok(!txt.includes('✓ Current cut') && !txt.includes('✓ Wearing now'),
    'the rows do not repeat the current choice the head already names');
  ok(!html.includes('<p class="muted ui-mb-2"></p>'), 'no empty paragraph on the Looks page');
}

/* People: the portrait wall folds behind its count, frames still inside. */
{
  const html = renderPeopleTabHtml(S, { peopleSub: 'circle' });
  const vis = visible(html), txt = strip(html);
  ok((html.match(/data-panel="people-portraits"/g) || []).length === 1, 'portrait wall fold appears exactly once');
  ok(!/data-panel="people-portraits" open/.test(html), 'portrait wall opens folded');
  ok(/Portraits \d+ people · tap to open/.test(vis), 'portrait fold head carries its count');
  ok(txt.includes('Bond:') && !vis.includes('Bond:'), 'bond frames are inside the fold, not repeated on the open page');
}

/* Visas: Gulf ways in and work-abroad countries fold like tourist visas. */
{
  const gulf = renderWorldTabHtml(S, { worldSub: 'gulf' });
  ok((gulf.match(/data-panel="gulf-visas"/g) || []).length === 1, 'gulf visas fold appears exactly once');
  ok(visible(gulf).includes('See the 6 ways in'), 'gulf fold head counts the ways in');
  ok(strip(gulf).includes('Direct Multinational Headhunt')
    && !visible(gulf).includes('Direct Multinational Headhunt'),
    'gulf channels are inside the fold, still on the page');
  const global = renderWorldTabHtml(S, { worldSub: 'global' });
  ok((global.match(/data-panel="work-abroad-visas"/g) || []).length === 1, 'work-abroad fold appears exactly once');
  ok(visible(global).includes('See the 10 countries'), 'work-abroad fold head counts the countries');
  ok(strip(global).includes('stay for good after') && !visible(global).includes('stay for good after'),
    'country buttons are inside the fold, still on the page');
}

/* Trips (category-first): region cards only, zero destination rows
   until a region is chosen; then the chosen region pages its rows.
   With no unpaid leave, total cash is the travel cost already named. */
{
  const html = renderLifestyleTabHtml(S, { lifeSub: 'travel' });
  const txt = strip(html);
  ok((html.match(/Travel cost:/g) || []).length === 0
    && txt.includes('Where to go 111 destinations · calendar days spent travelling are limited each month Choose a region, or search, to see destinations. At home 15 destinations Middle East and North Africa 21 destinations Europe 31 destinations'),
    'trips category-first: region cards only, zero destination rows initially');
  ok(!txt.includes('Total cash') && !txt.includes('travel days left this month'),
    'no trip row wording before a region is chosen');
  const chosen = renderLifestyleTabHtml(S, { lifeSub: 'travel', vacRegion: 'europe', vacPage: 0, vacQuery: '' });
  const chosenTxt = strip(chosen);
  ok((chosen.match(/Travel cost:/g) || []).length === 12
    && chosenTxt.includes('Showing 1–12 of 31 destinations · page 1 of 3')
    && chosenTxt.includes('Giethoorn & Weerribben Canals (3 days) Travel cost: 43,547 EGP 30 travel days left this month'),
    'chosen region pages 12 trip rows naming the travel cost');
  ok(!chosenTxt.includes('Total cash'), 'no row repeats that cost as total cash when nothing is added');
  ok(!/\d+ travel days · \d+ left this month/.test(chosenTxt),
    'trip rows do not repeat the days the destination name already carries');
  ok((chosenTxt.match(/travel days left this month/g) || []).length === 12,
    'days left this month still said once per row');
}
console.log('gaps2 audit leftovers ok');
