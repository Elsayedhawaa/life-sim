/* Batch28 slice B playtest/audit: seeded lives played headless across
   countries, eras and wealth (12 lives, every tab and subtab rendered
   in the lived-in state), read for long straight pages, hard words,
   doubled words, singular counts and choices that do not match the
   record. Roots found and fixed:
   - A child's Life page opened at about 1,286 visible words: the
     journal stayed open up to 40 moments, and 33 long entries are not
     short. Short is read in words now (264); a truly short journal
     still stays open. The same child's "Next:" was "Take your
     secondary exams" at 11, then a certificate after school; the
     school beat follows the age.
   - Parents' money printed straight on two Finance pages, the bank
     switch list, three loan cards and nine credit-card rows straight
     (banks about 442, cashflow 433, cards 201 visible words). Each
     folds with its fact on the head (184, 242, 49); active loans,
     savings, the certificate and owned cards stay open. The savings
     chip said EARNING INTEREST beside INTEREST A YEAR.
   - Cars printed licence, getting around, insurance, preview and
     garage straight (about 524). Getting around and the garage fold;
     insurance folds unless driving uninsured is illegal now, when it
     stays open (280). The showroom preview said "Paint for your car"
     about a car she does not own.
   - A 27-year-old graduate's Education page opened with the school
     intake note, her school file and teacher reviews straight (about
     314). The note is for school age, the file folds once school is
     over (174), and "After your first degree student" is plain.
   - Study abroad opened on a bachelor's in the subject she already
     holds, a dead button, and its quote never read the passport, so
     "Pay and move to study" looked open on an expired passport and
     the tap refused. Defaults follow the record (master's for a
     graduate) and the quote carries the departure gates in the
     engine's own words.
   - Children said the baby chance twice (pill and readiness row,
     above "you are single"); appearance numbering skipped 4 for
     anyone without a beard; travel split Europe into two heads with
     the same name; Businesses with none owned said "No month settled
     yet" and "No businesses"; Gulf routes said "Upfront No Fee" and
     "PAY MULT"; a deed placed a home in "Brazil, Brazil"; the rental
     market added a generic rising/stable/falling line above its own
     pinned state line.
   Left, named: the owned-home plan and first furnish room stay open
   (plan and furnish-compact pins; a villa opens at about 1,234),
   "Money in the place you picked" (batch20 pin), REQ SCORE /
   CASHBACK / APR card figures (batch18/v223 pins), the rental-market
   state line inside its fold (landlord pins), and doubled words that
   are only neighbours (a tap head beside the card it opens, a nav
   pill beside its heading). */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { fastForwardTurns, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { studyAbroadQuote } from '../src/systems/studyAbroadPlanning.js';
import { applyStudyAbroad, renewPassport } from '../src/systems/visaMigrationEngine.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderEducationTabHtml,
  renderWorkTabHtml, renderRealEstateTabHtml, renderFinanceTabHtml,
  renderLifestyleTabHtml, renderWorldTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<select[\s\S]*?<\/select>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function visibleHtml(h) {
  const tokens = h.split(/(<details\b[^>]*>|<\/details>|<summary\b[^>]*>|<\/summary>)/g);
  let out = ''; const stack = [];
  const hidden = () => stack.some(d => !d.open && !d.inSummary);
  for (const t of tokens) {
    if (/^<details/.test(t)) { const open = /\sopen[\s>]/.test(t); if (!hidden()) out += t; stack.push({ open, inSummary: false }); }
    else if (t === '</details>') { stack.pop(); if (!hidden()) out += t; }
    else if (/^<summary/.test(t)) { if (stack.length) stack[stack.length - 1].inSummary = true; if (!hidden()) out += t; }
    else if (t === '</summary>') { if (!hidden()) out += t; if (stack.length) stack[stack.length - 1].inSummary = false; }
    else if (!hidden()) out += t;
  }
  return out;
}
const visibleWords = h => strip(visibleHtml(h)).trim().split(' ').filter(Boolean).length;
function life(country = 'egy', age = 40, tier = 'rich', seed = 7, cash = 5000000, year = 2026) {
  const S = createNewLifeState({ country, birthYear: year - age, seed, familyTier: tier, gender: seed % 2 ? 'f' : 'm' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age; S.age = age; S.money.cash = cash;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}
function play(country, birth, tier, seed, stopYear) {
  const S = createNewLifeState({ country, birthYear: birth, seed, familyTier: tier, gender: seed % 2 ? 'f' : 'm' });
  ensureExtendedState(S); S.pacing = 'yearly';
  for (let i = 0; i < 90 && !S.gameOver && S.year < stopYear; i++) {
    if (S.activeScene) resolveActiveSceneChoice(S, i % 3);
    fastForwardTurns(S, 12);
  }
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* Child Life: journal folds by words, Next fits the age. */
{
  const S = play('egy', 2015, 'middle', 11, 2026);
  const html = renderLifeTabHtml(S, {});
  const vis = strip(visibleHtml(html)), txt = strip(html);
  ok(S.player.age === 11 && vis.includes('Next: Keep learning at school')
    && !vis.includes('Take your secondary exams'),
    'an 11-year-old is told to keep learning, not take secondary exams');
  ok(html.includes('<details class="journal-fold"><summary>Open your journal</summary>')
    && txt.includes('33 moments recorded') && txt.includes('The fifth school review'),
    'a 33-entry journal folds shut, every entry still in the card');
  ok(visibleWords(html) < 350,
    `child Life opens short: ${visibleWords(html)} visible words (was about 1,286)`);
  const short = life('usa', 10, 'middle', 21, 0, 1980);
  ok(renderLifeTabHtml(short, {}).includes('<details class="journal-fold" open>'),
    'a truly short journal still stays open');
}

/* Finance: parents, banks, loans and cards fold; choices stay open. */
{
  const S = play('egy', 1986, 'rich', 3, 2026);
  const banks = renderFinanceTabHtml(S, { finSub: 'banks' });
  const cashflow = renderFinanceTabHtml(S, { finSub: 'cashflow' });
  const cards = renderFinanceTabHtml(S, { finSub: 'cards' });
  for (const panel of ['fin-parents', 'fin-bank-list', 'fin-loans']) {
    ok(banks.includes(`data-panel="${panel}"`), `${panel} is a tap card on Banks`);
  }
  ok(cashflow.includes('data-panel="fin-parents"')
    && cards.includes('data-panel="fin-card-list"'),
    'parents fold on Money in and out too; the card list folds');
  ok(visibleWords(banks) < 250 && visibleWords(cashflow) < 320 && visibleWords(cards) < 90,
    `finance opens short: banks ${visibleWords(banks)} (was about 442), cashflow ${visibleWords(cashflow)} (was about 433), cards ${visibleWords(cards)} (was about 201)`);
  const bvis = strip(visibleHtml(banks)), btxt = strip(banks);
  ok(bvis.includes("Parents' money Rich · parents hold about 7.08M EGP · trust fund paid out in full")
    && bvis.includes('Your bank Commercial International Bank · 6.58% a year · tap to switch')
    && bvis.includes('Personal loans (3 sizes) 16.3% a year · paid back over 36 months')
    && bvis.includes('0 active loans. No house or car held against a personal loan.'),
    'fold heads carry the whole fact: parents, bank, loan rate, active count');
  ok(btxt.includes('Your trust fund has paid out in full.')
    && btxt.includes('Recent gifts and help') && btxt.includes('Small personal loan')
    && btxt.includes('Deposit 50% of cash') && bvis.includes('Savings Account')
    && bvis.includes('MONEY SAVED INTEREST A YEAR 6.58% SAVED 5,110 EGP')
    && !btxt.includes('EARNING INTEREST'),
    'trust, gifts, loans and deposit still on the page; interest said once');
  const ctxt = strip(cards), cvis = strip(visibleHtml(cards));
  ok(/Credit cards you can apply for \(9\)/.test(cvis)
    && ctxt.includes('CIB Classic Credit Card') && ctxt.includes('REQ SCORE'),
    'card count on the head, every card still inside the fold');
}

/* Cars: getting around and garage fold, illegal uninsured stays open. */
{
  const S = play('egy', 1986, 'rich', 3, 2026);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'cars' });
  ok(html.includes('data-panel="cars-getting-around"')
    && html.includes('data-panel="cars-garage"')
    && /data-panel="cars-insurance" open/.test(html),
    'getting around and garage fold; illegal uninsured insurance stays open');
  ok(visibleWords(html) < 350,
    `cars opens short: ${visibleWords(html)} visible words (was about 524)`);
  const vis = strip(visibleHtml(html)), txt = strip(html);
  ok(vis.includes('Getting around You live in a village near Cairo')
    && vis.includes('Car insurance No insurance · illegal here')
    && vis.includes('The Garage 1 car · Mitsubishi Lancer CS')
    && vis.includes('Paint colour: White') && !txt.includes('Paint for your car'),
    'heads carry settlement, cover and car; preview paint is not "your car"');
  ok(txt.includes('WHAT A CAR GIVES YOU') && txt.includes('Third-party only (required by law)')
    && txt.includes('VEHICLE REGISTRATION'),
    'getting-around facts, cover choices and registration still inside');
}

/* Education, children, appearance, travel, businesses: plain and true. */
{
  const S = play('egy', 1986, 'rich', 3, 2026);
  const edu = renderEducationTabHtml(S, {});
  const etxt = strip(edu), evis = strip(visibleHtml(edu));
  ok(!etxt.includes('School starts in September and runs 3 terms')
    && edu.includes('data-panel="edu-school-file"')
    && evis.includes('Your school file and reviews Studies completed · secondary exam 85/100')
    && visibleWords(edu) < 230,
    `graduate education opens short: ${visibleWords(edu)} visible words (was about 314), no intake note`);
  ok(etxt.includes('School file') && etxt.includes('Latest review')
    && evis.includes('Study after your first degree, languages & licences')
    && !/After your first degree (student|study|awards)/.test(etxt),
    'school file and reviews inside the fold; headings in plain words');
  const kids = strip(renderPeopleTabHtml(S, { peopleSub: 'children' }));
  ok(kids.split('Chance of a baby 82 of 100').length - 1 === 1
    && kids.includes('Not yet, you are single'),
    'baby chance said once, in the readiness chain');
  const looks = strip(renderLifestyleTabHtml(S, { lifeSub: 'appearance' }));
  ok(looks.includes('4. Glasses and clothes') && !looks.includes('5. Glasses'),
    'no beard, no skipped number: glasses and clothes is step 4');
  const man = life('egy', 40, 'middle', 8, 100000, 2026);
  const manLooks = strip(renderLifestyleTabHtml(man, { lifeSub: 'appearance' }));
  ok(manLooks.includes('4. Beard') && manLooks.includes('5. Glasses and clothes'),
    'an adult man still gets beard as step 4 and glasses as step 5');
  const travel = strip(visibleHtml(renderLifestyleTabHtml(S, { lifeSub: 'travel' })));
  ok(travel.includes('Europe · 20 destinations') && travel.includes('Europe, more places · 11 destinations'),
    'the second Europe section says it is more places, not a second Europe');
  const ventures = strip(renderWorkTabHtml(S, { workSub: 'ventures' }));
  ok(ventures.includes('No businesses') && ventures.includes('Open a business')
    && !ventures.includes('No month settled yet'),
    'no businesses owned: no settled-month line about nothing');
}

/* Study abroad and Gulf: the button and the engine agree. */
{
  const S = play('egy', 1986, 'rich', 3, 2026);
  const q = studyAbroadQuote(S, 'sau', { level: 'masters', majorId: 'cs', funding: 'self' });
  ok(q.ok === false
    && q.reason === 'Your passport is expired. Renew it on the Passport & World screen first.',
    'study-abroad quote carries the expired-passport lock, whole and plain');
  const cash = S.money.cash;
  const refused = applyStudyAbroad(S, 'sau', 'cs', { level: 'masters', funding: 'self' });
  ok(refused.ok === false && refused.msg === q.reason && S.money.cash === cash,
    'the tap refuses with the same words and takes no money');
  const global = renderWorldTabHtml(S, { worldSub: 'global' });
  const gtxt = strip(global);
  ok(gtxt.includes('2 years · 35,831 SAR/year')
    && !gtxt.includes('You already have a first degree in this subject.')
    && /data-action="apply-study-abroad"[^>]*disabled/.test(global),
    'a graduate opens on a master\'s, button locked on the passport');
  const renewed = renewPassport(S);
  ok(renewed.ok, 'passport renews: ' + renewed.msg);
  ok(studyAbroadQuote(S, 'sau', { level: 'masters', majorId: 'cs', funding: 'self' }).reason
    !== 'Your passport is expired. Renew it on the Passport & World screen first.',
    'after renewal the passport lock is gone from the quote');
  const gulf = strip(renderWorldTabHtml(S, { worldSub: 'gulf' }));
  ok(gulf.includes('Fee to start No fee') && !/Upfront|No Fee|PAY MULT|Freelance Hustle/.test(gulf),
    'Gulf routes in plain words: fee to start, no fee');
}

/* Deed place and rental market: said once. */
{
  const S = play('bra', 1955, 'ultra_rich', 10, 2010);
  const txt = strip(renderRealEstateTabHtml(S, { reSub: 'myhome' }));
  ok(txt.includes('Brazil Upscale Residence Brazil 4 rooms · 210 m²')
    && !txt.includes('Brazil, Brazil'),
    'deed place does not repeat the country as its own city');
  ok(!txt.includes('Rising, stable or falling rents, by country, by era')
    && /Brazil rental market: Rising\. Rents are climbing/.test(txt),
    'rental market state said in its own line, no generic line above it');
}

/* Sweep: every country, era and wealth renders these pages clean. */
{
  const COUNTRIES = ['egy', 'sau', 'uae', 'gbr', 'usa', 'deu', 'can', 'aus', 'nld', 'fra', 'jpn', 'ita', 'sgp', 'bra', 'ind', 'che', 'swe', 'tur'];
  for (let i = 0; i < COUNTRIES.length; i++) {
    const c = COUNTRIES[i], year = [1970, 1990, 2010, 2026][i % 4];
    const S = life(c, 40, ['poor', 'middle', 'rich', 'ultra_rich'][i % 4], 700 + i, 2000000, year);
    for (const [name, html] of [
      ['banks', renderFinanceTabHtml(S, { finSub: 'banks' })],
      ['cards', renderFinanceTabHtml(S, { finSub: 'cards' })],
      ['cars', renderLifestyleTabHtml(S, { lifeSub: 'cars' })],
      ['education', renderEducationTabHtml(S, {})],
      ['children', renderPeopleTabHtml(S, { peopleSub: 'children' })],
      ['appearance', renderLifestyleTabHtml(S, { lifeSub: 'appearance' })],
    ]) {
      const txt = strip(html);
      assert.ok(!/\bundefined\b|\bNaN\b|Infinity|\[object/.test(txt), `${c} ${year} ${name} clean tokens`);
      assert.ok(!/\b1 (items|years|bedrooms|bathrooms|months|places|cars|flats|pets|homes)\b/.test(txt),
        `${c} ${year} ${name} singular counts`);
      assert.ok(!/EARNING INTEREST|Paint for your car|Upfront No Fee/.test(txt),
        `${c} ${year} ${name} no doubled or dead words`);
      assert.ok(visibleWords(html) < 700, `${c} ${year} ${name} opens short (${visibleWords(html)})`);
    }
  }
  ok(true, 'all 18 countries across eras and wealth: banks, cards, cars, education, children and looks clean, plain, short');
}
console.log('batch28 playtest audit: all ok');
