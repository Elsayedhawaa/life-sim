/* v495 ONE SCALE OF MONEY. The parts sheet is read at 2026 prices, so a repair charged in 1986 must be 1986 money;
   a family trust may not leave a student holding more than his parents; the two parents never drive the same model;
   and a student flat paid for in an event moves the housing state the "Where you live" card reads. */
import { createNewLifeState } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { repairQuoteFor, repairQuoteForYear, repairBandFor } from '../src/data/egyptRepairCosts.js';
import { eraLocalCost } from '../src/data/economy.js';
import { moveIntoStudentFlat } from '../src/data/eventsMoneyHealthCareer.js';
import { computeZakatDueLocal } from '../src/systems/completeLifeSystems.js';

let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL ' + m); } };

/* 1. repairs are priced in the life's own year, by the one index every other cost uses */
const q2026 = repairQuoteFor('AC compressor', repairBandFor('compact'));
const q1986 = repairQuoteForYear(q2026, 'egy', 1986);
ok(q2026.total === 17605, `2026 compact AC compressor is ${q2026.total}`);
ok(q1986.total < q2026.total, `1986 compact AC compressor is ${q1986.total}, not below 2026`);
ok(q1986.partsLow === eraLocalCost(q2026.partsLow, 'egy', 1986), 'parts low is not the era figure');
ok(q1986.partsHigh === eraLocalCost(q2026.partsHigh, 'egy', 1986), 'parts high is not the era figure');
ok(q1986.total === q1986.partsMid + q1986.labour, 'the total is not parts midpoint plus labour');
const q2000 = repairQuoteForYear(q2026, 'egy', 2000);
ok(q2000.total > q1986.total && q2000.total < q2026.total, `2000 sits between 1986 and 2026: ${q2000.total}`);

/* 2. the family money ordering, on real simulated lives */
const seeds = [771203, 5, 99, 4242, 7, 31337];
for (const seed of seeds) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1966, familyTier: 'very_wealthy', seed, gender: 'm' });
  let guard = 0;
  while ((S.year < 1986 || (S.year === 1986 && S.month < 7)) && guard++ < 2000) {
    if (S.activeScene) { try { resolveActiveSceneChoice(S, 0); } catch (e) { S.activeScene = null; } }
    else advanceSingleTurn(S);
  }
  const dad = S.people[S.relations.fatherId], mom = S.people[S.relations.motherId];
  const player = Math.round(S.money.cash) + Math.round(S.money.savings);
  const living = [dad, mom].filter(p => p && p.alive);
  for (const p of living) {
    ok(Number(p.savingsLocal) > player, `seed ${seed}: ${p.role} holds ${Math.round(p.savingsLocal)} and the player ${player}`);
    ok(Number(p.savingsLocal) > 0, `seed ${seed}: ${p.role} holds nothing`);
  }
  if (living.length === 2 && dad.assets?.car && mom.assets?.car) {
    ok(dad.assets.car.name !== mom.assets.car.name, `seed ${seed}: both parents drive the ${dad.assets.car.name}`);
  }
  for (const p of living) if (p.assets?.car) ok(!!p.assets.car.name, `seed ${seed}: a car with no model name`);
  /* zakat is on what he actually holds, so it can never exceed 2.5% of it */
  const z = computeZakatDueLocal(S);
  if (z.eligible) ok(z.due <= Math.ceil(player * 0.025) + 1, `seed ${seed}: zakat ${z.due} on holdings of ${player}`);
}

/* 3. a student flat moves the housing state the card reads */
{
  const S = createNewLifeState({ country: 'egy', birthYear: 1966, familyTier: 'very_wealthy', seed: 11, gender: 'm' });
  ok(S.housing.mode === 'parents', 'a new life does not start in the family home');
  const rent = moveIntoStudentFlat(S, 'Student flat');
  ok(S.housing.mode === 'rent', 'the student flat did not move the housing mode');
  ok(S.housing.currentHomeName === 'Student flat', 'the housing card would still name the old home');
  ok(S.housing.currentHomeId === null, 'a student flat must not claim an owned home');
  ok(rent > 0 && S.housing.monthlyRent === rent, `the student flat rent is ${S.housing.monthlyRent}`);
}

console.log(fail === 0 ? 'v495 money scale ok' : `${fail} failures`);
if (fail) process.exit(1);
