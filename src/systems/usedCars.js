/* ============================================================================
   v399 USED CARS
   A second-hand market next to the showroom. In a real car market most cars
   change hands used, cheaper than new, with wear the buyer has to weigh.

   WHAT IS REAL AND WHAT IS MINE (all tuning disclosed, no invented "facts"):
   - The cars themselves are the game's own mega-catalogue rows (model, year
     range, 2026 USD new price, per-model annual depreciationPct, mpg, seats,
     safety, reliability), filtered to models sold in the player's country by
     the same carSoldInCountry rule the showroom uses. A model can appear used
     only once the year is at least one past its yearFrom.
   - Depreciation uses the catalogue's own per-model annual rate (the real
     10-20%/yr spread the catalogue already carries).
   - Age, condition and the monthly selection are DETERMINISTIC hashes of the
     life's seed, the year and the month: no draw from the life's random
     stream, and the same visit in the same month shows the same cars.
   - TUNING (my numbers, no source): the condition spread (42-88 on a used
     lot), the condition price adjustment (about -38% at the worst, +8% at
     the best against the age-depreciated book value, which assumes average
     condition 65), and the upkeep loading for a worn car (up to about 1.5x
     the new-car figure at the worst condition). Egypt's import duty is NOT
     charged on used listings (the cars are already in the country; the
     showroom's 1.75x duty is a new-import rule) - a simplification, mine.
   - Used cars enter the ownership record with their true condition, so the
     v394 breakdown system (chance rises as condition falls) and the existing
     per-model depreciation apply to them from day one.
   ========================================================================== */
import { clamp } from '../core/rng.js';
import { convertCurrency } from '../data/economy.js';
import { formatMoney, aboutMoney } from '../data/countries.js';
import { egyPriceForYear, egyPriceEgp } from '../data/egyCarListPrices.js';
import { CARS_MEGA_CATALOG, carSoldInCountry, carOnShowroomFloor } from '../data/megaCarsAndShop.js';
import { egyAvailabilityFor } from '../data/egyptShowroomAvailability.js';
import { finalizeCarPurchase, carDepreciationPct, autoLoanTerms, carRegistrationQuote } from './economyEngine.js';
import { recordJournal } from '../core/schema.js';

/* FNV-1a, same pattern as carBreakdowns: deterministic, no random-stream draw. */
function hash01(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
  return (h % 100000) / 100000;
}

const USED_COUNT = 9;      /* listings on the lot each month */
const MAX_USED_AGE = 25;   /* older than this the model leaves the pool */

/* Every model that could have a used example on the road this year. A model
   enters only if there is at least one build year inside both its own
   production run (yearFrom..yearTo) and the age window. Hypercars stay off
   the ordinary lot: a limited-run flagship is not parked next to the family
   hatchbacks (reviewer call, mine to implement). */
/* Hydrogen fuel-cell cars need a hydrogen station network. Egypt has none for
   private cars, and most markets in the game have none either, so a Mirai or
   Nexo on an ordinary lot there is a car nobody could fuel. Only the markets
   that actually sold them with stations keep them. */
const HYDROGEN_MODELS = /^(Mirai|Nexo)$/;
const HYDROGEN_MARKETS = ['usa', 'jpn', 'kor', 'deu', 'gbr', 'fra', 'nld', 'che', 'can', 'aus'];
function usedPool(S) {
  return CARS_MEGA_CATALOG.filter(c => {
    if (c.class === 'hyper') return false;
    /* The ordinary lot is not a flagship auction: a Bentley, a Maybach or a
       Ford GT is not parked between the family hatchbacks (same call as the
       hypercar rule above, extended to the prestige-9 and six-figure rows). */
    if ((Number(c.prestige) || 0) >= 9 || (Number(c.priceUsd2026) || 0) > 150000) return false;
    if (HYDROGEN_MODELS.test(String(c.model || '')) && !HYDROGEN_MARKETS.includes(S.country)) return false;
    if (!carSoldInCountry(c, S.country)) return false;
    /* Egypt: a model the Egyptian evidence says was never sold there does not
       turn up used there either (the Mirai case). Models with no evidence
       either way stay, exactly as the showroom keeps them. */
    if (S.country === 'egy' && egyAvailabilityFor(c.brandName, c.model)?.status === 'not_sold') return false;
    const newest = Math.min(c.yearTo, S.year - 1);
    const oldest = Math.max(c.yearFrom, S.year - MAX_USED_AGE);
    return oldest <= newest;
  });
}

