/* Weak33 slice B: civic and local tax depth.
   Before (measured on weak32 bf3f03d4, grep-verified):
   "political party"/"party membership" in 0 files, "jury
   service"/"juror" in 0 (every "jury" hit an injury), "council
   tax" in 2 audit mentions, every "recall" a product recall.
   The weak25-C ladder had no party, selection, donation rule or
   recall; nobody was summoned to a jury; the monthly property
   tax estimate had no banding, discount, premium, appeal or
   arrears. All figures added are modelled and labelled so. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, recordJournal, createPerson, nextId } = await import('../src/core/schema.js');
const cl = await import('../src/systems/civicLocal.js');
const cv = await import('../src/systems/civicLife.js');
const views = await import('../src/ui/views.js');
const ins = await import('../src/systems/insuranceCompletion.js');
const econEng = await import('../src/systems/economyEngine.js');
const tm = await import('../src/systems/transportMobility.js');
import { readFileSync } from 'node:fs';
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 35; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country; S.money.cash = opts.cash ?? 5000000; S.pacing = 'monthly';
  S.legal.citizenships = [country];
  return S;
};
const employed = (S, gross = 4400) => {
  S.career.employed = true;
  S.career.job = { employer: 'Acme', monthlyGross: gross, performance: 60 };
  return S;
};
const home = (S, over = {}) => {
  const h = { id: 'h1', name: 'Home h1', shape: 'apartment', country: S.country,
    city: 'Leeds', nativeValue: 300000, valueInPlayerMoney: 300000,
    conditionPct: 90, rentedOut: false, ownerOccupied: true, ...over };
  S.housing.properties = [h]; S.housing.mode = 'owned'; S.housing.currentHomeId = h.id;
  return h;
};

/* 1. The modelled table covers all 18 countries, honestly varied. */
{
  const keys = Object.keys(cl.CIVIC_RULES);
  assert.equal(keys.length, 18, 'all 18 countries carry a civic rule');
  for (const k of keys) {
    const r = cl.CIVIC_RULES[k];
    assert.ok(['open', 'restricted', 'none'].includes(r.party), `${k}: party regime named`);
    assert.ok(['jury', 'lay', 'none'].includes(r.jury), `${k}: jury regime named`);
    assert.ok(['recall', 'petition', 'none'].includes(r.recall), `${k}: recall regime named`);
    assert.ok(r.taxName.length > 2, `${k}: local tax named`);
  }
  assert.equal(cl.CIVIC_RULES.gbr.taxName, 'council tax');
  assert.equal(cl.CIVIC_RULES.deu.taxName, 'Grundsteuer');
  assert.equal(cl.CIVIC_RULES.fra.taxName, 'taxe foncière');
  assert.equal(cl.CIVIC_RULES.aus.taxName, 'council rates');
  assert.equal(cl.CIVIC_RULES.tur.taxName, 'emlak vergisi');
  assert.deepEqual(Object.values(cl.CIVIC_RULES).filter(r => r.party === 'none').length, 2,
    'exactly the two Gulf states model no joinable party');
  assert.equal(cl.partyLock(mk('sau')),
    'Saudi Arabia has no political party a resident can join (modelled): parties are banned or not part of how the place is run, so there is no membership, no dues and no selection to win. Nothing is charged.');
  assert.equal(cl.joinParty(mk('uae'), 'left').ok, false, 'no party to join in the UAE');
  assert.equal(cl.partyLock(mk('egy', { year: 1970 })),
    'Joinable parties do not exist here yet in 1970 (modelled from 1977): this is the one-party or closed-party era, and membership is the state\'s to give, not yours to buy. Nothing is charged.');
  assert.equal(cl.partyLock(mk('bra', { year: 1970 })).includes('modelled from 1985'), true,
    'Brazil party road is era-gated');
  assert.equal(cl.juryLock(mk('egy')),
    'Egypt has no jury service to be summoned to (modelled): professional judges decide cases here, so nobody will summon you and no compensation road exists because no service is asked.');
  assert.equal(cl.juryLock(mk('sgp')).includes('juries ended here around 1969'), true);
  assert.equal(cl.juryLock(mk('jpn', { year: 2000 })),
    'Lay service does not exist here yet in 2000 (modelled from 2009): professional judges decide alone, so nobody will summon you yet.');
  assert.equal(cl.juryLock(mk('deu')), '', 'Germany models a lay bench, not no service');
  assert.equal(cl.recallLock(mk('sgp')),
    'Singapore has no recall and no binding petition road modelled: an official here serves the term out, and signatures remove nobody. Nothing is charged.');
  assert.equal(cl.recallLock(mk('gbr', { year: 2010 })),
    'The recall road does not exist here yet in 2010 (modelled from 2015). Nothing is charged.');
  assert.equal(cl.recallLock(mk('deu')), '', 'Germany models a petition road');
}

