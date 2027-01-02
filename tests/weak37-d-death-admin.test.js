/* Weak37 slice D: death administration and bereavement.
   Before (grep-verified on weak36 bddfc361): "burial plot",
   "headstone", "coroner", "inquest", "post-mortem" and "letters of
   administration" in zero files under src/; "death certificate" in
   one, "executor" in three. Already standing and read, not rebuilt:
   funeral wishes / prepaid plan / grave plot / bereavement leave
   (weak26-D), the player's own probate route and contest
   (weak31-D), the widowed bereavement payment (weak36-B), estate
   shares and their probate payment. All figures added are modelled
   and labelled so. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } =
  await import('../src/core/schema.js');
const da = await import('../src/systems/deathAdmin.js');
const fw = await import('../src/systems/funeralWishes.js');
const data = await import('../src/data/deathAdminData.js');

const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1985, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 40; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country; S.money.cash = opts.cash ?? 500000; S.money.savings = opts.savings ?? 0;
  S.pacing = 'monthly';
  return S;
};
const killFather = (S, opts = {}) => {
  const p = S.people[S.relations.fatherId];
  p.alive = false; p.deathYear = opts.deathYear ?? S.year;
  p.deathMonth = opts.deathMonth ?? S.month;
  p.deathCause = opts.cause === undefined ? 'heart disease, first diagnosed 3 years earlier' : opts.cause;
  p.career = { ...(p.career || {}), savingsLocal: opts.savings ?? 80000, monthlyPension: opts.pension ?? 0, monthlyIncomeNative: 0 };
  if (opts.will) p.willPlan = { draftedYear: S.year - 2, primaryHeirId: 'player', charityPct: 0 };
  return p;
};
const addDeadSpouse = (S, opts = {}) => {
  const p = { id: 'spouse_dead', role: 'spouse', alive: false, age: 62,
    firstName: 'Mona', fullName: 'Mona Haddad', residenceCountry: S.country,
    deathYear: opts.deathYear ?? S.year, deathMonth: opts.deathMonth ?? S.month,
    deathCause: opts.cause === undefined ? 'old age' : opts.cause,
    career: { savingsLocal: opts.savings ?? 20000, monthlyPension: opts.pension ?? 2000, monthlyIncomeNative: 0 } };
  S.people[p.id] = p;
  S.relations.widowedSpouseIds = [p.id];
  return p;
};
const advance = (S, months) => {
  for (let i = 0; i < months; i++) {
    S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; }
    da.tickDeathAdminMonthly(S);
  }
};
const journalHas = (S, text) => (S.journal || []).some(j => j.text === text);

/* 1. The modelled table: 18 countries, honest absences. */
{
  const keys = Object.keys(data.DEATH_ADMIN_COUNTRY);
  assert.equal(keys.length, 18, 'all 18 countries carry a death-administration rule');
  assert.equal(data.DEATH_ADMIN_COUNTRY.aus.survivor, null,
    'Australia has no survivor pension modelled; the bereavement payment is the road');
  assert.equal(data.DEATH_ADMIN_COUNTRY.sgp.survivor, null,
    'Singapore has no survivor pension modelled');
  assert.equal(data.DEATH_ADMIN_COUNTRY.sgp.plotLeaseYears, 15,
    'Singapore burial lease is 15 years, then exhumation');
  assert.equal(data.DEATH_ADMIN_COUNTRY.gbr.tellOnceFrom, 2011, 'Tell Us Once stands from 2011');
  assert.equal(data.DEATH_ADMIN_COUNTRY.egy.tellOnceFrom, null,
    'Egypt has no single notification service modelled');
  assert.match(data.DEATH_ADMIN_COUNTRY.sau.headstoneLock,
    /No headstone is raised here \(modelled\): the grave is left unmarked/);
  assert.match(data.DEATH_ADMIN_COUNTRY.egy.ashesLock,
    /cremation is not offered for residents \(modelled\)/);
  for (const [id, r] of Object.entries(data.DEATH_ADMIN_COUNTRY)) {
    assert.equal(r.basis, 'modelled', `${id}: the rule is labelled modelled`);
    assert.ok(r.grantWill && r.grantNoWill, `${id}: both grant roads are named`);
    assert.ok(r.referralName, `${id}: the referral authority is named`);
  }
}

