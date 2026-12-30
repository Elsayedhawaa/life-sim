/* Weak31-B: care funding & capacity.
   Before (base weak30 d0c826c2): care had a price and a claimed state
   share / LTC policy (weak27-D), and an advance directive + organ
   donor record (weak26-D) that no hospital scene read. No means test
   with capital limits/tariff/disregards, no deferred payment charge,
   no deprivation lookback, no family top-up, no full-funding
   assessment, no attorney/guardian/appointee, capacity loss did
   nothing. Now one owner (systems/careFunding.js) layered over the
   one monthly care charge, so quote = charge and the state never
   pays twice. All figures modelled and labelled.
   Run: node tests/weak31-b-care-funding.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const CF = await import('../src/systems/careFunding.js');
const PH = await import('../src/systems/preventiveHealth.js');
const FW = await import('../src/systems/funeralWishes.js');
const { tickOldAgeCareMonthly, sellOwnedProperty } = await import('../src/systems/completeLifeSystems.js');
const { buildCriticalAdmissionScene } = await import('../src/systems/healthDirectorEngine.js');
const { buildPlayerEstateRecord } = await import('../src/systems/companyEstate.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country = 'gbr', age = 78, year = 2025) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = 6; S.country = country;
  S.money.cash = 10000; S.money.savings = 0; S.career.monthlyPension = 0;
  S.housing.mode = 'rent'; S.housing.monthlyRent = 0; S.housing.properties = [];
  S.medical.conditions = [];
  return S;
};
const careHome = (S, monthly = 2000, sinceYear = 2025, sinceMonth = 6) => {
  S.oldAgeCare = { kind: 'care_home', monthly, priceYear: S.year, sinceYear, sinceMonth };
};
const addHome = (S, val = 300000) => {
  S.housing.properties = [{ id: 'h1', name: 'Maple House', country: S.country, valueInPlayerMoney: val, nativeValue: val }];
  S.housing.currentHomeId = 'h1';
};
const kin = (S, id, o = {}) => {
  const p = S.people[id];
  p.alive = true; p.age = o.age ?? 45; p.residenceCountry = o.country ?? S.country;
  p.career = { ...p.career, savingsLocal: o.savings ?? 50000, monthlyIncomeNative: 3000 };
  if (o.health != null) p.vitals.health = o.health;
  return p;
};
const child = (S, o) => {
  if (!S.relations.childIds.length) {
    const base = S.people[S.relations.motherId];
    S.people.kid1 = { ...base, id: 'kid1', firstName: 'Nora', fullName: 'Nora Example', role: 'daughter', vitals: { ...base.vitals }, career: { ...base.career }, rel: { ...base.rel } };
    S.relations.childIds = ['kid1'];
  }
  return kin(S, S.relations.childIds[0], o);
};
const nextMonth = S => { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } };
const journalHas = (S, text) => S.journal.some(e => e.text === text);

/* 1. Rules for all 18 countries, era-priced limits. */
{
  assert.equal(COUNTRY_IDS.length, 18);
  for (const id of COUNTRY_IDS) {
    const r = CF.CARE_FUNDING_RULES[id];
    assert.ok(r && r.upper > r.lower && r.lookback >= 3, `${id} has modelled care-funding rules`);
    const S = mk(id, 78, 2025);
    const lim = CF.capitalLimits(S);
    assert.ok(lim.upper > lim.lower && lim.lower > 0, `${id} limits price in local money`);
  }
  assert.deepEqual(CF.capitalLimits(mk('gbr')), { upper: 20580, lower: 12690 }, 'GBR 2025 modelled limits measured');
  const old = mk('gbr', 78, 1970);
  assert.ok(CF.capitalLimits(old).upper < 20580, 'era pricing: 1970 limits are smaller money');
}

