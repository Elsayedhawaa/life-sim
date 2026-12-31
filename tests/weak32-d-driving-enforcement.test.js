/* Weak32-D: driving enforcement — licence points and totting-up,
   course instead of points, drink/drug driving, congestion and
   low-emission zones, inspection failure, write-off categories.
   Quote = charge everywhere; modelled figures labelled.
   Run: node tests/weak32-d-driving-enforcement.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const DE = await import('../src/systems/drivingEnforcement.js');
const { COUNTRY_IDS, formatMoney } = await import('../src/data/countries.js');
const { eraLocalCost } = await import('../src/data/economy.js');
const { licenceValidIn, autoInsuranceDriverFactor, monthlyAutoInsurancePremium } = await import('../src/systems/economyEngine.js');
const { obtainOrRenewDrivingLicence, drivingLicenceFee, drivingLicenceNextStep } = await import('../src/systems/completeLifeSystems.js');
const { carValueInPlayerMoney } = await import('../src/systems/carResale.js');
const views = await import('../src/ui/views.js');

const mk = (country = 'gbr', cash = 100000) => {
  const S = ensureExtendedState(createNewLifeState({ country, seed: 7 }));
  S.year = 2025; S.month = 6; S.player.age = 35; S.country = country;
  S.money.cash = cash; S.cars = [];
  S.drivingLicence = { valid: true, country, issuedYear: 2020, expiresYear: 2035 };
  S.housing.settlement = 'suburb'; S.housing.staff = [];
  delete S.drivingRecord;
  return S;
};
const addCar = (S, o = {}) => {
  const car = { id: o.id || 'car1', name: o.name || 'Test Hatch', class: o.class || 'mid',
    body: 'hatchback', country: S.country, boughtYear: o.boughtYear ?? 2022, boughtMonth: 1,
    manufYear: o.manufYear ?? 2022, condition: o.condition ?? 90,
    valueLocal: o.value ?? 10000, nativeValue: o.value ?? 10000,
    monthlyUpkeep: 100, ledger: { price: o.price ?? 20000, fuel: 0, upkeep: 0, repairs: 0, months: 12 },
    registration: { paidYear: S.year, totalPaid: 0, renewals: 0 }, ...(o.extra || {}) };
  S.cars.push(car);
  return car;
};
const journalHas = (S, sentence) => (S.journal || []).some(e => e.text === sentence);

/* 1. All 18 countries carry a profile, an offence quote, a drink
      sentence and an inspection; era gates bite. */
{
  assert.equal(COUNTRY_IDS.length, 18);
  for (const c of COUNTRY_IDS) {
    const S = mk(c);
    const q = DE.offenceQuote(S, 'speed_minor');
    assert.equal(q.ok, true, `${c} minor speeding quotable`);
    assert.ok(q.fine > 0 && q.points > 0 && q.threshold > q.points, `${c} fine/points/threshold sane`);
    assert.ok(q.sentence.endsWith(`points toward a ban if you accept it.`), `${c} sentence whole`);
    assert.ok(DE.drinkQuote(S).sentence.includes('criminal record'), `${c} drink sentence`);
    const car = addCar(S);
    assert.equal(DE.inspectionQuote(S, car).ok, true, `${c} inspection quotable in 2025`);
  }
  const uk02 = mk('gbr'); uk02.year = 2002;
  assert.equal(DE.offenceQuote(uk02, 'phone').msg,
    'Hand-held phone use at the wheel is not yet a specific offence in the United Kingdom in 2002; the modelled ban starts in 2003.');
  uk02.year = 2003;
  assert.equal(DE.offenceQuote(uk02, 'phone').points, 6, 'phone is 6 points from 2003');
  const egy50 = mk('egy'); egy50.year = 1950;
  assert.equal(DE.offenceQuote(egy50, 'no_insurance').ok, false, 'no uninsured offence before compulsory cover');
  assert.equal(DE.enforcementProfile('deu').threshold, 8, 'Flensburg bans at 8');
  assert.equal(DE.enforcementProfile('bra').threshold, 40, 'Brazil allows 40 in a year');
  assert.equal(DE.enforcementProfile('tur').threshold, 100, 'Turkey allows 100 in a year');
  assert.equal(DE.drinkLimitFor('swe', 2025), 20);
  assert.equal(DE.drinkLimitFor('sau', 2025), 0);
  assert.equal(DE.drinkLimitFor('usa', 1990), 100, 'US limit was higher before 2004 (modelled)');
  console.log('profiles: 18 countries quotable; phone/no-insurance era gates; thresholds 8/40/100 differ honestly');
}

