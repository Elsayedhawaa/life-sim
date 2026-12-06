// P4b (play tester replay, May 1998 save). Three things happened on his first load and two of them contradicted each other: the
// revaluation line said "up from 17,995,687", a figure he never saw (it already carried the new deposit liability), and the deposit
// line said the headline was lower. And a tenant's stored pay was rewritten from 118,637 to 406 with nothing said.
// The lines now chain in the order they happened, from what he last saw: revaluation (without the liability), then deposits (the final
// figure, the only line that says "Your net worth is"), and a line for every tenant whose stored pay moved. Each prints once.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, computeNetWorthLocal } from '../src/core/schema.js';
import { formatMoney } from '../src/data/countries.js';

/* v676b (parent ruling, 5 Dec 2026): the load's own words are repairs, so they are kept in the repair log rather than the
   month feed. The guarantee each check below was written for is unchanged and is asserted against that log. Updated for that
   rule, not a fault fixed. */
const mkStore = obj => { const st = new Map([['world_life_2_save_v1', JSON.stringify(obj)]]); globalThis.localStorage = { getItem: k => st.get(k) ?? null, setItem: (k, v) => st.set(k, v), removeItem: k => st.delete(k), _st: st }; };
const S = createNewLifeState({ country: 'egy', seed: 31, birthYear: 1970, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 28;
S.people.p_karim = { id: 'p_karim', firstName: 'Karim', lastName: 'Soliman', fullName: 'Karim Soliman', alive: true, age: 38, residenceCountry: 'egy', career: { employer: 'Dar Al Fouad Hospital', title: 'Nurse', monthlyIncomeNative: 118637, incomeIndexYear: 1998 } };
const home = (id, name, country, valueLocal, tenant, dep) => ({ id, name, shape: 'villa', country, valueLocal, nativeValue: valueLocal, valueBaseLocal: valueLocal, conditionPct: 85, rentedOut: true, tenantMode: 'long_term',
  landlord: { tenant, deposit: { months: 1, amountLocal: dep, held: true, returnedLocal: 0, keptLocal: 0 }, lease: { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false, rentNative: 32657, signedYear: 1997 }, damage: [], pendingMoves: [], voidMonths: 0, monthsSinceMaintenance: 2 } });
const karim = { personId: 'p_karim', name: 'Karim Soliman', jobTitle: 'Nurse', employer: 'Dar Al Fouad Hospital', monthlyIncomeLocal: 112069, reliability: 48, relationship: 46, monthsHere: 17, lateMonths: 0, arrearsLocal: 0, jobLost: false, eviction: null, graceMonthsLeft: 0 };
S.housing.properties = [home('p1', 'Test Villa', 'egy', 1, karim, 140086)];
Object.assign(S.housing.properties[0], { nativeValue: 3000000, valueYear: 1995, furnishedRooms: {}, upgrades: [] }); delete S.housing.properties[0].valueBaseLocal; /* stored before the one-owner revaluation */
delete S.migrations?.propertyValueOwnerAnnounced; delete S.housing.depositLiabilityNoted;
const save = JSON.parse(JSON.stringify(S)); delete save.world;
const seenBefore = computeNetWorthLocal(save) + 140086; /* the screen he last read counted the deposits as his */
mkStore(save);
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const g1 = loadGameFromStorage();
const finalNw = computeNetWorthLocal(g1);
const reprice = (g1.repairLog || []).filter(j => /Property values now follow/.test(j.text));
const deposit = (g1.repairLog || []).filter(j => /were being counted as yours/.test(j.text));
const pay = (g1.repairLog || []).filter(j => /pay on file for/.test(j.text));
assert.equal(reprice.length, 1, 'the revaluation is said: ' + (g1.repairLog || []).slice(0, 5).map(j => j.text.slice(0, 80)).join(' | '));
assert.equal(deposit.length, 1, 'the deposit line is said');
assert.equal(pay.length, 1, 'and the rewritten pay is said');

/* each step is true and they chain: seen, revalued, final */
const m = reprice[0].text.match(/from ([\d,]+) EGP to ([\d,]+) EGP/);
assert.ok(m, 'the revaluation names both figures: ' + reprice[0].text);
assert.equal(m[1], Number(seenBefore).toLocaleString('en-US'), 'it starts from the figure he last saw, not one with the new liability in it');
assert.equal(m[2], (finalNw + 140086).toLocaleString('en-US'), 'and ends at the revalued figure before the deposits come off');
assert.ok(deposit[0].text.includes(`Your net worth is ${formatMoney(finalNw, 'egy')}`), 'the deposit line ends the chain with the final figure');
assert.ok(deposit[0].text.includes('140,086'), 'and names what came off');
assert.ok(!/Your net worth is/.test(reprice[0].text) && !/Your net worth is/.test(pay[0].text), 'only the last line says "Your net worth is"');
assert.ok((g1.repairLog || []).indexOf(reprice[0]) > (g1.repairLog || []).indexOf(deposit[0]), 'the revaluation was written first (the log lists newest first)');

/* the pay line: the old figure, the new one, and why */
assert.match(pay[0].text, /Karim Soliman, nurse, from 118,637 EGP a month to 406 EGP/, 'the old and new pay: ' + pay[0].text);
assert.match(pay[0].text, /what their job pays/, 'and why');

/* once: three loads of the written-back save */
let g = g1;
for (let i = 0; i < 2; i++) { mkStore(JSON.parse(localStorage._st.get('world_life_2_save_v1'))); g = loadGameFromStorage(); }
for (const re of [/Property values now follow/, /were being counted as yours/, /pay on file for/]) assert.equal((g.repairLog || []).filter(j => re.test(j.text)).length, 1, 'still once after three loads: ' + re);
console.log('P4b load notices: revaluation, deposits and rewritten pay chain in order and print once - OK');
