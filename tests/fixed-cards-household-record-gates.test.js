import assert from 'node:assert/strict';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import { eventGatePasses, getRandomLifeEventById, resolveEventCtx } from '../src/systems/eventEngine.js';
import { eidMonth, ramadanStartMonth } from '../src/data/ramadanDates.js';

let checks = 0;
const ok = (v, m) => { assert.ok(v, m); checks++; };

function state({ country = 'egy', age = 40, year = 2026, month = 8 } = {}) {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7 });
  ensureExtendedState(S);
  S.country = country; S.homeCountry = country; S.year = year; S.month = month; S.pacing = 'monthly';
  S.player.age = age; S.player.religion = 'muslim';
  S.money.cash = 5000; S.money.savings = 0;
  S.relations.childIds = []; S.relations.spouseIds = []; S.relations.partnerId = null;
  S.relations.siblingIds = []; S.relations.friendIds = [];
  S.career.employed = true;
  S.career.job = { employer: 'Delta Bank', title: 'Clerk', weeklyHours: 40, monthsAtFirm: 60, performance: 70, workMode: 'normal' };
  S.housing.mode = 'rent'; S.housing.currentShape = 'apartment'; S.housing.monthlyRent = 3000;
  S.pets = []; S.inventory = []; S.creditCards = []; S.money.loans = [];
  if (S.player.appearance) S.player.appearance.glasses = false;
  return S;
}
function add(S, role, list, age, firstName, extra = {}) {
  const p = createPerson(S, { role, age, firstName });
  p.residenceCountry = S.country;
  Object.assign(p, extra);
  S.people[p.id] = p;
  if (list) S.relations[list] = [...(S.relations[list] || []), p.id];
  return p;
}
const gate = (S, id) => eventGatePasses(getRandomLifeEventById(id), S, { ignoreHistory: true });
const build = (S, id) => { const ev = getRandomLifeEventById(id); return ev.build(S, resolveEventCtx(S, ev)); };

/* The converted class declares the record its words assert. */
const CONVERTED = [
  'ev_money_electricity_spike','ev_money_fridge_breaks','ev_money_phone_screen',
  'ev_money_card_minimum','ev_money_overdraft_fee','ev_money_collector_call',
  'ev_money_tax_refund','ev_money_gamiya_payout','ev_money_funeral_collection',
  'ev_money_eid_children','ev_money_ramadan_food','ev_money_ac_bill',
  'ev_money_plumber_leak','ev_money_grocery_inflation','ev_money_sell_furniture',
  'ev_money_utility_reconnection','ev_money_internet_bill','ev_money_pet_vet',
  'ev_money_broken_glasses','ev_money_sell_old_phone','ev_life_broken_kettle',
  'ev_life_washing_flood','ev_life_fridge_breaks','ev_life_leaky_tap',
  'ev_life_heatwave_ac','ev_life_cold_snap_heater','ev_life_bad_mattress',
  'ev_life_lift_stuck','ev_life_loud_neighbour','ev_life_old_neighbour_moves',
  'ev_life_water_cut',
];
ok(CONVERTED.length >= 30, 'batch is 30+ cards');
for (const id of CONVERTED) ok(getRandomLifeEventById(id)?.gates?.record, `${id} gates on the record`);

/* Cut by name: a move and a houseplant no record holds. */
ok(!getRandomLifeEventById('ev_money_moving_costs'), 'moving-day card cut, no move on record');
ok(!getRandomLifeEventById('ev_life_dying_plant'), 'dying-plant card cut, no plant on record');

