import { readHisSave } from './helpers/hisSave.mjs';
/* The job market printed "OPEN TO YOU" and "PAY PRICED AT 1998" on every card, and could print a section heading with nothing under it.
   Open is the normal state and prints nothing; a card that is not open still says why. His May 1998 save. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const raw = readHisSave(process.env.WL_SAVE || '/downloads/his-working-copy-localstorage-2026-12-04-3fd9b475.json');
const store = new Map([['world_life_2_save_v1', raw.world_life_2_save_v1]]);
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const { renderWorkTabHtml } = await import('../src/ui/views.js');
const S = loadGameFromStorage();
const html = renderWorkTabHtml(S, { workSub: 'jobs' });
const cards = html.split('class="job-card"').slice(1);
assert.ok(cards.length >= 10, 'the market lists jobs: ' + cards.length);
assert.ok(!/Open to you/i.test(html), 'no "Open to you" chip on an open card');
assert.ok(!/PAY PRICED AT/.test(html), 'no "Pay priced at <year>" line');
const heads = ['WHAT YOU DO', 'REQUIREMENTS', 'BENEFITS'];
for (const c of cards) {
  const t = c.replace(/<[^>]+>/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
  t.forEach((l, i) => { if (heads.includes(l)) assert.ok(i + 1 < t.length && !heads.includes(t[i + 1]), `a heading with nothing under it: ${l} then ${t[i + 1]}`); });
}
/* a card that is not open still says so */
/* one age row, not two that both say "You are 27" */
for (const c of cards) { const ages = (c.match(/>You are \d+\.?</g) || []); assert.ok(ages.length <= 1, 'the age is said once in the requirements: ' + ages.join(' ')); }
/* "Show all" lists the roles he cannot take yet: those keep their chip, because that is the only state worth saying */
const all = renderWorkTabHtml(S, { workSub: 'jobs', jobShowAll: true }).split('class="job-card"').slice(1);
const chipped = all.filter(c => />(Not yet|Blocked)</.test(c));
assert.ok(all.length > cards.length && chipped.length >= 1, `show-all keeps the chip on a closed role (${all.length} cards, ${chipped.length} chipped)`);
assert.ok(!all.some(c => />Open to you</i.test(c)), 'and still no open chip');
console.log(`v223 S13: ${cards.length} cards, no open chip, no pay-year line, ${chipped.length} closed cards keep their chip - OK`);
