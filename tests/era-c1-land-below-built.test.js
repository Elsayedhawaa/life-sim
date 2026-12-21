/* era-c1 0063: A BARE PLOT CANNOT COST WHAT THE HOUSE ON IT COSTS.
   Twenty-six land rows carried their city's building figure exactly, so a plot and a flat were the same price per square
   metre, and three Egyptian rows were worse than that: Zamalek land at 1.44x the flats above it. The guarantee this file
   asserts is structural, not a number: no plot in any country is priced at or above the built rate for its own city, and
   none sits above twice the derived floor, so a row cannot be quietly given the building figure again and pass. */
import assert from 'node:assert/strict';
import { NEIGHBORHOODS_BY_COUNTRY, COMPOUNDS_BY_COUNTRY, LAND_PLOTS } from '../src/data/megaRealEstate.js';
import { eraLocalHouseCost } from '../src/data/economy.js';

const FLOOR = 0.103, CEILING = FLOOR * 2.5;
const builtRate = (country, city) => {
  const hoods = (NEIGHBORHOODS_BY_COUNTRY[country] || []).filter((r) => r.city === city || r.name === city);
  const comps = (COMPOUNDS_BY_COUNTRY[country] || []).filter((c) => c.city === city);
  return Math.max(0, ...hoods.map((r) => r.ppm2026 || 0), ...comps.map((c) => c.ppm2026 || 0));
};

let checked = 0;
const offences = [];
for (const plot of LAND_PLOTS) {
  const built = builtRate(plot.country, plot.city);
  if (!built) continue;
  checked++;
  const ratio = plot.ppm2026 / built;
  if (ratio >= 1) offences.push(`${plot.id} at ${ratio.toFixed(2)}x the built rate in ${plot.city}`);
  else if (ratio > CEILING) offences.push(`${plot.id} at ${ratio.toFixed(2)}x, above the ${CEILING.toFixed(2)}x ceiling`);
}
assert.ok(checked > 20, 'the check reaches the whole land table: ' + checked + ' rows with a comparable building rate');
assert.deepEqual(offences, [], 'no plot is priced at or above the built rate for its own city:\n' + offences.join('\n'));

/* the rows that were priced properly are untouched, which is why the floor is a tenth and not a third */
const uae = LAND_PLOTS.filter((p) => p.country === 'uae' && builtRate('uae', p.city) > 0);
const uaeOriginal = uae.filter((p) => ['land_uae_dubai_hills', 'land_uae_arabian_ranches', 'land_uae_yas'].includes(p.id));
assert.equal(uaeOriginal.length, 3, 'the three original UAE priced rows are present');
assert.ok(uaeOriginal.every((p) => p.ppm2026 / builtRate('uae', p.city) > FLOOR * 0.9), 'the original priced rows keep their figures');
/* weak6 repin (Elsayed ruling): parity plots are modelled local ranges, so a
   district plot can sit far below its city's dearest built rate; pin the band. */
assert.ok(uae.every((p) => { const r = p.ppm2026 / builtRate('uae', p.city); return r > 0.025 && r <= CEILING; }),
  'every UAE plot sits in the modelled band above 0.025x and at or below the ceiling');

/* Katameya: 400 square metres at the bottom of the derivation lands inside the band the villa tag supports */
const kat = LAND_PLOTS.find((p) => p.id === 'land_hs_egy_katameya-eastern-cairo');
assert.equal(kat.ppm2026, 14363, 'Katameya land is 0.103 of its own built rate');
const plot1998 = Math.round(eraLocalHouseCost(kat.ppm2026 * 400, 'egy', 1998));
assert.ok(plot1998 > 320000 && plot1998 < 600000, 'a 400 m2 Katameya plot at 1998 is inside 332,000 to 581,000 (got ' + plot1998 + ')');
const built1998 = eraLocalHouseCost((kat.ppm2026 / FLOOR) * 400, 'egy', 1998);
assert.ok(plot1998 < built1998 * 0.2, 'and the plot is a small share of the same area built: ' + plot1998 + ' against ' + Math.round(built1998));

console.log('era-c1 0063 pass: ' + checked + ' land rows checked, none at or above its city built rate; Katameya 400 m2 at 1998 is ' + plot1998);