/* 2. Quote = charge, course instead of points, once per period. */
{
  const S = mk('gbr');
  const q = DE.offenceQuote(S, 'speed_minor');
  const fine = Math.max(1, Math.round(eraLocalCost(100, 'gbr', 2025)));
  assert.equal(q.fine, fine);
  assert.equal(q.sentence,
    `Speeding, a little over the limit in the United Kingdom: a ${formatMoney(fine, 'gbr')} fine (modelled figure) and 3 points on your licence for 3 years. 3 of 12 points toward a ban if you accept it.`);
  const cash0 = S.money.cash;
  const res = DE.applyOffence(S, 'speed_minor');
  assert.equal(S.money.cash, cash0 - fine, 'charge is the quoted fine exactly');
  assert.equal(DE.activePoints(S), 3);
  assert.ok(journalHas(S, res.msg), 'journal carries the whole sentence');
  /* Course: fee exact, no points, not again inside three years. */
  const C = mk('gbr');
  const cq = DE.offenceQuote(C, 'speed_minor');
  assert.equal(cq.course.fee, Math.max(1, Math.round(eraLocalCost(90, 'gbr', 2025))));
  const cCash = C.money.cash;
  const cres = DE.applyOffence(C, 'speed_minor', { viaCourse: true });
  assert.equal(C.money.cash, cCash - cq.course.fee, 'course charge is the quoted fee exactly');
  assert.equal(DE.activePoints(C), 0, 'course means no points');
  assert.equal(cres.msg,
    `You took the speed awareness course instead: ${formatMoney(cq.course.fee, 'gbr')} and 4 hours of your time, no fine and no points (modelled). It is not offered again for 3 years.`);
  const again = DE.applyOffence(C, 'speed_minor', { viaCourse: true });
  assert.equal(again.ok, false, 'no course farm inside the period');
  assert.equal(again.msg,
    'You took the speed awareness course inside the last 3 years, so it is not offered again yet (modelled once-per-period rule).');
  C.year = 2028; C.month = 7;
  assert.equal(DE.courseEligibility(C, 'speed_minor').ok, true, 'course offered again after three years');
  const noCourse = mk('egy');
  assert.equal(DE.applyOffence(noCourse, 'speed_minor', { viaCourse: true }).ok, false,
    'no course route where none is modelled');
  console.log(`quote=charge: UK minor speeding ${fine}, 3 points; course ${cq.course.fee} instead, once per 3 years`);
}

/* 3. Totting-up ban, points expiry, licence and job consequences. */
{
  const S = mk('gbr');
  S.career.employed = true;
  S.career.job = { title: 'Delivery driver', monthlyGross: 3000, commute: { mode: 'car', minutesEach: 30 } };
  for (let i = 0; i < 3; i++) DE.applyOffence(S, 'speed_minor');
  assert.equal(DE.activePoints(S), 9);
  assert.equal(DE.licenceBanned(S), false);
  const fourth = DE.applyOffence(S, 'speed_minor');
  assert.equal(DE.licenceBanned(S), true, '12 points totts to a ban');
  assert.ok(fourth.msg.includes('That takes you to 12 points, so your licence is banned for 6 months'),
    'ban sentence whole');
  assert.ok(fourth.msg.includes('Your job as Delivery driver is gone: it needs a licence you no longer hold (totting-up ban).'),
    'driving job lost to the ban');
  assert.equal(S.career.job, null);
  assert.equal(licenceValidIn(S), false, 'banned licence is not valid');
  assert.equal(DE.activePoints(S), 0, 'the points that banned do not count toward the next ban');
  const cash0 = S.money.cash;
  const renew = obtainOrRenewDrivingLicence(S);
  assert.equal(renew.ok, false);
  assert.equal(S.money.cash, cash0, 'no renewal charge inside a ban');
  assert.ok(drivingLicenceNextStep(S).startsWith('Your licence is banned for totting up points.'));
  /* Expiry: points die after the profile years. */
  const E = mk('gbr');
  DE.applyOffence(E, 'phone');
  assert.equal(DE.activePoints(E), 6);
  E.year = 2028; E.month = 7;
  assert.equal(DE.activePoints(E), 0, 'points expire after three years');
  console.log('totting: 4x3 points = 6-month ban, driving job gone, renewal refused uncharged; points expire');
}

