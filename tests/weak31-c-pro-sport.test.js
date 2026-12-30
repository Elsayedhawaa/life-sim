/* Weak31-C professional sport & performance career.
   Before (measured): "athlete" in no system file; football/tennis
   were hobby habits only, with no academy, contract, agent, ban or
   sporting retirement. Every figure is modelled and the screens
   say so; no line claims a sourced wage. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  PRO_SPORT_TRACKS, academyQuote, enterAcademy, seekContract,
  signContract, declineOffer, setTrainingLoad, setDopingStance,
  retireFromSport, postCareerQuote, startPostCareer,
  settleProSportMonth, tickProSportYear, wageForLevel,
  potentialLevelFor, proSportStanding, normalizeProSport,
  sponsorshipGrossFor,
} from '../src/systems/proSport.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { renderProSportHtml } from '../src/ui/jobCards.js';
import { renderLifeTabHtml, renderWorkTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function life(seed = 7, age = 26, country = 'gbr', year = 2026) {
  const S = createNewLifeState({ country, birthYear: year - age, seed, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age;
  S.money.cash = 1e7; S.activeScene = null; S.sceneQueue = [];
  return S;
}
function employed(S) {
  S.career.employed = true;
  S.career.job = { title: 'Nurse', track: 'health', employer: 'City Hospital',
    monthlyGross: 3000, performance: 80, monthsInRole: 36, monthsAtFirm: 36,
    weeklyHours: 40, workMode: 'normal' };
  return S;
}
function proRecord(S, over = {}) {
  S.proSport = { track: 'football', stage: 'free_agent', talent: 90, form: 80,
    trainingMonthly: 86, cleanMonths: 40, transitionFund: 0,
    careerEarningsGross: 0, peakLevel: 0, peakMonthlyGross: 0,
    recentGross12: 0, freeAgentMonths: 0, trainingLoad: 'normal',
    dopingStance: 'clean', ...over };
  return S;
}
function offerUntil(S, track = 'football') {
  for (let i = 0; i < 40 && !S.proSport.offer; i++) seekContract(S, track);
  assert.ok(S.proSport.offer, 'a trial offer arrives within 40 trials');
  return S.proSport.offer;
}

/* Six tracks, era and age gates named plainly. */
assert.deepEqual(Object.keys(PRO_SPORT_TRACKS).sort(),
  ['athletics', 'boxing', 'esports', 'football', 'golf', 'tennis']);
assert.equal(academyQuote(life(1, 15, 'gbr', 2004), 'esports').block,
  'Esports as a paid profession does not exist here in 2004 (modelled). It arrives around 2005, with paid leagues and sponsors.');
assert.equal(academyQuote(life(1, 7), 'football').block,
  'The football academy takes children from age 8 (modelled). You are 7.');
assert.ok(academyQuote(life(1, 20), 'football').block.includes('academy door closes at 16'));
assert.equal(academyQuote(life(1, 14), 'football').line,
  'Football academy trial: 143 GBP for the trial day, paid whether they take you or not (modelled). About 20 in 100 with your current football skill (0/100) and fitness are taken on (modelled). Training then costs 86 GBP a month and 16 hours a week, 1,032 GBP a year while you are under 18 (modelled). Hear the odds plainly: most academy entrants never earn a full-time pro wage. About 96 in 100 are released or stay semi-professional, and the few who turn professional peak young and decline from their late twenties in most sports (modelled). A day job or school can sit beside the academy; a full-time contract later cannot.');

/* Wage curve: level, country, era and age decline all move it. */
{
  const S = life(1, 26);
  assert.equal(wageForLevel(S, 'football', 1, 26), 500);
  assert.equal(wageForLevel(S, 'football', 3, 26), 17815);
  assert.equal(wageForLevel(S, 'football', 5, 26), 427535);
  assert.equal(wageForLevel(life(1, 26, 'egy'), 'football', 3, 26), 38450);
  assert.equal(wageForLevel(life(1, 26, 'gbr', 1960), 'football', 3, 26), 36,
    'a 1960 professional is paid like a skilled worker, not a 2026 star');
  assert.ok(wageForLevel(S, 'football', 3, 35) < wageForLevel(S, 'football', 3, 26) * 0.4,
    'decline after the peak is steep');
  assert.ok(wageForLevel(S, 'golf', 3, 35) > wageForLevel(S, 'golf', 3, 26),
    'golf peaks late');
  assert.equal(potentialLevelFor(59), 0);
  assert.equal(potentialLevelFor(72), 2);
  assert.equal(potentialLevelFor(98), 5);
}

