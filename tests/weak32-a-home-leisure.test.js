/* Weak32 slice A: holiday club, spare room and leisure home.
   Before (measured on weak31 fa3c47de): "timeshare", "lodger" and
   "allotment" in zero files under src/; short-term letting only
   for a whole home you do not live in (propertyLandlord
   holidayGuestsQuote); houseboat/caravan catalogue colour only.
   All figures modelled and labelled. Quote = charge throughout,
   and no loop prints money: resale is a small share of price,
   guest nights are capped and taxed, one lodger only, produce is
   capped, a leisure home only depreciates. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const hl = await import('../src/systems/homeLeisure.js');
const data = await import('../src/data/homeLeisureData.js');
const eco = await import('../src/systems/economyEngine.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country, age, year, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = opts.month ?? 6; S.country = country;
  S.money.cash = opts.cash ?? 5000000; S.pacing = 'monthly';
  return S;
};
const buy = (S, name, val, extra = {}) => {
  const r = eco.finalizePropertyPurchase(S, { catalogId: 'x', name, country: S.country,
    city: 'London', tier: 'standard', rooms: 3, shape: 'apartment', areaM2: 80,
    nativeValue: val, nativeMonthlyRent: extra.rent ?? 1000, downInPlayerLocal: val,
    happinessBoost: 4, ...extra }, null, { moveIn: true });
  assert.equal(r.ok, true, r.msg);
  return r.prop;
};
const journalHas = (S, text) => (S.journal || []).some(j => String(j.text || j) === text);

/* 1. The table covers exactly the 18 countries, and no-system
      countries are honest instead of invented. */
{
  assert.deepEqual(Object.keys(hl.HOME_LEISURE_COUNTRY).sort(), [...COUNTRY_IDS].sort(),
    'the modelled table covers the 18 countries and no others');
  const noAllotment = COUNTRY_IDS.filter(id => data.homeLeisureProfile(id).allot.system === 'none');
  assert.deepEqual(noAllotment.sort(), ['egy', 'ind', 'sau', 'uae'],
    'no allotment system is invented for Egypt, India, Saudi Arabia or the UAE');
  assert.equal(data.homeLeisureProfile('egy').leisure.boat, 'none', 'no buyable houseboat market invented for Egypt');
  assert.equal(data.homeLeisureProfile('nld').leisure.boat, 'common', 'Dutch houseboats are real');
  assert.equal(data.homeLeisureProfile('gbr').allot.system, 'allotment', 'UK allotments are real');
  assert.equal(data.coolingDaysFor('gbr', 2025), 14, 'UK cooling-off is 14 days from 2011');
  assert.equal(data.coolingDaysFor('gbr', 2005), 10, 'UK cooling-off was shorter before 2011');
  assert.equal(data.coolingDaysFor('egy', 2025), 0, 'no statutory cooling-off modelled in Egypt');
  assert.equal(data.coolingDaysFor('uae', 2019), 0, 'no Dubai cooling-off before the 2020 law');
  assert.equal(data.coolingDaysFor('uae', 2020), 10, 'Dubai cooling-off from 2020');
  assert.equal(data.platformPctFor(2005), 0.20, 'a local agency took 20% before the platforms');
  assert.equal(data.platformPctFor(2010), 0.15, 'early platform years');
  assert.equal(data.platformPctFor(2025), 0.12, 'platform years');
  assert.equal(data.lodgerAllowance2026('gbr', 2025), 7500, 'UK rent-a-room allowance');
  assert.equal(data.lodgerAllowance2026('gbr', 2010), 4250, 'the allowance was lower before 2016');
  assert.equal(data.lodgerAllowance2026('egy', 2025), 0, 'no rent-a-room scheme invented for Egypt');
  const E = mk('egy', 40, 2025);
  assert.equal(hl.allotmentQuote(E).words,
    'No allotment or community-garden system is modelled in Egypt (modelled), so there is no plot to apply for.',
    'the no-allotment truth is whole');
  assert.equal(hl.leisureHomeQuote(E, 'boat').words,
    'No houseboat leisure-home market is modelled in Egypt (modelled), so there is none to buy.',
    'the no-houseboat truth is whole');
  const SG = mk('sgp', 40, 2025);
  assert.equal(hl.shortLetQuote(SG, 'room').words,
    'Short stays under 3 months in your own home are not allowed here (modelled rule for Singapore), so there is no short-term let to start. A lodger on a longer stay is a different thing.',
    'the Singapore short-stay ban is whole');
}