/* 2. Party: dues quote = charge, branch standing, selection gates. */
{
  const S = employed(mk('gbr'));
  const cash0 = S.money.cash;
  const q = cl.joinPartyQuote(S, 'left');
  assert.equal(q.line,
    'Join a party of the left in the United Kingdom. Dues are exactly 41 GBP a year, charged now and each anniversary. Branch evenings cost time, about 2 evenings a month, and build the standing selection asks for: 12 months of membership and 6 points of branch standing before the local party will consider you for the council seat (modelled). Membership alone wins nothing and buys no favour.');
  assert.equal(cl.joinParty(S, 'left').msg,
    'You joined a party of the left in the United Kingdom and paid exactly 41 GBP in yearly dues (modelled). Branch evenings build standing; selection for the council seat opens after 12 months and 6 points of standing.');
  assert.equal(cash0 - S.money.cash, q.chargeLocal, 'dues charged exactly the quote');
  assert.equal(cl.joinParty(S, 'right').ok, false, 'no second membership at once');
  assert.equal(cl.selectionQuote(S).lock,
    'Selection asks 12 months of membership first (modelled). You have 0 months. Branch evenings meanwhile still build standing.');
  const stress0 = S.player.vitals.stress;
  assert.equal(cl.branchActivity(S).msg,
    'Branch evenings given to a party of the left: leaflets and doorsteps done, standing now 1 of the 6 selection asks for (modelled). The evenings cost time and tiredness, not money.');
  assert.equal(S.player.vitals.stress, stress0 + 2, 'branch evenings cost tiredness');
  assert.equal(cl.branchActivity(S).ok, false, 'standing cannot be farmed inside one month');
  S.civicLocal.party.sinceAbs -= 13;
  assert.equal(cl.selectionQuote(S).lock,
    'Selection asks 6 points of branch standing (modelled). You have 1. Give branch evenings; money does not substitute.');
  /* Reduced dues for a student. */
  const ST = mk('gbr'); ST.education.university = { name: 'Leeds University', majorLabel: 'Economics' };
  assert.equal(cl.partyDuesLocal(ST), 21, 'student dues are the modelled half rate, rounded up');
  assert.equal(cl.joinPartyQuote(ST, 'centre').line.includes('the modelled reduced rate for a student or a low income'), true);
}

/* 3. Donations: disclosure named, cap enforced, no favour bought. */
{
  const S = employed(mk('gbr'));
  cl.joinParty(S, 'left');
  S.civicLocal.party.sinceAbs -= 13; S.civicLocal.party.standing = 10;
  const chanceBefore = cl.selectionQuote(S).winChance;
  const small = cl.donateQuote(S, 'small');
  assert.equal(small.line,
    'Donate exactly 560 GBP to a party of the left. Donations above 1,030 GBP are published with your name here (modelled disclosure threshold); this one stays under that threshold, so it is not published. The modelled cap is 34,295 GBP a year and you have given 0 GBP this year. A donation buys no policy favour, no contract and no selection chance; it is money for leaflets and halls, and that is all it is.');
  const cash0 = S.money.cash;
  assert.equal(cl.donateToParty(S, 'large').msg,
    'You donated exactly 4,477 GBP to a party of the left (modelled). It passes the 1,030 GBP disclosure threshold, so your name is published as a donor. It buys no policy favour and no selection chance.');
  assert.equal(cash0 - S.money.cash, 4477, 'donation charged exactly the quote');
  assert.equal(cl.selectionQuote(S).winChance, chanceBefore,
    'a published donation moved the selection chance by nothing');
  assert.equal(S.civicLocal.party.standing, 10, 'a donation bought no standing');
  S.civicLocal.party.donatedYearLocal = 34000;
  assert.equal(cl.donateToParty(S, 'small').ok, false, 'the yearly cap refuses');
  assert.equal(cl.leaveParty(S).msg,
    'You left a party of the left. Dues already paid stay paid, standing goes with the membership, and any selection the party gave you goes too (modelled).');
  assert.equal(cl.donateToParty(S, 'small').ok, false, 'no donation without membership');
}

/* 4. Selection feeds the existing ladder at half campaign cost. */
{
  const S = employed(mk('gbr', { seed: 4 }));
  cl.joinParty(S, 'left');
  S.civicLocal.party.sinceAbs -= 13; S.civicLocal.party.standing = 10;
  const before = cv.campaignQuote(S, 'council');
  assert.equal(before.partySelected, false);
  assert.equal(cl.seekSelection(S).msg,
    'The local party selected you as its council candidate for the 2025 election (modelled). Standing for the seat now costs half the usual campaign figure, with the party carrying the rest, and voters see the party behind your name.');
  const after = cv.campaignQuote(S, 'council');
  assert.equal(after.partySelected, true);
  assert.equal(after.fullCostLocal, before.costLocal, 'the full campaign figure did not move');
  assert.equal(after.costLocal + after.partyShareLocal, after.fullCostLocal,
    'player share plus party share equals the full campaign cost');
  assert.equal(after.costLocal, 3358, 'measured selected campaign cost');
  assert.ok(after.winChance > before.winChance, 'the party machine tilts the win chance');
  assert.equal(cl.seekSelection(S).ok, false, 'selection is not re-rolled');
}

