/* Weak33 slice C: home retrofit, planning permission, tenancy
   deposit protection and landlord licensing.
   Before (measured on weak32 bf3f03d4): "heat pump" only as shop
   catalogue colour, "retrofit" in no src file, "planning
   permission" only as real-estate catalogue notes, "deposit
   protection" only as a landlord-law note and one propertyDev
   line, "landlord licen…" in zero files. Solar capped at the bill
   (weak16), service charges (weak30-D), the landlord deposit and
   its settlement (propertyLandlord) and the player's own deposit
   refund (playerTenancy) already existed and are not duplicated:
   this slice registers protection around those deposits,
   adjudicates settlements they opened, and caps combined energy
   savings under the recorded bill. All figures modelled and
   labelled. Quote = charge throughout, and no loop prints money:
   grants pay a share, savings are capped under the bill, uplift
   is a bounded fraction of cost, adjudication shares sum exactly
   to the deposit, repayment orders are capped in months. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const hr = await import('../src/systems/homeRetrofit.js');
const data = await import('../src/data/homeRetrofitData.js');
const eco = await import('../src/systems/economyEngine.js');
const tenancy = await import('../src/systems/playerTenancy.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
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
    nativeValue: val, nativeMonthlyRent: extra.rent ?? 1200, downInPlayerLocal: val,
    happinessBoost: 4, ...extra }, null, { moveIn: true });
  assert.equal(r.ok, true, r.msg);
  return r.prop;
};
const journalHas = (S, text) => (S.journal || []).some(j => String(j.text || j) === text);
const letHome = (S, prop, depositLocal = 1200, sinceAbs = null) => {
  prop.rentedOut = true;
  S.housing.currentHomeId = null;
  prop.landlord = { tenant: { name: 'Tenant One', sinceAbs: sinceAbs ?? (S.year * 12 + S.month) },
    deposit: { months: 1, amountLocal: depositLocal, held: true, returnedLocal: 0, keptLocal: 0 },
    damage: [], depositSettlement: null };
  return prop;
};

/* 1. The table covers exactly the 18 countries, and no-system
      countries are honest instead of invented. */
{
  assert.deepEqual(Object.keys(hr.HOME_RETROFIT_COUNTRY).sort(), [...COUNTRY_IDS].sort(),
    'the modelled table covers the 18 countries and no others');
  const noScheme = COUNTRY_IDS.filter(id => data.homeRetrofitProfile(id).dep.schemeFrom === 0);
  assert.ok(noScheme.includes('egy') && noScheme.includes('uae') && noScheme.includes('swe'),
    'no deposit scheme is invented for Egypt, the UAE or Sweden');
  const noLicence = COUNTRY_IDS.filter(id => data.homeRetrofitProfile(id).lic.from === 0);
  assert.ok(noLicence.includes('egy') && noLicence.includes('deu') && noLicence.includes('aus'),
    'no landlord licensing is invented for Egypt, Germany or Australia');
  assert.equal(data.homeRetrofitProfile('gbr').dep.schemeFrom, 2007, 'UK deposit protection from 2007');
  assert.equal(data.homeRetrofitProfile('gbr').dep.penaltyMult, 2, 'UK late penalty modelled at 2x');
  assert.equal(data.homeRetrofitProfile('gbr').lic.from, 2006, 'UK landlord licensing from 2006');
  assert.equal(data.homeRetrofitProfile('gbr').lic.repaymentMonths, 12, 'repayment order capped at 12 months');
  assert.equal(data.homeRetrofitProfile('gbr').retro.heatFrom, 2022, 'UK heat pumps mainstream from 2022 modelled');
  assert.equal(data.homeRetrofitProfile('swe').retro.heatFrom, 2000, 'Swedish heat pumps mainstream far earlier');
  assert.equal(data.homeRetrofitProfile('egy').retro.grantFrom, 0, 'no household grant invented for Egypt');
  const E = mk('egy', 40, 2025);
  const pe = buy(E, 'Cairo Flat', 3000000);
  assert.equal(hr.licenceQuote(E, pe.id).words,
    'No landlord licensing is modelled in Egypt (modelled), so Cairo Flat needs no licence to let.',
    'the no-licensing truth is whole');
  assert.equal(hr.retrofitQuote(E, 'heatpump', pe.id).words,
    'Heat pump at Cairo Flat costs 86,805 EGP fitted (modelled). No grant pays toward it in Egypt (modelled), so you pay the whole 86,805 EGP. It saves about 306 EGP a month on your recorded energy bill of 1,225 EGP (modelled 25% of the bill, capped so all savings together stay under the bill), so the money you pay back takes about 23.6 years to come back in lower bills. The energy rating rises from E to C (modelled, 15 points), and resale value rises by about 34,722 EGP (40% of the cost, modelled) — less than it costs, so this is for lower bills and a warmer home, not a flip. On a bank loan over 60 months it is 1,686 EGP a month, 101,128 EGP in all (modelled).',
    'the Egypt heat-pump truth, long payback named, is whole');
  const noHome = mk('gbr', 40, 2025);
  assert.equal(hr.retrofitQuote(noHome, 'insulation').words,
    'You own no home in United Kingdom to fit insulation to (modelled). A landlord fits these things, not a tenant.',
    'the no-home truth is whole');
}

