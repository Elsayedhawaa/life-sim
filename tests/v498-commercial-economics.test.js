/* v498 COMMERCIAL BY DISTRICT. Each build type is priced from its own sheet: no use borrows another's build cost or
   finished value, every figure says where it came from, and a district with nothing sourced returns null so the build
   refuses instead of inventing a number. */
import { siteMargin } from '../src/systems/propertyDev.js';
import {
  COMMERCIAL_MARKET, BUILD_COST_BY_TYPE, DEVELOPMENT_MEASURES, DISTRICTS,
  commercialFor, buildCostFor, finishedValuePerSqm, getMarket,
  districtFor, yieldFor, landFor, plotPriceFor, mallRentFor, mallValuePerSqm, plotChoices, saleForDistrict, apartmentsAllowedIn
} from '../src/data/propertyMarket.js';

let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL ' + m); } };

/* 1. the five types the builder builds, each with its own cost sheet */
for (const use of ['residential', 'office', 'shop', 'mall']) {
  const c = buildCostFor(use);
  ok(!!c, `${use} has no build cost sheet`);
  if (c) {
    ok(c.basis === 'unavailable' ? c.perSqm === null : c.perSqm > 0, `${use} build cost is not a number`);
    ok(typeof c.source === 'string' && c.source.length > 10, `${use} build cost has no source`);
    ok(typeof c.basis === 'string', `${use} build cost has no basis label`);
  }
}
ok(buildCostFor('office').perSqm !== buildCostFor('residential').perSqm, 'the office build cost is the residential one');
ok(buildCostFor('shop').perSqm === buildCostFor('office').perSqm, 'shop and office commercial cost should match the commercial sheet');
ok(buildCostFor('mall').basis === 'unavailable' && buildCostFor('mall').perSqm === null, 'a mall with no sourced Egyptian construction figure must refuse rather than carry a number');
ok(buildCostFor('residential').perSqm >= 8200 && buildCostFor('residential').perSqm <= 11500, 'the residential build cost must sit in the sourced mid band, not the old 15,000 luxury constant');
ok(buildCostFor('spaceship') === null, 'an unknown build type must not borrow a cost sheet');

/* 2. finished values: each use from its own sheet, never the other's */
const officeNC = finishedValuePerSqm('egy', 2026, 'New Cairo', 'office');
const resNC = finishedValuePerSqm('egy', 2026, 'New Cairo', 'residential');
ok(officeNC && officeNC.perSqm === 158100, `New Cairo office value is ${officeNC && officeNC.perSqm}`);
ok(resNC && resNC.perSqm === 35100, `New Cairo residential value is ${resNC && resNC.perSqm}, and the street median is 35,100`);
ok(resNC.perSqm !== 67600 && getMarket('egy', 2026, 'New Cairo').newBuildPricePerSqm !== 67600, 'residential value must not be the compound project average');
ok(officeNC.perSqm !== resNC.perSqm, 'the office value equals the residential value');
const shopNC = finishedValuePerSqm('egy', 2026, 'New Cairo', 'shop');
ok(shopNC && shopNC.perSqm === 229900, `New Cairo shop value is ${shopNC && shopNC.perSqm}`);
ok(shopNC.perSqm !== officeNC.perSqm, 'the shop value is the office value');

/* 3. provenance: a report and an asking price are different claims and both say which they are */
for (const [city, uses] of Object.entries(COMMERCIAL_MARKET.egy_2026)) {
  for (const [use, row] of Object.entries(uses)) {
    ok(row.salePerSqm > 0 || row.rentPerSqm > 0, `${city} ${use} carries no figure`);
    ok(typeof row.source === 'string' && row.source.length > 10, `${city} ${use} has no source`);
    ok(row.basis === 'asking' || row.basis === 'report', `${city} ${use} does not say whether it is a report or an asking price`);
  }
}
ok(commercialFor('egy', 'Alexandria', 'office').basis === 'asking', 'Alexandria office is asking prices only and must say so');
ok(commercialFor('egy', 'Fifth Settlement', 'office').salePerSqm === 210000, 'Fifth Settlement office sale figure is wrong');
ok(commercialFor('egy', 'New Cairo', 'office_grade_a').basis === 'report', 'the Grade A rent is a report, not an asking price');

