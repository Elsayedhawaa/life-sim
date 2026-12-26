/* Weak16-D: weather / seasons / environment / disasters.
   Before: business season+weather existed for Egypt only (17 of 18
   countries flat 1.00 all year); home flood/storm/burst-pipe weights
   were month-blind with missing country rows reading as 1; no
   adaptation, no relief, no health/commute/travel weather at all;
   dated disasters were two Egyptian events.
   After: one modelled climate table (labelled) drives the shop's
   sky, the home's hazard season, the body's bad month, the commute
   and trip disruption; Egypt's 2026 numbers are unchanged; damage
   stays capped, one open accident, quiet spell, repair by choice;
   relief follows need without cover and never doubles a claim;
   adaptation is bought in the repair quote and charged as quoted.
   Run directly: node tests/weak16-d-weather-seasons-disasters.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const cal = await import('../src/data/seasonCalendar.js');
const prop = await import('../src/systems/propertyLandlord.js');
const hd = await import('../src/systems/healthDirectorEngine.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const commute = await import('../src/systems/commute.js');
const { WORLD_EVENTS } = await import('../src/data/worldEvents.js');
const { ALL_VACATIONS } = await import('../src/data/vacationCatalogue.js');

const COUNTRIES = ['egy', 'sau', 'uae', 'gbr', 'usa', 'deu', 'can', 'aus', 'jpn',
  'nld', 'fra', 'ita', 'sgp', 'bra', 'ind', 'che', 'swe', 'tur'];
function life(country = 'egy', year = 2026, month = 6, seed = 5) {
  const S = createNewLifeState({ country, birthYear: year - 40, seed, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = month; S.pacing = 'monthly'; S.player.age = 40;
  S.money.cash = 500000; S.activeScene = null; S.sceneQueue = [];
  return S;
}
function home(id, over = {}) {
  return { id, name: `Home ${id}`, shape: 'apartment', country: 'usa', city: 'Austin',
    areaM2: 120, rooms: 3, finishing: 'standard', nativeValue: 400000,
    valueInPlayerMoney: 400000, valueYear: 2026, conditionPct: 90,
    canLive: true, rentedOut: false, landlord: null, salePending: null, ...over };
}
const weight = (S, p, key) => (prop.homeAccidentWeights(S, p).find(x => x.key === key) || {}).weight || 0;

/* Every country has a shaped year and a sky; the year still averages
   to one, so no shop drifts; the cap still holds. */
for (const c of COUNTRIES) {
  const v = cal.seasonVector(2026, c);
  assert.ok(Math.abs(v.reduce((a, x) => a + x, 0) / 12 - 1) < 1e-6, `${c} season averages to one`);
  let weatherHits = 0, causes = 0;
  for (let seed = 1; seed <= 24; seed++) for (let m = 1; m <= 12; m++) {
    const r = cal.varianceFor({ seed, year: 2026, month: m, country: c }, { id: 'b', country: c });
    causes += r.causes.length;
    if (r.causes.some(x => x.id !== 'season')) weatherHits++;
    assert.ok(r.mult >= cal.VARIANCE_CAP.low && r.mult <= cal.VARIANCE_CAP.high, `${c} cap holds`);
    assert.match(r.basis, /Modelled/, `${c} basis is labelled modelled`);
  }
  assert.ok(causes >= 24 * 12, `${c} has a season cause every month`);
  assert.ok(weatherHits > 20, `${c} has weather months (${weatherHits}/288)`);
}
/* Egypt at 2026 is the table it always was. */
{
  const egy = Object.fromEntries(cal.climateHazards('egy', 2026).map(h => [h.id, h]));
  assert.equal(egy.heat_wave.chance, 0.25); assert.equal(egy.heat_wave.factor, 0.94);
  assert.equal(egy.cold_rain.chance, 0.20); assert.equal(egy.dust_storm.factor, 0.96);
  assert.deepEqual(egy.heat_wave.months, [6, 7, 8, 9]);
}
/* Hemisphere, monsoon, Ramadan-by-country. */
{
  assert.ok(cal.seasonVector(2026, 'aus')[11] > cal.seasonVector(2026, 'aus')[6],
    'Sydney summer is December, not July');
  assert.equal(cal.seasonName(2026, 12, 'aus'), 'Summer');
  assert.equal(cal.seasonName(2026, 7, 'ind'), 'Monsoon');
  assert.equal(cal.seasonName(2026, 1, 'can'), 'Winter');
  /* Ramadan Jan 1998 is named for a Saudi shop and not a German one,
     and the Saudi January sits below its own December. */
  assert.equal(cal.seasonName(1998, 1, 'sau'), 'Ramadan');
  assert.notEqual(cal.seasonName(1998, 1, 'deu'), 'Ramadan');
  assert.ok(cal.seasonVector(1998, 'sau')[0] < cal.seasonVector(1998, 'sau')[11],
    'Ramadan dips the Gulf shop month');
  assert.equal(cal.varianceFor({ seed: 1, year: 2026, month: 6, country: 'xxx' },
    { id: 'b', country: 'xxx' }).causes.length, 0, 'unknown country gets no borrowed sky');
}
/* Era: heat/wet likelier than 1960, cold rarer, each hit blunter. */
{
  const heat = y => cal.climateHazards('egy', y).find(h => h.id === 'heat_wave');
  const cold = y => cal.climateHazards('can', y).find(h => h.id === 'cold_snap');
  assert.ok(heat(2026).chance > heat(1960).chance, 'heat waves likelier than in 1960');
  assert.ok(cold(2026).chance < cold(1960).chance, 'cold snaps rarer than in 1960');
  assert.ok(heat(1960).factor < heat(2026).factor, 'the same heat cost more street trade before cooling');
  assert.ok(cal.climateTrend('heat', 2100) <= 1.12 && cal.climateTrend('cold', 2100) >= 0.8,
    'trends clamp, no runaway era');
}

