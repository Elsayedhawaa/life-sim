/* v494 REPAIR PARTS PRICES, EGYPT, from the reviewer's sheet of 2 Dec 2026.
   Every row is a PARTS price with its source and its read date. No Egyptian dealer publishes a labour rate: the sheet
   checked dealers and parts retailers and found labour unpublished for all twelve repairs. So a repair here is parts plus
   a labour allowance that is OUR ASSUMPTION, and the card says exactly that next to the number.
   Exhaust is left out: the sheet found nothing datable for it, and an estimate in its place would be an invented price.
   Bodywork and paint are the 2025 independent-workshop figures and are dated as such on the card. */

import { eraLocalCost } from './economy.js';

export const EGY_REPAIR_SOURCE = 'Egyptian parts retailers (Auto Spare, Beringy, Agyad, Tawfikia, Yourparts, Garagila), read 2 Dec 2026';
export const EGY_LABOUR_NOTE = 'No Egyptian dealer or workshop chain publishes a labour rate, so the labour part here is one flat allowance we assume, not a sourced figure and not a per-repair estimate.';
export const EGY_LABOUR_SHARE = 0.4;

export const EGY_REPAIR_ROWS = [
  { repair: "Brake pads", band: 'economy', item: "Front pads, aftermarket", low: 450, high: 650, priceType: "parts only", source: "auto-drives.com /brake-pads/ (prices read from Auto Spare product pages)", sourceDate: "16 Sep 2026" },
  { repair: "Brake pads", band: 'compact', item: "Front pads, aftermarket", low: 500, high: 2600, priceType: "parts only", source: "auto-drives.com /brake-pads/ (prices read from Auto Spare product pages)", sourceDate: "16 Sep 2026" },
  { repair: "Brake pads", band: 'mid', item: "Front pads, aftermarket", low: 500, high: 1800, priceType: "parts only", source: "auto-drives.com /brake-pads/ (prices read from Auto Spare product pages)", sourceDate: "16 Sep 2026" },
  { repair: "Brake pads", band: 'all', item: "Front pads, dealer-branded (Mobis/GM/SAIC)", low: 2300, high: 4200, priceType: "parts only", source: "auto-drives.com /brake-pads/ (prices read from Auto Spare product pages)", sourceDate: "16 Sep 2026" },
  { repair: "Brake pads", band: 'all', item: "Rear pads or shoes", accessory: true, low: 500, high: 2200, priceType: "parts only", source: "auto-drives.com /brake-pads/ (prices read from Auto Spare product pages)", sourceDate: "16 Sep 2026" },
  { repair: "Brake discs", band: 'economy_compact', item: "Front discs (pair)", low: 1150, high: 1600, priceType: "parts only", source: "auto-drives.com /car-brakes/", sourceDate: "5 Oct 2026" },
  { repair: "Brake discs", band: 'compact_mid', item: "Front discs (pair)", low: 1900, high: 3050, priceType: "parts only", source: "auto-drives.com /car-brakes/", sourceDate: "5 Oct 2026" },
  { repair: "Brake discs", band: 'all', item: "Rear disc set", accessory: true, low: 1200, high: 5100, priceType: "parts only", source: "auto-drives.com /car-brakes/", sourceDate: "5 Oct 2026" },
  { repair: "Clutch", band: 'compact', item: "Clutch kit", low: 2875, high: 2875, priceType: "parts only", source: "auto-drives.com /clutch-problems/ (Agyad, Auto Spare, Autofaz, N Auto Express, Ahmed Ibrahim)", sourceDate: "12 Oct 2026" },
  { repair: "Clutch", band: 'compact', item: "Clutch kit", low: 2750, high: 4700, priceType: "parts only", source: "auto-drives.com /clutch-problems/ (Agyad, Auto Spare, Autofaz, N Auto Express, Ahmed Ibrahim)", sourceDate: "12 Oct 2026" },
  { repair: "Clutch", band: 'mid', item: "Clutch kit", low: 3900, high: 3900, priceType: "parts only", source: "auto-drives.com /clutch-problems/ (Agyad, Auto Spare, Autofaz, N Auto Express, Ahmed Ibrahim)", sourceDate: "12 Oct 2026" },
  { repair: "Clutch", band: 'all', item: "Release bearing", accessory: true, low: 220, high: 900, priceType: "parts only", source: "auto-drives.com /clutch-problems/ (Agyad, Auto Spare, Autofaz, N Auto Express, Ahmed Ibrahim)", sourceDate: "12 Oct 2026" },
  { repair: "Alternator", band: 'compact', item: "Complete new alternator", low: 9600, high: 9600, priceType: "parts only", source: "auto-drives.com /car-alternator/ (Auto Spare and other Egyptian stores)", sourceDate: "Sep 2026" },
  { repair: "Alternator", band: 'all', item: "New complete alternator, general floor", low: 5700, high: 5700, priceType: "parts only", source: "auto-drives.com /car-alternator/ (Auto Spare and other Egyptian stores)", sourceDate: "Sep 2026" },
  { repair: "Alternator", band: 'all', item: "Repair parts (regulator, pulley, belt)", accessory: true, low: 300, high: 1750, priceType: "parts only", source: "auto-drives.com /car-alternator/ (Auto Spare and other Egyptian stores)", sourceDate: "Sep 2026" },
  { repair: "Starter", band: 'economy_compact', item: "Complete new starter", low: 1000, high: 2500, priceType: "used/imported asking price", source: "auto-drives.com /starter-motor/ (Beringy, Auto Spare, Agyad, Dubizzle)", sourceDate: "29 Sep 2026" },
  { repair: "Starter", band: 'chinese', item: "Complete new starter", low: 2725, high: 3540, priceType: "parts only", source: "auto-drives.com /starter-motor/ (Beringy, Auto Spare, Agyad, Dubizzle)", sourceDate: "29 Sep 2026" },
  { repair: "Starter", band: 'compact', item: "Complete new starter, imported original", low: 2700, high: 2700, priceType: "parts only", source: "auto-drives.com /starter-motor/ (Beringy, Auto Spare, Agyad, Dubizzle)", sourceDate: "29 Sep 2026" },
  { repair: "Starter", band: 'all', item: "Solenoid / drive gear", accessory: true, low: 204, high: 850, priceType: "parts only", source: "auto-drives.com /starter-motor/ (Beringy, Auto Spare, Agyad, Dubizzle)", sourceDate: "29 Sep 2026" },
  { repair: "Radiator", band: 'economy', item: "Radiator", low: 1500, high: 2300, priceType: "parts only", source: "auto-drives.com /car-radiator/ (Auto Spare)", sourceDate: "16 Sep 2026" },
  { repair: "Radiator", band: 'compact_mid', item: "Radiator", low: 1750, high: 4600, priceType: "parts only", source: "auto-drives.com /car-radiator/ (Auto Spare)", sourceDate: "16 Sep 2026" },
  { repair: "Radiator", band: 'mid', item: "Radiator", low: 2790, high: 12820, priceType: "parts only", source: "auto-drives.com /car-radiator/ (Auto Spare)", sourceDate: "16 Sep 2026" },
  { repair: "Suspension / shock absorbers", band: 'economy', item: "Front shocks (pair)", low: 1500, high: 5300, priceType: "parts only", source: "auto-drives.com /car-suspension/ (Auto Spare)", sourceDate: "16 Sep 2026" },
  { repair: "Suspension / shock absorbers", band: 'compact_mid', item: "Front shocks (pair)", low: 1990, high: 8250, priceType: "parts only", source: "auto-drives.com /car-suspension/ (Auto Spare)", sourceDate: "16 Sep 2026" },
  { repair: "Suspension / shock absorbers", band: 'economy', item: "Rear shocks (pair)", low: 1650, high: 5500, priceType: "parts only", source: "auto-drives.com /car-suspension/ (Auto Spare)", sourceDate: "16 Sep 2026" },
  { repair: "Suspension / shock absorbers", band: 'compact_mid', item: "Rear shocks (pair)", low: 1950, high: 6100, priceType: "parts only", source: "auto-drives.com /car-suspension/ (Auto Spare)", sourceDate: "16 Sep 2026" },
  { repair: "Suspension / shock absorbers", band: 'all', item: "Mounts, tie-rod ends, wheel bearings", accessory: true, low: 250, high: 2500, priceType: "parts only", source: "auto-drives.com /car-suspension/ (Auto Spare)", sourceDate: "16 Sep 2026" },
  { repair: "AC compressor", band: 'economy', item: "Compressor", low: 6000, high: 7200, priceType: "parts only", source: "auto-drives.com /car-ac-compressor/ (autospare.com.eg)", sourceDate: "28 Oct 2026" },
  { repair: "AC compressor", band: 'compact_mid', item: "Compressor", low: 10200, high: 14950, priceType: "parts only", source: "auto-drives.com /car-ac-compressor/ (autospare.com.eg)", sourceDate: "28 Oct 2026" },
  { repair: "AC compressor", band: 'large_suv', item: "Compressor", low: 12200, high: 17800, priceType: "parts only", source: "auto-drives.com /car-ac-compressor/ (autospare.com.eg)", sourceDate: "28 Oct 2026" },
  { repair: "AC compressor", band: 'all', item: "Control valve / pulley (cheaper fixes)", accessory: true, low: 340, high: 2450, priceType: "parts only", source: "auto-drives.com /car-ac-compressor/ (autospare.com.eg)", sourceDate: "28 Oct 2026" },
  { repair: "Timing belt", band: 'economy_compact', item: "Belt only", low: 600, high: 1400, priceType: "parts only", source: "auto-drives.com /timing-belt/ (Auto Spare, Tawfiqia, Ahmed Ibrahim, nautoexpress)", sourceDate: "26 Sep 2026" },
  { repair: "Timing belt", band: 'compact', item: "Belt + bearing kit", low: 1600, high: 2950, priceType: "parts only", source: "auto-drives.com /timing-belt/ (Auto Spare, Tawfiqia, Ahmed Ibrahim, nautoexpress)", sourceDate: "26 Sep 2026" },
  { repair: "Timing belt", band: 'mid', item: "Belt + bearing kit", low: 3510, high: 7410, priceType: "parts only", source: "auto-drives.com /timing-belt/ (Auto Spare, Tawfiqia, Ahmed Ibrahim, nautoexpress)", sourceDate: "26 Sep 2026" },
  { repair: "Battery", band: 'all', item: "Battery, 60-65 Ah lead-acid", low: 2670, high: 3395, priceType: "parts only", source: "auto-drives.com /best-car-battery-70ah/ (Garagila)", sourceDate: "23 Sep 2026" },
  { repair: "Battery", band: 'all', item: "Battery, 70-74 Ah AGM", low: 4160, high: 9492, priceType: "parts only", source: "auto-drives.com /best-car-battery-70ah/ (Garagila)", sourceDate: "23 Sep 2026" },
  { repair: "Bodywork & paint (minor knock)", band: 'economy', item: "Dent repair on one panel", low: 500, high: 2000, priceType: "workshop service price", source: "Al Aseel body shop, published price list", sourceDate: "17 Aug 2025" },
  { repair: "Bodywork & paint (minor knock)", band: 'large_suv', item: "Dent repair on one panel", low: 1500, high: 5000, priceType: "workshop service price", source: "Al Aseel body shop, published price list", sourceDate: "17 Aug 2025" },
  { repair: "Bodywork & paint (minor knock)", band: 'all', item: "Fender dent repair", low: 400, high: 1200, priceType: "workshop service price", source: "Al Aseel body shop, published price list", sourceDate: "6 Aug 2025" },
  { repair: "Bodywork & paint (minor knock)", band: 'all', item: "Paint one panel", accessory: true, low: 400, high: 900, priceType: "workshop service price", source: "Egyin, painting-cost article", sourceDate: "Dec 2025" },
  { repair: "Bodywork & paint (minor knock)", band: 'all', item: "Full-car respray", accessory: true, low: 3000, high: 8000, priceType: "workshop service price", source: "Al Aseel body shop, published price list", sourceDate: "6 Aug 2025" },
];