/* 4. a district with nothing sourced refuses rather than borrowing */
ok(commercialFor('egy', 'Giza', 'office') === null, 'Giza has no commercial sheet and must return null');
const mallNC = finishedValuePerSqm('egy', 2026, 'New Cairo', 'mall');
ok(mallNC && mallNC.basis === 'asking', 'a mall value comes from the mall sale index and says it is an asking price');
ok(mallNC.perSqm !== shopNC.perSqm, 'a mall value must not be the shop rate');
ok(finishedValuePerSqm('egy', 2026, 'Giza', 'office') === null, 'an office in an unsourced district must not fall back to residential');
/* test updated for v697, not a fault fixed: the United States now has a national row, so it is no longer the example of a country with no sheet. A country code no sheet can ever carry pins the guarantee without naming a real country, so it survives any country gaining a sheet: no row at either level is null, never a fallback. */
ok(commercialFor('zzz', 'New Cairo', 'office') === null, 'a country with no commercial sheet must return null');
ok(commercialFor('zzz', 'Nowhere', 'shop') === null, 'a country with no commercial sheet must return null for any use');

/* 5. the measures the card discloses */
ok(DEVELOPMENT_MEASURES.lettableFactor === 0.82, 'lettable share is not the disclosed 82%');
ok(/assumption/i.test(DEVELOPMENT_MEASURES.lettableBasis), 'the lettable share must be labelled an assumption');
ok(DEVELOPMENT_MEASURES.unitSqm.apartment === 150 && DEVELOPMENT_MEASURES.unitSqm.office === 200 && DEVELOPMENT_MEASURES.unitSqm.shop === 90, 'unit sizes do not match the spec');
ok(DEVELOPMENT_MEASURES.buildMonths(1) === 7 && DEVELOPMENT_MEASURES.buildMonths(6) === 12, 'build months are not 6 plus floors');
ok(DEVELOPMENT_MEASURES.payment.onStart === 0.10, 'the start payment is not 10%');

/* 6. districts: a land price, a rent and a yield belong to a district, and each row says what it measures */
const nc = districtFor('egy', 2026, 'New Cairo');
ok(!!nc, 'New Cairo has no district row');
ok(nc.yield.basis === 'measured' && nc.yield.pct === 9.1, 'New Cairo yield is not the measured 9.1%');
const fs2 = districtFor('egy', 2026, 'Fifth Settlement');
ok(fs2.yield.pct === 8.6, 'Fifth Settlement yield is not the measured 8.6%');
const nasr = districtFor('egy', 2026, 'Nasr City');
ok(nasr.yield.basis === 'classified' && nasr.yield.pct === null, 'Nasr City is classified, not measured, and must say so');
const smouha = districtFor('egy', 2026, 'Smouha');
ok(smouha.yield.kind === 'old' && smouha.yield.basis === 'classified', 'Smouha must be classified as an old district');
ok(districtFor('egy', 2026, 'Downtown Cairo') === null, 'Downtown Cairo is unassigned and must return null');
ok(yieldFor('egy', 2026, 'Downtown Cairo') === null, 'an unassigned district must not borrow a yield');

/* 7. land is per PLOT sqm from the sourced sheet: floors must never multiply it again */
const land = landFor('New Cairo');
ok(land && land.per === 'plot_sqm', 'land must state that it is per plot sqm');
ok(String(land.basis).startsWith('asking'), 'land rows are asking prices and must say so');
ok(typeof land.source === 'string' && land.source.length > 2, 'a land row must carry its source');
ok(typeof land.date === 'string' && land.date.length >= 4, 'a land row must carry its date');
const p600 = plotPriceFor('New Cairo', 600);
ok(p600.total === land.perPlotSqm * 600, `a 600 sqm plot priced at ${p600.total}`);
ok(p600.total !== land.perPlotSqm * 600 * 5, 'the plot price is multiplying by the floors again');
ok(plotPriceFor('Atlantis', 600) === null, 'a district with no sourced land must not price a plot');
ok(landFor('') === null, 'a city-wide land price must not exist without a district');

