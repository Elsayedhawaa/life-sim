/* Weak25 slice D: crypto/speculative assets + charity foundation /
   volunteering residuals.
   Before (measured on e6d504cf): crypto was two rows (BTC from 2011,
   ETH from 2016) offered in every country including Egypt and Saudi
   Arabia, at a flat +28%/+24% mean forever, no fee, no custody, a
   -42% return floor, ETH paying a 3.2% "dividend" from 2016, and
   every non-bond purchase announcing it "matures in null months".
   Giving was a will percentage and a doorstep event: no foundation,
   no direct donation action, no cause, no relief, no record read
   back, and volunteering was one free generic habit with no hours,
   cause or streak recorded. All figures added here are modelled
   and labelled so on screen. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const fin = await import('../src/data/megaFinanceAndMarkets.js');
const giv = await import('../src/systems/givingLife.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 35; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country; S.money.cash = opts.cash ?? 5000000; S.pacing = 'monthly';
  return S;
};
const asset = id => fin.GLOBAL_MARKET_ASSETS.find(a => a.id === id);

/* 1. Era gates: nothing crypto before it exists. */
{
  assert.equal(asset('cry_btc').availableFrom, 2011, 'Bitcoin is buyable from 2011, not 2009 and not 1960');
  assert.equal(asset('cry_stable').availableFrom, 2015, 'dollar tokens arrive in the mid-2010s');
  assert.equal(asset('cry_alt').availableFrom, 2017, 'the altcoin basket arrives with the 2017 wave');
  assert.equal(asset('cry_meme').availableFrom, 2021, 'meme coins arrive in 2021');
  const S = mk('usa', { year: 2008 });
  assert.equal(cls.investInMarketAsset(S, 'cry_btc', 1000).msg,
    'Bitcoin (BTC) Digital Asset launched in 2011.', 'a 2008 life cannot buy Bitcoin');
  assert.equal(fin.marketAssetsFor(mk('usa', { year: 2010 })).filter(a => a.kind === 'crypto').length, 0,
    'no crypto is offered in 2010');
  assert.deepEqual(fin.marketAssetsFor(mk('usa')).filter(a => a.kind === 'crypto').map(a => a.id),
    ['cry_btc', 'cry_eth', 'cry_stable', 'cry_alt', 'cry_meme'],
    'five speculative rows are offered in the USA in 2025');
}

/* 2. Country bans where modelled; selling to get out stays open. */
{
  for (const c of ['egy', 'sau']) {
    const S = mk(c);
    assert.equal(fin.marketAssetsFor(S).filter(a => a.kind === 'crypto').length, 0,
      `no crypto is offered in ${c} in 2025`);
    const r = cls.investInMarketAsset(S, 'cry_btc', 100000);
    assert.equal(r.ok, false, `buying crypto in ${c} is refused`);
    assert.equal(S.money.cash, 5000000, `the refused ${c} purchase charged nothing`);
  }
  assert.equal(cls.investInMarketAsset(mk('egy'), 'cry_btc', 1000).msg,
    'Crypto dealing is not licensed in Egypt (modelled): the central bank warned against it in 2018 and dealing without a licence is barred, so no exchange here will sell it to you. Coins you already hold can still be sold to get out.',
    'the Egypt refusal names the modelled ban whole');
  assert.equal(cls.investInMarketAsset(mk('sau'), 'cry_btc', 1000).msg,
    'Crypto is not offered in Saudi Arabia (modelled): the central bank warned against it in 2018 and no retail exchange is licensed, so there is nowhere here to buy it. Coins you already hold can still be sold to get out.',
    'the Saudi refusal names the modelled restriction whole');
  /* Before the ban it was on offer; the UAE licensed exchanges. */
  assert.ok(fin.marketAssetsFor(mk('egy', { year: 2017 })).some(a => a.id === 'cry_btc'),
    'Bitcoin was offered in Egypt in 2017, before the modelled ban');
  assert.ok(fin.marketAssetsFor(mk('uae')).some(a => a.id === 'cry_btc'),
    'Bitcoin is offered in the UAE in 2025, where exchanges are licensed');
  const S = mk('egy');
  S.investments = [{ assetId: 'cry_btc', name: 'Bitcoin (BTC) Digital Asset', kind: 'crypto', valueLocal: 100000, costBasisLocal: 80000, custody: 'exchange', lots: [{ principal: 80000, valueLocal: 100000, boughtAbs: 2020 * 12 }] }];
  const sold = cls.liquidateMarketAsset(S, 'cry_btc');
  assert.equal(sold.ok, true, 'an Egyptian holder can still sell to get out');
  /* Weak29-A repin: the gain tax is named 'capital gains tax
     (modelled)', the same words every other sale uses, where it
     read 'tax on the gain'. Amounts unchanged: 1,900 on the gain. */
  assert.equal(sold.msg, 'Sold Bitcoin (BTC) Digital Asset for 97,100 EGP after 1,000 EGP exchange fee and spread (modelled) and 1,900 EGP capital gains tax (modelled)!',
    'the exit sale pays the modelled fee and the modelled gain tax');
}

