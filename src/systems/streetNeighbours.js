/* THE BLOCK: the shops either side of his, as a cast rather than a menu.
   Muse's agenda, item 1, slice one (parent approved 11 Dec 2026): a business's
   premises gets a short list of neighbours - a type and a name drawn from the
   trade's own kinds, and how long each has been there - so the street reads as a
   place before anything about it moves a number. NO ECONOMICS: nothing here is
   read by a month, a price, a wage or a door. It is the cast.

   The block is derived, not stored. A neighbour is a function of the shop's own
   address (country, city, street, unit) and the game's seed, so the same shop on
   the same save always has the same neighbours, a moved shop has a new block, and
   no save needs a migration to gain one. */
import { hashSeed } from '../core/rng.js';
import { DISTRICT_CENSUS } from '../data/supermarketDemand.js';
import { cityForDistrict, shopRentFor, SHOP_RENT_REFERENCE } from '../data/propertyMarket.js';
/* NO IMPORT FROM businessPremises: that module reaches back into the event engine, and importing it here made
   eventsBusiness (which now names the rival off this block) initialise before BUSINESS_EVENTS and throw. The one
   thing needed from it is the street's own name, and unitStreet is two fields with one precedence rule (v865),
   which is repeated here rather than imported. */
const unitStreet = (unit) => (unit ? (unit.rentDistrict || unit.district || null) : null);

/* The kinds of shop that stand on a shopping street in this game's own trades,
   with the words a person would actually say for them. */
const BLOCK_TRADES = [
  ['bakery', 'Bakery'],
  ['bookstore', 'Bookshop'],
  ['salon', 'Hairdresser'],
  ['cafe', 'Coffee Shop'],
  ['retail', 'Grocer'],
  ['barber', 'Barber'],
  ['pharmacy', 'Pharmacy'],
  ['laundry', 'Laundry'],
  ['tailor', 'Tailor'],
  ['optician', 'Optician'],
  ['florist', 'Florist'],
  ['hardware', 'Hardware Shop'],
];

/* Family names to put over the door. The game already names its managers and its
   people from a pool; this is the smaller pool a row of shopfronts needs, and the
   block only ever reads a name, never a person record. */
const SHOP_SURNAMES = [
  'Fahmy', 'Mansour', 'Hassan', 'Salem', 'Naguib', 'Rashad', 'Kamel', 'Sorour',
  'Fikry', 'Habib', 'Bakr', 'Sharaf', 'Tawfik', 'Zaki', 'Riad', 'Ghali',
];

/* The most neighbours a card ever lists, so a street reads as a street and not as
   a directory. */
export const BLOCK_SIZE = 5;

/* Where the shop stands, in the one spelling every reader uses. */
export function blockAddress(biz) {
  const p = biz && biz.premises ? biz.premises : null;
  if (!p) return null;
  if (p.kind === 'home' || p.kind === 'unhoused') return null;
  const street = unitStreet(p) || p.district || null;
  return {
    country: String(biz.country || ''),
    city: String(biz.city || ''),
    street: street ? String(street) : '',
    unitId: String(p.unitId || ''),
  };
}

