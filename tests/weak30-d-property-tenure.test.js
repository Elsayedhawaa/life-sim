/* Weak30 slice D: property tenure & building charges.
   Before (measured on weak29 7e09665f): "leasehold", "ground rent"
   and "noise complaint" in zero files under src/. A monthly service
   charge existed (economyEngine, catalogue figure) with no budget
   behind it, flats in buildings existed with no tenure truth, and
   loud-neighbour events existed with no complaint record.
   All figures modelled and labelled. Quote = charge throughout. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const ten = await import('../src/systems/propertyTenure.js');
const data = await import('../src/data/propertyTenureData.js');
const eco = await import('../src/systems/economyEngine.js');
const plm = await import('../src/systems/propertyLandlord.js');
const { setPropertyValueLocal } = await import('../src/systems/propertyValue.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { getHousingFor } = await import('../src/data/institutions.js');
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
    nativeValue: val, nativeMonthlyRent: 1000, downInPlayerLocal: val,
    happinessBoost: 4, ...extra }, null, { moveIn: true });
  assert.equal(r.ok, true, r.msg);
  return r.prop;
};
const journalHas = (S, text) => (S.journal || []).some(j => String(j.text || j) === text);

/* 1. The table covers exactly the 18 countries; leasehold is honest
      where it exists and absent where it does not. */
{
  assert.deepEqual(Object.keys(ten.TENURE_COUNTRY).sort(), [...COUNTRY_IDS].sort(),
    'the modelled tenure table covers the 18 countries and no others');
  const leasehold = COUNTRY_IDS.filter(id => data.tenureProfile(id).flat === 'leasehold');
  assert.deepEqual(leasehold.sort(), ['gbr', 'sgp'], 'only England/Wales-style and Singapore flats are leasehold (modelled)');
  assert.equal(data.tenureProfile('egy').flat, 'freehold', 'Egypt flats are freehold shares, no leasehold invented');
  assert.equal(data.tenureProfile('swe').flat, 'cooperative', 'Swedish flats are tenant-owner cooperatives');
  assert.equal(data.tenureProfile('gbr').groundRentPeppercornFrom, 2022, 'peppercorn ground rent era gate stands');
  assert.equal(data.leaseValueFactor(125), 1, 'a long lease is worth the full value');
  assert.equal(data.leaseValueFactor(68), 0.896, 'the modelled curve at 68 years');
  assert.equal(data.leaseValueFactor(45), 0.695, 'the modelled curve at 45 years');
}

