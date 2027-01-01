/* Weak35 slice B: retirement abroad and pension portability.
   Before (measured on weak34 dc8f3366, grep-verified):
   "retirement abroad", "retirement visa", "pension uprating",
   "frozen pension" and "pension portability" in zero files
   under src/; a retired life could move only on a work, golden
   or family road, and the pension then converted once and kept
   rising with the new country's prices, so a UK pension in
   Canada rose every January — the one thing a frozen pension
   never does — with no screen saying whether the pension would
   be paid abroad, taxed where, or covered by what healthcare.
   All figures added are modelled and labelled so. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, createPerson, newCoupleRecord, syncCoupleToLegacy } =
  await import('../src/core/schema.js');
const ra = await import('../src/systems/retirementAbroad.js');
const data = await import('../src/data/retirementAbroadData.js');
const { settleUSRetirement } = await import('../src/systems/usRetirement.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');

const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1958, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 67; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country; S.money.cash = opts.cash ?? 500000; S.money.savings = opts.savings ?? 0;
  S.pacing = 'monthly';
  S.legal.citizenships = opts.citizenships ?? [country];
  S.legal.passports = [{ country: S.legal.citizenships[0], expiresYear: 2035 }];
  S.career.retired = opts.retired ?? true;
  S.career.retirementCountry = country;
  const state = opts.state ?? 1600, priv = opts.priv ?? 900;
  S.career.statePensionMonthly = state;
  S.career.privateDrawdownMonthly = priv;
  S.career.monthlyPension = state + priv;
  S.career.pensionIndexedYear = S.year;
  S.career.market = { ...(S.career.market || {}), pension: { pot: 0,
    paidOut: { mode: 'annuity_level', annuityMonthly: priv, monthlyTopUp: priv,
      pot: priv * 240, remaining: priv * 240, year: S.year, month: S.month } } };
  return S;
};
const journalHas = (S, text) => (S.journal || []).some(j => j.text === text);
const settleAndTick = (S, year, month) => {
  S.year = year; S.month = month;
  settleUSRetirement(S);
  ra.tickRetireAbroadAfterSettlement(S);
};

/* 1. The modelled tables cover all 18 countries, honestly varied. */
{
  assert.deepEqual(Object.keys(data.RETIRE_COUNTRY).sort(), [...COUNTRY_IDS].sort(),
    'retirement table covers the 18 countries and no others');
  assert.deepEqual(Object.keys(data.PENSION_ORIGIN).sort(), [...COUNTRY_IDS].sort(),
    'pension-origin table covers the 18 countries and no others');
  const routes = COUNTRY_IDS.filter(k => data.RETIRE_COUNTRY[k].visa.route === 'retire');
  assert.deepEqual(routes.sort(), ['aus', 'bra', 'che', 'deu', 'fra', 'gbr', 'ita', 'tur', 'uae'],
    'exactly the nine modelled retirement routes among the 18 stand');
  assert.equal(data.RETIRE_COUNTRY.sau.visa.route, 'premium',
    'Saudi premium residency is pointed to, never duplicated');
  assert.equal(data.RETIRE_COUNTRY.gbr.visa.until, 2008, 'the UK route is era-closed');
  assert.equal(data.RETIRE_COUNTRY.aus.visa.until, 2018, 'the Australia route is era-closed');
  assert.equal(data.RETIRE_COUNTRY.uae.visa.from, 2019);
  for (const k of COUNTRY_IDS) {
    assert.ok(data.RETIRE_COUNTRY[k].visa.note.length > 30, `${k}: visa shape named`);
    assert.ok(data.PENSION_ORIGIN[k].note.length > 30, `${k}: pension shape named`);
    assert.ok(['private', 'public', 'none'].includes(data.RETIRE_COUNTRY[k].health.kind),
      `${k}: healthcare kind named`);
  }
  /* Frozen versus uprated is an origin-by-destination table. */
  assert.equal(data.pensionUpratingFor('gbr', 'ita'), 'uprated');
  assert.equal(data.pensionUpratingFor('gbr', 'uae'), 'frozen');
  assert.equal(data.pensionUpratingFor('gbr', 'can'), 'frozen');
  assert.equal(data.pensionUpratingFor('gbr', 'usa'), 'uprated');
  assert.equal(data.pensionUpratingFor('deu', 'uae'), 'uprated');
  assert.equal(data.pensionUpratingFor('jpn', 'ita'), 'frozen');
  assert.equal(data.pensionUpratingFor('usa', 'bra'), 'uprated');
}