/* 5. Dues renewal, grace lapse and expulsion in the tick. */
{
  const S = employed(mk('gbr'));
  cl.joinParty(S, 'centre');
  S.month = 6; S.year = 2026;
  const cash0 = S.money.cash;
  cl.tickCivicLocalMonthly(S);
  assert.equal(cash0 - S.money.cash, 43, 'anniversary dues charged exactly at the 2026 modelled rate');
  assert.ok(S.civicLocal.party, 'membership carried on');
  S.year = 2027; S.money.cash = 10;
  cl.tickCivicLocalMonthly(S);
  assert.ok(S.civicLocal.party, 'grace holds the membership');
  S.month = 8;
  cl.tickCivicLocalMonthly(S);
  assert.equal(S.civicLocal.party, null, 'unpaid past grace, membership lapses');
  let expelled = null;
  for (let seed = 1; seed < 40 && !expelled; seed++) {
    const E = employed(mk('gbr', { seed }));
    cl.joinParty(E, 'right');
    E.reputation = 10;
    cl.tickCivicLocalMonthly(E);
    if (!E.civicLocal.party) expelled = E;
  }
  assert.ok(expelled, 'a ruined name is expelled on some seeded roll');
  assert.equal(cl.joinParty(expelled, 'left').ok, false, 'expulsion cooling-off refuses rejoining');
  assert.ok(expelled.journal.some(j => j.text.includes('Expelled from a party of the right')),
    'expulsion is journalled in plain words');
}

/* 6. Jury: locked figures, quote = settlement, cooldown. */
{
  const S = employed(mk('gbr'));
  const j = cl.recordJurySummons(S, { days: 5 });
  assert.equal(j.dailyLossLocal, 200);
  assert.equal(j.unpaidLossLocal, 1000);
  assert.equal(j.compensationLocal, 310, 'loss of earnings capped at 62 GBP a day');
  assert.equal(j.expensesLocal, 50);
  assert.equal(cl.juryServeQuote(S, j.id).lock.includes('Service starts in July 2025'), true);
  S.month = 7;
  assert.equal(cl.juryServeQuote(S, j.id).line,
    'Serve 5 days on the jury. Your lost pay is 200 GBP a day; your employer still pays 0% of it (modelled), so unpaid leave costs exactly 1,000 GBP. The court pays exactly 310 GBP in capped loss of earnings (cap 62 GBP a day, modelled) plus exactly 50 GBP in expenses. Net, service costs you 640 GBP — compensation never exceeds the loss plus expenses.');
  const cash0 = S.money.cash;
  assert.equal(cl.serveJury(S, j.id).msg,
    'You served 5 days on the jury (modelled). Unpaid leave cost 1,000 GBP, the court paid 310 GBP in capped loss of earnings and 50 GBP in expenses, so the net was 640 GBP down. Repeat service rests for 24 months.');
  assert.equal(S.money.cash - cash0, -640, 'settlement equals the quoted net to the unit');
  assert.equal(cl.recordJurySummons(S, { days: 3 }), null, 'repeat service rests');
  assert.equal(cl.serveJury(S, j.id).ok, false, 'one summons, one service');
  /* Employer share: Germany pays in full, so no unpaid loss. */
  const D = employed(mk('deu'), 4400);
  const dj = cl.recordJurySummons(D, { days: 4 });
  assert.equal(dj.kind, 'lay');
  assert.equal(dj.unpaidLossLocal, 0, 'employer share covers the loss');
  assert.equal(dj.compensationLocal, 0, 'no loss, no loss-of-earnings payment');
  assert.ok(dj.expensesLocal > 0, 'expenses still pay');
  /* Self-employed loss is bounded. */
  const B = mk('gbr');
  B.career.businesses = [{ name: 'Shop', dead: false }];
  const bj = cl.recordJurySummons(B, { days: 10 });
  assert.equal(bj.selfEmployed, true);
  assert.ok(bj.dailyLossLocal <= bj.capPerDayLocal * 2, 'self-employed daily loss bounded at twice the cap');
  assert.ok(bj.compensationLocal <= bj.unpaidLossLocal, 'compensation never exceeds the loss');
  /* No jury, no summons. */
  assert.equal(cl.recordJurySummons(mk('egy'), { days: 3 }), null);
  assert.equal(cl.recordJurySummons(mk('nld'), { days: 3 }), null);
}

