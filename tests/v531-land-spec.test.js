// v531: the villa spec. Every figure the screen prints is the figure the ledger charges, the spec is priced in the year
// being played, an in-progress build re-prices with what is paid left paid, and the finish decides whether it can be lived in.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { purchaseLandPlot, startCustomConstructionOnLand, respecLandBuild, landBuildQuote, tickMegaSystemsMonthly } from '../src/systems/completeLifeSystems.js';
import { specQuote, lockedFields, LOCK_PROGRESS_PCT, defaultSpec } from '../src/systems/landSpec.js';
import { landValueNow, setLandValueLocal, LAND_PLOTS } from '../src/data/megaRealEstate.js';
import { convertCurrency, eraLocalHouseCost, eraBuildCostPerM2 } from '../src/data/economy.js';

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
  assert.ok(p2.valueInPlayerMoney > p.valueInPlayerMoney, 'the full spec must be worth more than the shell');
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
   country, the load reprice and the monthly settlement) and that a reader returns what the writer stored.
   NO FIGURE BELOW IS PINNED. The catalogue rows are re-measured often - this plot's own ppm2026 has been cut twice on the
   way to this tree - so the expected value is built from the row the module holds, and what is asserted is the property:
   the writer prices that row in the year played, a later year is worth more than an earlier one, and the price follows the
   row rather than a constant. A pinned digit here breaks every time a row is re-measured, and a test that has to be
   re-typed is a test nobody trusts. */
{
  const plot = LAND_PLOTS.find(l => l.id === PLOT);
  const AREA = 400;
  const nominal = plot.ppm2026 * AREA;
  const S95 = { country: 'egy', year: 1995 };
  const S96 = { country: 'egy', year: 1996 };
  const S26 = { country: 'egy', year: 2026 };
  const mk = () => ({ catalogId: PLOT, country: 'egy', areaM2: AREA, nativeValue: 0, valueLocal: 0 });
  const l95 = mk(), l96 = mk(), l26 = mk();
  /* the writer prices the row the catalogue holds, in the year played */
  assert.equal(setLandValueLocal(S95, l95), eraLocalHouseCost(nominal, 'egy', 1995));
  assert.equal(setLandValueLocal(S96, l96), eraLocalHouseCost(nominal, 'egy', 1996));
  assert.equal(setLandValueLocal(S26, l26), eraLocalHouseCost(nominal, 'egy', 2026));
  /* a later year is worth more than an earlier one, and the plot is worth something at all */
  assert.ok(l95.valueLocal > 0, 'a 1995 plot has a price');
  assert.ok(l96.valueLocal > l95.valueLocal, 'a later year is worth more, not the price frozen at the deed');
  assert.ok(l26.valueLocal > l96.valueLocal, 'and the rise holds all the way to the year the row is quoted in');
  /* THE PRICE FOLLOWS THE ROW, NOT A CONSTANT. Cut the row and the same plot in the same year writes less; restore it and
     the figure comes back. This is what makes a catalogue re-measurement reach an owned plot through the writer. */
  const kept = plot.ppm2026;
  try {
    plot.ppm2026 = Math.round(kept * 0.8);
    const cut = mk();
    setLandValueLocal(S26, cut);
    assert.ok(cut.valueLocal < l26.valueLocal, 'a cheaper row writes a cheaper plot');
    assert.ok(cut.valueLocal > 0, 'and it is still a price, not zero');
  } finally {
    plot.ppm2026 = kept;
  }
  /* and the reader hands back what the writer stored, in every year, without pricing anything itself */
  assert.equal(landValueNow(S95, l95), l95.valueLocal);
  assert.equal(landValueNow(S96, l96), l96.valueLocal);
  assert.equal(landValueNow(S26, l26), l26.valueLocal);
}

// 7. The quote itself: area, months and money all move with the spec.
{
  /* v886 - THE RATE IS THE ERA RATE, NOT A DOLLAR ONE. specQuote takes the country's era build rate for the year being
     played (eraBuildCostPerM2, the writer the Develop tab and the extensions use) instead of a dollar rate and a
     converter, so the call is shaped the way the screen now calls it. The player and the plot are both in Egypt here, so
     the converter is the identity. */
  const rates = { perM2: eraBuildCostPerM2('egy', 1996), convert: n => n };
  const full = specQuote(FULL, 400, rates);
  const cheap = specQuote(CHEAP, 400, rates);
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