/* 2. Tenure truth at purchase: full term, peppercorn era, countdown,
      value drag, mortgage floor refusal in the purchase core. */
{
  const S = mk('gbr', 40, 2025);
  const p = buy(S, 'Test Flat', 300000);
  assert.equal(p.tenure.kind, 'leasehold', 'a London flat is leasehold');
  assert.equal(p.tenure.leaseEndYear, 2150, 'a fresh lease starts at the modelled 125 years');
  assert.equal(p.tenure.groundRentAnnualNative, 0, 'a 2025 lease pays peppercorn ground rent');
  assert.equal(ten.tenureWords(S, p),
    'Test Flat is a leasehold flat (modelled): 125 years left on the lease, so it is worth 100% of the same home with a long lease, and ground rent is a peppercorn (nothing to pay).',
    'the tenure truth is whole');
  S.year = 2035;
  assert.equal(data.leaseYearsLeft(p, S.year), 115, 'the lease counts down with the years');

  const O = mk('gbr', 40, 2010);
  const old = buy(O, 'Old Flat', 200000, { leaseYearsRemaining: 68 });
  assert.equal(old.valueInPlayerMoney, 179200, 'a 68-year lease prices the value down at once');
  assert.equal(ten.tenureWords(O, old),
    'Old Flat is a leasehold flat (modelled): 68 years left on the lease, so it is worth 90% of the same home with a long lease, and ground rent is 156 GBP a year.',
    'the short-lease truth is whole');
  assert.equal(ten.mortgageLeaseQuote(O, old, 15).words,
    'A 15-year mortgage passes the modelled lease floor on Old Flat: 68 years left, and lenders want at least 60 years.',
    '68 years passes the modelled floor whole');

  const short = buy(mk('gbr', 40, 2010), 'Short Flat', 200000, { leaseYearsRemaining: 45 });
  const S3 = mk('gbr', 40, 2010);
  const mq = ten.mortgageLeaseQuote(S3, short, 15);
  assert.equal(mq.ok, false, '45 years fails the modelled mortgage floor');
  assert.equal(mq.words,
    'The bank refused a mortgage on Short Flat: only 45 years are left on the lease, and lenders want at least 60 years (modelled floor: 30 years past the mortgage term). Extend the lease first.',
    'the mortgage refusal is whole');
  /* The purchase core itself refuses a mortgage on a short lease. */
  const before = S3.money.cash;
  const refused = eco.finalizePropertyPurchase(S3, { catalogId: 'x', name: 'Short Flat',
    country: 'gbr', city: 'London', tier: 'standard', rooms: 3, shape: 'apartment',
    areaM2: 80, nativeValue: 200000, nativeMonthlyRent: 1000, downInPlayerLocal: 40000,
    leaseYearsRemaining: 45, happinessBoost: 4 },
    { months: 180, nativeRemaining: 200000, nativeMonthlyInst: 1200, planKind: '15-year mortgage',
      annualRate: 0.05, bankKind: 'mortgage', lender: 'Bank' }, { moveIn: false });
  assert.equal(refused.ok, false, 'the deed core refuses the short-lease mortgage');
  assert.equal(refused.msg, `${mq.words} Nothing was bought and nothing was charged.`,
    'the refusal words are whole');
  assert.equal(S3.money.cash, before, 'a refused mortgage charges nothing');
  assert.equal(S3.housing.properties.length, 0, 'a refused mortgage buys nothing');
}

/* 3. Lease extension and enfranchisement: premium formula named,
      quote = charge, lease and value move. Era gate before 1993. */
{
  const S = mk('gbr', 40, 2010);
  const p = buy(S, 'Old Flat', 200000, { leaseYearsRemaining: 68 });
  const q = ten.leaseExtensionQuote(S, p);
  assert.equal(q.words,
    'Extending the lease on Old Flat by 90 years costs 12,151 GBP (modelled premium: 10,400 GBP marriage value share, half the value the extension adds with under 80 years left plus 1,560 GBP for 10 years of ground rent plus 191 GBP legal fees). The lease would run to 2168 and ground rent would end.',
    'the extension premium formula is whole');
  assert.equal(q.premiumLocal, 10400 + 1560 + 191, 'the premium is the sum of its named parts');
  const before = S.money.cash;
  const r = ten.extendLease(S, p);
  assert.equal(r.ok, true, r.msg);
  assert.equal(before - S.money.cash, q.premiumLocal, 'extension quote = charge, to the unit');
  assert.equal(p.tenure.leaseEndYear, 2168, 'the lease runs 90 years longer');
  assert.equal(p.tenure.groundRentAnnualNative, 0, 'ground rent ends on extension');
  assert.equal(p.valueInPlayerMoney, 200000, 'the value drag is gone with a long lease');
  assert.equal(r.msg,
    'Extended the lease on Old Flat by 90 years for 12,151 GBP (modelled premium). The lease now runs to 2168, ground rent has ended, and the home is worth 200,000 GBP.',
    'the extension journal is whole');

  const F = mk('gbr', 40, 2010);
  const fp = buy(F, 'Old Flat', 200000, { leaseYearsRemaining: 68 });
  const fq = ten.enfranchisementQuote(F, fp);
  assert.equal(fq.words,
    'Buying the freehold share for Old Flat costs 12,151 GBP (modelled: 10,400 GBP marriage value share plus 1,560 GBP for 10 years of ground rent plus 191 GBP legal fees). Your flat is 1 flat of 24 flats; after it, no lease runs down and no ground rent is paid.',
    'the enfranchisement quote is whole');
  const fBefore = F.money.cash;
  const fr = ten.buyFreeholdShare(F, fp);
  assert.equal(fr.ok, true, fr.msg);
  assert.equal(fBefore - F.money.cash, fq.premiumLocal, 'enfranchisement quote = charge');
  assert.equal(fp.tenure.kind, 'commonhold', 'the flat is held as a freehold share now');
  assert.equal(fp.valueInPlayerMoney, 200000, 'no lease drag after enfranchisement');

  const E = mk('egy', 40, 2025);
  const ep = buy(E, 'Cairo Flat', 2000000);
  assert.equal(ten.leaseExtensionQuote(E, ep).words,
    'No lease to extend on Cairo Flat: it is not leasehold (modelled).',
    'Egypt has no lease to extend, said plainly');
  assert.equal(ten.enfranchisementQuote(E, ep).ok, false, 'no freehold share to buy in Egypt');

  const N = mk('gbr', 40, 1985);
  const np = buy(N, 'Old Flat', 80000, { leaseYearsRemaining: 68 });
  const nq = ten.leaseExtensionQuote(N, np);
  assert.equal(nq.negotiated, true, 'before 1993 the extension is negotiated, era gate');
  assert.match(nq.words, /at 1\.5 times because no statutory right exists here in 1985/,
    'the era gate is named in the quote');
}

