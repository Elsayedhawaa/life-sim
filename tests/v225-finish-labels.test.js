import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FINISHING_TIERS, finishTierLabel } from '../src/data/megaRealEstate.js';

// v2.25: Egyptian-market finish-grade names must not leak into other countries.

test('Egypt keeps authentic Egyptian finish labels', () => {
  const semi = FINISHING_TIERS.find(f => f.id === 'semi_finished');
  const sup = FINISHING_TIERS.find(f => f.id === 'super_lux');
  const ultra = FINISHING_TIERS.find(f => f.id === 'ultra_super_lux');
  assert.match(finishTierLabel(semi, 'egy'), /Mahara/);
  assert.match(finishTierLabel(sup, 'egy'), /Super Lux/);
  assert.match(finishTierLabel(ultra, 'egy'), /Ultra Super Lux/);
});

test('Brazil and other countries get neutral international labels', () => {
  const semi = FINISHING_TIERS.find(f => f.id === 'semi_finished');
  const sup = FINISHING_TIERS.find(f => f.id === 'super_lux');
  const ultra = FINISHING_TIERS.find(f => f.id === 'ultra_super_lux');
  for (const country of ['bra', 'usa', 'uae', 'gbr']) {
    assert.equal(finishTierLabel(semi, country), 'Semi-Finished (Wiring & Plaster)');
    assert.equal(finishTierLabel(sup, country), 'Premium Finish (Porcelain & Concealed Lighting)');
    assert.equal(finishTierLabel(ultra, country), 'Luxury Finish (Parquet, Marble & Central AC)');
    assert.doesNotMatch(finishTierLabel(semi, country), /Mahara/);
    assert.doesNotMatch(finishTierLabel(sup, country), /Super Lux/);
  }
});

test('tiers without labelIntl fall back to label everywhere', () => {
  for (const ft of FINISHING_TIERS) {
    if (!ft.labelIntl) {
      assert.equal(finishTierLabel(ft, 'bra'), ft.label);
      assert.equal(finishTierLabel(ft, 'egy'), ft.label);
    }
  }
  // neutral tiers stay identical across countries
  const std = FINISHING_TIERS.find(f => f.id === 'standard');
  const royal = FINISHING_TIERS.find(f => f.id === 'royal_smart');
  assert.equal(finishTierLabel(std, 'bra'), finishTierLabel(std, 'egy'));
  assert.equal(finishTierLabel(royal, 'bra'), finishTierLabel(royal, 'egy'));
});

test('no country (undefined) keeps the original label', () => {
  const semi = FINISHING_TIERS.find(f => f.id === 'semi_finished');
  assert.equal(finishTierLabel(semi, undefined), semi.label);
});

test('every tier still has an id and a non-empty label', () => {
  assert.equal(FINISHING_TIERS.length, 6);
  for (const ft of FINISHING_TIERS) {
    assert.ok(ft.id && ft.label.length > 0);
  }
});
