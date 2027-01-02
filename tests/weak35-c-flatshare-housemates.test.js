/* Weak35 slice C: flatshare / housemates, the tenant side.
   Before (measured on weak34 dc8f3366, grep-verified):
   "flatshare" and "housemate" in zero files under src/,
   "roommate" only in one university event card, "bedspace"
   only as a word the Saudi family-sponsorship check refuses.
   Weak32-A built the owner side (a lodger in your spare
   room); a room in a house other people live in — the normal
   young-adult, student and migrant home — did not exist.
   All figures added are modelled and labelled so. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, createPerson } =
  await import('../src/core/schema.js');
const fs = await import('../src/systems/flatshare.js');
const data = await import('../src/data/flatshareData.js');
const eco = await import('../src/systems/economyEngine.js');
const tenancy = await import('../src/systems/playerTenancy.js');

const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 28; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country; S.money.cash = opts.cash ?? 500000; S.pacing = 'monthly';
  S.career.employed = true;
  S.career.job = { employer: 'Acme', monthlyGross: opts.gross ?? 4000, performance: 60 };
  return S;
};
const student = (country, opts = {}) => {
  const S = mk(country, { age: 20, gross: 0, ...opts });
  S.career.employed = false;
  S.education.university = { name: 'Leeds', majorLabel: 'Economics' };
  return S;
};
const journalHas = (S, text) => (S.journal || []).some(j => j.text === text);
const advance = (S, months) => {
  for (let i = 0; i < months; i++) {
    S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; }
    fs.tickFlatshareAfterSettlement(S);
  }
};

/* 1. The modelled table covers all 18 countries, honestly varied. */
{
  const keys = Object.keys(data.FLATSHARE_COUNTRY);
  assert.equal(keys.length, 18, 'all 18 countries carry a shared-living rule');
  const joint = keys.filter(k => data.FLATSHARE_COUNTRY[k].liability === 'joint').sort();
  assert.deepEqual(joint, ['bra', 'can', 'che', 'fra', 'gbr', 'usa'],
    'joint liability stands where the local form is a joint tenancy');
  const bed = keys.filter(k => data.FLATSHARE_COUNTRY[k].bedspace).sort();
  assert.deepEqual(bed, ['ind', 'sau', 'sgp', 'uae'],
    'bedspace stands only where it is the real migrant shape');
  for (const k of keys) {
    const p = data.FLATSHARE_COUNTRY[k];
    assert.ok(p.note.length > 40, `${k}: shared form named in plain words`);
    assert.ok(p.noticeWeeks >= 4 && p.depositWeeks >= 4, `${k}: notice and deposit stand`);
    assert.equal(p.halls, true, `${k}: student halls modelled`);
  }
  /* Deposit caps bite from their modelled year, not before. */
  assert.equal(data.depositWeeksFor('gbr', 2018), 6, 'no five-week cap before 2019');
  assert.equal(data.depositWeeksFor('gbr', 2025), 5, 'the UK cap stands from 2019');
  assert.equal(data.depositWeeksFor('deu', 2025), 12, 'Germany three months stands');
  assert.equal(data.depositWeeksFor('nld', 2022), 8);
  assert.equal(data.depositCapInForce('nld', 2025), false, 'the Dutch ask is at the cap');
  assert.equal(data.localTaxStands('fra', 2022), true);
  assert.equal(data.localTaxStands('fra', 2025), false,
    'taxe d\'habitation on a main home ends');
  assert.equal(data.localTaxStands('usa', 2025), false,
    'no local tax bill lands on US tenants');
  /* Bills split to the unit, remainder and all. */
  assert.deepEqual(fs.splitExact(621, [1, 1, 1, 1]), [156, 155, 155, 155]);
  assert.equal(fs.splitExact(1000, [1, 1, 1]).reduce((a, b) => a + b, 0), 1000);
  assert.equal(fs.splitExact(7, [2, 1]).reduce((a, b) => a + b, 0), 7);
}