/* 2. Retrofit quotes: grant share by income, grant cap, saving
      capped at the recorded bill, payback named, rating rise,
      uplift bounded below cost. Quote = charge. */
{
  const S = mk('gbr', 40, 2025);
  const prop = buy(S, 'Test Flat', 300000);
  const q = hr.retrofitQuote(S, 'insulation', prop.id);
  assert.equal(q.words,
    'Insulation at Test Flat costs 4,470 GBP fitted (modelled). A grant pays 2,682 GBP of it (60% of the cost on a low income, capped at 5,215 GBP, modelled), so you pay 1,788 GBP. It saves about 41 GBP a month on your recorded energy bill of 230 GBP (modelled 18% of the bill, capped so all savings together stay under the bill), so the money you pay back takes about 3.6 years to come back in lower bills. The energy rating rises from E to D (modelled, 12 points), and resale value rises by about 2,235 GBP (50% of the cost, modelled) — less than it costs, so this is for lower bills and a warmer home, not a flip. On a bank loan over 60 months it is 35 GBP a month, 2,083 GBP in all (modelled).',
    'the insulation quote is whole');
  assert.equal(q.grossLocal - q.grantLocal, q.netLocal, 'gross less grant is the net charge');
  assert.ok(q.upliftLocal < q.netLocal + q.grantLocal, 'uplift is under the gross cost');
  const glazing = hr.retrofitQuote(S, 'glazing', prop.id);
  assert.equal(glazing.grantLocal, 5215, 'the grant is capped, measured');
  assert.equal(glazing.grantCapLocal, 5215, 'the cap itself is measured');
  assert.equal(glazing.netLocal, 3725, 'glazing net after capped grant, measured');
  assert.equal(glazing.paybackYears, 11.1, 'glazing payback named, measured');
  const heat = hr.retrofitQuote(S, 'heatpump', prop.id);
  assert.equal(heat.grossLocal, 13410, 'heat pump gross, measured');
  assert.equal(heat.savingLocal, 58, 'heat pump saving is 25% of the 230 bill, measured');
  assert.ok(heat.savingLocal <= heat.billLocal, 'saving never passes the bill');
  /* Higher income, smaller grant share. */
  S.career.job = { monthlyGross: 5000 };
  const heatRich = hr.retrofitQuote(S, 'heatpump', prop.id);
  assert.equal(heatRich.grantLocal, 3353, 'standard-income grant is 25%, measured');
  assert.equal(heatRich.lowIncome, false, 'a 5,000 income is not low here');
  delete S.career.job;
  /* Battery needs panels first: extra storage, not a second solar. */
  assert.equal(hr.retrofitQuote(S, 'battery', prop.id).words,
    'A solar battery stores what rooftop panels make, and Test Flat has no rooftop solar yet (modelled). Fit the panels first; the battery is extra storage on top of them, not a second solar saving.',
    'the battery-without-panels truth is whole');
  /* Fit: quote = charge, rating and value move by the quoted
     amounts, monthly saving paid by the tick and deduped. */
  const before = S.money.cash;
  const f = hr.fitRetrofit(S, 'insulation', prop.id);
  assert.equal(f.ok, true, f.msg);
  assert.equal(before - S.money.cash, q.netLocal, 'fit quote = charge, to the unit');
  assert.equal(f.msg,
    'Fitted insulation at Test Flat for 1,788 GBP after a 2,682 GBP grant (modelled, 4,470 GBP gross). The energy rating is now D (modelled) and about 41 GBP a month comes off the energy bill, capped under the bill itself.',
    'the fit journal is whole');
  assert.equal(prop.energyScore, 57, 'rating points landed, measured');
  assert.equal(prop.nativeValue, 302235, 'value rose by the bounded uplift only, measured');
  assert.equal(hr.fitRetrofit(S, 'insulation', prop.id).ok, false, 'fitting twice is refused');
  S.month = 7;
  const tickBefore = S.money.cash;
  hr.tickHomeRetrofitAfterSettlement(S);
  assert.equal(S.money.cash - tickBefore, 41, 'the tick pays the quoted saving, measured');
  hr.tickHomeRetrofitAfterSettlement(S);
  assert.equal(S.money.cash - tickBefore, 41, 'the tick is deduped by month, never double-paid');
  /* Cash refusal charges nothing. */
  const poor = mk('gbr', 40, 2025);
  const pp = buy(poor, 'Poor Flat', 300000);
  poor.money.cash = 100;
  const refused = hr.fitRetrofit(poor, 'heatpump', pp.id);
  assert.equal(refused.ok, false, 'no cash, no fitting');
  assert.equal(poor.money.cash, 100, 'nothing was charged on refusal');
}

