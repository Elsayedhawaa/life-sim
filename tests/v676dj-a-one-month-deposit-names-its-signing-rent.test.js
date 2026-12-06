/* v676dj: A ONE-MONTH DEPOSIT IS ITS OWN SIGNING RENT. The deposit card fell back to "Taken at a rent no longer on file" whenever
   the signing rent was not stored, which told the player the game had lost its own data. For a deposit of one month the amount IS
   the rent it was signed at: Sophie's 4,308 against a rent now at 11,643, Luke's 93,715. A deposit of more months divides by its
   months, which is the villa's 140,086 over two. Fixture: his May 1998 save. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const U = await import('../src/ui/propertyLandlord.js');
const flat = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

const cardFor = (S, id) => {
  const prop = S.housing.properties.find(p => p.id === id);
  const html = String(U.renderLandlordSectionHtml(S));
  const named = html.indexOf(prop.name);
  assert.ok(named >= 0, 'the card names the property: ' + prop.name);
  const at = html.indexOf('Deposit held:', named);
  assert.ok(at > named, 'the deposit line follows the property: ' + prop.name);
  return flat(html.slice(at, at + 300));
};

const S = openSave();
const sophie = cardFor(S, 'prop_84');
assert.match(sophie, /Deposit held: 4,308 EGP/, 'her deposit is held: ' + sophie);
assert.match(sophie, /one month of the 4,308 EGP rent it was signed at/, 'and the card names the rent it was signed at: ' + sophie);
assert.ok(!/no longer on file/.test(sophie), 'and never says the rent is lost: ' + sophie);

const luke = cardFor(S, 'prop_275');
assert.match(luke, /Deposit held: 93,715 EGP/, 'his deposit is held: ' + luke);
assert.match(luke, /one month, recorded at 93,715 EGP; the rent it stands at now is 17,624 EGP/, 'and where the amount is not a month\'s rent, it names both figures instead of claiming one: ' + luke);
assert.ok(!/no longer on file/.test(luke), 'and never says the rent is lost: ' + luke);

const villa = cardFor(S, 'prop_1751');
assert.match(villa, /two months of the 70,043 EGP rent it was let at in 1996/, 'a two-month deposit still divides and still names the year: ' + villa);

/* the figure is read from the record: raise the deposit to three months and the card follows */
const S2 = openSave();
const p2 = S2.housing.properties.find(p => p.id === 'prop_84');
p2.landlord.deposit.months = 3;
p2.landlord.deposit.amountLocal = 12924;
assert.match(cardFor(S2, 'prop_84'), /three months of the 4,308 EGP rent/, 'the months and the rent both come off the record');
console.log('PASS v676dj-a-one-month-deposit-names-its-signing-rent');
