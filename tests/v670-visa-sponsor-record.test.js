// v670 - the sponsor is a named record the desk reads, not an inference.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { CONSULAR_TOURIST_VISAS, sponsorCandidates, consularTripFunds, applyConsularTouristVisa } = await import('../src/systems/visaMigrationEngine.js');
const spec = id => CONSULAR_TOURIST_VISAS.find(v => v.id === id);

function base() {
  const S = createNewLifeState({ country: 'egy', seed: 7 });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 1997; S.month = 4;
  S.money.cash = 200000; S.money.savings = 50000;
  S.legal.passports = [{ country: 'egy', issuedYear: 1995, expiresYear: 2002 }];
  S.legal.touristVisas = [];
  S.career.employed = true; S.career.job = { title: 'Clerk', employer: 'Firm', monthlyGross: 900, track: 'business', level: 0, monthsInRole: 24 };
  S.housing.properties = [{ id: 'p1', country: 'egy', name: 'Flat' }];
  S.people = {};
  return S;
}
const uk = spec('uk_visitor');

/* a sponsor with an income the trip fits: the desk reads the letter and records it */
let S = base();
const trip = consularTripFunds(S, uk).total;
S.people.sp1 = { id: 'sp1', firstName: 'Tarek', familyName: 'Ragab', fullName: 'Tarek Ragab', age: 45, alive: true, relationship: 'uncle', residenceCountry: 'gbr', career: { monthlyIncomeLocal: trip * 2 } };
const cands = sponsorCandidates(S, uk);
assert.equal(cands.length, 1);
assert.equal(cands[0].name, 'Tarek Ragab');
assert.equal(cands[0].relationship, 'uncle');
const r = applyConsularTouristVisa(S, 'uk_visitor');
assert.equal(r.ok, true, r.msg);
assert.ok(S.legal.visaSponsor, 'the submitted letter is on the record');
assert.equal(S.legal.visaSponsor.name, 'Tarek Ragab');
assert.equal(S.legal.visaSponsor.relationship, 'uncle');
assert.equal(S.legal.visaSponsor.visaId, 'uk_visitor');
assert.ok(S.legal.visaSponsor.statement.includes('cover your costs'));
assert.equal(S.legal.touristVisas[0].sponsor.name, 'Tarek Ragab', 'the foil carries the letter that was read');

/* a sponsor whose letter is too weak for a trip the applicant cannot pay for: refused, both figures named, fee forfeited.
   v626: the letter is now money for this trip, set against what the trip costs beyond the applicant's own funds, so the
   weak-letter case has to be an applicant who is short - before, the desk compared the sponsor's monthly wage with the whole
   trip and refused a man who already held the money. */
S = base();
S.money.cash = Math.round(consularTripFunds(S, uk).total / 2); S.money.savings = 0;
S.people.sp2 = { id: 'sp2', firstName: 'Samir', familyName: 'Ragab', fullName: 'Samir Ragab', age: 50, alive: true, relationship: 'cousin', career: { monthlyIncomeLocal: 100 } };
const cashBefore = S.money.cash;
const r2 = applyConsularTouristVisa(S, 'uk_visitor');
assert.equal(r2.ok, false);
assert.ok(/Samir Ragab/.test(r2.msg), 'the refusal names whose letter it read');
assert.ok(/letter covers/.test(r2.msg) && /is missing/.test(r2.msg), 'the refusal names what the letter is worth and what is still missing');
assert.ok(S.money.cash < cashBefore, 'the fee is forfeited');
assert.equal(S.legal.touristVisas.length, 0);
assert.equal(S.legal.visaSponsor.name, 'Samir Ragab', 'the letter he submitted stays visible after a refusal');

/* nobody who could sign: refused by name, not by a vague rule */
S = base();
const r3 = applyConsularTouristVisa(S, 'uk_visitor');
assert.equal(r3.ok, false);
assert.ok(/no sponsor letter/i.test(r3.msg));

/* a route that needs no sponsor is untouched */
S = base();
assert.deepEqual(sponsorCandidates(S, spec('jpn_evisa')), []);
console.log('v670 sponsor record ok: named, income-checked, kept on the foil and visible after a refusal');