/* Household bills belong to the household the player runs. */
{
  const S = state();
  for (const id of ['ev_money_electricity_spike','ev_money_grocery_inflation','ev_money_internet_bill','ev_money_plumber_leak','ev_life_leaky_tap']) {
    ok(gate(S, id), `${id} offered to a renter running the household`);
  }
  S.housing.mode = 'parents';
  for (const id of ['ev_money_electricity_spike','ev_money_grocery_inflation','ev_money_internet_bill','ev_money_plumber_leak','ev_life_leaky_tap']) {
    ok(!gate(S, id), `${id} refused at the parents' home, whose bill it is not`);
  }
  S.housing.mode = 'employer_provided';
  ok(!gate(S, 'ev_money_electricity_spike'), 'employer-provided home: the bill is not the player\'s');
  delete S.housing.mode;
  ok(gate(S, 'ev_money_electricity_spike'), 'unknown housing mode on an older save does not block');
}

/* Appliances are owned on the inventory record or the card stays silent —
   the washing-machine precedent, applied to the whole class. */
{
  const S = state();
  for (const id of ['ev_money_fridge_breaks','ev_life_fridge_breaks','ev_life_broken_kettle','ev_life_washing_flood','ev_life_bad_mattress','ev_money_phone_screen','ev_money_sell_furniture']) {
    ok(!gate(S, id), `${id} refused with nothing owned on record`);
  }
  S.inventory = [
    { id: 'i1', name: 'Home basics 400L Fridge', category: 'appliances', valueLocal: 20000 },
    { id: 'i2', name: 'Home basics Electric Kettle', category: 'appliances', valueLocal: 800 },
    { id: 'i3', name: 'Home basics Washing machine, 7kg', category: 'appliances', valueLocal: 15000 },
    { id: 'i4', name: 'Home basics Mattress cover, double', category: 'furniture', valueLocal: 400 },
    { id: 'i5', name: 'Phone X', category: 'phone', valueLocal: 9000 },
  ];
  for (const id of ['ev_money_fridge_breaks','ev_life_fridge_breaks','ev_life_broken_kettle','ev_life_washing_flood','ev_money_phone_screen']) {
    ok(gate(S, id), `${id} offered once the thing is owned on record`);
  }
  ok(!gate(S, 'ev_life_bad_mattress'), 'a mattress cover is not a mattress');
  S.inventory.push({ id: 'i6', name: 'Home basics Pocket-spring mattress, double', category: 'furniture', valueLocal: 12000 });
  ok(gate(S, 'ev_life_bad_mattress'), 'a recorded mattress may wreck a back');
  ok(gate(S, 'ev_money_sell_furniture'), 'recorded furniture may be sold');
  const scene = build(S, 'ev_money_sell_furniture');
  ok(/Pocket-spring mattress/.test(scene.text), 'the piece sold is the recorded piece, at its recorded value');
  const cashBefore = S.money.cash;
  scene.choices[0].effect(S);
  ok(S.money.cash === cashBefore + 12000, 'selling pays the recorded value');
  ok(!S.inventory.some((it) => it.id === 'i6'), 'and the piece leaves the record');
  delete S.inventory;
  ok(gate(S, 'ev_life_broken_kettle'), 'no inventory field on an older save does not block');
}

/* The pet in the text is the pet on the record. */
{
  const S = state();
  ok(!gate(S, 'ev_money_pet_vet'), 'no pet, no vet card');
  S.pets = [{ id: 'pet1', name: 'Rex', species: 'Dog', health: 60 }];
  ok(gate(S, 'ev_money_pet_vet'), 'a recorded pet may need the vet');
  const scene = build(S, 'ev_money_pet_vet');
  ok(/Rex/.test(scene.text) && /dog/.test(scene.text) && !/cat/i.test(scene.text), 'the card names Rex the dog, not an invented cat');
  scene.choices[0].effect(S);
  ok(S.pets[0].health === 75, 'treatment moves the pet record');
  delete S.pets;
  ok(gate(S, 'ev_money_pet_vet'), 'no pets field on an older save does not block');
}