/* 2. Referral only where the cause makes it real; the funeral
      cannot precede the release; registration waits too. */
{
  const S = mk('gbr');
  const p = killFather(S, { cause: 'an accident' });
  const cash0 = S.money.cash;
  const opened = da.openDeathCase(S, p.id);
  assert.equal(opened.ok, true);
  assert.equal(S.money.cash, cash0, 'opening the administration is free');
  assert.match(opened.msg,
    /Because the death followed an accident, the death is referred to the coroner \(modelled\) and a post-mortem examination is held, and an inquest will be opened\. The funeral cannot be held until the body is released, about a month after the death\./);
  assert.match(opened.msg,
    /recorded savings of 80,000 GBP are frozen from the death until the grant is issued; the estate settlement pays the shares then, and nothing is paid twice\./);
  assert.match(opened.msg, /No will stands recorded, so the road is letters of administration \(modelled\)\./);
  assert.equal(fw.arrangeFuneralQuote(S, p.id, 'burial').ok, false,
    'the funeral cannot precede the coroner release');
  assert.match(fw.arrangeFuneralQuote(S, p.id, 'burial').lock,
    /The funeral cannot be held yet: the coroner still holds the body for examination \(modelled\)/);
  assert.equal(da.registerDeath(S, p.id, 3).ok, false,
    'registration waits for the release in a coroner case');
  advance(S, 1);
  const q = da.registerDeathQuote(S, p.id, 3);
  const before = S.money.cash;
  const reg = da.registerDeath(S, p.id, 3);
  assert.equal(reg.ok, true);
  assert.equal(before - S.money.cash, q.fee, 'certificate copies charge exactly the quote');
  assert.match(reg.msg, /You bought 3 certified copies of the death certificate/);
  assert.equal(da.registerDeath(S, p.id, 3).ok, false, 'no second registration or charge');
  assert.equal(fw.arrangeFuneralFor(S, p.id, 'burial').ok, true,
    'after release the funeral may be held');
}
{
  /* Diagnosed illness and old age: no coroner invented, and a death
     with no case opened arranges exactly as before this slice. */
  const S = mk('gbr');
  const p = killFather(S);
  assert.equal(fw.arrangeFuneralQuote(S, p.id, 'burial').ok, true,
    'no case opened means no new lock on arranging');
  const opened = da.openDeathCase(S, p.id);
  assert.match(opened.msg,
    /The recorded cause needs no referral: the attending doctor certifies the death, and no coroner is involved \(modelled\)\./);
  const S2 = mk('fra');
  const p2 = killFather(S2, { cause: null });
  assert.match(da.openDeathCase(S2, p2.id).msg,
    /Because no cause of death is recorded, the death is referred to the public prosecutor \(procureur\) and forensic doctor \(modelled\)/);
}

/* 3. Tell-us-once where the era has it, by hand where it does not. */
{
  const S = mk('gbr', { year: 2005 });
  const p = killFather(S);
  da.openDeathCase(S, p.id); da.registerDeath(S, p.id, 1);
  assert.match(da.notifyOffices(S, p.id).msg,
    /No single notification service stands in the United Kingdom in 2005 \(modelled; one arrives around 2011\), so you told each office yourself: the tax office, the pension office, the bank, the electoral roll, the driving licence office, the passport office\./);
  const S2 = mk('gbr');
  const p2 = killFather(S2);
  da.openDeathCase(S2, p2.id); da.registerDeath(S2, p2.id, 1);
  assert.match(da.notifyOffices(S2, p2.id).msg,
    /One notification through Tell Us Once \(modelled, standing here since 2011\) told the tax office/);
  assert.equal(da.notifyOffices(S2, p2.id).ok, false, 'the offices are not told twice');
}