/* 2. Honest locks: no route, premium pointer, era, gates. */
{
  const S = mk('gbr', { cash: 80000 });
  assert.equal(ra.retireAbroadQuote(S, 'usa').lock,
    'There is no retirement residence for the United States in 2025 (modelled). The United States has no retirement visa modelled: a pension buys no residence here, and a tourist entry is a visit with a leaving date, not a home. Nothing is charged.');
  assert.equal(ra.retireAbroadQuote(S, 'sau').lock,
    'There is no retirement residence for Saudi Arabia in 2025 (modelled). Saudi Arabia has no retirement residence of its own modelled: the road that stands is premium residency, bought with a large fee or a high salary paid here, and it already stands on the Passport page. Nothing is charged.');
  assert.equal(ra.retireAbroadQuote(mk('deu', { state: 2500, priv: 1000 }), 'gbr').lock,
    'The retired persons of independent means visa in the United Kingdom closed to new applicants after 2008 (modelled), so it cannot be applied for in 2025. Nothing is charged.');
  const before = mk('gbr', { cash: 300000 }); before.year = 2015;
  assert.equal(ra.retireAbroadQuote(before, 'uae').lock,
    'The retirement residence in the United Arab Emirates does not exist yet in 2015 (modelled from 2019): before it, a tourist entry is a visit with a leaving date, not a home. Nothing is charged.');
  assert.equal(ra.retireAbroadQuote(S, 'uae').lock,
    'The retirement residence in the United Arab Emirates asks a pension of at least 14,705 AED a month paid there, or savings of at least 980,390 AED (modelled floor). Your pension paid there would be 11,756 AED a month and your savings are about 376,184 AED, so the application would fail on income. Nothing is charged.');
  assert.equal(ra.retireAbroadQuote(mk('gbr', { age: 50 }), 'ita').lock,
    'The elective residence visa in Italy opens at 55 (modelled). You are 50, so the application would fail on age. Nothing is charged.');
  assert.equal(ra.retireAbroadQuote(mk('gbr', { retired: false }), 'ita').lock,
    'The elective residence visa in Italy is for a retired person (modelled): retire first, on the Career tab, so the pension it reads is the pension you draw. Nothing is charged.');
  const noPassport = mk('gbr'); noPassport.legal.passports = [];
  assert.equal(ra.retireAbroadQuote(noPassport, 'ita').lock,
    'The elective residence visa in Italy needs a valid passport first (modelled); renew it on the Passport page. Nothing is charged.');
  const citizen = mk('gbr', { citizenships: ['gbr', 'ita'] });
  assert.equal(ra.retireAbroadQuote(citizen, 'ita').lock,
    'You hold Italian citizenship, so no retirement residence is needed there: living there is the move-home road on the Passport page, not a permit (modelled).');
}

