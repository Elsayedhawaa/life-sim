// The estate breakdown says how the shares are decided and that this is not real-world guidance.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { renderEstateRecord } = await import('../src/systems/companyEstate.js');
/* The note names the schedule of the country of death. Two patterns: the source literal in companyEstate.js
   (with the ${estateTaxLabel(e.country)} template text) and the rendered sentence on a USA death. */
const NOTE_SOURCE = /Simple version: charity gifts \(up to a third\) come off first\. The tax is \$\{estateTaxLabel\(e\.country\)\}\. Who inherits follows the law of the country of death\. Not real legal or tax advice\./;
const NOTE_RENDERED = /Simple version: charity gifts \(up to a third\) come off first\. The tax is US estate tax, modelled: federal 40% above a 13,990,000 dollar exemption plus a modelled state tax of 10% above 1,000,000 dollars, spouse and charity exempt, scaled to the era\. Who inherits follows the law of the country of death\. Not real legal or tax advice\./;
const html = renderEstateRecord({ estateSettlement: { year: 2043, country: 'usa', gross: 523152, charity: 0, tax: 0, companies: [] }, people: {} });
assert.match(html, NOTE_RENDERED, 'the saved estate record carries the note');
assert.match(fs.readFileSync(new URL('../src/systems/companyEstate.js', import.meta.url), 'utf8'), NOTE_SOURCE, 'and the note lives in one place');
/* The last page states the law that divided the estate instead of carrying the
   old note, which claimed the shares were simplified. */
const views = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
/* v637 - the Fara'id sentence moved out of views.js into estateShares.js (faraidSentence), so the law is still named on
   the last page but no longer as a literal in that file. Assert where each half lives now, and that the page routes
   through the function that names it. */
const shares = fs.readFileSync(new URL('../src/systems/estateShares.js', import.meta.url), 'utf8');
assert.ok(/The shares are Sharia Al-Fara/.test(shares), 'the Fara id sentence still names its law, in estateShares.js');
assert.ok(/faraidSentence\(st\)/.test(views), 'the last page still prints it');
assert.ok(/divided by your will/.test(views), 'the last page names the will as the law it divided by');
assert.ok(!/Who inherits and in what shares is simplified/.test(views), 'and does not claim the shares are simplified');
console.log('PASS v221-estate-scope-note');