/* 2. Timeshare: the trap priced before buying, quote = charge,
      cooling-off refund exact, maintenance rising, exchange fee,
      resale near worthless, surrender, scam exit firm, arrears,
      inheritance burden in words and net worth. */
{
  const S = mk('gbr', 40, 2025);
  buy(S, 'Test Flat', 300000);
  const q = hl.timeshareQuote(S);
  assert.equal(q.words,
    'A holiday-club week in United Kingdom costs 11,550 GBP (modelled), plus maintenance of 820 GBP a year rising 4% a year, and 173 GBP each time you exchange your week for another resort. You get 14 days to cancel for a full refund (modelled cooling-off); in monthly play, cancel in the month you buy. Resale fetches about 578 GBP (5% of the price, modelled) and falls from there, and the right runs for 30 years. The week itself is worth roughly the maintenance in rent, so this is a holiday you prepay for, not an investment.',
    'the trap is priced whole before buying');
  const before = S.money.cash;
  const b = hl.buyTimeshare(S);
  assert.equal(b.ok, true, b.msg);
  assert.equal(before - S.money.cash, q.priceLocal, 'purchase quote = charge, to the unit');
  assert.equal(b.msg,
    'Bought a holiday-club week in United Kingdom for 11,550 GBP (modelled). Maintenance is 820 GBP a year, rising 4% a year, first charged next January. You have 14 days to cancel for a full refund (modelled cooling-off): cancel this month in monthly play.',
    'the purchase journal is whole');
  assert.equal(hl.timeshareWords(S, b.record),
    'Your holiday-club week (modelled): bought in 2025 for 11,550 GBP, maintenance now 820 GBP a year rising 4% a year, resale worth about 578 GBP, the right runs to 2055. If you die holding it, your heir inherits the week and the maintenance until the term ends (modelled inheritance burden).',
    'the holding truth, inheritance burden included, is whole');
  const nw = netWorthLines(S).find(l => l.id === 'leisure:timeshare');
  assert.equal(nw.value, 578, 'net worth counts the week at resale, not at price');
  assert.equal(nw.label, 'Holiday-club week, resale value less arrears', 'the net-worth line is named');

  /* Cooling-off: full refund in the purchase month. */
  const C = mk('gbr', 40, 2025);
  const cb = hl.buyTimeshare(C);
  const cBefore = C.money.cash;
  const cancelled = hl.cancelTimeshareCoolingOff(C, cb.record.id);
  assert.equal(cancelled.msg,
    'Cancelled the holiday-club week inside the 14-day cooling-off (modelled) and the full 11,550 GBP came back. No maintenance is owed.',
    'the cooling-off journal is whole');
  assert.equal(C.money.cash - cBefore, 11550, 'cooling-off refunds the price exactly');
  assert.equal(C.homeLeisure.timeshares.length, 0, 'the week is gone after cooling-off');

  /* No cooling-off in Egypt, said plainly, and the window closes. */
  const E = mk('egy', 40, 2025);
  const eb = hl.buyTimeshare(E);
  assert.equal(eb.ok, true, eb.msg);
  assert.equal(hl.cancelTimeshareCoolingOff(E, eb.record.id).msg,
    'There was no statutory cooling-off when you bought in 2025 (modelled), so the club will not simply take the week back. Resale, surrender or an exit firm are the ways out.',
    'no cooling-off is whole');
  S.month = 7;
  assert.equal(hl.cancelTimeshareCoolingOff(S, b.record.id).msg,
    'The 14-day cooling-off on the week you bought in 2025 has run out (modelled). Resale, surrender or an exit firm are the ways out now.',
    'a run-out cooling-off is whole');

  /* January maintenance: up 4%, charged exact, deduped. */
  S.year = 2026; S.month = 1;
  const mBefore = S.money.cash;
  hl.tickHomeLeisureAfterSettlement(S);
  assert.equal(mBefore - S.money.cash, 853, 'maintenance rose 4% and charged exact');
  assert.ok(journalHas(S,
    'Holiday-club maintenance for 2026: 853 GBP charged (modelled, up 4% on last year). Your week is there to use or exchange.'),
    'the maintenance journal is whole');
  hl.tickHomeLeisureAfterSettlement(S);
  assert.equal(mBefore - S.money.cash, 853, 'the tick is deduped by month, never double-charged');

  /* Use free, exchange for the quoted fee, once each a year. */
  assert.equal(hl.useTimeshareWeek(S, b.record.id).msg,
    'Used your holiday-club week this year (modelled). The week cost the 853 GBP yearly maintenance already charged, nothing more.',
    'using the week is whole');
  const xBefore = S.money.cash;
  const x = hl.useTimeshareWeek(S, b.record.id, true);
  assert.equal(xBefore - S.money.cash, 180, 'exchange fee quote = charge in 2026 money');
  assert.equal(x.msg,
    'Exchanged your holiday-club week for a week at another resort for a 180 GBP exchange fee (modelled). The maintenance for the year stands as it was.',
    'the exchange journal is whole');

  /* Exit routes priced whole; the exit firm is a scam here. */
  assert.equal(hl.timeshareExitQuote(S, b.record.id, 'resale').words,
    'Selling your holiday-club week fetches 566 GBP (modelled resale, against 11,550 GBP paid). The maintenance ends with the sale.',
    'the resale truth is whole');
  assert.equal(hl.timeshareExitQuote(S, b.record.id, 'surrender').words,
    'Handing the week back to the club (surrender) costs one year of maintenance, 853 GBP (modelled), and nothing comes back. The maintenance ends from the next January.',
    'the surrender truth is whole');
  assert.equal(hl.timeshareExitQuote(S, b.record.id, 'exit-firm').words,
    'An exit firm will take 924 GBP upfront to "get you out" of the holiday club (modelled). Most such firms are a scam: modelled here, about 85% of the time the money is gone, the week and the maintenance are still yours, and nothing has changed. Resale and surrender are slower and honest.',
    'the exit-firm warning is whole');
  const eBefore = S.money.cash;
  const ef = hl.exitTimeshare(S, b.record.id, 'exit-firm');
  assert.equal(eBefore - S.money.cash, 924, 'exit firm quote = charge');
  assert.equal(ef.worked, false, 'this exit firm is the scam');
  assert.equal(ef.msg,
    'The exit firm took 924 GBP and vanished (modelled scam). The holiday-club week is still yours and the 853 GBP yearly maintenance still stands.',
    'the scam journal is whole');
  assert.equal(S.homeLeisure.timeshares.length, 1, 'the week is still yours after the scam');

  /* Resale EV: buy and sell back loses about 95% — no printer. */
  const rBefore = S.money.cash;
  const resale = hl.exitTimeshare(S, b.record.id, 'resale');
  assert.equal(S.money.cash - rBefore, 566, 'resale quote = credit');
  assert.equal(resale.msg,
    'Sold your holiday-club week for 566 GBP (modelled resale). You paid 11,550 GBP for it in 2025; the maintenance has ended.',
    'the resale journal is whole');

  /* Surrender exact, and arrears when maintenance cannot be paid. */
  const G = mk('gbr', 40, 2025);
  const gb = hl.buyTimeshare(G);
  G.money.cash = 10;
  G.year = 2026; G.month = 1;
  hl.tickHomeLeisureAfterSettlement(G);
  assert.equal(gb.record.arrearsLocal, 853, 'unpaid maintenance stands in arrears');
  assert.ok(journalHas(G,
    'You could not pay the 853 GBP holiday-club maintenance, so it went into arrears: 853 GBP now stands (modelled). The week cannot be booked until it is cleared.'),
    'the arrears warning is whole');
  assert.equal(hl.useTimeshareWeek(G, gb.record.id).ok, false, 'arrears block booking the week');
  G.money.cash = 5000;
  const sBefore = G.money.cash;
  const surrender = hl.exitTimeshare(G, gb.record.id, 'surrender');
  assert.equal(sBefore - G.money.cash, 853 + 853, 'surrender charges a year of maintenance plus arrears, exact');
  assert.equal(surrender.msg,
    'Surrendered your holiday-club week to the club for 1,706 GBP (modelled: one year of maintenance plus the arrears). Nothing came back, and no more maintenance is owed.',
    'the surrender journal is whole');

  /* USA perpetuity passes to an heir with the fees. */
  const U = mk('usa', 40, 2025);
  assert.equal(hl.timeshareQuote(U).words,
    'A holiday-club week in United States costs 21,440 USD (modelled), plus maintenance of 1,170 USD a year rising 4% a year, and 245 USD each time you exchange your week for another resort. You get 5 days to cancel for a full refund (modelled cooling-off); in monthly play, cancel in the month you buy. Resale fetches about 1,501 USD (7% of the price, modelled) and falls from there, and the right runs in perpetuity and passes to your heir with the fees. The week itself is worth roughly the maintenance in rent, so this is a holiday you prepay for, not an investment.',
    'the perpetuity trap is whole');
}

