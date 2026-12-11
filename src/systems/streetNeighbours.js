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
  /* no shop in the same line of business on this block: the rival is the one whose door faces his, which
     is the first neighbour, and the caller says "the shop that trades against you" rather than a trade. */
  return sameLine || block[0];
}
