/* Weak31-D: estate settlement depth — tax reliefs, probate route,
   contested will, missing heir, digital legacy, dormant tracing.
   Tax deducts once before shares; conservation is exact:
   shares + charity + tax + fees + funeral + mahr + debts paid
   + lost crypto + held missing share = gross assets.
   Run: node tests/weak31-d-estate-settlement.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const ES = await import('../src/systems/estateShares.js');
const ED = await import('../src/systems/estateSettlementDepth.js');
const { buildPlayerEstateRecord } = await import('../src/systems/companyEstate.js');
const { COUNTRY_IDS, formatMoney } = await import('../src/data/countries.js');
const { eraLocalCost } = await import('../src/data/economy.js');
const views = await import('../src/ui/views.js');

const mk = (country = 'gbr', cash = 1000000, religion = 'christian') => {
  const S = ensureExtendedState(createNewLifeState({ country, seed: 7, religion }));
  S.year = 2025; S.month = 6; S.player.age = 70; S.player.gender = 'm';
  S.player.religion = religion; S.country = country;
  S.money.cash = cash; S.money.savings = 0; S.money.loans = [];
  S.money.certificates = []; S.money.goldGrams21k = 0; S.money.giftsGiven = [];
  S.investments = []; S.housing.properties = []; S.housing.lands = []; S.cars = [];
  S.career.businesses = []; S.career.business = null; S.familyFortune = null;
  S.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: null };
  return S;
};
const addPerson = (S, role, o = {}) => {
  const p = createPerson(S, { role, gender: o.gender || 'm', age: o.age ?? 40,
    religion: o.religion || S.player.religion, residenceCountry: S.country });
  p.alive = o.alive !== false; if (o.absent) p.absent = true;
  p.career = p.career || {}; p.career.savingsLocal = 0;
  if (o.affection != null) p.rel.affection = o.affection;
  if (o.resentment != null) p.rel.resentment = o.resentment;
  if (o.adoptionKind) { p.adoptionKind = o.adoptionKind; p.inheritsAsChild = false; }
  S.people[p.id] = p;
  return p;
};
const killKin = (S) => {
  for (const id of [S.relations.fatherId, S.relations.motherId, ...S.relations.siblingIds])
    if (S.people[id]) S.people[id].alive = false;
};
const conservationHolds = (rec, label) => {
  const c = rec.conservation;
  assert.equal(c.balanced, true, `${label}: conservation balanced`);
  assert.equal(c.shares + c.charity + c.tax + c.fees + c.funeral + c.mahr
    + c.debtsPaid + c.digitalLost + c.missingHeld, c.grossAssets,
    `${label}: shares+charity+tax+fees+funeral+mahr+debts+lost+held = estate`);
  return c;
};

/* 1. Tax detail: UK residence band + charity rate, spouse exemption,
      business relief era cap, USA federal + state, Egypt/Gulf plain. */
{
  const uk = ES.estateTaxDetail('gbr', { taxableEstate: 900000, charity: 100000,
    netEstate: 1000000, year: 2025, residenceValue: 400000, residenceToDescendants: true });
  const allowance = eraLocalCost(325000, 'gbr', 2025);
  const band = Math.min(400000, eraLocalCost(175000, 'gbr', 2025));
  assert.equal(uk.allowance, allowance);
  assert.equal(uk.residenceBand, band);
  assert.equal(uk.charityRateApplied, true, 'a tenth to charity earns the 36% rate');
  assert.equal(uk.tax, Math.round((900000 - allowance - band) * 0.36),
    'UK tax exact: 36% above nil-rate and residence bands');
  assert.ok(uk.lines.some(l => l === `The residence band covers ${formatMoney(band, 'gbr')} of the home passing to children (modelled).`));
  assert.ok(uk.lines.some(l => l === 'At least a tenth of the net estate goes to charity, so the modelled UK rate is 36%, not 40%.'));
  const pre2017 = ES.estateTaxDetail('gbr', { taxableEstate: 900000, year: 2010,
    residenceValue: 400000, residenceToDescendants: true });
  assert.equal(pre2017.residenceBand, 0, 'no residence band before 2017');
  const spouse = ES.estateTaxDetail('gbr', { taxableEstate: 2000000, spouseFraction: 1, year: 2025 });
  assert.equal(spouse.spouseExempt, 2000000); assert.equal(spouse.tax, 0,
    'a whole estate to a spouse pays no UK tax (modelled exemption)');
  const biz25 = ES.estateTaxDetail('gbr', { taxableEstate: 3000000, businessValue: 2000000, year: 2025 });
  assert.equal(biz25.businessRelief, 2000000, 'business relief whole before 2026 (modelled)');
  const biz26 = ES.estateTaxDetail('gbr', { taxableEstate: 3000000, businessValue: 2000000, year: 2026 });
  const cap = eraLocalCost(1000000, 'gbr', 2026);
  assert.equal(biz26.businessRelief, cap + Math.round((2000000 - cap) / 2),
    'from 2026 business relief is whole to the cap and half above (modelled)');
  const agri = ES.estateTaxDetail('deu', { taxableEstate: 2000000, agriculturalValue: 1000000, year: 2025 });
  assert.equal(agri.agriculturalRelief, 850000, 'German agricultural relief modelled at 85%');
  const usa = ES.estateTaxDetail('usa', { taxableEstate: 20000000, year: 2025 });
  assert.equal(usa.nationalTax, Math.round((20000000 - eraLocalCost(13990000, 'usa', 2025)) * 0.40));
  assert.equal(usa.stateTax, Math.round((20000000 - eraLocalCost(1000000, 'usa', 2025)) * 0.10),
    'modelled state tax beside the federal tax');
  assert.equal(usa.tax, usa.nationalTax + usa.stateTax);
  for (const c of ['egy', 'sau', 'uae']) {
    const d = ES.estateTaxDetail(c, { taxableEstate: 50000000, year: 2025 });
    assert.equal(d.tax, 0, `${c} charges no estate tax`);
    assert.match(d.lines[0], /has no inheritance tax, so none is charged here\./);
  }
  for (const c of COUNTRY_IDS) {
    const d = ES.estateTaxDetail(c, { taxableEstate: 5000000, charity: 100000, year: 2025 });
    assert.ok(d.label.length > 10 && d.lines.length >= 1, `${c} tax is labelled with a line`);
    assert.ok(d.tax >= 0, `${c} tax never negative`);
  }
  console.log(`tax detail: UK ${uk.tax} at 36% after bands ${allowance}+${band}; USA federal ${usa.nationalTax} + state ${usa.stateTax}; egy/sau/uae none, said plainly; 18 countries labelled`);
}

