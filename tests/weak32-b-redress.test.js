/* Weak32 slice B: consumer/worker redress depth.
   Before (measured on weak31 fa3c47de, grep-verified): ombudsman
   in 0 files, class action in 0, whistleblow in 1, mediation in
   7 thin places (a marriage fee, a neighbour-noise button). A firm
   could overcharge with no road past itself, mass harms never
   reached the player, wrongdoing at work had no protected choice,
   and a neighbour/family/workplace row had no priced mediation
   against a priced court. All figures added are modelled and
   labelled so on screen. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const rd = await import('../src/systems/redress.js');
const cr = await import('../src/systems/consumerRights.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 35; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country; S.money.cash = opts.cash ?? 5000000; S.pacing = 'monthly';
  return S;
};
const employed = (S, gross = 5000) => {
  S.career.employed = true;
  S.career.job = { employer: 'Acme', monthlyGross: gross, performance: 60 };
  return S;
};

/* 1. The modelled table covers all 18 countries, honestly varied. */
{
  const keys = Object.keys(rd.REDRESS_RULES);
  assert.equal(keys.length, 18, 'all 18 countries carry a redress rule');
  for (const k of keys) {
    const rule = rd.REDRESS_RULES[k];
    assert.deepEqual(Object.keys(rule.routes).sort(), ['energy', 'financial', 'health', 'telecom'],
      `${k}: all four ombudsman routes are ruled, open or honestly absent`);
    assert.ok(['opt-out', 'opt-in', 'limited'].includes(rule.classRegime), `${k}: a class regime is named`);
  }
  assert.equal(Object.values(rd.REDRESS_RULES).filter(r => r.reward).length, 1,
    'a regulator reward is modelled in exactly one country');
  assert.equal(rd.REDRESS_RULES.usa.reward, true, 'that country is the USA');
  assert.equal(rd.ombudsmanRouteFrom(mk('egy'), 'health'), null, 'Egypt has no health ombudsman road modelled');
  assert.equal(rd.ombudsmanAvailable(mk('gbr', { year: 1970 }), 'financial'), false,
    'the UK financial ombudsman road is era-gated');
  assert.equal(rd.ombudsmanAvailable(mk('gbr'), 'financial'), true);
}

/* 2. Ombudsman: firm first, free filing, locked award, exact pay. */
{
  const S = mk('gbr');
  const cash0 = S.money.cash;
  const g = rd.recordGrievance(S, 'financial', 10000, { evidence: 0.9 });
  assert.equal(cash0 - S.money.cash, 10000, 'the overcharge is money already taken, not invented');
  assert.equal(rd.ombudsmanQuote(S, g.id).lock,
    'Firm first: your bank must get the complaint and its 2 months to answer before the financial ombudsman will look at it (modelled). Nothing is charged.',
    'the ombudsman refuses a complaint the firm never saw');
  assert.equal(rd.firmComplaintQuote(S, g.id).line,
    'Complain to your bank first about the 10,000 GBP taken for bank charges and a wrongly taken payment. It costs nothing. The firm gets 2 months to answer (modelled firm-first rule); if they accept it, they refund the full 10,000 GBP, and if they refuse, the free financial ombudsman road opens.');
  assert.equal(rd.complainToFirm(S, g.id).msg,
    'Complaint sent to your bank about the 10,000 GBP taken for bank charges and a wrongly taken payment. Their answer is due by August 2025 (modelled firm-first wait); a full refund of 10,000 GBP is what acceptance pays.');
  assert.equal(rd.ombudsmanQuote(S, g.id).lock,
    'your bank still has until August 2025 to answer (modelled firm-first wait). The financial ombudsman road opens on a refusal or on silence past that date.');
  S.month = 8;
  rd.tickRedressMonthly(S);
  assert.equal(g.status, 'firm_refused', 'this firm refused on the seeded roll');
  const q = rd.ombudsmanQuote(S, g.id);
  assert.equal(q.line,
    'Take the 10,000 GBP complaint about bank charges and a wrongly taken payment to the financial ombudsman. It is free to complain. A decision lands in about 7 months (modelled). On the recorded evidence about 52% of complaints like this are upheld here (modelled uphold rate); upheld, it pays exactly 10,345 GBP — the 10,000 GBP taken plus 345 GBP for the trouble, under the modelled award cap of 274,370 GBP, and the decision binds the firm if you accept it — and not upheld, it pays nothing. Accepting closes the loss for good: no court claim or chargeback on the same money after it.');
  const cash1 = S.money.cash;
  assert.equal(rd.fileOmbudsmanComplaint(S, g.id).msg,
    'Complaint filed free with the financial ombudsman about the 10,000 GBP taken for bank charges and a wrongly taken payment. A decision is due by March 2026 (modelled); upheld, it pays exactly 10,345 GBP, and not upheld, nothing.');
  assert.equal(S.money.cash, cash1, 'filing charged exactly its quote: nothing');
  g.upholdChance = 1; g.ombudsmanDueAbs = rd.redressAbsMonth(S);
  rd.tickRedressMonthly(S);
  assert.equal(g.status, 'upheld');
  assert.equal(S.money.cash - cash1, q.awardLocal, 'the award paid exactly the quoted figure');
  assert.equal(g.settledLocal, 10345);
  assert.equal(rd.fileOmbudsmanComplaint(S, g.id).msg,
    'That complaint is closed. One complaint per loss, and the same money is never recovered twice.',
    'the same loss cannot be complained about twice');
}

