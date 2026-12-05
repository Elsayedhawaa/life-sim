/* The deposit line says what the money was: a number of months' rent at the rent the lease was signed at. It never
   prints today's rent, so a reindexed rent cannot be passed off as what the deposit was taken against, and a save
   written before the signing rent was stored derives it from the amount and the months instead of guessing. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { findTenant, normalizeLandlordState, depositAtSigning } = await import('../src/systems/propertyLandlord.js');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const { formatMoney } = await import('../src/data/countries.js');

const s = createNewLifeState({ country: 'usa', seed: 1 }); ensureExtendedState(s);
s.year = 2026; s.month = 3; s.player.age = 30; s.money.cash = 1e7; s.career.businesses = [];
const p = { id: 'owned', name: 'Fixture home', country: 'usa', nativeValue: 100000, valueLocal: 100000, nativeMonthlyRent: 1000, rentedOut: true, tenantMode: 'long_term', conditionPct: 100 };
s.housing.properties = [p];
const r = findTenant(s, p); assert.ok(r.ok, 'findTenant refused: ' + r.msg);
const dep = normalizeLandlordState(s, p).deposit;
const signedRent = dep.rentAtSigningLocal;
assert.ok(signedRent > 0, 'the signing rent is stored when a tenancy is signed');
p.nativeMonthlyRent = 2000; /* the rent is reindexed after signing */

const line = (html) => {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const i = text.indexOf('Deposit held:');
  assert.ok(i >= 0, 'the card prints the deposit: ' + text);
  return text.slice(i, i + 200);
};
const shown = line(renderLandlordSectionHtml(s));
assert.ok(shown.includes(formatMoney(dep.amountLocal, s.country)), 'the figure is the deposit held: ' + shown);
assert.ok(shown.includes(`of the ${formatMoney(signedRent, s.country)} rent it was let at in`), 'the signing rent is named as history: ' + shown);
assert.ok(shown.includes(`${dep.months === 1 ? 'one month' : dep.months + ' months'} of the `), 'the months are named in words: ' + shown);
assert.ok(!shown.includes(formatMoney(2000, s.country)), "today's reindexed rent is not passed off as the signing rent: " + shown);

/* An old save has the amount and the months but not the signing rent: the line derives it, it does not guess. */
const old = { months: 2, amountLocal: 140086, held: true };
assert.deepEqual(depositAtSigning(old), { months: 2, rentLocal: 70043, stored: false }, 'derived from the amount and the months');
assert.equal(depositAtSigning({ months: 0, amountLocal: 500, held: true }), null, 'no months, no rent, no claim');
assert.equal(depositAtSigning({ months: 1, amountLocal: 0, held: true }), null, 'no amount, no claim');
assert.equal(depositAtSigning({ months: 1, amountLocal: 500, held: false }), null, 'a returned deposit has nothing to name');

/* His own save: the Katameya villa's deposit is 2 months' rent at 70,043 EGP a month, which is what the diary said
   when the tenant moved in ("140,086 EGP deposit (2 months' rent) ... at 70,043 EGP/month"). */
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const H = openSave();
const villa = H.housing.properties.find(x => x.id === 'prop_1751');
const vd = normalizeLandlordState(H, villa).deposit;
assert.equal(depositAtSigning(vd).rentLocal, 70043, 'the villa deposit reads back its signing rent');
assert.equal(depositAtSigning(vd).months, 2);
const vtext = renderLandlordSectionHtml(H).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const vseg = vtext.slice(vtext.indexOf('Custom-Built Villa'), vtext.indexOf('Custom-Built Villa') + 900);
assert.ok(vseg.includes("two months of the 70,043 EGP rent it was let at in 1996"), 'the villa card reads right on his save: ' + vseg.slice(vseg.indexOf('Deposit held'), vseg.indexOf('Deposit held') + 140));
console.log('PASS v676ap-deposit-line-names-its-months-and-signing-rent');
