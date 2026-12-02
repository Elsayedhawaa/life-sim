/* ============================================================================
   The shop itself: its look, its seats, and the items on its menu.
   ----------------------------------------------------------------------------
   A cafe is a place before it is a P&L. Three looks, each with a one-off fit-out, a seat count, and two effects: what
   people pay for the same cup, and how many of them come. Seats cap how much the room can serve in a day; when the
   room is full the shop says so instead of quietly selling less.

   Prices and costs are the venture catalogue's own USD 2026 figures (data/ventureCatalog.js), converted by the game's
   own era and country conversion, so a 1997 Cairo espresso costs what it plausibly cost. Nothing here invents a price.

   Extra menu items are the same shape as the catalogue's, so the settlement treats a Turkish coffee exactly like an
   espresso: same elasticity model, same prep minutes, same role.
   ========================================================================== */

export const SHOP_TURNS_PER_DAY = 6;          /* how many times a seat serves in a day */
export const SHOP_DAYS = 30;
export const SEAT_FITOUT_USD_2026 = 220;      /* one more seat: table, chair, and the floor it needs */
export const MAX_SEATS = 80;

/* Online ordering. One off build, one month before it takes an order, and a courier cost on every order it brings.
   The share is orders the room would not otherwise have served, so the website adds sales instead of moving them. */
export const SHOP_WEB_COST_USD_2026 = 1800;
export const SHOP_WEB_LEAD_MONTHS = 1;
export const SHOP_WEB_ORDER_SHARE = 0.15;
export const SHOP_WEB_DELIVERY_USD_2026 = 0.9;

/* Is the website taking orders this month? Built, and past its lead time. */
export function shopWebLive(biz, now) {
  const w = biz && biz.shop && biz.shop.web;
  if (!w || !w.liveFrom) return false;
  if (!now) return !!w.live;
  return now.year > w.liveFrom.year || (now.year === w.liveFrom.year && now.month >= w.liveFrom.month);
}

/* Each look: what it costs to fit out, how many seats it gives, and its two effects. */
export const CAFE_LOOKS = [
  { id: 'plain', label: 'Plain room', fitOutUsd2026: 0, seats: 16, priceMult: 1, trafficMult: 1 },
  { id: 'tables', label: 'Café tables', fitOutUsd2026: 2500, seats: 24, priceMult: 1.05, trafficMult: 1.08 },
  { id: 'lounge', label: 'Lounge and sofas', fitOutUsd2026: 6000, seats: 36, priceMult: 1.12, trafficMult: 1.15 }
];

/* Egyptian cafe items that are not on the opening menu. Same fields as the venture catalogue, same USD 2026 basis. */
export const CAFE_MENU_EXTRAS = [
  { id: 'turkish_coffee', label: 'Turkish coffee', priceUsd2026: 2.0, unitCostUsd2026: 0.35, baselineUnitsPerMonth: 340, prepMinutes: 2, elasticity: -1.2, prepRole: 'barista' },
  { id: 'mint_tea', label: 'Mint tea', priceUsd2026: 1.6, unitCostUsd2026: 0.2, baselineUnitsPerMonth: 300, prepMinutes: 1, elasticity: -1.1, prepRole: 'barista' },
  { id: 'karkadeh', label: 'Karkadeh', priceUsd2026: 1.5, unitCostUsd2026: 0.2, baselineUnitsPerMonth: 180, prepMinutes: 1, elasticity: -1.1, prepRole: 'barista' },
  { id: 'sahlab', label: 'Sahlab', priceUsd2026: 2.4, unitCostUsd2026: 0.6, baselineUnitsPerMonth: 120, prepMinutes: 3, elasticity: -1, prepRole: 'barista' },
  { id: 'cheese_sandwich', label: 'Cheese sandwich', priceUsd2026: 3.2, unitCostUsd2026: 1.2, baselineUnitsPerMonth: 160, prepMinutes: 3, elasticity: -0.9, prepRole: 'waiter' },
  { id: 'feteer', label: 'Feteer meshaltet', priceUsd2026: 4.0, unitCostUsd2026: 1.5, baselineUnitsPerMonth: 90, prepMinutes: 5, elasticity: -0.9, prepRole: 'waiter' },
  { id: 'basbousa', label: 'Basbousa', priceUsd2026: 2.2, unitCostUsd2026: 0.7, baselineUnitsPerMonth: 110, prepMinutes: 1, elasticity: -0.9, prepRole: 'waiter' }
];

export const EXTRAS_BY_ID = Object.fromEntries(CAFE_MENU_EXTRAS.map(i => [i.id, i]));

/* A room he fits himself. Every seat costs what the Add seats button charges for one seat, so the room cannot be had for
   free; the money he puts in above that is the fittings, and the fittings are what buy the price and the custom. The two
   presets' own figures (+5%/+8% and +12%/+15%) are the anchors: one seat's money a seat is the plain end, two and a half
   is the rich end. */
export const ROOM_CURVE = {
  priceLow: 0.05,
  priceHigh: 0.12,
  customLow: 0.08,
  customHigh: 0.15,
  maxPrice: 0.25,
  maxCustom: 0.30
};

/* seats, the money he put into the room in his own money, and where the two presets sit in that same money. */
/* seats, the money he put into the room, and the two preset rates a seat in his own money. */
export function customRoomLift(seats, spendLocal, lowPerSeatLocal, highPerSeatLocal) {
  const n = Math.max(1, Number(seats) || 0);
  const perSeat = Math.max(0, Number(spendLocal) || 0) / n;
  const lowAt = Math.max(1, Number(lowPerSeatLocal) || 1);
  const highAt = Math.max(lowAt, Number(highPerSeatLocal) || lowAt);
  const { priceLow, priceHigh, customLow, customHigh, maxPrice, maxCustom } = ROOM_CURVE;
  const part = (atLow, atHigh) => {
    if (perSeat <= lowAt) return atLow * (perSeat / lowAt);
    return atLow + (atHigh - atLow) * Math.min(1, (perSeat - lowAt) / (highAt - lowAt));
  };
  const price = Math.min(maxPrice, Math.max(0, part(priceLow, priceHigh)));
  const custom = Math.min(maxCustom, Math.max(0, part(customLow, customHigh)));
  return { priceMult: 1 + price, trafficMult: 1 + custom, perSeat: Math.round(perSeat) };
}
