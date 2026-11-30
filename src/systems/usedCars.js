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
import { formatMoney } from '../data/countries.js';
import { CARS_MEGA_CATALOG, carSoldInCountry } from '../data/megaCarsAndShop.js';
import { finalizeCarPurchase, carDepreciationPct } from './economyEngine.js';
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
function usedPool(S) {
  return CARS_MEGA_CATALOG.filter(c => {
    if (c.class === 'hyper') return false;
    if (!carSoldInCountry(c, S.country)) return false;
    const newest = Math.min(c.yearTo, S.year - 1);
    const oldest = Math.max(c.yearFrom, S.year - MAX_USED_AGE);
    return oldest <= newest;
  });
}

/* One deterministic used listing. Returns null when the model had no sale
   year inside the age window (can happen for very new models). */
export function usedListingAt(S, car, slot) {
  /* the build year must be a year the model was actually made (yearFrom..yearTo) */
  const newest = Math.min(car.yearTo, S.year - 1);
  const oldest = Math.max(car.yearFrom, S.year - MAX_USED_AGE);
  if (oldest > newest) return null;
  const ageRoll = hash01(`${S.seed}|${car.id}|${S.year}|${S.month}|uage${slot}`);
  /* pick the build year INSIDE [oldest, newest]: subtracting a random age
     from the current year overshoots yearTo for models that ended production
     years ago (reviewer recheck, 272/1296 listings). */
  const manufYear = oldest + Math.floor(ageRoll * (newest - oldest + 1));
  const age = S.year - manufYear;
  const condRoll = hash01(`${S.seed}|${car.id}|${S.year}|${S.month}|ucond${slot}`);
  const condition = Math.round(42 + condRoll * 46); /* 42..88 */
  const dep = carDepreciationPct(car) / 100;
  const bookUsd = car.priceUsd2026 * Math.pow(1 - dep, age);
  const condFactor = clamp(0.85 + (condition - 65) / 100, 0.5, 1.15); /* TUNING, see header */
  const priceUsd2026 = bookUsd * condFactor;
  const priceLocal = Math.max(50, Math.round(convertCurrency(priceUsd2026, 'usa', S.country, S.year)));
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
  for (let slot = 0; slot < USED_COUNT * 3 && out.length < USED_COUNT; slot++) {
    const pick = Math.floor(hash01(`${S.seed}|${S.year}|${S.month}|uslot${slot}`) * pool.length);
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
  return `${li.age}-year-old ${li.label}: new it cost about ${formatMoney(Math.round(convertCurrency(li.car.priceUsd2026, 'usa', S.country, S.year)), S.country)} in today's money. It loses about ${dep}% a year, and this one's condition (${li.condition}/100) ${li.condition >= 65 ? 'lifts it a little above' : 'pulls it below'} that book value.`;
}

export function buyUsedCar(S, ref) {
  const li = usedListings(S).find(x => x.ref === ref);
  if (!li || li.sold) return { ok: false, msg: 'That car was sold. The lot changes month to month.' };
  if (S.player.age < 18) return { ok: false, msg: 'Must be 18+ to register a vehicle.' };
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
  }, { useAutoLoan: false, usedCondition: li.condition, usedValue: li.priceLocal });
  if (!res.ok) return res;
  usedLotSales(S).refs.push(li.ref);
  recordJournal(S, `Bought a used ${li.manufYear} ${li.label} for ${formatMoney(li.priceLocal, S.country)} (condition ${li.condition}/100).`, 'lifestyle');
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
