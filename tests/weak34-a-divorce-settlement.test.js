/* Weak34 slice A: divorce financial settlement depth — pension
   sharing vs offsetting vs attachment, spousal maintenance,
   consent order and clean break, cohabitant separation. Before
   (base weak33 2f050913): "pension sharing", "consent order",
   "maintenance order" and "offsetting" in zero files under src/;
   pension growth split silently in every country and era; no
   spousal maintenance; claims neither recorded nor closed.
   All figures modelled and labelled. Conservation exact in every
   pension route, quote = charge for fees, maintenance and
   capitalisation, and no divorce-remarry loop prints money:
   only growth since the marriage baseline is divisible and a
   short marriage earns little or no maintenance. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, createPerson, newCoupleRecord, syncCoupleToLegacy } =
  await import('../src/core/schema.js');
const ds = await import('../src/systems/divorceSettlement.js');
const { recordMarriageAssets, settleGameDivorce, settleChildSupportMonth, divorceBuyoutRequired } =
  await import('../src/systems/divorceModel.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { renderFinanceTabHtml } = await import('../src/ui/views.js');
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ');
const journalHas = (S, text) => (S.journal || []).some(j => String(j.text || j) === text);

const mk = (country, opts = {}) => {
  const year = opts.year ?? 2025;
  const S = createNewLifeState({ country, birthYear: year - 45, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.country = country; S.player.age = 45;
  S.money.cash = opts.cash ?? 200000; S.money.savings = 0;
  const wife = createPerson(S, { gender: 'f', age: opts.wifeAge ?? 43, role: 'spouse',
    nationality: country, residenceCountry: country });
  wife.firstName = 'Maya'; wife.fullName = 'Maya Test';
  wife.career = { monthlyIncomeNative: opts.wifeIncome ?? 1000, savingsLocal: opts.wifeSavings ?? 0 };
  S.people[wife.id] = wife;
  const c = newCoupleRecord(S, 'player', wife.id, { stage: 'married', country });
  const years = opts.marriageYears ?? 15;
  c.stageSince = { year: year - years, month: 6 };
  c.stageHistory = [{ stage: 'married', year: year - years, month: 6 }];
  S.marriage.couples.push(c); syncCoupleToLegacy(S, c);
  S.career.job = { monthlyGross: opts.income ?? 6000, title: 'Manager' };
  S.career.market = { pension: { pot: opts.pot ?? 120000 } };
  recordMarriageAssets(S, c);
  c.assetBaseline.pensionPot = opts.baselinePot ?? 20000;
  c.assetBaseline.liquid = S.money.cash;
  if (opts.childAge != null) {
    const kid = createPerson(S, { gender: 'f', age: opts.childAge, role: 'child',
      nationality: country, residenceCountry: country });
    kid.firstName = 'Lina'; kid.parentIds = ['player', wife.id];
    S.people[kid.id] = kid; S.relations.childIds.push(kid.id);
  }
  return { S, wife, c };
};

/* 1. The table covers exactly the 18 countries, era gates are
      real, and no-sharing countries are honest. */
{
  assert.deepEqual(Object.keys(ds.DIVORCE_SETTLEMENT_RULES).sort(), [...COUNTRY_IDS].sort(),
    'the modelled table covers the 18 countries and no others');
  assert.deepEqual(ds.pensionModesFor('egy', 2025), [], 'Egypt has no pension route');
  assert.deepEqual(ds.pensionModesFor('sau', 2025), [], 'Saudi Arabia has no pension route');
  assert.deepEqual(ds.pensionModesFor('uae', 2025), [], 'UAE has no pension route');
  assert.deepEqual(ds.pensionModesFor('gbr', 1999), ['offsetting', 'attachment'],
    'UK sharing does not exist before 2000');
  assert.deepEqual(ds.pensionModesFor('gbr', 2000), ['sharing', 'offsetting', 'attachment'],
    'UK sharing starts in 2000');
  assert.deepEqual(ds.pensionModesFor('usa', 1983), ['offsetting', 'attachment'],
    'US sharing does not exist before the 1984 QDRO era');
  assert.deepEqual(ds.pensionModesFor('deu', 1976), ['offsetting'],
    'German pension equalisation does not exist before 1977');
  assert.deepEqual(ds.pensionModesFor('aus', 2001), ['offsetting', 'attachment'],
    'Australian super splitting does not exist before 2002');
  assert.deepEqual(ds.pensionModesFor('jpn', 2006), ['offsetting'],
    'Japanese pension splitting does not exist before 2007');
  assert.deepEqual(ds.pensionModesFor('fra', 2025), ['offsetting'],
    'France offsets, never shares');
  const e = mk('egy');
  assert.equal(ds.pensionSettlementQuote(e.S, e.wife, e.c, { pensionMode: 'sharing' }).words,
    'Pension sharing is not available in Egypt in 2025 (modelled), so no pension route was applied. There is no pension sharing on divorce here: the state pension is personal and a private pot stays with its owner, so the deferred mahr written in the contract is the financial protection instead (modelled). Your recorded pension pot of 120,000 EGP is not divided.',
    'the Egyptian no-sharing truth is whole, deferred mahr instead');
  assert.equal(ds.maintenanceQuote(e.S, e.wife, { marriageMonths: 180 }).words,
    "Maintenance after divorce is the iddah period and any mut'a the court sets, beside the deferred mahr; there is no open-ended monthly spousal maintenance order (modelled). The deferred mahr and iddah maintenance are settled once at the divorce itself, so no monthly maintenance order is added on top of them.",
    'the Egyptian maintenance truth is whole, paid once not doubled');
  const g90 = mk('gbr', { year: 1990 });
  assert.equal(ds.pensionSettlementQuote(g90.S, g90.wife, g90.c, { pensionMode: 'sharing' }).words,
    'Pension sharing is not available in the United Kingdom in 1990 (modelled; sharing starts in 2000), so offsetting was applied instead. Pension offsetting (modelled): you keep the whole pension pot of 120,000 GBP, and Maya receives 50,000 GBP of extra capital instead, exactly half the 100,000 GBP the pot grew during the marriage.',
    'the era gate refusal is whole and falls back honestly');
}

