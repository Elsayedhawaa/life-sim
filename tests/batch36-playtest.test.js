/* Batch36 playtest: seeded lives (egy/usa/gbr/sau/uae/deu/can/tur,
   poor to ultra-rich, 1960-2010 births) read on every tab/subtab at
   several ages, plus the exact flows — building flats rent/sell/move,
   one demolish menu, sale about-range and asking, holiday guests net,
   insurance premium/accident/claim, staff per named home, furnish
   wear/repair/replace, parents one answer and trust in Finance, skip
   ahead stops at a real choice. Roots fixed:
   - Legacy staff roles (butler/Household Manager, nanny) skipped every
     home check: a Household Manager could be hired into a tenant's
     flat for 2,730 GBP a month, where a cook was refused. The home
     checks (rented, shop, office) now apply to every role.
   - An estate of nothing printed empty brackets: "the estate is
     0 TRY ()." The parts brackets print only when there are parts.
   - An empty job board printed a fold head over nothing: "See the
     0 jobs listed / tap to open", under "0 you can apply for today".
     Zero reads "None you can apply for today", a search with no hits
     says so, and no empty fold prints.
   - A one-year loan journalled "442 USD/mo for 1 years"; the same
     missing singular sat in the business-loan, construction-loan,
     shop-let and instalment writers. All read "1 year".
   - Plain words: "Tutoring: None this year" and "Smarts 54/100 adjust
     growth"; "0 years of work" on the work-abroad lock and the current
     job card, and "Requires 2+ years... You have 0" on the Gulf lock.
   Left, named: /mo, /yr, h/wk and PAY / MO abbreviations (pinned by
   batch14/16/18/20 and p4 tests); parents-ask amounts carry no
   currency and the trust fold repeats its head in the body (judge
   pins, batch35); "1 moments recorded" (v676 pin); a whole building
   can be listed for sale beside its flats; heir shares print percents
   of a zero estate. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { ensureBuildingUnits, migrateBuildingUnits, rentOutUnit, moveIntoUnit,
  listUnitForSale, setPropertyInsurance, recordHomeAccident,
  insuranceClaimBreakdown, insuranceClaimWords, fixDamage, holidayGuestsQuote,
  effectiveMonthlyRentNative, saleEstimate, saleRangeWords }
  from '../src/systems/propertyLandlord.js';
import { furnishPropertyRoom, roomItemsOf, roomItemCondition, roomItemOptions,
  buyRoomItem, repairRoomItem, hireHouseholdStaff, householdStaffEligible }
  from '../src/systems/completeLifeSystems.js';
import { askParentsHousehold } from '../src/systems/familyFortune.js';
import { schoolGrowthCauseRows } from '../src/systems/careerEducationEngine.js';
import { skilledVisaLock } from '../src/systems/visaMigrationEngine.js';
import { takePersonalLoan } from '../src/systems/economyEngine.js';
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
function building(country = 'gbr', year = 2026) {
  const S = life(country, year, 40, 5000000);
  const b = { id: 'b1', name: 'My building', shape: 'apartment', country,
    city: country === 'gbr' ? 'London' : 'Cairo', areaM2: 400, footprintM2: 200,
    plotM2: 300, floors: 2, bedrooms: 2, bathrooms: 1, finishing: 'standard',
    nativeValue: 1000000, valueInPlayerMoney: 1000000, valueYear: year,
    conditionPct: 88, canLive: true, rentedOut: false, landlord: null,
    salePending: null, shops: 0,
    spec: { typeId: 'apartment_building', floors: 2, flatsPerFloor: 2,
      bedrooms: 2, bathrooms: 1, shops: 0 } };
  S.housing.properties = [b];
  ensureBuildingUnits(S, b);
  return { S, b };
}

/* Staff: every role, legacy included, respects the home. */
{
  const { S, b } = building();
  const [lived, let_] = b.units;
  moveIntoUnit(S, lived.id);
  ok(!rentOutUnit(S, lived.id).ok, 'the flat you live in cannot be let under you');
  ok(!listUnitForSale(S, lived.id).ok, 'the flat you live in cannot be sold under you');
  const rent = rentOutUnit(S, let_.id);
  ok(rent.ok && /listed for a tenant at about [\d,]+ GBP a month/.test(rent.msg),
    'per-unit rent is about-money: ' + rent.msg.split('.')[0]);
  ok(!moveIntoUnit(S, let_.id).ok, 'a let flat cannot be moved into mid-lease');
  const butler = hireHouseholdStaff(S, ['butler'], let_.id);
  ok(!butler.ok && /is rented out\. Staff there would work for the tenant/.test(butler.msg)
    && !(S.housing.staff || []).length,
    'legacy Household Manager refused at a tenant flat, nobody hired: ' + butler.msg);
  ok(!householdStaffEligible(S, 'nanny', let_.id).ok
    || /child under 12/.test(householdStaffEligible(S, 'nanny', let_.id).msg),
    'nanny at a tenant flat is refused too');
  const cleaner = hireHouseholdStaff(S, ['cleaner'], lived.id);
  ok(cleaner.ok && cleaner.msg.includes(`at ${lived.unitLabel}, My building`),
    'cleaner names the home: ' + cleaner.msg);
  const secondCleaner = hireHouseholdStaff(S, ['cleaner'], b.units[2].id);
  ok(secondCleaner.ok && secondCleaner.msg.includes(`at ${b.units[2].unitLabel}, My building`)
    && hireHouseholdStaff(S, ['cleaner'], b.units[2].id).msg === 'Already hired for that home.',
    'staff are per flat: another flat hires its own cleaner, the same flat does not hire twice');
  const html = renderRealEstateTabHtml(S, { reSub: 'myhome' });
  ok((html.match(/demolish-menu/g) || []).length === 1, 'one demolish menu for the building');
  const est = saleEstimate(S, lived);
  ok(/^about [\d,.]+[KM]? GBP to [\d,.]+[KM]? GBP$/.test(saleRangeWords(S, est)),
    'sale range about-money, never an exact pound: ' + saleRangeWords(S, est));
  const listed = listUnitForSale(S, b.units[2].id);
  ok(listed.ok && /asking about [\d,]+ GBP/.test(listed.msg),
    'asking price about-money: ' + listed.msg.split('.')[0]);
}