/* Home hazards have seasons and complete country rows. */
{
  const ind = life('ind', 2026, 7); const p = home('i1', { country: 'ind' });
  ind.housing.properties = [p];
  const floodJul = weight(ind, p, 'flood');
  ind.month = 1;
  assert.ok(floodJul > weight(ind, p, 'flood') * 3, 'Mumbai flood weighs monsoon July far above January');
  const can = life('can', 2026, 2); const cp = home('c1', { country: 'can' });
  can.housing.properties = [cp];
  const burstFeb = weight(can, cp, 'burst_pipe');
  can.month = 8;
  assert.ok(burstFeb > weight(can, cp, 'burst_pipe') * 2, 'a Canadian pipe bursts in February, not August');
  const usa = life('usa', 2026, 8); const up = home('u1');
  usa.housing.properties = [up];
  const stormAug = weight(usa, up, 'storm');
  usa.month = 1;
  assert.ok(stormAug > weight(usa, up, 'storm') * 3, 'hurricane season is a season');
  const sgp = life('sgp', 2026, 1); const sp = home('s1', { country: 'sgp' });
  sgp.housing.properties = [sp];
  assert.ok(weight(sgp, sp, 'storm') < weight(usa, up, 'storm'),
    'Singapore no longer storms like Florida by missing-row default');
  /* Era is gradual, not a 2010 cliff. */
  const w = y => { const S = life('ind', y, 7); const q = home('i2', { country: 'ind' });
    S.housing.properties = [q]; return weight(S, q, 'flood'); };
  assert.ok(w(2026) > w(2009) && w(2009) > w(1960), 'flood weight trends with the era');
  assert.ok(w(2010) / w(2009) < 1.05, 'no cliff at 2010');
}

