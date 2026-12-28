/* Weak20-B TRANSPORT / MOBILITY — one owner for the figures the old
   code scattered or skipped:
   - licence rules for the three countries CAR_LICENCE_RULES never
     reached (che/swe/tur fell back to a flat 300 local units, which
     priced a Swiss licence like a sandwich), licence validity years
     per country and era, and the long-lapse retest rule;
   - yearly registration renewal for all 18 countries (Egypt keeps its
     sourced fee sheet in egyptCarFees.js; every other country is a
     MODELLED anchor, labelled modelled wherever it is quoted);
   - monthly parking, scaled by where the life lives;
   - the monthly transport pass against pay-per-ride.
   Every figure here is MODELLED unless a comment says sourced: these
   are game anchors in 2026 local money, era-priced by eraLocalCost,
   not published fee tables. Quote and charge read the same function,
   so the number on the card is the number that leaves the account. */
import { getCountry, formatMoney } from '../data/countries.js';
import { eraLocalCost } from '../data/economy.js';
import { CAR_LICENCE_RULES } from '../data/megaCarsAndShop.js';
import { recordJournal } from '../core/schema.js';

/* The three missing licence rows, modelled 2026 local money for the
   whole first-licence bundle (lessons, tests, issuance): Switzerland
   and Sweden are among the dearest licences in the world to earn,
   Turkey's course-and-exam bundle sits in the tens of thousands of
   lira. Minimum age 18 in all three for a car. */
export const LICENCE_RULES_EXTRA = {
  che: { costs: { B: 2200 }, passBase: 0.55, ageMin: { B: 18 }, modelled: true },
  swe: { costs: { B: 16000 }, passBase: 0.5, ageMin: { B: 18 }, modelled: true },
  tur: { costs: { B: 28000 }, passBase: 0.6, ageMin: { B: 18 }, modelled: true },
};
export function licenceRuleFor(countryId) {
  return CAR_LICENCE_RULES[countryId] || LICENCE_RULES_EXTRA[countryId]
    || { costs: { B: 300 }, passBase: 0.6, ageMin: { B: 18 }, gameDefault: true };
}

/* How long a licence runs before renewal, per country, modelled from
   the real shape (Japan and North America renew often; France and
   Germany issue long licences; Singapore and Switzerland have no
   ordinary expiry, capped here at 25 years so the renewal choice
   still exists in a long life). Era gates: a British paper licence
   before the 1998 photocard, and a German or French licence issued
   before the 2013 EU fifteen-year rule, ran far longer — capped at
   20/25 years here rather than to age 70 or for life. A first
   Japanese licence runs three years, renewals five. */
const LICENCE_VALIDITY = {
  egy: 10, sau: 10, uae: 10, gbr: 10, usa: 5, deu: 15, can: 5,
  aus: 5, nld: 10, fra: 15, jpn: 5, ita: 10, sgp: 25, bra: 10,
  ind: 20, che: 25, swe: 10, tur: 10,
};
export function licenceValidityYears(countryId, year, { first = false } = {}) {
  const y = Number(year) || 2026;
  if (countryId === 'gbr' && y < 1998) return 20;
  if ((countryId === 'deu' || countryId === 'fra') && y < 2013) return 25;
  if (countryId === 'jpn' && first) return 3;
  return LICENCE_VALIDITY[countryId] ?? 10;
}
/* A licence left expired more than five years is not a counter
   renewal in most of these countries: the test is taken again, at
   the full bundle fee. Egypt is exempt — its sourced renewal is a
   counter fee with a medical, no road test, however long the lapse. */
export function licenceRetestNeeded(S) {
  const lic = S.drivingLicence || {};
  if (S.country === 'egy') return false;
  if (!lic.issuedYear || !lic.expiresYear) return false;
  if (lic.valid && lic.expiresYear > S.year) return false; /* conversion, not lapse */
  return (Number(S.year) - Number(lic.expiresYear)) > 5;
}