/* A car in the workshop is out of use. No Egyptian source publishes turnaround, so these days are our assumption too, and the
   card says so beside them. */
export const EGY_REPAIR_WAIT_DAYS = {
  'Brake pads': 1, 'Brake discs': 1, 'Battery': 1, 'Alternator': 2, 'Starter': 2, 'Radiator': 2,
  'AC compressor': 3, 'Clutch': 3, 'Suspension / shock absorbers': 3, 'Timing belt': 3, 'Bodywork & paint (minor knock)': 7
};

export const EGY_TYRE_SOURCE = 'auto-drives.com tyre prices (Black Circles, Tamco, Saad Aman Hurghada), read 11 Nov 2026';
export const EGY_TYRE_FITTING = { '15': 90, '16': 90, below: 65 };

export const EGY_TYRE_SIZES = [
  { size: "185/65 R15", fits: "Nissan Sunny, Corolla base", low: 2046, high: 6146, setLow: 8259, setHigh: 24584, fitting: 90 },
  { size: "195/65 R15", fits: "Toyota Corolla Active", low: 2240, high: 6062, setLow: 8960, setHigh: 24248, fitting: 90 },
  { size: "205/55 R16", fits: "Corolla Comfort/Smart, Optra", low: 2352, high: 6354, setLow: 9408, setHigh: 25416, fitting: 90 },
  { size: "175/70 R13", fits: "Very small hatchbacks", low: 1700, high: 4965, setLow: 6800, setHigh: 19860, fitting: 65 },
];


