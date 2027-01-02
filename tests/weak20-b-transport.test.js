/* Weak20-B transport/mobility. Before: licence rules covered 15 of
   18 countries (che/swe/tur fell back to a flat 300 local units),
   every licence ran ten years, registration renewal existed only in
   Egypt with no lapse consequence anywhere, parking cost nothing,
   there was no pass against pay-per-ride, and ten countries shared
   one fuel anchor. Egypt's sourced registration receipt and licence
   counter fee are untouched. Every new figure is modelled and says
   so where it is quoted. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { COUNTRY_IDS, formatMoney } from '../src/data/countries.js';
import { FUEL_PRICE_USD_2026_PER_LITRE } from '../src/data/megaCarsAndShop.js';
import { drivingLicenceFee, drivingLicenceAgeMin, drivingLicenceNextStep, obtainOrRenewDrivingLicence } from '../src/systems/completeLifeSystems.js';
import { licenceValidityYears, registrationRenewalQuote, registrationLapsedYears, parkingMonthlyQuote, transportPassMonthly, transportRideMonthly, setTransportMode } from '../src/systems/transportMobility.js';
import { renewCarRegistration, livingBasketParts, settleHouseholdMonth, monthlyCarFuelCost } from '../src/systems/economyEngine.js';
import { renderRegistrationCostsHtml, canRenewRegistration } from '../src/ui/carDocuments.js';
import { renderGettingAroundHtml } from '../src/ui/views.js';

const mk = (country, year = 2026) => {
  const S = createNewLifeState({ country, seed: 42 });
  ensureExtendedState(S);
  S.year = year; S.month = 4; S.player.age = 30; S.money.cash = 10000000;
  S.housing.settlement = 'city_centre'; S.housing.currentShape = 'apartment';
  return S;
};
const car = (country, extra = {}) => ({ id: 'c1', name: 'Test Car', country, class: 'mid', boughtYear: 2026, manufYear: 2026, condition: 90, monthlyUpkeep: 100, ledger: { price: 10000, fuel: 0, upkeep: 0, months: 0 }, ...extra });

/* All 18 countries price a licence, a renewal and a parking space,
   and every one has its own fuel anchor. */
assert.equal(COUNTRY_IDS.length, 18, 'still 18 countries, none added');
for (const c of COUNTRY_IDS) {
  const S = mk(c);
  assert.ok(drivingLicenceFee(S).fee > 0, `${c} first licence fee is priced`);
  assert.ok(drivingLicenceAgeMin(S) >= 16, `${c} licence age gate exists`);
  assert.ok(parkingMonthlyQuote(S, car(c), 0) > 0, `${c} city-centre parking is priced`);
  assert.ok(FUEL_PRICE_USD_2026_PER_LITRE[c] > 0, `${c} has its own fuel anchor`);
  if (c !== 'egy') assert.ok(registrationRenewalQuote(S, car(c)).fee > 0, `${c} registration renewal is priced`);
}
assert.equal(registrationRenewalQuote(mk('egy'), car('egy')), null,
  'Egypt keeps its sourced registration receipt; the modelled table never overrides it');

/* The three missing licence rows, exact 2026 figures. */
assert.equal(drivingLicenceFee(mk('che')).fee, 2200, 'a Swiss first licence is 2,200 CHF, not the old flat 300');
assert.equal(drivingLicenceFee(mk('swe')).fee, 16000, 'a Swedish first licence is 16,000 SEK, not the old flat 300');
assert.equal(drivingLicenceFee(mk('tur')).fee, 28000, 'a Turkish first licence is 28,000 TRY, not the old flat 300');
assert.equal(drivingLicenceAgeMin(mk('che')), 18, 'Switzerland licences a car driver at 18');
assert.equal(drivingLicenceAgeMin(mk('usa')), 16, 'the USA still licences at 16');
assert.equal(drivingLicenceAgeMin(mk('gbr')), 17, 'the UK still licences at 17');

