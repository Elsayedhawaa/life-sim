// P4b (play tester replay, May 1998 save). (a) The tenant card printed "Owes 446,698 EGP" with no word that the six-month cap is
// holding it: the one line that says so is in the diary, once. The card now carries the cap clause, read from the same owner as the
// diary line. (b) A tenant over the cap who misses the rent added nothing and said nothing after the first line, so June passed with a
// missed 32,657 rent unsaid. At the cap there is now one line per tenancy-quarter, never one a month.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLandlordSectionHtml } from '../src/ui/propertyLandlord.js';
import { landlordRentForMonth, arrearsCeilingLocal, normalizeLandlordState } from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function life(arrears) {
  const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28; S.pacing = 'monthly';
  S.people.p_karim = { id: 'p_karim', firstName: 'Karim', lastName: 'Soliman', fullName: 'Karim Soliman', alive: true, age: 38, residenceCountry: 'egy', career: { employer: 'Dar Al Fouad Hospital', title: 'Nurse', monthlyIncomeLocal: 406, incomeIndexYear: 1998 } };
  S.housing.properties = [{ id: 'prop_v', name: 'Test Villa', shape: 'villa', country: 'egy', valueLocal: 3000000, nativeValue: 3000000, valueBaseLocal: 3000000, conditionPct: 85, rentedOut: true, tenantMode: 'long_term',
    landlord: { tenant: { personId: 'p_karim', name: 'Karim Soliman', jobTitle: 'Nurse', employer: 'Dar Al Fouad Hospital', monthlyIncomeLocal: 406, reliability: 48, relationship: 46, monthsHere: 17, lateMonths: 8, arrearsLocal: arrears, jobLost: false, eviction: null, graceMonthsLeft: 0, paidOnTimeLastMonth: false },
      deposit: { months: 1, amountLocal: 30000, held: true, returnedLocal: 0, keptLocal: 0 }, lease: { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false, rentNative: 32657, signedYear: 1997 }, damage: [], pendingMoves: [], voidMonths: 0, monthsSinceMaintenance: 2 } }];
  return S;
}
const prop = S => S.housing.properties[0];
const text = S => renderLandlordSectionHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ,/g, ',');

/* (a) the card says the cap, with the diary's own figure */
const S = life(446698);
const cap = arrearsCeilingLocal(S, prop(S));
const card = text(S);
assert.match(card, /Owes 446,698 EGP, at the cap of [\d,]+ EGP, no more rent is being added/, 'the card names the cap beside what is owed: ' + card.slice(card.indexOf('Tenant'), card.indexOf('Tenant') + 400));
assert.ok(card.includes(`at the cap of ${cap.toLocaleString('en-US')} EGP`), 'with the same figure the diary line uses');
const under = life(10000);
assert.ok(!/no more rent is being added/.test(text(under)), 'a tenant under the cap carries no cap clause');

/* (b) one line per quarter at the cap, whatever the number of misses */
const miss = S2 => { for (let tries = 0; tries < 400; tries++) { const before = S2.journal.length; const t = normalizeLandlordState(S2, prop(S2)).tenant; const late = t.lateMonths; landlordRentForMonth(S2, prop(S2)); if (t.lateMonths > late) return S2.journal.length - before; } throw new Error('never missed'); };
const Q = life(446698);
const capLines = () => Q.journal.filter(j => /did not come in/.test(j.text)).length;
const miss1 = miss(Q);
assert.equal(capLines(), 1, 'the first miss at the cap is said: ' + miss1);
Q.month += 1; miss(Q);
Q.month += 1; miss(Q);
assert.equal(capLines(), 1, 'the next two months at the cap say nothing more');
Q.month += 1; miss(Q);
assert.equal(capLines(), 2, 'a quarter later it is said again');
const said = Q.journal.find(j => /did not come in/.test(j.text)).text;
assert.match(said, /missed the [\d,]+ EGP rent/, 'it says how much was missed: ' + said);
assert.match(said, /does not grow/, 'and that the balance cannot grow');
assert.equal(Math.round(normalizeLandlordState(Q, prop(Q)).tenant.arrearsLocal), 446698, 'and the balance never grew');
console.log('P4b arrears cap: the card names the cap and a miss at the cap is said once a quarter - OK');