/* 7. Jury deferral once, excusal grounds, fine for silence. */
{
  const S = employed(mk('usa'), 4400);
  const j = cl.recordJurySummons(S, { days: 3 });
  assert.equal(cl.deferJury(S, j.id).ok, true);
  assert.equal(j.dueAbs, cl.civicAbsMonth(S) + 7, 'deferral moves service 6 months');
  assert.equal(cl.deferJury(S, j.id).msg,
    'This summons was already deferred once. A second deferral is refused (modelled): serve on the date, or ask for excusal on a named ground. Nothing is charged.');
  assert.equal(cl.juryExcusalQuote(S, j.id, 'essential').line,
    'Ask to be excused because your work is essential and cannot be covered. It costs nothing. About 35% of requests on this ground are granted here (modelled); granted, the summons ends with no service and no payment, and refused, the date stands and the same ground is not heard again.');
  let refused = null;
  for (let seed = 1; seed < 40 && !refused; seed++) {
    const E = employed(mk('usa', { seed }), 4400);
    const ej = cl.recordJurySummons(E, { days: 3 });
    cl.requestJuryExcusal(E, ej.id, 'essential');
    if (ej.status === 'summoned') refused = { E, ej };
  }
  assert.ok(refused, 'essential-work excusal is refused on some seeded roll');
  assert.equal(cl.requestJuryExcusal(refused.E, refused.ej.id, 'essential').ok, false,
    'the same ground is not heard twice');
  const F = employed(mk('gbr'));
  const fj = cl.recordJurySummons(F, { days: 2 });
  F.month = 8;
  const cash0 = F.money.cash;
  cl.tickCivicLocalMonthly(F);
  assert.equal(fj.status, 'fined', 'silence past the date is fined');
  assert.equal(cash0 - F.money.cash, fj.fineLocal, 'fine charged exactly as locked');
  assert.ok(F.journal.some(x => x.text.includes('Deferral once and excusal on named grounds were the roads')),
    'the fine names the roads that existed');
}

/* 8. Recall and petition: threshold, exact cost, bounded outcome. */
{
  const S = employed(mk('gbr'));
  const q = cl.recallQuote(S, 'council');
  assert.equal(q.line,
    'Start a recall against the sitting local councillor here. The modelled threshold is 4,000 signatures, 10% of a modelled electorate of 40,000. The drive costs exactly 291 GBP — 171 GBP filing plus 120 GBP organising — charged now, and gathering takes about 3 months. About 32% of drives like this reach the threshold and win the recall vote here (modelled); success removes the local councillor and forces a fresh election, failure removes nobody and the cost stays paid. The road then rests 24 months either way.');
  const cash0 = S.money.cash;
  const started = cl.startRecall(S, 'council');
  assert.equal(started.ok, true);
  assert.equal(cash0 - S.money.cash, 291, 'drive charged exactly the quote');
  assert.equal(cl.startRecall(S, 'council').ok, false, 'one drive at a time');
  started.recall.winChance = 1;
  S.month = 9;
  cl.tickCivicLocalMonthly(S);
  assert.equal(started.recall.status, 'won');
  assert.ok(S.journal.some(x => x.text.includes('the vote removed the sitting local councillor')),
    'a won recall removes the official in plain words');
  assert.equal(cl.recallQuote(S, 'council').ok, false, 'the road rests after a drive');
  /* Petition removes nobody. */
  const D = employed(mk('deu'), 4400);
  const dq = cl.recallQuote(D, 'council');
  assert.equal(dq.kind, 'petition');
  assert.equal(dq.line.includes('success forces a public debate and removes nobody, because a petition is not a recall'), true);
  const drive = cl.startRecall(D, 'council').recall;
  drive.winChance = 0;
  D.month = 9;
  cl.tickCivicLocalMonthly(D);
  assert.equal(drive.status, 'failed');
  assert.ok(D.journal.some(x => x.text.includes('Nobody was removed')), 'a failed drive removes nobody');
  /* No recall against your own seat. */
  const O = employed(mk('gbr'));
  O.civic.office = { country: 'gbr', city: O.city, level: 'council', sinceYear: 2024,
    sinceMonth: 6, sinceMonthIndex: 2024 * 12 + 6, allowanceLocal: 224,
    termEndsMonthIndex: 2028 * 12 + 6 };
  assert.equal(cl.recallQuote(O, 'council').lock,
    'You hold a seat on the local council here yourself. A recall against your own seat is not a road; resigning is. Nothing is charged.');
}

