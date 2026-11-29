import { createNewLifeState, ensureExtendedState } from './src/core/schema.js';
import { buyProperty } from './src/systems/economyEngine.js';
import { getHousingFor } from './src/data/institutions.js';
import { writeFileSync } from 'node:fs';

const S = createNewLifeState({ country: 'gbr', birthYear: 1949, seed: 24501 });
ensureExtendedState(S);
S.age = 40; S.player.age = 40; S.people.player.age = 40;
S.year = 1989; S.currentYear = 1989; S.month = 10;
S.money.cash = 2000000;
const list = getHousingFor('gbr', 1989);
const r1 = buyProperty(S, list[0].id, 'gbr', false, false);
const r2 = buyProperty(S, list[1].id, 'gbr', false, false);
S.housing.properties[1].rentedOut = true;
S.journal.push({ id: 'j_proof', turn: 0, year: 1989, month: 10, age: 40, category: 'milestone', text: 'QA save for v2.45 played proof.' });
console.log('props:', S.housing.properties.map(p => `${p.name} £${p.nativeValue}`).join(' | '), 'flag:', S.migrations?.v245HouseRebase);
const json = JSON.stringify(S).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
writeFileSync('/downloads/inject_save245_gbr.js', `localStorage.setItem("world_life_2_save_v1", "${json}"); "save-injected";\n`);
console.log('written');
