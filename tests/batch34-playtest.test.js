/* Batch34 slice B playtest: seeded lives across countries, eras and
   wealth, every tab/subtab read headless. Roots fixed:
   - Three seeded lives ended with cash below zero and the screens
     said "You hold -73,404 EGP", "YOU HOLD -73,404" on a plot card
     and "Cash in hand -73,404" in the passbook. Nobody holds a
     negative amount: one wording names the cash in hand, held when
     it is there, below zero by the amount when it is not. The
     figure itself never changes.
   - A 1968 Children card priced IVF ("IVF Cycle 674 EGP, 35 in 100
     a cycle") thirteen years before the first IVF baby, with no era
     note at all, and the medical card priced era-locked IVF, ICSI
     and MRI/CT tests beside their "reaches clinics from" locks.
     Care that does not exist yet, or is not for this player, is
     named with its lock and no price, the same rule batch33 set
     for adult-only care in front of a child.
   - The will card ended "...business stakes))." because the estate
     part label carried its own brackets inside the card's brackets.
   - A one-month operation journalled "Recovery: 1 months."
   Left, named: header pills still read "Cash -73,404 EGP" as a
   labelled balance; shop/cars render every item into folds (the
   category filter hides them in the browser, headless length is
   not the played page); "1 moments recorded" (v676 pin) and the
   whole-building sale beside its flats stand from batch33. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { undergoSurgeryOrFertility } from '../src/systems/completeLifeSystems.js';
import { ALL_SURGERIES } from '../src/data/megaCareerEduMedical.js';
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
const life = (country, year, age, cash = 5000000, tier = 'middle') => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7, familyTier: tier });
  ensureExtendedState(S);
  S.year = year; S.month = 3; S.pacing = 'monthly';
  S.player.age = age; S.age = age; S.money.cash = cash;
  S.activeScene = null; S.sceneQueue = [];
  return S;
};

/* Cash below zero is said as it is, on every card that names it. */
{
  const S = life('egy', 2026, 66, -73404);
  const lands = strip(renderRealEstateTabHtml(S, { reSub: 'lands' }));
  ok(lands.includes('Your cash is below zero by 73,404 EGP, with up to')
    && lands.includes('CASH BELOW ZERO 73,404 EGP')
    && !/hold [−-]73,404|YOU HOLD/.test(lands),
    'lands: below zero by the amount, no holding a negative');
  const compounds = strip(renderRealEstateTabHtml(S, { reSub: 'compounds' }));
  ok(compounds.includes('Your cash is below zero by 73,404 EGP')
    && !/hold [−-]73,404/.test(compounds),
    'compounds: the same words, not a second wording');
  const banks = strip(renderFinanceTabHtml(S, { finSub: 'banks' }));
  ok(banks.includes('Cash below zero 73,404 EGP') && !banks.includes('Cash in hand'),
    'passbook: cash below zero, not cash in hand');
  const edu = strip(renderEducationTabHtml(S, {}));
  ok(!/hold [−-]73,404/.test(edu) && edu.includes('your cash is below zero by 73,404 EGP'),
    'exam locks: below zero by the amount');
  const rich = life('egy', 2026, 66, 5000000);
  ok(strip(renderRealEstateTabHtml(rich, { reSub: 'lands' })).includes('YOU HOLD')
    && strip(renderFinanceTabHtml(rich, { finSub: 'banks' })).includes('Cash in hand'),
    'cash in hand still reads as held when it is there');
}

/* Care that does not exist yet is named with its lock, never priced. */
{
  const S = life('egy', 1968, 30);
  const kids = strip(renderPeopleTabHtml(S, { peopleSub: 'children' }));
  ok(kids.includes('IVF, if it does not happen on its own Not in 1968: this treatment reaches clinics from 1978.')
    && !/IVF Cycle [\d,]+ EGP|35 in 100/.test(kids),
    '1968 children card: IVF locked by era, no price, no odds');
  const med = strip(renderLifestyleTabHtml(S, { lifeSub: 'medical' }));
  ok(med.includes('IVF Cycle Not in 1968: this treatment reaches clinics from 1978')
    && med.includes('MRI (Brain) Not in 1968: MRI (Brain) reaches clinics from 1983')
    && !/IVF Cycle ·|ICSI Cycle \(advanced IVF\) ·|MRI \(Brain\) ·|CT Scan \(Brain\) ·/.test(med),
    '1968 medical card: era-locked treatment and tests carry no price');
  const now = strip(renderLifestyleTabHtml(life('egy', 2026, 30), { lifeSub: 'medical' }));
  ok(/IVF Cycle · [\d,]+ EGP/.test(now) && /MRI \(Brain\) · [\d,]+ EGP/.test(now),
    '2026: the same care is priced when it exists');
}

/* The estate line closes its brackets once; recovery counts once. */
{
  const S = life('usa', 2026, 45, 100000);
  S.money.savings = 50000; S.money.goldGrams21k = 100;
  const txt = strip(renderFinanceTabHtml(S, { finSub: 'cashflow' }));
  ok(txt.includes('If you died today: the estate is 161,282 USD (100,000 USD in cash in hand, 50,000 USD in savings, 11,282 USD in gold, 100g of 21k). 161,282 USD is divided.')
    && !txt.includes('stakes))'),
    'will card: estate parts named once, one closing bracket');
  const sg = ALL_SURGERIES.find(x => x.recoveryMonths === 1 && !x.cures?.length);
  const P = life('egy', 2026, 40, 5000000);
  const cash0 = P.money.cash;
  const r = undergoSurgeryOrFertility(P, 'surgery', sg.id);
  const journal = (P.journal || []).map(j => j.text || j).join(' ');
  ok(r.ok && r.msg.endsWith('Recovery: 1 month.')
    && journal.includes('Recovery: 1 month.') && !journal.includes('1 months')
    && cash0 - P.money.cash > 0,
    'one-month operation: Recovery: 1 month, charged once');
}

/* Sweep: seeded lives, every tab clean, none of the batch34 faults. */
{
  const lives = [['egy', 1960, 'poor', 201, 2026, 'f'], ['usa', 1965, 'rich', 203, 2026, 'm'],
    ['gbr', 1985, 'ultra_rich', 204, 2026, 'f'], ['sau', 1990, 'middle', 206, 2026, 'm'],
    ['ind', 1975, 'poor', 208, 2026, 'f'], ['jpn', 1970, 'middle', 211, 2026, 'm']];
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
  for (const [c, birth, tier, seed, stop, g] of lives) {
    const S = createNewLifeState({ country: c, birthYear: birth, seed, familyTier: tier, gender: g });
    ensureExtendedState(S); S.pacing = 'yearly';
    const seenScenes = new Map();
    for (const st of [birth + 10, stop]) {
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
        assert.ok(!/\bhold [−-][\d,]|stakes\)\)|\b1 months\b/.test(txt),
          `${c} ${name} none of the batch34 faults`);
        if (S.year < 1978) assert.ok(!/IVF Cycle [·\d]/.test(txt),
          `${c} ${name} no priced IVF in ${S.year}`);
      }
      S.activeScene = scene; S.sceneQueue = queue;
      if (S.gameOver) break;
    }
  }
  ok(true, 'six seeded lives: every tab clean, no batch34 faults, era gate holds');
}
console.log('batch34 playtest: all ok');