/* 3. Combined cap with existing solar: retrofit plus the weak16
      solar saving stay under the bill, so the pair cannot print. */
{
  const S = mk('gbr', 40, 2025);
  const prop = buy(S, 'Solar House', 300000);
  prop.upgrades = ['solar'];
  for (const m of ['insulation', 'glazing', 'heatpump', 'battery']) {
    assert.equal(hr.fitRetrofit(S, m, prop.id).ok, true, m);
  }
  assert.equal(hr.retrofitSavingShare(S, prop), 0.6, 'retrofit share capped at 60%');
  assert.equal(hr.retrofitMonthlySavingLocal(S, prop), 103,
    'combined cap: 45% of the 230 bill beside solar 40%, measured');
  assert.ok(103 + Math.round(230 * 0.4) <= Math.round(230 * 0.85) + 1,
    'retrofit plus solar stay under 85% of the bill');
  assert.equal(hr.energyGradeOf(hr.energyScoreOf(prop)), 'B', 'rating after all four, measured');
}

/* 4. Era gates: glazing, battery and heat pumps arrive when they
      arrive; early heat pumps cost more and get no grant. */
{
  const S70 = mk('gbr', 40, 1970);
  const p70 = buy(S70, 'Older House', 20000);
  assert.equal(hr.retrofitQuote(S70, 'glazing', p70.id).words,
    'Double glazing is not a normal fitting in United Kingdom in 1970 (modelled: it arrives around 1978), so there is none to buy.',
    'the 1970 glazing gate is whole');
  assert.equal(hr.retrofitQuote(S70, 'heatpump', p70.id).words,
    'A heat pump for a home is not a thing you can buy in United Kingdom in 1970 (modelled: rare from about 1992, mainstream from about 2022).',
    'the 1970 heat-pump gate is whole');
  const S00 = mk('gbr', 40, 2000);
  const p00 = buy(S00, 'Old House', 100000);
  const early = hr.retrofitQuote(S00, 'heatpump', p00.id);
  assert.equal(early.premium, true, 'a 2000 UK heat pump is pre-mainstream');
  assert.equal(early.grantLocal, 0, 'no grant before the grant era');
  assert.equal(early.words,
    'Heat pump at Old House costs 11,736 GBP fitted (modelled). Heat pumps are not mainstream here until about 2022 (modelled), so this early fitting costs 60% more and no grant pays toward it — household support starts around 2013: you pay the whole 11,736 GBP. It saves about 32 GBP a month on your recorded energy bill of 126 GBP (modelled 25% of the bill, capped so all savings together stay under the bill), so the money you pay back takes about 30.6 years to come back in lower bills. The energy rating rises from E to C (modelled, 15 points), and resale value rises by about 4,694 GBP (40% of the cost, modelled) — less than it costs, so this is for lower bills and a warmer home, not a flip. On a bank loan over 60 months it is 228 GBP a month, 13,672 GBP in all (modelled).',
    'the early heat-pump quote is whole');
  assert.equal(hr.retrofitQuote(S00, 'battery', p00.id).words,
    'Home solar battery storage is not sold in United Kingdom in 2000 (modelled: it arrives around 2016), so there is none to buy.',
    'the 2000 battery gate is whole');
}

/* 5. Loan route: booked into the same loans ledger, quote =
      monthly payment, income gate named, cash untouched. */
{
  const S = mk('gbr', 40, 2025);
  const prop = buy(S, 'Loan House', 300000);
  S.career.job = { monthlyGross: 5000 };
  const q = hr.retrofitQuote(S, 'heatpump', prop.id);
  const before = S.money.cash;
  const f = hr.fitRetrofit(S, 'heatpump', prop.id, 'loan');
  assert.equal(f.ok, true, f.msg);
  assert.equal(S.money.cash - before, 0, 'loan drawn and spent: cash unmoved');
  const loan = S.money.loans.at(-1);
  assert.equal(loan.balance, q.loanTotalLocal, 'loan balance is the quoted total');
  assert.equal(loan.monthlyPayment, q.loanMonthlyLocal, 'loan payment is the quoted payment');
  assert.equal(loan.remainingMonths, 60, 'loan term is the quoted term');
  assert.ok(loan.flatMarkup > 1, 'interest is inside the quoted total, not added later');
  const noJob = mk('gbr', 40, 2025);
  const pj = buy(noJob, 'No Job House', 300000);
  assert.equal(hr.fitRetrofit(noJob, 'heatpump', pj.id, 'loan').msg,
    'The bank will not lend for heat pump at No Job House (modelled): 160 GBP a month needs an income of about 480 GBP a month and yours is 0 GBP. Nothing was charged; pay in cash or leave it.',
    'the loan refusal is whole');
}