/* 3. The firm can settle in full; caps bite; windows close. */
{
  const S = mk('gbr', { seed: 4 });
  const g = rd.recordGrievance(S, 'financial', 10000, { evidence: 0.95 });
  rd.complainToFirm(S, g.id);
  S.month = 8;
  const cash0 = S.money.cash;
  rd.tickRedressMonthly(S);
  assert.equal(g.status, 'firm_settled', 'this firm accepted on the seeded roll');
  assert.equal(S.money.cash - cash0, 10000, 'acceptance refunds the full loss, exactly as quoted');

  const S2 = mk('egy');
  const g2 = rd.recordGrievance(S2, 'financial', 10000000, { evidence: 0.8 });
  g2.status = 'firm_refused'; g2.firmFinalAbs = rd.redressAbsMonth(S2);
  const q2 = rd.ombudsmanQuote(S2, g2.id);
  assert.equal(q2.awardLocal, q2.capLocal, 'a huge loss is cut to the modelled award cap');
  assert.equal(q2.line,
    'Take the 10,000,000 EGP complaint about bank charges and a wrongly taken payment to the financial ombudsman. It is free to complain. A decision lands in about 7 months (modelled). On the recorded evidence about 44% of complaints like this are upheld here (modelled uphold rate); upheld, it pays exactly 23,410 EGP — the 10,000,000 EGP taken plus 2,340 EGP for the trouble, under the modelled award cap of 23,410 EGP, as a recommendation the firm usually follows rather than a binding award (modelled) — and not upheld, it pays nothing. Accepting closes the loss for good: no court claim or chargeback on the same money after it.',
    'a non-binding road says so in the quote');

  const S3 = mk('gbr');
  const g3 = rd.recordGrievance(S3, 'financial', 10000, { evidence: 0.8 });
  g3.status = 'firm_refused'; g3.firmFinalAbs = rd.redressAbsMonth(S3) - 7;
  assert.equal(rd.ombudsmanQuote(S3, g3.id).lock,
    'The modelled 6 months window after the firm\'s final answer has closed. The financial ombudsman will not take it now; nothing is charged.',
    'the time limit after the final answer closes the road');

  const S4 = mk('egy');
  const g4 = rd.recordGrievance(S4, 'health', 5000, { evidence: 0.8 });
  g4.status = 'firm_refused'; g4.firmFinalAbs = rd.redressAbsMonth(S4);
  assert.equal(rd.ombudsmanQuote(S4, g4.id).lock,
    'There is no health ombudsman road modelled here at all. The firm and the courts are the roads that exist; nothing is charged.');
  const S5 = mk('gbr', { year: 1970 });
  const g5 = rd.recordGrievance(S5, 'financial', 1000, { evidence: 0.8 });
  g5.status = 'firm_refused'; g5.firmFinalAbs = rd.redressAbsMonth(S5);
  assert.equal(rd.ombudsmanQuote(S5, g5.id).lock,
    'The financial ombudsman road does not exist here yet in 1970 (modelled from 1981). The firm and the courts are the roads that exist; nothing is charged.');
}