/* Relief follows need and no cover; adaptation is quoted = charged
   and then measurably protects. No random ruin: capped, one open. */
{
  const S = life('usa', 2026, 8);
  const p = home('r1'); S.housing.properties = [p];
  S.housing.mode = 'owned'; S.housing.currentHomeId = 'r1';
  S.money.cash = 1000; /* cannot cover a flood repair */
  const stress0 = S.player.vitals.stress;
  const dmg = prop.recordHomeAccident(S, p, 'flood');
  assert.ok(dmg.reliefLocal > 0, 'uninsured and short of cash: relief is stamped');
  assert.ok(dmg.reliefLocal <= dmg.costLocal * 0.3, 'relief is a share, never the whole bill');
  assert.ok(dmg.costLocal <= p.valueInPlayerMoney * 0.04 + 1, 'damage is capped at its share of value');
  assert.ok(S.player.vitals.stress > stress0, 'living through a flood is felt');
  assert.equal(prop.homeAccidentMonthlyChance(S, p), 0, 'one open accident at a time');
  const scene = S.sceneQueue.find(x => x.key === `accident_r1_${dmg.id}`) || S.activeScene;
  const adaptChoice = (scene?.choices || []).find(c => /protect against the next one/.test(c.label));
  assert.ok(adaptChoice, 'the repair card offers protection against the next flood');
  assert.match(adaptChoice.label, /modelled/, 'the adaptation price is labelled modelled');
  /* After a reload the adapt label still runs adaptation, not the
     insurance action that used to sit at that index. */
  const restored = prop.restoreLandlordScene(S, JSON.parse(JSON.stringify(scene)));
  const restoredAdapt = restored.choices.find(c => /protect against the next one/.test(c.label));
  assert.ok(restoredAdapt, 'adapt choice survives a reload');
  const quoted = Math.round(dmg.costLocal * 1.25);
  S.money.cash = quoted; /* exactly the quote; relief comes back */
  const cash0 = S.money.cash;
  const r = restoredAdapt.effect(S);
  assert.equal(r.ok, true, r.msg);
  assert.equal(cash0 - S.money.cash, quoted - dmg.reliefLocal,
    'adaptation charged as quoted, relief credited once');
  assert.equal(p.climateProtection.flood, true, 'protection is on the home record');
  const after = prop.homeAccidentWeights(S, p).find(x => x.key === 'flood');
  const bare = home('r2'); S.housing.properties.push(bare);
  const before = prop.homeAccidentWeights(S, bare).find(x => x.key === 'flood');
  assert.ok(after.weight < before.weight / 2, 'protected home: flood bites less often');
  assert.ok(after.pctOfValue < before.pctOfValue, 'and less hard when it does');
  assert.equal(prop.fixDamage(S, 'r1', dmg.id, 'full').ok, false, 'no second relief on fixed damage');
  /* Rich or insured or fire: no relief. */
  assert.equal(prop.disasterReliefFor({ money: { cash: 999999 }, country: 'usa' }, p, 'flood', 10000, 0), 0,
    'a household that can pay gets no relief');
  assert.equal(prop.disasterReliefFor({ money: { cash: 0 }, country: 'usa' }, p, 'flood', 10000, 5000), 0,
    'relief never doubles an insurance claim');
  assert.equal(prop.disasterReliefFor({ money: { cash: 0 }, country: 'usa' }, p, 'fire', 10000, 0), 0,
    'relief is for flood/storm, not every accident');
  /* Old save: damage with no relief stamp fixes at the plain quote. */
  const old = life('usa', 2026, 8); const op = home('o1');
  old.housing.properties = [op]; old.housing.currentHomeId = 'o1';
  const od = prop.recordHomeAccident(old, op, 'storm');
  delete od.reliefLocal; delete op.climateProtection;
  const ocash = old.money.cash;
  assert.equal(prop.fixDamage(old, 'o1', od.id, 'full').ok, true);
  assert.equal(ocash - old.money.cash, od.costLocal, 'old-save damage charges its stored quote');
}

/* Health: heat bites the vulnerable, managed conditions adapt,
   nobody is diagnosed by weather, a month ticks once. */
{
  let hit = null;
  for (let seed = 1; seed <= 200 && !hit; seed++) {
    const S = life('egy', 2026, 7, seed);
    if (cal.climateMonth(S, 'health')?.id === 'heat_wave') hit = S;
  }
  assert.ok(hit, 'a heat-wave month exists to test');
  hit.player.age = 70; hit.player.vitals.health = 80; hit.player.vitals.stress = 10;
  const h0 = hit.player.vitals.health;
  hd.tickClimateHealth(hit);
  assert.equal(hit.player.vitals.health, h0 - 1, 'heat costs an older body a point');
  hd.tickClimateHealth(hit);
  assert.equal(hit.player.vitals.health, h0 - 1, 'the same month does not tick twice');
  const managed = life('egy', 2026, 7, hit.seed);
  managed.player.age = 40; managed.player.vitals.health = 80;
  managed.medical.conditions = [{ id: 'asthma', label: 'Asthma', managed: true }];
  /* asthma + heat is not the air pathway; use a dust month instead */
  let dust = null;
  for (let seed = 1; seed <= 400 && !dust; seed++) {
    const S = life('egy', 2026, 4, seed);
    if (cal.climateMonth(S, 'health')?.id === 'dust_storm') dust = S;
  }
  assert.ok(dust, 'a dust month exists to test');
  dust.medical.conditions = [{ id: 'asthma', label: 'Asthma', managed: false }];
  dust.player.vitals.health = 80;
  hd.tickClimateHealth(dust);
  assert.equal(dust.player.vitals.health, 79, 'dust bites unmanaged asthma');
  const dust2 = life('egy', 2026, 4, dust.seed);
  dust2.medical.conditions = [{ id: 'asthma', label: 'Asthma', managed: true }];
  dust2.player.vitals.health = 80;
  hd.tickClimateHealth(dust2);
  assert.equal(dust2.player.vitals.health, 80, 'managed asthma is adaptation: no health hit');
  assert.equal(dust2.medical.conditions.length, 1, 'weather creates no condition');
}

