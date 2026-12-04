/* Two events live at once are listed the way the payslip lists them: "A and B", not "A, B". One list, one joiner. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { warnCrisisYear } = await import('../src/systems/careerConsequences.js');
const { listPhrase } = await import('../src/core/listPhrase.js');
const S = createNewLifeState({ seed: 5, country: 'egy' }); ensureExtendedState(S); S.year = 2020; S.month = 3;
S.career.employed = true; S.career.job = { employer: 'Test Bank', title: 'Clerk', track: 'finance', monthlyGross: 20000 };
const events = [{ id: 'a', name: 'Egypt Floats the Pound (2016)', endYear: 2021 }, { id: 'b', name: 'The Covid Pandemic', endYear: 2021 }];
warnCrisisYear(S, { events });
const line = S.journal.map(j => j.text).find(t => /headhunters are calling less/.test(t));
const joined = listPhrase(events.map(e => e.name));
assert.equal(joined, 'Egypt Floats the Pound (2016) and The Covid Pandemic');
assert.ok(line.startsWith(joined + ': headhunters'), 'the Gazette line opens with the payslip list: ' + line);
const scene = S.activeScene || S.sceneQueue[0];
assert.ok(scene.title.startsWith(joined + ':'), 'the card title uses the same list: ' + scene.title);
console.log('crisis warning names joiner ok');
