// v670 - the sponsor is a named record the desk reads, not an inference.
// v626 - a letter stands in for money he does not have, and it is valued in the applicant's own money: the cases below are
// written so the applicant is short of the trip wherever a letter is what decides it, and the abroad case pins the conversion.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { CONSULAR_TOURIST_VISAS, sponsorCandidates, consularTripFunds, applyConsularTouristVisa } = await import('../src/systems/visaMigrationEngine.js');
const { convertCurrency } = await import('../src/data/economy.js');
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
/* the applicant holds less than the trip costs, so a letter is the thing that has to carry the rest */
function short() { const S = base(); S.money.cash = 1000; S.money.savings = 0; return S; }
const uk = spec('uk_visitor');

/* a sponsor living abroad: the desk converts his money into the applicant's before it counts it */
let S = short();
const trip = consularTripFunds(S, uk).total;
S.people.sp1 = { id: 'sp1', firstName: 'Tarek', familyName: 'Ragab', fullName: 'Tarek Ragab', age: 45, alive: true, relationship: 'uncle', residenceCountry: 'gbr', career: { monthlyIncomeNative: 1000, savingsLocal: 0 } };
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
assert.equal(S.legal.visaSponsor.currency, 'gbr', 'the letter says which money it is in');
assert.equal(S.legal.visaSponsor.coversLocal, Math.round(convertCurrency(1000, 'gbr', 'egy', 1997)), 'a pound is valued at the game rate, not read as an Egyptian pound');
assert.ok(S.legal.visaSponsor.coversLocal >= trip - 1000, 'and the converted letter covers what he is short');
assert.ok(S.legal.visaSponsor.statement.includes('cover your costs'));
assert.equal(S.legal.touristVisas[0].sponsor.name, 'Tarek Ragab', 'the foil carries the letter that was read');

/* v626 - a man who holds the trip's cost needs no letter, and is not refused for having no relative to sign one */
S = base();
const rRich = applyConsularTouristVisa(S, 'uk_visitor');
assert.equal(rRich.ok, true, rRich.msg);
assert.equal(S.legal.visaSponsor, undefined, 'no letter was read because none was needed');

/* a sponsor whose letter is too weak for a trip the applicant cannot pay for: refused, both figures named, fee forfeited */
S = short();
S.people.sp2 = { id: 'sp2', firstName: 'Samir', familyName: 'Ragab', fullName: 'Samir Ragab', age: 50, alive: true, relationship: 'cousin', career: { monthlyIncomeNative: 100 } };
const cashBefore = S.money.cash;
const r2 = applyConsularTouristVisa(S, 'uk_visitor');
assert.equal(r2.ok, false);
assert.ok(/Samir Ragab/.test(r2.msg), 'the refusal names whose letter it read');
assert.ok(/letter covers/.test(r2.msg) && /is missing/.test(r2.msg), 'the refusal names what the letter is worth and what is still missing');
assert.ok(S.money.cash < cashBefore, 'the fee is forfeited');
assert.equal(S.legal.touristVisas.length, 0);
assert.equal(S.legal.visaSponsor.name, 'Samir Ragab', 'the letter he submitted stays visible after a refusal');

/* nobody who could sign, and he is short: refused by name, with the money that is missing */
S = short();
const r3 = applyConsularTouristVisa(S, 'uk_visitor');
assert.equal(r3.ok, false);
assert.ok(/nobody on your record is an adult with an income/i.test(r3.msg));
assert.ok(/is missing/.test(r3.msg), 'the refusal says what the trip is short by');

/* a letter the desk cannot price is refused, not set against a different money */
S = short();
S.people.sp4 = { id: 'sp4', firstName: 'Nabil', familyName: 'Ragab', fullName: 'Nabil Ragab', age: 44, alive: true, relationship: 'uncle', residenceCountry: 'zzz', career: { monthlyIncomeNative: 900000 } };
const r4 = applyConsularTouristVisa(S, 'uk_visitor');
assert.equal(r4.ok, false);
assert.ok(/no rate to value it/.test(r4.msg), 'the refusal says the letter could not be valued');
assert.ok(/Nabil Ragab/.test(r4.msg), 'and names whose letter it was');

/* a route that needs no sponsor is untouched */
S = base();
assert.deepEqual(sponsorCandidates(S, spec('jpn_evisa')), []);
console.log('v670 sponsor record ok: named, valued in the applicant\'s money, kept on the foil and visible after a refusal; no letter asked of a man who holds the money, and a letter the desk cannot price is refused rather than compared.');
