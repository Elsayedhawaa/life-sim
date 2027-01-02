/* Batch35 slice B playtest: seeded lives across countries, eras and
   wealth, every tab/subtab read headless, plus the exact flows —
   building flats per-unit rent/sell/move, one demolish menu, sale
   about-range and offers, holiday guests net, insurance premium,
   accident and claim, staff per named home, furnish wear/repair/
   replace, old-save building split, parents one answer and trust in
   Finance, skip ahead stops at a real choice. Roots fixed:
   - A school name with its own brackets sat inside a second pair:
     "still at school (United Kingdom International School
     (IB/IGCSE))". The name follows a colon now.
   - The same fault on the military card: "free of service, excused
     (Only Son (Waheed Family Exemption))". A reason with brackets
     follows a colon; a plain reason keeps its brackets.
   - A driver hired from an empty flat's card in the building you
     live in was named as working at that empty flat, though a
     driver works where you live. Cook, driver and assistant name
     the flat you live in; a cleaner at an empty flat still names
     that flat.
   Left, named: parents-ask amounts carry no currency and the trust
   card repeats its fold-head fact in the body and prints what the
   parents hold exact beside the about figure — all three pinned by
   judge tests (parents-ask-respect-amount, batch12/28/31, v496);
   Rushed demolition on a one-month job costs and takes the same as
   Normal, only with more complaints (batch33 pin); "1 moments
   recorded" (v676 pin); a whole building can be listed for sale
   beside its flats. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { ensureBuildingUnits, migrateBuildingUnits, rentOutUnit, moveIntoUnit,
  listUnitForSale, setPropertyInsurance, recordHomeAccident,
  insuranceClaimBreakdown, insuranceClaimWords, fixDamage, holidayGuestsQuote,
  effectiveMonthlyRentNative, saleEstimate, saleRangeWords }
  from '../src/systems/propertyLandlord.js';
import { furnishPropertyRoom, roomItemsOf, roomItemCondition, roomItemOptions,
  buyRoomItem, repairRoomItem, hireHouseholdStaff }
  from '../src/systems/completeLifeSystems.js';
import { askParentsHousehold } from '../src/systems/familyFortune.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderEducationTabHtml,
  renderWorkTabHtml, renderRealEstateTabHtml, renderFinanceTabHtml,
  renderLifestyleTabHtml, renderWorldTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
/* Deterministic scene choice, seeded by the scene itself: a hash of
   the life seed, the scene identity and how many times THIS scene
   has been answered in this life. Neither the iteration counter nor
   the total scene count enters it, so adding unrelated scenes cannot
   shift the choice made on a later scene the way i % 3 did; a scene
   that repeats, or whose first answer is unavailable, still rotates
   through its choices via its own count, so a many-choice card
   cannot cycle on one answer forever. */
const sceneChoice = (seen, S) => {
  const sc = S.activeScene, n = sc.choices?.length || 1;
  const id = `${sc.baseId || sc.key || sc.title || 'scene'}|${sc.speakerId || ''}`;
  const k = seen.get(id) || 0; seen.set(id, k + 1);
  let h = 2166136261;
  for (const ch of `${S.seed}|${id}|${k}`) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return (h >>> 0) % n;
};
const strip = h => String(h).replace(/<title[\s\S]*?<\/title>/g, ' ')
  .replace(/<select[\s\S]*?<\/select>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const life = (country, year, age, cash = 50000000, tier = 'rich') => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 9, familyTier: tier });
  ensureExtendedState(S);
  S.year = year; S.month = 3; S.pacing = 'monthly';
  S.player.age = age; S.age = age; S.money.cash = cash;
  S.activeScene = null; S.sceneQueue = [];
  return S;
};
function building(country, year, spec, shape, name, city, area, plot, floors, val) {
  const S = life(country, year, 40, val * 5);
  const b = { id: 'b1', name, shape, country, city, areaM2: area,
    footprintM2: Math.round(area / floors), plotM2: plot, floors, bedrooms: 3, bathrooms: 2,
    finishing: 'standard', nativeValue: val, valueInPlayerMoney: val, valueYear: year,
    conditionPct: 88, canLive: true, rentedOut: false, landlord: null, salePending: null,
    spec, shops: spec?.shops || 0 };
  S.housing.properties = [b];
  if (spec) ensureBuildingUnits(S, b); else migrateBuildingUnits(S);
  return { S, b };
}
const BLOCK = { typeId: 'apartment_building', floors: 2, flatsPerFloor: 2,
  bedrooms: 2, bathrooms: 1, shops: 0 };