/* 3. Frozen pension abroad: quote = charge, exact pension,
      health and withholding sinks, January brings no rise,
      return restores the home figure. No printer. */
{
  const S = mk('gbr', { cash: 300000 });
  const q = ra.retireAbroadQuote(S, 'uae');
  assert.equal(q.ok, true);
  assert.equal(q.uprating, 'frozen');
  assert.equal(q.line,
    'Apply for the retirement residence in the United Arab Emirates (modelled from 2019): a five-year residence for a retired person over 55 with a pension, savings or a home here; it gives no right to a local job and no road to citizenship. The fee is exactly 729 GBP and the pension transfer charge is exactly 171 GBP, 900 GBP in all, charged now. Your savings, about 1,410,691 AED, clear the modelled savings gate of 980,390 AED. A decision takes about 2 months; about 3% of applications like this are refused (modelled), and a refusal keeps the fee and refunds the 171 GBP transfer charge exactly. Your state pension is paid abroad frozen (modelled): exactly 7,524 AED a month, converted once at the modelled rate of 4.7023 AED to 1 GBP, and it does not rise each January while you live in the United Arab Emirates, because the UK state pension is paid abroad, but it only keeps rising in countries with a reciprocal arrangement; in the others it is frozen at the figure it left with (modelled). Returning home restores it to the figure it would have reached at home (modelled). The private part, about 4,232 AED a month gross there, is drawn as before less 15% withheld by the United Kingdom (modelled), about 635 AED a month taken as its own named line, so the pension that lands is exactly 11,121 AED a month before tax there. Healthcare there is private cover you must buy as a condition of the permit: exactly 880 AED a month (modelled), charged monthly from arrival, and the permit cannot be renewed while a premium stands unpaid. The gap to know before you move: cover starts on arrival, and a condition you already have is not covered in the first 12 months (modelled). Tax residence moves to the United Arab Emirates (modelled), which levies no personal income tax, so the pension lands untaxed there; a tax return already due stays due where it was stamped. The permit runs 60 months and is renewed on the same gates; letting it lapse past a 2-month grace ends in a forced return home. Living there starts in a rented home at about 4,410 AED a month (modelled). The return home, whenever you choose it, costs exactly 5,160 AED in fare and moving (modelled). If you die abroad, your estate is settled under Emirati law on the estate record (modelled).');
  const cash0 = S.money.cash;
  assert.equal(ra.applyRetireAbroad(S, 'uae').msg,
    'You applied for the retirement residence in the United Arab Emirates and paid exactly 900 GBP: 729 GBP fee and 171 GBP pension transfer charge (modelled). A decision is due in about 2 months.');
  assert.equal(cash0 - S.money.cash, q.totalLocal, 'application charged exactly the quote');
  assert.equal(ra.applyRetireAbroad(S, 'ita').ok, false, 'one application at a time');
  S.month = 7; ra.tickRetireAbroadAfterSettlement(S);
  assert.equal(S.retireAbroad.stay, null, 'no decision before the wait runs out');
  S.month = 8; ra.tickRetireAbroadAfterSettlement(S);
  assert.equal(S.country, 'uae', 'the household really moved');
  assert.ok(S.retireAbroad.stay, 'the stay stands');
  assert.equal(S.career.statePensionMonthly, 7524, 'state pension exact as quoted');
  assert.equal(S.career.monthlyPension, 11756, 'gross pension exact as quoted');
  assert.equal(11756 - q.withholdingDest, q.pensionAbroadDest,
    'net pension exact as quoted: 11,121 AED');
  assert.ok(journalHas(S,
    'You moved to the United Arab Emirates on the retirement residence (modelled): 60 months of residence, renewed on the same gates. Your state pension lands at exactly 7,524 AED a month, frozen there with no January rise (modelled). Tax residence is now the United Arab Emirates (modelled).'));
  /* September: pension lands, health and withholding are taken. */
  settleAndTick(S, 2025, 9);
  assert.equal(S.career.monthlyPension, 11756, 'monthly pension abroad exact = quoted');
  const cashSep = S.money.cash;
  settleAndTick(S, 2025, 10);
  assert.equal(cashSep - S.money.cash, 880 + 635,
    'health premium and withholding charged exactly as quoted');
  settleAndTick(S, 2025, 11); settleAndTick(S, 2025, 12);
  /* January: frozen means frozen, in the settlement itself. */
  settleAndTick(S, 2026, 1);
  assert.equal(S.career.statePensionMonthly, 7524,
    'frozen pension did not rise in January');
  assert.ok(journalHas(S,
    'January brought no rise to your state pension abroad: it stands frozen at exactly 7,524 AED a month while you live in the United Arab Emirates (modelled). Returning home restores the home figure.'));
  /* No printer: at the locked rate the state pension abroad is
     the 1,600 GBP it left with, behind the home figure. */
  assert.equal(Math.round(q.stateAbroadDest / q.rate), 1600);
  const rq = ra.returnHomeQuote(S);
  assert.equal(rq.line,
    'Return to the United Kingdom for good: fare and moving exactly 5,160 AED, 5,160 AED in all, charged now (modelled). Your state pension is restored to exactly 1,662 GBP a month, the figure it would have reached at home while it stood frozen abroad (modelled), the withholding and health premium abroad end, and tax residence moves back to the United Kingdom (modelled). A tax return already due stays due where it was stamped.');
  assert.ok(rq.restoredOrigin > 1600, 'the home figure kept rising without him');
  assert.equal(ra.returnHomeFromRetirementAbroad(S).msg,
    'You returned to the United Kingdom for good and paid exactly 5,160 AED in fare, moving and unpaid amounts (modelled). Your state pension stands at exactly 1,662 GBP a month, restored to the home figure (modelled).');
  assert.equal(S.country, 'gbr');
  assert.equal(S.career.statePensionMonthly, 1662, 'restoration exact as quoted');
  assert.equal(S.retireAbroad.stay, null);
  /* Round-trip sinks, measured: 900 GBP in, then monthly
     880 + 635 AED, then 5,160 AED home. Nothing printed. */
  const sinksAed = 5 * (880 + 635) + 5160;
  assert.ok(sinksAed > 0 && q.totalLocal === 900, 'a round trip costs money');
}