/* 2. Means test: state band, tariff band, self-fund; quote = charge. */
{
  const S = mk(); S.money.cash = 10000; S.career.monthlyPension = 900; careHome(S);
  const q = CF.meansTestQuote(S);
  assert.equal(q.band, 'state'); assert.equal(q.capital, 10000);
  assert.equal(q.personalAllowance, 110); assert.equal(q.incomeContribution, 790);
  assert.equal(q.stateMonthly, 1210); assert.equal(q.selfMonthly, 790);
  assert.match(q.words, /the state pays 1,210 GBP of the 2,000 GBP care price, so you pay 790 GBP a month/);
  assert.equal(CF.assessCareMeans(S).ok, true);
  const split = PH.careFundingSplit(S, 2000);
  assert.equal(split.state, 1210); assert.equal(split.youPay, 790);
  assert.equal(split.words, 'Of the 2,000 GBP care price, the state pays 1,210 GBP on the means test; you pay 790 GBP a month from cash (modelled).');
  const cashBefore = S.money.cash;
  tickOldAgeCareMonthly(S);
  assert.equal(cashBefore - S.money.cash, 790, 'monthly charge is the quoted self share, exact');
  /* Tariff band: capital between the limits. */
  const T = mk(); T.money.cash = 16000; careHome(T);
  const tq = CF.meansTestQuote(T);
  assert.equal(tq.band, 'tariff');
  assert.equal(tq.tariffMonthly, Math.round((16000 - 12690) * 0.01), 'tariff income from capital above the lower limit');
  assert.equal(tq.stateMonthly, 2000 - tq.tariffMonthly);
  assert.match(tq.words, /Tariff income of 33 GBP a month is assumed from that capital/);
  /* Self-fund above the upper limit. */
  const R = mk(); R.money.cash = 500000; careHome(R, 2000, 2024, 1);
  const rq = CF.meansTestQuote(R);
  assert.equal(rq.band, 'self'); assert.equal(rq.stateMonthly, 0); assert.equal(rq.selfMonthly, 2000);
  assert.match(rq.words, /you self-fund: the state pays 0 GBP and you pay the whole 2,000 GBP a month/);
  /* Era gate: no assessed funding before the scheme year. */
  const E = mk('deu', 78, 1950); careHome(E);
  assert.match(CF.meansTestQuote(E).lock, /Not in 1950: assessed state care funding reaches ordinary families here from 1961 \(modelled\)/);
  /* Means replaces the claimed scheme share: never both. */
  const D = mk(); D.money.cash = 500000; careHome(D, 2000, 2024, 1);
  PH.ensurePrevention(D).careSupport = { share: 0.7, name: 'local-authority care funding' };
  assert.equal(PH.careFundingSplit(D, 2000).state, 1400, 'claimed share before assessment');
  assert.equal(CF.assessCareMeans(D).ok, true);
  assert.equal(PH.careFundingSplit(D, 2000).state, 0, 'self-fund assessment replaces the claimed share, no double state pay');
}

/* 3. Home disregards: spouse/dependant, home care, 12 weeks, counted. */
{
  const S = mk(); S.money.cash = 5000; addHome(S); careHome(S); /* care starts now */
  let a = CF.capitalAssessment(S);
  assert.equal(a.homeCounted, 0, '12-week disregard at care-home start');
  assert.match(a.homeReason, /not counted for the first 12 weeks in the care home, until September 2025 \(modelled disregard\)/);
  assert.equal(CF.assessCareMeans(S).ok, true);
  nextMonth(S); nextMonth(S); nextMonth(S); /* September: disregard ends */
  CF.tickCareFundingMonthly(S);
  assert.equal(S.careFunding.means.homeCounted, 300000, 'home joins capital after 12 weeks, restruck');
  assert.equal(S.careFunding.means.band, 'self');
  assert.ok(S.journal.some(e => /The first 12 weeks in the care home have passed, so your home now counts as capital \(modelled\)/.test(e.text)));
  /* Dependant still living there disregards it for good. */
  const D = mk(); D.money.cash = 5000; addHome(D); careHome(D, 2000, 2024, 1);
  child(D, { age: 10 });
  a = CF.capitalAssessment(D);
  assert.equal(a.homeCounted, 0);
  assert.match(a.homeReason, /not counted because your dependant .* still lives there \(modelled disregard\)/);
  /* Home care: home never counted. */
  const H = mk(); H.money.cash = 5000; addHome(H);
  H.oldAgeCare = { kind: 'home_carer', monthly: 1000, priceYear: 2025, sinceYear: 2024, sinceMonth: 1 };
  assert.equal(CF.capitalAssessment(H).homeCounted, 0);
  assert.match(CF.capitalAssessment(H).homeReason, /not counted while care comes to you at home \(modelled\)/);
}

