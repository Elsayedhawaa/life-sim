import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ordinarySaleFor, apartmentsAllowed, landPriceRefusal, pairableLandRow, MIN_LISTINGS } from '../src/data/egyptDevelopmentCosts.js';
import { getMarket } from '../src/data/propertyMarket.js';
import { siteMargin, buildingValuation, buildKindBlocker, MARGIN_FLOOR_PCT } from '../src/systems/propertyDev.js';

const market = getMarket('egy', 2026, 'new_cairo');
const margin = (d, f) => siteMargin({ district: d, sizeSqm: 600, floors: f, country: 'egy', era: 2026 }, market, f, 'apartments');

test('v525: Cairo, New Cairo and Fifth Settlement are priced by one function, and the sale does not move with the floors', () => {
  for (const f of [5, 8]) {
    /* TEST UPDATED FOR THE v661 CITY-LEVEL RULING, NOT A FAULT FIXED (parent, 4 Dec 2026). The old line put 'Cairo' in the list that must price
       exactly like New Cairo. v661 rules that a city name spanning several districts is a city-level request: 'Cairo' reads the city land
       median, 31,500 per plot m2, while New Cairo and Fifth Settlement keep their own sourced row, 20,176 (margin 10.6% against 23.1%).
       Sale (35,100) and build cost (9,850) per m2 are still one function for all four, so those stay asserted for Cairo; land and margin are
       asserted for the three district names, and Cairo's land is asserted to be the city median. */
    const keys = ['New Cairo', 'Fifth Settlement', 'New Cairo / Fifth Settlement'].map(d => margin(d, f));
    const cairo = margin('Cairo', f);
    assert.equal(cairo.salePerSqm, keys[0].salePerSqm);
    assert.equal(cairo.buildPerSqm, keys[0].buildPerSqm);
    /* v902 - MOVED WITH THE REASON (parent, 7 Dec 2026). The city figure was a median recomputed from the district rows,
       which came out 31,500 and disagreed with the figure the sheet documents for Cairo, 20,176. The code now reads the
       documented figure. Cairo's own landBasis says its 20,176 is the live New Cairo listing median, so a city-wide Cairo
       request is an estimate and the card says so; Alexandria's figure is the median of its own nine district rows and is
       not marked. */
    assert.equal(cairo.landPerPlotSqm, 20176);
    assert.equal(cairo.estimate, true, 'a city-wide Cairo request is an estimate: the sheet takes its figure from New Cairo');
    assert.equal(keys[0].landPerPlotSqm, 20176);
    for (const m of keys) {
      assert.equal(m.marginPct, keys[0].marginPct);
      assert.equal(m.salePerSqm, keys[0].salePerSqm);
      assert.equal(m.landPerPlotSqm, keys[0].landPerPlotSqm);
      assert.equal(m.buildPerSqm, keys[0].buildPerSqm);
    }
  }
  assert.equal(margin('Fifth Settlement', 5).salePerSqm, margin('Fifth Settlement', 8).salePerSqm);
  assert.equal(margin('Fifth Settlement', 5).salePerSqm, 35100);
  assert.equal(margin('Cairo', 5).salePerSqm, 35100);
});

test('v525: the building plan blends to the district ask at five floors and at eight, not to a per-floor drift', () => {
  for (const f of [5, 8]) {
    const v = buildingValuation({ district: 'Fifth Settlement', sizeSqm: 600, floors: f, country: 'egy', era: 2026, buildKind: 'apartments' });
    assert.equal(Math.round(v.saleValue / v.netArea), 35100);
  }
});

test('v525: a published district figure is a price; a single listing and a fringe handful are not', () => {
  assert.equal(MIN_LISTINGS, 3);
  /* a row with no published count is a published district figure, so it can carry a price */
  assert.ok(pairableLandRow('Zamalek'));
  assert.equal(apartmentsAllowed('Zamalek').allowed, true);
  assert.ok(pairableLandRow('Maadi'));
  assert.equal(apartmentsAllowed('Maadi').allowed, true);
  /* one seller's single listing is never a district price */
  assert.equal(pairableLandRow('Miami'), null);
  assert.equal(apartmentsAllowed('Miami').allowed, false);
  assert.match(apartmentsAllowed('Miami').reason, /single listing/);
  assert.equal(apartmentsAllowed('Sidi Gaber').allowed, false);
  assert.match(apartmentsAllowed('Sidi Gaber').reason, /single listing/);
  /* a fringe handful and a villa street are not ordinary building land */
  assert.equal(apartmentsAllowed('Smouha').allowed, false);
  assert.match(apartmentsAllowed('Smouha').reason, /fringe or a villa street/);
  assert.equal(apartmentsAllowed('Agami').allowed, true);
  assert.equal(apartmentsAllowed('Nasr City').allowed, true);
});

