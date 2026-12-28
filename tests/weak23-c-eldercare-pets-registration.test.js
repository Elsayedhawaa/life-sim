import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  oldAgeCareQuote, chooseOldAgeCare, tickOldAgeCareMonthly,
  adoptCompanionPet, rehomePet, petRehomeQuote
} from '../src/systems/completeLifeSystems.js';
import {
  settleHouseholdMonth, renewCarRegistration, monthlyCarFuelCost,
  leisureMonthlyLocal, careHomeSoloHousehold
} from '../src/systems/economyEngine.js';
import { registrationRenewalQuote } from '../src/systems/transportMobility.js';
import { canRenewRegistration, renderRegistrationCostsHtml } from '../src/ui/carDocuments.js';
import { convertCurrency } from '../src/data/economy.js';

/* Weak23-C — residuals after weak20-B/D. The four headline items were
   already fixed there (care-home basket/rent, carer age/health, pet
   rehome verb, modelled renewal in 17 countries). Executed probes on
   weak22 26fbd73c found what they left:
   1. A solo care-home resident still burned a household's car fuel,
      paid gym/sports-club/home-internet on the empty home, and took
      the June pet happiness from an animal at that empty home; a pet
      could be left alone there by moving into care.
   2. A separated spouse was offered as free full-capacity daily care
      and kept caring after a separation; care could be chosen from a
      cell and billed on top of it.
   3. Pets could be adopted in jail, homeless and into a care home.
   4. Registration: the purchase year could be charged again as a
      renewal, missed years were free on renewal, the Egyptian button
      stayed up after payment, and an Egyptian receipt was charged
      one-for-one in the player's new currency (1,060 EGP as 1,060 EUR). */
function mk(country = 'deu', birthYear = 1955) {
  const s = createNewLifeState({ country, seed: 11, birthYear });
  ensureExtendedState(s);
  s.year = 2026; s.month = 6; s.player.age = 71; s.money.cash = 1000000; s.money.savings = 0;
  return s;
}
function addRelative(s, { age, health, role = 'spouse', stage }) {
  const p = createPerson(s, { age, role, gender: 'f', residenceCountry: s.country });
  p.vitals = { ...(p.vitals || {}), health };
  if (stage) p.relationshipProgress = { ...(p.relationshipProgress || {}), stage };
  s.people[p.id] = p;
  if (role === 'spouse') s.relations.spouseIds = [p.id];
  else if (role === 'child') s.relations.childIds = [...(s.relations.childIds || []), p.id];
  return p;
}
const car = (country, extra = {}) => ({ id: 'c1', name: 'Test Car', country, class: 'mid', boughtYear: 2024, manufYear: 2024, condition: 90, monthlyUpkeep: 100, ledger: { price: 10000, fuel: 0, upkeep: 0, months: 0 }, ...extra });

