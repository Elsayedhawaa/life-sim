// w436 - v421: the Finance cards tab and its heading name BNPL only once the player's
// country has buy-now-pay-later (BNPL_PROVIDERS availableFrom). Table-driven over every country.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderFinanceTabHtml, bnplExists } from '../src/ui/views.js';
import { BNPL_PROVIDERS } from '../src/data/megaCarsAndShop.js';
let checked = 0;
for (const [c, p] of Object.entries(BNPL_PROVIDERS)) {
  const country = c === 'default' ? 'usa' : c;
  for (const [year, expect] of [[p.availableFrom - 1, false], [p.availableFrom, true], [1978, p.availableFrom <= 1978]]) {
    const S = createNewLifeState({ seed: 4, country, birthYear: 1960, gender: 'm' }); ensureExtendedState(S);
    S.year = year; S.player.age = 30; S.bnplPlans = [];
    const prov = BNPL_PROVIDERS[country] || BNPL_PROVIDERS.default;
    if (c === 'default' && country !== 'usa') continue;
    const hasNow = year >= (prov.availableFrom || 0);
    assert.equal(bnplExists(S), hasNow, `${country} ${year}`);
    const tab = renderFinanceTabHtml(S, {}), cards = renderFinanceTabHtml(S, { finSub: 'cards' });
    assert.equal(/Credit Cards &amp; BNPL|Credit Cards & BNPL/.test(tab), hasNow, `${country} ${year}: tab label`);
    assert.ok(/Credit Cards/.test(tab), `${country} ${year}: tab still says Credit Cards`);
    assert.equal(/BNPL/.test(cards.replace(/Credit Cards &amp; BNPL/g, '')), hasNow, `${country} ${year}: BNPL word on the cards page`);
    checked++;
  }
}
/* a save that already holds a split plan keeps the wording */
const S = createNewLifeState({ seed: 4, country: 'egy', birthYear: 1960, gender: 'm' }); ensureExtendedState(S);
S.year = 2010; S.bnplPlans = [{ label: 'x', monthlyPay: 1, monthsLeft: 2 }];
assert.ok(bnplExists(S));
console.log('w436 ok -', checked, 'country-year cases');