/* 4. Service-charge budget: lines sum to the charge the settlement
      already makes, reserve accrues out of it, yearly review. */
{
  const S = mk('gbr', 40, 2010);
  const p = buy(S, 'Old Flat', 200000, { leaseYearsRemaining: 68 });
  const budget = ten.serviceBudgetQuote(S, p, 240);
  assert.equal(budget.lines.reduce((n, l) => n + l.monthlyLocal, 0), 240,
    'the budget lines sum to the monthly charge exactly');
  assert.equal(budget.words,
    'Building charges on Old Flat are 240 GBP a month, 2,880 GBP a year (modelled budget): lift (1 lift) 636 GBP a year, guard and door staff 516 GBP a year, cleaning of shared areas 516 GBP a year, building insurance 348 GBP a year, reserve fund for major works 348 GBP a year, management and shared utilities 516 GBP a year. The reserve fund holds 0 GBP.',
    'the budget is whole, singular lift counted once');
  ten.tenureServiceMonth(S, p, 240);
  assert.equal(p.tenure.reserveLocal, 29, 'the reserve line accrues out of the charge, no second charge');
  assert.equal(p.tenure.lastServiceMonthlyLocal, 240, 'the charged figure is the budget figure');

  /* Settlement integration: the catalogue charge lands once, the
     reserve accrues, and the January review names the same figure. */
  const E = mk('egy', 35, 2010, { month: 1 });
  const home = getHousingFor('egy', 2010).find(h => (h.monthlyService2026 || 0) > 0);
  const bought = eco.buyProperty(E, home.id, 'egy', false, true);
  assert.equal(bought.ok, true, bought.msg);
  eco.settleHouseholdMonth(E);
  const svc = E.ledger.filter(e => /Home service charges/.test(e.label || ''));
  assert.equal(svc.length, 1, 'one service-charge ledger line, never doubled');
  assert.equal(Math.abs(svc[0].delta), bought.prop.tenure.lastServiceMonthlyLocal,
    'the budget reads the exact figure the settlement charged');
  assert.ok(bought.prop.tenure.reserveLocal > 0, 'the reserve fund accrued from the charge');
  assert.ok(journalHas(E,
    'Yearly building charge review for Shubra: Building charges on Shubra are 17 EGP a month, 204 EGP a year (modelled budget): lift (1 lift) 48 EGP a year, guard and door staff 60 EGP a year, cleaning of shared areas 36 EGP a year, building insurance 24 EGP a year, reserve fund for major works 24 EGP a year, management and shared utilities 12 EGP a year. The reserve fund holds 2 EGP.'),
    'the yearly review is whole');
}