/* 6c. develop-and-sell: street sale, sourced build band, and a district that cannot pay for itself */
const ncSale = saleForDistrict('New Cairo');
ok(ncSale && ncSale.perSqm === 35100, 'the New Cairo street median is 35,100');
ok(/street/.test(ncSale.basis), 'the street median must say it is derived from street asks');
const developMargin = (d, n) => siteMargin({ district: d, sizeSqm: 600, floors: n, country: 'egy', era: 2026 }, getMarket('egy', 2026, 'cairo'), n, 'apartments');
const nc8 = developMargin('New Cairo / Fifth Settlement', 8);
ok(nc8 && nc8.marginPct > 20 && nc8.marginPct < 40, `New Cairo at 8 floors returns ${nc8 && nc8.marginPct}%, expected 20 to 40`);
ok(nc8.assumptions.softPctOfRevenue === 0.08 && nc8.assumptions.financeRatePct === 22 && nc8.assumptions.months === 30, 'the soft cost and finance assumptions are not exposed');
const nc3 = developMargin('New Cairo / Fifth Settlement', 3);
ok(nc3.marginPct < nc8.marginPct, 'floors must move the margin');
const miami = apartmentsAllowedIn('Miami');
ok(miami.allowed === false, 'Miami must refuse apartments: land 95,000 a plot sqm against 19,950 apartments');
ok(typeof miami.reason === 'string' && miami.reason.length > 10, 'a refusal must say why');
ok(apartmentsAllowedIn('Smouha').allowed === false && /fringe or a villa street/.test(apartmentsAllowedIn('Smouha').reason), 'v525: Smouha apartments are refused, its land is a fringe handful and a villa street');
/* v903 - RETARGETED, NOT DELETED (parent, 7 Dec 2026). The guard used to refuse a margin where the district had no sale row
   of its own. A new build now sells at the city's new-build ask, which is sourced for the city but not for the district, so
   the guard's job is to make sure the figure that comes from it is marked an estimate and that a district with its own row
   is not. */
const atlantis = developMargin('Atlantis', 5);
ok(atlantis.marginPct != null && atlantis.saleEstimate === true, 'a district with no sale row of its own is priced on the city new-build ask and its margin is marked an estimate');
const ownRow = developMargin('New Cairo', 5);
ok(ownRow.marginPct != null && ownRow.saleEstimate !== true, 'a district with its own published row carries no estimate mark');
const choices = plotChoices();
ok(choices.length >= 15, `the plot list has ${choices.length} districts, expected at least 15`);
ok(choices[0].perPlotSqm <= 2000, 'the cheapest plot must be a real cheap district');
ok(choices[choices.length - 1].perPlotSqm >= 90000, 'the list must reach a premium plot');
ok(choices.every(c => c.basis && c.source && c.date), 'every plot in the list must carry basis, source and date');

/* 7b. mall: a labelled stand-in rent with the measured direction beside it, and its own sale index */
const mr = mallRentFor();
ok(mr.isStandIn === true, 'the mall rent is a shop ask standing in for a mall rent and must be flagged');
ok(mr.perSqmMonth === 1379, 'the mall rent stand-in is not the 1,379 New Cairo shop median');
ok(mr.direction && mr.direction.superRegionalRentPct === 7 && mr.direction.primeRentPct === 7.9 && mr.direction.vacancyPct === 4.1, 'the JLL direction block is missing or wrong');
const mv = mallValuePerSqm();
ok(mv && mv.perSqm === 140000 && mv.basis === 'asking', 'the mall value is not the 140,000 mall sale index');

/* 8. every district row that carries a figure carries its basis and its source */
for (const [id, row] of Object.entries(DISTRICTS.egy_2026)) {
  if (row.yield) {
    ok(['measured', 'classified', 'estimate'].includes(row.yield.basis), `${id} yield basis is not one of the allowed labels`);
    ok(typeof row.yield.source === 'string' && row.yield.source.length > 10, `${id} yield has no source`);
  }
}

if (fail) { console.log(fail + ' failure(s)'); process.exit(1); }
console.log('v498 commercial economics ok');