/* 2. Gift 7-year taper from recorded gifts only. */
{
  const S = mk('gbr', 500000);
  const kid = addPerson(S, 'child', { age: 30 }); S.relations.childIds = [kid.id]; killKin(S);
  S.money.giftsGiven = [
    { personId: kid.id, amount: 100000, year: 2024, month: 6, country: 'gbr' },
    { personId: kid.id, amount: 100000, year: 2021, month: 6, country: 'gbr' },
    { personId: kid.id, amount: 100000, year: 2017, month: 6, country: 'gbr' },
  ];
  const look = ES.giftLookback(S);
  assert.equal(look.taxable, 100000 + 60000, 'taper exact: 100% inside 3 years, 60% at 4 years, nothing at 8 years');
  assert.equal(look.giftLines.length, 2, 'only gifts inside seven years are named');
  assert.match(look.giftLines[0].words, /12 months ago: 100,000 given, 100% counted/);
  assert.match(look.giftLines[1].words, /48 months ago: 100,000 given, 60% counted/);
  const old = mk('gbr', 500000); delete old.money.giftsGiven;
  assert.equal(ES.giftLookback(old).taxable, 0, 'an old save invents no gifts');
  assert.equal(ES.giftLookback(old).giftLines.length, 0);
  console.log('gift lookback: 100,000 + 60,000 counted of 300,000 given; old save none');
}