/* The shops on his block, left to right, stable for as long as he holds the unit. */
export function streetNeighbours(S, biz, count = BLOCK_SIZE) {
  const addr = blockAddress(biz);
  if (!addr) return [];
  const key = `${S && S.seed != null ? S.seed : 0}|block|${addr.country}|${addr.city}|${addr.street}|${addr.unitId}`;
  const out = [];
  const usedNames = new Set();
  const usedTrades = new Set();
  for (let i = 0; i < count; i++) {
    /* Two independent draws off the same stable hash: one picks the trade, one the
       family over the door. Re-rolling on a clash keeps the list from reading as two
       barbers with the same surname side by side, and the re-roll is stable too. */
    let pick = null;
    for (let attempt = 0; attempt < 12 && !pick; attempt++) {
      const h = hashSeed(`${key}|${i}|${attempt}`);
      const trade = BLOCK_TRADES[h % BLOCK_TRADES.length];
      const surname = SHOP_SURNAMES[(h >>> 8) % SHOP_SURNAMES.length];
      const name = `${surname} ${trade[1]}`;
      if (usedNames.has(name) || usedTrades.has(trade[0])) continue;
      pick = { tradeId: trade[0], trade: trade[1], name, years: 2 + ((h >>> 16) % 21) };
    }
    if (!pick) continue;
    usedNames.add(pick.name);
    usedTrades.add(pick.tradeId);
    out.push({
      id: `nb_${addr.unitId || addr.street || 'block'}_${i}`,
      ...pick,
      side: i % 2 === 0 ? 'left' : 'right',
    });
  }
  /* THE SAME-TRADE NEIGHBOUR IS A FACT ABOUT THE DISTRICT, NOT A COINCIDENCE. Where the district carries one, the block
     has a shop in his own line of business (the last row takes that trade, keeping its name and years); where it does
     not, none of the five does, and the block has no rival on it. */
  const ownTrade = blockTradeFor(biz && biz.typeId);
  if (ownTrade) {
    const carries = blockHasSameTradeNeighbour(S, biz);
    const has = out.some(n => n.tradeId === ownTrade);
    if (carries && !has && out.length) {
      const trade = BLOCK_TRADES.find(x => x[0] === ownTrade);
      if (trade) { const last = out[out.length - 1]; last.tradeId = trade[0]; last.trade = trade[1]; last.name = last.name.replace(/\s+\S+$/, '') + ' ' + trade[1]; }
    } else if (!carries && has) {
      const row = out.find(n => n.tradeId === ownTrade);
      const alt = BLOCK_TRADES.find(x => x[0] !== ownTrade && !out.some(n => n.tradeId === x[0]));
      if (row && alt) { row.tradeId = alt[0]; row.trade = alt[1]; row.name = row.name.replace(/\s+\S+$/, '') + ' ' + alt[1]; }
    }
  }
  return out;
}

/* WHICH SHOP ON THE BLOCK TRADES AGAINST HIM (slice two, 11 Dec 2026). The rival the business events
   introduce used to arrive from nowhere - "a rival has opened right next door" with no shop behind the
   words - while the block already had five shops with names over the doors. The block now says which of
   them is the one he trades against: the neighbour in the same line of business where there is one, and
   otherwise the nearest substitute, chosen the same stable way as the rest of the cast. Nothing here
   moves a number; the event that already moves the takings names this shop instead of inventing one. */
const TRADE_FOR_TYPE = {
  bakery: 'bakery', bookstore: 'bookstore', salon: 'salon', barber: 'barber',
  cafe: 'cafe', roastery_chain: 'cafe', restaurant: 'cafe',
  retail: 'retail', retail_shop: 'retail', supermarket: 'retail', fruit_stall: 'retail',
  pharmacy: 'pharmacy', laundry: 'laundry', tailor: 'tailor', optician: 'optician',
};
export function blockTradeFor(typeId) { return TRADE_FOR_TYPE[String(typeId || '')] || null; }

export function blockCompetitor(S, biz) {
  const block = streetNeighbours(S, biz);
  if (!block.length) return null;
  const want = blockTradeFor(biz && biz.typeId);
  const sameLine = want ? block.find(n => n.tradeId === want) : null;
  /* NO SHOP IN HIS LINE ON THE BLOCK MEANS NO RIVAL ON THE BLOCK. Muse's ruling (11 Dec 2026): a rival on every block is
     a tax, a rival on some blocks is a location decision. This used to fall back to the first neighbour, which put a rival
     on every street whatever the district held; the fallback is gone, and the launch card says which of the two a player
     is walking into before he signs. */
  return sameLine || null;
}

/* DOES THIS BLOCK CARRY A SHOP IN HIS OWN LINE OF BUSINESS? (Muse's ruling, relayed 11 Dec 2026: a rival on every
   block is a tax, a rival on some blocks is a location decision.) The answer is a function of what the record already
   holds - the district's own census population against the median of the districts in that city - and not a table of
   typed percentages per district. A dense district supports more shops of each kind, so a same-trade neighbour stands
   there; a thin one does not. Where a city has no census row at all the answer is no, and the card says there is no
   direct competitor rather than inventing one. TRADE MIX IS NOT IN THE RECORD: the census holds population per
   district and nothing about what trades stand there, so nothing here pretends to read a mix. */