/* 3. Short-term let of your own home: consent, licence era gate,
      night cap, platform cut, tax, complaints and fine. */
{
  const S = mk('gbr', 40, 2025);
  buy(S, 'Test Flat', 300000);
  const q = hl.shortLetQuote(S, 'room');
  assert.equal(q.words,
    'Short-letting your spare room at Test Flat (modelled): about 29 GBP a night before costs, less 12% platform fee, cleaning and wear per stay, and 20% tax on the gross. The freeholder under your lease must consent first (250 GBP modelled fee, with conditions on nights and insurance). A licence or registration is required here from 2023 (modelled): 290 GBP a year. Bookings stop at 90 nights a year (modelled night cap from 2015). Neighbours can complain, and repeated complaints bring a fine and a suspension. Upfront to start: 540 GBP.',
    'the short-let quote is whole');
  assert.equal(q.consentKind, 'lease', 'a leasehold flat needs freeholder consent');
  const before = S.money.cash;
  const started = hl.startShortLet(S, 'room');
  assert.equal(started.ok, true, started.msg);
  assert.equal(before - S.money.cash, 540, 'consent plus licence quote = charge');
  assert.equal(started.msg,
    'Started short-letting your spare room at Test Flat (modelled) for 540 GBP upfront, capped at 90 nights a year. Guest money lands monthly, after the platform cut, cleaning, wear and tax.',
    'the start journal is whole');
  assert.equal(hl.lodgerQuote(S).words,
    'Your spare room at Test Flat goes to short-stay guests, so a lodger cannot also live in it (modelled). Stop the short-term let first.',
    'the spare room cannot hold guests and a lodger at once');

  S.month = 7;
  const mBefore = S.money.cash;
  hl.tickHomeLeisureAfterSettlement(S);
  assert.equal(S.money.cash - mBefore, 100, 'guest month nets the itemised sum exactly');
  assert.ok(journalHas(S,
    'Short-let guests at Test Flat: 7 nights at 29 GBP made 203 GBP gross, less 24 GBP platform cut (12%), 30 GBP cleaning, 8 GBP wear and 41 GBP tax (20%), so 100 GBP net (modelled). 7 of 90 nights used this year.'),
    'the guest month is whole, every line named');
  const mq = hl.shortLetMonthQuote(S, S.homeLeisure.shortLet);
  assert.equal(mq.grossLocal - mq.platformLocal - mq.cleaningLocal - mq.wearLocal - mq.taxLocal,
    mq.netLocal, 'the month lines sum to the net credited');
  assert.ok(mq.netLocal < mq.grossLocal, 'fees and tax come out before the player is paid');

  /* The night cap stops bookings. */
  S.homeLeisure.shortLet.nightsThisYear = 90;
  S.month = 8;
  const capBefore = S.money.cash;
  hl.tickHomeLeisureAfterSettlement(S);
  assert.equal(S.money.cash, capBefore, 'at the cap, no guests and no money');
  S.homeLeisure.shortLet.nightsThisYear = 7;

  /* Complaints: apologise, then fine and suspension at three. */
  S.homeLeisure.shortLet.complaints = 2;
  assert.equal(hl.shortLetComplaintAction(S, 'apologise').msg,
    'You apologised to the neighbours at Test Flat, set quiet hours for guests and kept it down. 1 complaint now stands against the short-term let (modelled).',
    'apologising is whole, singular counted once');
  S.homeLeisure.shortLet.complaints = 3;
  S.homeLeisure.shortLet.fineDueLocal = 500;
  const fBefore = S.money.cash;
  assert.equal(hl.shortLetComplaintAction(S, 'pay-fine').msg,
    'Paid the 500 GBP neighbour fine on your short-term let at Test Flat (modelled). The complaints are cleared.',
    'the fine journal is whole');
  assert.equal(fBefore - S.money.cash, 500, 'fine quote = charge');
  assert.equal(hl.stopShortLet(S).msg,
    'Stopped short-letting your spare room at Test Flat (modelled). It netted 100 GBP over 1 month of guests.',
    'stopping is whole, singular month counted once');

  /* Era gates: before platforms, licence and cap, the words say so. */
  const O = mk('gbr', 40, 2005);
  buy(O, 'Old Flat', 150000);
  const oq = hl.shortLetQuote(O, 'room');
  assert.equal(oq.platformPct, 0.20, 'agency era before 2008');
  assert.equal(oq.licenceNeeded, false, 'no licence required in 2005');
  assert.equal(oq.nightCap, 0, 'no night cap in 2005');
  assert.match(oq.words, /local agency fee \(no platforms yet\)/, 'the agency era is named');
  assert.match(oq.words, /No licence or registration is required here yet in 2005 \(modelled: from 2023\)/,
    'the licence era gate is named');
}