/* Yearly registration renewal anchors, 2026 local money, MODELLED.
   Egypt is absent on purpose: its renewal is the sourced statutory
   receipt (egyptCarFees.js) and this table must never override it.
   The anchors follow the real shape: Dutch road tax and Singapore
   road tax are heavy, a US registration is light, Japan's figure
   carries the shaken inspection spread over the years. */
export const REGISTRATION_RENEWAL_2026 = {
  sau: 300, uae: 500, gbr: 200, usa: 150, deu: 200, can: 150,
  aus: 900, nld: 600, fra: 150, jpn: 60000, ita: 250, sgp: 1200,
  bra: 800, ind: 3000, che: 600, swe: 2000, tur: 8000,
};
/* Bigger and dearer cars pay more road tax in most of these systems;
   an electric car pays less in several. Modelled bands by class. */
const REGISTRATION_CLASS_BAND = {
  econ: 0.7, compact: 0.7, mid: 1, suv: 1.15, minivan: 1, truck: 1,
  premium: 1.4, exec: 1.6, lux: 1.8, sport: 1.8, hyper: 2.2, ev: 0.6,
};
export function registrationRenewalQuote(S, car) {
  const country = car?.country || S.country;
  if (country === 'egy') return null; /* the sourced Egyptian receipt owns Egypt */
  const anchor = REGISTRATION_RENEWAL_2026[country];
  if (!anchor) return null;
  const classId = String(car?.class || '').toLowerCase();
  const band = REGISTRATION_CLASS_BAND[classId] ?? 1;
  /* A car over fifteen years old pays the classic rate in several of
     these systems; modelled at seven tenths. */
  const ageYears = Math.max(0, (Number(S.year) || 0) - (Number(car?.manufYear || car?.boughtYear) || S.year));
  const ageFactor = ageYears > 15 ? 0.7 : 1;
  const fee = Math.max(1, Math.round(eraLocalCost(anchor, country, S.year) * band * ageFactor));
  /* Weak23-C: the quote carries every year owed, not only this one.
     A registration left lapsed since 2020 renewed in 2026 for one
     year's fee, so skipping years was free apart from the checkpoint
     risk. Modelled arrears: each missed year at this year's figure,
     named on the card and in the charge. The purchase year is covered
     by the registration paid at the sale, so it is never owed again. */
  const coveredThrough = registrationCoveredThrough(car);
  const yearsDue = coveredThrough ? Math.max(0, (Number(S.year) || 0) - coveredThrough) : 1;
  const backYears = Math.max(0, yearsDue - 1);
  const totalDue = fee * yearsDue;
  return { fee, totalDue, yearsDue, backYears, coveredThrough, country, modelled: true, band, ageFactor,
    sentence: yearsDue > 1
      ? `Registration renewal on the ${car?.name || 'car'} is ${formatMoney(totalDue, country)} for ${S.year} and the ${backYears} missed year${backYears === 1 ? '' : 's'} before it, ${formatMoney(fee, country)} a year (modelled figure for ${getCountry(country).name}, not a published fee).`
      : `Registration renewal on the ${car?.name || 'car'} is ${formatMoney(fee, country)} for ${S.year} (modelled figure for ${getCountry(country).name}, not a published fee).` };
}
/* The year the car's registration cover runs to, and how lapsed it
   is. The purchase year is covered by the registration paid at the
   sale; a renewal covers its own year. One grace year follows: the
   consequence (a checkpoint fine, named in the settlement) starts
   when the cover is two years behind the calendar. */
export function registrationCoveredThrough(car) {
  return Math.max(Number(car?.registration?.paidYear) || 0, Number(car?.boughtYear) || 0) || null;
}
export function registrationLapsedYears(S, car) {
  const through = registrationCoveredThrough(car);
  if (!through) return 0;
  return Math.max(0, (Number(S.year) || 0) - through);
}

/* Monthly parking, 2026 local money for a city-centre space,
   MODELLED anchors: a centre space in Tokyo, Singapore or Sydney
   costs real rent; a village verge costs almost nothing. The
   settlement the life chose scales it. A home with its own parking
   (a villa or duplex drive, or an owned property with parking
   ground) covers that many cars; the rest pay. */