/* 2. Pension routes: exact conservation in each shape. */
{
  /* Sharing: pot 120,000, baseline 20,000, half the 100,000
     growth moves; cash only pays legal fees and consent fee. */
  const { S, wife, c } = mk('gbr');
  const q = ds.pensionSettlementQuote(S, wife, c, {});
  assert.equal(q.words,
    "Pension sharing (modelled): half the 100,000 GBP the pot grew during the marriage, 50,000 GBP, moves into a pension pot in Maya's own name, and your pot falls from 120,000 GBP to 70,000 GBP. Nothing is created or lost in the transfer.",
    'the sharing quote is whole');
  const cash0 = S.money.cash;
  const o = settleGameDivorce(S, wife, c, { custody: 'shared', consentOrder: true });
  assert.equal(S.career.market.pension.pot, 70000, 'sharing: player pot exact');
  assert.equal(wife.divorcePension.balance, 50000, 'sharing: ex pot exact');
  assert.equal(S.career.market.pension.pot + wife.divorcePension.balance, 120000,
    'sharing conserves the pot to the unit');
  assert.equal(o.spouseAward, 0, 'sharing adds no capital award');
  assert.equal(cash0 - S.money.cash, o.legalFees + 230,
    'cash pays legal fees plus the 230 GBP consent fee, quote = charge');
  assert.equal(o.settlement.consentFee, 230, 'consent fee recorded exact');
  assert.equal(o.settlement.claimsOpen, false, 'a consent order closes the open-claims warning');
  assert.ok(o.settlement.words.some(w => w ===
    'The agreement is recorded as a consent order for a court fee of 230 GBP (modelled), so the pension route and maintenance terms above are the settled record.'),
    'the consent order sentence is whole');

  /* Offsetting: pot untouched, ex gets exactly 50,000 capital. */
  const f = mk('gbr');
  const fo = settleGameDivorce(f.S, f.wife, f.c, { pensionMode: 'offsetting' });
  assert.equal(f.S.career.market.pension.pot, 120000, 'offsetting keeps the whole pot');
  assert.equal(fo.spouseAward, 50000, 'offsetting award is the exact pension share');
  assert.equal(f.wife.career.savingsLocal, 50000, 'offsetting capital lands exact');
  assert.equal(fo.settlement.offsetCapital, 50000, 'offsetting recorded exact');
  assert.equal(fo.settlement.claimsOpen, true, 'without a consent order claims stay open');
  assert.ok(fo.settlement.words.some(w => w ===
    'No consent order records this agreement (modelled): financial claims stay open, and either side could ask a court to revisit them later.'),
    'the open-claims warning is whole');

  const bg = mk('gbr');
  assert.equal(
    divorceBuyoutRequired(bg.S, bg.wife.id, { pensionMode: 'offsetting', consentOrder: true }) -
    divorceBuyoutRequired(bg.S, bg.wife.id, {}), 50230,
    'the buyout gate prices offsetting capital and the consent fee exact');

  /* Attachment: pot untouched now, 209 a month once in payment
     until the 50,000 is paid in full, never more. */
  const a = mk('gbr');
  const ao = settleGameDivorce(a.S, a.wife, a.c, { pensionMode: 'attachment' });
  assert.equal(a.S.career.market.pension.pot, 120000, 'attachment keeps the pot for now');
  assert.equal(ao.settlement.attachment.monthly, 209, 'attachment monthly is 50,000 over 240, rounded up');
  assert.equal(ao.settlement.attachment.remaining, 50000, 'attachment remainder exact');
  let r = ds.settleSpousalMaintenanceMonth(a.S, 100000);
  assert.equal(r.outgoing, 690, 'before retirement only maintenance leaves, no attachment');
  a.S.career.retired = true; a.S.career.monthlyPension = 3000; a.S.career.job = null;
  r = ds.settleSpousalMaintenanceMonth(a.S, 100000);
  assert.equal(ao.settlement.attachment.remaining, 49791, 'attachment pays 209 exact in payment');
  assert.equal(ao.settlement.attachment.paidTotal, 209, 'attachment paid total exact');
}