/* 4. Lodger: allowance, deposit held not income, notice, rights,
      tax only over the allowance, deposit back at the end. */
{
  const S = mk('gbr', 40, 2025);
  buy(S, 'Big Flat', 600000, { rent: 3000 });
  const q = hl.lodgerQuote(S);
  assert.equal(q.words,
    'A lodger in your spare room at Big Flat pays 625 GBP a month (modelled), with a 577 GBP deposit (4 weeks of rent) held against arrears and damage and returned at the end. The first 7,220 GBP a year is tax-free under the rent-a-room allowance (modelled); tax at 20% falls only on the rest, about 5 GBP a month. Rights: a lodger who shares your home is an excluded occupier, not a tenant: reasonable notice ends it, no court order needed (modelled). Notice either way is 4 weeks (modelled). Sharing your home costs some peace: stress rises a little while a lodger lives with you.',
    'the lodger quote is whole');
  const before = S.money.cash;
  const taken = hl.takeLodger(S);
  assert.equal(taken.ok, true, taken.msg);
  assert.equal(S.money.cash - before, 577, 'the deposit lands in cash, held');
  assert.equal(netWorthLines(S).find(l => l.id === 'lodgerDeposit').value, -577,
    'the deposit is a liability in net worth, never income');
  assert.equal(taken.msg,
    "Nora moved into your spare room at Big Flat as a lodger (modelled): 625 GBP a month, 577 GBP deposit held, 4 weeks notice either way. The deposit is Nora's money held by you, not income.",
    'the move-in journal is whole');
  assert.equal(hl.shortLetQuote(S, 'room').ok, false, 'guests cannot take the lodger\'s room');
  S.month = 7;
  const mBefore = S.money.cash;
  hl.tickHomeLeisureAfterSettlement(S);
  assert.equal(S.money.cash - mBefore, 620, 'rent less tax over the allowance, exact');
  const ended = hl.endLodger(S);
  assert.equal(ended.msg,
    'You gave Nora the modelled 4 weeks notice and the lodger arrangement at Big Flat ended. 577 GBP deposit held, 577 GBP returned (modelled). The spare room is yours again; the lodger netted you 620 GBP over 1 month.',
    'the end journal is whole, deposit returned');
  assert.equal(S.homeLeisure.lodger, null, 'the lodger has gone');

  /* No allowance where none is real: tax on all of it. */
  const E = mk('egy', 40, 2025);
  buy(E, 'Cairo Flat', 2000000, { rent: 11000 });
  const eq = hl.lodgerQuote(E);
  assert.equal(eq.allowanceLocal, 0, 'no allowance in Egypt');
  assert.match(eq.words, /No rent-a-room tax-free allowance is modelled in Egypt/,
    'the absent allowance is said plainly');
  assert.ok(eq.taxMonthlyLocal > 0, 'tax falls on all of the rent there');
}