/* 6. Planning: permitted development vs full application, fee
      quote = charge, rooms derived from size, uplift bounded,
      build finishing in the tick. */
{
  const S = mk('gbr', 40, 2025);
  const prop = buy(S, 'Test Flat', 300000);
  const ext = hr.planningQuote(S, 'extension', prop.id);
  assert.equal(ext.words,
    'An extension at Test Flat adds 20 m² and 2 rooms, 1 of them a bedroom (modelled, rooms derived from the new size). Building costs 38,740 GBP and takes 4 months (modelled), and resale value rises by about 21,307 GBP (55% of the build cost, modelled) — less than it costs. This needs a full application here (modelled): a 268 GBP fee, neighbours may object (35% modelled), refusal runs about 15% and more when neighbours object, and an appeal costs 402 GBP and succeeds about 40% of the time (modelled).',
    'the extension quote is whole');
  assert.ok(ext.upliftLocal < ext.buildLocal, 'extension uplift under build cost');
  const loft = hr.planningQuote(S, 'loft', prop.id);
  assert.equal(loft.pdRoute, true, 'a UK loft is permitted development modelled');
  assert.equal(loft.feeLocal, 107, 'certificate fee is 40% of the full fee, measured');
  assert.equal(loft.addedRooms, 2, 'loft rooms derived from 80 to 105 m², measured');
  assert.equal(loft.addedBedrooms, 1, 'loft bedroom derived, measured');
  const cons = hr.planningQuote(S, 'conservatory', prop.id);
  assert.equal(cons.addedRooms, 1, 'conservatory adds 1 room, singular');
  assert.ok(cons.words.includes('adds 12 m² and 1 room ('), 'singular room count in words');
  const before = S.money.cash;
  const applied = hr.applyPlanning(S, 'loft', prop.id);
  assert.equal(applied.ok, true, applied.msg);
  assert.equal(before - S.money.cash, loft.feeLocal + loft.buildLocal,
    'planning quote = charge, fee and build together');
  assert.equal(applied.msg,
    'Permitted development confirmed for the loft conversion at Test Flat (modelled): 107 GBP certificate fee and 33,525 GBP of building work, done in 3 months.',
    'the permitted-development journal is whole');
  assert.equal(hr.planningQuote(S, 'extension', prop.id).ok, false,
    'one live project per home at a time');
  S.month = 9;
  hr.tickHomeRetrofitAfterSettlement(S);
  assert.equal(prop.areaM2, 105, 'area landed with the build, measured');
  assert.equal(prop.rooms, 5, 'rooms landed with the build, measured');
  assert.ok(journalHas(S,
    'The loft conversion at Test Flat is finished (modelled): 25 m² and 2 rooms added, so the home is now 105 m² with 5 rooms, worth about 320,115 GBP.'),
    'the finished-build journal is whole');
}

/* 7. Refusal, neighbour objection and appeal, both ways.
      weak33b (2026-12-31): journal ids got their own counter
      (S.journalSeq), so the default seed's House became prop_6 /
      planning_8 and the June extension was granted with no
      objection - the refusal precondition moved, not the planning
      rule. Seed 1's House is prop_7 / planning_9 and June is
      refused after objection with the appeal dismissed, as
      measured before. No seed gives a refused January extension
      with a won appeal any more, so the won-appeal fixture moves
      to September 2025 on the default seed, where it is refused
      and the appeal succeeds; fee and build figures are unchanged. */
{
  const S = mk('gbr', 40, 2025, { month: 6, seed: 1 });
  const prop = buy(S, 'House', 300000);
  const e = hr.applyPlanning(S, 'extension', prop.id);
  assert.equal(e.refused, true, 'June 2025 extension is refused, measured');
  assert.equal(e.objected, true, 'neighbours objected, measured');
  assert.equal(e.msg,
    'Planning permission for the extension at House was refused (modelled) after neighbours objected. The 268 GBP fee is gone. An appeal costs 402 GBP and succeeds about 40% of the time (modelled), or the idea can be dropped.',
    'the refusal journal is whole');
  const before = S.money.cash;
  const appeal = hr.appealPlanning(S, e.record.id);
  assert.equal(appeal.won, false, 'this appeal is dismissed, measured');
  assert.equal(before - S.money.cash, 402, 'appeal quote = charge');
  assert.equal(appeal.msg,
    'The planning appeal for the extension at House was dismissed (modelled). The 402 GBP appeal cost is gone and nothing is built.',
    'the dismissed-appeal journal is whole');
  const S2 = mk('gbr', 40, 2025, { month: 9 });
  const p2 = buy(S2, 'House', 300000);
  const e2 = hr.applyPlanning(S2, 'extension', p2.id);
  assert.equal(e2.refused, true, 'September 2025 extension is refused, measured');
  const won = hr.appealPlanning(S2, e2.record.id);
  assert.equal(won.won, true, 'this appeal succeeds, measured');
  assert.equal(won.msg,
    'The planning appeal for the extension at House succeeded (modelled): 402 GBP of appeal cost, then 38,740 GBP of building work, done in 4 months.',
    'the won-appeal journal is whole');
  const S3 = mk('gbr', 40, 2025, { month: 6, seed: 1 }); /* same refused June as above, weak33b */
  const p3 = buy(S3, 'House', 300000);
  const e3 = hr.applyPlanning(S3, 'extension', p3.id);
  assert.equal(hr.dropPlanning(S3, e3.record.id).msg,
    'Dropped the refused extension idea at House (modelled). The 268 GBP application fee stays spent.',
    'the dropped-idea journal is whole');
}