/* 4. Asset deprivation: gifts inside the lookback still count. */
{
  const S = mk(); S.money.cash = 5000; careHome(S, 2000, 2024, 1);
  const kid = child(S);
  S.money.giftsGiven = [{ personId: kid.id, amount: 20000, year: 2023, month: 6, country: 'gbr' }];
  const q = CF.meansTestQuote(S);
  assert.equal(q.deprivation.total, 20000);
  assert.equal(q.capital, 25000);
  assert.equal(q.band, 'self', 'gifted capital still counts, so the test is not passed by giving');
  assert.match(q.words, /20,000 GBP you gave away inside the last 5 years still counts as your capital \(modelled deprivation rule\): giving money or a home away to pass the test does not work/);
  S.money.giftsGiven = [{ personId: kid.id, amount: 20000, year: 2018, month: 6, country: 'gbr' }];
  assert.equal(CF.deprivationCapital(S).total, 0, 'outside the lookback it no longer counts');
  CF.noteHomeGift(S, { id: 'old', valueInPlayerMoney: 150000 }, kid.id);
  assert.equal(CF.deprivationCapital(S).total, 150000, 'a gifted home inside the lookback counts too');
}

/* 5. Deferred payment: accrual, interest, equity floor, sale, estate. */
{
  const S = mk(); S.money.cash = 3000; addHome(S, 300000); careHome(S, 2000, 2024, 1);
  child(S, { age: 10 }); /* home disregarded, means state band */
  assert.equal(CF.assessCareMeans(S).ok, true);
  const dq = CF.deferredQuote(S);
  assert.equal(dq.ok, true, dq.lock);
  assert.equal(dq.equityFloor, 12690);
  assert.match(dq.words, /interest at 2\.5% a year added monthly, and is settled exactly from the sale/);
  assert.equal(CF.startDeferredPayment(S).ok, true);
  const split = PH.careFundingSplit(S, 2000);
  assert.equal(split.youPay, 0, 'deferred share is not taken from cash');
  assert.equal(split.deferred, 2000 - split.state);
  const cashBefore = S.money.cash;
  tickOldAgeCareMonthly(S);
  assert.equal(S.money.cash, cashBefore, 'no cash charge while deferred');
  assert.equal(S.careFunding.deferred.balance, split.deferred, 'accrual is the quoted deferred share, exact');
  tickOldAgeCareMonthly(S); /* same month again: no double accrual */
  assert.equal(S.careFunding.deferred.balance, split.deferred);
  nextMonth(S); CF.tickCareFundingMonthly(S);
  const interest = Math.round(split.deferred * 0.025 / 12);
  assert.equal(S.careFunding.deferred.balance, split.deferred + interest, 'monthly interest exact');
  const line = netWorthLines(S).find(l => l.id === 'careDeferred');
  assert.equal(line.value, -(split.deferred + interest), 'one negative net-worth line');
  /* Equity floor caps accrual. */
  const F = mk(); F.money.cash = 0; addHome(F, 14000); careHome(F, 2000, 2024, 1);
  assert.equal(CF.startDeferredPayment(F).ok, true);
  const fs = PH.careFundingSplit(F, 2000);
  assert.equal(fs.deferred, 14000 - 12690, 'accrual stops at the equity floor');
  assert.equal(fs.youPay, 2000 - fs.deferred);
  /* Settled exactly on sale. */
  const bal = S.careFunding.deferred.balance;
  const cash2 = S.money.cash;
  const settled = CF.settleDeferredOnSale(S, 'h1', 250000);
  assert.equal(settled.paid, bal); assert.equal(settled.left, 0);
  assert.equal(cash2 - S.money.cash, bal, 'exact balance out of the proceeds');
  assert.equal(CF.settleDeferredOnSale(S, 'h1', 250000), null, 'never settled twice');
  /* Estate: deducted once via the net-worth line, stamped. */
  const E = mk(); E.money.cash = 20000; addHome(E, 300000); careHome(E, 2000, 2024, 1);
  CF.ensureCareFunding(E).deferred = { propId: 'h1', homeName: 'Maple House', balance: 30000, interestPaid: 500, rate: 0.025, equityFloor: 12690, startedPeriod: 1, settled: null };
  const preview = buildPlayerEstateRecord(E);
  assert.equal(preview.deferredCare.due, 30000);
  const grossWith = preview.gross;
  E.gameOver = true; E.player.alive = false;
  const rec = buildPlayerEstateRecord(E);
  assert.equal(rec.gross, grossWith, 'death record is the preview figure, charge deducted once');
  assert.equal(rec.deferredCare.due, 30000);
  assert.ok(S.journal.length >= 0 && E.journal.some(e => /deferred care charge of 30,000 GBP against Maple House was deducted from your estate, once \(modelled\)/.test(e.text)));
}