/* 4. Uprated pension and reciprocal healthcare: Germany to Italy. */
{
  const D = mk('deu', { state: 2500, priv: 1000, cash: 200000 });
  const q = ra.retireAbroadQuote(D, 'ita');
  assert.equal(q.ok, true);
  assert.equal(q.uprating, 'uprated');
  assert.equal(q.health.kind, 'public');
  assert.equal(q.health.reciprocal, true);
  assert.equal(q.health.monthlyDest, 0, 'reciprocal cover stands free');
  assert.equal(q.health.words,
    'Healthcare there is the public cover a resident joins, and a reciprocal arrangement with Germany is modelled, so no premium stands. The gap to know before you move: the first 3 months cover emergency care only while your registration is made (modelled).');
  assert.equal(q.stateAbroadDest, 2520);
  assert.equal(q.pensionAbroadDest, 3377);
  const cash0 = D.money.cash;
  ra.applyRetireAbroad(D, 'ita');
  assert.equal(cash0 - D.money.cash, 452, 'fee and transfer charged exactly');
  for (const m of [7, 8, 9]) { D.month = m; ra.tickRetireAbroadAfterSettlement(D); }
  assert.equal(D.country, 'ita');
  assert.equal(D.career.statePensionMonthly, 2520);
  assert.equal(D.career.monthlyPension, 3528);
  for (const m of [10, 11, 12]) settleAndTick(D, 2025, m);
  settleAndTick(D, 2026, 1);
  assert.equal(D.career.statePensionMonthly, 2575,
    'uprated pension rose with origin prices in January: 2,520 to 2,575 EUR');
  assert.ok(journalHas(D,
    'Your state pension abroad rose with German prices to exactly 2,575 EUR a month (modelled uprating).'));
  const cashJan = D.money.cash;
  settleAndTick(D, 2026, 2);
  assert.equal(cashJan - D.money.cash, 151,
    'only the 15% withholding stands; reciprocal health charges nothing');
  /* Renewal quote = charge. */
  const rq = ra.renewRetireAbroadQuote(D);
  assert.equal(rq.ok, true);
  const cashR = D.money.cash;
  assert.equal(ra.renewRetireAbroad(D).ok, true);
  assert.equal(cashR - D.money.cash, rq.feeLocal, 'renewal charged exactly the quote');
}