/* Validity is the country's own span, with era gates. */
assert.equal(licenceValidityYears('usa', 2026), 5, 'a US licence runs five years in the model');
assert.equal(licenceValidityYears('deu', 2026), 15, 'a German licence runs fifteen years since the 2013 rule');
assert.equal(licenceValidityYears('deu', 2000), 25, 'a German licence issued in 2000 ran far longer, capped at twenty-five years');
assert.equal(licenceValidityYears('gbr', 1990), 20, 'a British paper licence issued in 1990 ran twenty years in the model');
assert.equal(licenceValidityYears('gbr', 2026), 10, 'a British photocard licence runs ten years');
assert.equal(licenceValidityYears('jpn', 2026, { first: true }), 3, 'a first Japanese licence runs three years');
assert.equal(licenceValidityYears('jpn', 2026), 5, 'a renewed Japanese licence runs five years');
assert.equal(licenceValidityYears('egy', 2026), 10, 'an Egyptian licence still runs ten years');

/* Quote is charge for the licence, including the long-lapse retest. */
{
  const S = mk('che');
  const before = S.money.cash;
  obtainOrRenewDrivingLicence(S);
  assert.equal(before - S.money.cash, 2200, 'the Swiss test charges exactly the quoted 2,200 CHF, pass or fail');
}
{
  const S = mk('deu');
  S.drivingLicence = { valid: true, issuedYear: 2000, expiresYear: 2015, testsTaken: 1, country: 'deu' };
  assert.deepEqual(drivingLicenceFee(S), { fee: 1800, renewal: true, retest: true },
    'a German licence expired eleven years ago is retested at the full 1,800 EUR bundle');
  assert.equal(drivingLicenceNextStep(S),
    'Next step: your licence expired in 2015, over five years ago, so the test is taken again. It costs 1,800 EUR a try, and passing puts the expiry 15 years out. Do not drive your own car until you pass: a checkpoint fine is the risk.',
    'the next-step sentence names the retest, the fee and the validity in full');
  const before = S.money.cash;
  obtainOrRenewDrivingLicence(S);
  assert.equal(before - S.money.cash, 1800, 'the retest charges exactly the quoted bundle');
}
{
  const S = mk('deu');
  S.drivingLicence = { valid: true, issuedYear: 2016, expiresYear: 2024, testsTaken: 1, country: 'deu' };
  assert.deepEqual(drivingLicenceFee(S), { fee: 360, renewal: true, retest: false },
    'a German licence expired two years ago renews at the 360 EUR counter fee');
  const r = obtainOrRenewDrivingLicence(S);
  assert.equal(r.msg, 'Driving licence valid through 2041!', 'a German renewal in 2026 runs to 2041, fifteen years out');
}
{
  const S = mk('egy', 1997);
  S.drivingLicence = { valid: true, issuedYear: 1985, expiresYear: 1990, testsTaken: 1, country: 'egy' };
  assert.deepEqual(drivingLicenceFee(S), { fee: 20, renewal: true, retest: false },
    'Egypt is exempt from the retest: a seven-year lapse still renews at the sourced 20 EGP counter total');
}

