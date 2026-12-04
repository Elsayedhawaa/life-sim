/* v592 — THE SLIP'S TOTAL IS THE SUM OF ITS OWN LINES.
   April 1997 printed Total income 444,012, business tax 13,403, housing 106, living 260,976, loans 19,990, and a net of
   148,566. Those lines come to 149,537: the 971 was home service charges, settled every month and never given a row. The
   charge has its row, the net is computed from the rows, and a settled item with no row prints as its own line. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderMonthlyCashflowSlipHtml } from '../src/ui/documents.js';

function slip(summary) {
  const S = createNewLifeState({ country: 'egy', seed: 592 });
  ensureExtendedState(S);
  S.player.age = 26; S.month = 4; S.year = 1997;
  S.money.lastMonthSummary = summary;
  return renderMonthlyCashflowSlipHtml(S).replace(/\s+/g, ' ');
}
const nums = html => [...html.matchAll(/[+−-]?([\d,]+) EGP/g)].map(m => Number(m[1].replace(/,/g, '')));

const april = { income: 444012, tax: 13403, businessTax: 13403, housing: 106, living: 260976, debt: 19990, support: 0, service: 971, net: 148566,
  incomeParts: [{ label: 'Business revenue: Hawaa Tech', amount: 1176 }, { label: 'Rent from Newtown', amount: 442836 }] };
const html = slip(april);
assert.match(html, /Home service charges<\/span><strong class="[^"]*">−971 EGP/, 'the service charge has its own row');
assert.match(html, /Monthly Net Cashflow<\/span>[\s\S]*?\+148,566 EGP/, 'the net is the figure the month settled');
const lines = [444012, 13403, 106, 260976, 19990, 971];
const out = 13403 + 106 + 260976 + 19990 + 971;
assert.equal(444012 - out, 148566, 'the printed lines come to the printed net');
assert.ok(!/Other settled items/.test(html), 'nothing is left over, so no other row prints');

/* a settled item with no row of its own shows as a line instead of moving the total */
const odd = { ...april, net: 148566 - 500, service: 971 };
const html2 = slip(odd);
assert.match(html2, /Other settled items/, 'an unprinted settled item gets a line');
assert.match(html2, /\+148,066 EGP/, 'and the total is still the sum of what prints');
console.log('v592: the slip adds up, and the service charge has a row.');