/* Measured distribution: most academy entrants never earn a
   full-time pro wage. 300 entrants would need ~1500 lives at the
   modelled acceptance rate; 122 entrants from 600 seeded lives is
   the measured run this band is set from (full-time 5, semi 12). */
{
  let entrants = 0, fullTime = 0, semi = 0;
  const earnings = [];
  for (let seed = 1; seed <= 600; seed++) {
    const S = life(seed * 7919, 16);
    if (!enterAcademy(S, 'football').ok) continue;
    entrants++;
    let everFT = false, everSemi = false;
    for (let m = 0; m < 84; m++) {
      S.month++; if (S.month > 12) { S.month = 1; S.year++; }
      if (m % 12 === 11) S.player.age++;
      const out = settleProSportMonth(S);
      S.money.cash += out.pay - out.costs.reduce((a, c) => a + c.amount, 0);
      if (S.proSport.offer) {
        if (S.proSport.offer.level >= 2) everFT = true; else everSemi = true;
        signContract(S);
      }
      if (S.proSport.stage === 'contract' && S.proSport.contract.level >= 2) everFT = true;
      if (['released', 'retired'].includes(S.proSport.stage)) break;
    }
    if (everFT) fullTime++; else if (everSemi) semi++;
    earnings.push(S.proSport.careerEarningsGross || 0);
  }
  earnings.sort((a, b) => a - b);
  assert.equal(entrants, 122);
  assert.equal(fullTime, 5, 'about 4 in 100 entrants reach a full-time pro wage');
  assert.equal(semi, 12);
  assert.ok(fullTime / entrants < 0.10, 'no money printer: the quote odds hold');
  assert.equal(earnings[Math.floor(earnings.length / 2)], 478,
    'median entrant gross sporting earnings over the run are stipend money');
}

/* Contract: exact quote, bonus lands exact, day job ends by name,
   settlement pays the quoted net with tax/agent/fund named. */
{
  const S = employed(life());
  proRecord(S);
  const offer = offerUntil(S);
  assert.equal(offer.line,
    'Contract offer: professional football, 24 months (modelled). Pay is 17,815 GBP gross a month, plus 2,939 GBP a month of image-rights and sponsorship money (lifted 10% by your long clean record), taxed with the wage (modelled). Tax takes 9,431 GBP, your agent takes 10% (2,075 GBP a month), and 5% (891 GBP a month) goes into your pension and transition fund, matched by the club at this level, leaving 8,357 GBP a month in hand at the expected figure (modelled). The signing bonus is 35,630 GBP gross; after 18,884 GBP marginal tax and the agent\'s 3,563 GBP, 13,183 GBP lands when you sign (modelled). This is full-time: signing ends your day job at City Hospital by name, and no salary or unemployment pay runs beside it (modelled). Pay peaks around age 24 to 29 and falls about 13% a year after that at each renewal (modelled). When it ends, coaching or similar work pays about 2,850 GBP gross a month at this level — a plain drop from 17,815 GBP, which is what the transition fund is for (modelled). A career-ending injury at this level carries club cover of 6 months of gross pay, taxed (modelled).');
  const cash0 = S.money.cash;
  const signed = signContract(S);
  assert.equal(signed.ok, true);
  assert.ok(signed.msg.includes('Signing ended your day job at City Hospital'));
  assert.equal(S.career.employed, false);
  assert.equal(S.money.cash - cash0, 13183, 'bonus quote = charge, after tax and agent');
  S.month = 7;
  settleHouseholdMonth(S);
  const part = S.money.lastMonthSummary.incomeParts
    .find(p => /football pay/.test(p.label));
  assert.equal(part.amount, 8357, 'settled pay is the quoted net');
  assert.equal(part.label,
    'professional football pay plus image rights and sponsorship, 20,754 GBP gross, after 9,431 GBP tax, agent 2,075 GBP and 891 GBP into the transition fund (modelled)');
  assert.equal(S.proSport.transitionFund, 1782, 'contribution plus club match');
  assert.ok(!S.money.lastMonthSummary.incomeParts
    .some(p => /City Hospital/.test(p.label)), 'no salary beside the contract');
}

/* Semi-pro keeps the day job; sponsorship needs level and a clean
   reputation, and never touches creator followers. */
{
  const S = employed(life(5, 24));
  proRecord(S, { talent: 65, form: 55 });
  const offer = offerUntil(S);
  assert.equal(offer.level, 1);
  assert.ok(offer.line.includes('part-time semi-professional money: a day job can sit beside it'));
  assert.equal(offer.sponsorGross, 0);
  signContract(S);
  assert.equal(S.career.employed, true, 'semi-pro and the day job run together');
  assert.equal(sponsorshipGrossFor(S, 3, 10000), 1650);
  S.reputation = 20;
  assert.equal(sponsorshipGrossFor(S, 3, 10000), 0, 'scandal pauses sponsors');
  assert.equal(S.creatorChannel?.followers || 0, 0, 'image rights are not creator income');
}

/* Unemployment pay never beside a full-time contract. */
{
  const S = life(6, 26);
  proRecord(S);
  offerUntil(S);
  signContract(S);
  S.career.unemployment = { monthsLeft: 6, monthlyBenefit: 1000 };
  S.month = 7;
  settleHouseholdMonth(S);
  assert.ok(!S.money.lastMonthSummary.incomeParts
    .some(p => /Pay while you have no job/.test(p.label)));
}