/* Commute: exposed modes wear in a hazard month, a car does not. */
{
  let S = null;
  for (let seed = 1; seed <= 200 && !S; seed++) {
    const x = life('can', 2026, 1, seed);
    if (cal.climateMonth(x, 'commute')) S = x;
  }
  assert.ok(S, 'a hazard commute month exists');
  S.career.employed = true;
  S.career.job = { id: 'j1', employer: 'Test', commute: { mode: 'walk', minutesEach: 30 } };
  S.player.vitals.stress = 50;
  commute.tickCommute(S);
  assert.equal(S.player.vitals.stress, 51, 'walking through the hazard month wears');
  const car = life('can', 2026, 1, S.seed);
  car.career.employed = true;
  car.career.job = { id: 'j1', employer: 'Test', commute: { mode: 'car', minutesEach: 30 } };
  car.cars = [{ id: 'car1', country: 'can', condition: 90 }];
  car.drivingLicence = { valid: true, country: 'can', expiresYear: 2035 };
  car.player.vitals.stress = 50;
  commute.tickCommute(car);
  assert.equal(car.player.vitals.stress, 50, 'the same month in a car does not wear');
}

/* Travel: disruption is in the quote and charged as quoted. */
{
  let found = null;
  for (const dest of ALL_VACATIONS.filter(v => !v.pilgrimage && v.country === 'jpn')) {
    for (let seed = 1; seed <= 60 && !found; seed++) {
      const S = life('gbr', 2026, 9, seed);
      S.money.cash = 10000000;
      S.legal.passports = [{ country: 'gbr', issuedYear: 2025, expiresYear: 2032 }];
      const q = cls.tripExecutionQuote(S, dest);
      if (q.weather && q.ok) found = { S, dest, q };
    }
    if (found) break;
  }
  assert.ok(found, 'a typhoon-disrupted trip exists to test');
  const { S, dest, q } = found;
  assert.ok(q.weather.feeLocal > 0, 'the quote carries the rebooking fee');
  assert.match(q.weather.basis, /Modelled/, 'the fee is labelled modelled');
  const cash0 = S.money.cash;
  const r = cls.takeVacationOrPilgrimage(S, dest.id);
  assert.equal(r.ok, true, r.msg);
  assert.equal(cash0 - S.money.cash, q.total, 'trip charged exactly the quoted total, weather included');
  assert.match(r.msg, /disrupted/, 'and the disruption is named');
  const plan = cls.planTrip(life('gbr', 2026, 8, 3), dest.id);
  assert.equal(plan.ok, true, plan.msg);
}

/* Dated disasters beyond Egypt, country-scoped, bounded. */
{
  const ids = WORLD_EVENTS.map(e => e.id);
  for (const id of ['izmit_earthquake_1999', 'katrina_2005', 'tohoku_2011',
    'australia_bushfires_2019', 'kahramanmaras_2023'])
    assert.ok(ids.includes(id), `${id} is on the world feed`);
  for (const e of WORLD_EVENTS.filter(x => /earthquake|katrina|tohoku|bushfire|cairo|flood/.test(x.id))) {
    for (const eff of Object.values(e.effects.countries || {}))
      for (const k of ['house', 'business', 'salary'])
        if (eff[k] != null) assert.ok(eff[k] >= 0.8 && eff[k] <= 1.35,
          `${e.id} ${k} effect is bounded, no random ruin`);
  }
}
console.log('weak16-d: every country has a sky, hazards have seasons, relief and adaptation follow mechanism, quote equals charge.');