/* 3. Integrated estate: probate fee quote = charge, tax once, conservation. */
{
  const S = mk('gbr', 2000000);
  const wife = addPerson(S, 'spouse', { gender: 'f' }); S.relations.spouseIds = [wife.id];
  const kid = addPerson(S, 'child', { age: 30 }); S.relations.childIds = [kid.id];
  killKin(S);
  S.willPlan = { charityPct: 10, primaryHeirId: null, draftedYear: 2024 };
  assert.equal(ED.chooseProbateRoute(S, 'diy').ok, true);
  const rec = buildPlayerEstateRecord(S);
  const q = ED.probateQuote(S, rec.gross);
  assert.equal(rec.settlement.probate.fee, q.diy.fee, 'probate quote = charge, exact');
  assert.equal(rec.settlement.probate.waitMonths, 9);
  assert.equal(rec.tax, rec.taxDetail.tax, 'tax charged once, the detail figure');
  assert.ok(rec.taxDetail.spouseExempt > 0, 'spouse share exempt in the integrated record');
  assert.ok(rec.depthLines.some(l => l.includes('months to the grant of probate (modelled)')));
  const c = conservationHolds(rec, 'UK integrated');
  console.log(`UK integrated: estate ${c.grossAssets} = shares ${c.shares} + charity ${c.charity} + tax ${c.tax} + fees ${c.fees} + debts ${c.debtsPaid}`);
  const sol = ED.probateQuote(S, 1000000);
  assert.equal(sol.solicitor.fee, 15000, 'solicitor modelled 1.5% of 1,000,000');
  assert.ok(ED.probateQuote(S, 100000000).solicitor.fee < 100000000 * 0.015,
    'solicitor fee is capped (modelled)');
  assert.equal(sol.solicitor.waitMonths, 6);
}

/* 4. Sharia division unchanged, kafala child not an heir, nephew inherits. */
{
  const S = mk('egy', 900000, 'muslim');
  killKin(S);
  const kafala = addPerson(S, 'child', { age: 12, adoptionKind: 'kafala' });
  S.relations.childIds = [kafala.id];
  const nephew = addPerson(S, 'nephew', { age: 35 });
  const rec = buildPlayerEstateRecord(S);
  assert.equal(rec.tax, 0);
  assert.ok(rec.depthLines.some(l => l === 'Egypt has no inheritance tax, so none is charged here.'));
  assert.ok(!rec.settlement.lines.some(l => l.id === kafala.id), 'kafala child is not an heir');
  const line = rec.settlement.lines.find(l => l.id === nephew.id);
  assert.ok(line && line.amount > 0, 'nephew next in line still inherits');
  conservationHolds(rec, 'Egypt nephew');
  console.log(`Egypt: nephew takes ${line.amount} of 900,000, kafala child no share, tax 0 said plainly`);
}

/* 5. Contested will: settle and court, damage only at death, once. */
{
  const build = (choice) => {
    const S = mk('gbr', 1000000); killKin(S);
    const heir = addPerson(S, 'child', { age: 32 });
    const left = addPerson(S, 'child', { age: 30, affection: 20, resentment: 80 });
    S.relations.childIds = [heir.id, left.id];
    S.willPlan = { charityPct: 0, primaryHeirId: heir.id, draftedYear: 2024 };
    ED.chooseContestRoute(S, choice);
    return { S, heir, left };
  };
  const a = build('settle');
  const recA = buildPlayerEstateRecord(a.S);
  assert.equal(recA.settlement.contest.applies, true);
  assert.equal(recA.settlement.contest.windowMonths, 6);
  assert.ok(recA.settlement.contest.grounds.some(g => g.includes('dependant')));
  const awardLine = recA.settlement.lines.find(l => l.relation === 'contest settlement');
  assert.ok(awardLine && awardLine.id === a.left.id && awardLine.amount > 0,
    'settlement pays the contestant a named line');
  assert.equal(a.left.rel.affection, 20, 'alive preview does no relationship damage');
  conservationHolds(recA, 'contest settle');
  const b = build('court');
  const recB = buildPlayerEstateRecord(b.S);
  assert.ok(recB.settlement.contest.cost > 0, 'court costs the estate either way');
  assert.ok(recB.depthLines.some(l => /contested the will inside the 6-month window/.test(l)));
  conservationHolds(recB, 'contest court');
  b.S.gameOver = true; b.S.player.alive = false;
  buildPlayerEstateRecord(b.S);
  const affectionAfter = b.left.rel.affection;
  assert.ok(affectionAfter < 20, 'relationship damage lands at death');
  buildPlayerEstateRecord(b.S);
  assert.equal(b.left.rel.affection, affectionAfter, 'damage lands once, not per rebuild');
  /* A letter of wishes lowers the risk below the line. */
  const c2 = build('settle');
  c2.S.money.cash = 1000000;
  assert.equal(ED.recordLetterOfWishes(c2.S).ok, true);
  assert.equal(ED.contestAssessment(c2.S, 1000000).applies, false,
    'letter of wishes makes a contest unlikely (modelled)');
  console.log(`contest: settle award ${awardLine.amount}; court cost ${recB.settlement.contest.cost}, outcome ${recB.settlement.contest.outcome}; letter of wishes defuses`);
}