/* 4. Drink driving: income fine, ban, record, insurance, retest. */
{
  const S = mk('gbr');
  addCar(S);
  S.insurance.autoTier = 'compreh'; S.insurance.auto = true;
  S.career.employed = true;
  S.career.job = { title: 'Taxi driver', monthlyGross: 4000 };
  const q = DE.drinkQuote(S, 'over');
  const weekly = Math.round(4000 * 12 / 52);
  assert.equal(q.fine, Math.max(Math.round(eraLocalCost(100, 'gbr', 2025)) * 8, weekly * 4),
    'fine is four weeks of income with a modelled floor');
  assert.equal(q.banMonths, 12);
  const premBefore = monthlyAutoInsurancePremium(S);
  const cash0 = S.money.cash;
  const res = DE.applyDrinkDriving(S, 'over');
  assert.equal(S.money.cash, cash0 - q.fine, 'drink charge is the quoted fine exactly');
  assert.equal(DE.licenceBanned(S), true);
  assert.equal(S.legal.criminalRecord, true, 'conviction on the record visas read');
  assert.equal(S.career.job, null, 'taxi job gone');
  assert.ok(res.msg.includes('insurance loaded for five years'));
  assert.ok(DE.enforcementLoadingFactor(S) >= 1.8, 'drink conviction loads insurance');
  assert.ok(monthlyAutoInsurancePremium(S) > premBefore, 'premium actually rises');
  assert.ok(autoInsuranceDriverFactor(S) >= 1.8);
  /* Repeat inside ten years doubles the ban. */
  S.year = 2027;
  assert.equal(DE.drinkQuote(S, 'over').banMonths, 24, 'repeat drink ban doubles (modelled)');
  const sau = mk('sau');
  assert.ok(DE.drinkQuote(sau).sentence.startsWith(
    'The drink limit in Saudi Arabia is zero: any alcohol at the wheel is the offence.'));
  /* Germany: retest owed after the ban, fee is the retest fee. */
  const D = mk('deu');
  D.career.employed = true; D.career.job = { title: 'Accountant', monthlyGross: 5000 };
  DE.applyDrinkDriving(D, 'over');
  assert.equal(D.drivingRecord.retestRequired, true);
  D.year = 2027; /* ban served */
  assert.equal(licenceValidIn(D), false, 'retest owed means not valid yet');
  assert.equal(drivingLicenceFee(D).retest, true);
  assert.ok(drivingLicenceNextStep(D).includes('you must pass the test again before you drive'));
  let passed = false;
  for (let i = 0; i < 36 && !passed; i++) {
    D.money.cash = 1000000;
    const r = obtainOrRenewDrivingLicence(D);
    if (r.ok) passed = true;
    D.month = D.month % 12 + 1; if (D.month === 1) D.year++;
  }
  assert.equal(passed, true, 'retest can be passed');
  assert.equal(D.drivingRecord.retestRequired, false, 'passing clears the owed retest');
  assert.equal(licenceValidIn(D), true);
  console.log(`drink: UK fine ${q.fine} on 4,000/mo, 12-month ban, record + loading; repeat 24; German retest owed then cleared`);
}