/* 9. A recall aimed at the player, defended at a priced cost. */
{
  const S = employed(mk('gbr', { seed: 4 }));
  S.civic.office = { country: 'gbr', city: S.city, level: 'council', sinceYear: 2024,
    sinceMonth: 6, sinceMonthIndex: 2024 * 12 + 6, allowanceLocal: 224,
    termEndsMonthIndex: 2028 * 12 + 6 };
  const r = cl.recordRecallAgainstPlayer(S);
  assert.ok(r, 'a drive can be aimed at the held seat');
  const q = cl.recallDefenceQuote(S, r.id);
  assert.equal(q.line.includes('The defence campaign costs exactly 2,238 GBP, charged now (modelled).'), true);
  const cash0 = S.money.cash;
  assert.equal(cl.defendRecall(S, r.id).msg,
    'The recall drive against a seat on the local council you hold fell short after a defence costing exactly 2,238 GBP (modelled). The seat is yours and the road against you rests for 24 months.');
  assert.equal(cash0 - S.money.cash, 2238, 'defence charged exactly the quote');
  assert.ok(S.civic.office, 'the seat survived');
  assert.equal(cl.recordRecallAgainstPlayer(S), null, 'immunity rests the road');
  /* Ignored, it can remove. */
  let removed = null;
  for (let seed = 1; seed < 40 && !removed; seed++) {
    const E = employed(mk('gbr', { seed }));
    E.civic.office = { country: 'gbr', city: E.city, level: 'council', sinceYear: 2024,
      sinceMonth: 6, sinceMonthIndex: 2024 * 12 + 6, allowanceLocal: 224,
      termEndsMonthIndex: 2028 * 12 + 6 };
    E.reputation = 20;
    const er = cl.recordRecallAgainstPlayer(E);
    E.month = 8;
    cl.tickCivicLocalMonthly(E);
    if (er.status === 'removed') removed = E;
  }
  assert.ok(removed, 'an ignored drive removes on some seeded roll');
  assert.equal(removed.civic.office, null, 'removal vacates the seat');
}

/* 10. Local tax: banding reconciles, never double-charges. */
{
  const S = employed(mk('gbr'), 9000);
  const h = home(S);
  const q = cl.localTaxQuote(S, h);
  assert.equal(q.line,
    'Home h1: council tax band F (modelled banding by home value). Yearly lines: base estimate 1,500 GBP, band difference +667 GBP, total exactly 2,167 GBP a year, 181 GBP a month. The settlement already charges 125 GBP a month in property tax estimate, so only the difference moves: a top-up of 56 GBP a month, never a second full charge.');
  assert.equal(q.baseAnnual + q.bandDifferenceAnnual - q.discountAnnual + q.premiumAnnual,
    q.totalAnnual, 'yearly lines sum exactly');
  assert.equal(q.existingMonthly + q.topUpMonthly, q.monthly,
    'existing charge plus top-up equals the banded monthly bill');
  const cash0 = S.money.cash;
  cl.tickCivicLocalMonthly(S);
  assert.equal(cash0 - S.money.cash, 56, 'tick moves only the top-up, not a second bill');
  cl.tickCivicLocalMonthly(S);
  assert.equal(cash0 - S.money.cash, 56, 'never twice in one month');
  S.month = 7;
  cl.tickCivicLocalMonthly(S);
  assert.equal(cash0 - S.money.cash, 112, 'the top-up repeats monthly');
  /* Conservation across every country and a spread of values. */
  for (const k of Object.keys(cl.CIVIC_RULES)) {
    const C = employed(mk(k), 9000);
    const ch = home(C, { nativeValue: 400000, valueInPlayerMoney: 400000 });
    const cq = cl.localTaxQuote(C, ch);
    assert.equal(cq.baseAnnual + cq.bandDifferenceAnnual - cq.discountAnnual + cq.premiumAnnual,
      cq.totalAnnual, `${k}: yearly lines sum exactly`);
    assert.equal(cq.existingMonthly + cq.topUpMonthly, cq.monthly,
      `${k}: existing plus top-up equals the banded bill`);
  }
  /* Gulf: no yearly tax, no invented bill. */
  const G = employed(mk('uae'), 9000);
  const gh = home(G);
  const gq = cl.localTaxQuote(G, gh);
  assert.equal(gq.totalAnnual, 0);
  assert.equal(gq.topUpMonthly, 0);
  assert.equal(gq.line.includes('banding invents no charge where no yearly tax exists'), true);
  /* Shops are not banded here. */
  const SH = employed(mk('gbr'), 9000);
  home(SH, { kind: 'shop' });
  assert.equal(cl.localTaxHomes(SH).length, 0, 'a shop pays business charges, not council tax');
}

