/* Batch20 slice D: long/purposeless text and hard English across tabs.
   One short plain line by each choice; the story/detail sits inside an
   opened menu (<details>) — rental-home story, careful/big-spending
   figures. Estimates print rounded with "about" (living basket);
   exact figures stay for real charges (rent signing total).
   Judge-pinned words kept and named: signing sentence "one month setup
   fee (not back) plus one month deposit (back when you move out)"
   (batch17/batch19), "the statement above shows last month's settled
   numbers" (v676r), "No past months are held yet" (v676bj),
   "Nothing to chart yet" + "More history needed" once (w369),
   "little city work" (w398/batch19), "You do not own one" (w398),
   "checkups, lab tests and prescriptions are free while you are
   under 18" + "a serious illness is charged in full" +
   "your cover cuts treatment bills" (doctors-cover),
   "starts in September and runs 3 terms" (school-calendar),
   "The statement below is this month's, built as it closes"
   (v676bj), "Your net worth now is" + "earlier years were not
   recorded" (w369), "deposits within reach with cash today"
   (batch17/v676db), "Your passport is expired" + "Passports & Legal
   Status" (w425/batch18), school "The next intake is ... joins at the
   intake, not mid-term" (school-calendar), rent-cycle sentence
   (v676bi), "do not describe the same product" (w492/batch19),
   sponsor "cover your costs" (v670), "Where it came from:" on a
   two-fact savings line (v223), "11 prepaid months" funding line
   (ui-wording-fixes), estate scope note whole (v221, untouched),
   statement golden lines (v676n/w437, untouched).
   Numbers/logic untouched: text only, same quotes and gates. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { schoolYearLine } from '../src/systems/schoolCalendar.js';
import { sponsorLetterAsk } from '../src/systems/visaMigrationEngine.js';
import { describeHeldMonths } from '../src/systems/householdStatements.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderEducationTabHtml,
  renderWorkTabHtml, renderRealEstateTabHtml, renderFinanceTabHtml,
  renderLifestyleTabHtml, renderMedicalTabHtml, renderWorldTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const life = (birthYear, age, cash = 5000000, country = 'egy') => {
  const S = createNewLifeState({ country, birthYear, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = birthYear + age; S.player.age = age; S.age = age; S.money.cash = cash;
  return S;
};
const outsideDetails = html => html.replace(/<details[\s\S]*?<\/details>/g, ' ');
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

/* ---- Real Estate: signing line short, home story inside the menu ---- */
{
  const html = renderRealEstateTabHtml(life(1990, 36), {});
  const out = text(outsideDetails(html));
  ok(out.includes('Pay to sign: one month setup fee (not back) plus one month deposit (back when you move out), and keep one month rent in cash:'),
    'pinned signing sentence kept, exact total follows it');
  ok(!/cheapest square metre|family of four|waiting for the market/.test(out),
    'rental story not on the closed card');
  ok(html.includes('<summary>About this home</summary>') && /cheapest square metre|going rate|dear end/.test(text(html)),
    'rental story inside the opened menu');
  const compounds = text(renderRealEstateTabHtml(life(1990, 36), { reSub: 'compounds' }));
  ok(compounds.includes('deposits within reach with cash today. Pay is not checked.')
    && !compounds.includes('Monthly pay is not checked here'), 'compounds line short, pinned count kept');
  const lands = text(renderRealEstateTabHtml(life(1990, 36), { reSub: 'lands' }));
  ok(lands.includes('prices within reach with cash today. Building is extra.'), 'land line short');
  const develop = text(renderRealEstateTabHtml(life(1990, 36, 5000000, 'usa'), { reSub: 'develop' }));
  ok(develop.includes('No building in the USA: land, building and sale prices do not describe the same product.')
    && !develop.includes('no honest price can be shown'), 'USA refusal short, pinned same-product kept');
}

/* ---- Finance: rounded about figures, detail in menu, trust plain ---- */
{
  const html = renderFinanceTabHtml(life(1990, 36), {});
  const out = text(outsideDetails(html)), all = text(html);
  ok(/About [\d,.]+[KM]? EGP\/mo to live this way\./.test(out), 'one short basket line by the choice');
  ok(!out.includes('Careful about') && all.includes('Careful about') && all.includes('big spending about'),
    'careful/big figures inside the opened menu');
  ok(!all.includes('4,348 EGP') && !all.includes('13,217 EGP') && /Careful about [\d,]+ EGP/.test(all),
    'basket estimates rounded with about, no exact-pound estimate');
  ok(all.includes("The statement above shows last month's settled numbers; a new choice starts next month.")
    && !all.includes("This month's shape"), 'pinned statement words kept, hard words gone');
  ok(all.includes('Pays 25% at 18, 25% at 21, the rest at 25.')
    && !all.includes('what a middle family can spare'), 'trust line short');
  ok(all.includes('Nothing to chart yet. More history needed: each month adds a line.')
    && (all.match(/More history needed/g) || []).length === 1, 'empty chart one line, pinned words once');
  ok(all.includes('House prices only. Rents move on their own cycle, which the Rental Market card on Real Estate shows.'),
    'house-price line short, pinned rent sentence kept');
  const child = text(renderFinanceTabHtml(life(2016, 10, 0), {}));
  ok(/Pocket money: [\d,]+ EGP a month from your parents, paid once a year\. They still cover home, food and school\./.test(child)
    && !child.includes('rises if the family does better'), 'child pocket-money line short');
  const banks = text(renderFinanceTabHtml(life(1990, 36, 0), { finSub: 'banks' }));
  ok(banks.includes('Nothing saved here yet. Tap Deposit to move cash in.')
    && !banks.includes('Move cash in with Deposit below'), 'empty savings line short');
  ok(describeHeldMonths(life(1990, 36)) === "No past months are held yet. The statement below is this month's, built as it closes; kept when it ends.",
    'held-months line short, pinned opening kept');
}