/* 4. Repeat filings are capped; a scam shortfall never double-pays. */
{
  const S = mk('gbr');
  for (const route of ['financial', 'energy', 'telecom']) {
    const g = rd.recordGrievance(S, route, 1000, { evidence: 0.8 });
    g.status = 'firm_refused'; g.firmFinalAbs = rd.redressAbsMonth(S);
    const r = rd.fileOmbudsmanComplaint(S, g.id);
    if (route === 'telecom') assert.equal(r.msg,
      'You have already filed 2 ombudsman complaints in the last 24 months (modelled repeat cap). This road rests until the oldest falls out of the window; nothing is charged.',
      'the third filing inside the window is refused');
    else { assert.equal(r.ok, true, r.msg); g.status = 'upheld'; }
  }

  const S2 = mk('gbr');
  const inc = cr.recordScamIncident(S2, 'transfer_scam', 100000);
  assert.equal(rd.complainAboutIncident(S2, inc.id).msg,
    'Complaint opened on the 100,000 GBP still missing from the scam loss. The bank gets the first word; a chargeback or bank recovery on the same loss is now closed, so the same money can never be recovered twice (modelled).');
  assert.equal(cr.recoveryQuote(S2, inc.id).lock,
    'That loss is already claimed on the complaints road (firm first, then the ombudsman, modelled). The same money is never recovered twice, so bank recovery does not run beside it.',
    'bank recovery cannot run beside the complaint on the same loss');
  assert.equal(rd.complainAboutIncident(S2, inc.id).msg,
    'That incident has no missing money left to complain about, or it is already claimed on another road. One loss, one recovery.');
  const S3 = mk('gbr');
  S3.creditCards = [{ id: 'cc1', name: 'Test Card', tier: 'gold', limit: 100000, balance: 0, apr: 0.2, cashbackRate: 0, country: 'gbr' }];
  const inc3 = cr.recordScamIncident(S3, 'card_fraud', 5000);
  rd.complainAboutIncident(S3, inc3.id);
  assert.equal(cr.chargebackQuote(S3, inc3.transactionId).lock,
    'That loss is already claimed on the complaints road (firm first, then the ombudsman, modelled). The same money is never recovered twice, so no chargeback runs beside it.',
    'a chargeback cannot run beside the complaint on the same loss');
}

/* 5. Class actions: opt-out inclusion, opt-in joining, funding cut,
      years-long wait, small exact payout, deadline truth. */
{
  const S = mk('usa');
  S.creditCards = [{ id: 'cc1' }];
  const c = rd.recordClassCase(S, 'bank_fees');
  assert.deepEqual([c.regime, c.grossLocal, c.fundingLocal, c.netLocal, c.status, c.waitMonths],
    ['opt-out', 175, 58, 117, 'included', 36],
    'the USA case includes you, takes a modelled 33% funding cut, and waits 36 months');
  assert.equal(rd.classCaseQuote(S, c.id).lock,
    'You are already included in that case unless you opt out (modelled opt-out regime). If it settles it pays exactly 117 USD around December 2028 (modelled).');
  c.dueAbs = rd.redressAbsMonth(S); c.successChance = 1;
  const cash0 = S.money.cash;
  rd.tickRedressMonthly(S);
  assert.equal(c.status, 'settled');
  assert.equal(S.money.cash - cash0, 117, 'the payout is the small locked per-person share, exactly');

  const S2 = mk('usa');
  S2.creditCards = [{ id: 'cc1' }];
  const c2 = rd.recordClassCase(S2, 'bank_fees');
  assert.equal(rd.optOutClassCase(S2, c2.id).msg,
    'You opted out of the collective case (bank fees charged to millions of account holders). No payout will come from it, and its settlement does not bind you; suing alone over a 175 USD share would cost more than the share (modelled).');
  c2.dueAbs = rd.redressAbsMonth(S2); c2.successChance = 1;
  const cash2 = S2.money.cash;
  rd.tickRedressMonthly(S2);
  assert.equal(S2.money.cash, cash2, 'opting out pays nothing when the case settles');

  const S3 = mk('egy');
  S3.creditCards = [{ id: 'cc1' }];
  const c3 = rd.recordClassCase(S3, 'bank_fees');
  assert.equal(rd.classCaseQuote(S3, c3.id).line,
    'Join the collective case: bank fees charged to millions of account holders. Joining costs nothing now; the lawyers and funders take a modelled 20% off the top, so the 845 EGP per-person share becomes exactly 676 EGP if the case settles, around December 2029 — about 48 months of waiting (modelled). About 65% of cases like this settle (modelled); if it fails, it pays nothing and you owe nothing. The small per-person figure is the truth of these cases: the headline sum is split across everyone affected.');
  assert.equal(rd.joinClassCase(S3, c3.id).msg,
    'You joined the collective case (bank fees charged to millions of account holders). Nothing is charged now; if it settles around December 2029 (modelled) it pays exactly 676 EGP after the modelled 20% funding deduction, and if it fails it pays nothing.');
  assert.equal(rd.joinClassCase(S3, c3.id).msg,
    'You are already in that case. If it settles it pays exactly 676 EGP around December 2029 (modelled); joining twice pays once.');

  const S4 = mk('deu');
  S4.creditCards = [{ id: 'cc1' }];
  const c4 = rd.recordClassCase(S4, 'bank_fees');
  assert.deepEqual([c4.regime, c4.fundingPct, c4.netLocal, c4.grossLocal], ['opt-in', 0, 114, 114],
    'Germany is opt-in with no modelled funding percentage');
  S4.year = 2026;
  assert.equal(rd.classCaseQuote(S4, c4.id).lock,
    'The sign-up deadline for that case passed in December 2025 (modelled). Late names are not paid; nothing is charged.');
  assert.equal(rd.recordClassCase(mk('gbr', { year: 2010 }), 'bank_fees'), null,
    'no collective case before the modelled regime year');
}