/* How common a model is on a real used lot, as a pick weight (my tuning, no
   source): the catalogue lists one row per model, so a uniform pick made
   sports and luxury rows as common as the hatchbacks people actually trade.
   Everyday classes and cheaper cars weigh more; a dear sports car still
   turns up, just rarely. */
const USED_CLASS_WEIGHT = { econ: 6, compact: 6, mid: 4, suv: 4, minivan: 3, truck: 3, van: 2, full: 2, premium: 1.5, exec: 1, lux: 0.7, luxury: 0.7, sport: 0.7 };
function usedPickWeight(car) {
  const price = Number(car.priceUsd2026) || 20000;
  return (USED_CLASS_WEIGHT[car.class] ?? 2) * (20000 / (20000 + price));
}

/* One deterministic used listing. Returns null when the model had no sale
   year inside the age window (can happen for very new models). */
/* A RUNNING CAR HAS A FLOOR (deploy 27). The catalogue's oldest rows carry 1960s nominal
   prices, and up to fifteen years of depreciation plus a poor condition factor drove them to
   nothing: the 2010 lot offered a 1987 Fiat 128 for 399 Egyptian pounds, which is not a car.
   No used listing is now worth less than a quarter of the cheapest new econ car on sale that
   year, and none is dearer than the same model new. DESIGN CALL on the quarter: in this
   economy that is the scrap-and-runner level, the price of something that starts and moves. */
function usedFloorLocal(S) {
  const econ = CARS_MEGA_CATALOG.filter(c => c.class === 'econ' && Number(c.yearFrom) <= S.year && Number(c.yearTo) >= S.year && carOnShowroomFloor(c, S.year));
  const usd = econ.length ? Math.min(...econ.map(c => Number(c.priceUsd2026) || Infinity)) : Infinity;
  return usd === Infinity ? 0 : Math.round(convertCurrency(usd, 'usa', S.country, S.year) * 0.25);
}

/* THE EGYPTIAN LIST PRICE, WHERE ONE EXISTS (deploy 30). In Egypt the showroom charges a sourced
   Egyptian list price for the rows in src/data/egyCarListPrices.js (the 1998 price guide for
   1997-1999, the current lists from 2026). The used lot used to ignore it and convert the
   catalogue's dollar figure at the modelled rate, so the 405 was 74,900 EGP in the showroom and its
   two-year-old used twin started from a converted figure near 89,500, dearer than new. A used car now starts from the same
   figure the showroom shows. Everywhere else the dollar figure is converted as before. */
function newPriceLocal(S, car) {
  const egp = S.country === 'egy' ? egyPriceEgp(egyPriceForYear(car.id, S.year)) : null;
  return egp != null ? { local: egp, egyList: true } : { local: Math.round(convertCurrency(car.priceUsd2026, 'usa', S.country, S.year)), egyList: false };
}

/* THE CURVE (deploy 31). A flat per-model rate took a 17-year-old compact to 14% of new (12% a year
   compounded), where the US market says about 28%: a 2009 Elantra asks a median 4,797 USD in
   August 2026 on 53 dealer listings (vinassessment.com), about 28% of its 2009 price. Real cars lose
   most in the first years and then flatten, so the loss is front-loaded: 15% in year one, 10% a year
   to year ten, 4% a year after, for a model that loses the catalogue's typical 12% a year. Each
   model keeps its own character: its catalogue rate over 12 scales every step (a 7% model loses
   less, a 20% one more; scale held between 0.6 and 1.7, no yearly loss above 50%). A 17-year-old
   at 12% is 24.7% of new, a 25-year-old 17.9%. DESIGN CALL on the shape, mine: the 28% is one
   data point. The Egyptian market holds value better than this, because the pound fell: a 2009
   Elantra asks about 474,000 EGP (eg.instadriv.com, Sept 2026), 39-47% of a new one. That comes out
   of the dollar conversion and the Egyptian list prices, and must not be tuned into this curve. */
export function usedBookFraction(age, depPct) {
  const k = clamp((Number(depPct) || 12) / 12, 0.6, 1.7);
  let f = 1;
  for (let y = 1; y <= Math.max(0, Math.round(age)); y++) f *= 1 - Math.min(0.5, k * (y === 1 ? 0.15 : y <= 10 ? 0.10 : 0.04));
  return f;
}

