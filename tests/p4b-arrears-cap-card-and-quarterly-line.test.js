// P4b (play tester replay, May 1998 save). (a) The tenant card printed "Owes 446,698 EGP" with no word that the six-month cap is
// holding it: the one line that says so is in the diary, once. The card now carries the cap clause, read from the same owner as the
// diary line. (b) A tenant over the cap who misses the rent added nothing and said nothing after the first line, so June passed with a
// missed 32,657 rent unsaid. v676u: at the cap a miss is said EVERY month, because a capped balance is a reason to stop counting,
// never a reason to stop saying. (This test used to assert one line a quarter; the ruling changed, not the fault.)
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLandlordSectionHtml } from '../src/ui/propertyLandlord.js';
import { landlordRentForMonth, arrearsCeilingLocal, normalizeLandlordState, tenantArrearsLocal, rentNetOfManagement } from '../src/systems/propertyLandlord.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function life(arrears, lateMonths = 8) {
  const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28; S.pacing = 'monthly';
  S.people.p_karim = { id: 'p_karim', firstName: 'Karim', lastName: 'Soliman', fullName: 'Karim Soliman', alive: true, age: 38, residenceCountry: 'egy', career: { employer: 'Dar Al Fouad Hospital', title: 'Nurse', monthlyIncomeNative: 406, incomeIndexYear: 1998 } };
  S.housing.properties = [{ id: 'prop_v', name: 'Test Villa', shape: 'villa', country: 'egy', valueLocal: 3000000, nativeValue: 3000000, valueBaseLocal: 3000000, conditionPct: 85, rentedOut: true, tenantMode: 'long_term',
    landlord: { tenant: { personId: 'p_karim', name: 'Karim Soliman', jobTitle: 'Nurse', employer: 'Dar Al Fouad Hospital', monthlyIncomeLocal: 406, reliability: 48, relationship: 46, monthsHere: 17, lateMonths, arrearsLocal: arrears, arrearsBookedRentLocal: 55837, jobLost: false, eviction: null, graceMonthsLeft: 0, paidOnTimeLastMonth: false },
      deposit: { months: 1, amountLocal: 30000, held: true, returnedLocal: 0, keptLocal: 0 }, lease: { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false, rentNative: 32657, signedYear: 1997 }, damage: [], pendingMoves: [], voidMonths: 0, monthsSinceMaintenance: 2 } }];
  return S;
}
const prop = S => S.housing.properties[0];
const text = S => renderLandlordSectionHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ,/g, ',');

/* (a) the card says the cap, with the diary's own figure */
const S = life(446698);
const cap = arrearsCeilingLocal(S, prop(S), normalizeLandlordState(S, prop(S)).tenant);
const card = text(S);
/* v674 - test updated for the arrears-cap wording ruling, not a fault fixed. The card used to read "Owes 446,698 EGP, at the
   cap of 195,942 EGP", which says the balance IS the cap when it is 250,756 above it: the cap only stops new rent being added
   and never restates a stored balance. The ruling is that the sentence must be true for the number under it, so the card now
   names where the balance stands against the cap and the excess to the unit. */
/* a3b - THE CARD SAYS IT IN THE RENT ON THE LINE ABOVE. The recovered booked rent and the cap are internal figures; printing them
   under "Rent 9,250 EGP/mo" read as a broken game. The card now says the balance is more than six months of the rent it prints. */
assert.match(card, /Owes 446,698 EGP, \d+ missed months at the rent this home was charged then, so no more rent is being added until the balance comes down/, 'the card counts the months the balance was built over, and names no second rent: ' + card.slice(card.indexOf('Tenant'), card.indexOf('Tenant') + 400));
assert.ok(!/63,203/.test(card), 'and never the recovered rent the engine has since corrected');
assert.ok(!card.includes(cap.toLocaleString('en-US')), 'and the cap itself is not printed on the card');
/* v676de - the ceiling is six months of the rent the card prints, for every tenancy, so this pins the relationship rather than the
   number the recovered booked rent produced: the cap is six times the rent on the line above it, and the excess is balance minus it. */
assert.equal(cap, Math.round(rentNetOfManagement(S, prop(S)).gross * 6), 'the cap is six months of the rent the card prints: ' + cap);
assert.equal(446698 - cap, 446698 - Math.round(rentNetOfManagement(S, prop(S)).gross * 6), 'the excess is balance minus the cap, to the unit');
/* a balance exactly at the cap still reads "at the six-month cap", with no excess invented.
   v676de - THE AT-CAP SCENE IS BUILT AT THE PRINTED RENT, not at the recovered one: the ceiling is six months of the rent on the card,
   and the months the clause counts are that same rent, so six missed months land exactly on it. */
const atCap = life(0, 6);
const atCapRent = Math.round(rentNetOfManagement(atCap, prop(atCap)).gross);
{ const atT = normalizeLandlordState(atCap, prop(atCap)).tenant; atT.arrearsBookedRentLocal = atCapRent; atT.arrearsLocal = atCapRent * 6; }
assert.match(text(atCap), new RegExp(`Owes ${cap.toLocaleString('en-US')} EGP, \\d+ missed months at the rent this home was charged then, so no more rent is being added`), 'at the cap the clause says so, and names no excess');
const under = life(10000);
assert.ok(!/no more rent is being added/.test(text(under)), 'a tenant under the cap carries no cap clause');

/* (b) every miss at the cap is said, whatever the number of misses */
const miss = S2 => { for (let tries = 0; tries < 400; tries++) { const before = S2.journal.length; const t = normalizeLandlordState(S2, prop(S2)).tenant; const late = t.lateMonths; landlordRentForMonth(S2, prop(S2)); if (t.lateMonths > late) return S2.journal.length - before; } throw new Error('never missed'); };
const Q = life(446698);
const capLines = () => Q.journal.filter(j => /did not pay the/.test(j.text)).length;
const miss1 = miss(Q);
assert.equal(capLines(), 1, 'the first miss at the cap is said: ' + miss1);
for (let k = 2; k <= 4; k += 1) {
  Q.month += 1;
  const before = capLines();
  miss(Q);
  assert.equal(capLines(), before + 1, 'miss ' + k + ' at the cap is said too');
}
const said = Q.journal.find(j => /did not pay the/.test(j.text)).text;
assert.match(said, /did not pay the [\d,]+ EGP rent/, 'it says how much was not paid: ' + said);
assert.match(said, /times their pay|late payment, not a shortfall|no job this month/, 'v676u - and names the reason: ' + said);
assert.match(said, /does not grow/, 'and that the balance cannot grow');
assert.match(said, /is already over the six-month cap of [\d,]+ EGP/, 'v674 - and says the balance is over the cap, not at it: ' + said);
/* the claim is that a miss at the cap never GROWS the balance. Since the arrears became a receivable that a working tenant pays
   down every month, it can only fall from here: the fixture's tenant is working, so the months this loop plays to force a miss
   collect a slice in the on-time ones. */
assert.ok(Math.round(tenantArrearsLocal(Q, prop(Q), normalizeLandlordState(Q, prop(Q)).tenant)) <= 446698, 'and the balance never grew');
console.log('P4b arrears cap: the card names the cap and every miss at the cap is said - OK');