/* Glasses break only for a glasses wearer. */
{
  const S = state();
  ok(!gate(S, 'ev_money_broken_glasses'), 'no glasses, none break');
  S.player.appearance.glasses = true;
  ok(gate(S, 'ev_money_broken_glasses'), 'glasses on record may break');
  delete S.player.appearance.glasses;
  ok(gate(S, 'ev_money_broken_glasses'), 'unknown glasses state does not block');
}

/* Account cards mirror their builds' own record checks at the gate. */
{
  const S = state();
  ok(!gate(S, 'ev_money_card_minimum'), 'no card balance, no statement card');
  S.creditCards = [{ id: 'c1', name: 'Card', balance: 3000 }];
  ok(gate(S, 'ev_money_card_minimum'), 'a card balance may be presented');
  ok(!gate(S, 'ev_money_collector_call'), 'no collections loan, no collector');
  S.money.loans = [{ id: 'l1', label: 'Loan', balance: 4000, inCollections: true }];
  ok(gate(S, 'ev_money_collector_call'), 'a collections loan may call');
  ok(!gate(S, 'ev_money_overdraft_fee'), 'cash above zero, no shortfall card');
  S.money.cash = -500;
  ok(gate(S, 'ev_money_overdraft_fee'), 'cash below zero may be presented');
  S.money.cash = 5000;
  S.money.lastGamiyaPayout = null;
  ok(!gate(S, 'ev_money_gamiya_payout'), 'no recorded payout, no payout card');
  S.money.lastGamiyaPayout = { amount: 6000, country: 'egy', narrated: false };
  ok(gate(S, 'ev_money_gamiya_payout'), 'a recorded payout may be narrated');
  S.money.lastMonthSummary = { tax: 0 };
  ok(!gate(S, 'ev_money_tax_refund'), 'no payroll tax settled, no tax statement');
  S.money.lastMonthSummary = { tax: 1200 };
  ok(gate(S, 'ev_money_tax_refund'), 'settled payroll tax may be stated');
}

/* Eid and Ramadan cards ask religion and season at the gate, not only in
   the build, and the mother cooked at is in the same country. */
{
  const S = state();
  add(S, 'child', 'childIds', 8, 'Omar');
  const mom = add(S, 'mother', null, 65, 'Fatma');
  S.relations.motherId = mom.id;
  S.month = eidMonth(S.year);
  ok(gate(S, 'ev_money_eid_children'), 'Muslim player in the Eid window');
  S.player.religion = 'christian';
  ok(!gate(S, 'ev_money_eid_children'), 'a Christian player gets no Eid card');
  S.player.religion = 'muslim';
  S.month = ramadanStartMonth(S.year);
  ok(gate(S, 'ev_money_ramadan_food'), 'Ramadan food in the month Ramadan starts');
  S.month = (ramadanStartMonth(S.year) % 12) + 1;
  ok(!gate(S, 'ev_money_ramadan_food'), 'no Ramadan food card out of season');
  S.month = ramadanStartMonth(S.year);
  mom.residenceCountry = 'usa';
  ok(!gate(S, 'ev_money_ramadan_food'), 'mother abroad: no cooking at her place');
  mom.residenceCountry = 'egy';
  S.housing.mode = 'parents';
  ok(!gate(S, 'ev_money_ramadan_food'), 'at the parents\' home the family table is not the player\'s bill');
}