/* 3. Quote = charge, fee is a real loss, no "null months". */
{
  const S = mk('usa');
  const q = cls.marketBuyQuote(S, 'cry_btc', 100000);
  assert.deepEqual([q.amount, q.fee, q.credited], [100000, 1000, 99000],
    'the buy quote charges 100,000, takes a modelled 1,000 fee and credits 99,000 of coins');
  const r = cls.investInMarketAsset(S, 'cry_btc', 100000);
  assert.equal(r.msg, 'Invested 100,000 USD in Bitcoin (BTC) Digital Asset! The exchange fee and spread took 1,000 USD (modelled 1%), so 99,000 USD of coins landed, held on the exchange.',
    'the purchase sentence states the fee and what landed, whole');
  assert.equal(S.money.cash, 4900000, 'cash fell by exactly the quoted amount');
  assert.equal(S.investments[0].valueLocal, 99000, 'the position holds what the quote credited');
  assert.equal(S.investments[0].costBasisLocal, 100000, 'the cost basis is the full amount, so the fee must be earned back');
  assert.equal(S.investments[0].custody, 'exchange', 'new coins sit on the exchange by default');
  assert.ok(!r.msg.includes('null'), 'no purchase announces a null maturity any more');
  const S2 = mk('usa');
  const r2 = cls.investInMarketAsset(S2, 'idx_sp500', 100000);
  assert.ok(!r2.msg.includes('null') && !r2.msg.includes('matures'),
    'a non-bond, non-crypto purchase claims no maturity');
  assert.equal(S2.investments[0].valueLocal, 100000, 'other market assets keep their no-fee shape');
  const sq = cls.marketSellQuote(S, 'cry_btc');
  assert.deepEqual([sq.gross, sq.fee, sq.gainTax, sq.proceeds], [99000, 990, 0, 98010],
    'the sell quote takes the modelled fee and no tax on a loss');
  const cashBefore = S.money.cash;
  const sold = cls.liquidateMarketAsset(S, 'cry_btc');
  assert.equal(S.money.cash - cashBefore, sq.proceeds, 'the sale paid exactly the quoted proceeds');
  assert.equal(sold.msg, 'Sold Bitcoin (BTC) Digital Asset for 98,010 USD after 990 USD exchange fee and spread (modelled)!',
    'the sale sentence states the fee whole');
}

/* 4. No printer: drift decays, crash years bite, meme drift is
      negative, a dollar token can lose its peg. */
{
  assert.equal(fin.marketAssetYield(asset('cry_btc'), 2012), 0.60, 'early Bitcoin drift is the once-only re-rating');
  assert.equal(fin.marketAssetYield(asset('cry_btc'), 2025), 0.08, 'modern Bitcoin drift is equity-like, not +28% forever');
  assert.equal(fin.marketAssetYield(asset('cry_eth'), 2025), 0.07, 'modern Ethereum drift is equity-like');
  assert.ok(fin.marketAssetYield(asset('cry_meme'), 2025) < 0, 'meme coins drift down');
  assert.equal(fin.cryptoAnnualReturn(asset('cry_btc'), 2025, 0, 0), -0.85,
    'a Bitcoin crash year can take 85%, past the old -42% floor');
  assert.equal(fin.cryptoAnnualReturn(asset('cry_alt'), 2025, 0, 0), -0.95,
    'an altcoin crash year can nearly wipe out');
  assert.equal(fin.cryptoAnnualReturn(asset('cry_stable'), 2025, 0.5, 0), -0.30,
    'a dollar token that loses its peg falls 30%');
  assert.equal(fin.cryptoAnnualReturn(asset('cry_stable'), 2025, 0.5, 0.5), 0,
    'a dollar token at par returns nothing');
  /* Mean of the modelled year, sampled over the roll grid. */
  let sum = 0, n = 0;
  for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) {
    sum += fin.cryptoAnnualReturn(asset('cry_btc'), 2025, i / 40, j / 40); n++;
  }
  assert.ok(sum / n < 0.10, `modern Bitcoin's modelled mean year is under 10% (got ${(sum / n * 100).toFixed(1)}%), not a printer`);
}