/* ---- People / Education / Work ---- */
{
  const children = text(renderPeopleTabHtml(life(1990, 36), { peopleSub: 'children' }));
  ok(children.includes('Best under 32. About half by the late 30s, less after 42, none with her own eggs from 46.')
    && !children.includes('not modelled'), 'baby-age line plain');
  const edu = text(renderEducationTabHtml(life(1990, 36), {}));
  ok(edu.includes('Degrees abroad. You, your parents, or a fees award can pay.')
    && !edu.includes("Bachelor, master's and PhD places"), 'study-abroad card one line');
  const teen = life(2010, 16, 0);
  ok(schoolYearLine(teen).startsWith('School starts in September and runs 3 terms. The next intake is September 2026, 8 months away; a child joins at the intake, not mid-term.'),
    'school line short, pinned intake words kept: ' + schoolYearLine(teen));
  const gigs = text(renderWorkTabHtml(life(1990, 36), { workSub: 'gigs' }));
  ok(gigs.includes('Post each month. Sponsors pay more as followers grow.')
    && !gigs.includes('sponsorship money comes in as the audience grows'), 'creator line plain');
}

/* ---- Lifestyle / Medical / World ---- */
{
  const cars = text(renderLifestyleTabHtml(life(1990, 36), { lifeSub: 'cars' }));
  ok(cars.includes('Used, so cheaper. Low condition breaks down more. New cars each month.')
    && !cars.includes('miles on the clock') && !cars.includes('breakdown odds'), 'used-lot line plain');
  ok(cars.includes('You do not own one. Buy one and its costs show here.'), 'no-car line short, pinned opening kept');
  ok(cars.includes('Break-ins, robbery and work trouble can happen. Off means none.'), 'hard-life line short');
  const travel = text(renderLifestyleTabHtml(life(1990, 36), { lifeSub: 'travel' }));
  ok(travel.includes('No tickets yet. Plan a trip below; it shows here.'), 'ticket line short');
  const childMed = text(renderMedicalTabHtml(life(2016, 10, 0)));
  ok(childMed.includes('checkups, lab tests and prescriptions are free while you are under 18, but a serious illness is charged in full and can wipe out savings.'), 'child cover line short, pinned words kept');
  const world = text(renderWorldTabHtml(life(1990, 36, 0), {}));
  ok(world.includes('Your passport is expired. Renew it in Passports & Legal Status above. Visas and travel wait until then.')
    && !world.includes('every desk below is paused'), 'passport line short, pinned words kept');
  const global = text(renderWorldTabHtml(life(1990, 36), { worldSub: 'global' }));
  ok(global.includes('Fees to pay now:') && global.includes('Money set aside to live on:')
    && global.includes('Pay now:') && global.includes('Cash you must have in all:')
    && global.includes('Money in the place you picked:')
    && !/liquid funds|Debit now|Maintenance money|Selected source|prepaid;|billed monthly/.test(global),
    'study money box plain');
  ok(sponsorLetterAsk({ id: 'uk_visitor' })
    === 'a sponsor letter: who they are, how you know them, that you can stay with them and they cover your costs, plus their pay or bank statement',
    'sponsor letter plain, pinned cover-your-costs kept');
}

/* ---- Life tab + source whole-class hard words ---- */
{
  const S = life(2016, 10, 0); S.pacing = 'yearly';
  const html = text(renderLifeTabHtml(S, {}));
  ok(html.includes('One habit tap counts for the whole year.')
    && !html.includes('one single session'), 'habit pacing one line');
  const views = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
  ok(views.includes('A village has little city work. With a car and licence, city desk jobs open.')
    && !views.includes('valid licence open city desk jobs'), 'village line short, pinned words kept');
  for (const hard of ['own eggs is not modelled', 'liquid funds incl',
    'Maintenance money held', 'breakdown odds read', 'channels below are paused',
    'Monthly pay is not checked here', 'what a middle family can spare']) {
    ok(!views.includes(hard), 'hard words gone from views: ' + hard);
  }
  ok(views.includes('prepaid months'), 'pinned prepaid-months funding line left as pinned');
}
console.log('batch20 long text: all ok');