/* 5. Allotment: waitlist, offer, rent, seeds, capped harvest,
      cultivation warnings and eviction. */
{
  const S = mk('gbr', 40, 2025);
  assert.equal(hl.allotmentQuote(S).words,
    'An allotment plot in United Kingdom (modelled): about 250 m², rent 87 GBP a year, a waitlist of up to 4 years, seeds about 77 GBP a year, and a harvest worth at most 580 GBP a year in food you do not buy. The plot must be cultivated: an untended year brings a warning, a second brings eviction. Nobody may live on it and the produce is for your household, not for sale (modelled rules).',
    'the allotment quote is whole');
  const applied = hl.applyAllotment(S);
  assert.equal(applied.msg,
    'You joined the waitlist for an allotment plot (modelled): about 1 year to wait. Nothing is charged while you wait.',
    'the waitlist journal is whole');
  const wBefore = S.money.cash;
  S.year = 2026; S.month = 1;
  hl.tickHomeLeisureAfterSettlement(S);
  assert.equal(S.money.cash, wBefore, 'waiting charges nothing');
  assert.equal(S.homeLeisure.allotment.status, 'offered', 'the plot is offered after the wait');
  assert.ok(journalHas(S,
    'A 250 m² plot has come up for you after the wait (modelled). Take it from the Real Estate tab and pay the first rent, or leave it for the next person.'),
    'the offer journal is whole');
  const aBefore = S.money.cash;
  assert.equal(hl.acceptAllotment(S).msg,
    'You took the 250 m² plot you waited for (modelled): first rent 90 GBP paid. Tend it this year or the warnings start.',
    'taking the plot is whole');
  assert.equal(aBefore - S.money.cash, 90, 'first rent quote = charge in 2026 money');
  const tBefore = S.money.cash;
  assert.equal(hl.tendAllotment(S).msg,
    'You dug, sowed and tended your 250 m² plot for 80 GBP of seeds and compost (modelled). The harvest comes later this year.',
    'tending is whole');
  assert.equal(tBefore - S.money.cash, 80, 'seeds quote = charge');
  const hBefore = S.money.cash;
  const harvest = hl.harvestAllotment(S);
  assert.equal(harvest.msg,
    'Harvest from your 250 m² plot (modelled): 564 GBP of food you did not have to buy, under the 600 GBP yearly cap. It is household food, not stock for sale.',
    'the harvest is whole and capped');
  assert.equal(S.money.cash - hBefore, 564, 'harvest credit exact');
  assert.ok(harvest.produceLocal <= harvest.capLocal, 'produce never passes the cap');
  assert.equal(hl.harvestAllotment(S).ok, false, 'one harvest a year');

  /* Untended years: warning, then eviction. */
  S.year = 2027; S.month = 1;
  hl.tickHomeLeisureAfterSettlement(S);
  assert.equal(S.homeLeisure.allotment.warnings, 0, 'a tended year earns no warning');
  S.year = 2028; S.month = 1;
  hl.tickHomeLeisureAfterSettlement(S);
  assert.equal(S.homeLeisure.allotment.warnings, 1, 'an untended year earns a warning');
  assert.ok(journalHas(S,
    'Your 250 m² plot stood uncultivated last year: that is warning 1 (modelled). Tend it this year or it is taken back.'),
    'the warning is whole');
  S.year = 2029; S.month = 1;
  hl.tickHomeLeisureAfterSettlement(S);
  assert.equal(S.homeLeisure.allotment, null, 'a second untended year evicts');
  assert.ok(journalHas(S,
    'Your 250 m² plot stood uncultivated through a second year, so the association took it back (modelled eviction). No more rent is charged.'),
    'the eviction is whole');
}