/* 6. Missing heir: held share, search fee, bona vacantia; found case. */
{
  const S = mk('gbr', 800000); killKin(S);
  const present = addPerson(S, 'child', { age: 30 });
  const absent = addPerson(S, 'child', { age: 28, absent: true });
  S.relations.childIds = [present.id, absent.id];
  const heldPlan = ED.missingHeirPlan(S, absent, 200000);
  assert.equal(heldPlan.held, 200000);
  assert.equal(heldPlan.bonaVacantiaYear, 2037);
  assert.match(heldPlan.lines[0], /held unclaimed.*bona vacantia \(modelled\), in 2037/);
  ED.chooseMissingSearch(S);
  for (let seed = 1; seed < 60; seed++) { S.seed = seed;
    if (!ED.missingHeirPlan(S, absent, 200000).found) break; }
  const rec = buildPlayerEstateRecord(S);
  const plan = rec.settlement.missing[0];
  assert.ok(plan, 'missing heir plan on the record');
  assert.ok(plan.searchFee > 0, 'search fee charged from the estate');
  assert.ok(plan.held > 0, 'unfound share is held unclaimed in the integrated record');
  conservationHolds(rec, 'missing heir');
  /* Found outcome exists and pays the exact held share. */
  let foundPlan = null;
  for (let seed = 1; seed < 60 && !foundPlan; seed++) {
    S.seed = seed;
    const p = ED.missingHeirPlan(S, absent, 200000);
    if (p.found) foundPlan = p;
  }
  assert.ok(foundPlan && foundPlan.paidToHeir === 200000 && foundPlan.held === 0,
    'a found missing heir is paid the exact share');
  console.log(`missing heir: search fee ${plan.searchFee}, held ${plan.held}, paid ${plan.paidToHeir || 0}; bona vacantia 2037 modelled`);
}

/* 7. Digital legacy: key loss, recovery instruction, social wish. */
{
  const S = mk('gbr', 500000); killKin(S);
  const kid = addPerson(S, 'child', { age: 30 }); S.relations.childIds = [kid.id];
  S.investments = [
    { assetId: 'cry_btc', name: 'Bitcoin', kind: 'crypto', custody: 'self', valueLocal: 50000 },
    { assetId: 'cry_eth', name: 'Ethereum', kind: 'crypto', custody: 'exchange', valueLocal: 20000 },
  ];
  assert.equal(ED.recordDigitalWishes(S, 'memorialise').ok, true);
  const lost = buildPlayerEstateRecord(S);
  assert.equal(lost.conservation.digitalLost, 50000, 'self-custody key lost: asset unreachable');
  assert.ok(lost.depthLines.some(l => l.includes('cannot be reached: no recovery instruction')));
  assert.ok(lost.depthLines.some(l => l === 'Your social accounts are memorialised, as you recorded (modelled).'));
  assert.ok(lost.depthLines.some(l => l.includes('Exchange crypto')));
  conservationHolds(lost, 'digital lost');
  const cashBefore = S.money.cash;
  const fee = ED.digitalRecoveryFee(S);
  const r = ED.recordRecoveryInstruction(S);
  assert.equal(r.ok, true); assert.equal(r.fee, fee);
  assert.equal(S.money.cash, cashBefore - fee, 'recovery fee quote = charge, exact');
  assert.equal(ED.recordRecoveryInstruction(S).ok, false, 'no second recovery fee');
  const saved = buildPlayerEstateRecord(S);
  assert.equal(saved.conservation.digitalLost, 0, 'recovery instruction avoids the loss');
  assert.ok(saved.depthLines.some(l => l.includes('reachable through your recorded recovery instruction')));
  conservationHolds(saved, 'digital recovered');
  console.log(`digital: 50,000 unreachable without instruction, reachable with it (fee ${fee}); social memorialised free`);
}

