// v531: the villa spec. Every figure the screen prints is the figure the ledger charges, the spec is priced in the year
// being played, an in-progress build re-prices with what is paid left paid, and the finish decides whether it can be lived in.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { purchaseLandPlot, startCustomConstructionOnLand, respecLandBuild, landBuildQuote, tickMegaSystemsMonthly } from '../src/systems/completeLifeSystems.js';
import { specQuote, lockedFields, LOCK_PROGRESS_PCT, defaultSpec } from '../src/systems/landSpec.js';
import { landValueNow, setLandValueLocal, LAND_PLOTS } from '../src/data/megaRealEstate.js';
import { convertCurrency, eraLocalHouseCost } from '../src/data/economy.js';

const PLOT = 'land_hs_egy_katameya-eastern-cairo';
const FULL = { typeId: 'detached_villa', floors: 3, coverage: 60, bedrooms: 5, bathrooms: 4, finishId: 'ultra_super_lux', contractorId: 'premium' };
const CHEAP = { typeId: 'detached_villa', floors: 1, coverage: 40, bedrooms: 3, bathrooms: 2, finishId: 'core_shell', contractorId: 'budget' };

function life(year = 1996) {
  const S = createNewLifeState({ seed: 531, country: 'egy', birthYear: year - 25, gender: 'm' });
  ensureExtendedState(S);
  S.country = 'egy'; S.homeCountry = 'egy'; S.city = 'Cairo';
  S.year = year; S.month = 4; S.pacing = 'monthly';
  S.player.birthYear = year - 25; S.player.age = 25;
  S.money.cash = 900_000_000; S.money.savings = 0;
  S.housing.lands = []; S.housing.properties = [];
  const bought = purchaseLandPlot(S, PLOT);
  assert.equal(bought.ok, true, 'the Katameya plot must be buyable: ' + bought.msg);
  return { S, land: S.housing.lands[0] };
}

const advance = (S, n) => { for (let i = 0; i < n && S.housing.lands.length; i++) { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } tickMegaSystemsMonthly(S); } };

// 1. The quote is the ledger: the 35% taken at ground-breaking and the total recorded on the build are specQuote's own.
{
  const { S, land } = life();
  const q = landBuildQuote(S, land.id, FULL);
  const before = S.money.cash;
  const r = startCustomConstructionOnLand(S, land.id, FULL);
  assert.equal(r.ok, true, r.msg);
  assert.equal(before - S.money.cash, q.upfront, 'the cash taken at ground-breaking must equal the quote upfront');
  assert.equal(land.buildProject.totalCostPlayer, q.total, 'the build must record the quoted total');
  assert.equal(land.buildProject.remainingDrawPlayer, q.total - q.upfront, 'what is still to draw must be the total less the upfront');
  assert.equal(land.buildProject.monthsLeft, q.months);
  // the whole build draws exactly the total, to the digit
  const cash0 = S.money.cash;
  advance(S, q.months + 2);
  const spent = cash0 - S.money.cash;
  assert.equal(spent, q.total - q.upfront, 'the monthly draws must add up to the rest of the quote exactly');
}

// 2. The finish decides whether it can be lived in, and the rent follows the finish.
{
  const { S, land } = life();
  startCustomConstructionOnLand(S, land.id, CHEAP);
  advance(S, 40);
  const p = S.housing.properties.slice(-1)[0];
  assert.ok(p, 'the cheap build must hand over a property');
  assert.equal(p.canLive, false, 'a core-and-shell build cannot be lived in');
  assert.equal(p.nativeMonthlyRent, 0, 'a core-and-shell build does not let');
  const { S: S2, land: l2 } = life();
  startCustomConstructionOnLand(S2, l2.id, FULL);
  advance(S2, 40);
  const p2 = S2.housing.properties.slice(-1)[0];
  assert.equal(p2.canLive, true);
  assert.ok(p2.nativeMonthlyRent > 0, 'a finished villa must let');
  assert.ok(p2.valueLocal > p.valueLocal, 'the full spec must be worth more than the shell');
  assert.equal(p2.spec.finishId, 'ultra_super_lux', 'the finished property keeps the spec it was built to');
  assert.equal(p2.bedrooms, 5);
  assert.equal(p2.floors, 3);
}

// 3. Floors and coverage lock above 25% progress; nothing locks at or below it.
{
  assert.deepEqual(lockedFields(0), []);
  assert.deepEqual(lockedFields(LOCK_PROGRESS_PCT), []);
  assert.deepEqual(lockedFields(LOCK_PROGRESS_PCT + 1).sort(), ['coverage', 'floors']);
}