/* 6. Houseboat / caravan: fees itemised, depreciation, resale
      below price, leisure truth, no-system country plain. */
{
  const S = mk('gbr', 40, 2025);
  const q = hl.leisureHomeQuote(S, 'boat');
  assert.equal(q.words,
    'A houseboat leisure home in United Kingdom costs 62,570 GBP (modelled), then 5,775 GBP every year whether you use it or not: 4,330 GBP mooring fees, 865 GBP licence and 580 GBP winterisation. It loses about 4% of its value a year (modelled depreciation). A leisure mooring is not a main home (modelled truth): you cannot simply live there year-round, so this sits beside the home you live in, never instead of it.',
    'the houseboat quote is whole, residential truth included');
  const before = S.money.cash;
  const bought = hl.buyLeisureHome(S, 'boat');
  assert.equal(bought.ok, true, bought.msg);
  assert.equal(before - S.money.cash, q.priceLocal, 'purchase quote = charge');
  S.year = 2026; S.month = 1;
  const fBefore = S.money.cash;
  hl.tickHomeLeisureAfterSettlement(S);
  assert.equal(fBefore - S.money.cash, 6000, 'yearly fees charged exact in 2026 money');
  assert.equal(S.homeLeisure.leisureHome.valueLocal, 60067, 'the boat depreciated 4%');
  assert.ok(journalHas(S,
    'Yearly houseboat fees for 2026: 6,000 GBP charged (modelled: 4,500 GBP mooring, 900 GBP licence, 600 GBP winterisation). The houseboat is worth about 60,067 GBP now.'),
    'the fees journal is whole, every line named');
  const sBefore = S.money.cash;
  const sold = hl.sellLeisureHome(S);
  assert.equal(S.money.cash - sBefore, 54060, 'sale credit exact');
  assert.equal(sold.msg,
    'Sold your houseboat leisure home for 54,060 GBP (modelled: 90% of its 60,067 GBP value). You paid 62,570 GBP in 2025; the yearly fees have ended.',
    'the sale journal is whole');
  assert.ok(sold.grossLocal < q.priceLocal, 'a leisure home never resells above its price: no printer');
  const caravan = hl.leisureHomeQuote(S, 'caravan');
  assert.equal(caravan.ok, true, 'a caravan is buyable in the UK');
  assert.ok(caravan.pitchLocal > 0 && caravan.winteriseLocal > 0, 'pitch and winterisation are priced');
}