/* 3. Maintenance: needs/means quote = charge, variation both
      ways, arrears and enforcement, remarriage and death ends,
      capitalisation and clean break. */
{
  const { S, wife, c } = mk('gbr');
  const q = ds.maintenanceQuote(S, wife, { marriageMonths: 180 });
  assert.equal(q.words,
    "Spousal maintenance (modelled): You pay Maya 690 GBP a month for 84 months, ending sooner if the recipient remarries or either side dies. It is the smallest of the adult needs gap (690 GBP against needs of about 1,690 GBP), 35% of the payer's income and 40% of the income difference, on recorded incomes of 6,000 GBP and 1,000 GBP a month. Children's costs are child support's business and are not counted again here. A lump sum of 49,266 GBP would capitalise it instead (modelled, 85% of the remaining term).",
    'the maintenance quote is whole, needs and means in it');
  const o = settleGameDivorce(S, wife, c, {});
  assert.equal(o.settlement.maintenance.monthly, 690, 'maintenance recorded at the quote');
  const ex0 = wife.career.savingsLocal;
  let r = ds.settleSpousalMaintenanceMonth(S, 100000);
  assert.equal(r.outgoing, 690, 'maintenance quote = charge, exact');
  assert.equal(wife.career.savingsLocal - ex0, 690, 'maintenance lands exact');

  /* Variation down when the recipient earns more, up when the
     payer earns more: priced from recorded incomes each time. */
  wife.career.monthlyIncomeNative = 1400;
  ds.settleSpousalMaintenanceMonth(S, 100000);
  assert.equal(o.settlement.maintenance.monthly, 290, 'variation down exact: needs gap 1,690-1,400');
  assert.ok(journalHas(S,
    'Spousal maintenance varied (modelled): recorded incomes moved from 6,000 GBP and 1,000 GBP to 6,000 GBP and 1,400 GBP a month, so maintenance to Maya moves from 690 GBP to 290 GBP a month. Arrears already owed are unchanged.'),
    'the variation journal is whole');
  wife.career.monthlyIncomeNative = 0;
  ds.settleSpousalMaintenanceMonth(S, 100000);
  assert.equal(o.settlement.maintenance.monthly, 1690, 'variation up exact: the whole needs gap');

  /* Arrears stand, then enforcement adds its modelled fee. */
  const m = o.settlement.maintenance;
  m.monthly = 690; m.pricedIncomes = { player: 6000, ex: 1000 };
  wife.career.monthlyIncomeNative = 1000;
  ds.settleSpousalMaintenanceMonth(S, 0);
  ds.settleSpousalMaintenanceMonth(S, 0);
  ds.settleSpousalMaintenanceMonth(S, 0);
  assert.equal(m.arrears, 2111, 'three unpaid months: 2,070 arrears plus 41 enforcement fee');
  assert.ok(journalHas(S,
    'Spousal maintenance arrears of 2,070 GBP have stood for 3 months, so enforcement begins (modelled): a fee of 41 GBP is added to the arrears, and wages can be attached up to the modelled cap until the arrears clear.'),
    'the enforcement journal is whole, singular counts right');

  /* Capitalisation: 85% of the remaining term plus arrears. */
  const capQ = ds.capitalisationQuote(S, o.id);
  const remaining = 84 - m.monthsPaid;
  assert.equal(capQ.lump, Math.round(690 * remaining * 0.85) + 2111,
    'capitalisation priced exact from the remaining term and arrears');
  assert.equal(ds.cleanBreakQuote(S, o.id).words,
    'Monthly spousal maintenance is still running (modelled), so there is no clean break yet: capitalise it or let its term end first.',
    'no clean break while maintenance runs, said whole');
  const cash0 = S.money.cash, ex1 = wife.career.savingsLocal;
  const cap = ds.capitaliseMaintenance(S, o.id);
  assert.equal(cap.ok, true, cap.msg);
  assert.equal(cash0 - S.money.cash, capQ.lump, 'capitalisation quote = charge');
  assert.equal(wife.career.savingsLocal - ex1, capQ.lump, 'capitalisation lands exact');
  assert.equal(m.active, false, 'monthly maintenance ends for good');
  const clean = ds.applyCleanBreak(S, o.id);
  assert.equal(clean.msg,
    "Clean break with Maya (modelled): financial claims between you are closed, and neither side can claim maintenance or a further share of the other's pension or capital later. Child support remains separate.",
    'the clean break is whole and plain');
  assert.equal(o.settlement.claimsOpen, false, 'clean break closes claims');

  /* Remarriage ends it; term ends it. */
  const r2 = mk('gbr');
  const ro = settleGameDivorce(r2.S, r2.wife, r2.c, {});
  r2.wife.maritalStatus = 'married'; r2.wife.spouseIds = ['someone_else'];
  const rr = ds.settleSpousalMaintenanceMonth(r2.S, 100000);
  assert.equal(rr.outgoing, 0, 'remarriage stops maintenance that month');
  assert.equal(ro.settlement.maintenance.endReason, 'recipient_remarried', 'remarriage recorded');
  const t2 = mk('gbr');
  const to = settleGameDivorce(t2.S, t2.wife, t2.c, {});
  to.settlement.maintenance.monthsPaid = 84;
  assert.equal(ds.settleSpousalMaintenanceMonth(t2.S, 100000).outgoing, 0, 'term end stops it');
  assert.equal(to.settlement.maintenance.endReason, 'term_ended', 'term end recorded');

  /* Joint lives after a long marriage; short marriage nothing. */
  const j = mk('gbr', { marriageYears: 25, wifeAge: 55 });
  const jq = ds.maintenanceQuote(j.S, j.wife, { marriageMonths: 300 });
  assert.equal(jq.jointLives, true, 'a 25-year marriage can run for joint lives');
  assert.equal(jq.termMonths, null, 'joint lives has no fixed term');
  const s1 = mk('gbr', { marriageYears: 1 });
  assert.equal(ds.maintenanceQuote(s1.S, s1.wife, { marriageMonths: 12 }).words,
    'A marriage of 12 months with no minor children earns no spousal maintenance here (modelled): each side leaves with what the asset settlement gave them.',
    'a short marriage earns no maintenance, said whole');
  const s2 = mk('gbr', { marriageYears: 1, childAge: 5 });
  assert.equal(ds.maintenanceQuote(s2.S, s2.wife, { marriageMonths: 12, minorChildren: 1 }).monthly,
    345, 'a short marriage with a child earns half, bounded');
}