/* Holiday net, insurance claim, furnish wear. */
{
  const { S, b } = building();
  const [flat] = b.units;
  moveIntoUnit(S, flat.id);
  const longRent = effectiveMonthlyRentNative(S, { ...flat, tenantMode: 'long_term' });
  const bare = holidayGuestsQuote(S, flat, longRent);
  for (const room of ['living', 'bedroom', 'kitchen']) furnishPropertyRoom(S, flat.id, room, 'modern');
  const done = holidayGuestsQuote(S, flat, longRent);
  ok(done.netNative > bare.netNative && /net about [\d,.]+[KM]? GBP\/month/.test(done.line),
    `holiday net rises furnished, about-money: ${bare.netNative} to ${done.netNative}`);
  const cover = setPropertyInsurance(S, flat.id, 'basic');
  ok(cover.ok && /Basic cover on .*: [\d,]+ GBP a month\. It pays 70%/.test(cover.msg),
    'insurance premium named exact, as a real charge: ' + cover.msg);
  ok(!setPropertyInsurance(S, flat.id, 'basic').ok, 'same cover twice is refused plainly');
  recordHomeAccident(S, flat, 'burst_pipe');
  const d = flat.landlord.damage[0];
  const share = insuranceClaimBreakdown(S, flat, d).yourShareLocal;
  ok(insuranceClaimWords(S, flat, d).includes('insurance pays') && share < d.costLocal,
    'claim words promise the insurer share');
  const cash0 = S.money.cash;
  ok(fixDamage(S, flat.id, d.id, 'full').ok && Math.round(cash0 - S.money.cash) === share,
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
  ok(bought.ok && Math.round(cash1 - S.money.cash) === bought.priceLocal - bought.oldBack,
    'replace charges the new price less the old one sold');
}

/* Estate of nothing, empty job board, plain zero words. */
{
  const T = life('tur', 1995, 29, 0, 'middle');
  T.money.cash = 0; if (T.money.savings !== undefined) T.money.savings = 0;
  const fin = strip(renderFinanceTabHtml(T, { finSub: 'cashflow' }));
  ok(fin.includes('the estate is 0 TRY.') && !fin.includes('()'),
    'estate of nothing prints no empty brackets');
  const R = life('egy', 2023, 62, 100000, 'middle');
  R.career.retired = true;
  const jobs = strip(renderWorkTabHtml(R, { workSub: 'jobs' }));
  ok(jobs.includes('None you can apply for today') && !jobs.includes('0 jobs listed')
    && !jobs.includes('0 you can apply'),
    'retired job board: none to apply for, no empty fold');
  const search = strip(renderWorkTabHtml(life('gbr', 2026, 40, 100000, 'middle'),
    { workSub: 'jobs', jobQuery: 'zzzzqq' }));
  ok(search.includes('No jobs listed for that search.') && !search.includes('0 jobs listed'),
    'a search with no hits says so plainly');
  const kid = life('gbr', 2006, 16, 0, 'middle');
  kid.education.privateTutoring = false;
  const rows = schoolGrowthCauseRows(kid);
  ok(rows.some(r => r.label === 'Tutoring' && r.detail === 'No tutoring this year.')
    && rows.every(r => !/adjust growth|None this year/.test(r.detail)),
    'tutoring and smarts rows read plain');
  const grad = life('uae', 2026, 25, 100000, 'middle');
  grad.education.degrees = ['cs']; grad.career.yearsExperience = 0;
  for (const p of grad.legal.passports) p.expiresYear = 2036;
  ok(skilledVisaLock(grad, 'gbr').endsWith('You have a degree and no years of work yet.'),
    'work-abroad lock: no years of work yet, not 0 years');
  const borrower = life('usa', 2026, 40, 100000, 'middle');
  ok(takePersonalLoan(borrower, 5000, 1).ok
    && JSON.stringify(borrower.journal || borrower.lifeJournal || []).includes('for 1 year).')
    && !JSON.stringify(borrower.journal || borrower.lifeJournal || []).includes('1 years'),
    'one-year loan journals "for 1 year", singular');
  grad.career.yearsExperience = 1;
  ok(skilledVisaLock(grad, 'gbr').endsWith('You have a degree and 1 year of work.'),
    'one year of work stays singular');
}

/* Parents one answer, trust in Finance, skip ahead. */
{
  for (const tier of ['poor', 'middle', 'rich', 'ultra_rich']) {
    const S = life('egy', 2026, 30, 100000, tier);
    const fin = strip(renderFinanceTabHtml(S, { finSub: 'banks' }));
    const ppl = strip(renderPeopleTabHtml(S, { peopleSub: 'circle' }));
    assert.ok(fin.includes("Parents' money") && /trust fund/i.test(fin) && !/trust fund/i.test(ppl),
      tier + ' trust reads in Finance, not People');
  }
  ok(true, 'parents and trust in Finance at every wealth tier');
  const S = life('egy', 2026, 30, 100000, 'middle');
  const first = askParentsHousehold(S, null, { amountLocal: 5000 });
  const second = askParentsHousehold(S, null, { amountLocal: 5000 });
  ok(first.ok && second.alreadyDecided
    && second.msg.includes('Asking the other one does not change it'),
    'parents give one answer a month, mother or father');
  const skip = life('gbr', 2026, 40, 100000, 'middle');
  skip.pacing = 'yearly';
  const r = fastForwardTurns(skip, 12);
  ok(r.pausedForScene && skip.activeScene && (skip.activeScene.choices || []).length >= 2,
    'skip ahead stops at the first real choice');
  const old = life('egy', 2026, 40, 10000000, 'rich');
  const blk = { id: 'b9', name: 'Custom-Built Building of flats (Cairo)', shape: 'apartment',
    country: 'egy', city: 'Cairo', areaM2: 150, footprintM2: 50, plotM2: 150, floors: 3,
    bedrooms: 3, bathrooms: 2, finishing: 'standard', nativeValue: 10000000,
    valueInPlayerMoney: 10000000, valueYear: 2026, conditionPct: 88, canLive: true,
    rentedOut: false, landlord: null, salePending: null, spec: null, shops: 0 };
  old.housing.properties = [blk];
  migrateBuildingUnits(old);
  ok(blk.units.length === 6 && blk.units.every(u => u.bathrooms === 1),
    'old-save block splits into flats, counts from size, singular bath');
}

/* Sweep: seeded lives, every tab clean, none of the batch36 faults. */
{
  const lives = [['egy', 1960, 'poor', 401, 'f'], ['usa', 1970, 'poor', 403, 'f'],
    ['gbr', 1990, 'middle', 404, 'm'], ['sau', 1980, 'rich', 405, 'f'],
    ['uae', 2000, 'poor', 406, 'm'], ['tur', 1965, 'middle', 410, 'm']];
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
  for (const [c, birth, tier, seed, g] of lives) {
    const S = createNewLifeState({ country: c, birthYear: birth, seed, familyTier: tier, gender: g });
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
        assert.ok(!/\)\)|\(\)|\b0 jobs listed|\b0 years of work|None this year|\b1 (months|years|bathrooms|bedrooms|rooms|days|guests|flats|homes|items|times|nights)\b/.test(txt),
          `${c} ${name} no batch36 faults, singular counts`);
      }
      S.activeScene = scene; S.sceneQueue = queue;
      if (S.gameOver) break;
    }
  }
  ok(true, 'six seeded lives: every tab clean, no batch36 faults');
}
console.log('batch36 playtest: all ok');