/* 5. Custody: moving costs the quote, risks differ by home. */
{
  const S = mk('usa');
  cls.investInMarketAsset(S, 'cry_btc', 100000);
  const q = cls.cryptoCustodyQuote(S, 'cry_btc');
  assert.deepEqual([q.from, q.to, q.fee], ['exchange', 'self', 495],
    'moving 99,000 of coins to your own wallet is quoted at a modelled 495 fee');
  const cashBefore = S.money.cash;
  const r = cls.moveCryptoCustody(S, 'cry_btc');
  assert.equal(r.msg, 'Bitcoin (BTC) Digital Asset now sits in your own wallet.',
    'the move sentence names the new home whole');
  assert.equal(cashBefore - S.money.cash, 495, 'the move charged exactly its quote');
  assert.equal(S.investments[0].custody, 'self', 'the record says self-custody');
  assert.deepEqual(fin.cryptoCustodyRisk('exchange'), { chance: 0.015, lossPct: 0.70, label: 'an exchange' },
    'exchange custody carries the modelled failure risk');
  assert.deepEqual(fin.cryptoCustodyRisk('self'), { chance: 0.004, lossPct: 0.40, label: 'your own wallet' },
    'self-custody carries the modelled lost-seed risk');
  const poor = mk('usa', { cash: 100 });
  poor.investments = [{ assetId: 'cry_btc', kind: 'crypto', valueLocal: 99000, costBasisLocal: 100000, custody: 'exchange', lots: [] }];
  assert.equal(cls.moveCryptoCustody(poor, 'cry_btc').msg,
    'Moving it costs 495 USD (modelled network fee). Your cash does not cover it.',
    'a move the cash cannot cover is refused with the figure');
}

/* 6. Tax: India 30% on crypto from 2022; ETH staking only from 2022. */
{
  assert.equal(fin.investmentTaxRateFor('ind', 2025, 'cry_btc'), 0.30,
    'India taxes crypto gains at a modelled flat 30% from 2022');
  assert.equal(fin.investmentTaxRateFor('ind', 2021, 'cry_btc'), 0.125,
    'before 2022 India used the generic modelled rate');
  assert.equal(fin.investmentTaxRateFor('ind', 2025, 'idx_nifty50'), 0.125,
    'the 30% rate is crypto-only');
  const t = strip(views.renderFinanceTabHtml(mk('usa', { year: 2020 }), { finSub: 'markets' }));
  assert.ok(t.includes('No staking rewards yet in this era'),
    'the 2020 Markets screen promises no Ethereum staking rewards');
  const t2 = strip(views.renderFinanceTabHtml(mk('usa'), { finSub: 'markets' }));
  assert.ok(t2.includes('Staking rewards about 3.2% a year (modelled)'),
    'the 2025 Markets screen labels staking rewards as modelled');
  assert.ok(t2.includes('Speculative (modelled): drift about 8.0% a year at this era, but a crash year can take most of it'),
    'the Markets screen states the modelled drift and the crash shape');
  const te = strip(views.renderFinanceTabHtml(mk('egy'), { finSub: 'markets' }));
  assert.ok(te.includes('Crypto dealing is not licensed in Egypt (modelled)'),
    'the Egypt Markets screen explains why no crypto is listed');
  assert.ok(!te.includes('Meme Coins'), 'no meme coins are listed in Egypt');
}

/* 7. December tick: foundation grants once; crypto position moves
      by the modelled return and can lose custody value. */
{
  const S = mk('usa', { month: 12 });
  cls.investInMarketAsset(S, 'cry_stable', 100000);
  const before = S.investments[0].valueLocal;
  cls.tickMegaSystemsMonthly(S);
  const afterFirst = S.investments[0]?.valueLocal ?? 0;
  cls.tickMegaSystemsMonthly(S);
  assert.equal(S.investments[0]?.valueLocal ?? 0, afterFirst,
    'a second December tick does not move the position again');
  assert.ok(afterFirst <= before, 'a dollar token does not grow in December');
}