/* 6. Family top-up: quote = charge from their savings, stops honestly. */
{
  const S = mk(); S.money.cash = 10000; careHome(S);
  const kid = child(S, { savings: 50000 });
  const q = CF.topUpQuote(S);
  assert.equal(q.ok, true, q.lock); assert.equal(q.monthly, 500);
  assert.match(q.words, /pays 500 GBP a month of your 2,000 GBP care price, from their own savings, charged exactly/);
  assert.equal(CF.agreeFamilyTopUp(S).ok, true);
  const split = PH.careFundingSplit(S, 2000);
  assert.equal(split.family, 500); assert.equal(split.youPay, 1500);
  const kidBefore = kid.career.savingsLocal, cashBefore = S.money.cash;
  tickOldAgeCareMonthly(S);
  assert.equal(kidBefore - kid.career.savingsLocal, 500, 'family charged exactly the quote');
  assert.equal(cashBefore - S.money.cash, 1500);
  assert.equal(S.careFunding.topUp.paidTotal, 500);
  kid.alive = false; nextMonth(S); CF.tickCareFundingMonthly(S);
  assert.equal(S.careFunding.topUp, null, 'top-up ends when the payer dies');
  assert.ok(S.journal.some(e => /family top-up from .* ended: they have died/.test(e.text)));
}

/* 7. Full funding: wait, refusal, appeal, grant pays whole price. */
{
  const S = mk(); S.money.cash = 10000; careHome(S);
  S.player.vitals.health = 60;
  assert.equal(CF.applyFullFunding(S).ok, true);
  assert.equal(S.careFunding.chc.status, 'assessing');
  nextMonth(S); CF.tickCareFundingMonthly(S);
  assert.equal(S.careFunding.chc.status, 'assessing', 'assessment wait is real');
  nextMonth(S); CF.tickCareFundingMonthly(S);
  assert.equal(S.careFunding.chc.status, 'refused', 'no severe nursing need, refused');
  assert.ok(S.journal.some(e => /Full funding was refused \(modelled\)/.test(e.text)));
  /* Need grows to borderline; appeal grants. */
  S.medical.conditions = [{ id: 'dementia', label: "Alzheimer's Disease", severity: 'severe', chronic: true, stage: 'early', sinceYear: 2025 }];
  assert.match(CF.applyFullFunding(S).msg, /appealed the full-funding refusal/);
  nextMonth(S); CF.tickCareFundingMonthly(S);
  nextMonth(S); CF.tickCareFundingMonthly(S);
  assert.equal(S.careFunding.chc.status, 'granted', 'appeal with borderline nursing need grants');
  const split = PH.careFundingSplit(S, 2000);
  assert.equal(split.state, 2000); assert.equal(split.youPay, 0); assert.equal(split.chc, true);
  assert.match(split.words, /Full funding for severe nursing need pays the whole 2,000 GBP care price \(modelled\)/);
  const cashBefore = S.money.cash;
  tickOldAgeCareMonthly(S);
  assert.equal(S.money.cash, cashBefore, 'granted full funding charges the player nothing');
  /* Severe need grants first time. */
  const V = mk(); careHome(V); V.player.vitals.health = 20;
  V.medical.conditions = [{ id: 'dementia', label: "Alzheimer's Disease", severity: 'severe', chronic: true, stage: 'advanced', sinceYear: 2018 }];
  assert.equal(CF.severeNursingNeed(V).severe, true);
  CF.applyFullFunding(V);
  nextMonth(V); CF.tickCareFundingMonthly(V);
  nextMonth(V); CF.tickCareFundingMonthly(V);
  assert.equal(V.careFunding.chc.status, 'granted');
}