export function usedListingAt(S, car, slot) {
  /* the build year must be a year the model was actually made (yearFrom..yearTo) */
  const newest = Math.min(car.yearTo, S.year - 1);
  const oldest = Math.max(car.yearFrom, S.year - MAX_USED_AGE);
  if (oldest > newest) return null;
  const ageRoll = hash01(`${S.seed}|${car.id}|${S.year}|${S.month}|uage${slot}`);
  /* pick the build year INSIDE [oldest, newest]: subtracting a random age
     from the current year overshoots yearTo for models that ended production
     years ago (reviewer recheck, 272/1296 listings). */
  /* Older examples are the bulk of a used lot, so the build year leans old
     instead of landing as often on last year's car at near-new money. */
  const manufYear = oldest + Math.floor(Math.pow(ageRoll, 1.5) * (newest - oldest + 1));
  const age = S.year - manufYear;
  const condRoll = hash01(`${S.seed}|${car.id}|${S.year}|${S.month}|ucond${slot}`);
  const condition = Math.round(42 + condRoll * 46); /* 42..88 */
  const dep = carDepreciationPct(car) / 100;
  const np = newPriceLocal(S, car);
  const condFactor = clamp(0.85 + (condition - 65) / 100, 0.5, 1.15); /* TUNING, see header */
  const bookLocal = np.egyList ? np.local * usedBookFraction(age, dep * 100) : convertCurrency(car.priceUsd2026 * usedBookFraction(age, dep * 100), 'usa', S.country, S.year);
  const newLocal = np.local;
  const priceLocal = Math.max(50, Math.min(newLocal, Math.max(usedFloorLocal(S), Math.round(bookLocal * condFactor))));
  const upkeepLocal = Math.max(15, Math.round(convertCurrency((75 + car.priceUsd2026 * 0.003) * clamp(1.9 - condition / 100, 1.0, 1.5), 'usa', S.country, S.year))); /* TUNING, see header */
  return {
    ref: `${car.id}|${manufYear}`,
    car,
    manufYear,
    age,
    condition,
    priceLocal,
    upkeepLocal,
    label: `${car.brandName} ${cleanModelName(car.model)}`
  };
}

/* Some old catalog names carry a decade tag ("5008 Classic (90s)"). Next to a
   real build year that tag reads as a lie ("2011 ... (90s)"), so the lot and
   the garage strip it. Real names without a decade ("Range Rover Classic")
   keep theirs. */
export function cleanModelName(model) {
  return String(model || '').replace(/\s*\(\d{2}s\)\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

/* Cars bought off the lot stay sold for the rest of the month (persisted on
   the life, keyed to the month, so a bought car cannot be bought twice and a
   reload mid-month remembers). A new month resets the record with the lot. */
export function usedLotSales(S) {
  const key = `${S.year}-${S.month}`;
  if (!S.usedLotSales || S.usedLotSales.key !== key) S.usedLotSales = { key, refs: [] };
  return S.usedLotSales;
}

/* The lot on offer this month: USED_COUNT deterministic picks from the pool. */
export function usedListings(S) {
  const pool = usedPool(S);
  if (!pool.length) return [];
  const sold = usedLotSales(S).refs;
  const out = [];
  const seen = new Set();
  const weights = pool.map(usedPickWeight);
  const totalWeight = weights.reduce((a, w) => a + w, 0);
  for (let slot = 0; slot < USED_COUNT * 3 && out.length < USED_COUNT; slot++) {
    let roll = hash01(`${S.seed}|${S.year}|${S.month}|uslot${slot}`) * totalWeight;
    let pick = pool.length - 1;
    for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) { pick = i; break; } }
    const car = pool[pick];
    const li = usedListingAt(S, car, slot);
    if (!li) continue;
    const key = `${li.car.id}|${li.manufYear}`;
    if (seen.has(key)) continue;
    seen.add(key);
    li.sold = sold.includes(li.ref);
    out.push(li);
  }
  return out;
}

/* How the used price was worked out, in plain words, for the "How this was
   priced" line. Every figure named is the one the code used. */
export function usedPriceNote(S, li) {
  const dep = carDepreciationPct(li.car);
  const np = newPriceLocal(S, li.car);
  const newWords = np.egyList ? `lists in Egypt at ${formatMoney(np.local, S.country)}`
    : `cost about ${aboutMoney(np.local, S.country)} in today's money`;
  return `${li.age}-year-old ${li.label}: new it ${newWords}. Loses about ${Math.round((1 - usedBookFraction(1, dep)) * 100)}% in year one, then about ${Math.round((1 - usedBookFraction(2, dep) / usedBookFraction(1, dep)) * 100)}% a year; its condition (${li.condition}/100) ${li.condition >= 65 ? 'lifts it a little above' : 'pulls it below'} the usual price.`;
}