/* 4. Interactions: prenup honoured, khula waives, deferred mahr
      credited once, France capital, Egypt no double, child
      support unchanged, business shares excluded, secured
      maintenance survives the payer's death and unsecured not. */
{
  const p = mk('gbr');
  const po = settleGameDivorce(p.S, p.wife, p.c, { prenup: true });
  assert.equal(p.S.career.market.pension.pot, 120000, 'prenup keeps the pension whole');
  assert.equal(po.settlement.maintenance.monthly, 0, 'prenup: no maintenance');
  assert.ok(po.settlement.words.some(w => w ===
    'Your signed prenup is honoured (modelled): the pension pot of 120,000 GBP stays yours and no pension share is paid to Maya.'),
    'the prenup sentence is whole');

  const k = mk('egy');
  assert.equal(ds.maintenanceQuote(k.S, k.wife, { marriageMonths: 180, khula: true }).words,
    "Khula waives the wife's financial claims (modelled): no spousal maintenance follows it, and the deferred mahr is waived with it, not paid twice.",
    'khula waives maintenance and mahr together, said whole');

  const d = mk('gbr');
  const dq = ds.maintenanceQuote(d.S, d.wife, { marriageMonths: 180, deferredMahrPaid: 8400 });
  assert.equal(dq.mahrCreditMonthly, 100, 'deferred mahr credited over the term exact');
  assert.equal(dq.monthly, 590, 'maintenance reduced by the mahr credit, never doubled');

  const f = mk('fra');
  const fo = settleGameDivorce(f.S, f.wife, f.c, {});
  assert.equal(fo.settlement.maintenance.kind, 'capital', 'France prices capital, not monthly');
  assert.equal(fo.settlement.maintenance.monthly, 0, 'France: no monthly maintenance');
  assert.ok(fo.spouseAward > 50000, 'France: offsetting plus capital land in the one award');
  assert.equal(f.S.career.market.pension.pot, 120000, 'France: pension never shared');

  const e = mk('egy');
  const eo = settleGameDivorce(e.S, e.wife, e.c, { pensionMode: 'sharing' });
  assert.equal(e.S.career.market.pension.pot, 120000, 'Egypt: pension not divided even if asked');
  assert.equal(eo.settlement.maintenance.monthly, 0, 'Egypt: no monthly order on top of mahr and iddah');
  assert.equal(eo.settlement.pensionMode, 'none', 'Egypt: no pension route recorded');

  /* Child support is its own order, untouched by maintenance. */
  const ch = mk('gbr', { childAge: 8 });
  const co = settleGameDivorce(ch.S, ch.wife, ch.c, { custody: 'spouse' });
  const supportBefore = co.monthlySupport;
  assert.ok(supportBefore > 0, 'child support priced by its own table');
  const both = settleChildSupportMonth(ch.S, 100000);
  const maint = ds.settleSpousalMaintenanceMonth(ch.S, 100000);
  assert.equal(co.monthlySupport, supportBefore, 'maintenance never re-prices child support');
  assert.equal(both.outgoing, supportBefore, 'child support charge exact beside maintenance');
  assert.equal(maint.outgoing, co.settlement.maintenance.monthly,
    'maintenance charge exact beside child support, no double count');

  /* Business shares already transferred are excluded. */
  const b = mk('gbr');
  b.S.career.businesses = [{ id: 'biz1', name: 'Cafe', equityOwned: 42.5,
    divorceCoOwners: [{ personId: b.wife.id, equityPercent: 42.5 }],
    figuresCurrency: 'gbr', country: 'gbr', debtLocal: 1000,
    tech: { investorShare: 15, reserve: 5000 }, capitalInvested: 10000,
    monthlyRev: 0, monthlyCost: 0, lastPL: { net: 0 }, staff: [] }];
  const excluded = ds.excludedBusinessShareValue(b.S, b.wife.id);
  assert.ok(excluded > 0, 'transferred business shares carry a value');
  assert.equal(ds.maintenanceQuote(b.S, b.wife, { marriageMonths: 180 }).monthly, 690,
    'maintenance does not price the transferred shares again');

  /* Payer death: unsecured ends, secured pays from the estate. */
  const u = mk('gbr', { income: 500, wifeIncome: 6000, wifeSavings: 100000 });
  const uo = settleGameDivorce(u.S, u.wife, u.c, {});
  assert.equal(uo.settlement.maintenance.payer, 'spouse', 'the higher earner pays');
  u.wife.alive = false;
  assert.equal(ds.settleSpousalMaintenanceMonth(u.S, 0).incoming, 0,
    'unsecured maintenance ends at the payer death');
  assert.equal(uo.settlement.maintenance.endReason, 'payer_died', 'payer death recorded');
  const sec = mk('gbr', { income: 500, wifeIncome: 6000, wifeSavings: 100000 });
  const so = settleGameDivorce(sec.S, sec.wife, sec.c, { securedMaintenance: true });
  sec.wife.alive = false;
  const sr = ds.settleSpousalMaintenanceMonth(sec.S, 0);
  assert.equal(sr.incoming, so.settlement.maintenance.monthly,
    'secured maintenance is paid by the estate exact');
  assert.equal(so.settlement.maintenance.active, true, 'secured maintenance survives death');
}