/* 7. Old-save safety, settlement integration and the panel where
      property lives, buttons reachable. */
{
  const S = mk('gbr', 50, 2025);
  delete S.homeLeisure;
  ensureExtendedState(S);
  assert.deepEqual(S.homeLeisure.timeshares, [], 'an old save starts with no holiday club');
  assert.equal(S.homeLeisure.shortLet, null, 'an old save short-lets nothing');
  const cash = S.money.cash;
  S.month = 1;
  hl.tickHomeLeisureAfterSettlement(S);
  assert.equal(S.money.cash, cash, 'an old save with none of these is charged nothing');
  const kept = { timeshares: [{ id: 'ts_kept', country: 'gbr', boughtYear: 2020,
      priceLocal: 10000, maintLocal: 900, maintChargedYear: 2025, termEndYear: 2050,
      arrearsLocal: 0, coolingDays: 14 }],
    shortLet: null, lodger: null, allotment: null, leisureHome: null, lastTickAbs: null };
  S.homeLeisure = kept;
  ensureExtendedState(S);
  assert.equal(S.homeLeisure.timeshares[0].maintLocal, 900, 'a plausible holding is kept exactly');

  /* The settlement itself charges January maintenance. */
  const T = mk('gbr', 40, 2025, { month: 12 });
  hl.buyTimeshare(T);
  T.year = 2026; T.month = 1;
  eco.settleHouseholdMonth(T);
  assert.ok(journalHas(T,
    'Holiday-club maintenance for 2026: 853 GBP charged (modelled, up 4% on last year). Your week is there to use or exchange.'),
    'settlement charges the maintenance, journal truthful');
  assert.ok(T.ledger.some(e => /Holiday-club yearly maintenance/.test(e.label || '')),
    'the maintenance lands in the ledger');

  const P = mk('gbr', 40, 2025);
  buy(P, 'Test Flat', 300000);
  const html = renderRealEstateTabHtml(P, {});
  const text = strip(html);
  assert.ok(text.includes('Holiday club, spare room and leisure home'), 'the panel lives on the Real Estate tab');
  assert.ok(text.includes('Buy a holiday-club week'), 'the timeshare button is reachable');
  assert.ok(text.includes('Short-let your spare room'), 'the short-let button is reachable');
  assert.ok(text.includes('Take a lodger'), 'the lodger button is reachable');
  assert.ok(text.includes('Apply for a plot'), 'the allotment button is reachable');
  assert.ok(text.includes('Buy a houseboat'), 'the houseboat button is reachable');
  assert.ok((html.match(/data-action="home-leisure"/g) || []).length >= 7,
    'every section carries working buttons, no handler-only actions');
  const E = mk('egy', 40, 2025);
  const egyText = strip(renderRealEstateTabHtml(E, {}));
  assert.ok(egyText.includes('No allotment or community-garden system is modelled in Egypt'),
    'the panel says the no-system truth in Egypt');
  assert.ok(egyText.includes('No houseboat leisure-home market is modelled in Egypt'),
    'the panel says the no-houseboat truth in Egypt');
}

console.log('weak32-a home leisure OK');