/* 8. Unpermitted build: fee saved, enforcement removes it and
      takes rooms and value back; regularising ends the risk. */
{
  const S = mk('gbr', 40, 2025);
  const prop = buy(S, 'House', 300000);
  const before = S.money.cash;
  const u = hr.applyPlanning(S, 'conservatory', prop.id, 'unpermitted');
  assert.equal(u.ok, true, u.msg);
  assert.equal(before - S.money.cash, 11622, 'no fee on the unpermitted route, build only');
  assert.equal(u.msg,
    'Builders started the conservatory at House with no permission at all (modelled): 11,622 GBP of building work, no fee paid, done in 2 months. Enforcement can order it removed for 4 years.',
    'the unpermitted journal is whole');
  S.month = 8;
  hr.tickHomeRetrofitAfterSettlement(S);
  assert.equal(prop.areaM2, 92, 'unpermitted area landed, measured');
  assert.equal(prop.rooms, 4, 'unpermitted room landed, measured');
  const reg = hr.regularisePlanning(S, u.record.id);
  assert.equal(reg.refused, false, 'regularising succeeds here, measured');
  assert.equal(reg.msg,
    'Retrospective permission granted for the conservatory at House (modelled) for a 402 GBP fee. The enforcement risk ends.',
    'the regularised journal is whole');

  const S2 = mk('gbr', 40, 2025);
  const p2 = buy(S2, 'House', 300000);
  const u2 = hr.applyPlanning(S2, 'conservatory', p2.id, 'unpermitted');
  S2.month = 8;
  hr.tickHomeRetrofitAfterSettlement(S2);
  u2.record.id = 'planning_x1'; /* measured: enforcement lands in Jan 2027 for this record */
  S2.year = 2027; S2.month = 1;
  const before2 = S2.money.cash;
  hr.tickHomeRetrofitAfterSettlement(S2);
  assert.equal(before2 - S2.money.cash, 5221, 'removal plus fine, measured exact');
  assert.equal(p2.areaM2, 80, 'enforcement took the area back');
  assert.equal(p2.rooms, 3, 'enforcement took the room back');
  assert.equal(p2.nativeValue, 300000, 'enforcement took the uplift back');
  assert.ok(journalHas(S2,
    'Planning enforcement caught the unpermitted conservatory at House (modelled): it must come down. Removal costs 4,649 GBP and the fine is 572 GBP, 5,221 GBP in all, and the 12 m² and 1 room are taken back.'),
    'the enforcement journal is whole');
}

/* 9. Deposit protection as landlord: register in time or late,
      penalty exact and owed in net worth, pay it or be claimed
      against, deposit itself never moves. */
{
  const S = mk('gbr', 40, 2025);
  const prop = letHome(S, buy(S, 'Let Flat', 300000), 1200, 2025 * 12 + 1);
  const q = hr.depositProtectionQuote(S, prop.id);
  assert.equal(q.words,
    'The 1,200 GBP tenant deposit at Let Flat must sit in a government-backed deposit scheme (modelled) within 30 days of the tenancy starting (modelled). Registering costs 45 GBP (modelled scheme fee, your cost, never taken from the deposit); registering late can cost a penalty of 2 times the deposit, 2,400 GBP, paid to the tenant (modelled). The deposit itself does not move: it stays counted as money you owe the tenant.',
    'the protection quote is whole');
  const before = S.money.cash;
  const pr = hr.protectDeposit(S, prop.id);
  assert.equal(pr.late, true, 'registered 5 months in is late');
  assert.equal(pr.penaltyLocal, 2400, 'penalty is 2x the deposit, measured exact');
  assert.equal(before - S.money.cash, 45, 'only the scheme fee left cash');
  assert.equal(prop.landlord.deposit.amountLocal, 1200, 'the deposit itself did not move');
  assert.equal(pr.msg,
    'Protected the 1,200 GBP tenant deposit at Let Flat in a government-backed deposit scheme (modelled) for a 45 GBP fee (modelled). It was registered late, so a penalty of 2,400 GBP (2 times the deposit, modelled) stands owed to the tenant until it is paid or claimed.',
    'the late-protection journal is whole');
  const nw = netWorthLines(S).find(l => l.id === 'retrofitPenaltyDue');
  assert.equal(nw.value, -2400, 'the standing penalty is owed in net worth');
  assert.equal(nw.label, 'Deposit, licence and planning penalties owed', 'the net-worth line is named');
  const payBefore = S.money.cash;
  const paid = hr.payDepositPenalty(S, prop.id);
  assert.equal(payBefore - S.money.cash, 2400, 'penalty quote = charge');
  assert.equal(paid.msg,
    'Paid the 2,400 GBP late deposit-protection penalty to the tenant at Let Flat (modelled). The deposit itself still stands protected and owed back at the end of the tenancy.',
    'the penalty-paid journal is whole');
  assert.equal(S.homeRetrofit.penaltyDueLocal, 0, 'nothing owed after paying');

  /* In time: no penalty. Claimed against: the tick collects. */
  const S2 = mk('gbr', 40, 2025);
  const p2 = letHome(S2, buy(S2, 'Let Flat', 300000), 1200, 2025 * 12 + 6);
  const inTime = hr.protectDeposit(S2, p2.id);
  assert.equal(inTime.late, false, 'registered in the starting month is in time');
  assert.equal(inTime.penaltyLocal, 0, 'no penalty in time');
  const S3 = mk('gbr', 40, 2025);
  const p3 = letHome(S3, buy(S3, 'Let Flat', 300000), 1200, 2025 * 12 + 1);
  hr.protectDeposit(S3, p3.id);
  hr.applyLicence(S3, p3.id); /* licensed, so only the penalty can land */
  S3.year = 2026; S3.month = 1;
  const claimBefore = S3.money.cash;
  hr.tickHomeRetrofitAfterSettlement(S3);
  assert.equal(claimBefore - S3.money.cash, 2400, 'the tenant claimed the penalty in January, measured');
  assert.ok(journalHas(S3,
    'The tenant at Let Flat claimed the late deposit-protection penalty: 2,400 GBP paid (modelled). The deposit itself still stands protected.'),
    'the claimed-penalty journal is whole');
  /* Before the scheme era, honest words and no charge. */
  const S05 = mk('gbr', 40, 2005);
  const p05 = letHome(S05, buy(S05, 'Let Flat', 200000), 800, 2005 * 12 + 6);
  assert.ok(hr.depositProtectionQuote(S05, p05.id).words.includes('one arrives around 2007'),
    'pre-2007 Britain has no scheme yet, named');
  assert.equal(hr.protectDeposit(S05, p05.id).ok, false, 'nothing to register pre-scheme');
}