/* 11. Discounts claimed, premium automatic, best one only. */
{
  const S = employed(mk('gbr'), 9000);
  const h = home(S);
  assert.equal(cl.localTaxQuote(S, h).eligibleDiscount.kind, 'single-person');
  assert.equal(cl.claimLocalTaxDiscount(S, 'h1').msg,
    'Single-person discount claimed on Home h1 for 2025: 25% off the band F council tax bill, exactly 542 GBP a year (modelled). The monthly top-up is now 10 GBP. Claim again next year; discounts do not roll over unclaimed.');
  const q = cl.localTaxQuote(S, h);
  assert.equal(q.discountAnnual, 542);
  assert.equal(q.existingMonthly + q.topUpMonthly, q.monthly, 'discounted bill still reconciles');
  assert.equal(cl.claimLocalTaxDiscount(S, 'h1').ok, false, 'one claim a year');
  /* Student exemption beats single-person, never stacks. */
  const ST = employed(mk('gbr'), 9000);
  ST.education.university = { name: 'Leeds University', majorLabel: 'Economics' };
  home(ST);
  assert.equal(cl.localTaxQuote(ST, ST.housing.properties[0]).eligibleDiscount.kind, 'student');
  cl.claimLocalTaxDiscount(ST, 'h1');
  const sq = cl.localTaxQuote(ST, ST.housing.properties[0]);
  assert.equal(sq.discountPct, 100);
  assert.equal(sq.totalAnnual, 0, 'a student main home is exempt here');
  assert.equal(sq.topUpMonthly, -sq.existingMonthly, 'the rebate returns the whole estimate');
  /* Empty or second-home premium. */
  const E = employed(mk('gbr'), 9000);
  const eh = home(E, { ownerOccupied: false });
  E.housing.currentHomeId = 'elsewhere';
  const eq = cl.localTaxQuote(E, eh);
  assert.equal(eq.premiumPct, 100, 'empty-home premium is modelled at 100% here');
  assert.equal(eq.premiumAnnual, eq.bandedAnnual);
  assert.equal(eq.line.includes('empty or second-home premium'), true);
  assert.equal(cl.claimLocalTaxDiscount(E, 'h1').ok, false,
    'no main-home discount on an empty home');
  /* Rented out: owner still banded, no empty premium. */
  const R = employed(mk('gbr'), 9000);
  const rh = home(R, { ownerOccupied: false, rentedOut: true });
  R.housing.currentHomeId = 'elsewhere';
  assert.equal(cl.localTaxQuote(R, rh).premiumPct, 0);
}

/* 12. Appeal: exact refund on a win, reband-up risk, cooldown. */
{
  const S = employed(mk('gbr', { seed: 3 }), 9000);
  home(S);
  cl.tickCivicLocalMonthly(S);
  const q = cl.localTaxAppealQuote(S, 'h1');
  assert.equal(q.line,
    'Appeal the band F council tax banding of Home h1, arguing similar homes sit a band lower. Appeals are free here (modelled), so no fee is charged. About 45% of appeals like this win here (modelled); winning rebands the home to band E for 24 months and refunds exactly 28 GBP for the 1 month already charged this year at the higher band. Losing costs nothing, and about 10% of losing appeals are rebanded up a band instead for the same stretch — an appeal is a risk, not a free roll.');
  const cash0 = S.money.cash;
  assert.equal(cl.appealLocalTax(S, 'h1').msg,
    'Appeal won on Home h1: rebanded from band F to band E for 24 months (modelled), fee 0 GBP paid and exactly 28 GBP refunded for the months already charged this year at the higher band.');
  assert.equal(S.money.cash - cash0, 28, 'refund paid exactly the quote');
  assert.equal(cl.localTaxQuote(S, S.housing.properties[0]).bandLetter, 'E');
  assert.equal(cl.appealLocalTax(S, 'h1').ok, false, 'appeal road rests');
  /* A losing appeal can reband up. */
  let up = null;
  for (let seed = 1; seed < 80 && !up; seed++) {
    const E = employed(mk('usa', { seed }), 9000);
    home(E, { nativeValue: 400000, valueInPlayerMoney: 400000 });
    const before = cl.localTaxQuote(E, E.housing.properties[0]).band;
    cl.appealLocalTax(E, 'h1');
    const after = cl.localTaxQuote(E, E.housing.properties[0]).band;
    if (after === before + 1) up = E;
  }
  assert.ok(up, 'a losing appeal rebands up on some seeded roll');
  assert.ok(up.journal.some(x => x.text.includes('That is the named risk of appealing')),
    'the reband-up risk is named when it lands');
}