/* 8. Attorney: fee exact, registration wait, capacity loss, bounds, recovery. */
{
  const S = mk('gbr', 70, 2025); S.money.cash = 20000; S.money.savings = 30000;
  const kid = child(S);
  const q = CF.lpaQuote(S);
  assert.equal(q.ok, true, q.lock);
  assert.match(q.words, /cannot sell your home or give your money away freely/);
  const cashBefore = S.money.cash;
  assert.equal(CF.makeLpa(S).ok, true);
  assert.equal(cashBefore - S.money.cash, q.fee, 'attorney fee quote = charge exact');
  assert.equal(S.careFunding.lpa.status, 'registering');
  nextMonth(S); CF.tickCareFundingMonthly(S);
  assert.equal(S.careFunding.lpa.status, 'registering', 'registration wait is real');
  nextMonth(S); CF.tickCareFundingMonthly(S);
  assert.equal(S.careFunding.lpa.status, 'registered');
  /* Dementia takes capacity; attorney pays bills bounded. */
  addHome(S); careHome(S, 2000, 2025, 1);
  S.money.cash = 100;
  S.medical.conditions = [{ id: 'dementia', label: "Alzheimer's Disease", severity: 'severe', chronic: true, stage: 'moderate', sinceYear: 2021 }];
  assert.equal(CF.capacityState(S).lost, true);
  assert.equal(CF.revokeLpa(S).ok, false, 'cannot revoke while capacity is lost');
  const savBefore = S.money.savings;
  nextMonth(S); CF.tickCareFundingMonthly(S);
  assert.ok(S.money.savings < savBefore && S.money.cash > 100, 'attorney moved savings to cash for bills');
  assert.ok(S.journal.some(e => /moved .* from your savings to cash to pay your care and bills, inside the modelled monthly bound/.test(e.text)));
  /* Bounds: home sale gate + gift cap + court approval. */
  assert.match(CF.attorneyHomeSaleGate(S, 'h1'), /an attorney cannot sell your home without court approval \(modelled\)/);
  assert.equal(sellOwnedProperty(S, 'h1').ok, false, 'sale door reads the gate');
  assert.equal(CF.attorneyGiftQuote(S, 100000).ok, false);
  assert.match(CF.attorneyGiftQuote(S, 100000).lock, /cannot give your money away freely: gifts are capped at/);
  const cq = CF.courtSaleQuote(S);
  assert.equal(cq.ok, true, cq.lock);
  const cash3 = S.money.cash + S.money.savings;
  assert.equal(CF.applyCourtSaleApproval(S).ok, true);
  assert.equal(cash3 - (S.money.cash + S.money.savings), cq.fee, 'court fee exact');
  nextMonth(S); CF.tickCareFundingMonthly(S);
  nextMonth(S); CF.tickCareFundingMonthly(S);
  assert.equal(CF.attorneyHomeSaleGate(S, 'h1'), null, 'court approval opens the sale');
  /* Recovery restores control. */
  S.medical.conditions = []; S.player.vitals.health = 80;
  nextMonth(S); CF.tickCareFundingMonthly(S);
  assert.equal(S.careFunding.capacity.lost, false);
  assert.ok(S.journal.some(e => /Capacity is back: you manage your money and decisions yourself again/.test(e.text)));
  assert.equal(CF.revokeLpa(S).ok, true, 'revoke open again with capacity');
}

