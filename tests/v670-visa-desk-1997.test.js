// v670 - the consular desk prints the year's fee, validity and rule code, not the 2026 sheet.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { CONSULAR_TOURIST_VISAS, consularVisaFor, consularVisasForYear } = await import('../src/systems/visaMigrationEngine.js');
const spec = id => CONSULAR_TOURIST_VISAS.find(v => v.id === id);

/* 1997: a US application cost $45 (State Department fee revision, 17 May 2002: "increase to $65 (from $45)"),
   and a UK visit visa cost GBP 33, unchanged from 1997 to 1 July 2002 (Hansard HL, 2 July 2002). */
const us97 = consularVisaFor(spec('us_b1b2'), 1997);
assert.equal(us97.feeAmount, 45); assert.equal(us97.feeCur, 'usa'); assert.equal(us97.feeIsGameFigure, false);
assert.equal(us97.validYears, 2, 'an Egyptian applicant in 1997 got two years, not ten');
assert.equal(us97.label, 'USA B1/B2 Visitor Visa');
assert.equal(us97.ruleCode, 'INA §214(b)');

const uk97 = consularVisaFor(spec('uk_visitor'), 1997);
assert.equal(uk97.feeAmount, 33); assert.equal(uk97.feeCur, 'gbr'); assert.equal(uk97.feeIsGameFigure, false);
assert.equal(uk97.validYears, 1, 'a 1997 UK visit visa was six months, recorded as the year it expires');
assert.equal(uk97.ruleCode, 'HC 395 para 41', 'the 1997 visitor rules, not Appendix V of 2015');

assert.equal(consularVisaFor(spec('schengen_c'), 1997).feeIsGameFigure, true);
assert.equal(consularVisaFor(spec('can_trv'), 1997).feeIsGameFigure, true);
assert.equal(consularVisaFor(spec('jpn_evisa'), 1997).label, 'Japan Tourist Visa (paper)', 'the eVisa is a 2023 product');

assert.equal(consularVisaFor(spec('us_b1b2'), 2026).feeAmount, 185);
assert.equal(consularVisaFor(spec('uk_visitor'), 2026).feeAmount, 145);
assert.equal(consularVisaFor(spec('us_b1b2'), 2026).label, 'USA B1/B2 10-Year');
assert.equal(consularVisasForYear(1997).length, CONSULAR_TOURIST_VISAS.length);

console.log('v670 visa desk ok: 1997 US $45 / UK GBP 33, 2026 unchanged, game figures marked in the data, never printed on the card');

/* the desk wants a trip, not a converted 2026 bank floor */
const { consularTripFunds, sponsorLetterAsk } = await import('../src/systems/visaMigrationEngine.js');
const S = { year: 1997, country: 'egy', money: { cash: 9000 }, legal: { citizenships: ['egy'], passports: [{ country: 'egy', expiresYear: 2005 }], touristVisas: [], residency: { kind: 'citizen' } }, career: {}, education: {}, relations: { spouseIds: [] }, people: {}, player: { age: 20 } };
const f97 = consularTripFunds(S, spec('us_b1b2'));
assert.equal(f97.days, 30);
assert.equal(f97.total, f97.oneWay * 2 + f97.daily * 30);
assert.ok(f97.total < 16426, 'a 1997 trip is not the converted 2026 bank floor');
assert.ok(sponsorLetterAsk(spec('uk_visitor')), 'the long routes name what a sponsor must state');
console.log('v670 trip funds ok: 1997 US trip', f97.total, 'EGP against the old 16,426 floor');