/* 5. Zones: era gates, ULEZ compliance, EV exemption ending,
      resident discount, monthly charge, arrears penalty. */
{
  const S = mk('gbr'); S.city = 'London'; S.year = 2002;
  const old = addCar(S, { manufYear: 2010, boughtYear: 2010 });
  assert.equal(DE.zoneQuote(S, old).ok, false, 'no London charge before 2003');
  S.year = 2003;
  let z = DE.zoneQuote(S, old);
  assert.equal(z.lines.length, 1, 'congestion only before ULEZ');
  S.year = 2025;
  z = DE.zoneQuote(S, old);
  const cong = Math.round(eraLocalCost(15, 'gbr', 2025) * 8);
  const ulez = Math.round(eraLocalCost(12.5, 'gbr', 2025) * 8);
  assert.equal(z.totalMonthly, cong + ulez, 'older petrol pays congestion and ULEZ');
  assert.ok(z.sentence.includes(`Together ${formatMoney(cong + ulez, 'gbr')} a month while you drive the Test Hatch here.`));
  const compliant = mk('gbr'); compliant.city = 'London';
  const newCar = addCar(compliant, { manufYear: 2020, boughtYear: 2020 });
  assert.equal(DE.zoneQuote(compliant, newCar).totalMonthly, cong, 'compliant car pays congestion only');
  const evLife = mk('gbr'); evLife.city = 'London';
  const ev = addCar(evLife, { class: 'ev', manufYear: 2024, boughtYear: 2024 });
  assert.equal(DE.zoneQuote(evLife, ev).totalMonthly, 0, 'EV exempt in 2025 (modelled)');
  evLife.year = 2026;
  assert.equal(DE.zoneQuote(evLife, ev).totalMonthly,
    Math.round(eraLocalCost(15, 'gbr', 2026) * 8), 'EV congestion exemption ends after 2025 (modelled)');
  const resident = mk('gbr'); resident.city = 'London'; resident.housing.settlement = 'city_centre';
  const rCar = addCar(resident, { manufYear: 2020, boughtYear: 2020 });
  assert.equal(DE.zoneQuote(resident, rCar).totalMonthly,
    Math.max(1, Math.round(eraLocalCost(15, 'gbr', 2025) * 8 * 0.1)), '90% resident discount');
  const nyc = mk('usa'); nyc.city = 'New York'; nyc.year = 2024;
  const nCar = addCar(nyc);
  assert.equal(DE.zoneQuote(nyc, nCar).ok, false, 'no NYC toll before 2025');
  nyc.year = 2025;
  assert.equal(DE.zoneQuote(nyc, nCar).ok, true);
  /* Monthly tick charges the quoted figure exactly, once. */
  const T = mk('gbr'); T.city = 'London';
  const tCar = addCar(T, { manufYear: 2024, boughtYear: 2024 });
  tCar.inspection = { nextDueYear: 2030 };
  const tz = DE.zoneQuote(T, tCar);
  const tCash = T.money.cash;
  DE.tickDrivingEnforcement(T);
  assert.equal(T.money.cash, tCash - tz.totalMonthly, 'zone tick charges the quote exactly');
  assert.ok((T.journal || []).some(e => e.text.includes('The charge leaves your account monthly while you drive here.')));
  /* Ignoring piles arrears up with penalty; settling is exact. */
  DE.setZoneMode(T, 'ignore');
  const arrears0 = DE.drivingRecordOf(T).zoneArrears;
  DE.tickDrivingEnforcement(T);
  const arrears = DE.drivingRecordOf(T).zoneArrears;
  assert.equal(arrears, arrears0 + tz.totalMonthly + Math.round(tz.totalMonthly * 0.5),
    'unpaid month adds charge plus half-charge penalty');
  const pCash = T.money.cash;
  const paid = DE.payZoneArrears(T);
  assert.equal(T.money.cash, pCash - arrears, 'arrears settlement exact');
  assert.equal(paid.msg, `You settled ${formatMoney(arrears, 'gbr')} of zone arrears and penalties. Nothing of it is still owed.`);
  console.log(`zones: London 2003/2019 era gates, old petrol ${cong + ulez}/mo, EV exempt to 2025, resident 90% off, arrears penalised`);
}