/* 5. Major works: share exact, reserve offset, vote pass and fail,
      levy paid at once and over instalments, era gate.
      weak33b (2026-12-31): journal ids got their own counter
      (S.journalSeq), so the default seed's Condo became prop_6 and
      its HOA vote hash drew 48% - the pass precondition moved, not
      the vote rule (the failed-vote fixture below still fails at
      40%). Seed 1's Condo is prop_7 and the same vote passes at
      63%, restoring the precondition for the levy assertions; the
      instalment fixture below takes the same seed for the same
      reason. Quote, share and levy figures are unchanged. */
{
  const S = mk('usa', 40, 2025, { seed: 1 });
  const p = buy(S, 'Condo', 300000);
  const q = ten.majorWorksQuote(S, p, 'lift');
  assert.equal(q.words,
    'Lift replacement at Condo costs 480,000 USD for the building (modelled). Your share is 1 flat of 40 flats: 12,000 USD, so 12,000 USD to pay, with 2 months notice before work starts. Pay it at once or over 12 monthly instalments.',
    'the major-works share is whole');
  assert.equal(q.yourShareLocal * q.buildingUnits, q.totalLocal, 'your share times the flats is the building total');
  const vote = ten.associationVote(S, p, 'lift', true);
  assert.equal(vote.passed, true, vote.msg);
  assert.equal(p.tenure.levy.yourShareLocal, 12000, 'the passed vote raises the quoted levy');
  const before = S.money.cash;
  const paid = ten.payLevy(S, p, 'now');
  assert.equal(paid.ok, true, paid.msg);
  assert.equal(before - S.money.cash, 12000, 'levy quote = charge at once');
  assert.equal(p.tenure.levy, null, 'the levy is settled');

  /* Reserve fund offsets the share, exactly. */
  const R = mk('usa', 40, 2025);
  const rp = buy(R, 'Condo', 300000);
  rp.tenure.reserveLocal = 5000;
  const rq = ten.majorWorksQuote(R, rp, 'facade');
  assert.equal(rq.yourGrossLocal, 9000, 'facade share is 3% of the flat value');
  assert.equal(rq.yourShareLocal, 4000, 'the reserve fund pays its part first');
  assert.match(rq.words, /less 5,000 USD from the reserve fund, so 4,000 USD to pay/,
    'the reserve offset is named');

  /* Instalments: 12 payments sum to the share, ticked monthly. */
  const I = mk('usa', 40, 2025, { seed: 1 }); /* same passing vote as above, weak33b */
  const ip = buy(I, 'Condo', 300000);
  ten.associationVote(I, ip, 'lift', true);
  const spread = ten.payLevy(I, ip, 'instalments');
  assert.equal(spread.msg,
    'The lift replacement levy on Condo is spread over 12 monthly instalments (modelled): 11 instalments of 1,000 USD and a last instalment of 1,000 USD, 12,000 USD in all. The first falls due next month.',
    'the instalment plan is whole');
  const iBefore = I.money.cash;
  for (let m = 0; m < 12; m += 1) {
    I.month += 1; if (I.month > 12) { I.month = 1; I.year += 1; }
    ten.tickTenureAfterSettlement(I, {});
  }
  assert.equal(iBefore - I.money.cash, 12000, '12 instalments charge the quoted share in all');
  assert.equal(ip.tenure.levy, null, 'the instalment levy is settled');

  /* A failed vote charges nothing. */
  const V = mk('usa', 40, 2024);
  const vp = { id: 'prop_1', name: 'Condo', country: 'usa', shape: 'apartment',
    nativeValue: 300000, valueInPlayerMoney: 300000, valueYear: 2024 };
  V.housing.properties.push(vp);
  const failed = ten.associationVote(V, vp, 'lift', false);
  assert.equal(failed.passed, false, failed.msg);
  assert.equal(vp.tenure.levy, null, 'a failed vote raises no levy');

  /* Era gate: no owners association in Saudi Arabia in 2010. */
  const A = mk('sau', 40, 2010);
  const ap = buy(A, 'Riyadh Flat', 500000);
  assert.equal(ten.majorWorksQuote(A, ap, 'lift').words,
    'No owners association exists here in 2010 (modelled: from 2020), so no owners vote or major-works levy can be called on Riyadh Flat.',
    'the association era gate is whole');
}