/* 1a. Solo resident: outings fuel, paused home subscriptions, no June
       pet lift; family at home keep the household figures. */
{
  const s = mk();
  s.housing.mode = 'rent'; s.housing.monthlyRent = 1200;
  s.cars = [car('deu', { registration: { paidYear: 2026, totalPaid: 0, renewals: 0 } })];
  s.leisureMemberships = {
    gym: { monthlyUsd: 50, paidThrough: 0 },
    broadband: { monthlyUsd: 45, paidThrough: 0 },
    streaming: { monthlyUsd: 18, paidThrough: 0 }
  };
  const fuelHome = monthlyCarFuelCost(s, s.cars[0]);
  const leisureHome = leisureMonthlyLocal(s);
  assert.ok(fuelHome > 0 && leisureHome > 0);
  chooseOldAgeCare(s, 'care_home');
  assert.equal(careHomeSoloHousehold(s), true);
  const fuelCare = monthlyCarFuelCost(s, s.cars[0]);
  assert.ok(fuelCare > 0 && fuelCare < fuelHome, 'the resident car does outings, not a household month');
  assert.equal(fuelCare, Math.round(fuelHome * 0.3), 'modelled 300 of 1,000 km');
  const leisureCare = leisureMonthlyLocal(s);
  assert.ok(leisureCare > 0 && leisureCare < leisureHome, 'streaming travels, gym and home internet pause');
  settleHouseholdMonth(s);
  assert.equal(s.money.lastMonthSummary.leisure, leisureCare, 'the charged leisure is the quoted leisure');
  assert.equal(s.money.lastMonthSummary.carFuel, fuelCare, 'the charged fuel is the quoted fuel');
  assert.equal(s.leisureMemberships.gym.paidThrough, 0, 'a paused subscription is not stamped paid');

  const withSpouse = mk();
  addRelative(withSpouse, { age: 68, health: 80 });
  withSpouse.cars = [car('deu')];
  withSpouse.leisureMemberships = { gym: { monthlyUsd: 50, paidThrough: 0 } };
  chooseOldAgeCare(withSpouse, 'care_home');
  assert.equal(careHomeSoloHousehold(withSpouse), false, 'family at home is not a solo household');
  assert.equal(monthlyCarFuelCost(withSpouse, withSpouse.cars[0]), fuelHome,
    'the spouse at home keeps the household mileage');
  assert.ok(leisureMonthlyLocal(withSpouse) > 0, 'the home gym subscription stands with family at home');
}

/* 1b. A pet is not left alone in the empty home; family at home keep
       it, and rehoming first opens the care-home door at the quote. */
{
  const s = mk();
  assert.equal(adoptCompanionPet(s, 'cat_mau').ok, true);
  const petName = s.pets[0].name;
  assert.equal(chooseOldAgeCare(s, 'care_home').msg,
    `${petName} cannot come to the care home and nobody is at home to care for the animal. Rehome the animal via the shelter first, on the Pets screen.`);
  assert.ok(!s.oldAgeCare, 'no arrangement was made over the animal');
  const fee = petRehomeQuote(s, s.pets[0]).fee;
  const cash0 = s.money.cash;
  assert.equal(rehomePet(s, s.pets[0].id).ok, true);
  assert.equal(cash0 - s.money.cash, fee, 'the surrender charge is the quoted fee');
  assert.equal(chooseOldAgeCare(s, 'care_home').msg, 'Care arranged.');

  const withSpouse = mk();
  addRelative(withSpouse, { age: 68, health: 80 });
  adoptCompanionPet(withSpouse, 'cat_mau');
  assert.equal(chooseOldAgeCare(withSpouse, 'care_home').msg, 'Care arranged.',
    'family at home keep the animal, so the move is not blocked');
  assert.equal(withSpouse.pets.length, 1);
}

