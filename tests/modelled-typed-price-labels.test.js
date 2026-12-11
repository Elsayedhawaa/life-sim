import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderEducationTabHtml, renderLifestyleTabHtml } from '../src/ui/views.js';
import { ANCHOR_REGISTER, anchorEntry, anchorRegisterCounts } from '../src/data/anchorRegister.js';

/* ITEM 7, SECOND SLICE: the typed-dollar prices (convertCurrency(<typed USD>, 'usa', ...))
   are on the anchor register with their true label, and the cards quoting the
   association/postgrad and tailor fees say modelled beside the price. The Saudi
   Premium Residency fees and the UAE Golden Visa capital threshold are the two
   figures a named source publishes, so those two register as sourced; the UAE
   application fee does not, and stays invented until a ruling replaces it.
   No figure moves. */

const counts = anchorRegisterCounts();
assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), ANCHOR_REGISTER.length, 'register counts add up');
for (const id of ['typed-price:passport-visa-permit-fees', 'typed-price:migration-lawyer-relocation',
  'typed-price:flights-and-trips', 'typed-price:car-monthly-upkeep', 'typed-price:education-fees',
  'typed-price:tailor-fitting', 'typed-price:uae-golden-fee']) {
  assert.equal(anchorEntry(id)?.label, 'invented', `${id} registers as invented, not dressed as data`);
}
assert.equal(anchorEntry('saudi-premium-residency-fees')?.label, 'sourced', 'Saudi Premium Residency fees are sourced');
assert.match(anchorEntry('saudi-premium-residency-fees').source, /Premium Residency Center/, 'and the source is named');
assert.equal(anchorEntry('uae-golden-capital')?.label, 'sourced', 'UAE Golden Visa capital is sourced');
assert.match(anchorEntry('uae-golden-capital').source, /ICP/, 'and the source is named');

const S = createNewLifeState({ country: 'egy', seed: 4 });
ensureExtendedState(S);
S.year = 2026; S.player.age = 30; S.money.cash = 500000;
S.education.degrees = [{ label: 'BSc' }];
const edu = renderEducationTabHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.match(edu, /Join professional association/, 'the association price is on the card');
assert.match(edu, /association and tuition fees above are modelled, not sourced/, 'and the card labels those fees modelled');

const looks = renderLifestyleTabHtml(S, { lifeSub: 'appearance' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.match(looks, /Tailor fitting: .*\(modelled fee\)/, 'the tailor fitting is labelled a modelled fee');
console.log('Modelled typed prices: seven invented groups and two sourced Gulf figures on the register, association/postgrad and tailor cards label their fees modelled');