test('v525: the same rule on the sale side, and a single flat listing refuses', () => {
  assert.ok((ordinarySaleFor('Cairo').listings || 0) >= MIN_LISTINGS);
  assert.equal(apartmentsAllowed('Fifth Settlement').allowed, true);
});

test('v525: every refusal is in player words, with no sheet, row or pairing', () => {
  for (const d of ['Smouha', 'Miami', 'Sidi Gaber', 'San Stefano', 'Asafra', 'Maamura', 'Rushdy', 'Beit Al Watan']) {
    const r = apartmentsAllowed(d);
    assert.equal(r.allowed, false, d);
    assert.doesNotMatch(r.reason, /\bsheet\b|\brows?\b|\bpairing\b|\bmodelled\b/i, d);
  }
});

test('v525: a margin under -40% refuses by name instead of printing the number', () => {
  assert.equal(MARGIN_FLOOR_PCT, -40);
  /* v903 - MOVED, WITH THE REASON (parent, 7 Dec 2026). The floor was calibrated against a sale side taken from the
     district's RESALE asks. The sale side is now the city new-build ask, a higher figure, so a pairing that used to be
     refused on that alone now clears the floor and shows a margin. Agami is that case. Nasr City and Maadi still refuse,
     because their land really is villa-priced (84,033 and 108,018 a plot m2), so the floor keeps a case to test. */
  const agami = margin('Agami', 5);
  assert.ok(agami.marginPct != null && agami.marginPct > MARGIN_FLOOR_PCT, 'v903: Agami clears the floor on the new-build sale side: ' + agami.marginPct);
  assert.equal(buildKindBlocker('Agami', 'apartments', 5, 'egy', 2026), null, 'v903: and it is no longer refused in words');
  for (const d of ['Nasr City', 'Maadi']) {
    const m = margin(d, 5);
    assert.equal(m.marginPct, null, d);
    assert.equal(m.reason, 'the land there is priced for villas, not for flats', d);
    assert.match(buildKindBlocker(d, 'apartments', 5, 'egy', 2026), /the land there is priced for villas, not for flats/);
  }
  /* inside the band, the number is shown, however thin */
  for (const d of ['Heliopolis', 'Mohandessin', 'Zamalek']) {
    const m = margin(d, 5);
    assert.equal(typeof m.marginPct, 'number', d);
    assert.ok(m.marginPct > MARGIN_FLOOR_PCT, d);
  }
});

test('v525: a district with no price of its own is priced on its city, and says so', () => {
  /* Sidi Gaber has one land listing: the plot is priced on Alexandria's asking median, labelled */
  const g = margin('Sidi Gaber', 5);
  assert.equal(g.landOwn, false);
  assert.equal(g.landCity, 'Alexandria');
  assert.ok(g.landCityListings > 1);
  assert.equal(g.saleOwn, true);
  assert.equal(typeof g.marginPct, 'number');
  /* a district with its own published figure never sees the fallback */
  const nc = margin('New Cairo / Fifth Settlement', 5);
  assert.equal(nc.landOwn, true);
  assert.equal(nc.saleOwn, true);
  /* the -40% floor still refuses the pairings the sources do not support */
  assert.ok(margin('Agami', 5).marginPct != null, 'v903: Agami clears the floor on the new-build sale side');
  /* and a district whose city has no flat figure still refuses by name */
  assert.match(buildKindBlocker('Mansoura', 'apartments', 5, 'egy', 2026), /No sourced land price|No published street sale price/);
});

test('v525: a Greater Cairo city with no land rows of its own borrows Cairo, labelled', async () => {
  const pm = await import('../src/data/propertyMarket.js');
  const pd = await import('../src/systems/propertyDev.js');
  const z = pm.saleForDistrict('Sheikh Zayed');
  assert.equal(z.cityFallback, true);
  assert.equal(z.cityName, 'Greater Cairo');
  assert.ok(z.listings > 0 && z.date);
  const land = pm.landFor('Sheikh Zayed');
  assert.ok(land && land.perPlotSqm > 0);
  const districts = pd.developDistricts({ country: 'egy', city: 'Giza', year: 2026 }, 'Giza');
  assert.ok(districts.length >= 3, 'Giza has districts to build in');
  assert.ok(districts.every(d => !d.premium));
  /* a city with no honest basis is left empty rather than borrowing a market it is not in */
  assert.equal(pd.developDistricts({ country: 'egy', city: 'Mansoura', year: 2026 }, 'Mansoura').length, 0);
  assert.equal(pm.saleForDistrict('Mansoura'), null);
});