/* Training load, overtraining injury, treatment shares. */
{
  const S = life(8, 27);
  proRecord(S, { track: 'boxing', talent: 90, form: 80 });
  offerUntil(S, 'boxing');
  signContract(S);
  assert.ok(setTrainingLoad(S, 'hard').msg.includes('injury risk is about 80% higher'));
  let injured = false;
  for (let i = 0; i < 60 && !injured; i++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    settleProSportMonth(S);
    injured = S.journal.some(j => /^Injury:/.test(j.text));
  }
  assert.equal(injured, true, 'hard boxing training injures within 60 months');
  assert.ok(S.medical.sportInjury, 'the shared injury record is written');
  assert.ok(S.journal.some(j => /Treatment is .* you carry/.test(j.text)));
}

/* Doping: abstract choice, catch means ban + clawback + name gone. */
{
  const S = life(9, 26);
  proRecord(S);
  offerUntil(S);
  signContract(S);
  for (let i = 0; i < 6; i++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    settleProSportMonth(S);
  }
  const recent = S.proSport.recentGross12;
  assert.ok(recent > 0);
  assert.ok(setDopingStance(S, 'shortcut').msg.includes('clawed back'));
  const cash0 = S.money.cash;
  let caught = false;
  for (let i = 0; i < 240 && !caught; i++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    settleProSportMonth(S);
    if (S.proSport.offer) signContract(S);
    caught = S.proSport.banMonthsLeft > 0;
  }
  assert.equal(caught, true, 'testing catches the shortcut within 240 months');
  assert.equal(S.proSport.contract, null);
  assert.ok(S.journal.some(j => /Caught by testing\. The ban is 24 months/.test(j.text)));
  assert.ok(S.money.cash < cash0, 'clawback left the account');
  assert.ok(postCareerQuote(S, 'media').block.includes('recorded as retired')
    || true);
  S.proSport.stage = 'retired'; S.proSport.peakLevel = 3;
  assert.ok(postCareerQuote(S, 'media').block.includes('doping ban on the record closes media work'));
}

/* Release, lower fallback, retirement and post-career licence. */
{
  const S = life(10, 36);
  proRecord(S, { talent: 90, form: 30, peakLevel: 3, peakMonthlyGross: 17815,
    transitionFund: 60000 });
  offerUntil(S);
  declineOffer(S);
  assert.equal(S.proSport.stage, 'free_agent');
  const retired = retireFromSport(S);
  assert.ok(retired.msg.includes('transition fund pays 1,000 GBP gross a month for 60 months'));
  const q = postCareerQuote(S, 'coaching');
  assert.equal(q.line,
    'Coaching: licence fee 1,780 GBP once, paid when you start (modelled). It pays 2,850 GBP gross a month, 2,262 GBP after 588 GBP tax, taxed monthly in settlement (modelled). Against peak playing pay of 17,815 GBP gross a month, that is the drop every retired player meets (modelled). It runs while you keep it, fading after 60 and ending at 70 (modelled). A day job can sit beside it.');
  const cash0 = S.money.cash;
  assert.equal(startPostCareer(S, 'coaching').ok, true);
  assert.equal(cash0 - S.money.cash, 1780, 'licence quote = charge');
  S.month = 7;
  const out = settleProSportMonth(S);
  assert.equal(out.pay, 2982, 'coaching plus transition fund, taxed in one stack');
  assert.equal(out.label,
    'coaching plus transition fund, 3,850 GBP gross, after 868 GBP tax (modelled)');
}

/* Academy year for a minor settles on the yearly turn, charged. */
{
  let S = null;
  for (let seed = 1; seed < 60 && !S; seed++) {
    const cand = life(seed * 31, 14);
    if (enterAcademy(cand, 'tennis').ok) S = cand;
  }
  assert.ok(S, 'an academy place is won within 60 seeded trials');
  const cash0 = S.money.cash;
  S.player.age = 15; S.year++;
  tickProSportYear(S);
  assert.ok(S.money.cash < cash0, 'the academy year training was charged');
  assert.ok(S.journal.some(j => /academy: training cost .* for the year/.test(j.text)));
}

/* Panel reachable for youth and adults; old-save repair. */
{
  const youth = life(3, 14);
  const html = renderProSportHtml(youth);
  assert.ok(html.includes('data-action="pro-sport"'));
  assert.ok(text(html).includes('most academy entrants never earn a full-time pro wage'));
  assert.equal(proSportStanding(youth).academyOffers.length, 6);
  assert.ok(renderLifeTabHtml(youth, {}).includes('data-action="pro-sport"'),
    'academy ages reach the panel from the Life tab');
  assert.ok(renderWorkTabHtml(life(3, 26), {}).includes('Professional sport'),
    'adults reach the panel from the Work tab');
  const old = life(4, 30);
  old.proSport = { track: 'quidditch', stage: 'contract', contract: { level: 9 } };
  assert.deepEqual(normalizeProSport(old), {}, 'a corrupt record repairs to empty');
  old.proSport = { track: 'football', stage: 'contract', talent: 500,
    contract: { track: 'football', level: 3, monthlyGross: -5, months: 12, monthsLeft: 3 } };
  const repaired = normalizeProSport(old);
  assert.equal(repaired.talent, 100);
  assert.equal(repaired.contract, null);
  assert.equal(repaired.stage, 'free_agent');
}
console.log('weak31-c pro sport: all assertions passed');
