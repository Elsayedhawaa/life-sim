// v731 (play tester, on the pin): two of the seven US retail options lose money forever, Electronics & Trading Shop and
// Salon, and a player picking one walks into a business that cannot work with nothing on the card saying so. The month is
// the truth and it stays on the card; what was missing is one plain sentence for a brief whose month is negative, and only
// for those. The option is not hidden and no profit is faked.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { listAllBusinessVentures } from '../src/systems/businessEngine.js';
import { renderStartScreen } from '../src/ui/businessScreens.js';

const S = createNewLifeState({ country: 'usa', seed: 7 });
ensureExtendedState(S); S.year = 2026; S.month = 1; S.player.age = 30; S.money.cash = 1e9;
const ventures = listAllBusinessVentures(S);
assert.ok(ventures.length > 10, 'the start screen has its ventures');
const html = renderStartScreen(S, ventures, {});
const cards = html.split('<button class="bd-start').slice(1).map(seg => ({
  name: (seg.match(/bd-start-name">([^<]*)/) || [])[1],
  note: /Loses money as it opens/.test(seg),
  negative: /<small>−[^<]*first month<\/small>/.test(seg),
  month: (seg.match(/<small>(−[^<]*) first month<\/small>/) || [])[1] || null,
}));
assert.ok(cards.length > 10, 'every card renders');
/* one sentence for every card whose month is negative, and for no other */
for (const c of cards) assert.equal(c.note, c.negative, `${c.name}: the sentence follows the month, not the card (month ${c.month})`);
const losers = cards.filter(c => c.negative);
assert.ok(losers.length >= 2, 'the fixture holds briefs that lose money: ' + losers.map(c => c.name).join(', '));
const electronics = cards.find(c => /Electronics/.test(c.name));
assert.ok(electronics && electronics.note, 'the electronics brief says so plainly');
/* v792 - THE BRIEF NAMED HERE MOVED BECAUSE ITS MONTH MOVED, AND THE NEW MONTH IS THE TRUE ONE. This line used to name the
   plain Retail shop, which read +1,896 a month while v788's cap did not yet reach the estimate: that figure was the lifts
   riding on takings the crew could not serve. The brief opens the trade's default 250 m2 unit; its floor ceiling is 132,750
   a month (531 USD/m2/month, from the sourced 6,372 USD/m2/year) and the five heads it opens with serve 26,285, limit
   'service'. Capped, its month is -17,947, so it carries the sentence now and belongs with the losers rather than here.
   The job of this line is to prove one brief without the sentence exists, so it names Car wash / detailing, which does the
   work (+19,249 a month on the same fixture). Line 23 above still asserts the relationship for every card. */
const working = cards.find(c => /^Car wash \/ detailing$/.test(c.name));
assert.ok(working && !working.note, 'the brief that does work does not carry it: ' + (working && working.month));
/* it is a sentence on the card, not a hidden option: every venture is still offered */
assert.equal(cards.length, ventures.length, 'no option was taken off the list to avoid the sentence');
console.log('ok v731 negative brief says so');
