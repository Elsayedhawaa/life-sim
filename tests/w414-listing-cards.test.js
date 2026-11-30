// v403: land plots and rental leases render as cards and keep every button's data-action.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const v = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
for (const a of ['buy-land', 'save-for-listing', 'compare-listing', 'rent-home']) assert.ok(v.includes(`data-action="${a}"`), a);
assert.ok(v.includes("title: `Lease: ${h.name}") && v.includes("'DEED PRICE'"), 'cards built through examCardHtml');
console.log('w414 ok');
