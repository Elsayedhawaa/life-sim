import assert from 'node:assert/strict';
import fs from 'node:fs';
const v = fs.readFileSync('src/ui/views.js', 'utf8');
assert.ok(v.includes('(Number(job.monthsInRole) || 0) + 1'), 'probation month cannot render NaN');
console.log('probation-month OK');