/* 8. Donation: quote = charge, relief by country, record read back,
      reputation at most once a month. */
{
  const S = mk('usa');
  const q = giv.donationQuote(S, 'food', 10000);
  assert.deepEqual([q.amount, q.relief, q.netCost], [10000, 2200, 7800],
    'a 10,000 USD donation quotes 2,200 modelled relief and a 7,800 net cost');
  const cashBefore = S.money.cash;
  const r = giv.donateToCharity(S, 'food', 10000);
  assert.equal(r.msg, 'Donated 10,000 USD to Food for families. Tax relief of 2,200 USD came back (modelled 22% here), so it cost you 7,800 USD net.',
    'the donation sentence states relief and net cost whole');
  assert.equal(cashBefore - S.money.cash, 7800, 'cash fell by exactly the quoted net cost');
  assert.equal(giv.givingSummary(S).totalDonatedLocal, 10000, 'the giving record totals the gift');
  assert.equal(giv.givingSummary(S).donationsCount, 1, 'the giving record keeps the donation');
  const rep = S.reputation;
  giv.donateToCharity(S, 'food', 10000);
  giv.donateToCharity(S, 'water', 10000);
  assert.ok((S.reputation ?? 55) - (rep ?? 55) <= 1,
    'splitting gifts in one month cannot farm reputation');
  const G = mk('sau');
  const rg = giv.donateToCharity(G, 'food', 10000);
  assert.equal(rg.msg, 'Donated 10,000 SAR to Food for families. No tax relief here (modelled), so the whole amount is the cost.',
    'a Gulf donation gets no modelled relief where there is no income tax');
  assert.equal(giv.donateToCharity(mk('usa', { age: 16 }), 'food', 100).msg,
    'Donating your own money opens at 18.', 'a child cannot donate cash');
  assert.equal(giv.donateToCharity(mk('usa', { cash: 50 }), 'food', 10000).ok, false,
    'a donation past the cash in hand is refused');
}

/* 9. Foundation: minimum, setup fee, irrevocable, December grant
      once, add converts, closes when too small. */
{
  const S = mk('egy');
  const q = giv.foundationQuote(S, 'children_health');
  assert.equal(q.ok, true, 'a rich Egyptian adult can found a foundation');
  const cashBefore = S.money.cash;
  const r = giv.foundFoundation(S, 'children_health');
  assert.equal(cashBefore - S.money.cash, q.totalCharge, 'founding charged exactly its quote');
  const f = giv.givingSummary(S).foundation;
  assert.equal(f.endowmentLocal, q.endowment, 'the endowment is what the quote named');
  assert.ok(f.name.endsWith("Foundation for Children's health"), 'the foundation carries the family name and cause');
  assert.ok(r.msg.includes('the endowment can never be taken back'),
    'the founding sentence says the money cannot come back');
  assert.equal(giv.withdrawFromFoundation(S).ok, false, 'there is no withdrawal');
  assert.ok(giv.withdrawFromFoundation(S).msg.includes('cannot be taken back'),
    'the withdrawal refusal explains why, whole');
  assert.equal(giv.foundFoundation(S, 'food').msg,
    'You already have a foundation. Add to its endowment instead of founding a second one.',
    'a second foundation is refused while one is active');
  const small = giv.foundationQuote(mk('egy'), 'food', 1000);
  assert.equal(small.ok, false, 'a token endowment is refused');
  assert.ok(small.lock.includes('two years of entry wages'),
    'the minimum refusal states the modelled basis');
  S.month = 12;
  const grant = giv.tickFoundationDecember(S);
  assert.equal(grant, Math.round(q.endowment * 0.05), 'the December grant is the modelled 5% of the endowment');
  assert.equal(giv.tickFoundationDecember(S), 0, 'a second December tick grants nothing again');
  const f2 = giv.givingSummary(S).foundation;
  assert.equal(f2.totalGrantedLocal, grant, 'the record totals what was granted');
  assert.equal(f2.endowmentLocal, q.endowment + Math.round(q.endowment * 0.04) - grant - Math.round(q.endowment * 0.01),
    'the endowment moved by modelled growth less grant and admin, exactly');
  const add = giv.addToFoundation(S, 50000);
  assert.equal(add.ok, true, 'adding to the endowment works');
  assert.equal(giv.givingSummary(S).foundation.endowmentLocal, f2.endowmentLocal + 50000,
    'the addition landed whole in the same money');
  /* A foundation founded after June grants first next December. */
  const late = mk('usa', { month: 11 });
  giv.foundFoundation(late, 'education');
  late.month = 12;
  assert.equal(giv.tickFoundationDecember(late), 0,
    'a November foundation does not grant a full year a month later');
  /* Too small to grant real money: closes, remainder granted. */
  const tiny = mk('usa', { month: 12 });
  giv.ensureGiving(tiny).foundation = { name: 'Tiny Foundation', cause: 'food', country: 'usa', foundedYear: 2020, foundedMonth: 1, endowmentLocal: 1000, totalGrantedLocal: 0, grantsCount: 0, lastGrantYear: null, active: true };
  const last = giv.tickFoundationDecember(tiny);
  assert.equal(giv.givingSummary(tiny).foundation.active, false, 'a tiny foundation closes instead of dribbling');
  assert.equal(last, 50 + (1000 + 40 - 50 - 10), 'the last grant is the 5% plus the whole remainder');
}