/* One resolution rule for every repair on every class: exact band first, then the nearest band on the ladder, and only a
   headline row (never an accessory) unless the repair has no headline row at all. A repair with no row anywhere returns
   null, so the card shows no price rather than a borrowed one. */
export function resolveRepairRow(repair, band) {
  const rows = EGY_REPAIR_ROWS.filter(r => r.repair === repair);
  if (!rows.length) return null;
  const headline = rows.filter(isHeadline);
  const pool = headline.length ? headline : rows;
  const exact = pool.find(r => r.band === band);
  if (exact) return exact;
  const at = BAND_LADDER.indexOf(band);
  if (at >= 0) {
    for (let step = 1; step < BAND_LADDER.length; step++) {
      for (const dir of [-1, 1]) {
        const b = BAND_LADDER[at + step * dir];
        if (!b) continue;
        const hit = pool.find(r => r.band === b);
        if (hit) return hit;
      }
    }
  }
  return pool.find(r => r.band === 'all') || null;
}

/* Parts midpoint plus the disclosed labour allowance. A band with no row for that repair gets no price rather than a figure
   borrowed from another class. */
export function repairQuoteFor(repair, band) {
  const row = resolveRepairRow(repair, band);
  if (!row) return null;
  const partsMid = Math.round((row.low + row.high) / 2);
  const labour = Math.round(partsMid * EGY_LABOUR_SHARE);
  return { repair, band: row.band, item: row.item, accessory: !!row.accessory, partsLow: row.low, partsHigh: row.high, partsMid, labour, total: partsMid + labour, source: row.source, sourceDate: row.sourceDate, priceType: row.priceType, waitDays: EGY_REPAIR_WAIT_DAYS[repair] || 0 };
}

