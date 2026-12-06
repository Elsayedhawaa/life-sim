/* v676dj (rewritten for v676dp): A DEPOSIT SAYS WHAT IT WAS TAKEN AGAINST, OR THAT THE SAVE NEVER RECORDED IT. The card used to fall
   back to "Taken at a rent no longer on file" whenever the signing rent was not stored, which claims the game lost a number it never
   had; and the first repair divided the amount by its months, which invented a rent from a deposit that may itself be wrong. His three
   tenancies show why neither works: Luke's 93,715 sits 5.3 times today's 17,624 and Sophie's 4,308 sits below today's 11,643, which
   is what an unrecorded field looks like from both sides. A new tenancy records the rent it was signed at and the card names it.
   Fixture: his May 1998 save, plus a tenancy signed through findTenant. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');
const U = await import('../src/ui/propertyLandlord.js');
const C = await import('../src/core/schema.js');
const flat = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

const cardFor = (S, id) => {
  const prop = S.housing.properties.find(p => p.id === id);
  const html = String(U.renderLandlordSectionHtml(S));
  const named = html.indexOf(prop.name);
  assert.ok(named >= 0, 'the card names the property: ' + prop.name);
  const at = html.indexOf('Deposit held:', named);
  assert.ok(at > named, 'the deposit line follows the property: ' + prop.name);
  return flat(html.slice(at, at + 260));
};

const S = openSave();
const sophie = cardFor(S, 'prop_84');
assert.match(sophie, /Deposit held: 4,308 EGP/, 'her deposit is held: ' + sophie);
assert.match(sophie, /one month taken against a rent this save never recorded; the \w+ stands at 11,643 EGP a month now/, 'and says the signing rent was never recorded, naming the rent now: ' + sophie);
assert.ok(!/no longer on file/.test(sophie), 'and never says the rent was lost: ' + sophie);
const luke = cardFor(S, 'prop_275');
assert.match(luke, /Deposit held: 93,715 EGP/, 'his deposit is held: ' + luke);
assert.match(luke, /one month taken against a rent this save never recorded; the \w+ stands at 17,624 EGP a month now/, 'and says the same, with his rent now: ' + luke);
assert.ok(!/17,715|93,715 EGP rent/.test(luke), 'and does not divide the amount into a rent it never held: ' + luke);
const villa = cardFor(S, 'prop_1751');
assert.match(villa, /Deposit held: 140,086 EGP/, 'the villa deposit is held: ' + villa);
/* the villa's signing rent IS recorded: the move-in diary line states it, and the load recovers it from there (v676bc) */
assert.match(villa, /two months of the 70,043 EGP rent it was let at in 1996/, 'the villa names the rent its diary records: ' + villa);

/* a tenancy signed today records the rent it was signed at, and the card names it */
const S2 = C.createNewLifeState({ country: 'usa', seed: 1 });
C.ensureExtendedState(S2);
S2.year = 2026; S2.month = 3; S2.player.age = 30; S2.money.cash = 1e7; S2.career.businesses = [];
const p = { id: 'owned', name: 'Fixture home', country: 'usa', nativeValue: 100000, valueLocal: 100000, nativeMonthlyRent: 1000, rentedOut: true, tenantMode: 'long_term', conditionPct: 100 };
S2.housing.properties = [p];
assert.ok(P.findTenant(S2, p).ok, 'a tenancy is signed');
const lease = P.normalizeLandlordState(S2, p).lease;
assert.ok(lease.signedRentNative > 0 && lease.signedRentLocal > 0, 'the lease records the rent it was signed at: ' + JSON.stringify(lease));
const fresh = cardFor(S2, 'owned');
assert.match(fresh, /one month of the [\d,]+ USD rent it was let at in 2026/, 'and the card names it with its year: ' + fresh);
/* a renewal stamps the new term too */
p.nativeMonthlyRent = 2000;
const before = lease.signedRentNative;
P.renewLease(S2, p.id, 'same');
const after = P.normalizeLandlordState(S2, p).lease;
assert.ok(after.signedRentNative > 0, 'a renewed term carries a signing rent: ' + JSON.stringify(after));
assert.equal(after.signedRentNative, after.rentNative, 'and it is the rent the term actually carries');
console.log('PASS v676dj-a-deposit-says-what-it-was-taken-against');