/* 10. Adjudication as landlord: itemised claim, shares sum
       exactly to the deposit, settlement closed once. */
{
  const S = mk('gbr', 40, 2025);
  const prop = letHome(S, buy(S, 'Let Flat', 300000), 1200, 2025 * 12 + 6);
  hr.protectDeposit(S, prop.id);
  prop.landlord.depositSettlement = { tenantName: 'Tenant One',
    items: [{ label: 'Tenant damaged a wall', costLocal: 400 },
      { label: 'Broken window', costLocal: 200 }],
    totalLocal: 600, depositLocal: 1200, remainderLocal: 600,
    status: 'pending', arrearsKeptLocal: 0 };
  const before = S.money.cash;
  const adj = hr.adjudicateLandlordDeposit(S, prop.id);
  assert.equal(adj.ok, true, adj.msg);
  /* weak33b repin (2026-12-31): journal-ID decoupling made this flat
     prop_6 where it was prop_7, and the adjudication hash now allows
     77% of the claim where it allowed 87% - kept 522 -> 462, returned
     678 -> 738, measured. The shares still sum to the deposit. */
  assert.equal(adj.keptLocal, 462, 'kept share, measured exact');
  assert.equal(adj.returnedLocal, 738, 'returned share, measured exact');
  assert.equal(adj.keptLocal + adj.returnedLocal, adj.depositLocal,
    'adjudication shares sum exactly to the deposit');
  assert.equal(before - S.money.cash, 738, 'only the returned share left cash');
  assert.equal(adj.msg,
    'Scheme adjudication at Let Flat (modelled): deductions claimed were tenant damaged a wall (400 GBP), broken window (200 GBP), 600 GBP against a 1,200 GBP deposit. The scheme allowed 77% of the claim on the evidence, so 462 GBP is kept and 738 GBP goes back to Tenant One — the two sum to the deposit exactly.',
    'the adjudication journal is whole');
  assert.equal(prop.landlord.deposit.held, false, 'the deposit is settled');
  assert.equal(hr.adjudicateLandlordDeposit(S, prop.id).ok, false,
    'a settled deposit cannot be adjudicated twice');
  /* No adjudication invented where none is modelled. */
  const E = mk('egy', 40, 2025);
  const pe = letHome(E, buy(E, 'Cairo Flat', 3000000), 20000, 2025 * 12 + 6);
  pe.landlord.depositSettlement = { tenantName: 'Tenant One', items: [],
    totalLocal: 5000, depositLocal: 20000, remainderLocal: 15000,
    status: 'pending', arrearsKeptLocal: 0 };
  assert.equal(hr.adjudicateLandlordDeposit(E, pe.id).ok, false,
    'no scheme adjudication invented for Egypt');
}

