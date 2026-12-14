/* Playtest sweep: six seeded lives - different countries, family
   tiers, genders and seeds - walked through every tab and subtab the
   game renders, failing when the copy leaks or reads wrong:
   - record ids in visible copy (snake_case tokens like
     emerging_pc_support reaching the page)
   - undefined, NaN, Infinity or [object in visible copy
   - singular counts with a plural word ("1 destinations", "1 items",
     "1 years", "1 bedrooms", "1 bathrooms", "1 months", "1 places",
     "1 cars", "1 flats", "1 pets", "1 homes")
   Shape from batch29/reapplied tests/batch29-playtest.test.js.
   Found on main 252f4fb5 and fixed, copy only:
   - Jobs (egy, ind lives): the employer's sector printed as the
     record id ("An emerging_pc_support employer",
     "An emerging_ai_automation employer") and spaced in the head
     ("emerging pc support"). sectorWords says it plain:
     "computer support", "AI automation".
   - People/circle (sau life): the parents-home list printed the
     home kind as "compound_apt". It now reads "Flat in a compound"
     (apartment/villa capitalised plain words).
   - Travel (bra life): a region group head said "1 destinations".
     The word now agrees with the count.
   No undefined/NaN/Infinity/[object and no other singular-count
   faults were found on any page of the six lives. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { sectorWords } from '../src/systems/npcCompanies.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderEducationTabHtml,
  renderWorkTabHtml, renderRealEstateTabHtml, renderFinanceTabHtml,
  renderLifestyleTabHtml, renderMedicalTabHtml, renderWorldTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<title[\s\S]*?<\/title>/g, ' ')
  .replace(/<select[\s\S]*?<\/select>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function play(country, birth, tier, seed, stopYear, gender) {
  const S = createNewLifeState({ country, birthYear: birth, seed, familyTier: tier, gender });
  ensureExtendedState(S); S.pacing = 'yearly';
  for (let i = 0; i < 100 && !S.gameOver && S.year < stopYear; i++) {
    if (S.activeScene) resolveActiveSceneChoice(S, i % 3);
    fastForwardTurns(S, 12);
  }
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

ok(sectorWords('emerging_pc_support') === 'computer support'
  && sectorWords('emerging_ai_automation') === 'AI automation'
  && sectorWords('legacy_mainframe') === 'mainframe'
  && sectorWords('') === 'business',
  'sector ids read plain, empty sector is business');

const lives = [
  ['egy', 1986, 'rich', 3, 2026, 'm'], ['usa', 1960, 'poor', 5, 2020, 'f'],
  ['gbr', 1975, 'middle', 9, 2026, 'm'], ['sau', 1990, 'middle', 4, 2026, 'f'],
  ['bra', 1955, 'ultra_rich', 10, 2010, 'm'], ['ind', 2000, 'poor', 13, 2026, 'f'],
];
const pages = S => [
  ['life', renderLifeTabHtml(S, {})],
  ['people/circle', renderPeopleTabHtml(S, { peopleSub: 'circle' })],
  ['people/marriage', renderPeopleTabHtml(S, { peopleSub: 'marriage' })],
  ['people/children', renderPeopleTabHtml(S, { peopleSub: 'children' })],
  ['education', renderEducationTabHtml(S, {})],
  ['work/jobs', renderWorkTabHtml(S, { workSub: 'jobs' })],
  ['work/ventures', renderWorkTabHtml(S, { workSub: 'ventures' })],
  ['work/gigs', renderWorkTabHtml(S, { workSub: 'gigs' })],
  ['realestate/myhome', renderRealEstateTabHtml(S, { reSub: 'myhome' })],
  ['realestate/compounds', renderRealEstateTabHtml(S, { reSub: 'compounds' })],
  ['realestate/lands', renderRealEstateTabHtml(S, { reSub: 'lands' })],
  ['realestate/develop', renderRealEstateTabHtml(S, { reSub: 'develop' })],
  ['finance/cashflow', renderFinanceTabHtml(S, { finSub: 'cashflow' })],
  ['finance/banks', renderFinanceTabHtml(S, { finSub: 'banks' })],
  ['finance/cards', renderFinanceTabHtml(S, { finSub: 'cards' })],
  ['finance/markets', renderFinanceTabHtml(S, { finSub: 'markets' })],
  ['lifestyle/cars', renderLifestyleTabHtml(S, { lifeSub: 'cars' })],
  ['lifestyle/travel', renderLifestyleTabHtml(S, { lifeSub: 'travel' })],
  ['lifestyle/shop', renderLifestyleTabHtml(S, { lifeSub: 'shop' })],
  ['lifestyle/appearance', renderLifestyleTabHtml(S, { lifeSub: 'appearance' })],
  ['lifestyle/pets', renderLifestyleTabHtml(S, { lifeSub: 'pets' })],
  ['medical', renderMedicalTabHtml(S)],
  ['world/passports', renderWorldTabHtml(S, { worldSub: 'passports' })],
  ['world/gulf', renderWorldTabHtml(S, { worldSub: 'gulf' })],
  ['world/global', renderWorldTabHtml(S, { worldSub: 'global' })],
  ['world/legal', renderWorldTabHtml(S, { worldSub: 'legal' })],
];
for (const [c, birth, tier, seed, stop, gender] of lives) {
  const S = play(c, birth, tier, seed, stop, gender);
  for (const [name, html] of pages(S)) {
    const txt = strip(html);
    assert.ok(!/\bundefined\b|\bNaN\b|Infinity|\[object/.test(txt),
      `${c} ${name} clean tokens: ${(txt.match(/\bundefined\b|\bNaN\b|Infinity|\[object/) || [])[0]}`);
    assert.ok(!/\b[a-z]+_[a-z_]+\b/.test(txt),
      `${c} ${name} no record ids: ${(txt.match(/\b[a-z]+_[a-z_]+\b/) || [])[0]}`);
    assert.ok(!/\b1 (destinations|items|years|bedrooms|bathrooms|months|places|cars|flats|pets|homes)\b/.test(txt),
      `${c} ${name} singular counts: ${(txt.match(/\b1 (destinations|items|years|bedrooms|bathrooms|months|places|cars|flats|pets|homes)\b/) || [])[0]}`);
  }
  ok(true, `${c} life (${tier}, ${gender}, seed ${seed}): every tab and subtab clean`);
}
console.log('sweep playtest: all ok');