/* 6. Whistleblowing: protection by country and era, routes priced,
      reward only on the one modelled road, exaggeration unprotected. */
{
  const S = employed(mk('usa'));
  const w = rd.recordWrongdoing(S, 'accounts_fraud', { evidence: 0.9 });
  const q = rd.disclosureQuote(S, w.id, 'regulator_named', 'evidence');
  assert.equal(q.line,
    'Report it to the regulator in your name at Acme, where the accounts are being dressed up before they go out, reporting only what you can show. It costs nothing now. Protection here in 2025 is strong (modelled). About 65% of reports like this make the firm or regulator act (modelled). The chance of detriment at work — a warning, a frozen rise, a colder boss — is about 26% (modelled); if it comes, a tribunal claim costs 1,250 USD and a win pays exactly 50,000 USD (10 months of gross pay, modelled), with about a 83% chance on this evidence. On this one modelled road a regulator reward exists: if the regulator acts on the accounts fraud, the reward is exactly 120,000 USD (modelled share of the sanction, capped at two years of your gross pay). A reasonable belief stays protected even if the report turns out wrong, where protection is strong (modelled).');
  assert.equal(rd.disclosureQuote(S, w.id, 'press', 'evidence').rewardLocal, 0,
    'the press road carries no reward even in the USA');
  rd.discloseWrongdoing(S, w.id, 'regulator_anon', 'evidence');
  w.actChance = 1; w.detrimentChance = 0; w.resolveAbs = rd.redressAbsMonth(S);
  const cash0 = S.money.cash;
  rd.tickRedressMonthly(S);
  assert.equal(w.status, 'acted');
  assert.equal(S.money.cash - cash0, 120000, 'the reward paid exactly the quoted figure');

  const S2 = employed(mk('gbr'));
  const w2 = rd.recordWrongdoing(S2, 'accounts_fraud', { evidence: 0.9 });
  assert.equal(rd.disclosureQuote(S2, w2.id, 'regulator_named', 'evidence').rewardLocal, 0,
    'no regulator reward is modelled in the UK');
  const S3 = employed(mk('egy'));
  const w3 = rd.recordWrongdoing(S3, 'accounts_fraud', { evidence: 0.9 });
  const q3 = rd.disclosureQuote(S3, w3.id, 'regulator_named', 'evidence');
  assert.deepEqual([q3.protection, q3.detrimentChance, q3.tribunalAwardLocal], [0.3, 0.48, 30000],
    'weak protection means a higher detriment chance and a smaller tribunal award');

  const S4 = employed(mk('deu', { year: 2010 }));
  const w4 = rd.recordWrongdoing(S4, 'safety_coverup', { evidence: 0.8 });
  assert.equal(rd.disclosureQuote(S4, w4.id, 'regulator_named', 'evidence').line,
    'Report it to the regulator in your name at Acme, where safety checks are being signed off without being done, reporting only what you can show. It costs nothing now. Protection here in 2010 is weak (modelled; a dedicated whistleblower law is modelled from 2023). About 59% of reports like this make the firm or regulator act (modelled). The chance of detriment at work — a warning, a frozen rise, a colder boss — is about 49% (modelled); if it comes, a tribunal claim costs 1,250 EUR and a win pays exactly 30,000 EUR (6 months of gross pay, modelled), with about a 42% chance on this evidence. No regulator reward is modelled on this road here; reporting is protection and conscience, not a payday. A reasonable belief stays protected even if the report turns out wrong, where protection is strong (modelled).',
    'before the modelled whistleblower law, protection is thin and the quote says so');
  assert.ok(rd.disclosureQuote(S4, w4.id, 'regulator_anon', 'evidence').detrimentChance
    < rd.disclosureQuote(S4, w4.id, 'regulator_named', 'evidence').detrimentChance,
    'anonymity lowers the detriment chance');
  assert.ok(rd.disclosureQuote(S4, w4.id, 'press', 'evidence').protection
    < rd.disclosureQuote(S4, w4.id, 'regulator_named', 'evidence').protection,
    'the press road carries less protection than the regulator road');
}

