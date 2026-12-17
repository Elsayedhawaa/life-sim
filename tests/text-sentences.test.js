import assert from 'node:assert';import fs from 'node:fs';
const all=['src/systems/soulEngine.js','src/data/eventsMoneyHealthCareer.js','src/systems/careerConsequences.js','src/systems/careerActions.js','src/systems/mortalityModel.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
for(const bad of ['A funded loan transfers','What changes:','extra work this year: ${steppedUp}']) assert.ok(!all.includes(bad),bad);
assert.ok(all.includes("divorced.'+(q.details?' '+q.details:'')"),'divorce no empty details');
console.log('text sentences ok');
