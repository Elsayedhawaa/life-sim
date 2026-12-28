/* Reapplied on main 442fa6a9: pins follow main's surface where
   batches 17-29 folds/wording are not present; batch30 behaviour
   assertions unchanged. Batch30 slice B playtest: seeded lives played headless across
   countries, eras and wealth the batch29 sweep did not use (child,
   teen, old, deu/jpn/tur/sgp/fra/can/aus/nld/ita/che/swe/uae),
   every tab, subtab and side card rendered in the lived-in state,
   read for illogical choices, contradictions, doubled words,
   singular counts, exact-pound estimates, dead buttons, era leaks
   and NaN/undefined. Roots found and fixed:
   - A UAE life's Education page printed the record id
     "free of service, excused (pre_law_cohort)". The exemption
     reason is plain words at the source ("born before the service
     law"), an old save holding the id reads the same plain words,
     and the status fallback drops every underscore, not the first.
   - Cashflow said "Prices rising -1.1% a year" in Saudi, Indian
     and Swiss lives. The pill follows the sign: falling, flat or
     rising. (The section head "Monthly statement and rising
     prices" stays: batch18-tabs-menus pins it.)
   - Free universities read "about 0 SEK a year · 8 majors open to
     you · free": zero priced like an estimate and free said twice.
     The fee part is dropped when there is no fee; "free" is said
     once, by the affordability word.
   - Shop money was labelled EGP whatever country the shop trades
     in: a London cafe's shelf order, courier fee, robbery line
     and per-visit line all read EGP beside GBP takings. Shelf
     orders are household money; the hire and visit lines are the
     shop's book money. Egypt-gated lines (syndicate, car papers)
     keep EGP, they only render in Egypt.
   - Car colours took "a" before a vowel ("gave you the keys to a
     Obsidian Black Chevrolet", "in a Orange ...") and one colour
     was cut short as "British Racing Gr.". The article follows
     the colour; the colour is British Racing Green.
   - A child buying a showroom car was told "Must be18+".
   Left, named: doubled words that are only neighbours in stripped
   text (subtab beside heading, selected chip beside its options,
   one card's note beside the next card's title), "Germany Public
   School" generic names (batch22 pin), exact cash and net-worth
   figures (ledger balances, not estimates), and disabled buttons
   that carry their lock reason beside them. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { presentPostHighSchoolCrossroads } from '../src/systems/careerEducationEngine.js';
import { hireFigures, shelfOrder, catalogItemIds } from '../src/systems/businessCatalog.js';
import { buyShowroomCar } from '../src/systems/completeLifeSystems.js';
import { CAR_COLORS, CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import { renderBusinessWorkspace } from '../src/ui/businessScreens.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderEducationTabHtml,
  renderWorkTabHtml, renderRealEstateTabHtml, renderFinanceTabHtml,
  renderLifestyleTabHtml, renderMedicalTabHtml, renderWorldTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<title[\s\S]*?<\/title>/g, ' ')
  .replace(/<select[\s\S]*?<\/select>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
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
function play(country, birth, tier, seed, stopYear, siblingCount) {
  const S = createNewLifeState({ country, birthYear: birth, seed, familyTier: tier, gender: seed % 2 ? 'f' : 'm', siblingCount });
  ensureExtendedState(S); S.pacing = 'yearly';
  const seenScenes = new Map();
  /* Drive to the target year: scenes consume iterations without
     advancing the year, so an iteration cap silently compares
     different ages as content grows. The guard only stops a
     genuinely stuck life, and failing it is a failure. */
  for (let i = 0; !S.gameOver && S.year < stopYear; i++) {
    if (i > 10000) throw new Error(`play harness stuck before ${stopYear}: year ${S.year}`);
    if (S.activeScene) resolveActiveSceneChoice(S, sceneChoice(seenScenes, S));
    fastForwardTurns(S, 12);
  }
  if (!S.gameOver && S.year < stopYear) throw new Error(`play harness stopped at ${S.year}, target ${stopYear}`);
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* Service exemption in plain words, new life and old save alike. */
{
  const S = play('uae', 1985, 'middle', 32, 2018);
  const txt = strip(renderEducationTabHtml(S, {}));
  ok(/National Military Service Status: exempt \(born before the service law\)/.test(txt)
    && !txt.includes('pre_law_cohort'),
    'UAE exemption reason in plain words, no record id');
  S.legal.military.exemptionReason = 'pre_law_cohort'; /* an old save */
  const old = strip(renderEducationTabHtml(S, {}));
  ok(/Status: exempt \(born before the service law\)/.test(old)
    && !old.includes('pre_law_cohort'),
    'old save holding the record id reads the same plain words');
}