/* 13. Arrears: bounded, court fee once, collected when cash returns. */
{
  const S = employed(mk('gbr', { cash: 0 }), 9000);
  home(S);
  cl.tickCivicLocalMonthly(S);
  const rec = S.civicLocal.taxHomes.h1;
  assert.ok(rec.arrearsLocal >= 56, 'unpaid top-up went into arrears');
  assert.equal(S.money.cash, 0, 'arrears did not invent cash movement');
  S.month = 7; cl.tickCivicLocalMonthly(S);
  S.month = 8; cl.tickCivicLocalMonthly(S);
  S.month = 9; cl.tickCivicLocalMonthly(S);
  assert.equal(rec.arrearsCourtCharged, true, 'court order lands after 3 months');
  assert.ok(S.journal.some(x => x.text.includes('no home is seized over a top-up')),
    'arrears consequence is bounded in plain words');
  const owed = rec.arrearsLocal;
  S.money.cash = owed + 1000;
  S.month = 10;
  cl.tickCivicLocalMonthly(S);
  assert.equal(rec.arrearsLocal, 0, 'arrears collected in full when cash returns');
  assert.ok(S.journal.some(x => x.text.includes('arrears on Home h1 are cleared in full')),
    'clearance is journalled');
}

/* 14. Old saves repair; nothing is invented. */
{
  const S = mk('gbr');
  delete S.civicLocal;
  ensureExtendedState(S);
  assert.deepEqual(cl.ensureCivicLocal(S).jury, []);
  assert.equal(cl.ensureCivicLocal(S).party, null);
  S.civicLocal = { party: { nope: true }, jury: [null, { id: 'j1', status: 'summoned' }],
    recalls: 'x', taxHomes: { h1: 'x', h2: { arrearsLocal: 5 } } };
  const c = cl.ensureCivicLocal(S);
  assert.equal(c.party, null, 'malformed party record clears');
  assert.equal(c.jury.length, 1, 'malformed jury rows drop');
  assert.deepEqual(c.recalls, []);
  assert.deepEqual(Object.keys(c.taxHomes), ['h2']);
  S.civic.selection = { nope: true };
  cv.ensureCivic(S);
  assert.equal(S.civic.selection, null, 'malformed selection clears');
}

/* 15. The card renders the roads and dispatch charges the quote. */
{
  const S = employed(mk('gbr'), 9000);
  home(S);
  const html = views.renderLifeTabHtml(S, {});
  const text = strip(html);
  assert.equal(text.includes('Party, Jury, Recall & Local Tax'), true, 'panel on the Life tab');
  assert.equal(text.includes('council tax band F'), true, 'banded bill on the card');
  assert.equal(html.includes('data-action="civic-local"'), true, 'dispatch buttons wired');
  const panel = strip(cl.renderCivicLocalHtml(S, s => String(s)));
  assert.equal(panel.includes('A donation buys no policy favour'), false,
    'donation words wait for membership');
  assert.equal(panel.includes('Join a party of the left'), true);
  const cash0 = S.money.cash;
  const r = cl.civicLocalAction(S, 'join-party', 'left', { leaning: 'left' });
  assert.equal(r.ok, true);
  assert.equal(cash0 - S.money.cash, 41, 'dispatch charged the dues quote');
  const panel2 = strip(cl.renderCivicLocalHtml(S, s => String(s)));
  assert.equal(panel2.includes('donations buy no policy favour and no selection chance'), true,
    'the no-favour sentence stands on the member card');
  assert.equal(cl.civicLocalAction(S, 'nonsense', '', {}).ok, false);
  const young = mk('gbr', { age: 15 });
  assert.equal(cl.renderCivicLocalHtml(young, s => String(s)), '', 'no civic card under 16');
}

/* 16. Person ids are deterministic by construction (weak33b, exact
   rule): allocated from a counter nothing except person creation can
   advance. Journal entries, cards, scenes and settlements must not
   touch it. Under the old shared counter the local-tax journal cap
   suppressed 11 lines, the courtship partner became p_2232 instead
   of p_2243, and a scene-seeded choice flipped; and freeing journal
   ids from the shared seq turned a law firm biz_10 into biz_9,
   whose market-shock hash put it in a slump main never had. So the
   person counter alone separates, every other kind keeps the shared
   seq, and a person allocation still advances that total: business
   and employee ids are byte-identical to main and the law-firm
   replay matches main month by month. */
{
  const S = mk('egy');
  const personSeq0 = S.personSeq;
  for (let i = 0; i < 15; i++) recordJournal(S, `Assessment line ${i}.`, 'housing');
  nextId(S, 'biz'); nextId(S, 'card'); nextId(S, 'scene'); nextId(S, 'txn');
  assert.equal(S.personSeq, personSeq0, 'journal, business, card, scene and settlement ids do not advance the person counter');
  const ids = S.journal.slice(0, 15).map(e => e.id);
  assert.equal(new Set(ids).size, 15, 'journal ids are still unique');
  const person = createPerson(S, { age: 30, gender: 'f', role: 'partner' });
  assert.equal(person.id, `p_${personSeq0 + 1}`, 'the next person id is where it was before the lines');
  const person2 = createPerson(S, { age: 31, gender: 'm', role: 'friend' });
  assert.equal(person2.id, `p_${personSeq0 + 2}`, 'person creation alone advances the person counter, by one each');
  const old = mk('egy');
  delete old.personSeq;
  const seq0 = old.seq;
  const seeded = createPerson(old, { age: 40, gender: 'f', role: 'friend' });
  assert.equal(seeded.id, `p_${seq0 + 1}`, 'an older save seeds the person counter above every person suffix it can hold');
}

