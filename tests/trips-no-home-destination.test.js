/* Trip home: offered only when living away from home country.
   The catalogue 'home' row hardcodes country 'egy'; its real destination
   is S.homeCountry via vacationFor(). The old test pinned a views.js guard
   comparing that catalogue country to S.country, which refused e.g. a
   German-born player living in Egypt the trip home to Germany. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(k) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { tripOnOffer } = await import('../src/systems/completeLifeSystems.js');
const { ALL_VACATIONS } = await import('../src/data/megaCareerEduMedical.js');
const { renderLifestyleTabHtml } = await import('../src/ui/views.js');

const homeRow = ALL_VACATIONS.find(v => v.id === 'home');
assert.ok(homeRow, 'catalogue home row exists');
function life(home, living) {
  const S = createNewLifeState({ seed: 777, country: home, birthYear: 1996, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.homeCountry = home; S.country = living;
  S.year = 2026; S.month = 1; S.player.age = 30; S.money.cash = 1000000;
  S.player.religion = 'christian';
  return S;
}
const cases = [
  ['egy', 'egy', false],
  ['egy', 'deu', true],
  ['deu', 'egy', true],
  ['sau', 'egy', true],
];
for (const [home, living, offered] of cases) {
  const S = life(home, living);
  assert.equal(tripOnOffer(S, homeRow), offered, `born ${home}, living ${living}: trip home ${offered ? 'offered' : 'refused'}`);
  if (offered && living === 'egy') {
    const html = renderLifestyleTabHtml(S, { lifeSub: 'travel', vacQuery: 'visit family' });
    assert.ok(html.includes('data-id="home"'), `born ${home}, living ${living}: home row reaches rendered travel list`);
    assert.ok(html.includes('Visit Family (Home)'), `born ${home}, living ${living}: home row name rendered`);
  }
}
console.log('trips home destination OK: egy/egy refused, egy/deu, deu/egy, sau/egy offered and rendered');