/* 2. Separated spouse: not offered, named; separation ends care;
      jail gates choosing and pauses billing. */
{
  const s = mk();
  const sp = addRelative(s, { age: 60, health: 90, stage: 'separated' });
  const q = oldAgeCareQuote(s);
  assert.equal(q.family, null, 'a separated spouse is not daily care');
  assert.equal(chooseOldAgeCare(s, 'family').msg,
    `${sp.firstName} cannot give daily care: you are separated, so daily care from them is not on offer. Choose a home carer or a care home.`);
  assert.ok(!s.oldAgeCare);

  const caring = mk();
  const spouse = addRelative(caring, { age: 60, health: 90 });
  assert.equal(chooseOldAgeCare(caring, 'family').msg, 'Care arranged.');
  spouse.relationshipProgress = { ...(spouse.relationshipProgress || {}), stage: 'separated' };
  tickOldAgeCareMonthly(caring);
  assert.equal(caring.oldAgeCare, null, 'separation ends the daily care');
  assert.equal(caring.journal[0].text,
    `You and ${spouse.firstName} are separated, so the daily family care has ended. Choose a new arrangement on the Medical tab.`);

  const jailed = mk();
  jailed.legal.jail = { monthsLeft: 6 };
  assert.equal(chooseOldAgeCare(jailed, 'care_home').msg,
    'Care arrangements wait until you are out. Inside, the prison houses and feeds you.');
  assert.ok(!jailed.oldAgeCare);

  const inside = mk();
  chooseOldAgeCare(inside, 'care_home');
  const monthly = inside.oldAgeCare.monthly;
  inside.legal.jail = { monthsLeft: 6 };
  const cash0 = inside.money.cash;
  tickOldAgeCareMonthly(inside);
  tickOldAgeCareMonthly(inside);
  assert.equal(inside.money.cash, cash0, 'no care fee is billed on top of a cell');
  assert.equal(inside.journal.filter(j => j.text === 'Your care arrangement is paused while you are inside, so no care fee is charged. It resumes when you are out.').length, 1,
    'the pause is journalled once per spell');
  inside.legal.jail = { monthsLeft: 0 };
  tickOldAgeCareMonthly(inside);
  assert.equal(cash0 - inside.money.cash, monthly, 'billing resumes at the arranged fee on release');

  const homeless = mk();
  homeless.housing.mode = 'homeless';
  assert.equal(chooseOldAgeCare(homeless, 'home_carer').msg,
    'A home carer comes to a home, and you have none just now. Choose family care or a care home.');
}

/* 3. Adoption needs a home and a person in it; rehoming stays open. */
{
  const jailed = mk('deu', 1990); jailed.player.age = 36;
  jailed.legal.jail = { monthsLeft: 6 };
  assert.equal(adoptCompanionPet(jailed, 'cat_mau').msg,
    'You cannot adopt an animal while you are inside. The shelter will still be there when you are out.');
  assert.equal(jailed.pets.length, 0);

  const homeless = mk('deu', 1990); homeless.player.age = 36;
  homeless.housing.mode = 'homeless';
  assert.equal(adoptCompanionPet(homeless, 'cat_mau').msg,
    'You have no home to bring an animal to. Get housed first, then adopt.');
  assert.equal(homeless.pets.length, 0);

  const resident = mk();
  addRelative(resident, { age: 68, health: 80 });
  chooseOldAgeCare(resident, 'care_home');
  assert.equal(adoptCompanionPet(resident, 'cat_mau').msg,
    "The care home does not take residents' pets. An animal already with family at home stays theirs to care for.");
  assert.equal(resident.pets.length, 0);
}

/* 4a. Purchase year is covered; missed years are quoted and charged. */
{
  const s = mk('gbr'); s.player.age = 36;
  s.cars = [car('gbr', { boughtYear: 2026, manufYear: 2026 })];
  assert.equal(canRenewRegistration(s, s.cars[0]), false, 'no renewal button in the purchase year');
  const cash0 = s.money.cash;
  assert.equal(renewCarRegistration(s, 'c1').msg,
    'Registration on the Test Car is covered to 2026 by the registration paid at the sale. Nothing was charged again.');
  assert.equal(s.money.cash, cash0, 'the purchase year is not charged twice');

  const lapsed = mk('gbr'); lapsed.player.age = 36;
  lapsed.cars = [car('gbr', { boughtYear: 2019, manufYear: 2019, registration: { paidYear: 2020, totalPaid: 0, renewals: 1 } })];
  const q = registrationRenewalQuote(lapsed, lapsed.cars[0]);
  assert.equal(q.fee, 200, 'the yearly modelled figure stands');
  assert.equal(q.backYears, 5, '2021 to 2025 are the missed years');
  assert.equal(q.totalDue, 1200, 'this year and five missed years at 200 a year');
  assert.equal(q.sentence,
    'Registration renewal on the Test Car is 1,200 GBP for 2026 and the 5 missed years before it, 200 GBP a year (modelled figure for United Kingdom, not a published fee).');
  const html = renderRegistrationCostsHtml(lapsed, lapsed.cars[0]);
  assert.ok(html.includes('This year and the 5 missed years before it, at 200 GBP a year (modelled arrears).'),
    'the card names the arrears in a whole sentence');
  assert.ok(html.includes('1,200 GBP'), 'the card total is the quoted total');
  const before = lapsed.money.cash;
  assert.equal(renewCarRegistration(lapsed, 'c1').msg,
    'Registration renewed on the Test Car: 1,200 GBP, covering 2026 and the 5 missed years before it (modelled figure). Next due 2027.');
  assert.equal(before - lapsed.money.cash, 1200, 'the charge is the quoted total, arrears included');
  assert.equal(lapsed.cars[0].registration.paidYear, 2026);
  assert.equal(canRenewRegistration(lapsed, lapsed.cars[0]), false, 'the button goes away once covered');

  const broke = mk('gbr'); broke.player.age = 36; broke.money.cash = 500;
  broke.cars = [car('gbr', { boughtYear: 2019, manufYear: 2019, registration: { paidYear: 2020, totalPaid: 0, renewals: 1 } })];
  assert.equal(renewCarRegistration(broke, 'c1').msg,
    'Renewing the registration on the Test Car costs 1,200 GBP, covering 2026 and the 5 missed years before it (modelled figure) and you have 500 GBP in cash.');
  assert.equal(broke.money.cash, 500, 'a refused renewal takes nothing');
}