/* Season and climate: AC in a hot summer, heater in a cold winter,
   flipped south, silent where the words do not fit the country. */
{
  const S = state({ month: 8 });
  ok(gate(S, 'ev_money_ac_bill'), 'AC bill in an Egyptian August');
  ok(gate(S, 'ev_life_heatwave_ac'), 'heatwave AC in an Egyptian August');
  S.month = 1;
  ok(!gate(S, 'ev_money_ac_bill'), 'no AC bill in an Egyptian January');
  ok(gate(S, 'ev_life_cold_snap_heater'), 'heater card in an Egyptian January');
  S.month = 7;
  ok(!gate(S, 'ev_life_cold_snap_heater'), 'no cold snap in an Egyptian July');
  const uk = state({ country: 'gbr', month: 8 });
  ok(!gate(uk, 'ev_money_ac_bill'), 'no brutal-AC bill in Britain');
  ok(!gate(uk, 'ev_life_heatwave_ac'), 'no AC-died heatwave card in Britain');
  const sau = state({ country: 'sau', month: 1 });
  ok(!gate(sau, 'ev_life_cold_snap_heater'), 'no breath-visible cold snap in Saudi Arabia');
  const aus = state({ country: 'aus', month: 2 });
  ok(gate(aus, 'ev_money_ac_bill'), 'AC bill in an Australian February');
  aus.month = 8;
  ok(!gate(aus, 'ev_money_ac_bill'), 'no AC bill in an Australian August');
  ok(gate(aus, 'ev_life_cold_snap_heater'), 'heater card in an Australian August');
}

/* Building cards need a building: a villa has no lift, hall or flat wall. */
{
  const S = state();
  add(S, 'friend', 'friendIds', 38, 'Karim');
  for (const id of ['ev_life_lift_stuck','ev_life_loud_neighbour','ev_life_old_neighbour_moves','ev_life_water_cut','ev_money_funeral_collection']) {
    ok(gate(S, id), `${id} offered in an apartment`);
  }
  S.housing.currentShape = 'villa';
  for (const id of ['ev_life_lift_stuck','ev_life_loud_neighbour','ev_life_old_neighbour_moves','ev_life_water_cut','ev_money_funeral_collection']) {
    ok(!gate(S, id), `${id} refused in a villa`);
  }
  delete S.housing.currentShape;
  ok(gate(S, 'ev_life_lift_stuck'), 'unknown home shape on an older save does not block');
}

/* The plumber's landlord exists only for a renter; the utility card's
   mother is in the same country and the cut-off is power, not gas. */
{
  const S = state();
  ok(build(S, 'ev_money_plumber_leak').choices.some((c) => /landlord/.test(c.label)), 'a renter may ask the landlord');
  S.housing.mode = 'owned';
  ok(!build(S, 'ev_money_plumber_leak').choices.some((c) => /landlord/.test(c.label)), 'an owner is offered no landlord');
  const mom = add(S, 'mother', null, 65, 'Fatma');
  S.relations.motherId = mom.id;
  ok(gate(S, 'ev_money_utility_reconnection'), 'power cut with mother in the same country');
  ok(!/gas/i.test(build(S, 'ev_money_utility_reconnection').text), 'the cut-off asserted is power, not a gas stove');
  mom.residenceCountry = 'usa';
  ok(!gate(S, 'ev_money_utility_reconnection'), 'mother abroad: no cooking at her place');
}

/* The phone sold or given is the recorded phone, to a school-age child
   in the same country; selling removes it. */
{
  const S = state();
  const kid = add(S, 'child', 'childIds', 3, 'Omar');
  S.inventory = [{ id: 'p1', name: 'Phone X', category: 'phone', valueLocal: 9000 }];
  ok(!gate(S, 'ev_money_sell_old_phone'), 'no phone handed to a three-year-old');
  kid.age = 12;
  ok(gate(S, 'ev_money_sell_old_phone'), 'recorded phone, school-age child at home');
  const scene = build(S, 'ev_money_sell_old_phone');
  ok(/Phone X/.test(scene.text), 'the phone in the text is the recorded phone');
  const cashBefore = S.money.cash;
  scene.choices[0].effect(S);
  ok(S.money.cash === cashBefore + 9000 && !S.inventory.length, 'selling pays the recorded value and removes the phone');
}

/* Lost keys assume neither a job nor someone else coming home. */
{
  const S = state();
  const scene = build(S, 'ev_life_lost_keys');
  ok(!/work|someone else gets home/.test(scene.text), 'lost-keys text fits a player with no job and nobody coming home');
}

console.log(`Fixed cards household/record gates: ${checks} checks pass`);
