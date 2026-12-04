// The 2026 showroom sold period money as 2026 money: a 1969 Fiat 128 at 1,500, a 1992 S600 at 95,000.
// Every sourced row is now its real period list price inflated with the US CPI-U annual average
// (Minneapolis Fed, "Consumer Price Index, 1913-", 2026 = 333.2). Discontinued pre-1990 models with
// no sourced price are off the catalogue. Everything else is untouched.
import assert from 'node:assert/strict';
import { CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';

const CPI_2026 = 333.2;
/* id, period list price, price year, CPI of that year */
const SOURCED = [["car_196", 1699, 1968, 34.8], ["car_793", 1699, 1968, 34.8], ["car_197", 2385, 1965, 31.5], ["car_663", 7463, 1955, 26.8], ["car_666", 3295, 1956, 27.2], ["car_202", 2693, 1958, 28.9], ["car_667", 2575, 1961, 29.9], ["car_774", 2995, 1965, 31.5], ["car_822", 2639, 1965, 31.5], ["car_647", 1798, 1966, 32.5], ["car_787", 1798, 1966, 32.5], ["car_662", 3513, 1967, 33.4], ["car_664", 6277, 1967, 33.4], ["car_668", 6800, 1967, 33.4], ["car_771", 2305, 1967, 33.4], ["car_201", 4360, 1968, 34.8], ["car_198", 1760, 1967, 33.4], ["car_661", 3122, 1969, 36.7], ["car_669", 3526, 1970, 38.8], ["car_805", 3526, 1970, 38.8], ["car_646", 1831, 1971, 40.5], ["car_200", 1831, 1971, 40.5], ["car_772", 2598, 1971, 40.5], ["car_660", 1973, 1972, 41.8], ["car_799", 2073, 1973, 44.4], ["car_764", 4100, 1972, 41.8], ["car_648", 3885, 1973, 44.4], ["car_199", 3885, 1973, 44.4], ["car_654", 2711, 1975, 53.8], ["car_676", 3330, 1975, 53.8], ["car_832", 10800, 1974, 49.3], ["car_678", 5357, 1977, 60.6], ["car_827", 5357, 1977, 60.6], ["car_675", 6131, 1979, 72.6], ["car_788", 6131, 1979, 72.6], ["car_686", 5158, 1981, 90.9], ["car_773", 11599, 1981, 90.9], ["car_677", 13570, 1982, 96.5], ["car_794", 7990, 1983, 99.6], ["car_659", 16430, 1984, 103.9], ["car_758", 23430, 1984, 103.9], ["car_682", 8683, 1984, 103.9], ["car_651", 6990, 1985, 107.6], ["car_653", 34700, 1986, 109.6], ["car_690", 13351, 1986, 109.6], ["car_833", 53475, 1986, 109.6], ["car_680", 5999, 1986, 109.6], ["car_683", 6550, 1986, 109.6], ["car_684", 4995, 1986, 109.6], ["car_765", 26990, 1987, 113.6], ["car_842", 30825, 1987, 113.6], ["car_681", 9839, 1987, 113.6], ["car_688", 12399, 1988, 118.3], ["car_689", 6595, 1988, 118.3], ["car_649", 14500, 1989, 124.0], ["car_800", 12345, 1990, 130.7], ["car_279", 12050, 1991, 136.2], ["car_704", 18698, 1991, 136.2], ["car_775", 21988, 1991, 136.2], ["car_283", 11385, 1992, 140.3], ["car_761", 127800, 1992, 140.3], ["car_280", 11198, 1993, 144.5], ["car_828", 21920, 1994, 148.2]];
const REMOVED = ["car_203", "car_281", "car_284", "car_650", "car_652", "car_655", "car_656", "car_657", "car_665", "car_670", "car_671", "car_672", "car_673", "car_674", "car_685", "car_687", "car_731", "car_733", "car_759", "car_760", "car_781", "car_782", "car_783", "car_789", "car_790", "car_806", "car_811", "car_817", "car_837"];
const KEPT_UNAUDITED = ["car_282", "car_400", "car_638", "car_658", "car_679", "car_691", "car_699", "car_700", "car_702", "car_703", "car_706", "car_732", "car_751", "car_767", "car_768", "car_776", "car_778", "car_779", "car_780", "car_784", "car_791", "car_795", "car_796", "car_801", "car_802", "car_803", "car_808", "car_809", "car_823", "car_824", "car_829", "car_830", "car_838", "car_839", "car_843"];

const byId = new Map(CARS_MEGA_CATALOG.map(c => [c.id, c]));
const inflated = (nominal, cpi) => Math.round(nominal * CPI_2026 / cpi / 100) * 100;

for (const [id, nominal, , cpi] of SOURCED) {
  const car = byId.get(id);
  assert.ok(car, `${id} is still in the catalogue`);
  const want = inflated(nominal, cpi);
  assert.equal(car.priceUsd2026, want, `${id} (${car.brandName} ${car.model}) is ${want} in 2026 dollars, not ${car.priceUsd2026}`);
  assert.notEqual(car.priceUsd2026, nominal, `${id} is not still carrying its period price`);
}

for (const id of REMOVED) assert.equal(byId.has(id), false, `${id} has no sourced price and stays off the lot`);

for (const id of KEPT_UNAUDITED) assert.ok(byId.has(id), `${id} is in production or newer than 1990 and is left alone`);

// Nothing in production is removed: the check that stopped the first draft deleting the Land Cruiser 70.
for (const c of CARS_MEGA_CATALOG) assert.ok(Number(c.priceUsd2026) > 0, `${c.id} has a price`);
assert.ok(byId.has('car_679') && byId.has('car_778') && byId.has('car_824'), 'Land Cruiser 70, Hilux and F-150 are still sold');

// The faults in one line each.
assert.equal(byId.get('car_200').priceUsd2026, 15100, 'the 1971 Fiat 128 is 15,100 in 2026 dollars, not 1,500');
assert.equal(byId.get('car_761').priceUsd2026, 303500, 'the 1992 S600 is 303,500 in 2026 dollars, not 95,000');
assert.equal(byId.get('car_663').priceUsd2026, 92800, 'the 1955 Gullwing is 92,800 in 2026 dollars, not 7,300');
