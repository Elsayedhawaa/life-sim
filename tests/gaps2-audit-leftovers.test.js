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

/* Trips: with no unpaid leave, total cash is the travel cost already named. */
{
  const html = renderLifestyleTabHtml(S, { lifeSub: 'travel' });
  const txt = strip(html);
  ok(txt.includes('Travel cost:'), 'trip rows still name the travel cost');
  ok(!txt.includes('Total cash'), 'no row repeats that cost as total cash when nothing is added');
  ok(!/\d+ travel days · \d+ left this month/.test(txt),
    'trip rows do not repeat the days the destination name already carries');
  ok(txt.includes('travel days left this month'), 'days left this month still said once per row');
}
console.log('gaps2 audit leftovers ok');
