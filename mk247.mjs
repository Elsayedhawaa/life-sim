import { createNewLifeState, ensureExtendedState } from './src/core/schema.js';
import { writeFileSync } from 'node:fs';

const S = createNewLifeState({ country: 'gbr', birthYear: 1949, seed: 24701 });
ensureExtendedState(S);
S.age = 40; S.player.age = 40; S.people.player.age = 40;
S.year = 1989; S.currentYear = 1989; S.month = 10;
S.money.cash = 2000000;
S.housing.mode = 'owned';
S.housing.properties.push({
  id: 'prop_house', catalogId: 'std_gbr_house', name: 'Surrey Detached House', shape: 'villa',
  finishing: null, furnishedRooms: {}, upgrades: [], country: 'gbr', city: 'Guildford', tier: 'standard',
  rooms: 4, areaM2: 200, indoorM2: 200, gardenM2: 120, outdoorAnnualNative: 0,
  nativeValue: 95000, valueLocal: 95000, nativeMonthlyRent: 700, rentedOut: false,
  nativeInstallmentRemaining: 0, installmentRemaining: 0, nativeMonthlyInstallment: 0, installmentMarkupShare: 0, monthsLeft: 0, missedMonths: 0
});
S.housing.currentHomeId = 'prop_house';
S.housing.currentHomeName = 'Surrey Detached House';
S.housing.currentShape = 'villa';
S.journal.push({ id: 'j_proof', turn: 0, year: 1989, month: 10, age: 40, category: 'milestone', text: 'QA save: 1989 house for wing-cost proof.' });
const json = JSON.stringify(S).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
writeFileSync('/downloads/inject_save247_house.js', `localStorage.setItem("world_life_2_save_v1", "${json}"); "save-injected";\n`);
console.log('written');
