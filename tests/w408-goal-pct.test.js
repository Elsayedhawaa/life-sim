// v399: a goal that is not done never shows 100%, and an adult never reads "Still in school ... age N of 18".
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { goalProgressDetail } from '../src/ui/views.js';
const s = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(s);
s.player.age = 29; s.education.highSchoolScore = null; s.education.degrees = [];
const grad = s.goals.find(g => g.id === 'g_grad');
const d = goalProgressDetail(s, grad);
assert.ok(!/of 18/.test(d.text), d.text);
// three close bonds, not married: family goal must not read 100
for (const id of Object.keys(s.people)) if (id !== 'player' && s.people[id].rel) { s.people[id].rel.affection = 90; s.people[id].alive = true; }
s.relations.spouseIds = [];
const fam = s.goals.find(g => g.id === 'g_family'); fam.done = false;
const f = goalProgressDetail(s, fam);
assert.ok(f.pct < 100, 'family goal pct ' + f.pct);
console.log('w408 ok', f.pct, d.text);