/* 11. Deposit protection as tenant: status, penalty claim,
       itemised deductions, adjudication cap read by the refund. */
{
  const mkTenant = leaseId => {
    const S = mk('gbr', 30, 2025);
    S.housing.mode = 'rent'; S.housing.monthlyRent = 1200;
    S.housing.playerLease = { id: leaseId, homeId: 'home1', name: 'Rented Flat',
      country: 'gbr', deposit: 1200, status: 'active', startedAt: 2025 * 12 + 1,
      landlord: 'Landlord of Rented Flat', rentArrears: 100,
      damage: [{ id: 'd1', label: 'Accidental broken cupboard door', cost: 300,
        playerCaused: true, recorded: true, status: 'open' }] };
    S.housing.currentHomeId = 'home1';
    return S;
  };
  const S = mkTenant('lease_test1');
  assert.equal(hr.tenantDepositStatus(S).words,
    'Your 1,200 GBP rental deposit is protected in a government-backed deposit scheme (modelled), registered inside the 30-day deadline. At the end of the tenancy the deductions are itemised and the scheme adjudicates any dispute.',
    'the protected-tenant truth is whole');
  assert.equal(hr.tenantDeductionsQuote(S).words,
    'End-of-tenancy deductions on your 1,200 GBP deposit, itemised (modelled): unpaid rent 100 GBP, accidental broken cupboard door 300 GBP. That is 400 GBP deducted and 800 GBP back when you move.',
    'the itemised deductions are whole');
  const adj = hr.adjudicateTenantDeposit(S);
  assert.equal(adj.capLocal, 234, 'adjudication cap is 78% of the claim, measured');
  assert.equal(adj.msg,
    'Scheme adjudication of your deposit deductions (modelled): damage claimed was 300 GBP, the scheme allowed 78% of it on the evidence, so at most 234 GBP comes off for damage when you move. With 100 GBP of unpaid rent, 866 GBP of your 1,200 GBP deposit comes back — deductions and refund sum to the deposit exactly.',
    'the tenant adjudication journal is whole');
  const preview = tenancy.playerLeaseRefundPreview(S);
  assert.equal(preview.refundedLocal, 866, 'the refund preview reads the same cap');
  assert.equal(preview.arrearsDeducted + preview.damageDeducted + preview.refundedLocal,
    preview.depositHeldLocal, 'preview parts sum exactly to the deposit');
  const before = S.money.cash;
  const closed = tenancy.closePlayerLease(S);
  assert.equal(closed.refundedLocal, 866, 'the refund itself pays the adjudicated figure once');
  assert.equal(S.money.cash - before, 866, 'refund quote = charge');
  /* Unprotected: the penalty can be claimed, once. */
  const U = mkTenant('lease_y11'); /* measured: never protected */
  const status = hr.tenantDepositStatus(U);
  assert.equal(status.protected, false, 'this landlord never protected it');
  assert.equal(status.penaltyLocal, 2400, 'tenant penalty is 2x the deposit, measured');
  const claimBefore = U.money.cash;
  const claim = hr.claimTenantDepositPenalty(U);
  assert.equal(U.money.cash - claimBefore, 2400, 'penalty claim pays exact');
  assert.equal(claim.msg,
    'Claimed the late deposit-protection penalty from your landlord: 2,400 GBP paid to you (modelled). Your 1,200 GBP deposit itself still stands to come back at the end of the tenancy, less any itemised deductions.',
    'the tenant claim journal is whole');
  assert.equal(hr.claimTenantDepositPenalty(U).ok, false, 'the penalty is claimed once only');
}

