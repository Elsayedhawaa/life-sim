/* The renewal block is two whole sentences and a heading that closes itself. It used to end a sentence at "or they
   leave." and then hang the rent off the full stop with no verb: "Answer before May 1998 closes, or they leave. at
   11,643 EGP/mo (condition 32% ...)". A fragment after a full stop is what a reader screenshots. */
import assert from 'node:assert/strict';
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const { renderLandlordSectionHtml } = await import('../src/ui/propertyLandlord.js');
const S = openSave();
const text = renderLandlordSectionHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const flat = S.housing.properties.find(p => p.id === 'prop_84');

assert.ok(/Renewal waiting for your answer\./.test(text), 'the heading closes itself: ' + text.slice(0, 400));
assert.ok(!/\.\s+at\s/.test(text), 'no sentence ends and then starts with "at": ' + text.slice(0, 900));
assert.match(text, /The rent is [\d,]+ EGP\/mo\s*;\s*its condition, \d+ out of 100, and [a-z ]+ are already reflected in that rent\./,
  'the rent is a sentence with a verb: ' + text.slice(0, 900));
/* v676cz - and it sits with the lease, before the choices and the deadline, not hung off the end of the block. */
assert.ok(text.indexOf('The rent is') < text.indexOf('You can sell with the tenant in place'), 'the rent comes before the choices');
assert.ok(text.indexOf('The rent is') < text.indexOf('Answer before'), 'and before the deadline');
/* The lease branch was already whole and keeps its shape. */
const villa = S.housing.properties.find(p => p.id === 'prop_1751');
const vtext = renderLandlordSectionHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.match(vtext, /Lease: \d+ months? left of a 12-month lease at [\d,]+ EGP\/mo\s*;\s*its condition, \d+ out of 100, and [a-z ]+ are already reflected in that rent\./,
  'a running lease still reads as one sentence');
console.log('PASS v676ar-renewal-block-reads-as-whole-sentences');