/* 4b. Egypt: button follows cover, receipt converts abroad. */
{
  const corolla = (extra = {}) => ({ id: 'car_0', name: 'Toyota Corolla', country: 'egy', boughtYear: 2024, body: 'SEDAN', condition: 100, monthlyUpkeep: 800, registration: { paidYear: 2025, totalPaid: 0, renewals: 1 }, ledger: { price: 1280000, fuel: 0, upkeep: 0, repairs: 0, months: 3 }, ...extra });

  const home = mk('egy'); home.player.age = 36;
  home.cars = [corolla()];
  assert.equal(canRenewRegistration(home, home.cars[0]), true);
  const cashHome = home.money.cash;
  const rHome = renewCarRegistration(home, 'car_0');
  assert.equal(rHome.ok, true);
  const egpTotal = cashHome - home.money.cash;
  assert.ok(egpTotal > 0);
  assert.equal(rHome.msg, `Registration renewed on the Toyota Corolla: ${egpTotal.toLocaleString('en-US')} EGP.`);
  assert.equal(canRenewRegistration(home, home.cars[0]), false,
    'the Egyptian button goes away once the year is paid');

  const abroad = mk('deu'); abroad.player.age = 36;
  abroad.cars = [corolla()];
  const expectedEur = Math.max(1, Math.round(convertCurrency(egpTotal, 'egy', 'deu', 2026)));
  assert.ok(expectedEur < egpTotal, 'the converted figure is not the EGP figure one-for-one');
  const cashAbroad = abroad.money.cash;
  const rAbroad = renewCarRegistration(abroad, 'car_0');
  assert.equal(cashAbroad - abroad.money.cash, expectedEur,
    'the Egyptian receipt is converted once into the player money');
  assert.equal(rAbroad.msg,
    `Registration renewed on the Toyota Corolla: ${expectedEur.toLocaleString('en-US')} EUR (${egpTotal.toLocaleString('en-US')} EGP on the Egyptian receipt).`);
  assert.equal(canRenewRegistration(abroad, abroad.cars[0]), false);

  const bought = mk('egy'); bought.player.age = 36;
  bought.cars = [corolla({ boughtYear: 2026, registration: undefined })];
  assert.equal(canRenewRegistration(bought, bought.cars[0]), false,
    'no Egyptian renewal button in the purchase year');
  assert.equal(renewCarRegistration(bought, 'car_0').msg,
    'Registration on the Toyota Corolla is covered to 2026 by the registration paid at the sale. Nothing was charged again.');
}

console.log('weak23-c eldercare/pets/registration: all assertions passed');