export function cityDistrictMedian(city, country) {
  const pops = [];
  for (const [name, row] of Object.entries(DISTRICT_CENSUS)) {
    if (!row || !(Number(row.pop) > 0)) continue;
    if (!city) { pops.push(Number(row.pop)); continue; }
    let c = null;
    try { c = cityForDistrict(name, country || null, 2026); } catch (_e) { c = null; }
    if (String(c || '').toLowerCase() === String(city).toLowerCase()) pops.push(Number(row.pop));
  }
  if (!pops.length) return null;
  pops.sort((a, b) => a - b);
  const mid = Math.floor(pops.length / 2);
  return pops.length % 2 ? pops[mid] : (pops[mid - 1] + pops[mid]) / 2;
}
/* THE SAME DENSITY RULE, READ FROM THE PREMISES RECORD WHERE THERE IS NO CENSUS (Muse's ruling, relayed 12 Dec 2026).
   A city with no census row - Manchester and Edinburgh in this game - used to answer "no same-trade neighbour" and so
   no rival at all: the game went quiet exactly where the player travelled to feel a new place. The rule does not change.
   What changes is where the reading comes from: the shop's own city carries a sourced shop rent per square metre, and
   that rent against the national median from the same index is the same ratio >= 1 test the census path uses. Nothing
   here invents a census figure - the rent rows are the index rows the property desk already prices with - and the card
   labels the street "not on the census" so the player knows the neighbour is derived from the rent record rather than
   counted. A city with no rent row either reads no term at all and still has no rival: silence is for an empty record. */
export function premisesDensity(S, biz) {
  const p = (biz && biz.premises) || {};
  const city = String((biz && biz.city) || p.city || '');
  const country = String((biz && biz.country) || '');
  if (!city || !country) return null;
  const ref = SHOP_RENT_REFERENCE[country];
  if (!ref || !(Number(ref.perSqmMonth) > 0)) return null;
  let row = null;
  try { row = shopRentFor(city, country); } catch (_e) { row = null; }
  if (!row || !(Number(row.perSqmMonth) > 0)) return null;
  const ratio = Number(row.perSqmMonth) / Number(ref.perSqmMonth);
  return {
    city, district: String(p.rentDistrict || p.district || ''), median: Number(ref.perSqmMonth), pop: Number(row.perSqmMonth),
    ratio, carries: ratio >= 1, basis: 'premises',
    why: "street not on the census: the city's shop rent against the national median",
    rentSource: row.source || null, referenceSource: ref.source || null,
  };
}

export function districtDensity(S, biz) {
  const p = (biz && biz.premises) || {};
  const city = String((biz && biz.city) || p.city || '');
  const country = String((biz && biz.country) || '');
  const district = String(p.rentDistrict || p.district || '');
  const median = cityDistrictMedian(city, country);
  /* NO CENSUS FOR THIS CITY: the same rule reads the premises record instead, and says so. */
  if (!(median > 0)) return premisesDensity(S, biz) || { city, district, median: null, pop: null, ratio: null, carries: false, basis: 'none', why: 'no census row and no rent row for this city' };
  let pop = null;
  if (district) {
    const hit = Object.entries(DISTRICT_CENSUS).find(([k]) => String(k).toLowerCase() === district.toLowerCase());
    if (hit && Number(hit[1].pop) > 0) pop = Number(hit[1].pop);
  }
  /* no district on the record: the shop is read at its city's median, the same reading the door uses for a shop with no
     street, so the two cannot disagree about how busy this shop's block is. */
  const readAt = pop == null ? median : pop;
  const ratio = readAt / median;
  return { city, district, median, pop: readAt, ratio, carries: ratio >= 1, why: pop == null ? 'city median (no district on the record)' : 'district census' };
}
export function blockHasSameTradeNeighbour(S, biz) {
  const d = districtDensity(S, biz);
  return !!(d.carries && blockTradeFor(biz && biz.typeId));
}