/* 7. Detriment opens a tribunal with exact fee and award;
      knowing exaggeration that fails disciplines the reporter. */
{
  const S = employed(mk('gbr'));
  const w = rd.recordWrongdoing(S, 'wage_theft', { evidence: 0.9 });
  rd.discloseWrongdoing(S, w.id, 'regulator_anon', 'evidence');
  w.detrimentChance = 1; w.actChance = 1; w.resolveAbs = rd.redressAbsMonth(S);
  rd.tickRedressMonthly(S);
  assert.equal(w.status, 'detriment', 'punishing the disclosure opens the tribunal road');
  assert.equal(rd.whistleTribunalQuote(S, w.id).line,
    'Tribunal claim against Acme for punishing a protected disclosure. The fee is 1,250 GBP (modelled), the hearing lands in 3 months, a win pays exactly 50,000 GBP and a loss pays nothing with the fee staying paid. About 87% of claims on this evidence win here (modelled).');
  const cash0 = S.money.cash;
  assert.equal(rd.fileWhistleTribunal(S, w.id).msg,
    'Tribunal claim filed against Acme for punishing the disclosure, fee 1,250 GBP paid (modelled). A win in about 3 months pays exactly 50,000 GBP; a loss pays nothing.');
  assert.equal(cash0 - S.money.cash, 1250, 'the tribunal charged exactly its quoted fee');
  w.tribunalWinChance = 1; w.tribunalDueAbs = rd.redressAbsMonth(S);
  const cash1 = S.money.cash;
  rd.tickRedressMonthly(S);
  assert.equal(w.status, 'tribunal_won');
  assert.equal(S.money.cash - cash1, 50000, 'the tribunal award paid exactly the quoted figure');

  const S2 = employed(mk('gbr'));
  S2.reputation = 55;
  const w2 = rd.recordWrongdoing(S2, 'safety_coverup', { evidence: 0.1 });
  rd.discloseWrongdoing(S2, w2.id, 'regulator_named', 'exaggerate');
  w2.actChance = 0; w2.resolveAbs = rd.redressAbsMonth(S2);
  rd.tickRedressMonthly(S2);
  assert.equal(w2.status, 'disciplined', 'exaggeration that does not stand up lands on the reporter');
  assert.equal(S2.reputation, 47);
  assert.equal(rd.whistleTribunalQuote(S2, w2.id).lock,
    'No detriment claim is open on that disclosure. A tribunal claim opens only if the firm punishes the report (modelled).',
    'no tribunal claim opens on a malicious report');
}