/* No brackets inside brackets: school name and exemption reason. */
{
  const S = life('gbr', 1993, 8, 0, 'middle');
  S.education.schoolName = 'United Kingdom International School (IB/IGCSE)';
  const txt = strip(renderLifeTabHtml(S, {}));
  ok(txt.includes('You are still at school: United Kingdom International School (IB/IGCSE).')
    && !txt.includes('(IB/IGCSE))'),
    'school name follows a colon, no brackets inside brackets');
  const M = life('egy', 2025, 24, 100000, 'middle');
  M.legal.military = { ...M.legal.military, applicable: true, status: 'exempt',
    exemptionReason: 'Only Son (Waheed Family Exemption)', travelPermitted: true, monthsRemaining: 0 };
  const edu = strip(renderEducationTabHtml(M, {}));
  ok(edu.includes('free of service, excused: Only Son (Waheed Family Exemption)')
    && !edu.includes('Exemption))'),
    'exemption reason with brackets follows a colon');
  M.legal.military.exemptionReason = 'born before the service law';
  ok(strip(renderEducationTabHtml(M, {}))
    .includes('free of service, excused (born before the service law)'),
    'a plain reason keeps its brackets');
}

/* Staff name the home they work at. */
{
  const { S, b } = building('egy', 2026, BLOCK, 'apartment', 'My building', 'Cairo', 600, 300, 2, 20000000);
  const [lived, empty] = b.units;
  moveIntoUnit(S, lived.id);
  const driver = hireHouseholdStaff(S, ['driver'], empty.id);
  ok(driver.ok && driver.msg.includes(`at ${lived.unitLabel}, My building`)
    && !driver.msg.includes(empty.unitLabel),
    'driver hired from an empty flat names the flat you live in: ' + driver.msg);
  const cleaner = hireHouseholdStaff(S, ['cleaner'], empty.id);
  ok(cleaner.ok && cleaner.msg.includes(`at ${empty.unitLabel}, My building`),
    'cleaner at an empty flat still names that flat: ' + cleaner.msg);
  ok(hireHouseholdStaff(S, ['driver'], lived.id).msg === 'Already hired for that home.',
    'one set of staff for the building, no second driver');
}

