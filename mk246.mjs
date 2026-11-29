import { createNewLifeState, ensureExtendedState } from './src/core/schema.js';
import { normalizeBusiness } from './src/systems/businessEngine.js';
import { readFileSync, writeFileSync } from 'node:fs';

const S = createNewLifeState({ country: 'egy', birthYear: 1965, seed: 24601 });
ensureExtendedState(S);
S.player.firstName = 'Karim'; S.player.familyName = 'Hawaa'; S.player.fullName = 'Karim Hawaa';
S.people.player.firstName = 'Karim'; S.people.player.familyName = 'Hawaa'; S.people.player.fullName = 'Karim Hawaa';
S.age = 45; S.player.age = 45; S.people.player.age = 45;
S.year = 2010; S.currentYear = 2010; S.month = 3;
S.country = 'gbr'; S.city = 'London';
S.player.residenceCountry = 'gbr'; S.player.city = 'London'; S.people.player.residenceCountry = 'gbr'; S.people.player.city = 'London';
S.money.cash = 500000;
S.legal.citizenships = ['egy']; S.player.citizenships = ['egy']; S.people.player.citizenships = ['egy'];
S.legal.passports = [{ country: 'egy', issuedYear: 2005, expiresYear: 2015 }];
S.legal.residency = { kind: 'undocumented', country: 'gbr', permitName: 'Expired Status (Overstay)', sponsorName: null, sponsorArchetype: null, expiresYear: null, expiresMonth: null, graceMonthsLeft: 0, yearsInCountryLegally: 0, familySponsored: false };
const biz = normalizeBusiness(S, {
  id: 'biz_hawaa1', typeId: 'pharmacy', name: 'Hawaa Specialty', country: 'gbr', figuresCurrency: 'gbr',
  city: 'London', level: 2, monthlyRev: 20000, monthlyCost: 6610, capitalInvested: 90000, totalCapitalIn: 90000,
  staff: [], history: [], repeatRate: 0.4, mode: 'full_time', foundedYear: 2007, foundedMonth: 4,
  premises: { kind: 'rented', label: 'High-street unit', monthlyRentLocal: 1800, conditionPct: 88, leaseMonthsLeft: 20 }
});
S.career.businesses = [biz];
S.journal.push({ id: 'j_proof', turn: 0, year: 2010, month: 3, age: 45, category: 'milestone', text: 'QA save: undocumented overstay in the UK, owns a pharmacy — deportation-card proof.' });
const json = JSON.stringify(S).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
writeFileSync('/downloads/inject_save246_deport.js', `localStorage.setItem("world_life_2_save_v1", "${json}"); "save-injected";\n`);
console.log('written', json.length);