/* Registration renewal in the other seventeen: quote is charge,
   labelled modelled, once a year, era-priced. */
{
  const S = mk('gbr');
  S.cars = [car('gbr', { boughtYear: 2025, manufYear: 2025 })]; /* weak23: purchase year is covered, renewal due the year after */
  const q = registrationRenewalQuote(S, S.cars[0]);
  assert.equal(q.fee, 200, 'a mid-class British renewal is 200 GBP in 2026 (modelled)');
  assert.equal(q.sentence,
    'Registration renewal on the Test Car is 200 GBP for 2026 (modelled figure for United Kingdom, not a published fee).',
    'the quote sentence labels the figure modelled in full');
  assert.equal(canRenewRegistration(S, S.cars[0]), true, 'the renew button exists outside Egypt now');
  const html = renderRegistrationCostsHtml(S, S.cars[0]);
  assert.ok(html.includes('Total renewal (modelled figure)'), 'the card labels the renewal modelled');
  assert.ok(html.includes(formatMoney(200, 'gbr')), 'the card prints the same 200 GBP the charge takes');
  const before = S.money.cash;
  const r = renewCarRegistration(S, 'c1');
  assert.equal(before - S.money.cash, 200, 'the charge is exactly the quoted 200 GBP');
  assert.equal(r.msg, 'Registration renewed on the Test Car: 200 GBP for 2026 (modelled figure). Next due 2027.',
    'the result sentence names the fee, the modelled label and the next due year');
  assert.equal(S.cars[0].registration.paidYear, 2026, 'the renewal covers 2026');
  assert.equal(renewCarRegistration(S, 'c1').msg,
    'Registration on the Test Car is already paid for 2026. Nothing was charged again.',
    'a second press in the same year charges nothing');
  assert.equal(canRenewRegistration(S, S.cars[0]), false, 'the button goes away once the year is paid');
}
{
  const old = mk('gbr', 1990);
  assert.ok(registrationRenewalQuote(old, car('gbr', { boughtYear: 1990, manufYear: 1990 })).fee < 200,
    'a 1990 British renewal is priced in 1990 money, under the 2026 figure');
  const lux = registrationRenewalQuote(mk('gbr'), car('gbr', { class: 'lux' }));
  const ev = registrationRenewalQuote(mk('gbr'), car('gbr', { class: 'ev' }));
  assert.equal(lux.fee, 360, 'a luxury-class British renewal pays the 1.8 band: 360 GBP');
  assert.equal(ev.fee, 120, 'an electric British renewal pays the 0.6 band: 120 GBP');
  const classic = registrationRenewalQuote(mk('gbr'), car('gbr', { boughtYear: 2005, manufYear: 2005 }));
  assert.equal(classic.fee, 140, 'a car over fifteen years old pays the classic rate: 140 GBP');
  const poor = mk('gbr'); poor.money.cash = 50; poor.cars = [car('gbr', { boughtYear: 2025, manufYear: 2025 })];
  assert.equal(renewCarRegistration(poor, 'c1').msg,
    'Renewing the registration on the Test Car costs 200 GBP for 2026 (modelled figure) and you have 50 GBP in cash.',
    'a refused renewal names the fee and the cash in full');
  assert.equal(poor.money.cash, 50, 'a refused renewal takes nothing');
}

/* Lapse: one grace year, then a named notice and a checkpoint fine
   of twice the renewal, at most once a year, off a hash so no other
   outcome shifts. */
{
  const S = mk('gbr');
  S.cars = [car('gbr', { boughtYear: 2025, manufYear: 2025 })];
  assert.equal(registrationLapsedYears(S, S.cars[0]), 1, 'a car bought in 2025 is one year behind in 2026: the grace year');
  S.cars = [car('gbr', { boughtYear: 2020, manufYear: 2020 })];
  assert.equal(registrationLapsedYears(S, S.cars[0]), 6, 'a car bought in 2020 with no renewal is six years lapsed in 2026');
  S.month = 10; S.money.cash = 100000; S.housing.mode = 'rent';
  S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country: 'gbr' };
  settleHouseholdMonth(S);
  assert.ok(S.journal.some(j => j.text ===
    'The registration on your Test Car lapsed after 2020. Renew it on the Cars screen for 1,200 GBP, this year and the 5 missed years at 200 GBP a year (modelled figure); driving on it risks a checkpoint fine of twice the yearly renewal.'),
    'the lapse notice names the year, the renewal figure and the fine in one sentence');
  /* weak37-on-main repin 2027-01-02: measured journal sentence reads a comma, not a spaced dash (normaliseJournalDashes converts it in the stored journal), fine 400 GBP and stamp unchanged */
  assert.ok(S.journal.some(j => j.text ===
    'Traffic checkpoint: fined 400 GBP, the registration on your Test Car has lapsed. Renew it on the Cars screen.'),
    'the checkpoint fine is twice the 200 GBP renewal, named in full');
  assert.equal(S.lastRegistrationFineYear, 2026, 'the fine is stamped so it lands at most once a year');
}