/* 8. Mediation: split fee, compromise settlement, binding close;
      court priced against it with cost-shifting on a loss. */
{
  const S = mk('gbr', { seed: 2 });
  const d = rd.recordDispute(S, 'neighbour', 10000, { evidence: 0.8, otherName: 'Mr Patel' });
  const q = rd.mediationQuote(S, d.id);
  assert.equal(q.line,
    'Mediate the neighbour dispute over a fence and damage along the boundary (10,000 GBP at stake, owed by Mr Patel). The mediator\u2019s fee is 800 GBP in all, split half and half, so your share is exactly 400 GBP, charged now (modelled). About 81% of mediations like this settle here (modelled); a settlement pays exactly 6,500 GBP — a compromise, not the full stake — and binds both sides, so the rest can never be claimed in court. If it fails, the fee stays paid and court remains open: 1,200 GBP in fees, a hearing in about 6 months, about a 73% chance of winning the full 10,000 GBP plus half your fee back, and the other side\u2019s 1,200 GBP costs to pay on a loss (all modelled).');
  const cash0 = S.money.cash;
  assert.equal(rd.mediateDispute(S, d.id).msg,
    'Mediation settled the neighbour dispute over a fence and damage along the boundary: Mr Patel pays exactly 6,500 GBP of the 10,000 GBP at stake, your fee share was 400 GBP, and the settlement binds both sides — the rest is given up for good (modelled).');
  assert.equal(S.money.cash - cash0, 6100, 'settlement less the exact quoted fee share');
  assert.equal(rd.courtQuote(S, d.id).lock,
    'That dispute settled in mediation and the settlement binds both sides (modelled). Court cannot reopen it for the rest.',
    'a binding settlement cannot be reopened for the rest');

  const S2 = mk('usa');
  const d2 = rd.recordDispute(S2, 'family', 20000, { evidence: 0.2 });
  const cq = rd.courtQuote(S2, d2.id);
  assert.equal(cq.line,
    'Take the family dispute over money lent inside the family and not repaid to court instead of compromising. Fees are exactly 2,400 USD, charged now, the hearing lands in about 6 months, and about 37% of claims on this evidence win here (all modelled). A win pays exactly 21,200 USD — the full 20,000 USD stake plus half your fee back — and a loss pays nothing and adds the other side\u2019s 2,400 USD costs on top of your fee.');
  const cash2 = S2.money.cash;
  assert.equal(rd.takeDisputeToCourt(S2, d2.id).msg,
    'Court claim filed on the family dispute over money lent inside the family and not repaid: fees 2,400 USD paid, hearing by December 2025 (modelled). A win pays exactly 21,200 USD; a loss adds 2,400 USD of the other side\u2019s costs.');
  assert.equal(cash2 - S2.money.cash, 2400, 'court charged exactly its quoted fee');
  d2.courtWinChance = 0; d2.courtDueAbs = rd.redressAbsMonth(S2);
  const cash3 = S2.money.cash;
  rd.tickRedressMonthly(S2);
  assert.equal(d2.status, 'court_lost');
  assert.equal(cash3 - S2.money.cash, 2400, 'a loss charges exactly the quoted other-side costs');

  const S3 = mk('gbr');
  const d3 = rd.recordDispute(S3, 'workplace', 5000, { evidence: 0.5 });
  assert.ok(rd.mediationQuote(S3, d3.id).ok, 'a workplace dispute mediates too');
  assert.equal(rd.recordDispute(S3, 'workplace', 5000), null,
    'one open dispute per kind, so mediation cannot be farmed');
}

/* 9. Old-save safety and the rendered card. */
{
  const S = mk('usa');
  delete S.redress;
  ensureExtendedState(S);
  assert.deepEqual(S.redress.grievances, [], 'an old save gains an empty record, nothing invented');
  S.redress = { grievances: [{ id: 'x', route: 'nope', lossLocal: 5 }, null], classCases: 'junk' };
  const r = rd.ensureRedress(S);
  assert.deepEqual([r.grievances.length, r.classCases.length], [0, 0], 'malformed rows are dropped, not trusted');

  const S2 = employed(mk('gbr'));
  S2.creditCards = [{ id: 'cc1', name: 'Test Card', tier: 'gold', limit: 100000, balance: 0, apr: 0.2, cashbackRate: 0, country: 'gbr' }];
  rd.recordGrievance(S2, 'energy', 3000, { evidence: 0.8 });
  rd.recordClassCase(S2, 'bank_fees');
  rd.recordWrongdoing(S2, 'wage_theft', { evidence: 0.8 });
  rd.recordDispute(S2, 'neighbour', 8000, { evidence: 0.8 });
  const html = views.renderFinanceTabHtml(S2, {});
  const text = strip(html);
  assert.ok(html.includes('data-panel="fin-redress"'), 'the redress card renders on Finance');
  assert.ok(text.includes('Complaints, Cases & Mediation'), 'the card is named plainly');
  assert.ok(text.includes('Financial ombudsman: open (modelled from 1981)'),
    'the routes read back with their modelled years');
  assert.ok(text.includes('Collective cases here are opt-out with a modelled 25% funding deduction and about 36 months to any payout.'),
    'the class regime reads back with its funding cut and wait');
  for (const kind of ['firm-complaint', 'class-opt-out', 'disclose', 'mediate', 'court'])
    assert.ok(html.includes(`data-kind="${kind}"`), `the ${kind} button is rendered`);
  assert.ok(text.includes('Complain to the firm first · free (modelled)'),
    'the firm-first button is labelled plainly');
}

console.log('weak32-b redress: all assertions passed');