/* 6. Inspection: due years, pass/fail, repair quote = charge, retest. */
{
  const S = mk('gbr');
  const car = addCar(S, { manufYear: 2020, boughtYear: 2020, condition: 90 });
  const q = DE.inspectionQuote(S, car);
  assert.equal(q.name, 'MOT test');
  assert.equal(q.dueYear, 2023, 'first MOT at age three');
  assert.equal(q.overdue, true);
  assert.equal(q.fee, Math.max(1, Math.round(eraLocalCost(55, 'gbr', 2025))));
  const cash0 = S.money.cash;
  const res = DE.takeInspection(S, car.id);
  assert.equal(res.passed, true);
  assert.equal(S.money.cash, cash0 - q.fee, 'inspection charge is the quote exactly');
  assert.equal(car.inspection.nextDueYear, 2026);
  const early = DE.takeInspection(S, car.id);
  assert.equal(early.ok, false, 'no early retest farm');
  assert.equal(S.money.cash, cash0 - q.fee, 'early refusal charges nothing');
  /* Failure: unroadworthy, repair quote stored and charged exactly. */
  const F = mk('deu');
  const fCar = addCar(F, { manufYear: 2018, boughtYear: 2018, condition: 40 });
  const fq = DE.inspectionQuote(F, fCar);
  assert.equal(fq.name, 'Hauptuntersuchung (TÜV)');
  assert.equal(fq.dueYear, 2021);
  const fres = DE.takeInspection(F, fCar.id);
  assert.equal(fres.passed, false);
  assert.equal(fCar.unroadworthy, true);
  assert.ok(fres.msg.includes('driving it risks an unroadworthy fine and points'));
  const repairQuote = fCar.inspection.repairQuote;
  assert.equal(DE.takeInspection(F, fCar.id).ok, false, 'no retest before the repair is paid');
  const fCash = F.money.cash;
  const paidRepair = DE.payInspectionRepair(F, fCar.id);
  assert.equal(F.money.cash, fCash - repairQuote, 'repair charge is the stored quote exactly');
  assert.ok(paidRepair.msg.includes(`You paid the quoted ${formatMoney(repairQuote, 'deu')} repair`));
  const retest = DE.takeInspection(F, fCar.id);
  assert.equal(retest.passed, true, 'paid repair passes its retest');
  assert.equal(fCar.unroadworthy, false);
  assert.equal(fCar.inspection.nextDueYear, 2027, 'TÜV every two years');
  /* Japan: no second fee; India: first test at fifteen. */
  const J = mk('jpn');
  const jCar = addCar(J, { manufYear: 2020, boughtYear: 2020 });
  assert.equal(DE.inspectionQuote(J, jCar).fee, 0);
  assert.ok(DE.inspectionQuote(J, jCar).sentence.includes('already spread through the registration renewal'));
  const I = mk('ind');
  const iCar = addCar(I, { manufYear: 2020, boughtYear: 2020 });
  assert.equal(DE.inspectionDueYear(I, iCar), 2035);
  console.log(`inspection: MOT ${q.fee} pass, TÜV fail -> repair ${repairQuote} exact -> retest pass; shaken no second fee`);
}