/* 2. Honest locks: age, form, student, era, affordability, children. */
{
  assert.equal(fs.flatshareQuote(mk('gbr', { age: 16 }), 'flatshare', 'single').lock,
    'A shared house in your own name opens at 18 (modelled). Nothing is charged.');
  assert.equal(fs.flatshareQuote(mk('gbr'), 'bedspace', 'bed').lock,
    'A bedspace is not the modelled shared form in the United Kingdom: here it is a house share (modelled). Nothing is charged.');
  assert.equal(fs.flatshareQuote(mk('gbr'), 'halls', 'single').lock,
    'Student halls are for enrolled students (modelled): enrol first, or take a house share instead. Nothing is charged.');
  assert.equal(fs.flatshareQuote(student('gbr', { year: 1980 }), 'halls', 'ensuite').lock,
    'Ensuite halls rooms are not modelled before 1990 (modelled): halls rooms then shared a bathroom down the corridor. Nothing is charged.');
  assert.equal(fs.flatshareQuote(mk('uae', { year: 1965, gross: 12000 }), 'bedspace', 'bed').lock,
    'The migrant bedspace market is not modelled before 1970 in the United Arab Emirates (modelled). Nothing is charged.');
  const poor = fs.flatshareQuote(mk('gbr', { gross: 900 }), 'flatshare', 'ensuite');
  assert.equal(poor.ok, false, 'a share over 60% of pay is refused');
  assert.ok(poor.lock.includes('over 60% of your 900 GBP monthly pay'),
    'the affordability refusal names the figures');
  const parent = mk('gbr');
  const child = createPerson(parent, { role: 'child', nationality: 'gbr',
    residenceCountry: 'gbr', age: 6 });
  child.householdWith = 'player';
  parent.people[child.id] = child;
  parent.relations.childIds = [child.id];
  assert.equal(fs.flatshareQuote(parent, 'flatshare', 'double').lock,
    'A shared house with housemates is not modelled while your children live with you (modelled): halls, a bedspace and a house share are adult households here. Nothing is charged.');
}

/* 3. Quote = charge, bills sum exact, settlement = quoted share. */
{
  const S = mk('gbr');
  const q = fs.flatshareQuote(S, 'flatshare', 'ensuite');
  assert.equal(q.ok, true);
  assert.equal(q.size, 4);
  assert.equal(q.rentShareLocal, 835);
  assert.equal(q.billsShareLocal, 157);
  assert.equal(q.totalShareLocal, 992);
  assert.equal(q.depositLocal, 963, 'five capped weeks of the rent share');
  assert.equal(q.utilShares.reduce((a, b) => a + b, 0), q.bills.utilities,
    'utilities shares sum to the household bill exactly');
  assert.equal(q.taxShares.reduce((a, b) => a + b, 0), q.bills.localTax,
    'council tax shares sum to the household bill exactly');
  assert.equal(q.netShares.reduce((a, b) => a + b, 0), q.bills.net,
    'broadband shares sum to the household bill exactly');
  assert.equal(q.rentShareLocal + q.housemateRentShares.reduce((a, b) => a + b, 0),
    q.householdRentLocal, 'room shares sum to the household rent exactly');
  assert.ok(q.line.includes(
    'Liability is joint (modelled): each of you answers for the whole household rent of 2,820 GBP, so a housemate\'s unpaid rent can land on you, bounded here at one month of your own share, and what you cover is owed back to you.'),
    'joint liability is named plainly before signing');
  assert.ok(q.line.includes(
    'Housing-cost support, where claimed on the Finance tab, reads this rent share like any rent and tapers against income (modelled); child benefit, where claimed, is per child and does not change with a shared house (modelled).'), /* weak36-B: housing-cost support now modelled, supersedes the no-benefit line */
    'the benefit interaction is named honestly');
  const cash0 = S.money.cash;
  const r = fs.joinFlatshare(S, 'flatshare', 'ensuite');
  assert.equal(r.msg,
    'You moved into Shared house — an ensuite room (flatshare) in the United Kingdom (modelled): an ensuite room in a household of 4 people with Henry Bennett, Samuel Smith, George Hall. Exactly 992 GBP a month moves in the settlement (835 GBP rent share and 157 GBP bills share), the 963 GBP deposit is held as your money. Liability is joint (modelled) and notice is 8 weeks after 6 months.');
  assert.equal(cash0 - S.money.cash, q.dueNowLocal, 'joining charged exactly the quote');
  assert.equal(S.housing.mode, 'rent');
  assert.equal(S.housing.monthlyRent, q.totalShareLocal, 'the share is the rent the settlement charges');
  assert.equal(S.housing.playerLease.deposit, q.depositLocal,
    'the deposit stands as a liability held, on the lease record');
  for (const h of S.flatshare.tenancy.housemates) {
    const person = S.people[h.personId];
    assert.ok(person, 'housemates are recorded people');
    assert.equal(person.relationLabel, 'Housemate');
    assert.equal(person.fullName, h.name);
  }
  assert.equal(eco.livingBasketParts(S, 'comfortable').utilities, 0,
    'basket utilities leave while the bills share carries them');
  S.month = 7;
  eco.settleHouseholdMonth(S);
  assert.equal(S.money.lastMonthSummary.rentDue, q.totalShareLocal,
    'monthly settlement rent is exactly the quoted share');
  assert.deepEqual(S.money.lastMonthSummary.housingParts,
    [{ label: 'Rent for your home', amount: q.totalShareLocal }],
    'one housing line, the share, never two rents');
  /* Joining again is refused, nothing charged. */
  const cash1 = S.money.cash;
  assert.equal(fs.joinFlatshare(S, 'flatshare', 'single').ok, false);
  assert.equal(S.money.cash, cash1);
}