/* 5. Consent order after the divorce, cohabitant separation,
      anti-farm remarriage baseline, old-save repair, panel. */
{
  const { S, wife, c } = mk('gbr');
  const o = settleGameDivorce(S, wife, c, {});
  const q = ds.consentOrderQuote(S, o.id);
  assert.equal(q.words,
    'Record this agreement as a consent order for a court fee of 230 GBP (modelled): the pension route and maintenance terms become the settled record. Without it, financial claims stay open and either side could ask a court to revisit them later.',
    'the consent quote is whole, warning included');
  const cash0 = S.money.cash;
  const applied = ds.applyConsentOrder(S, o.id);
  assert.equal(cash0 - S.money.cash, 230, 'consent fee quote = charge after divorce');
  assert.equal(applied.ok, true, applied.msg);
  assert.equal(ds.applyConsentOrder(S, o.id).ok, false, 'no second consent fee');
  assert.equal(S.money.cash, cash0 - 230, 'the refused second fee charges nothing');

  /* Cohabitants: no pension, no maintenance, child support yes. */
  const h = mk('gbr', { childAge: 6 });
  h.S.relations.spouseIds = []; h.S.marriage.couples = [];
  h.wife.role = 'partner'; h.wife.relationLabel = 'Live-In Partner';
  h.S.relations.partnerId = h.wife.id;
  const hq = ds.cohabitantSeparationQuote(h.S, h.wife.id);
  assert.ok(hq.words.startsWith(
    'Separating from Maya without a marriage (modelled): there is no pension sharing, no spousal maintenance and no share of each other\'s capital, because cohabitation alone creates none of those claims here.'),
    'the cohabitant no-claim truth is whole');
  assert.ok(hq.monthlySupport > 0, 'cohabitant child support still priced');
  const sep = ds.applyCohabitantSeparation(h.S, h.wife.id);
  assert.equal(sep.ok, true, sep.msg);
  assert.equal(h.S.relations.partnerId, null, 'cohabitation ended');
  assert.equal(sep.order.settlement.maintenance, null, 'no maintenance invented');
  assert.equal(sep.order.settlement.pensionMode, 'none', 'no pension route invented');
  assert.equal(sep.order.monthlySupport, hq.monthlySupport, 'child support order exact');

  /* Anti-farm: remarrying the same person starts a new baseline,
     so the already-shared pot cannot be shared again. */
  const a = mk('gbr');
  settleGameDivorce(a.S, a.wife, a.c, {});
  assert.equal(a.S.career.market.pension.pot, 70000, 'first sharing exact');
  const c2 = newCoupleRecord(a.S, 'player', a.wife.id, { stage: 'married', country: 'gbr' });
  a.S.marriage.couples.push(c2);
  recordMarriageAssets(a.S, c2);
  const q2 = ds.pensionSettlementQuote(a.S, a.wife, c2, {});
  assert.equal(q2.divisible, 0, 'no new growth, nothing to share again');
  assert.equal(q2.transfer, 0, 'the divorce-remarry loop prints no pension money');

  /* Old save: legacy order heals, no money moves, broken heals. */
  const old = mk('gbr');
  old.S.marriage.divorceOrders = [{ id: 'old1', spouseId: old.wife.id, country: 'gbr',
    childIds: [], monthlySupport: 300, arrears: 0, payer: 'player', custody: 'shared', year: 2010 }];
  const cashOld = old.S.money.cash;
  ensureExtendedState(old.S);
  assert.equal(old.S.marriage.divorceOrders[0].settlement.legacy, true, 'legacy settlement recorded');
  assert.equal(old.S.marriage.divorceOrders[0].settlement.claimsOpen, true,
    'legacy claims were never recorded closed');
  assert.equal(old.S.money.cash, cashOld, 'loading an old save moves no money');
  old.S.marriage.divorceOrders[0].settlement = 'broken';
  ensureExtendedState(old.S);
  assert.equal(old.S.marriage.divorceOrders[0].settlement.pensionMode, 'legacy',
    'a broken settlement record heals honest');

  /* The household settlement itself charges maintenance. */
  const hm = mk('gbr');
  const ho = settleGameDivorce(hm.S, hm.wife, hm.c, {});
  hm.S.month = 7;
  settleHouseholdMonth(hm.S);
  assert.equal(ho.settlement.maintenance.monthsPaid, 1,
    'the monthly settlement tick pays spousal maintenance');
  assert.equal(ho.settlement.maintenance.paidTotal, 690,
    'the settlement tick charges the quoted 690 exact');

  /* The panel is reachable where the family agreement lives. */
  const html = renderFinanceTabHtml(S, {});
  const text = strip(html);
  assert.ok(text.includes('Pension sharing (modelled)'), 'the panel prints the pension route');
  assert.ok(text.includes('Spousal maintenance now: you pay Maya 690 GBP a month'),
    'the panel prints current maintenance');
  assert.ok((html.match(/data-action="divorce-settlement"/g) || []).length >= 2,
    'settlement buttons are reachable, no handler-only actions');
}

console.log('weak34-a divorce settlement OK');
