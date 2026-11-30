// v394: commute minutes vary by life and job, are stable for the same life and job, and grow with the decades for car and bus.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { commuteMinutes } from '../src/systems/commute.js';
const mk = (seed, year) => { const s = createNewLifeState({ seed, country: 'gbr', birthYear: 1970, gender: 'm' }); ensureExtendedState(s); s.housing.settlement = 'suburb'; s.year = year; s.career.job = { id: 'j1', employer: 'A' }; return s; };
const vals = new Set(); for (let sd = 1; sd <= 40; sd++) { const m = commuteMinutes(mk(sd, 1990), 'bus'); vals.add(m); assert.ok(m >= 30 && m <= 52, 'bus 40 min +-20% (' + m + ')'); }
assert.ok(vals.size >= 8, 'a spread of values across lives: ' + vals.size);
assert.equal(commuteMinutes(mk(7, 1990), 'bus'), commuteMinutes(mk(7, 1990), 'bus'));
const a = mk(7, 1990), b = mk(7, 1990); b.career.job = { id: 'j2', employer: 'B' };
assert.ok(commuteMinutes(a, 'bus') !== commuteMinutes(b, 'bus') || commuteMinutes(a, 'car') !== commuteMinutes(b, 'car'), 'a new job gives a new commute');
assert.ok(commuteMinutes(mk(7, 2020), 'car') > commuteMinutes(mk(7, 1950), 'car'), 'traffic grows');
assert.equal(commuteMinutes(mk(7, 1950), 'taxi') >= 20, true);
console.log('w401 ok');
