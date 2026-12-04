// A car's priceUsd2026 is its US list price in nominal dollars of the year it went on sale, and the game charges
// it as it stands (convertCurrency is an exchange rate, not CPI). The first draft inflated 63 rows to 2026
// dollars and a US player in 1996 would have paid 61,100 for a Z3 that listed at 28,750.
import assert from 'node:assert/strict';
import { CARS_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import { showroomCarQuote } from '../src/systems/completeLifeSystems.js';
import { convertCurrency } from '../src/data/economy.js';
import { carOnShowroomFloor } from '../src/data/megaCarsAndShop.js';

/* id, period list price in nominal dollars, price year */
const SOURCED = [["car_196", 1699, 1968], ["car_793", 1699, 1968], ["car_197", 2385, 1965], ["car_663", 7463, 1955], ["car_666", 3295, 1956], ["car_202", 2693, 1958], ["car_667", 2575, 1961], ["car_774", 2995, 1965], ["car_822", 2639, 1965], ["car_647", 1798, 1966], ["car_787", 1798, 1966], ["car_662", 3513, 1967], ["car_664", 6277, 1967], ["car_668", 6800, 1967], ["car_771", 2305, 1967], ["car_201", 4360, 1968], ["car_198", 1760, 1967], ["car_661", 3122, 1969], ["car_669", 3526, 1970], ["car_805", 3526, 1970], ["car_646", 1831, 1971], ["car_200", 1831, 1971], ["car_772", 2598, 1971], ["car_660", 1973, 1972], ["car_799", 2073, 1973], ["car_764", 4100, 1972], ["car_648", 3885, 1973], ["car_199", 3885, 1973], ["car_654", 2711, 1975], ["car_676", 3330, 1975], ["car_832", 10800, 1974], ["car_678", 5357, 1977], ["car_827", 5357, 1977], ["car_675", 6131, 1979], ["car_788", 6131, 1979], ["car_686", 5158, 1981], ["car_773", 11599, 1981], ["car_677", 13570, 1982], ["car_794", 7990, 1983], ["car_659", 16430, 1984], ["car_758", 23430, 1984], ["car_682", 8683, 1984], ["car_651", 6990, 1985], ["car_653", 34700, 1986], ["car_690", 13351, 1986], ["car_833", 53475, 1986], ["car_680", 5999, 1986], ["car_683", 6550, 1986], ["car_684", 4995, 1986], ["car_765", 26990, 1987], ["car_842", 30825, 1987], ["car_681", 9839, 1987], ["car_688", 12399, 1988], ["car_689", 6595, 1988], ["car_649", 14500, 1989], ["car_800", 12345, 1990], ["car_279", 12050, 1991], ["car_704", 18698, 1991], ["car_775", 21988, 1991], ["car_283", 11385, 1992], ["car_761", 127800, 1992], ["car_280", 11198, 1993], ["car_828", 21920, 1994], ["car_282", 32900, 1996], ["car_400", 28750, 1996], ["car_768", 90300, 1996], ["car_802", 32000, 2000], ["car_801", 17455, 1999], ["car_803", 60000, 1991]];
const REMOVED = ["car_203", "car_281", "car_284", "car_650", "car_652", "car_655", "car_656", "car_657", "car_665", "car_670", "car_671", "car_672", "car_673", "car_674", "car_685", "car_687", "car_731", "car_733", "car_759", "car_760", "car_781", "car_782", "car_783", "car_789", "car_790", "car_806", "car_811", "car_817", "car_837"];
const KEPT_UNAUDITED = ["car_638", "car_658", "car_679", "car_691", "car_699", "car_700", "car_702", "car_703", "car_706", "car_732", "car_751", "car_767", "car_776", "car_778", "car_779", "car_780", "car_784", "car_791", "car_795", "car_796", "car_808", "car_809", "car_823", "car_824", "car_829", "car_830", "car_838", "car_839", "car_843"];

const byId = new Map(CARS_MEGA_CATALOG.map(c => [c.id, c]));

for (const [id, nominal, year] of SOURCED) {
  const car = byId.get(id);
  assert.ok(car, `${id} is still in the catalogue`);
  assert.equal(car.priceUsd2026, nominal, `${id} (${car.brandName} ${car.model}) is its ${year} list price ${nominal}, not ${car.priceUsd2026}`);
}
for (const id of REMOVED) assert.equal(byId.has(id), false, `${id} has no sourced price and stays off the lot`);
for (const id of KEPT_UNAUDITED) assert.ok(byId.has(id), `${id} is left alone`);
for (const c of CARS_MEGA_CATALOG) assert.ok(Number(c.priceUsd2026) > 0, `${c.id} has a price`);
assert.ok(byId.has('car_679') && byId.has('car_778') && byId.has('car_824'), 'Land Cruiser 70, Hilux and F-150 are still sold');

// The number the card shows is the number charged, and a US buyer pays the row.
const usa = { country: 'usa', year: 1996, player: { age: 30 }, money: { cash: 1e6 } };
const z3 = showroomCarQuote(usa, 'car_400');
assert.equal(z3.ok, true);
assert.equal(z3.fullPrice, 28750, 'a US player buying the 1996 Z3 pays its 1996 list price, 28,750');
assert.equal(z3.fullPrice, Math.round(convertCurrency(byId.get('car_400').priceUsd2026, 'usa', 'usa', 1996)), 'card and charge are the same call');
const gullwing = showroomCarQuote({ ...usa, year: 1955 }, 'car_663');
assert.equal(gullwing.fullPrice, 7463, 'the 1955 Gullwing is 7,463 dollars in 1955');

// A 1968 list price is not a new car in 1997: the Beetle (1,699 in 1968, sold to 2003) is off the 1997 floor.
const beetle = byId.get('car_196');
assert.equal(carOnShowroomFloor(beetle, 1997), false, 'the 1968 Beetle price is not a new car in 1997');
assert.equal(carOnShowroomFloor(beetle, 1972), true);
assert.equal(showroomCarQuote(usa, 'car_196').ok, false, 'no quote for a new 1968-priced Beetle in 1996');
assert.equal(carOnShowroomFloor(byId.get('car_400'), 2002), true, 'the Z3 is still new in 2002, its last year');
assert.equal(carOnShowroomFloor(byId.get('car_679'), 1997), true, 'rows without a price year are not gated');
console.log('c-used-catalog-real-money: ok');
