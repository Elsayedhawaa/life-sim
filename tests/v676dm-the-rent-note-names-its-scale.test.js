/* v676dm: A PERCENTAGE WITH NO NOUN IS NOT A SENTENCE. The lease line read "condition 32% and flat rents are already in that
   rent": a bare figure the player has to decode, and "flat rents" for a home that may not be a flat. The note names the scale and
   says what the market is doing in words. Fixture: his May 1998 save, three tenancies. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const U = await import('../src/ui/propertyLandlord.js');
const flat = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

const S = openSave();
const text = flat(String(U.renderLandlordSectionHtml(S)));
assert.ok(/its condition, \d+ out of 100, and (the fall in rents|the rise in rents|what homes like it let for now) are already reflected in that rent/.test(text), 'the note names the scale and the market: ' + text.slice(text.indexOf('Lease'), text.indexOf('Lease') + 200));
assert.ok(!/condition \d+%/.test(text), 'no bare percentage survives in the note: ' + text.slice(text.indexOf('The rent is'), text.indexOf('The rent is') + 220));
assert.ok(!/flat rents/.test(text), 'and a home that is not a flat is not described as one');
/* each tenancy keeps its own figures beside the new words */
assert.ok(/The rent is 11,643 EGP\/mo\s*;\s*its condition, 32 out of 100/.test(text), 'Sophie keeps her 11,643 and her 32');
assert.ok(/The rent is 17,624 EGP\/mo\s*;\s*its condition, 58 out of 100/.test(text), 'Luke keeps his 17,624 and his 58');
assert.ok(/12-month lease at 9,250 EGP\/mo\s*;\s*its condition, 85 out of 100, and the fall in rents/.test(text), 'and the villa keeps its rent, its 85 and its falling market');
console.log('PASS v676dm-the-rent-note-names-its-scale');