/* 7. Write-off: categories, buy-back, check before return, scrap,
      uninsured breaker money, loan settled from the payout. */
{
  const S = mk('gbr');
  S.insurance.autoTier = 'compreh'; S.insurance.auto = true;
  const car = addCar(S, { value: 10000, condition: 30, manufYear: 2020, boughtYear: 2020 });
  S.carCrashes = [{ carId: car.id, carName: car.name, year: 2025, month: 5, severity: 'serious', repair: 7000, paid: 1050, owed: 0, insured: true, injury: false }];
  const q = DE.writeOffQuote(S, car);
  assert.equal(q.value, 10000);
  assert.ok(['structural', 'non_structural'].includes(q.category), '70% damage is a repairable write-off category');
  assert.equal(q.excess, 500);
  assert.equal(q.surrenderPayout, 9500);
  assert.equal(q.buyBackPayout, 7500, 'value less excess less salvage');
  assert.ok(q.sentence.includes('buying the wreck back pays'));
  const assessed = DE.assessWriteOff(S, car.id);
  assert.equal(assessed.ok, true);
  const cash0 = S.money.cash;
  const bought = DE.settleWriteOff(S, car.id, 'buyback');
  assert.equal(S.money.cash, cash0 + 7500, 'buy-back payout exact');
  assert.equal(car.writeOff.needsCheck, true);
  assert.equal(car.unroadworthy, true);
  assert.equal(carValueInPlayerMoney(S, car), 5500, 'wreck reads at the modelled discount everywhere');
  const repairQuote = car.writeOff.repairQuote;
  assert.equal(repairQuote, 4900, 'own repair quoted at 70% of the estimate (modelled)');
  const repaired = DE.settleWriteOff(S, car.id, 'repair');
  assert.equal(repaired.paid, 4900);
  const check = DE.takeInspection(S, car.id);
  assert.equal(check.passed, true, 'identity and roadworthiness check returns it');
  assert.equal(car.writeOff.needsCheck, false);
  assert.equal(carValueInPlayerMoney(S, car), 8500, 'returned write-off keeps a record discount');
  assert.ok(check.msg.includes('its write-off category still on its record'));
  /* Scrap only: no buy-back, surrender settles the loan. */
  const X = mk('gbr');
  X.insurance.autoTier = 'compreh'; X.insurance.auto = true;
  const xCar = addCar(X, { value: 10000, condition: 20, manufYear: 2020, boughtYear: 2020 });
  X.carCrashes = [{ carId: xCar.id, carName: xCar.name, year: 2025, month: 5, severity: 'serious', repair: 9500, paid: 0, owed: 0, insured: true, injury: false }];
  X.money.loans = [{ carId: xCar.id, balance: 3000, monthlyPayment: 100, remainingMonths: 30 }];
  DE.assessWriteOff(X, xCar.id);
  assert.equal(xCar.writeOffOffer.category, 'scrap_only');
  assert.equal(DE.settleWriteOff(X, xCar.id, 'buyback').ok, false, 'scrap never returns to the road');
  const xCash = X.money.cash;
  const surrendered = DE.settleWriteOff(X, xCar.id, 'surrender');
  assert.equal(surrendered.payout, 9500);
  assert.equal(X.money.cash, xCash + 9500 - 3000, 'loan settled from the payout');
  assert.equal(X.cars.length, 0);
  assert.equal(X.money.loans.length, 0);
  /* Uninsured: breaker money only. Repairable: no offer. */
  const U = mk('gbr');
  const uCar = addCar(U, { value: 10000, condition: 25, manufYear: 2020, boughtYear: 2020 });
  U.carCrashes = [{ carId: uCar.id, carName: uCar.name, year: 2025, month: 5, severity: 'serious', repair: 8000, paid: 8000, owed: 0, insured: false, injury: false }];
  const uq = DE.writeOffQuote(U, uCar);
  assert.equal(uq.surrenderPayout, 800, 'uninsured scrap is 8% breaker value (modelled)');
  assert.equal(uq.buyBackPayout, null);
  const R = mk('gbr');
  R.insurance.autoTier = 'compreh'; R.insurance.auto = true;
  const rCar = addCar(R, { value: 10000, condition: 70, manufYear: 2020, boughtYear: 2020 });
  R.carCrashes = [{ carId: rCar.id, carName: rCar.name, year: 2025, month: 5, severity: 'minor', repair: 3000, paid: 450, owed: 0, insured: true, injury: false }];
  const rq = DE.assessWriteOff(R, rCar.id);
  assert.equal(rq.quote.category, 'repairable');
  assert.equal(rCar.writeOffOffer, undefined, 'a repairable car gets no write-off offer to farm');
  console.log('write-off: buy-back 7,500 exact, check before return, scrap-only refused buy-back, loan settled, uninsured 800');
}