/* 12. Landlord licensing: fee plus certificates itemised, quote
       = charge, HMO rate, refusal for a serious record, warning
       and grace before a capped repayment order. */
{
  const S = mk('gbr', 40, 2025);
  const prop = letHome(S, buy(S, 'Let Flat', 300000));
  const q = hr.licenceQuote(S, prop.id);
  assert.equal(q.words,
    'Letting Let Flat needs a selective or HMO landlord licence (modelled): 1,043 GBP licence fee plus 268 GBP of safety certificates (gas, electrics and energy rating, modelled), 1,311 GBP in all for 5 years. Letting without it risks a rent repayment order of up to 12 months of rent, 14,400 GBP at this rent (modelled). The licence is your cost as landlord, never the tenant\'s deposit or the building service charge.',
    'the licence quote is whole');
  assert.equal(q.feeLocal + q.certsLocal, q.totalLocal, 'fee plus certificates is the total');
  const before = S.money.cash;
  const li = hr.applyLicence(S, prop.id);
  assert.equal(li.ok, true, li.msg);
  assert.equal(before - S.money.cash, q.totalLocal, 'licence quote = charge, to the unit');
  assert.equal(li.msg,
    'Licensed Let Flat to let for 5 years (modelled): 1,043 GBP licence fee plus 268 GBP of safety certificates, 1,311 GBP in all. Renewal falls due in 2030.',
    'the licence journal is whole');
  assert.equal(hr.licenceStatus(S, prop).licensed, true, 'licensed status reads back');
  assert.equal(hr.applyLicence(S, prop.id).ok, false, 'no double licence inside the term');

  const big = mk('gbr', 40, 2025);
  const pb = letHome(big, buy(big, 'Big House', 500000, { rooms: 6 }));
  const hmo = hr.licenceQuote(big, pb.id);
  assert.equal(hmo.hmo, true, '6 rooms let is an HMO here modelled');
  assert.equal(hmo.feeLocal, 1669, 'HMO fee, measured');
  assert.equal(hmo.totalLocal, 1937, 'HMO total with certificates, measured');
  big.legal.criminalRecord = true;
  const cashBefore = big.money.cash;
  const refused = hr.applyLicence(big, pb.id);
  assert.equal(refused.ok, false, 'a serious record is refused');
  assert.equal(big.money.cash, cashBefore, 'no fee taken on refusal');
  assert.equal(refused.msg,
    'The licence for Big House was refused at the fit-and-proper check (modelled): a serious record stands against you, so you are not a fit person to hold a landlord licence here. No fee was taken. Letting the home anyway risks a rent repayment order of up to 14,400 GBP (modelled).',
    'the licence refusal is whole');

  /* Unlicensed: warned first, grace, then a capped order.
     weak33b (2026-12-31): seed 1, because on the default seed the
     flat is prop_6 and the repayment-order hash lands in January
     2027 instead of 2028, so this fixture's January ticks (2026,
     then 2028) would miss it entirely. Seed 1's flat is prop_7:
     no order in January 2026, the capped order in January 2028,
     as measured before. */
  const U = mk('gbr', 40, 2025, { seed: 1 });
  const pu = letHome(U, buy(U, 'Let Flat', 300000));
  const cashU = U.money.cash;
  hr.tickHomeRetrofitAfterSettlement(U);
  assert.equal(U.money.cash, cashU, 'the warning charges nothing');
  assert.ok(journalHas(U,
    'Let Flat is let with no landlord licence standing (modelled). You have 6 months to license it from the Real Estate tab before a rent repayment order can land. Nothing is charged yet.'),
    'the licence warning is whole');
  U.year = 2026; U.month = 1;
  hr.tickHomeRetrofitAfterSettlement(U);
  assert.equal(U.money.cash, cashU, 'no order lands in the first January here, measured');
  U.year = 2028; U.month = 1;
  hr.tickHomeRetrofitAfterSettlement(U);
  assert.equal(cashU - U.money.cash, 14400,
    'the repayment order is capped at 12 months of rent, measured exact');
  assert.ok(journalHas(U,
    'A rent repayment order landed for letting Let Flat unlicensed (modelled): 12 months of rent repaid to the tenant, 14,400 GBP in all, capped at 12 months. License the home to stop the next one.'),
    'the repayment-order journal is whole');
  /* Before the licensing era, no licence needed. */
  const old = mk('gbr', 40, 2000);
  const po = buy(old, 'Old Flat', 150000);
  assert.ok(hr.licenceQuote(old, po.id).words.includes('it arrives around 2006'),
    'pre-2006 Britain needs no licence, named');
}

/* 13. Old-save repair and the panel: nothing invented on load,
       the four sections render with buttons, singular counts. */
{
  const S = mk('gbr', 40, 2025);
  delete S.homeRetrofit;
  ensureExtendedState(S);
  assert.deepEqual(S.homeRetrofit, { retrofits: [], projects: [], licences: {},
    penaltyDueLocal: 0, lastTickAbs: null, modelled: true },
    'an old save starts with no retrofit records and no money moved');
  S.homeRetrofit = { retrofits: 'junk', projects: [null, { id: 'x' }],
    licences: [], penaltyDueLocal: 'x' };
  ensureExtendedState(S);
  assert.deepEqual(S.homeRetrofit.retrofits, [], 'junk retrofits repaired to empty');
  assert.deepEqual(S.homeRetrofit.projects, [{ id: 'x' }], 'a plausible project is kept');
  assert.deepEqual(S.homeRetrofit.licences, {}, 'junk licences repaired to empty');
  assert.equal(S.homeRetrofit.penaltyDueLocal, 0, 'junk penalty repaired to zero');

  const P = mk('gbr', 40, 2025);
  const prop = buy(P, 'Test Flat', 300000);
  hr.fitRetrofit(P, 'insulation', prop.id);
  const html = renderRealEstateTabHtml(P);
  const text = strip(html);
  assert.ok(text.includes('Retrofit, planning, deposit protection and landlord licensing'),
    'the panel renders on the Real Estate tab');
  assert.ok(text.includes('Home retrofit: insulation, heat pump, battery, glazing'),
    'the retrofit section renders');
  assert.ok(text.includes('Planning permission: extension, loft, conservatory'),
    'the planning section renders');
  assert.ok(text.includes('Tenancy deposit protection'), 'the deposit section renders');
  assert.ok(text.includes('Landlord licensing'), 'the licensing section renders');
  assert.ok((html.match(/data-action="home-retrofit"/g) || []).length >= 8,
    'the panel carries its action buttons');
  const panelText = strip(hr.renderHomeRetrofitHtml(P, esc));
  assert.ok(!/(?<![\d.])1 rooms\b|(?<![\d.])1 months\b|(?<![\d.])1 years\b/.test(panelText),
    'no pluralised singular counts on this panel');
  const action = hr.homeRetrofitAction(P, 'retro-fit', prop.id, 'glazing');
  assert.equal(action.ok, true, 'the action router fits glazing');
  assert.equal(hr.homeRetrofitAction(P, 'nope', prop.id, '').ok, false,
    'an unknown action does nothing');
}

console.log('weak33-c home retrofit, planning, deposit protection and landlord licensing: all checks passed');