/* 4. Letters without a will, probate with one; executor fee exact;
      grant issues on the tick and unfreezes by name only. */
{
  const S = mk('gbr');
  const p = killFather(S, { savings: 80000 });
  da.openDeathCase(S, p.id); da.registerDeath(S, p.id, 3);
  const q = da.grantQuote(S, p.id, 'professional');
  assert.equal(q.grantName, 'letters of administration');
  assert.equal(q.executorFee, 1200, 'professional executor is 1.5% of the recorded 80,000');
  const before = S.money.cash;
  const applied = da.applyForGrant(S, p.id, 'professional');
  assert.equal(applied.ok, true);
  assert.equal(before - S.money.cash, q.total, 'grant plus executor charges exactly the quote, once');
  assert.match(applied.msg, /The executor's duties are to gather the assets and the debts into one list;/);
  assert.equal(da.applyForGrant(S, p.id, 'family').ok, false, 'no second grant application');
  advance(S, q.waitMonths);
  const c = S.deathAdmin.cases[p.id];
  assert.ok(c.grant.issuedAbs, 'the grant issued after its modelled wait');
  assert.ok((S.journal || []).some(j => /Letters of administration issued for .*'s estate \(modelled\)\. The frozen recorded savings of 80,000 GBP are released to the estate settlement/.test(j.text)),
    'unfreezing is named, and the shares stay with the estate settlement');
  assert.equal(c.feesPaidTotal, c.certFeePaid + q.total,
    'every fee is in the case total exactly once');
}
{
  const S = mk('gbr');
  const p = killFather(S, { will: true });
  assert.match(da.openDeathCase(S, p.id).msg,
    /A will stands recorded, so the road is the grant of probate \(modelled\)\./);
  const S2 = mk('egy');
  const p2 = killFather(S2);
  da.openDeathCase(S2, p2.id); da.registerDeath(S2, p2.id, 1);
  assert.match(da.grantQuote(S2, p2.id, 'professional').lock,
    /A professional executor is not modelled in Egypt: the family administers the estate/);
  const qf = da.grantQuote(S2, p2.id, 'family');
  assert.equal(qf.executorFee, 0, 'the family executor charges no fee');
}

/* 5. Headstone settling, upkeep, ashes, plot lease, exhumation. */
{
  const S = mk('deu');
  const p = killFather(S);
  da.openDeathCase(S, p.id); da.registerDeath(S, p.id, 1);
  fw.arrangeFuneralFor(S, p.id, 'burial');
  assert.match(da.headstoneQuote(S, p.id).lock,
    /The ground must settle before a stone is set \(modelled, about 6 months after the burial\)/);
  assert.match(da.plotRenewalQuote(S, p.id).lock,
    /The plot lease runs to 2050 \(modelled 25 years\)\. Renewal opens in its last year/);
  advance(S, 6); /* December 2025 */
  const q = da.headstoneQuote(S, p.id, 'standard');
  const before = S.money.cash;
  assert.equal(da.buyHeadstone(S, p.id, 'standard').ok, true);
  assert.equal(before - S.money.cash, q.price, 'the headstone charges exactly its quote');
  assert.equal(da.buyHeadstone(S, p.id, 'simple').ok, false, 'no second headstone');
  const cashDec = S.money.cash;
  advance(S, 12); /* December 2026: one upkeep charge */
  assert.equal(cashDec - S.money.cash, q.upkeepYearly,
    'headstone upkeep is charged once in the December tick, at the quoted yearly figure');
}
{
  const S = mk('sau');
  const p = killFather(S);
  da.openDeathCase(S, p.id); da.registerDeath(S, p.id, 1);
  fw.arrangeFuneralFor(S, p.id, 'burial');
  advance(S, 7);
  assert.match(da.headstoneQuote(S, p.id).lock, /the grave is left unmarked/);
  assert.match(da.ashesQuote(S, p.id, 'urn').lock, /cremation is not offered for residents/);
}
{
  const S = mk('gbr');
  const p = killFather(S);
  da.openDeathCase(S, p.id); da.registerDeath(S, p.id, 1);
  fw.arrangeFuneralFor(S, p.id, 'cremation');
  const q = da.ashesQuote(S, p.id, 'garden');
  const before = S.money.cash;
  const placed = da.placeAshes(S, p.id, 'garden');
  assert.equal(placed.ok, true);
  assert.equal(before - S.money.cash, q.fee, 'ashes placement charges exactly its quote');
  assert.match(placed.msg, /ashes rest as you chose: scatter in the memorial garden/);
  assert.equal(da.placeAshes(S, p.id, 'urn').ok, false, 'ashes are not placed twice');
}
{
  /* Lease expiry and renewal, Singapore's 15-year term. */
  const S = mk('sgp');
  const p = killFather(S);
  da.openDeathCase(S, p.id); da.registerDeath(S, p.id, 1);
  fw.arrangeFuneralFor(S, p.id, 'burial');
  S.year = 2039; S.month = 6; /* last year of the lease */
  const q = da.plotRenewalQuote(S, p.id);
  assert.equal(q.ok, true, 'renewal opens in the last lease year');
  const before = S.money.cash;
  assert.equal(da.renewPlot(S, p.id).ok, true);
  assert.equal(before - S.money.cash, q.fee, 'renewal charges exactly its quote');
  assert.equal(S.deathAdmin.cases[p.id].plotLease.expiresYear, 2055,
    'renewal extends the lease by its full term');
  const S2 = mk('sgp');
  const p2 = killFather(S2);
  da.openDeathCase(S2, p2.id); da.registerDeath(S2, p2.id, 1);
  fw.arrangeFuneralFor(S2, p2.id, 'burial');
  S2.year = 2041; S2.month = 1;
  da.tickDeathAdminMonthly(S2);
  assert.ok((S2.journal || []).some(j => /The grave plot lease for .* ended in 2040 without renewal \(modelled 15 years term\)\. The cemetery may now reuse the grave/.test(j.text)),
    'an unrenewed lease expiry is named once, with grave reuse');
}
{
  /* Exhumation: licence locks first, then exact charge. */
  const S = mk('gbr');
  const p = killFather(S);
  da.openDeathCase(S, p.id); da.registerDeath(S, p.id, 1);
  fw.arrangeFuneralFor(S, p.id, 'burial');
  assert.match(da.exhumationQuote(S, p.id).lock,
    /Exhumation needs a licence and the authority of the grant \(modelled\)/);
  da.applyForGrant(S, p.id, 'family');
  advance(S, 13);
  const q = da.exhumationQuote(S, p.id);
  assert.equal(q.ok, true);
  const before = S.money.cash;
  assert.equal(da.exhume(S, p.id).ok, true);
  assert.equal(before - S.money.cash, q.fee, 'exhumation charges exactly its quote');
  assert.equal(da.exhume(S, p.id).ok, false, 'exhumation is not done twice');
}

/* 6. Funeral-cost help: era, means, cap, once. */
{
  const S = mk('gbr', { cash: 4000 });
  const p = killFather(S);
  da.openDeathCase(S, p.id); da.registerDeath(S, p.id, 1);
  const arr = fw.arrangeFuneralFor(S, p.id, 'burial');
  assert.equal(arr.ok, true);
  const total = S.funeralWishes.arrangements[p.id].totalLocal;
  const q = da.funeralHelpQuote(S, p.id);
  assert.equal(q.ok, true);
  assert.ok(q.amount <= Math.round(total * 0.6), 'help is at most the modelled 60% share');
  const before = S.money.cash;
  assert.equal(da.claimFuneralHelp(S, p.id).ok, true);
  assert.equal(S.money.cash - before, q.amount, 'help pays exactly its quote, once');
  assert.equal(da.claimFuneralHelp(S, p.id).ok, false, 'help is not paid twice');
  const rich = mk('gbr', { cash: 500000 });
  const rp = killFather(rich);
  da.openDeathCase(rich, rp.id); da.registerDeath(rich, rp.id, 1);
  fw.arrangeFuneralFor(rich, rp.id, 'burial');
  assert.match(da.funeralHelpQuote(rich, rp.id).lock, /is means-tested \(modelled\)/);
  const egy = mk('egy', { cash: 4000 });
  const ep = killFather(egy);
  da.openDeathCase(egy, ep.id); da.registerDeath(egy, ep.id, 1);
  fw.arrangeFuneralFor(egy, ep.id, 'burial');
  assert.match(da.funeralHelpQuote(egy, ep.id).lock,
    /No funeral-cost help stands in Egypt \(modelled\)/);
}

/* 7. Survivor pension: share, wait, backdating cap, remarriage. */
{
  const S = mk('deu', { age: 58 });
  const spouse = addDeadSpouse(S, { pension: 2000, deathYear: 2023, deathMonth: 6 });
  const q = da.survivorPensionQuote(S, spouse.id);
  assert.equal(q.monthly, 1100, '55% of the recorded 2,000 pension');
  assert.equal(q.backdatedMonths, 12, 'backdating is capped at 12 months, not the 24 since the death');
  assert.equal(q.arrears, 13200, 'arrears are the capped months at the monthly share');
  assert.equal(da.claimSurvivorPension(S, spouse.id).ok, true);
  assert.equal(da.claimSurvivorPension(S, spouse.id).ok, false, 'no second claim for one death');
  advance(S, q.waitMonths);
  const sv = S.deathAdmin.survivor;
  assert.equal(sv.paidTotal, 1100 + 13200, 'first payment is one month plus the capped arrears');
  advance(S, 2);
  assert.equal(sv.paidTotal, 14300 + 2200, 'then the monthly share alone');
  const newSpouse = { id: 'spouse_new', role: 'spouse', alive: true, firstName: 'Anna', fullName: 'Anna Weber' };
  S.people[newSpouse.id] = newSpouse;
  S.relations.spouseIds = [newSpouse.id];
  advance(S, 1);
  assert.ok(sv.stoppedAbs, 'the survivor pension stops on remarriage');
  const paidAtStop = sv.paidTotal;
  advance(S, 2);
  assert.equal(sv.paidTotal, paidAtStop, 'nothing is paid after the stop, nothing taken back');
}
{
  const young = mk('usa', { age: 45 });
  const sp = addDeadSpouse(young, { pension: 3000 });
  assert.match(da.survivorPensionQuote(young, sp.id).lock,
    /The survivor benefit is paid from age 60 here \(modelled\)\. You are 45/);
  const aus = mk('aus', { age: 65 });
  const asp = addDeadSpouse(aus, { pension: 3000 });
  assert.match(da.survivorPensionQuote(aus, asp.id).lock,
    /No survivor pension stands in Australia \(modelled\): the bereavement payment is the road here/);
  const none = mk('deu', { age: 58 });
  const nsp = addDeadSpouse(none, { pension: 0 });
  assert.match(da.survivorPensionQuote(none, nsp.id).lock,
    /none stands recorded, so there is no figure to take a share of and none is invented/);
}

/* 8. Anniversary bounded and once; remembrance once a year;
      prepaid plan transfer residual. */
{
  const S = mk('gbr');
  const p = killFather(S, { deathYear: 2024, deathMonth: 6 });
  const happy0 = S.player.vitals.happiness;
  da.tickDeathAdminMonthly(S);
  assert.ok((S.journal || []).some(j => j.text ===
    `1 year since ${p.fullName}, your father, died. The day is quieter than the others, and the family marks it in its own way.`),
    'the anniversary line is exact and singular');
  assert.equal(S.player.vitals.happiness, happy0 - 2, 'the anniversary move is bounded');
  const lines = (S.journal || []).length;
  da.tickDeathAdminMonthly(S);
  assert.equal((S.journal || []).length, lines, 'the anniversary is marked once a year, no spam');
  const q = da.remembranceQuote(S, p.id);
  const before = S.money.cash;
  assert.equal(da.rememberKin(S, p.id).ok, true);
  assert.equal(before - S.money.cash, q.fee, 'remembrance charges exactly its quote');
  assert.equal(da.rememberKin(S, p.id).ok, false, 'remembrance is once a year');
}
{
  const S = mk('gbr');
  fw.recordFuneralWish(S, 'burial', 'standard');
  assert.equal(fw.buyPrepaidFuneralPlan(S, 'burial', 'standard', 36).ok, true);
  assert.match(da.planTransferQuote(S).lock, /already stands in the United Kingdom/);
  S.country = 'deu';
  const q = da.planTransferQuote(S);
  assert.equal(q.ok, true);
  const before = S.money.cash;
  assert.equal(da.transferPrepaidPlan(S).ok, true);
  assert.equal(before - S.money.cash, q.fee, 'plan transfer charges exactly its quote');
  assert.equal(S.funeralWishes.plan.country, 'deu', 'the plan now stands where the player lives');
}

/* 9. Own grave plot carries its lease term; old saves heal. */
{
  const S = mk('deu');
  const bought = fw.buyGravePlot(S, false);
  assert.equal(bought.ok, true);
  assert.equal(S.funeralWishes.gravePlot.leaseYears, 25, 'the German plot lease is 25 years');
  assert.match(bought.msg, /The plot is leased for 25 years, to 2050 \(modelled\)/);
}
{
  const S = mk('gbr');
  const p = killFather(S);
  delete S.deathAdmin;
  ensureExtendedState(S);
  assert.deepEqual(S.deathAdmin, { cases: {}, survivor: null, remembrance: {}, anniversarySeen: {} },
    'an old save loads with an empty administration record, nothing invented');
  S.deathAdmin = 'broken';
  ensureExtendedState(S);
  assert.deepEqual(S.deathAdmin.cases, {}, 'a malformed record heals to empty');
  S.deathAdmin.cases[p.id] = 'broken';
  ensureExtendedState(S);
  assert.equal(S.deathAdmin.cases[p.id], undefined, 'a malformed case is dropped, never charged');
  const html = da.renderDeathAdminHtml(S);
  assert.match(html, /data-panel="fin-death-admin"/);
  assert.match(html, /Every figure is modelled, quoted before it is charged, and charged once/);
  assert.match(html, /Open the administration · free/);
}

/* 10. Conservation across the whole chain in one life. */
{
  const S = mk('gbr', { cash: 100000 });
  const p = killFather(S, { savings: 50000 });
  const cash0 = S.money.cash;
  da.openDeathCase(S, p.id);
  da.registerDeath(S, p.id, 5);
  da.notifyOffices(S, p.id);
  fw.arrangeFuneralFor(S, p.id, 'burial');
  da.applyForGrant(S, p.id, 'family');
  advance(S, 10);
  da.buyHeadstone(S, p.id, 'simple');
  const c = S.deathAdmin.cases[p.id];
  const funeralTotal = S.funeralWishes.arrangements[p.id].totalLocal;
  assert.equal(cash0 - S.money.cash, c.feesPaidTotal + funeralTotal,
    'cash out equals the case fees plus the funeral, each once, nothing else');
}

console.log('weak37-d death administration: all assertions passed');