/* 17. Census mechanics (weak33b): three repeated lines fixed as
   mechanics, no cap on text and no repin. Registration lapse notice
   once per episode (keyed to last paid year); disability ended line
   names condition and year; unfunded preparation shortfall journals
   first/deepening/recovery/closure and winds down at six months. */
{
  const S = mk('egy'); employed(S, 3000);
  S.medical.conditions = [{ id: 'lung_cancer', label: 'Lung cancer', sinceYear: 2024 }];
  ins.settleDisabilityBenefit(S);
  S.medical.conditions = [];
  S.year = 2026;
  ins.settleDisabilityBenefit(S);
  assert.equal(S.journal.some(j => j.text ===
    'Your disability benefit for lung cancer has ended in 2026: the recorded condition no longer stops you working.'),
    true, 'the ended line names the condition and the year');
  /* Registration lapse, behaviour both directions: a car paid to
     2020, driven three years unrenewed, earns exactly one notice
     carrying the lapse year and figure; the amount owed accrues
     year on year instead of the notice repeating; renewing then
     lapsing again is a new episode with its own single notice. */
  const reg = mk('gbr', { year: 2026, month: 1, age: 36 });
  reg.housing.mode = 'rent';
  reg.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2040, country: 'gbr' };
  reg.cars = [{ id: 'c1', name: 'Test Car', country: 'gbr', class: 'mid',
    boughtYear: 2020, manufYear: 2020, condition: 90, monthlyUpkeep: 100,
    ledger: { price: 10000, fuel: 0, upkeep: 0, months: 0 },
    registration: { totalPaid: 200, renewals: 0, paidYear: 2020 } }];
  const notices = () => reg.journal.filter(j =>
    j.text.startsWith('The registration on your Test Car lapsed after'));
  const owed = [];
  for (let y = 2026; y <= 2028; y++) {
    reg.year = y;
    const q = tm.registrationRenewalQuote(reg, reg.cars[0]);
    owed.push([q.backYears, q.totalDue]);
    for (let m = 1; m <= 12; m++) { reg.month = m; econEng.settleHouseholdMonth(reg); }
  }
  assert.deepEqual(owed, [[5, 1200], [6, 1435], [7, 1680]],
    'the amount owed accrues year on year: this year plus 5, then 6, then 7 missed years');
  assert.equal(notices().length, 1,
    'three years unrenewed earn exactly one lapse notice, not one a year');
  assert.equal(notices()[0].text,
    'The registration on your Test Car lapsed after 2020. Renew it on the Cars screen for 1,200 GBP, this year and the 5 missed years at 200 GBP a year (modelled figure); driving on it risks a checkpoint fine of twice the yearly renewal.',
    'the single notice carries the lapse year and the figure');
  /* weak37-on-main repin 2027-01-02: measured journal sentence
     reads a comma, not a spaced dash (normaliseJournalDashes
     converts it in the stored journal), fine 410 GBP unchanged */
  assert.equal(reg.journal.some(j => j.text ===
    'Traffic checkpoint: fined 410 GBP, the registration on your Test Car has lapsed. Renew it on the Cars screen.'),
    true, 'the checkpoint fine lands as its own escalating consequence, twice the 205 GBP renewal');
  const renewed = econEng.renewCarRegistration(reg, 'c1');
  assert.equal(renewed.ok, true, 'renewing after the lapse succeeds');
  assert.equal(reg.cars[0].registration.paidYear, 2028, 'the renewal covers 2028');
  for (let y = 2029; y <= 2031; y++) {
    reg.year = y;
    for (let m = 1; m <= 12; m++) { reg.month = m; econEng.settleHouseholdMonth(reg); }
  }
  assert.equal(notices().length, 2,
    'a fresh lapse after renewal is a new episode and earns exactly one more notice');
  assert.equal(notices().filter(j => j.text ===
    'The registration on your Test Car lapsed after 2028. Renew it on the Cars screen for 440 GBP, this year and the 1 missed year at 220 GBP a year (modelled figure); driving on it risks a checkpoint fine of twice the yearly renewal.').length,
    1, 'the second episode notice carries its own lapse year and figure, once');
  const econ = readFileSync(new URL('../src/systems/economyEngine.js', import.meta.url), 'utf8');
  assert.equal(econ.includes('PREP_SHORTFALL_CLOSE_MONTHS = 6'), true,
    'six consecutive unfunded preparation months winds the company down');
  assert.equal(econ.includes('prepShortfallMonths'), true,
    'the shortfall run is counted on the enterprise record');
}

console.log('weak33-b civic-local: all assertions passed');
