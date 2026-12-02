/* v495 REPAIR RESOLUTION. The repair card must charge the headline part for the car's own class on every class,
   and must never answer with an accessory row (rear pads, a rear disc set, a mount, a respray) just because that
   row happened to come first in the sheet. The resolution is one band vocabulary, exact band first, then the
   nearest band that actually prices the repair, with the catch-all "all" band last. */
import { EGY_REPAIR_ROWS, REPAIR_BAND_FOR_CLASS, repairBandFor, repairQuoteFor, repairsForBand } from '../src/data/egyptRepairCosts.js';

const CLASSES = ['econ', 'compact', 'mid', 'suv', 'exec', 'lux', 'sport', 'hyper', 'ev', 'truck'];
const REPAIRS = [...new Set(EGY_REPAIR_ROWS.map(r => r.repair))];
let fail = 0;
const ok = (cond, msg) => { if (!cond) { fail++; console.log('FAIL ' + msg); } };

ok(REPAIRS.length === 11, `expected 11 repairs, got ${REPAIRS.length}`);

/* every repair, every class: a row comes back, it is not an accessory, and the item names the part charged for */
for (const cls of CLASSES) {
  const band = repairBandFor(cls);
  ok(!!band, `${cls}: no band`);
  const listed = repairsForBand(band).map(x => x.repair);
  for (const repair of REPAIRS) {
    const q = repairQuoteFor(repair, band);
    ok(!!q, `${cls} (${band}) / ${repair}: no row`);
    if (!q) continue;
    ok(!q.accessory, `${cls} (${band}) / ${repair}: accessory row "${q.item}"`);
    ok(typeof q.item === 'string' && q.item.trim().length > 0, `${cls} / ${repair}: row names no part`);
    ok(q.total > 0, `${cls} / ${repair}: total ${q.total}`);
    ok(listed.includes(repair), `${cls} (${band}) / ${repair}: missing from the list the card renders`);
  }
  /* the part named must belong to the repair asked for: no row may answer a different repair */
  for (const repair of REPAIRS) {
    const q = repairQuoteFor(repair, band);
    if (q) ok(q.repair === repair, `${cls} / ${repair}: resolved to a ${q.repair} row`);
  }
}

/* the four cases the review found: compact must price the real part, not an accessory and not nothing */
const compact = repairBandFor('compact');
const ac = repairQuoteFor('AC compressor', compact);
ok(ac && ac.partsLow === 10200 && ac.partsHigh === 14950, `compact AC compressor parts are ${ac && ac.partsLow} to ${ac && ac.partsHigh}, sheet says 10,200 to 14,950`);
ok(ac && ac.total === Math.round(Math.round((10200 + 14950) / 2) * 1.4), `compact AC compressor total is ${ac && ac.total}, expected parts midpoint plus the 40% labour allowance`);
ok(ac && /compressor/i.test(ac.item), `compact AC compressor item is "${ac && ac.item}"`);
const discs = repairQuoteFor('Brake discs', compact);
ok(discs && /front discs/i.test(discs.item), `compact brake discs item is "${discs && discs.item}"`);
ok(discs && discs.partsLow === 1900 && discs.partsHigh === 3050, `compact brake discs parts are ${discs && discs.partsLow} to ${discs && discs.partsHigh}, sheet front discs 1,900 to 3,050`);
const shocks = repairQuoteFor('Suspension / shock absorbers', compact);
ok(shocks && /front shocks/i.test(shocks.item), `compact suspension item is "${shocks && shocks.item}"`);
ok(shocks && shocks.partsLow === 1990 && shocks.partsHigh === 8250, `compact suspension parts are ${shocks && shocks.partsLow} to ${shocks && shocks.partsHigh}, sheet front shocks 1,990 to 8,250`);
const rad = repairQuoteFor('Radiator', compact);
ok(!!rad, 'compact radiator vanished');
ok(rad && /radiator/i.test(rad.item), `compact radiator item is "${rad && rad.item}"`);

/* the catch-all band is a last resort, never a first match: a class with its own priced row never uses "all" */
for (const cls of CLASSES) {
  const band = repairBandFor(cls);
  for (const repair of REPAIRS) {
    const q = repairQuoteFor(repair, band);
    if (!q) continue;
    const exact = EGY_REPAIR_ROWS.some(r => r.repair === repair && r.band === band && !r.accessory);
    if (exact) ok(q.band === band, `${cls} (${band}) / ${repair}: used band ${q.band} while an exact row exists`);
    ok(q.band !== 'all' || !EGY_REPAIR_ROWS.some(r => r.repair === repair && r.band !== 'all' && !r.accessory),
      `${cls} / ${repair}: fell through to the catch-all while a real band row exists`);
  }
}

/* one vocabulary: every class maps to a band the sheet actually uses */
const BANDS = new Set(EGY_REPAIR_ROWS.map(r => r.band));
for (const cls of CLASSES) ok(BANDS.has(repairBandFor(cls)), `${cls}: band ${repairBandFor(cls)} is not a sheet band`);
for (const cls of Object.keys(REPAIR_BAND_FOR_CLASS)) ok(BANDS.has(REPAIR_BAND_FOR_CLASS[cls]), `${cls}: band ${REPAIR_BAND_FOR_CLASS[cls]} is not a sheet band`);

console.log(fail === 0 ? `v495 repair resolution ok: ${REPAIRS.length} repairs x ${CLASSES.length} classes` : `${fail} failures`);
if (fail) process.exit(1);