/* The sheet is read at 2026 prices. A repair charged in 1986 must be 1986 money: this scales a quote by the same
   single price index every other cost in the game uses, so parts, labour and the total stay on one scale and the card
   and the charge can never disagree. */
export function repairQuoteForYear(quote, countryId, year) {
  if (!quote) return null;
  const at = (n) => eraLocalCost(n, countryId, year);
  const partsLow = at(quote.partsLow), partsHigh = at(quote.partsHigh);
  const partsMid = Math.round((partsLow + partsHigh) / 2);
  const labour = Math.round(partsMid * EGY_LABOUR_SHARE);
  return { ...quote, partsLow, partsHigh, partsMid, labour, total: partsMid + labour };
}

export function repairsForBand(band) {
  const names = [...new Set(EGY_REPAIR_ROWS.map(r => r.repair))];
  return names.map(n => ({ repair: n, quote: repairQuoteFor(n, band) })).filter(x => x.quote);
}

export function tyreSetFor(size) {
  const row = EGY_TYRE_SIZES.find(t => t.size === size) || null;
  if (!row) return null;
  const fitting = row.size.includes("R15") ? EGY_TYRE_FITTING["15"] : row.size.includes("R16") ? EGY_TYRE_FITTING["16"] : EGY_TYRE_FITTING.below;
  return { ...row, fitting, fittedSetLow: row.setLow + fitting * 4, fittedSetHigh: row.setHigh + fitting * 4 };
}

/* The game's car classes, mapped onto the sheet's bands. The sheet names Egyptian models per band, so this mapping is a
   judgment in the same way the service mapping is. */
export const REPAIR_BAND_FOR_CLASS = {
  econ: 'economy', compact: 'compact_mid', mid: 'mid', suv: 'compact_mid', exec: 'large_suv',
  lux: 'large_suv', sport: 'large_suv', hyper: 'large_suv', ev: 'compact_mid', truck: 'large_suv'
};
export const repairBandFor = (classId) => REPAIR_BAND_FOR_CLASS[String(classId || '').toLowerCase()] || 'compact_mid';

/* The sheet's bands, cheapest to dearest. A repair resolves to its own band, and only then walks outward along this ladder,
   so a class the sheet never priced gets the nearest band rather than whichever row happened to come first in the file. */
const BAND_LADDER = ['economy', 'economy_compact', 'compact', 'chinese', 'compact_mid', 'mid', 'large_suv'];

/* A row marked accessory is a side part (rear pads, a release bearing, a control valve), never the headline repair. It is
   never returned for a repair that has any headline row at all. */
const isHeadline = (r) => !r.accessory;