/* FINANCE ON THE LOT (weak-area slice C, catalogue). The lot was cash
   only, so the cheap car was also the only car a cash-poor player could
   reach and the showroom loan never competed with it. A used car can now
   be financed on the same auto-loan terms as the showroom (down payment,
   markup, months, bank approval, repossession link - all in
   finalizeCarPurchase), but lenders do not finance a worn-out or old
   car: condition at least 55 and age at most 12 years (modelled, my
   tuning, no source). That is the trade-off in the open: the cheapest
   worn car is cash-only and breaks down more; a younger, sounder car
   costs more and can be spread. usedLoanQuote prints the same figures
   the charge uses. */
export const USED_LOAN_MIN_CONDITION = 55;
export const USED_LOAN_MAX_AGE = 12;
export function usedLoanQuote(S, li) {
  if (!li) return null;
  const terms = autoLoanTerms(S);
  const registrationFee = carRegistrationQuote(S, li.priceLocal).feeLocal;
  const downBeforeFees = Math.round(li.priceLocal * terms.downPct);
  const principal = li.priceLocal - downBeforeFees;
  const balance = Math.round(principal * terms.markup);
  return {
    eligible: li.condition >= USED_LOAN_MIN_CONDITION && li.age <= USED_LOAN_MAX_AGE,
    reason: li.condition < USED_LOAN_MIN_CONDITION
      ? `Lenders will not finance a car at condition ${li.condition}/100 (they want ${USED_LOAN_MIN_CONDITION} or better), so this one is cash only.`
      : li.age > USED_LOAN_MAX_AGE
        ? `Lenders will not finance a ${li.age}-year-old car (they stop at ${USED_LOAN_MAX_AGE} years), so this one is cash only.`
        : '',
    down: downBeforeFees + registrationFee,
    monthly: Math.round(balance / terms.months),
    months: terms.months,
    total: downBeforeFees + registrationFee + balance,
    cashTotal: li.priceLocal + registrationFee,
  };
}

export function buyUsedCar(S, ref, opts = {}) {
  const li = usedListings(S).find(x => x.ref === ref);
  if (!li || li.sold) return { ok: false, msg: 'That car was sold. The lot changes month to month.' };
  if (S.player.age < 18) return { ok: false, msg: 'Must be 18+ to register a vehicle.' };
  if (opts.loan) {
    const q = usedLoanQuote(S, li);
    if (!q.eligible) return { ok: false, msg: q.reason };
  }
  const res = finalizeCarPurchase(S, {
    catalogId: li.car.id,
    name: `${li.label} (${li.manufYear}, used)`,
    tier: li.car.tier,
    class: li.car.class,
    body: li.car.body,
    colorHex: '#5B6470',          /* a used car comes as it is; paint is a flat used-lot grey */
    colorName: 'as seen',
    trimLabel: null,
    fullPrice: li.priceLocal,
    monthlyUpkeep: li.upkeepLocal,
    happinessBoost: Math.max(1, (li.car.hap || 2)), /* no new-car smell bonus */
  }, { useAutoLoan: !!opts.loan, usedCondition: li.condition, usedValue: li.priceLocal, manufYear: li.manufYear });
  if (!res.ok) return res;
  usedLotSales(S).refs.push(li.ref);
  recordJournal(S, `Bought a used ${li.manufYear} ${li.label} for ${formatMoney(li.priceLocal, S.country)} plus ${formatMoney(res.registrationFee || 0, S.country)} registration and tax (condition ${li.condition}/100).`, 'lifestyle');
  return { ok: true, msg: `Bought the used ${li.manufYear} ${li.label}!`, car: res.car };
}

/* People in the car on a family trip: the player, a living spouse at home,
   and children under 18 at home. Same relations idiom as childcareMonthlyCost. */
export function householdRidingSize(S) {
  let n = 1;
  const spouse = (S.relations?.spouseIds || [])
    .map(id => S.people?.[id])
    .find(sp => sp && sp.alive && sp.relationshipProgress?.stage !== 'separated' && (sp.residenceCountry || S.country) === S.country);
  if (spouse) n += 1;
  for (const id of (S.relations?.childIds || [])) {
    const c = S.people?.[id];
    if (c && c.alive && c.age < 18 && (c.residenceCountry || S.country) === S.country) n += 1;
  }
  return n;
}
