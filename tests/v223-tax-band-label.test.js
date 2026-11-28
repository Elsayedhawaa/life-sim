import assert from 'node:assert/strict';
import fs from 'node:fs';
const s = fs.readFileSync('src/ui/views.js', 'utf8');
assert.ok(s.includes('Number((b.rate * 100).toFixed(1))'), '2.5% band must not render as 3%');
console.log('tax-band-label OK');
