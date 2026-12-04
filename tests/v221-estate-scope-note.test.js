// The estate breakdown says how the shares are decided and that this is not real-world guidance.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { renderEstateRecord } = await import('../src/systems/companyEstate.js');
const NOTE = /Simplified: gifts to charity \(up to a third of the estate\) come off first\. Only the UK is charged estate tax here, at 40% of what is left above a fixed allowance of 325,000 pounds scaled to the era, with no spouse or home allowance\. Other countries show no estate tax, though several really do tax inheritances\. Who inherits is decided by the law recorded for the country of the death: Sharia Al-Fara&#39;id where it applies, England and Wales for a UK death, and your will elsewhere\. This is not real-world legal or tax guidance\./;
const html = renderEstateRecord({ estateSettlement: { year: 2043, country: 'usa', gross: 523152, charity: 0, tax: 0, companies: [] }, people: {} });
assert.match(html, NOTE, 'the saved estate record carries the note');
assert.match(fs.readFileSync(new URL('../src/systems/companyEstate.js', import.meta.url), 'utf8'), NOTE, 'and the note lives in one place');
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
