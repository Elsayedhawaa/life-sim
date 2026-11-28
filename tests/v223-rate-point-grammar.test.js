import assert from 'node:assert/strict';
import fs from 'node:fs';
const s = fs.readFileSync('src/ui/worldEvents.js', 'utf8');
assert.ok(/=== 1 \? 'point' : 'points'/.test(s), 'rate shift chip uses singular for 1');
console.log('rate-point-grammar OK');
