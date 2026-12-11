import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ALL_VACATIONS } from '../src/data/megaCareerEduMedical.js';
import { planTrip, takeVacationOrPilgrimage } from '../src/systems/completeLifeSystems.js';
import { visitPerson } from '../src/systems/soulEngine.js';
import { applyConsularTouristVisa, CONSULAR_TOURIST_VISAS } from '../src/systems/visaMigrationEngine.js';
import { sellVehicle } from '../src/systems/economyEngine.js';

/* ITEM 7, JOURNAL SLICE: a journal line that names a visa, flight/trip or car
   figure the model invented says (modelled) beside that figure, per the anchor
   register (typed-price:passport-visa-permit-fees, flights-and-trips,
   car-monthly-upkeep). A sourced figure stays unlabelled: the published Egypt
   resale median, the Egypt repair/service/registration sheets, a new car's
   list price and the Saudi/UAE residency grants (which name no price at all).
   No figure moves; only the words around it. */

const journalText = (S) => (S.journal || []).map((e) => e.text).join('\n');

/* Flight/trip: planning and taking a trip both name the modelled cost. */
{
  const S = createNewLifeState({ country: 'gbr', seed: 77 });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 2; S.money.cash = 1e8;
  const dest = ALL_VACATIONS.find((d) => !d.pilgrimage && d.country === 'gbr');
  assert.ok(planTrip(S, dest.id).ok, 'trip plans');
  assert.match(journalText(S), /Planned a \d+-day trip to .*\(.* \(modelled\), departing/, 'planned-trip journal labels the cost modelled');
  S.month = 3;
  assert.ok(takeVacationOrPilgrimage(S, dest.id).ok, 'trip taken');
  assert.match(journalText(S), /getaway to .*\(.* \(modelled\)\)/, 'taken-trip journal labels the cost modelled');
}

/* Flight: visiting someone abroad names the modelled fare. */
{
  const S = createNewLifeState({ country: 'egy', seed: 11 });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 4; S.money.cash = 1e8;
  const id = S.relations.friendIds[0] || Object.keys(S.people).find((k) => k !== 'player' && S.people[k]?.alive);
  const p = S.people[id];
  p.residenceCountry = 'gbr'; p.city = 'London'; p.rel.affection = 50;
  const r = visitPerson(S, p.id);
  assert.ok(r.ok, r.msg);
  assert.match(journalText(S), /You visited .*\(.* \(modelled\) for the trip\)/, 'visit journal labels the fare modelled');
}

/* Visa: a consular refusal names the forfeited fee and the trip funds needed. */
{
  const S = createNewLifeState({ country: 'egy', seed: 2 });
  ensureExtendedState(S);
  S.year = 2026; S.player.age = 30; S.money.cash = 1e8; S.money.savings = 0;
  S.career.employed = false; S.career.job = null; S.career.businesses = [];
  S.education.university = null; S.housing.properties = []; S.relations.spouseIds = [];
  S.legal.passports = [{ country: 'egy', expiresYear: 2036 }];
  S.legal.military.travelPermitted = true;
  assert.equal(applyConsularTouristVisa(S, CONSULAR_TOURIST_VISAS[0].id).ok, false, 'refused without ties');
  assert.match(journalText(S), /Consular refusal .*\(.* \(modelled\) fee forfeited\)/, 'refusal journal labels the fee modelled');
}

/* Car: published resale median stays unlabelled; book value and the running
   total (which carries modelled upkeep) are labelled. Egypt figures unchanged. */
{
  const S = createNewLifeState({ seed: 77, country: 'egy', birthYear: 2001, gender: 'm' });
  ensureExtendedState(S);
  S.cars = [{ id: 'car_1', name: 'Toyota Corolla', boughtYear: 2020, valueLocal: 480000, monthlyUpkeep: 1000, condition: 80, country: 'egy',
    ledger: { price: 900000, fuel: 10000, upkeep: 20000, repairs: 5000, months: 24 } }];
  const cash = S.money.cash;
  assert.ok(sellVehicle(S, 'car_1').ok, 'published-median sale');
  assert.equal(S.money.cash - cash, 1050000, 'Egypt proceeds figure unchanged');
  const line = journalText(S);
  assert.match(line, /Sold your Toyota Corolla for [^.]+\. You paid/, 'published median carries no modelled mark');
  assert.match(line, /fuel, upkeep and repairs cost .* \(modelled\) over 24 months/, 'running total with modelled upkeep is labelled');

  S.cars = [{ id: 'car_2', name: 'BMW 320i', boughtYear: 2020, valueLocal: 900000, monthlyUpkeep: 1000, condition: 80, country: 'egy' }];
  assert.ok(sellVehicle(S, 'car_2').ok, 'book-value sale');
  assert.match(journalText(S), /Sold your BMW 320i for .* \(modelled\)\./, 'book-value proceeds are labelled modelled');
}

/* Whole class, pinned at the source: every journal write naming an invented
   visa/flight/car figure carries the one mark; the sourced ones do not. */
const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const labelled = [
  ['src/systems/visaMigrationEngine.js', /disappeared with your \$\{formatMoney\(feeLocal, S\.country\)\} \$\{MODELLED_MARK\} commission/],
  ['src/data/eventsMoneyHealthCareer.js', /booked a flight home for \$\{formatMoney\(A, S\.country\)\} \$\{MODELLED_MARK\}/],
  ['src/data/eventsMoneyHealthCareer.js', /car needed new brakes\. You paid \$\{formatMoney\(A, S\.country\)\} \$\{MODELLED_MARK\}/],
  ['src/data/eventsMoneyHealthCareer.js', /\$\{formatMoney\(A, S\.country\)\} \$\{MODELLED_MARK\} car insurance renewal/],
  ['src/data/eventsEverydayFamily.js', /paid \$\{m\} \$\{MODELLED_MARK\} for their flight home/],
  ['src/data/eventsEverydayFamily.js', /father's car broke down; you paid \$\{formatMoney\(fix, st\.country\)\} \$\{MODELLED_MARK\}/],
  ['src/systems/usedCars.js', /Bought a used .*for \$\{formatMoney\(li\.priceLocal, S\.country\)\} \$\{MODELLED_MARK\}/],
  ['src/systems/economyEngine.js', /Paid \$\{formatMoney\(prem\.premium, S\.country\)\} \$\{MODELLED_MARK\} for comprehensive cover/],
  ['src/systems/storyLibrary.js', /Paid \$\{formatMoney\(fixCost, st\.country\)\} \$\{MODELLED_MARK\} to restore/],
];
for (const [file, re] of labelled) assert.match(src(file), re, `${file} journal line carries the mark: ${re}`);

const unlabelled = [
  ['src/systems/economyEngine.js', /done on your \$\{car\.name\} for \$\{formatMoney\(quote\.total, S\.country\)\}: parts/],
  ['src/systems/economyEngine.js', /Serviced your \$\{car\.name\} at the dealer for \$\{formatMoney\(svc\.yearly, S\.country\)\}\./],
  ['src/systems/completeLifeSystems.js', /Drove out of the showroom in a .*\(\$\{formatMoney\(fullPrice, S\.country\)\}\)\./],
];
for (const [file, re] of unlabelled) assert.match(src(file), re, `${file} sourced journal line stays unlabelled: ${re}`);

console.log('Modelled journal labels: trip, visit fare, consular fee, book-value car and upkeep total labelled modelled; published Egypt median and sourced sheets unlabelled, figures unchanged');