/* 6. Dispute route and arrears consequence.
      weak33b (2026-12-31): the same journal-ID decoupling made the
      default seed's Old Flat prop_6 and its dispute hash lose, so
      the won-dispute precondition moved. Seed 1's flat is prop_7
      and the dispute is won again; fee and refund are unchanged. */
{
  const S = mk('gbr', 40, 2010, { seed: 1 });
  const p = buy(S, 'Old Flat', 200000, { leaseYearsRemaining: 68 });
  ten.tenureServiceMonth(S, p, 240);
  const q = ten.disputeQuote(S, p);
  assert.equal(q.words,
    "Disputing the building charges on Old Flat at the First-tier Tribunal costs 191 GBP (modelled fee). If the audit finds an overcharge, 15% of a year's charge (432 GBP) comes back and the fee is returned; if not, the charge stands and the fee is lost.",
    'the dispute quote is whole');
  const before = S.money.cash;
  const r = ten.disputeServiceCharge(S, p);
  assert.equal(r.won, true, r.msg);
  assert.equal(S.money.cash - before, 432, 'a won dispute returns the overcharge, fee back');
  assert.equal(ten.disputeQuote(S, p).ok, false, 'one dispute a year');

  /* Ground rent unpaid goes to arrears, blocks extension, is taken
     from the sale price, and clears for the exact figure. */
  const G = mk('gbr', 40, 2010);
  const gp = buy(G, 'Old Flat', 200000, { leaseYearsRemaining: 68 });
  G.money.cash = 5;
  ten.tickTenureAfterSettlement(G, {});
  assert.equal(gp.tenure.arrearsLocal, 13, 'one month of ground rent stands in arrears');
  assert.ok(journalHas(G,
    'You could not pay 13 GBP due on Old Flat, so it went into building arrears: 13 GBP now stands (modelled). Arrears block a lease extension and are taken from the price if you sell.'),
    'the arrears warning is whole');
  assert.equal(ten.leaseExtensionQuote(G, gp).ok, false, 'arrears block the extension');
  const sale = plm.homeSaleQuote(G, gp);
  gp.tenure.arrearsLocal = 0;
  assert.equal(plm.homeSaleQuote(G, gp).netProceeds - sale.netProceeds, 13,
    'arrears come off the sale price exactly');
  gp.tenure.arrearsLocal = 13;
  G.money.cash = 1000;
  const cleared = ten.payBuildingArrears(G, gp);
  assert.equal(cleared.msg, 'Cleared 13 GBP of building arrears on Old Flat (modelled).',
    'clearing arrears is whole');
  assert.equal(G.money.cash, 987, 'arrears clear for the exact figure');
}

