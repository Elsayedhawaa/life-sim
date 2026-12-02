import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ordinarySaleFor, apartmentsAllowed, landPriceRefusal, pairableLandRow, MIN_LISTINGS } from '../src/data/egyptDevelopmentCosts.js';
import { getMarket } from '../src/data/propertyMarket.js';
import { siteMargin, buildingValuation, buildKindBlocker } from '../src/systems/propertyDev.js';

const market = getMarket('egy', 2026, 'new_cairo');
const margin = (d, f) => siteMargin({ district: d, sizeSqm: 600, floors: f, country: 'egy', era: 2026 }, market, f, 'apartments');

test('v525: Cairo, New Cairo and Fifth Settlement are priced by one function, and the sale does not move with the floors', () => {
  for (const f of [5, 8]) {
    const keys = ['Cairo', 'New Cairo', 'Fifth Settlement', 'New Cairo / Fifth Settlement'].map(d => margin(d, f));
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

test('v525: a land price needs three listings behind it, set by count and not by a note', () => {
  assert.equal(MIN_LISTINGS, 3);
  assert.equal(pairableLandRow('Miami'), null);
  assert.equal(apartmentsAllowed('Miami').allowed, false);
  assert.match(apartmentsAllowed('Miami').reason, /no price there has more than one listing behind it/);
  assert.equal(apartmentsAllowed('Smouha').allowed, false);
  assert.match(apartmentsAllowed('Smouha').reason, /no price there has more than two listings behind it/);
  assert.equal(apartmentsAllowed('Maadi').allowed, false);
  assert.equal(apartmentsAllowed('Agami').allowed, true);
  assert.equal(apartmentsAllowed('Nasr City').allowed, true);
  assert.equal(apartmentsAllowed('Heliopolis').allowed, true);
});

test('v525: the same minimum applies to the sale side', () => {
  assert.ok((ordinarySaleFor('Cairo').listings || 0) >= MIN_LISTINGS);
  const z = apartmentsAllowed('Zamalek');
  assert.equal(z.allowed, false);
  assert.match(z.reason, /no count of plots for sale there is published/);
});

test('v525: every refusal is in player words, with no sheet, row or pairing', () => {
  for (const d of ['Smouha', 'Miami', 'Maadi', 'Zamalek', 'Sidi Gaber', 'Asafra', 'Maamura', 'San Stefano', 'Beit Al Watan', 'Downtown Cairo', 'Borg El Arab']) {
    const r = apartmentsAllowed(d);
    assert.equal(r.allowed, false, d);
    assert.doesNotMatch(r.reason, /\bsheet\b|\brows?\b|\bpairing\b|\bmodelled\b/i, d);
  }
});

test('v525: a refused district shows no margin, and the refusal names the district', () => {
  for (const d of ['Smouha', 'Miami']) {
    const m = margin(d, 5);
    assert.equal(m.marginPct, null);
    assert.ok(typeof m.reason === 'string' && /listing/i.test(m.reason));
    const blocker = buildKindBlocker(d, 'apartments', 5, 'egy', 2026);
    assert.match(blocker, /Apartments do not work on/);
    assert.doesNotMatch(blocker, /\bsheet\b|\brows?\b|\bpairing\b|\bmodelled\b/i);
  }
});