/* 4. Halls and bedspace: honest forms, exemption, guarantor. */
{
  const st = student('gbr');
  const hq = fs.flatshareQuote(st, 'halls', 'single');
  assert.equal(hq.ok, true);
  assert.equal(hq.liability, 'several', 'halls rooms are several agreements');
  assert.equal(hq.bills.localTax, 0, 'an all-student household pays no council tax');
  assert.ok(hq.line.includes(
    'and no council tax because an all-student household is exempt (modelled)'));
  assert.ok(hq.line.includes(
    'Bills are included in the one payment, so exactly 611 GBP a month moves in the settlement, named room and bills inside it'));
  assert.ok(hq.line.includes(
    'A guarantor is asked because you are a student or your income is thin against the share (modelled); a parent stands as guarantor, so no fee is charged.'));
  /* No parent to stand: the guarantor fee is quoted and charged. */
  const orphan = student('gbr');
  for (const id of [orphan.relations.fatherId, orphan.relations.motherId])
    if (id && orphan.people[id]) orphan.people[id].alive = false;
  const oq = fs.flatshareQuote(orphan, 'halls', 'single');
  assert.ok(oq.guarantorFeeLocal > 0, 'a guarantor fee stands with no parent');
  const cash0 = orphan.money.cash;
  assert.equal(fs.joinFlatshare(orphan, 'halls', 'single').ok, true);
  assert.equal(cash0 - orphan.money.cash, oq.dueNowLocal,
    'deposit and guarantor fee charged exactly as quoted');

  const bed = mk('uae', { gross: 12000 });
  const bq = fs.flatshareQuote(bed, 'bedspace', 'bed');
  assert.equal(bq.ok, true);
  assert.equal(bq.totalShareLocal, 2068);
  assert.ok(bq.line.includes('Your room is a bed in a shared room at a rent share of exactly 1,620 AED a month'),
    'a bedspace is named a bed, never dressed as a flat');
  assert.ok(bq.line.includes(
    'Liability is several (modelled): your agreement is your room only, a housemate\'s unpaid rent are the landlord\'s problem with them, never a charge on you.'));
  assert.equal(fs.joinFlatshare(bed, 'bedspace', 'bed').ok, true);
  assert.ok(/bedspace/i.test(bed.housing.currentHomeName),
    'the home name says bedspace, so lease checks that refuse one still bite');
}

/* 5. Era and country variation in the bills themselves. */
{
  const old = fs.flatshareQuote(mk('gbr', { year: 1965 }), 'flatshare', 'single');
  assert.equal(old.bills.net, 0, 'no broadband or landline bill in 1965');
  assert.equal(old.bills.localTaxName, 'rates', 'council tax was rates before 1990');
  assert.equal(old.depositWeeks, 6, 'no deposit cap in 1965');
  const mid = fs.flatshareQuote(mk('gbr', { year: 1985 }), 'flatshare', 'single');
  assert.equal(mid.bills.netName, 'landline', 'a landline share before broadband');
  assert.ok(mid.bills.net > 0);
  const fra22 = fs.flatshareQuote(mk('fra', { year: 2022 }), 'flatshare', 'single');
  const fra25 = fs.flatshareQuote(mk('fra'), 'flatshare', 'single');
  assert.ok(fra22.bills.localTax > 0 && fra25.bills.localTax === 0,
    'the French local tax bill ends with its era');
  const deu = fs.flatshareQuote(mk('deu'), 'flatshare', 'single');
  assert.equal(deu.liability, 'several');
  assert.equal(deu.depositLocal, 1385, 'three months of cold rent in a WG');
  assert.ok(deu.line.includes('notice is 12 weeks') || deu.noticeWeeks === 12);
}