/* 7. Neighbour friction both ways: complain, mediation, warnings,
      repeated-offender fine, apologise.
      weak33b (2026-12-31): seed 1 for the same reason as section 6 -
      on the default seed the flat is prop_6 and the complaint hash
      now settles calmly at complaint 1, so the carried-on branch
      this section mediates never happens. */
{
  const S = mk('gbr', 40, 2010, { seed: 1 });
  const p = buy(S, 'Old Flat', 200000, { leaseYearsRemaining: 68 });
  const c = ten.noiseComplaint(S, p, 'complain');
  assert.equal(c.msg,
    'You complained about the noise at Old Flat and it carried on. That is complaint 1 from you; mediation costs 159 GBP (modelled).',
    'the complaint is whole, singular counted once');
  const before = S.money.cash;
  const m = ten.noiseComplaint(S, p, 'mediation');
  assert.equal(before - S.money.cash, 159, 'mediation quote = charge');
  assert.equal(m.msg,
    'A mediator settled the noise dispute at Old Flat for 159 GBP (modelled). Quiet hours are agreed and the complaints are closed.',
    'mediation is whole');
  p.tenure.noise.againstYou = 2;
  const a = ten.noiseComplaint(S, p, 'apologise');
  assert.equal(a.msg,
    'You apologised to the neighbours at Old Flat and kept the noise down. 1 warning against you now stands (modelled).',
    'apologising clears one warning, singular whole');
  p.tenure.noise.againstYou = 3;
  p.tenure.noise.finesDueLocal = 159;
  const fBefore = S.money.cash;
  const f = ten.noiseComplaint(S, p, 'pay-fine');
  assert.equal(fBefore - S.money.cash, 159, 'the repeated-offender fine charges exact');
  assert.equal(p.tenure.noise.againstYou, 0, 'paying the fine clears the warnings');
  assert.equal(f.msg,
    'Paid the 159 GBP association noise fine on Old Flat (modelled). The warnings against you are cleared.',
    'the fine is whole');
}

/* 8. Old-save safety and the panel where property lives. */
{
  const S = mk('gbr', 50, 2025);
  const oldSave = { id: 'prop_old', name: 'Old Save Flat', country: 'gbr', city: 'London',
    shape: 'apartment', nativeValue: 300000, valueInPlayerMoney: 300000, valueYear: 2025,
    purchaseYear: 1990, conditionPct: 100 };
  S.housing.properties.push(oldSave);
  ensureExtendedState(S);
  assert.equal(oldSave.tenure.kind, 'leasehold', 'an old save gains its tenure truth');
  assert.ok(data.leaseYearsLeft(oldSave, 2025) >= 90,
    'a migrated lease is assumed long, so no value shock on load');
  setPropertyValueLocal(S, oldSave);
  assert.ok(oldSave.valueInPlayerMoney >= 297000, 'the migrated value barely moves');
  const plausible = { kind: 'leasehold', label: 'leasehold flat', shared: true,
    buildingUnits: 10, leaseStartYear: 2000, leaseEndYear: 2070, reserveLocal: 700 };
  const kept = { id: 'prop_kept', name: 'Kept Flat', country: 'gbr', shape: 'apartment',
    nativeValue: 200000, valueInPlayerMoney: 182000, valueYear: 2025, tenure: plausible };
  S.housing.properties.push(kept);
  ensureExtendedState(S);
  assert.equal(kept.tenure.leaseEndYear, 2070, 'a plausible existing lease is never overwritten');
  assert.equal(kept.tenure.buildingUnits, 10, 'a plausible building size is kept');
  assert.equal(kept.tenure.reserveLocal, 700, 'a plausible reserve is kept');

  const P = mk('gbr', 40, 2010);
  const pp = buy(P, 'Old Flat', 200000, { leaseYearsRemaining: 68 });
  ten.tenureServiceMonth(P, pp, 240);
  const html = strip(renderRealEstateTabHtml(P, {}));
  assert.ok(html.includes('Tenure and building charges'), 'the panel lives on the Real Estate tab');
  assert.ok(html.includes('68 years left on the lease'), 'the panel names the lease years');
  assert.ok(html.includes('Extend the lease'), 'the panel offers the extension');
  assert.ok(html.includes('Dispute the charges'), 'the panel offers the dispute route');
}

console.log('weak30-d property tenure OK');
