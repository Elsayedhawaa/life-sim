// v494: what a car sells for comes off the published Egyptian asking-price curve for its exact model year. No percentage
// of what was paid, no nearest-year stretch, no figure at all where the curve has no usable cell.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { carResaleLocal, carModelYear, carModelName, carResaleNote } from '../src/systems/carResale.js';
import { sellVehicle } from '../src/systems/economyEngine.js';

const egy = (car) => carResaleLocal({ country: 'egy' }, car);

// 1) the model year: a used car carries the year it was made, a new one the year it was bought
assert.equal(carModelYear({ manufYear: 2019, boughtYear: 2023 }), 2019, 'used car keeps its build year');
assert.equal(carModelYear({ boughtYear: 2026 }), 2026, 'new car enters at the year it was bought');
assert.equal(carModelYear({}), null, 'no year on the car');

// 2) the model name loses the lot's "(2020, used)" tail
assert.equal(carModelName({ name: 'Toyota Corolla (2020, used)' }), 'Toyota Corolla');

// 3) the figure is the published median for that model year, with its advert count
const corolla = egy({ name: 'Toyota Corolla', boughtYear: 2020, valueLocal: 1, country: 'egy' });
assert.equal(corolla.ok, true);
assert.equal(corolla.value, 1050000, 'Corolla 2020 median asking price');
assert.equal(corolla.listings, 70);
assert.equal(corolla.source, 'published');
assert.match(corolla.note, /Asking prices, not completed sales/);
// the figure does not move with what the car cost: the same model year pays the same
assert.equal(egy({ name: 'Toyota Corolla', boughtYear: 2020, valueLocal: 9000000, country: 'egy' }).value, 1050000);

// 4) a used car prices off its build year, not the year it changed hands
assert.equal(egy({ name: 'Toyota Corolla (2020, used)', manufYear: 2020, boughtYear: 2025, country: 'egy' }).value, 1050000);

// 5) the accent in the sheet's Škoda meets the catalogue's Skoda
const octavia = egy({ name: 'Skoda Octavia', boughtYear: 2020, country: 'egy' });
assert.equal(octavia.ok, true);
assert.equal(octavia.model, 'Škoda Octavia');

// 6) no usable curve: the car keeps its book value, and the label says so in the same line as the number
const thin = egy({ name: 'Kia Picanto', boughtYear: 2024, valueLocal: 640000, country: 'egy' });
assert.equal(thin.ok, true); assert.equal(thin.source, 'book'); assert.equal(thin.value, 640000);
assert.match(carResaleNote(thin), /^book value, too few adverts to price this model year$/);
const none = egy({ name: 'BMW 320i', boughtYear: 2020, valueLocal: 900000, country: 'egy' });
assert.equal(none.ok, true); assert.equal(none.source, 'book'); assert.equal(none.value, 900000);
assert.match(carResaleNote(none), /^book value, no Egyptian market figure for this model$/);
const old = egy({ name: 'Toyota Corolla', boughtYear: 1950, valueLocal: 120000, country: 'egy' });
assert.equal(old.ok, true); assert.equal(old.source, 'book');
assert.match(carResaleNote(old), /no Egyptian market figure for this model year/);

// 7) the one short line for the card: a curve figure is named as an asking price, a book value as a book value
assert.match(carResaleNote(corolla), /^median asking price of 70 adverts, asking prices not completed sales$/);
assert.equal(carResaleNote({ ok: true, value: 5, source: 'book', label: 'book value', note: null }), 'book value');

// 8) outside Egypt the Egyptian curve does not apply: the car keeps its own book value
const abroad = carResaleLocal({ country: 'gbr' }, { name: 'Toyota Corolla', boughtYear: 2020, valueLocal: 4200, country: 'gbr' });
assert.equal(abroad.ok, true); assert.equal(abroad.source, 'book'); assert.equal(abroad.value, 4200);

// 9) selling pays the curve figure, not the book value
const S = createNewLifeState({ seed: 77, country: 'egy', birthYear: 2001, gender: 'm' });
ensureExtendedState(S);
S.cars = [{ id: 'car_1', name: 'Toyota Corolla', boughtYear: 2020, valueLocal: 480000, monthlyUpkeep: 1000, condition: 80, country: 'egy' }];
const cash = S.money.cash;
const sold = sellVehicle(S, 'car_1');
assert.ok(sold.ok, JSON.stringify(sold));
assert.equal(S.money.cash - cash, 1050000, 'proceeds are the curve median, not valueLocal');
assert.equal(S.cars.length, 0);

// 10) a car with no usable curve still sells, for its book value, and the two are never blended
S.cars = [{ id: 'car_2', name: 'BMW 320i', boughtYear: 2020, valueLocal: 900000, monthlyUpkeep: 1000, condition: 80, country: 'egy' }];
const cash2 = S.money.cash;
const booked = sellVehicle(S, 'car_2');
assert.ok(booked.ok, JSON.stringify(booked));
assert.equal(S.money.cash - cash2, 900000, 'book value paid, no curve figure invented');
assert.equal(S.cars.length, 0, 'the car is sold');

console.log('v494-car-resale ok');