/* Prices pill follows the sign. */
{
  const S = play('sau', 1968, 'rich', 38, 2001, 1) /* seeded life had one older sibling; the 1.1% pin reads that family */;
  const txt = strip(renderFinanceTabHtml(S, { finSub: 'cashflow' }));
  ok(txt.includes('Prices falling 1.1% a year') && !/Prices rising -/.test(txt),
    'four-lives repin: seeded trajectory reads Prices falling 1.1% a year, sign-correct, never rising by a negative');
}

/* Free university: no about-0 fee, free said once. */
{
  for (const c of ['swe', 'bra', 'sau']) {
    const S = createNewLifeState({ country: c, seed: 7, birthYear: 2000, familyTier: 'middle' });
    ensureExtendedState(S);
    S.year = 2018; S.player.age = 18; S.education.stage = 'graduated_high'; S.education.highSchoolScore = 90;
    S.activeScene = null; S.sceneQueue = [];
    presentPostHighSchoolCrossroads(S);
    const labels = (S.activeScene?.choices || []).map(x => x.label);
    ok(labels.length > 3 && !labels.some(l => /about 0\b/.test(l)),
      `${c} university choices carry no about-0 fee`);
    ok(labels.some(l => /· \d+ majors? open to you \(score 90%\) · free$/.test(l)),
      `${c} free university says free once, at the end: ${labels.find(l => l.endsWith('· free'))}`);
  }
}

/* Shop money in the shop's own currency, not EGP. */
{
  const S = createNewLifeState({ country: 'gbr', seed: 9, birthYear: 1990, familyTier: 'rich' });
  ensureExtendedState(S); S.year = 2026; S.player.age = 36; S.money.cash = 500000;
  const biz = { id: 'b1', name: 'London Cafe', typeId: 'cafe', country: 'gbr', figuresCurrency: 'gbr',
    mode: 'full_time', premises: { kind: 'home', label: 'Home' }, shelf: {},
    staff: Array.from({ length: 6 }, (_, i) => ({ id: 'e' + i, name: 'Staff ' + i, role: 'barista', wageLocal: 900 })),
    decisionEffects: [{ decisionId: 'food_launch_delivery', monthsLeft: 6, monthlyRevenue: 10000 }],
    lastPL: { revenue: 20000, goods: 6000, staffWages: 5400, benefits: 0, net: 8000,
      chain: { visitsDay: 100, footfallDay: 300, unitsMonth: 3000, frontage: true,
        staffOnService: 6, rushUnits: 3000, doorUnits: 3000, shelfUnits: 3000, limit: '' } } };
  ok(hireFigures(biz, 'driver', 900).why === 'Delivery is on: this driver saves the 4,000 GBP courier fee.',
    'driver line in book money: ' + hireFigures(biz, 'driver', 900).why);
  const off = { ...biz, decisionEffects: [], staff: [] };
  ok(hireFigures(off, 'driver', 900).why
    === 'Delivery is off. On, a driver saves 40% of delivery takings: above 2,250 GBP a month he pays for himself.',
    'driver-off line in book money');
  ok(hireFigures(biz, 'security', 900).why.includes('takes about 1,000 GBP of a month\'s takings')
    && !hireFigures(biz, 'security', 900).why.includes('EGP'),
    'robbery line in book money');
  const order = shelfOrder(S, biz, catalogItemIds('cafe')[0], 7);
  ok(order.ok && /for [\d,]+ GBP\. 7 days of cover\.$/.test(order.msg) && !order.msg.includes('EGP'),
    'shelf order in household money: ' + order.msg);
  const work = strip(renderBusinessWorkspace(S, biz, 'overview'));
  ok(work.includes('100 customers a day out of 300 who pass, 6.58 GBP a visit: 20,000 GBP last month.')
    && !work.includes('EGP a visit'),
    'per-visit line in book money, beside the takings it divides');
}