/* 8. Dormant assets and lost pension: exact recorded amounts only. */
{
  const S = mk('gbr', 100000);
  const cash0 = S.money.cash;
  assert.equal(ED.traceDormant(S, 'dormant:nope').ok, false, 'unrecorded tracing refused');
  assert.equal(S.money.cash, cash0, 'refused tracing moves no money');
  const rec = ED.recordDormantAsset(S, 'bank', 'an old building society account', 10000);
  assert.equal(rec.ok, true);
  const cand = ED.dormantCandidates(S).find(c => c.id === rec.record.id);
  assert.equal(cand.amount, 10000);
  const traced = ED.traceDormant(S, cand.id);
  assert.equal(traced.ok, true);
  assert.equal(S.money.cash, cash0 + 10000 - cand.fee, 'reclaim exact amount less quoted fee');
  assert.equal(ED.traceDormant(S, cand.id).ok, false, 'no double reclaim');
  assert.equal(ED.recordDormantAsset(S, 'bank', 'too big', 999999999).ok, false,
    'statement cap refuses an invented fortune');
  /* Matured certificate: exact principal, no fee. */
  S.money.certificates = [{ id: 'cd1', principal: 7000, maturityYear: 2024, maturityMonth: 1 }];
  const cert = ED.dormantCandidates(S).find(c => c.source === 'certificate');
  assert.equal(cert.amount, 7000);
  const beforeCert = S.money.cash;
  assert.equal(ED.traceDormant(S, cert.id).ok, true);
  assert.equal(S.money.cash, beforeCert + 7000);
  assert.equal(S.money.certificates.length, 0);
  /* Lost pension pot: traced free, exact pot, no early cash. */
  S.career.market = S.career.market || {};
  S.career.market.pension = { pot: 42000 };
  S.career.jobHistory = [{ employer: 'Old Mill Ltd', title: 'Clerk', startYear: 2010, endYear: 2018 }];
  const pen = ED.dormantCandidates(S).find(c => c.source === 'pension-pot');
  assert.equal(pen.amount, 42000);
  const beforePen = S.money.cash;
  const penTraced = ED.traceDormant(S, pen.id);
  assert.equal(penTraced.ok, true);
  assert.equal(S.money.cash, beforePen, 'traced pension pays no early cash');
  assert.match(penTraced.msg, /42,000 GBP exactly as recorded/);
  console.log(`dormant: bank 10,000 less fee ${cand.fee}; certificate 7,000 exact; pension pot 42,000 traced free, no early cash`);
}

/* 9. Panel buttons reachable; old save repairs empty. */
{
  const S = mk('gbr', 300000);
  const html = ED.renderEstateDepthCard(S);
  for (const action of ['estate-probate-route', 'estate-letter', 'estate-contest-choice',
    'estate-digital-social'])
    assert.ok(html.includes(`data-action="${action}"`), `panel button ${action} reachable`);
  assert.match(html, /No probate route is chosen, so no probate fee is taken/);
  const old = mk('egy', 300000, 'muslim');
  delete old.estateDepth; delete old.money.giftsGiven;
  ensureExtendedState(old);
  assert.equal(old.estateDepth.probateRoute, null);
  assert.equal(old.estateDepth.dormant.length, 0);
  const rec = buildPlayerEstateRecord(old);
  assert.equal(rec.settlement.probate, null, 'old save takes no probate fee');
  assert.equal(rec.conservation.digitalLost, 0);
  conservationHolds(rec, 'old save');
  assert.equal(typeof views, 'object', 'views import clean with the depth card wired');
  console.log('panel buttons reachable; old save loads empty, no fee, no invented records');
}

console.log('weak31-d estate settlement: all assertions passed');