/* 8. Pending offence choices, unanswered settlement, banned driving. */
{
  const S = mk('gbr');
  addCar(S, { manufYear: 2024, boughtYear: 2024 });
  const q = DE.offenceQuote(S, 'speed_minor');
  DE.drivingRecordOf(S).pending = { kind: 'speed_minor', fine: q.fine, points: 3, idx: DE.monthIdx(S), sentence: q.sentence };
  const res = DE.resolvePendingOffence(S, 'course');
  assert.equal(res.course, true);
  assert.equal(DE.activePoints(S), 0);
  assert.equal(DE.resolvePendingOffence(S, 'pay').ok, false, 'nothing pending twice');
  /* Unanswered for two months settles with the late fee. */
  const L = mk('gbr'); L.city = 'Manchester'; /* no zone charge in this check */
  const lCar = addCar(L, { manufYear: 2024, boughtYear: 2024 });
  lCar.inspection = { nextDueYear: 2030 };
  DE.drivingRecordOf(L).pending = { kind: 'speed_minor', fine: q.fine, points: 3, idx: DE.monthIdx(L) - 2, sentence: q.sentence };
  const lCash = L.money.cash;
  DE.tickDrivingEnforcement(L);
  assert.equal(L.money.cash, lCash - q.fine - Math.round(q.fine * 0.5), 'late settlement exact');
  assert.equal(DE.activePoints(L), 3);
  /* Driving while banned is caught by the checkpoint, eventually. */
  let caught = null;
  for (let i = 0; i < 72 && !caught; i++) {
    const B = mk('gbr');
    B.month = i % 12 + 1; B.year = 2025 + Math.floor(i / 12);
    addCar(B, { manufYear: 2024, boughtYear: 2024 });
    const r = DE.drivingRecordOf(B);
    r.banUntilIdx = DE.monthIdx(B) + 6; r.banReason = 'drink driving';
    const before = r.banUntilIdx;
    DE.tickDrivingEnforcement(B);
    if (r.banUntilIdx > before) caught = { B, before, after: r.banUntilIdx };
  }
  assert.ok(caught, 'banned driving is caught within the modelled checkpoint pace');
  assert.equal(caught.after - caught.before, 6, 'ban extended six months');
  assert.equal(caught.B.legal.criminalRecord, true);
  console.log('pending: course resolves, unanswered settles +50% late fee, banned driving caught and extended');
}

/* 9. Old save safety and UI reachability. */
{
  const S = mk('gbr');
  const car = addCar(S, { manufYear: 2024, boughtYear: 2024 });
  delete S.drivingRecord;
  assert.equal(DE.activePoints(S), 0, 'old save reads as a clean licence');
  assert.equal(DE.licenceBanned(S), false);
  assert.equal(licenceValidIn(S), true, 'old save licence untouched');
  DE.tickDrivingEnforcement(S);
  const html = DE.renderDrivingEnforcementHtml(S);
  assert.ok(html.includes('0 of 12 points toward a ban in the United Kingdom; points expire after 3 years (modelled).'));
  assert.ok(html.includes('The drink limit in the United Kingdom in 2025 is 80 mg of alcohol per 100 ml of blood (modelled figure).'));
  assert.ok(html.includes('data-action="car-inspection"') || html.includes('MOT test'),
    'inspection reachable from the panel');
  const page = views.renderCarShowroomSubtabHtml(S, {});
  assert.ok(page.includes('data-panel="cars-enforcement"'), 'panel is on the Cars screen');
  assert.ok(page.includes('Licence points, zones and the test'));
  /* Pending offence buttons are on the page. */
  const P = mk('gbr');
  addCar(P, { manufYear: 2024, boughtYear: 2024 });
  const pq = DE.offenceQuote(P, 'speed_minor');
  DE.drivingRecordOf(P).pending = { kind: 'speed_minor', fine: pq.fine, points: 3, idx: DE.monthIdx(P), sentence: pq.sentence };
  const pPage = views.renderCarShowroomSubtabHtml(P, {});
  assert.ok(pPage.includes('An offence waits on your answer'));
  assert.ok(pPage.includes('data-action="enforcement-resolve" data-choice="course"'));
  assert.ok(pPage.includes('data-action="enforcement-resolve" data-choice="contest"'));
  console.log('old save clean; panel on Cars screen with pending-offence choices');
}

console.log('weak32-d driving enforcement: all checks passed');
