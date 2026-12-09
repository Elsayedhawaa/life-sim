// v670 - A CONSULTATION IS NOT A CHECK-UP WITH TESTS.
// The medical panel charged a consultation at healthcare.checkup2026 (1,800 EGP in Egypt) through the CPI deflator:
// 163 EGP private in 1997 against a real 10-15, and 2,970 in 2026 against a real 500-1,000. The tests are their own
// line items, so the visit is now priced from sourced anchors, with the CPI series shaping the curve between them and
// the curve scaled to land on both ends (the reviewer's rule, 4 December 2026).
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { consultationFeeLocal, publicConsultationFeeLocal, consultationBasis, CONSULTATION_ANCHORS, PUBLIC_CONSULTATION_ANCHORS } = await import('../src/data/consultationFees.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { visitHospitalCheckup } = await import('../src/systems/healthDirectorEngine.js');

/* the anchors land exactly, in the year's own money */
assert.equal(consultationFeeLocal('egy', 1997), 10, '1997 anchor');
assert.equal(consultationFeeLocal('egy', 2024), 400, '2024 anchor');
assert.equal(consultationFeeLocal('egy', 2026), 500, '2026 anchor');
assert.equal(CONSULTATION_ANCHORS.egy.length, 3, 'three sourced anchors, no invented ones');

/* outside the anchors the nearest one is carried, and the card says so */
assert.equal(consultationFeeLocal('egy', 1960), 10, 'before 1997 the 1997 figure is carried');
assert.equal(consultationFeeLocal('egy', 2035), 500, 'after 2026 the 2026 figure is carried');
assert.ok(/held at its 1997 figure/.test(consultationBasis('egy', 1990)), 'the basis says it is held');

/* between them the curve bends with prices: it must rise every step, and it must not be a straight line */
const years = [1997, 2000, 2005, 2010, 2014, 2018, 2022, 2024];
const curve = years.map(y => consultationFeeLocal('egy', y));
assert.ok(curve.every((v, i) => i === 0 || v >= curve[i - 1]), 'the fee never falls: ' + curve.join(','));
assert.ok(curve.every((v, i) => i === 0 || (i === curve.length - 1 ? true : v > curve[i - 1] || v === curve[i - 1])), 'monotone');
const straight = (y) => Math.round(10 + (400 - 10) * (y - 1997) / (2024 - 1997));
assert.notEqual(consultationFeeLocal('egy', 2005), straight(2005), 'the curve is shaped by prices, not drawn straight');
assert.ok(/consumer price index/.test(consultationBasis('egy', 2005)), 'the card says what moved it');

/* country gaps A: every country has modelled anchors from its own
   healthcare row; Egypt's sourced anchors above are untouched */
assert.equal(consultationFeeLocal('gbr', 2026), 180, 'gbr modelled private fee is its own checkup2026');
assert.ok(consultationFeeLocal('gbr', 1997) > 0 && consultationFeeLocal('gbr', 1997) < 180, 'gbr 1997 fee is era-shaped, not 2026 nominal');

/* what the player is charged */
const at = (year, sector, country = 'egy') => {
  const S = createNewLifeState({ country, seed: 9 }); ensureExtendedState(S);
  S.year = year; S.month = 4; S.player.age = 30; S.money.cash = 1e6;
  const before = S.money.cash; visitHospitalCheckup(S, sector); return before - S.money.cash;
};
assert.equal(at(1997, 'private'), 10, '1997 private consultation is the sourced figure, not 163');
assert.equal(at(1997, 'public'), 1, '1997 public consultation is the state ticket, not 55% of a private fee');
assert.equal(at(2026, 'private'), 500, '2026 private consultation is the specialist floor, not 2,970');
assert.equal(at(2026, 'public'), 15, '2026 public is the state fee, not 275');
assert.ok(at(1997, 'private') < at(2005, 'private') && at(2005, 'private') < at(2018, 'private'), 'a 1997 life pays less than a 2005 life, which pays less than 2018');

/* the public ticket is its own series, never a percentage of the private fee */
assert.equal(publicConsultationFeeLocal('egy', 1997), 1, '1997 public ticket: 1 EGP under the tariff of 1997');
assert.equal(publicConsultationFeeLocal('egy', 2024), 15, '2024 public clinic fee for a GP: 15 EGP');
assert.equal(publicConsultationFeeLocal('egy', 2026), 15, 'the 2024 GP figure is carried into 2026');
assert.ok(publicConsultationFeeLocal('egy', 1997) < consultationFeeLocal('egy', 1997) / 5, 'the state ticket is far below a private fee in 1997');
assert.equal(publicConsultationFeeLocal('gbr', 2026), 36, 'gbr modelled public fee is checkup2026 x 0.20 patient-share floor, era-rounded');

/* the check-up constant is still the check-up price, and a minor still pays nothing */
const kid = createNewLifeState({ country: 'egy', seed: 9 }); ensureExtendedState(kid);
kid.year = 1997; kid.month = 4; kid.player.age = 12; kid.money.cash = 1e6;
const before = kid.money.cash; visitHospitalCheckup(kid, 'private'); assert.equal(before - kid.money.cash, 0, 'a minor pays nothing');
console.log('v670 consultation fee: 10 in 1997, 400 in 2024, 500 in 2026, CPI-shaped between, modelled anchors outside Egypt');
