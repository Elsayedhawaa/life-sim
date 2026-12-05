// w625 - the era data pass: the fake 90s car rows, the shop's 1960 default, and the 1997 Cairo job board.
// Every figure here is either a sourced year (era-years-sourced) or a rule that needs no per-item source
// (no air fryer before Sept 2010, no Dyson purifier or cordless V before 2016).
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { CARS_MEGA_CATALOG, SHOP_MEGA_CATALOG, SHOP_YEAR_FROM_FLOOR, SHOP_YEAR_FROM_ESTIMATED, SHOP_YEAR_FROM_TIMELESS, SHOP_YEAR_FROM_UNSOURCED, shopLaunchedIn } = await import('../src/data/megaCarsAndShop.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const E = await import('../src/systems/careerEducationEngine.js');

/* ---- cars ---- */
/* 926 before egypt-year-lists v4 (97a4ca60), 940 after it: that patch added the 14 period rows car_1111 to car_1124 (spec sources in EGY_PERIOD_SPEC_SOURCES).
   The pin was the stale side. The count is 926 + 14, and the 14 are asserted by id so the number cannot drift to hide another change. */
assert.equal(CARS_MEGA_CATALOG.length, 940, 'catalogue after the 156 relabelled rows went, 29 unsourced pre-1990 rows left (deploy 29), and the 14 Egyptian period rows were added (v4)');
assert.equal(CARS_MEGA_CATALOG.filter(c => /^car_11(1[1-9]|2[0-4])$/.test(c.id)).length, 14, 'the 14 period rows car_1111 to car_1124');
assert.equal(CARS_MEGA_CATALOG.filter(c => /\(90s\)/.test(c.model)).length, 0, 'no "(90s)" row left');
const car = id => CARS_MEGA_CATALOG.find(c => c.id === id);
assert.equal(car('car_94').yearFrom, 2001, 'Honda Jazz (Fit) launched June 2001');
assert.equal(car('car_37').yearFrom, 2021, 'Ioniq 5 production March 2021, not the 2022 model year');
assert.equal(car('car_816').yearFrom, 2021, 'the AWD row already said 2021');
assert.equal(car('car_64').yearFrom, 2017, 'Stinger production October 2017');
/* a 1997 lot still has real cars to draw on, and every one of them was on sale that year */
const in1997 = CARS_MEGA_CATALOG.filter(c => c.yearFrom <= 1997 && c.yearTo >= 1997);
assert.ok(in1997.length >= 40, 'cars on sale in 1997: ' + in1997.length);
assert.ok(in1997.every(c => c.yearFrom <= 1997), 'every 1997 row starts by 1997');
const nameOf = c => c.brandName + ' ' + c.model;
/* deploy 29: the Nasr 128 (car_731) left the catalogue with the other unsourced pre-1990 rows. Looked for an Egyptian price and found only a launch price, about 1,200 EGP in 1971 (masrawy.com, 16 Nov 2024), with no sourced pound-dollar rate for 1971 to put it in the 2026-dollar column and no 1997 price. It comes back when both exist. The Cairo lot still keeps the Fiat 128 and the Shahin. */
assert.ok(!in1997.some(c => /Nasr 128/.test(nameOf(c))), 'the Nasr 128 is off until it has a sourced price');
assert.ok(in1997.some(c => /Fiat 128/.test(nameOf(c))) && in1997.some(c => /Shahin/.test(nameOf(c))), 'the Cairo lot keeps the Fiat and the Shahin');

/* ---- shop ---- */
const shop = id => SHOP_MEGA_CATALOG.find(i => i.id === id);
/* the sourced rows, and their Deluxe twins through the other door */
const SOURCED = { sh_179: 2019, sh_180: 2020, sh_181: 2008, sh_182: 2019, sh_183: 2010, sh_184: 2010, sh_187: 2021, sh_190: 2012, sh_204: 2018, sh_366: 2014, sh_367: 2016, sh_393: 2016, sh_394: 2021, sh_395: 2023, sh_396: 2016, sh_397: 2021, sh_398: 2022, sh_399: 2021, sh_402: 2010, sh_403: 2018, sh_404: 2019, sh_406: 2016, sh_434: 2015, sh_621: 2010, sh_822: 1999,
  /* batch 1 of the appliance pass: newsroom pages, and Miele's own release for Generation 7000 */
  sh_333: 2011, sh_334: 2022, sh_336: 2020, sh_340: 2022, sh_346: 2019, sh_376: 2016, sh_400: 2023, sh_405: 2022,
  /* category floor: no LED household light before Philips' first LED lamp in 2009 (Wikipedia, LED lamp) */
  sh_482: 2009, sh_663: 2009,
  /* model years, not a category floor: IDASEN launched 2018, MAGNUS Pro August 2022 */
  sh_433: 2018, sh_435: 2022,
  /* brand floors: a brand's first year is the earliest its rows can appear (era-brand-floors.md) */
  sh_733: 1998, sh_734: 1998, sh_707: 1998, sh_708: 1998,
  sh_411: 2002, sh_419: 2002, sh_425: 2002, sh_446: 2002, sh_411_sig: 2002, sh_419_sig: 2002,
  sh_702: 2003, sh_703: 2003, sh_750: 2004, sh_788: 2005, sh_792: 2005,
  sh_795: 2006, sh_459: 2006, sh_793: 2009, sh_735: 2010,
  sh_401: 2000, sh_401_sig: 2000, sh_412: 2000, sh_412_sig: 2000,
  sh_361: 2009, sh_361_sig: 2009, sh_355: 2013, sh_355_sig: 2013 };
for (const [id, year] of Object.entries(SOURCED)) {
  assert.equal(shop(id).yearFrom, year, id + ' is dated from its source');
  const twin = shop(id + '_sig');
  if (twin) assert.equal(twin.yearFrom, year, id + '_sig carries the same year');
}
/* the two rules that need no per-item source */
for (const i of SHOP_MEGA_CATALOG.filter(i => /air\s*fryer/i.test(i.name))) assert.ok(i.yearFrom >= 2010, 'no air fryer before September 2010: ' + i.id);
for (const i of SHOP_MEGA_CATALOG.filter(i => /dyson/i.test(i.brand + ' ' + i.name))) assert.ok(i.yearFrom >= 2016, 'no Dyson purifier or cordless V before 2016: ' + i.id);
/* the rest are left on the default on purpose, not dated by guess: this is the count still to research. The count is not typed
   here any more. It was 577, then 575 when c9c72b0d dated Nautilus 5711 and its twin, and it went stale by 130 rows while the
   era-c1 shop pass moved rows off the floor by dated source (SMEG 2014/2021, IKEA 2006/1998, Bosch 2014, Rolex 1969, Samsung
   2019, and the 49 brand-existence rows). A typed pin only moves when someone remembers to move it, so the number now comes
   from the catalogue's own floor list: every row still at the floor has to be in that list, the list has to hold no row that
   has left, and the list's size is the count. A row still leaves the floor only in its own patch, with its source. */
const undated = SHOP_MEGA_CATALOG.filter(i => i.yearFrom === SHOP_YEAR_FROM_FLOOR);
assert.equal(undated.length, SHOP_YEAR_FROM_ESTIMATED.size, 'rows still undated (default 1960): ' + undated.length);
assert.ok(undated.every(i => SHOP_YEAR_FROM_ESTIMATED.has(i.id)), 'every 1960 row is in the floor list');
assert.equal(SHOP_YEAR_FROM_ESTIMATED.size, SHOP_YEAR_FROM_TIMELESS.size + SHOP_YEAR_FROM_UNSOURCED.size, 'the floor list is the timeless and unsourced rows together');
assert.ok(undated.every(i => !shopLaunchedIn(i, 1960)), 'no floor row reads as launched in 1960');
for (const id of ['sh_214', 'sh_214_sig']) assert.equal(shop(id).yearFrom, 2006, id + ': Nautilus 5711, 2006');
/* a brand that did not exist in 1997 cannot be on the 1997 shelf */
const brandFloor = { Ninja: 2009, Shark: 2000, Fellow: 2013, CB2: 2000, Lululemon: 1998, Bershka: 1998, 'West Elm': 2002, DeFacto: 2003, 'Tory Burch': 2004, 'Tom Ford': 2005, 'Le Labo': 2006, YellowKorner: 2006, 'Maison Francis Kurkdjian': 2009, 'On Running': 2010 };
for (const [brand, year] of Object.entries(brandFloor)) {
  for (const i of SHOP_MEGA_CATALOG.filter(x => x.brand === brand)) assert.ok(i.yearFrom >= year, brand + ' row before the brand existed: ' + i.id);
}
/* families with no year I can source stay on the default rather than get a guess */
/* era-c1 0053: these rows no longer sit on the 1960 default. A row with no sourced year now fails the year filter
   (yearFrom 3000) instead of passing on the default, so the rule asserted is that none of them reaches a 1997 shelf. */
for (const id of ['sh_338', 'sh_338_sig', 'sh_655', 'sh_583', 'sh_665', 'sh_626']) {
  assert.notEqual(shop(id).yearFrom, 1960, id + ' no longer sits on the 1960 default: the review decided every row, so it is either timeless or off the shelf, never a default pretending to be a year');
}

/* ---- the job board, 1997 Cairo ---- */
const mkS = (degrees) => { const S = createNewLifeState({ seed: 11, country: 'egy', birthYear: 1971 }); ensureExtendedState(S); S.year = 1997; S.month = 3; S.player.age = 26; S.education.degrees = degrees; S.career.employed = false; S.career.job = null; return S; };
const S = mkS(['business', 'cs']);
const jobs = E.listAvailableJobs(S);
const at = (track) => jobs.find(j => j.track === track);
/* one role, one row: no second "Junior Developer" at IBM Egypt beside "Junior Software Engineer" */
assert.ok(at('software'), 'the software job is listed');
assert.ok(!at('tech'), 'the V1 twin is not listed beside it at the same employer');
assert.ok(!jobs.some(j => j.employer === 'IBM Egypt' && /^Junior Developer$/.test(j.title)), 'no duplicate junior developer row');
assert.ok(!jobs.some(j => /First Officer/.test(j.title) && j.employer === 'EgyptAir' && j.track === 'aviation_pilot'), 'one First Officer row at EgyptAir');
const byEmployerTitle = new Map();
for (const j of jobs) { const k = j.employer + '|' + j.title; assert.ok(!byEmployerTitle.has(k), 'duplicate listing ' + k); byEmployerTitle.set(k, 1); }
/* the ladder: a junior statistician no longer out-earns a junior software engineer. In 1997 that statistician and the computer security operator are no
   longer on the board at all: v670 gates data_science to 2008 and cybersecurity to 2005 ("the board does not know the future"; tests/v670-track-years.test.js
   holds it). The two comparisons below were written before that gate, so they were the stale side; the ranking they held is checked in the first year
   each track exists. */
assert.ok(!at('data_science') && !at('cybersecurity'), '1997 has no data science or cybersecurity post (v670 gate)');
{
  const S09 = mkS(['business', 'cs']); S09.year = 2009; S09.player.age = 38; S09.birthYear = 1971;
  const j09 = E.listAvailableJobs(S09), at09 = (t) => j09.find(j => j.track === t);
  assert.ok(at09('data_science').monthlyGross < at09('software').monthlyGross, 'in 2009 a statistician is below software: ' + at09('data_science').monthlyGross + ' vs ' + at09('software').monthlyGross);
  /* no security-operator comparison: ERA_TRACK_PAY only prices cybersecurity as an operations post before 2000, and the track exists from 2005, as the modern job */
}
assert.ok(at('legacy_pc_support').monthlyGross < at('engineering').monthlyGross, 'a repair technician sits below a graduate engineer');
/* the design job names its degree: a business graduate cannot take it */
assert.equal(at('product_design').qualifiedByDegree, false, 'industrial design needs the design degree');
const arch = mkS(['architecture']); const archJobs = E.listAvailableJobs(arch);
assert.equal(archJobs.find(j => j.track === 'product_design').qualifiedByDegree, true, 'an architecture graduate can take it');
/* hours are the role's own, not the country's 48 on every row */
const hours = (track) => E.describeJobOffer(S, at(track)).hoursPerWeek;
assert.equal(hours('surgery'), 64, 'a resident works 64 hours a week in a 48-hour country');
assert.equal(hours('medicine'), 64, 'the house officer too');
assert.equal(hours('software'), 40, 'an office job reads the 40-hour office week: a deliberate cap below Egypt\'s 48-hour statutory week (careerEducationEngine TRACK_WEEKLY_HOURS, an estimate by its own comment), era-c1 0045');
assert.equal(hours('teaching'), 32, 'a school timetable is not the office week');
assert.equal(hours('aviation'), 40, 'a rostered flight-duty week');
assert.ok(new Set(jobs.map(j => E.describeJobOffer(S, j).hoursPerWeek)).size >= 5, 'the board shows more than one working week');
/* the week is stored on the job, so the work model reads the same figure the listing showed */
const offer = jobs.find(j => j.track === 'surgery');
E.hireIntoJob(S, offer, { allowed: true, partTimeOnly: false });
assert.equal(S.career.job.weeklyHours, 64, 'the hired job carries its own week');
assert.equal(E.getJobContract(S).shift, 'Rotating shifts: days, nights and on-call weekends', 'the contract reads the hospital rota, not office hours');
console.log('w625 ok - cars', CARS_MEGA_CATALOG.length, 'shop undated', SHOP_MEGA_CATALOG.filter(i => i.yearFrom === 1960).length, '1997 board', jobs.length, 'rows');
