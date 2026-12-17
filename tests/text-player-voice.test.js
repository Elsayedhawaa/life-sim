import assert from 'node:assert';import fs from 'node:fs';
const s=fs.readFileSync('src/systems/eventEngine.js','utf8');
assert.ok(!s.includes('You paid when it mattered: ${label}'),'no button label in memory');
assert.ok(!s.includes('You turned this down: ${label}'),'no button label refusal');
console.log('text player voice ok');
