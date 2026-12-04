// v670: the car's operating licence is one charge with two eras, and the card prints one line, never both. Before 2018 it
// is the flat band by engine capacity from item 8(a) of Law 147 of 1984; from 2018 it is the table Law 153 of 2018 put in
// its place. A layer whose own figure is not published for a year says so instead of borrowing the 2026 sheet.
import assert from 'node:assert/strict';
import { registrationRenewalFor, egyLicenceForYear, renewalLinesInEra } from '../src/data/egyptCarFees.js';

const line = (r, id) => r.lines.find(l => l.id === id);

// 1) the pre-2018 bands, exactly as the law states them, by engine capacity and nothing else
const bands = [[1000, 16], [1001, 23], [1300, 23], [1301, 25], [1600, 25], [1601, 120], [2000, 120], [2001, 280], [2500, 280], [2501, 500]];
for (const [cc, fee] of bands) assert.equal(egyLicenceForYear({ engineCc: cc, priceLocal: 600000, modelYear: 1997, year: 1997 }).amount, fee, `${cc}cc in 1997`);

// 2) 2,500cc and over splits on the model year, and only there
assert.equal(egyLicenceForYear({ engineCc: 2600, priceLocal: 600000, modelYear: 1979, year: 1997 }).amount, 350, '2500cc made before 1980');
assert.equal(egyLicenceForYear({ engineCc: 2600, priceLocal: 600000, modelYear: 1980, year: 1997 }).amount, 500, '2500cc made 1980 or later');

// 3) a 1997 car pays the band once, and the traffic tax and the premium are named as unpublished rather than scaled
const y1997 = registrationRenewalFor({ engineCc: 1600, priceLocal: 600000, modelYear: 1990, year: 1997 });
assert.equal(line(y1997, 'licence').amount, 25, 'a 1600cc car in 1997 pays 25');
assert.equal(y1997.lines.filter(l => l.id === 'licence').length, 1, 'the licence appears once');
assert.equal(line(y1997, 'traffic').amount, null, 'the traffic tax has no published 1997 figure');
assert.equal(line(y1997, 'insurance').amount, null, 'the premium has no published 1997 figure');
assert.equal(line(y1997, 'smart').amount, 0, 'no smart transport fee before Law 1 of 2021');
assert.equal(y1997.total, 25, 'the 1997 receipt is the band alone');
assert.equal(y1997.complete, false);

// 4) a 2018 car pays the 2018 table once, complete
const y2018 = registrationRenewalFor({ engineCc: 1600, priceLocal: 600000, modelYear: 2018, year: 2018 });
assert.equal(line(y2018, 'licence').amount, 750, 'the 2018 table for 1331-1630cc');
assert.equal(line(y2018, 'smart').amount, 0, 'still no smart fee in 2018');
assert.equal(y2018.complete, true);

// 5) no year in the playable range prints two licence lines
for (let y = 1984; y <= 2026; y++) {
  const r = registrationRenewalFor({ engineCc: 1600, priceLocal: 600000, modelYear: y - 1, year: y });
  assert.equal(r.lines.filter(l => l.id === 'licence').length, 1, `one licence line in ${y}`);
}

// 6) the 15-year halving belongs to the 2018 table only, never to the flat band
assert.equal(egyLicenceForYear({ engineCc: 1600, priceLocal: 600000, modelYear: 1982, year: 1997 }).amount, 25, 'the flat band is not halved for age');
assert.equal(line(registrationRenewalFor({ engineCc: 1600, priceLocal: 600000, modelYear: 1990, year: 2018 }), 'licence').amount, 375, 'the 2018 table is halved for a car 15 years or older');

// 7) a dated line is not converted into the era's money; only the lines read from the modern sheet are
const era = renewalLinesInEra(y1997, 0.0551);
assert.equal(era.lines.find(l => l.id === 'licence').amount, 25, '25 pounds in 1997 stays 25');
assert.equal(era.total, 25);
const era2018 = renewalLinesInEra(registrationRenewalFor({ engineCc: 1600, priceLocal: 600000, modelYear: 2018, year: 2018 }), 0.5);
assert.equal(era2018.lines.find(l => l.id === 'licence').amount, 750, 'the dated 2018 licence is not halved again');
assert.equal(era2018.lines.find(l => l.id === 'traffic').amount, 22.5, 'the traffic tax is converted');

// 8) nothing is published before the law
assert.equal(egyLicenceForYear({ engineCc: 1600, priceLocal: 600000, modelYear: 1980, year: 1983 }), null);

console.log('v670-vehicle-licence ok: 1997 receipt', y1997.total, 'EGP, 2018 receipt', y2018.total, 'EGP');