/* 9. Guardianship + appointee when no attorney stands ready. */
{
  const S = mk('gbr', 80, 2025); S.money.cash = 20000;
  const kid = child(S);
  assert.equal(CF.nameAppointee(S).ok, true);
  assert.equal(S.careFunding.appointee.name, kid.fullName || kid.firstName);
  S.medical.conditions = [{ id: 'dementia', label: "Alzheimer's Disease", severity: 'severe', chronic: true, stage: 'advanced', sinceYear: 2018 }];
  assert.match(CF.lpaQuote(S).lock, /must be made while you still have capacity/);
  const gq = CF.guardianshipQuote(S);
  assert.equal(gq.ok, true, gq.lock);
  const cashBefore = S.money.cash;
  assert.equal(CF.applyGuardianship(S).ok, true);
  assert.equal(cashBefore - S.money.cash, gq.fee, 'guardianship fee exact');
  for (let i = 0; i < 3; i++) { nextMonth(S); CF.tickCareFundingMonthly(S); }
  assert.equal(S.careFunding.guardian.status, 'appointed');
  assert.equal(CF.attorneyOf(S).kind, 'guardian');
  assert.ok(S.journal.some(e => /receives your pension and benefits as appointee/.test(e.text)));
  assert.equal(CF.removeAppointee(S).ok, false, 'appointee locked while capacity is lost');
}

/* 10. Advance directive + organ donor read in the hospital scene. */
{
  const S = mk('gbr', 70, 2025); S.money.cash = 20000;
  child(S);
  assert.equal(FW.recordAdvanceDirective(S, 'comfort').ok, true);
  assert.equal(FW.registerOrganDonor(S).ok, true);
  assert.equal(FW.tellFamilyOrganDonor(S).ok, true);
  const words = CF.hospitalWishesWords(S);
  assert.match(words, /Your advance directive is on the record and the team reads it: keep me comfortable and free of pain above all/);
  assert.match(words, /You are registered as an organ donor and your family knows/);
  const scene = buildCriticalAdmissionScene(S, { key: 'crit_w31', year: 2025 });
  assert.match(scene.text, /advance directive is on the record/);
  assert.match(scene.text, /registered as an organ donor/);
  scene.choices[0].effect(S);
  assert.ok(S.journal.some(e => /In hospital, your recorded wishes were read:/.test(e.text)), 'wishes journalled once in hospital');
  const n = S.journal.filter(e => /recorded wishes were read/.test(e.text)).length;
  CF.noteHospitalWishes(S);
  assert.equal(S.journal.filter(e => /recorded wishes were read/.test(e.text)).length, n, 'not journalled twice in a month');
}

/* 11. Panel reachable on the Medical tab; old-save repair; no slop. */
{
  const S = mk(); S.money.cash = 10000; careHome(S); child(S);
  const html = views.renderMedicalTabHtml(S);
  const text = strip(html);
  assert.match(text, /Paying for care, and who acts for you/);
  assert.match(html, /data-action="care-funding" data-kind="means"/);
  assert.match(html, /data-action="care-funding" data-kind="lpa"/);
  assert.match(text, /modelled/);
  /* Old save: no record, malformed record. */
  const O = mk(); delete O.careFunding; careHome(O);
  assert.equal(PH.careFundingSplit(O, 2000).youPay, 2000, 'old save pays as before, nothing invented');
  O.careFunding = { deferred: { balance: -50 }, chc: 'junk', topUp: { monthly: 0 } };
  const c = CF.ensureCareFunding(O);
  assert.equal(c.deferred, null); assert.equal(c.chc.status, 'none'); assert.equal(c.topUp, null);
  CF.tickCareFundingMonthly(O); /* does not throw */
  /* Monthly settlement exact across a stacked split. */
  const M = mk(); M.money.cash = 10000; M.career.monthlyPension = 900; addHome(M); careHome(M, 2000, 2024, 1);
  child(M, { age: 10, savings: 50000 });
  CF.assessCareMeans(M); CF.agreeFamilyTopUp(M);
  const split = PH.careFundingSplit(M, 2000);
  assert.equal(split.state + split.policy + split.family + split.deferred + split.youPay, 2000, 'split sums to the gross price');
  const cashBefore = M.money.cash;
  tickOldAgeCareMonthly(M);
  assert.equal(cashBefore - M.money.cash, split.youPay, 'stacked settlement exact');
}

console.log('weak31-b care funding: means/tariff/disregards/deprivation, deferred+interest+floor+sale+estate, top-up, full funding appeal, attorney/guardian/appointee bounds, hospital wishes, panel, old-save repair — all pass');