/* 6. Joint cover is bounded and owed back; several never charges. */
{
  const S = mk('gbr');
  fs.joinFlatshare(S, 'flatshare', 'single');
  const t = S.flatshare.tenancy;
  for (const h of t.housemates) h.reliability = 0;
  let coverSeen = 0;
  for (let i = 0; i < 24; i++) {
    const cash = S.money.cash;
    advance(S, 1);
    const moved = cash - S.money.cash;
    assert.ok(moved <= t.totalShareLocal,
      `joint cover in one month never passes one month of your share (moved ${moved})`);
    if (moved > 0) coverSeen += moved;
  }
  assert.ok(coverSeen > 0, 'joint arrears did land, bounded, over two years');
  assert.ok(t.housemates.some(h => h.owedToPlayerLocal > 0)
    || journalHas(S, S.journal.find(j => /repaid exactly/.test(j.text))?.text || ''),
    'cover is owed back or repaid');

  const D = mk('deu');
  fs.joinFlatshare(D, 'flatshare', 'single');
  for (const h of D.flatshare.tenancy.housemates) h.reliability = 0;
  const cashD = D.money.cash;
  advance(D, 24);
  assert.equal(D.money.cash, cashD,
    'several liability: housemate arrears never move your cash');
}

/* 7. A housemate leaves and is replaced; the house stays whole. */
{
  const S = mk('deu');
  fs.joinFlatshare(S, 'flatshare', 'single');
  const t = S.flatshare.tenancy;
  const leaver = t.housemates[0];
  leaver.arrearsLocal = leaver.totalShareLocal * 2;
  advance(S, 1);
  assert.ok(!t.housemates.some(h => h.personId === leaver.personId),
    'two months of arrears and the housemate is made to leave');
  assert.equal(S.people[leaver.personId].relationLabel, 'Former housemate');
  assert.equal(t.vacancies.length, 1, 'the room stands empty for a month');
  advance(S, 1);
  assert.equal(t.vacancies.length, 0, 'a replacement moved in');
  assert.equal(t.housemates.length, t.size - 1, 'the household is whole again');
  assert.ok(t.housemates.every(h => S.people[h.personId]?.relationLabel === 'Housemate'));
}

/* 8. Notice, early-exit fee quote = charge, deposit adjudication. */
{
  const S = mk('gbr');
  fs.joinFlatshare(S, 'flatshare', 'ensuite');
  const eq = fs.earlyExitQuote(S);
  assert.equal(eq.feeLocal, 1984, 'two capped months of the 992 share');
  const cash0 = S.money.cash;
  const left = fs.leaveFlatshareNow(S);
  assert.equal(left.msg,
    'You left Shared house — an ensuite room (flatshare) inside your notice (modelled). The early-exit fee was exactly 1,984 GBP. Deposit settled: 963 GBP held, 963 GBP refunded to your cash (modelled).');
  assert.equal(cash0 - S.money.cash, eq.feeLocal - 963,
    'fee charged and deposit refunded to the unit');
  assert.equal(S.housing.mode, 'homeless');
  assert.equal(S.flatshare.tenancy, null);
  assert.equal(S.flatshare.past.length, 1);

  /* Notice served, damage recorded: adjudication caps the
     deduction and the parts sum to the deposit. */
  const N = mk('gbr');
  fs.joinFlatshare(N, 'flatshare', 'single');
  const dep = N.flatshare.tenancy.depositLocal;
  tenancy.recordRentalDamage(N, 'Broken shared kitchen door', 400);
  assert.equal(fs.giveNotice(N).ok, true);
  advance(N, 8);
  assert.equal(N.flatshare.tenancy, null, 'notice ran out and the tenancy ended');
  const adj = N.journal.find(j => /Scheme adjudication allowed/.test(j.text));
  assert.ok(adj, 'scheme adjudication is named in the settlement');
  const lease = N.housing.leaseHistory.at(-1);
  assert.ok(lease.adjudicatedDamageCapLocal < 400,
    'the adjudication cap sits under the damage claim');
  assert.equal(lease.deductedForDamage, lease.adjudicatedDamageCapLocal);
  assert.equal(lease.refundedLocal + lease.deductedForDamage, dep,
    'refund and deduction sum to the deposit exactly');
}

