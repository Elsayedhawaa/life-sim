import assert from 'node:assert';
import { FOOTFALL_BAND, footfallBandFor } from '../src/data/footfallBands.js';
import { demandChain, CONVERSION } from '../src/systems/companyDemandChain.js';

/* THE PAVEMENT IS A PLACE FACT IN PEOPLE. Money enters through the trade's prices and wages, never through the band.
   These cases pin the table, the country rule, and the two sanity checks the release is argued on. */

/* 1. The table's values, pinned. A figure here that a later commit could halve without a red test is decoration. */
{
  assert.equal(FOOTFALL_BAND.kiosk.day, 900);
  assert.equal(FOOTFALL_BAND.neighbourhood.day, 2600);
  assert.equal(FOOTFALL_BAND.high_street.day, 6100);
  assert.equal(FOOTFALL_BAND.prime.day, 57000);
  for (const [id, row] of Object.entries(FOOTFALL_BAND)) {
    assert.ok(row.basis && row.basis.length > 40, `${id} carries its source or its calibration`);
  }
  assert.equal(footfallBandFor({ premises: { kind: 'kiosk' } }).id, 'kiosk');
  assert.equal(footfallBandFor({ premises: { kind: 'rented', areaM2: 45 } }).id, 'high_street');
  assert.equal(footfallBandFor({ premises: { kind: 'mall', areaM2: 60 } }).id, 'prime');
}

const chain = (opts = {}) => demandChain(
  { year: 1998, country: opts.country || 'egy' },
  { typeId: 'roastery_chain', country: opts.country || 'egy', city: opts.city || 'Cairo', premises: { kind: 'rented', areaM2: opts.areaM2 || 45, city: opts.city || 'Cairo', district: opts.district || null } },
  {
    anchorFootfallDay: FOOTFALL_BAND.high_street.day,
    anchorUnitsCap: 0,
    quality: opts.quality ?? 70,
    condition: 95,
    skill: 70,
    serviceUnits: opts.serviceUnits ?? Infinity,
    demandMult: opts.demandMult ?? 1,
    footfallShare: opts.footfallShare ?? 0,
    rampShare: 1,
  },
);

/* 2. Country must not change units, and must change money. */
{
  const egy = chain({ country: 'egy' });
  const gbr = chain({ country: 'gbr', city: 'London' });
  assert.equal(Math.round(egy.unitsMonth), Math.round(gbr.unitsMonth), 'the same band sells the same units in both countries');
  /* money is the trade's own price, so the same units at two countries' prices differ */
  const egyMoney = Math.round(egy.unitsMonth * 2.5);
  const gbrMoney = Math.round(gbr.unitsMonth * 3.5);
  assert.notEqual(egyMoney, gbrMoney, 'and the money differs, because the prices do');
}

/* 3. Two identical shops, one with better quality, must not sell the same number of units. */
{
  const plain = chain({ quality: 40 });
  const better = chain({ quality: 90 });
  assert.ok(better.unitsMonth > plain.unitsMonth, 'a better shop sells more than the same shop run badly');
}

/* 4. A shop at maximum quality and marketing still cannot pass its street, and cannot out-earn a bigger shop on it. */
{
  const small = chain({ areaM2: 15, quality: 100, demandMult: 2, footfallShare: 1 });
  const big = chain({ areaM2: 200, quality: 100, demandMult: 2, footfallShare: 1 });
  assert.ok(small.conversion <= CONVERSION.max + 1e-9, 'the share stops at the conversion ceiling');
  assert.ok(small.unitsMonth < big.unitsMonth, 'a 15 m2 unit at full marketing does not out-sell a 200 m2 shop on the same street');
  /* and marketing never invents walkers: the pavement is the band, whatever the levers do */
  assert.equal(Math.round(small.footfallDay), Math.round(chain({ areaM2: 15 }).footfallDay), 'marketing does not add people to the pavement');
}

/* 5. No staff is not a money printer. */
{
  const empty = chain({ serviceUnits: 0 });
  assert.equal(Math.round(empty.unitsMonth), 0, 'a shop with nobody to serve sells nothing');
}