export const PARKING_CENTRE_2026 = {
  egy: 800, sau: 300, uae: 500, gbr: 150, usa: 180, deu: 90,
  can: 160, aus: 250, nld: 120, fra: 110, jpn: 30000, ita: 90,
  sgp: 220, bra: 250, ind: 1500, che: 180, swe: 1200, tur: 2500,
};
export const PARKING_SETTLEMENT_SCALE = {
  city_centre: 1, suburb: 0.45, small_town: 0.18, village: 0.05,
};
export function homeParkingSpaces(S) {
  let spaces = ['villa', 'duplex'].includes(String(S.housing?.currentShape || '')) ? 1 : 0;
  for (const p of (S.housing?.properties || [])) {
    if ((p.country || S.country) !== S.country || p.rentedOut) continue;
    spaces += Math.floor((Number(p.parkingM2) || 0) / 12);
  }
  return spaces;
}
/* The parking bill for one car, by its place among the cars kept
   here: home spaces are filled first, a second paid space is six
   tenths of the first (modelled — a household rarely pays two full
   centre rents). A stored car or a car kept in another country pays
   no parking here. */
export function parkingMonthlyQuote(S, car, indexHere = 0) {
  if (!car || car.moveDecision === 'store') return 0;
  if ((car.country || S.country) !== S.country) return 0;
  if (indexHere < homeParkingSpaces(S)) return 0;
  const anchor = PARKING_CENTRE_2026[S.country] ?? 100;
  const scale = PARKING_SETTLEMENT_SCALE[S.housing?.settlement] ?? PARKING_SETTLEMENT_SCALE.suburb;
  const nth = indexHere - homeParkingSpaces(S);
  const share = nth <= 0 ? 1 : 0.6;
  return Math.max(0, Math.round(eraLocalCost(anchor, S.country, S.year) * scale * share));
}

/* The monthly pass against pay-per-ride. Pay-per-ride is the living
   basket's transport part, as it always was. The pass is a flat
   modelled 78% of one adult's transport basket, charged whole every
   month it is held — it pays off for a daily rider and wastes money
   in a month spent walking, which is the real trade. It pauses
   while a usable car is kept here or the commute is by taxi, because
   those already replace the basket's transport part; the card says
   so rather than charging twice. */
export const TRANSPORT_PASS_SHARE = 0.78;
export function transportPassMonthly(S) {
  const basket = Number(getCountry(S.country)?.monthlyBasket2026?.transport) || 0;
  return Math.max(1, Math.round(eraLocalCost(basket * TRANSPORT_PASS_SHARE, S.country, S.year)));
}
export function transportRideMonthly(S) {
  const basket = Number(getCountry(S.country)?.monthlyBasket2026?.transport) || 0;
  return Math.max(1, Math.round(eraLocalCost(basket, S.country, S.year)));
}
export function transportPassActive(S) {
  return S.transportMode === 'pass';
}
export function setTransportMode(S, mode) {
  if (!['pass', 'ride'].includes(mode)) return { ok: false, msg: 'Choose the monthly pass or pay-per-ride.' };
  if ((Number(S.player?.age) || 0) < 16) return { ok: false, msg: 'A transport pass of your own opens at 16.' };
  if ((S.transportMode || 'ride') === mode)
    return { ok: false, msg: mode === 'pass' ? 'You already hold the monthly pass.' : 'You already pay per ride.' };
  S.transportMode = mode;
  recordJournal(S, mode === 'pass'
    ? `You took the monthly transport pass at ${formatMoney(transportPassMonthly(S), S.country)} a month (modelled figure). It is charged whole every month you hold it, walking months included, and pauses while you keep a usable car here.`
    : `You gave up the monthly pass and pay per ride again, about ${formatMoney(transportRideMonthly(S), S.country)} a month at your current standard.`, 'life');
  return { ok: true, msg: mode === 'pass'
    ? `Monthly pass taken: ${formatMoney(transportPassMonthly(S), S.country)} a month, charged whole each month you hold it.`
    : 'Pay-per-ride again: the basket charges your rides as you take them.' };
}