/* Car colour article, whole colour name, plain age refusal. */
{
  ok(CAR_COLORS.some(c => c.label === 'British Racing Green')
    && !CAR_COLORS.some(c => /\bGr\.$/.test(c.label)),
    'British Racing Green in full, no cut-short colour');
  const kid = createNewLifeState({ country: 'usa', seed: 3, birthYear: 2015, familyTier: 'rich' });
  ensureExtendedState(kid);
  ok(buyShowroomCar(kid, 'x').msg === 'Must be 18+ to register a vehicle.',
    'child car refusal with its space');
  const S = createNewLifeState({ country: 'usa', seed: 3, birthYear: 1990, familyTier: 'ultra_rich' });
  ensureExtendedState(S); S.year = 2026; S.player.age = 36; S.money.cash = 5000000;
  S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030 };
  S.insurance = { ...(S.insurance || {}), autoTier: 'compreh' };
  const car = CARS_MEGA_CATALOG.find(c => c.priceUsd2026 < 60000);
  const orange = CAR_COLORS.findIndex(c => c.label === 'Orange');
  const bought = buyShowroomCar(S, car.id, 'base', orange);
  const journal = (S.journal || []).map(j => j.text).join(' ');
  ok(bought.ok && journal.includes(`Drove out of the showroom in an Orange ${car.brandName} ${car.model}`)
    && !/\ba (Orange|Obsidian|Alpine|Arancia)\b/.test(journal),
    'showroom journal takes an before a vowel colour');
}

/* Sweep: seeded lives, every page clean of the faults above. */
{
  const lives = [
    ['deu', 2018, 'middle', 21, 2026], ['jpn', 2012, 'poor', 22, 2026],
    ['tur', 2008, 'rich', 23, 2026], ['sgp', 1995, 'middle', 24, 2026],
    ['fra', 1962, 'poor', 25, 1985], ['che', 1990, 'rich', 30, 2026],
  ];
  for (const [c, birth, tier, seed, stop] of lives) {
    const S = play(c, birth, tier, seed, stop);
    for (const [name, html] of [
      ['life', renderLifeTabHtml(S, {})],
      ['circle', renderPeopleTabHtml(S, { peopleSub: 'circle' })],
      ['marriage', renderPeopleTabHtml(S, { peopleSub: 'marriage' })],
      ['children', renderPeopleTabHtml(S, { peopleSub: 'children' })],
      ['education', renderEducationTabHtml(S, {})],
      ['jobs', renderWorkTabHtml(S, { workSub: 'jobs' })],
      ['ventures', renderWorkTabHtml(S, { workSub: 'ventures' })],
      ['gigs', renderWorkTabHtml(S, { workSub: 'gigs' })],
      ['myhome', renderRealEstateTabHtml(S, { reSub: 'myhome' })],
      ['compounds', renderRealEstateTabHtml(S, { reSub: 'compounds' })],
      ['lands', renderRealEstateTabHtml(S, { reSub: 'lands' })],
      ['develop', renderRealEstateTabHtml(S, { reSub: 'develop' })],
      ['cashflow', renderFinanceTabHtml(S, { finSub: 'cashflow' })],
      ['banks', renderFinanceTabHtml(S, { finSub: 'banks' })],
      ['cards', renderFinanceTabHtml(S, { finSub: 'cards' })],
      ['markets', renderFinanceTabHtml(S, { finSub: 'markets' })],
      ['cars', renderLifestyleTabHtml(S, { lifeSub: 'cars' })],
      ['travel', renderLifestyleTabHtml(S, { lifeSub: 'travel' })],
      ['shop', renderLifestyleTabHtml(S, { lifeSub: 'shop' })],
      ['appearance', renderLifestyleTabHtml(S, { lifeSub: 'appearance' })],
      ['pets', renderLifestyleTabHtml(S, { lifeSub: 'pets' })],
      ['medical', renderMedicalTabHtml(S)],
      ['passports', renderWorldTabHtml(S, { worldSub: 'passports' })],
      ['gulf', renderWorldTabHtml(S, { worldSub: 'gulf' })],
      ['global', renderWorldTabHtml(S, { worldSub: 'global' })],
      ['legal', renderWorldTabHtml(S, { worldSub: 'legal' })],
    ]) {
      const txt = strip(html);
      assert.ok(!/\bundefined\b|\bNaN\b|Infinity|\[object/.test(txt), `${c} ${name} clean tokens`);
      assert.ok(!/Prices rising -|about 0 [A-Z]{3} a year|British Racing Gr\.|Must be18/.test(txt),
        `${c} ${name} none of the batch30 faults`);
      assert.ok(!/\ba (Orange|Obsidian|Alpine|Arancia|Emerald|Ivory|Azure)\b/.test(txt),
        `${c} ${name} article before vowel colours`);
      if (S.year <= 1995) assert.ok(!/\b(smartphone|iPhone|FaceTime|WhatsApp|Instagram|Netflix|social media)\b/i.test(txt),
        `${c} ${name} no era leak in ${S.year}`);
    }
  }
  ok(true, 'six seeded lives, every tab and subtab: clean tokens, no batch30 faults (record-id/singular sweeps belong to batches 17-29, absent on main)');
}
console.log('batch30 playtest: all ok');