/* 10. Volunteering: cause, hours, cost = quote, once a month,
       streak, skill the council odds read, habit not double-taken. */
{
  const S = mk('egy');
  const q = giv.volunteerQuote(S, 'food');
  assert.equal(q.ok, true, 'an adult can volunteer');
  const cashBefore = S.money.cash;
  const r = giv.volunteerShift(S, 'food');
  assert.equal(r.msg, 'Volunteered 4 hours packing food parcels at the food bank. 1 shift, 4 hours given in all.',
    'the shift sentence names the cause work and the totals whole');
  assert.equal(cashBefore - S.money.cash, q.cost, 'the shift charged exactly its quoted travel cost');
  assert.equal(giv.volunteerShift(S, 'food').msg,
    'You already did a volunteer shift this month. The next one is next month.',
    'a second shift in one month is refused');
  assert.ok((S.hobbySkills?.volunteering?.level || 0) > 0,
    'the shift builds the volunteering skill council odds read');
  S.month = 7;
  giv.volunteerShift(S, 'animals');
  const v = giv.givingSummary(S).volunteer;
  assert.deepEqual([v.sessions, v.totalHours, v.streakMonths], [2, 8, 2],
    'sessions, hours and the monthly streak are recorded');
  assert.equal(giv.volunteerQuote(mk('egy', { age: 14 }), 'food').lock,
    'Organised volunteering opens at 16 here (modelled).', 'a young child cannot take a shift');
}

/* 11. Old-save repair: no giving record, malformed giving, crypto
       position with no custody and string figures. */
{
  const S = mk('usa');
  delete S.giving;
  S.investments = [{ assetId: 'cry_btc', kind: 'crypto', valueLocal: '99000', costBasisLocal: -5 },
    'junk', { assetId: 'idx_sp500', valueLocal: 1000, costBasisLocal: 900 }];
  ensureExtendedState(S);
  assert.deepEqual(S.giving, { foundation: null, donations: [], totalDonatedLocal: 0, volunteer: null, lastRepMonth: null },
    'an old save gains the empty giving shell, nothing invented');
  assert.equal(S.investments.length, 2, 'a junk position row is dropped');
  assert.equal(S.investments[0].valueLocal, 99000, 'a string value is repaired to a number');
  assert.equal(S.investments[0].costBasisLocal, 0, 'a negative basis is clamped');
  assert.equal(S.investments[0].custody, 'exchange', 'old crypto sat on an exchange by default');
  const S2 = mk('usa');
  S2.giving = { foundation: { cause: 'nope', country: 'usa', endowmentLocal: -100 }, donations: 'x', totalDonatedLocal: '5000', volunteer: { sessions: '3', totalHours: 12, cause: 'food' } };
  const sum = giv.givingSummary(S2);
  assert.equal(sum.foundation, null, 'a foundation with no real cause is not invented back');
  assert.equal(sum.totalDonatedLocal, 5000, 'a recorded giving total is kept');
  assert.equal(sum.volunteer.sessions, 3, 'volunteer sessions are repaired to a number');
  const t = strip(views.renderFinanceTabHtml(S, { finSub: 'cashflow' }));
  assert.ok(t.includes('Charity, Foundation & Volunteering'), 'the giving card renders on Finance');
  assert.ok(!t.includes('NaN') && !t.includes('undefined'), 'the giving card prints no broken figures');
}

console.log('weak25-d crypto/giving: all assertions passed');