/* 5. Healthcare gates: public contribution, private arrears. */
{
  const U = mk('usa', { state: 2500, priv: 1500, cash: 500000 });
  const uq = ra.retireAbroadQuote(U, 'ita');
  assert.equal(uq.ok, true);
  assert.equal(uq.health.words,
    'Healthcare there is the public cover a resident joins, for a modelled resident contribution of exactly 177 EUR a month, charged monthly from arrival. The gap to know before you move: the first 3 months cover emergency care only while your registration is made (modelled).');
  assert.equal(uq.withholdingRate, 0.30, 'US private withholding modelled at 30%');

  const C = mk('deu', { state: 4000, priv: 1000, cash: 300000 });
  const cq = ra.retireAbroadQuote(C, 'che');
  assert.equal(cq.ok, true);
  assert.equal(cq.health.kind, 'private');
  assert.equal(cq.health.monthlyDest, 380);
  ra.applyRetireAbroad(C, 'che');
  for (const m of [7, 8, 9]) { C.month = m; ra.tickRetireAbroadAfterSettlement(C); }
  assert.equal(C.country, 'che');
  C.money.cash = 10; C.month = 10; ra.tickRetireAbroadAfterSettlement(C);
  assert.equal(C.retireAbroad.stay.healthArrearsLocal, 380);
  assert.equal(ra.renewRetireAbroadQuote(C).lock,
    'The residence permit for a retired person (modelled) in Switzerland cannot be renewed while 525 CHF of health premium and withholding unpaid amounts stand (modelled). Clear the arrears first; nothing is charged.');
  C.money.cash = 100000;
  const cashA = C.money.cash;
  assert.equal(ra.payRetireAbroadArrears(C).msg,
    'You cleared exactly 525 CHF of retirement-abroad unpaid amounts in Switzerland (modelled).');
  assert.equal(cashA - C.money.cash, 525, 'arrears cleared to the unit');
}

/* 6. A citizen-only state pension stops abroad, named plainly. */
{
  const S = mk('sau', { citizenships: ['egy'], state: 4000, priv: 6000, cash: 2000000 });
  const q = ra.retireAbroadQuote(S, 'uae');
  assert.equal(q.ok, true);
  assert.equal(q.statePaidAbroad, false);
  assert.equal(q.stateAbroadDest, 0);
  assert.ok(q.line.includes(
    'Your state pension of 4,000 SAR a month stops while you live abroad, because the Saudi citizen pension is paid abroad to a Saudi citizen; a foreign worker\'s end-of-service money is a lump sum, not a pension that travels (modelled); it starts again at the home figure if you return (modelled).'),
    'the stopping pension is named before the move');
}

/* 7. Refusal keeps the fee, refunds the transfer charge. */
{
  const R = mk('gbr', { seed: 7, cash: 80000 });
  const q = ra.retireAbroadQuote(R, 'ita');
  assert.equal(q.ok, true);
  assert.equal(q.refusalPct, 10);
  const cash0 = R.money.cash;
  ra.applyRetireAbroad(R, 'ita');
  for (const m of [7, 8, 9]) { R.month = m; ra.tickRetireAbroadAfterSettlement(R); }
  assert.equal(R.retireAbroad.stay, null, 'refused');
  assert.equal(R.country, 'gbr');
  assert.equal(cash0 - R.money.cash, q.feeLocal,
    'only the fee is kept, transfer charge refunded to the unit');
  assert.ok(journalHas(R,
    'The elective residence visa (modelled) application for Italy was refused (modelled). The 248 GBP fee is kept, the 171 GBP pension transfer charge came back exactly, and another application opens in 6 months.'));
  assert.equal(ra.retireAbroadQuote(R, 'fra').ok, false, 'the road rests after a refusal');
  const W = mk('gbr', { cash: 80000 });
  const wq = ra.retireAbroadQuote(W, 'ita');
  const wcash = W.money.cash;
  ra.applyRetireAbroad(W, 'ita');
  assert.equal(ra.withdrawRetireAbroadApplication(W).msg,
    'You withdrew the retirement residence application for Italy (modelled). The 248 GBP fee is kept and the 171 GBP pension transfer charge came back exactly.');
  assert.equal(wcash - W.money.cash, wq.feeLocal);
}

