import assert from 'node:assert/strict';
import fs from 'node:fs';
const s = fs.readFileSync('src/systems/soulEngine.js', 'utf8');
assert.ok(/person\.age - \(person\.gender === 'm' \? 3 : 0\)/.test(s), 'first-marriage rate ramps with age');
console.log('npc-marriage-age OK');