/* Parking: city-scaled, home spaces first, charged in the settlement
   at the quoted figure; a villa drive covers the first car. */
{
  const S = mk('gbr');
  assert.equal(parkingMonthlyQuote(S, car('gbr'), 0), 150, 'a city-centre British space is 150 GBP a month (modelled)');
  S.housing.settlement = 'suburb';
  assert.equal(parkingMonthlyQuote(S, car('gbr'), 0), 68, 'a suburb space is forty-five hundredths of the centre: 68 GBP');
  S.housing.settlement = 'village';
  assert.equal(parkingMonthlyQuote(S, car('gbr'), 0), 8, 'a village verge is five hundredths of the centre: 8 GBP');
  S.housing.settlement = 'city_centre'; S.housing.currentShape = 'villa';
  assert.equal(parkingMonthlyQuote(S, car('gbr'), 0), 0, 'a villa drive covers the first car');
  assert.equal(parkingMonthlyQuote(S, car('gbr'), 1), 150, 'the second car is the first paid space and pays the full centre rate: 150 GBP');
  assert.equal(parkingMonthlyQuote(S, car('gbr'), 2), 90, 'a second paid space is six tenths of the centre rate: 90 GBP');
  assert.equal(parkingMonthlyQuote(S, car('fra'), 1), 0, 'a car kept in another country pays no parking here');
  assert.equal(parkingMonthlyQuote(S, car('gbr', { moveDecision: 'store' }), 1), 0, 'a stored car pays no parking');
}
{
  const base = mk('gbr');
  base.money.cash = 100000; base.housing.mode = 'rent';
  base.cars = [car('gbr')];
  base.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country: 'gbr' };
  const villa = structuredClone(base); villa.housing.currentShape = 'villa';
  settleHouseholdMonth(base); settleHouseholdMonth(villa);
  assert.equal(base.cars[0].ledger.parking, 150, 'the settlement charges exactly the quoted 150 GBP parking');
  assert.equal(villa.money.cash - base.money.cash, 150, 'the villa life keeps exactly the parking figure');
}

/* The pass against pay-per-ride: quoted whole, charged whole, and
   the basket stops charging rides while it is held. */
{
  const S = mk('gbr');
  assert.equal(transportRideMonthly(S), 170, 'pay-per-ride for one British adult is the 170 GBP transport basket');
  assert.equal(transportPassMonthly(S), 133, 'the British monthly pass is seventy-eight hundredths of the basket: 133 GBP');
  const r = setTransportMode(S, 'pass');
  assert.equal(r.msg, 'Monthly pass taken: 133 GBP a month, charged whole each month you hold it.',
    'taking the pass names the whole monthly charge in one sentence');
  assert.equal(livingBasketParts(S, 'comfortable').transport, 0,
    'while the pass is held the basket charges no rides on top of it');
  assert.equal(setTransportMode(S, 'pass').msg, 'You already hold the monthly pass.',
    'taking the pass twice is refused in plain words');
  const html = renderGettingAroundHtml(S);
  assert.ok(html.includes('You hold the monthly pass at 133 GBP a month (modelled figure), charged whole even in a walking month.'),
    'the getting-around card prints the pass figure and the walking-month trade in full');
  S.money.cash = 100000; S.housing.mode = 'rent';
  settleHouseholdMonth(S);
  assert.equal(S.money.lastMonthSummary.transportPass, 133, 'the settlement charges exactly the quoted 133 GBP pass');
  assert.equal(setTransportMode(S, 'ride').ok, true, 'giving the pass up works');
  assert.ok(livingBasketParts(S, 'comfortable').transport > 0, 'pay-per-ride puts rides back in the basket');
  const child = mk('gbr'); child.player.age = 14;
  assert.equal(setTransportMode(child, 'pass').msg, 'A transport pass of your own opens at 16.',
    'a fourteen-year-old is refused a pass of their own');
}

/* No free car: a car abroad burns no fuel here, and the pass pauses
   while a usable car replaces the basket transport part. */
{
  const S = mk('gbr');
  assert.equal(monthlyCarFuelCost(S, car('fra')), 0, 'a car kept in France burns no fuel in Britain');
  assert.ok(monthlyCarFuelCost(S, car('gbr')) > 0, 'the same car kept here burns fuel every month');
  S.transportMode = 'pass'; S.money.cash = 100000; S.housing.mode = 'rent';
  S.cars = [car('gbr')];
  S.drivingLicence = { valid: true, issuedYear: 2020, expiresYear: 2030, country: 'gbr' };
  settleHouseholdMonth(S);
  assert.equal(S.money.lastMonthSummary.transportPass, undefined,
    'the pass pauses while a usable car is kept here, so nothing is charged twice');
  assert.equal(S.cars[0].ledger.parking, 150, 'the car still pays its parking while the pass pauses');
}
console.log('weak20-b transport ok');