/* Exact flows: flats, demolish, sale, holiday, insurance, furnish. */
{
  const { S, b } = building('gbr', 2026, { ...BLOCK, flatsPerFloor: 1 },
    'apartment', 'My building', 'London', 200, 150, 2, 1000000);
  const [flat, flat2] = b.units;
  moveIntoUnit(S, flat.id);
  const rent = rentOutUnit(S, flat2.id);
  ok(rent.ok && /listed for a tenant at about [\d,]+ GBP a month/.test(rent.msg),
    'per-unit rent is about-money: ' + rent.msg.split('.')[0]);
  const est = saleEstimate(S, flat);
  ok(/^about [\d,.]+[KM]? GBP to [\d,.]+[KM]? GBP$/.test(saleRangeWords(S, est)),
    'sale range about-money, never an exact pound: ' + saleRangeWords(S, est));
  const listed = listUnitForSale(S, flat2.id);
  ok(!listed.ok || /asking about [\d,]+ GBP/.test(listed.msg),
    'listing words are about-money or a plain refusal');
  const html = renderRealEstateTabHtml(S, { reSub: 'myhome' });
  ok((html.match(/demolish-menu/g) || []).length === 1, 'one demolish menu for the building');
  const longRent = effectiveMonthlyRentNative(S, { ...flat, tenantMode: 'long_term' });
  const bare = holidayGuestsQuote(S, flat, longRent);
  for (const room of ['living', 'bedroom', 'kitchen']) furnishPropertyRoom(S, flat.id, room, 'modern');
  const done = holidayGuestsQuote(S, flat, longRent);
  ok(done.netNative > bare.netNative && /net about [\d,.]+[KM]? GBP\/month/.test(done.line),
    `holiday net rises furnished, about-money: ${bare.netNative} to ${done.netNative}`);
  const cover = setPropertyInsurance(S, flat.id, 'basic');
  ok(cover.ok && /Basic cover on .*: [\d,]+ GBP a month\. It pays 70%/.test(cover.msg),
    'insurance premium named exact, as a real charge: ' + cover.msg);
  recordHomeAccident(S, flat, 'burst_pipe');
  const d = flat.landlord.damage[0];
  const share = insuranceClaimBreakdown(S, flat, d).yourShareLocal;
  ok(insuranceClaimWords(S, flat, d).includes('insurance pays')
    && share < d.costLocal, 'claim words promise the insurer share');
  const cash0 = S.money.cash;
  const fixed = fixDamage(S, flat.id, d.id, 'full');
  ok(fixed.ok && Math.round(cash0 - S.money.cash) === share,
    'claim pays: charged the promised share, no more');
  const sofa = roomItemsOf(flat, 'living').sofa;
  S.year += 12;
  ok(roomItemCondition(S, sofa) <= 40, 'twelve years on, the sofa is worn');
  const rep = repairRoomItem(S, flat.id, 'living', 'sofa');
  ok(rep.ok && roomItemCondition(S, roomItemsOf(flat, 'living').sofa) >= 60,
    'repair brings the worn sofa back: ' + rep.msg);
  const opt = roomItemOptions(S, 'living', 'sofa')[0];
  const cash1 = S.money.cash;
  const bought = buyRoomItem(S, flat.id, 'living', 'living', 'sofa', opt.item.id);
  ok(bought.ok && bought.msg.startsWith('Replaced')
    && Math.round(cash1 - S.money.cash) === bought.priceLocal - bought.oldBack,
    'replace charges the new price less the old one sold');
}

/* Old-save split, parents one answer, trust in Finance, skip. */
{
  const old = building('egy', 2026, null, 'apartment',
    'Custom-Built Building of flats (Cairo)', 'Cairo', 150, 150, 3, 10000000);
  ok(old.b.units.length === 6 && old.b.units.every(u => u.bathrooms === 1),
    'old-save block splits into flats, counts from size, singular bath');
  const S = life('egy', 2026, 30, 100000, 'middle');
  const first = askParentsHousehold(S, null, { amountLocal: 5000 });
  const second = askParentsHousehold(S, null, { amountLocal: 5000 });
  ok(first.ok && second.alreadyDecided
    && second.msg.includes('Asking the other one does not change it'),
    'parents give one answer a month, mother or father');
  const fin = strip(renderFinanceTabHtml(S, { finSub: 'banks' }));
  const ppl = strip(renderPeopleTabHtml(S, { peopleSub: 'circle' }));
  ok(fin.includes("Parents' money") && fin.includes('trust fund')
    && !/trust fund/i.test(ppl), 'trust reads in Finance, not People');
  const skip = life('egy', 2026, 40, 100000, 'middle');
  skip.pacing = 'yearly';
  const r = fastForwardTurns(skip, 12);
  ok(r.pausedForScene && skip.activeScene && (skip.activeScene.choices || []).length >= 2,
    'skip ahead stops at the first real choice');
}