// 4. An in-progress build re-prices and what is paid stays paid.
{
  const { S, land } = life();
  startCustomConstructionOnLand(S, land.id, CHEAP);
  advance(S, 2);
  const bp = land.buildProject;
  const paidBefore = bp.totalCostPlayer - bp.remainingDrawPlayer;
  const r = respecLandBuild(S, land.id, FULL);
  assert.equal(r.ok, true, r.msg);
  const q = landBuildQuote(S, land.id, FULL);
  assert.equal(bp.totalCostPlayer, q.total, 'the build must carry the new quote');
  assert.equal(bp.totalCostPlayer - bp.remainingDrawPlayer, paidBefore, 'what is paid must stay paid');
  assert.equal(bp.remainingDrawPlayer, q.total - paidBefore, 'the rest must be the new total less what is paid');
  assert.equal(bp.monthlyDrawPlayer, Math.ceil(bp.remainingDrawPlayer / Math.max(1, bp.monthsLeft)), 'the monthly draw must spread the rest over the months left');
}

// 5. A build from before the spec (no stored spec, no stored total) still re-prices.
{
  const { S, land } = life();
  const total = 1_423_108, upfront = Math.round(total * 0.35);
  land.buildProject = { typeId: 'villa', label: 'Villa', shape: 'villa', finishId: 'super_lux', builtArea: 390, monthsLeft: 10, totalMonths: 10, monthlyDrawPlayer: Math.ceil((total - upfront) / 10), remainingDrawPlayer: total - upfront, totalInvestedNative: total, progressPct: 8 };
  const r = respecLandBuild(S, land.id, FULL);
  assert.equal(r.ok, true, r.msg);
  assert.equal(land.buildProject.totalCostPlayer - land.buildProject.remainingDrawPlayer, total - (total - upfront), 'the paid part of an old build is its total less what it had left to draw');
  assert.ok(land.buildProject.spec, 'the build now carries a spec');
}

// 6. Land is priced in the year being played, from the same catalog figure the purchase used.
/* v675 - CONTRACT CHANGE, BY RULING, NOT A FAULT FIXED. This section used to assert that landValueNow priced a plot by the
   year it was read in. That is compute-on-read, and compute-on-read was the fault: nothing ever wrote the stored field, so
   his 5th Settlement deed carried 881,225 EGP that no reader could see, and a catalogue edit would have moved an owned plot
   with no write and no journal line. The ruling is that the writer prices by year at named events (purchase, a change of
   country, the load reprice and the monthly settlement) and that a reader returns what the writer stored. So the three
   years are now asserted on setLandValueLocal, and landValueNow is asserted to hand back the stored figure. The prices
   themselves are unchanged; only which function is asked for them. */
{
  const plot = LAND_PLOTS.find(l => l.id === PLOT);
  const nominal = plot.ppm2026 * 400;
  const S95 = { country: 'egy', year: 1995 };
  const S96 = { country: 'egy', year: 1996 };
  const S26 = { country: 'egy', year: 2026 };
  const mk = () => ({ catalogId: PLOT, country: 'egy', areaM2: 400, nativeValue: 0, valueLocal: 0 });
  const l95 = mk(), l96 = mk(), l26 = mk();
  assert.equal(setLandValueLocal(S26, l26), eraLocalHouseCost(nominal, 'egy', 2026));
  /* RE-MEASURED 5 Dec 2026 on head 0b242f47, which carries the Egyptian base correction in the land catalogue. This
     plot's ppm2026 is 139,445 on that head and was 278,000 on 91d99f49, so every figure below halved with the row:
     111,200,000 became 55,778,000 for 2026, and 4,936,665 became 2,476,235 for 1995. The row, the area, the years and the
     functions are identical to what this section measured when it was written; only the catalogue price under them moved,
     and the new digits are what the corrected row prints. Not a fault fixed, and not a number moved to make a test pass:
     the plot is the same plot, priced off the row that is now in the tree. */
  assert.equal(setLandValueLocal(S95, l95), 2_476_235, 'the 1995 price of the plot, to the digit');
  assert.ok(setLandValueLocal(S96, l96) > l95.valueLocal, 'a later year is worth more, not the price frozen at the deed');
  assert.equal(l26.valueLocal, 55_778_000);
  /* and the reader hands back what the writer stored, in every year, without pricing anything itself */
  assert.equal(landValueNow(S95, l95), l95.valueLocal);
  assert.equal(landValueNow(S96, l96), l96.valueLocal);
  assert.equal(landValueNow(S26, l26), 55_778_000);
}

// 7. The quote itself: area, months and money all move with the spec.
{
  const convert = usd => convertCurrency(usd, 'usa', 'egy', 1996);
  const full = specQuote(FULL, 400, convert);
  const cheap = specQuote(CHEAP, 400, convert);
  assert.equal(full.builtArea, 720);
  assert.equal(full.footprintM2, 240);
  assert.equal(cheap.builtArea, 160);
  assert.ok(full.total > cheap.total * 5, 'the full spec must cost far more than the shell');
  assert.ok(full.months >= 6 && cheap.months >= 6, 'a build is never shorter than six months');
  assert.equal(full.upfront, Math.round(full.total * 0.35));
  const d = defaultSpec();
  assert.ok(d && d.typeId, 'the screen has a default spec');
}

console.log('v531 land spec ok');