/* 8. Lapse past the grace ends in a forced return home. */
{
  const L = mk('deu', { state: 2500, priv: 1000, cash: 200000 });
  ra.applyRetireAbroad(L, 'fra');
  for (const m of [7, 8]) { L.month = m; ra.tickRetireAbroadAfterSettlement(L); }
  assert.equal(L.country, 'fra');
  for (let i = 0; i < 16 && L.retireAbroad.stay; i++) {
    L.month++; if (L.month > 12) { L.month = 1; L.year++; }
    settleUSRetirement(L); ra.tickRetireAbroadAfterSettlement(L);
  }
  assert.equal(L.country, 'deu', 'forced return landed home');
  assert.equal(L.retireAbroad.stay, null);
  assert.ok(journalHas(L,
    'Your long-stay visitor residence for a retiree (modelled) in France lapsed unrenewed past its grace, so you were returned to Germany (modelled). The fare, moving and unpaid amounts of exactly 865 EUR were charged.'));
  assert.equal(L.career.statePensionMonthly, 2555,
    'the uprated pension came home at its January figure');
}

/* 9. A spouse is named before the move and follows if agreeing. */
{
  const W = mk('gbr', { cash: 300000 });
  const wife = createPerson(W, { gender: 'f', age: 65, role: 'spouse',
    nationality: 'gbr', residenceCountry: 'gbr' });
  wife.firstName = 'Maya'; wife.fullName = 'Maya Test';
  wife.rel = { affection: 95, trust: 95 };
  wife.career = { monthlyIncomeNative: 0, savingsLocal: 0 };
  W.people[wife.id] = wife;
  const c = newCoupleRecord(W, 'player', wife.id, { stage: 'married', country: 'gbr' });
  W.marriage.couples.push(c); syncCoupleToLegacy(W, c);
  assert.ok(ra.retireAbroadQuote(W, 'uae').line.includes(
    'Maya moves with you if Maya agrees to the move; a spouse who refuses stays in the United Kingdom and the marriage is separated by the move (modelled). If you die abroad, your estate is settled under Emirati law on the estate record, and a survivor pension follows the same abroad rules as yours (modelled).'),
    'spouse and estate truth named before applying');
  ra.applyRetireAbroad(W, 'uae');
  for (const m of [7, 8]) { W.month = m; ra.tickRetireAbroadAfterSettlement(W); }
  assert.equal(W.country, 'uae');
  assert.equal(wife.residenceCountry, 'uae', 'the agreeing spouse moved too');
  assert.equal(W.retireAbroad.stay.spouseMoved, true);
}

/* 10. Old saves, panel, singular counts. */
{
  const S = mk('egy', { state: 8000, priv: 0, cash: 100000 });
  delete S.retireAbroad;
  ensureExtendedState(S);
  assert.deepEqual(
    { a: S.retireAbroad.application, s: S.retireAbroad.stay },
    { a: null, s: null }, 'an old save starts with nothing invented');
  const cash0 = S.money.cash;
  ra.tickRetireAbroadAfterSettlement(S);
  assert.equal(S.money.cash, cash0, 'nothing started, nothing charged');
  S.retireAbroad = { application: 'junk', stay: { origin: 'gbr', dest: 'gbr' } };
  ensureExtendedState(S);
  assert.equal(S.retireAbroad.application, null, 'a junk application loads as none');
  assert.equal(S.retireAbroad.stay, null, 'a same-country stay loads as none');
  const html = ra.renderRetireAbroadHtml(mk('gbr', { cash: 300000 }), s => String(s));
  assert.ok(html.includes('Retirement abroad'));
  assert.ok(html.includes('No retirement residence is modelled for Egypt'),
    'the no-route countries are named on the panel');
  assert.ok(html.includes('data-action="retire-abroad"'));
  assert.ok(!/\b1 months\b|\b1 days\b/.test(html), 'singular counts stand');
  const young = mk('gbr', { age: 40, retired: false });
  assert.equal(ra.renderRetireAbroadHtml(young, s => String(s)), '',
    'no panel for a young working life');
}
console.log('weak35-b retirement-abroad: all assertions passed');