/* 9. Partner consent re-splits exactly; sublet consent and ban. */
{
  const S = mk('gbr');
  fs.joinFlatshare(S, 'flatshare', 'double');
  const partner = createPerson(S, { role: 'partner', relationLabel: 'Partner',
    nationality: 'gbr', residenceCountry: 'gbr', age: 27 });
  S.people[partner.id] = partner;
  S.relations.partnerId = partner.id;
  let moved = null;
  for (let i = 0; i < 12 && !moved; i++) {
    const q = fs.partnerMoveInQuote(S);
    assert.equal(q.ok, true);
    const r = fs.askPartnerMoveIn(S);
    if (!r.refused) moved = { q, r };
    else advance(S, 1);
  }
  assert.ok(moved, 'consent came within a year of asking');
  const t = S.flatshare.tenancy;
  assert.equal(t.partnerIn, true);
  assert.equal(t.totalShareLocal, moved.q.totalShareLocal,
    'the new share is exactly the quoted share');
  assert.equal(S.housing.monthlyRent, moved.q.totalShareLocal,
    'the settlement charges the re-split share');
  assert.equal(fs.splitExact(t.bills.utilities, Array(t.splitCount).fill(1))
    .reduce((a, b) => a + b, 0), t.bills.utilities,
    'bills still sum exact over the larger household');

  const E = mk('egy', { gross: 20000 });
  fs.joinFlatshare(E, 'flatshare', 'single');
  assert.equal(fs.subletQuote(E).lock,
    'Subletting is not allowed in Shared house — a single room (flatshare) (modelled: the modelled form in Egypt bans it without the owner\'s written consent, which is not given here). Nothing is charged.');

  const G = mk('gbr');
  fs.joinFlatshare(G, 'flatshare', 'single');
  let sub = null;
  for (let i = 0; i < 12 && !sub; i++) {
    const r = fs.askSublet(G);
    if (!r.refused) sub = r;
    else advance(G, 1);
  }
  assert.ok(sub, 'sublet consent came within a year');
  const share = G.flatshare.tenancy.totalShareLocal;
  advance(G, 3);
  const paidMonths = G.journal.filter(j => j.text ===
    `The subtenant in ${G.flatshare.tenancy.homeName} returned exactly ${share} GBP, your whole share, this month (modelled).`).length;
  const missedMonths = G.journal.filter(j =>
    /The subtenant in .* did not pay this month/.test(j.text)).length;
  assert.equal(paidMonths + missedMonths, 3,
    'each sublet month either returns the exact share or is carried by you');
  assert.equal(G.flatshare.tenancy.sublet, null, 'the sublet ends after 3 months');
}

/* 10. Move-out truth and old saves. */
{
  /* From an owned home: it stands as a second home, one rent. */
  const S = mk('gbr');
  S.housing.properties = [{ id: 'own1', name: 'My flat', shape: 'apartment',
    country: 'gbr', city: 'Leeds', nativeValue: 300000, valueInPlayerMoney: 300000,
    conditionPct: 90, rentedOut: false, ownerOccupied: true }];
  S.housing.mode = 'owned'; S.housing.currentHomeId = 'own1';
  const q = fs.flatshareQuote(S, 'flatshare', 'single');
  assert.ok(q.line.includes(
    'Your owned home stays yours and its own costs stand as a second home; this share is the only rent you pay.'));
  fs.joinFlatshare(S, 'flatshare', 'single');
  assert.equal(S.housing.mode, 'rent');
  assert.equal(S.housing.properties.length, 1, 'the owned home is still owned');
  /* Leaving by another road ends the record, no second charge. */
  S.housing.mode = 'owned'; S.housing.currentHomeId = 'own1';
  const cash = S.money.cash;
  advance(S, 1);
  assert.equal(S.flatshare.tenancy, null, 'the record ends when you live elsewhere');
  assert.equal(S.money.cash, cash, 'ending the record moves no money');

  const old = mk('egy', { gross: 20000 });
  delete old.flatshare;
  ensureExtendedState(old);
  assert.deepEqual(
    { t: old.flatshare.tenancy, p: old.flatshare.past },
    { t: null, p: [] }, 'an old save starts with no shared house invented');
  const cashOld = old.money.cash;
  fs.tickFlatshareAfterSettlement(old);
  assert.equal(old.money.cash, cashOld, 'nothing joined, nothing charged');
  const html = fs.renderFlatshareHtml(mk('gbr'), s => String(s));
  assert.ok(html.includes('Shared house and housemates'));
  assert.ok(html.includes('data-action="flatshare"'));
  assert.ok(!/\b1 months\b|\b1 weeks\b|\b1 people\b/.test(html),
    'singular counts stand');
  assert.equal(fs.renderFlatshareHtml(mk('gbr', { age: 16 }), s => String(s)), '',
    'no panel for a minor');
}
console.log('weak35-c flatshare/housemates: all assertions passed');