/* Sweep: seeded lives, every tab clean, none of the batch35 faults. */
{
  const lives = [['egy', 1960, 'poor', 301, 'f'], ['usa', 1965, 'rich', 303, 'm'],
    ['gbr', 1985, 'ultra_rich', 304, 'f'], ['sau', 1990, 'middle', 306, 'm'],
    ['uae', 1995, 'middle', 313, 'f', 2] /* seeded life had two older siblings */, ['egy', 2000, 'ultra_rich', 319, 'm']];
  const pages = S => [
    ['life', () => renderLifeTabHtml(S, {})],
    ['circle', () => renderPeopleTabHtml(S, { peopleSub: 'circle' })],
    ['marriage', () => renderPeopleTabHtml(S, { peopleSub: 'marriage' })],
    ['children', () => renderPeopleTabHtml(S, { peopleSub: 'children' })],
    ['edu', () => renderEducationTabHtml(S, {})],
    ['jobs', () => renderWorkTabHtml(S, { workSub: 'jobs' })],
    ['ventures', () => renderWorkTabHtml(S, { workSub: 'ventures' })],
    ['gigs', () => renderWorkTabHtml(S, { workSub: 'gigs' })],
    ['myhome', () => renderRealEstateTabHtml(S, { reSub: 'myhome' })],
    ['compounds', () => renderRealEstateTabHtml(S, { reSub: 'compounds' })],
    ['lands', () => renderRealEstateTabHtml(S, { reSub: 'lands' })],
    ['develop', () => renderRealEstateTabHtml(S, { reSub: 'develop' })],
    ['cashflow', () => renderFinanceTabHtml(S, { finSub: 'cashflow' })],
    ['banks', () => renderFinanceTabHtml(S, { finSub: 'banks' })],
    ['cards', () => renderFinanceTabHtml(S, { finSub: 'cards' })],
    ['markets', () => renderFinanceTabHtml(S, { finSub: 'markets' })],
    ['cars', () => renderLifestyleTabHtml(S, { lifeSub: 'cars' })],
    ['appearance', () => renderLifestyleTabHtml(S, { lifeSub: 'appearance' })],
    ['shop', () => renderLifestyleTabHtml(S, { lifeSub: 'shop' })],
    ['pets', () => renderLifestyleTabHtml(S, { lifeSub: 'pets' })],
    ['travel', () => renderLifestyleTabHtml(S, { lifeSub: 'travel' })],
    ['medical', () => renderLifestyleTabHtml(S, { lifeSub: 'medical' })],
    ['legal', () => renderLifestyleTabHtml(S, { lifeSub: 'legal' })],
    ['passports', () => renderWorldTabHtml(S, { worldSub: 'passports' })],
    ['gulf', () => renderWorldTabHtml(S, { worldSub: 'gulf' })],
    ['global', () => renderWorldTabHtml(S, { worldSub: 'global' })],
  ];
  for (const [c, birth, tier, seed, g, siblingCount] of lives) {
    const S = createNewLifeState({ country: c, birthYear: birth, seed, familyTier: tier, gender: g, siblingCount });
    ensureExtendedState(S); S.pacing = 'yearly';
    const seenScenes = new Map();
    for (const st of [birth + 8, birth + 25, 2026]) {
      /* Target year, not an iteration cap (scenes eat iterations). */
      for (let i = 0; !S.gameOver && S.year < st; i++) {
        if (i > 10000) throw new Error(`play harness stuck before ${st}: year ${S.year}`);
        if (S.activeScene) resolveActiveSceneChoice(S, sceneChoice(seenScenes, S));
        fastForwardTurns(S, 12);
      }
      if (!S.gameOver && S.year < st) throw new Error(`play harness stopped at ${S.year}, target ${st}`);
      const scene = S.activeScene, queue = S.sceneQueue;
      S.activeScene = null; S.sceneQueue = [];
      for (const [name, fn] of pages(S)) {
        const txt = strip(fn());
        assert.ok(!/\bundefined\b|\bNaN\b|Infinity|\[object/.test(txt), `${c} ${name} clean tokens`);
        /* weak37-on-main repin 2027-01-02: the singular-count guard
           gains a decimal guard. Weak37-A renders the home-retrofit
           payback on myhome ("takes about 8.1 years to come back"),
           and \b1 years matched the ".1" of a correct decimal. A
           whole "1 years" still fails; homeRetrofit now also prints
           "1 year" when the payback is exactly one. */
        assert.ok(!/\)\)|(?<![\d.])1 (months|years|bathrooms|bedrooms|rooms|days|guests|flats|homes|items|times|nights)\b/.test(txt),
          `${c} ${name} no nested brackets, singular counts`);
      }
      S.activeScene = scene; S.sceneQueue = queue;
      if (S.gameOver) break;
    }
  }
  ok(true, 'six seeded lives: every tab clean, no batch35 faults');
}
console.log('batch35 playtest: all ok');
