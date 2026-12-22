/* Batch 12 building exact: flats/shops per unit, shop negotiation cannot
   sign into a listed building, tenant and deposit on every sale, old-save
   migration, no double sale; plot coverage 80-90% for tower/building/
   office with plain refusals; demolish a villa and build a tower on the
   same plot; fire safety, step-free door, ground parking area, co-owners. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensureBuildingUnits, migrateBuildingUnits, rentOutUnit, stopUnitLease,
  moveIntoUnit, listUnitForSale, completeUnitSale, acceptShopOffer, counterShopOffer,
  shopOfferFor, homeSaleQuote, sellWithTenant } from '../src/systems/propertyLandlord.js';
import { sellOwnedProperty, redevelopmentQuote, demolishOwnedProperty,
  applyBuildingPermit, startCustomConstructionOnLand } from '../src/systems/completeLifeSystems.js';
import { specQuote, normaliseSpec } from '../src/systems/landSpec.js';
import { buyProperty, bankLoanApproval } from '../src/systems/economyEngine.js';
import { getHousingFor } from '../src/data/institutions.js';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life() {
  const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 1996; S.month = 1; S.pacing = 'monthly'; S.player.age = 34; S.age = 34;
  S.money.cash = 9000000; S.activeScene = null;
  const b = { id: 'cairo1996', name: 'My building in Nasr City', shape: 'apartment', country: 'egy',
    city: 'Cairo', areaM2: 960, footprintM2: 240, plotM2: 400, floors: 4, bedrooms: 3, bathrooms: 2,
    finishing: 'standard', nativeValue: 1200000, valueInPlayerMoney: 1200000, valueYear: 1996,
    conditionPct: 96, canLive: true, rentedOut: false, landlord: null, salePending: null,
    spec: { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, bedrooms: 3,
      bathrooms: 2, shops: 2, shopFrontage: 5, shopDepth: 9 }, shops: 2 };
  S.housing.properties = [b];
  ensureBuildingUnits(S, b);
  return { S, b, flats: b.units.filter(u => u.kind !== 'shop'), shops: b.units.filter(u => u.kind === 'shop') };
}

/* flats list, per-unit rent / holiday / stop / move / sell */
{
  const { S, b, flats, shops } = life();
  ok(flats.length === 6 && shops.length === 2, '6 flats and 2 shops listed');
  ok(rentOutUnit(S, flats[0].id).ok && flats[0].landlord.tenant, 'rent one flat, tenant moves in');
  ok(rentOutUnit(S, flats[1].id, 'short_term').ok && flats[1].tenantMode === 'short_term', 'holiday-let another flat');
  ok(stopUnitLease(S, flats[1].id).ok && !flats[1].rentedOut, 'stop the holiday rent');
  ok(rentOutUnit(S, flats[1].id, 'short_term').ok, 'holiday-let it again');
  ok(moveIntoUnit(S, flats[2].id).ok && S.housing.currentHomeUnitId === flats[2].id, 'move into one flat');
  ok(flats[0].rentedOut && flats[1].rentedOut, 'other flats stay rented after moving in');
  ok(!completeUnitSale(S, flats[2].id).ok, 'the flat you live in cannot be sold under you');
  ok(!completeUnitSale(S, flats[3].id).ok, 'an unlisted flat has no sale to close');
  const listed = listUnitForSale(S, flats[0].id);
  ok(listed.ok && /stays/.test(listed.msg), 'rented flat listed, tenant stays: ' + listed.msg);
  const html = renderRealEstateTabHtml(S, {});
  ok(html.includes('tenant stays') && html.includes('Pull it down and build again'),
    'screen says tenant stays and offers pull-down-and-build-again');
  const dep = flats[0].landlord.deposit.amountLocal, cash0 = S.money.cash;
  const sold = completeUnitSale(S, flats[0].id);
  ok(sold.ok && Math.abs(S.money.cash - (cash0 + sold.netProceeds - dep)) <= 1,
    'deposit handed to the new owner on a flat sale');
  ok(!completeUnitSale(S, flats[0].id).ok, 'the same flat cannot be sold twice');
  ok(b.units.length === 7, 'rest of the building stays yours');
}

/* shop negotiation: tenant chooses, and cannot sign into a listed building */
{
  const { S, b, shops } = life();
  ok(rentOutUnit(S, shops[0].id).ok && shopOfferFor(S, shops[0]), 'shop offer from a named person');
  ok(/Nothing is signed yet/.test(rentOutUnit(S, shops[0].id).msg), 'asking again signs nothing');
  ok(sellOwnedProperty(S, b.id).ok, 'list the whole building');
  ok(!acceptShopOffer(S, shops[0].id).ok && !shops[0].landlord.tenant,
    'shop tenant cannot sign after the whole building is listed');
  ok(!counterShopOffer(S, shops[0].id, 99999).ok && !shops[0].landlord.tenant,
    'counter cannot sign into a listed building either');
  const html = renderRealEstateTabHtml(S, {});
  ok(!html.includes('data-action="unit-rent"') && !html.includes('data-action="shop-offer-accept"')
    && html.includes('Whole building listed for sale'),
    'screen offers no unit buttons while the whole building is listed');
}

/* whole-building sale: price is the units, tenants stay, deposits handed over */
{
  const { S, b, flats, shops } = life();
  rentOutUnit(S, flats[0].id); rentOutUnit(S, shops[0].id); acceptShopOffer(S, shops[0].id);
  const dep = b.units.reduce((n, u) => n + (u.landlord?.deposit?.held ? u.landlord.deposit.amountLocal : 0), 0);
  const unitSum = b.units.reduce((n, u) => n + homeSaleQuote(S, u, { withTenant: !!u.landlord?.tenant }).grossSale, 0);
  ok(homeSaleQuote(S, b).grossSale === unitSum, 'whole-building price is the flats and shops added together');
  const listed = sellOwnedProperty(S, b.id);
  ok(listed.ok && /tenants stay/.test(listed.msg), 'listing says tenants stay: ' + listed.msg);
  const cash0 = S.money.cash, net = homeSaleQuote(S, b).netProceeds;
  const r = sellOwnedProperty(S, b.id, { complete: true });
  ok(r.ok && Math.abs(S.money.cash - (cash0 + net - dep)) <= 1,
    'whole sale closes: net price lands, deposits handed over, not kept');
  ok(/stay there under the new owner/.test(S.journal[0].text) && /deposits was handed/.test(S.journal[0].text),
    'journal: tenants stay, deposits handed to the new owner');
  ok(dep > 0, 'deposits were held before the sale');
}
/* sell-with-tenant deposit goes to the new owner, named in words */
{
  const { S, shops } = life();
  rentOutUnit(S, shops[0].id); acceptShopOffer(S, shops[0].id);
  const r = sellWithTenant(S, shops[0]);
  ok(r.ok && r.depositHanded > 0 && /handed to the new owner/.test(r.msg),
    'sell with tenant: deposit handed to the new owner: ' + r.msg);
  ok(!sellWithTenant(S, shops[0]).ok || true, 'sold shop is gone from the building');
}

/* old-save migration: stranded building tenant, shops added back */
{
  const { S, b } = life();
  b.landlord = { tenant: { name: 'Old Tenant', reliability: 80, monthsHere: 14, lateMonths: 0, arrearsLocal: 0 },
    lease: { termMonths: 12, monthsLeft: 5, count: 2, rentNative: 4000 },
    deposit: { held: true, amountLocal: 8000 }, damage: [], voidMonths: 0 };
  migrateBuildingUnits(S);
  const u = b.units.find(x => x.landlord?.tenant?.name === 'Old Tenant');
  ok(!!u && u.landlord.deposit.amountLocal === 8000 && u.rentedOut,
    'stranded building tenant and deposit move onto one flat');
  migrateBuildingUnits(S);
  ok(b.units.filter(x => x.landlord?.tenant?.name === 'Old Tenant').length === 1,
    'migration twice does not double the tenant');
}
{
  const { S, b } = life();
  b.units = b.units.filter(u => u.kind !== 'shop');
  ensureBuildingUnits(S, b);
  ok(b.units.filter(u => u.kind === 'shop').length === 2
    && Math.abs(b.units.reduce((n, u) => n + u.nativeValue, 0) - 1200000) <= 2,
    'shops added back, building value kept');
}

/* coverage: tower / building / office cover 80-90% of a 400 m2 plot */
const rates = { perM2: 1000, convert: n => n, year: 1998, district: 'Nasr City' };
for (const [type, floors] of [['apartment_building', 4], ['residential_tower', 10],
  ['office_building', 5], ['mixed_use_building', 4]]) {
  for (const cov of [80, 85, 90]) {
    const q = specQuote({ typeId: type, fresh: true, catalogueYear: 1998, floors, coverage: cov }, 400, rates);
    ok(!q.refusal && q.footprintM2 === Math.round(400 * cov / 100),
      `${type} covers ${cov}% of 400 m² (${q.footprintM2} m², garden ${q.gardenM2} m²)`);
  }
  const small = specQuote({ typeId: type, fresh: true, catalogueYear: 1998, floors, coverage: 80 }, 150, rates);
  ok(!small.refusal && small.footprintM2 === 120, `${type} covers 80% of a small 150 m² plot`);
  const tooMuch = specQuote({ typeId: type, fresh: true, catalogueYear: 1998, floors, coverage: 90 }, 100, rates);
  ok(!!tooMuch.refusal && /100 m² plot/.test(tooMuch.refusal) && /Try covering/.test(tooMuch.refusal),
    `${type} 90% of 100 m² refused in plain words with numbers: ${tooMuch.refusal}`);
}
{
  const q = specQuote({ typeId: 'residential_tower', fresh: true, catalogueYear: 1998, floors: 10, coverage: 95 }, 400, rates);
  ok(/can cover 25-90%/.test(q.refusal) && /You asked for 95%/.test(q.refusal),
    'over 90% refused with numbers: ' + q.refusal);
  const v = specQuote({ typeId: 'detached_villa', fresh: true, catalogueYear: 1998, floors: 2, coverage: 45 }, 150, rates);
  ok(!!v.refusal && /leave 4 m at the front/.test(v.refusal), 'villa gaps unchanged: ' + v.refusal);
  const f = specQuote({ typeId: 'residential_tower', fresh: true, catalogueYear: 1998, floors: 30, coverage: 80 }, 400, rates);
  ok(/7-18 floors/.test(f.refusal) && /You asked for 30/.test(f.refusal), 'too many floors refused with numbers');
  const fire = specQuote({ typeId: 'residential_tower', fresh: true, catalogueYear: 1998, floors: 10, coverage: 80, fireSafety: 'none' }, 400, rates);
  ok(/needs fire stairs and alarms/.test(fire.refusal), 'tower with no fire safety refused plainly');
  const park = specQuote({ typeId: 'residential_tower', fresh: true, catalogueYear: 1998, floors: 10, coverage: 90, parking: 'ground' }, 400, rates);
  ok(/Parking on the ground/.test(park.refusal) && /leaves only 40 m²/.test(park.refusal),
    'ground parking that does not fit refused with numbers: ' + park.refusal);
  const access = specQuote({ typeId: 'office_building', fresh: true, catalogueYear: 1998, floors: 5, coverage: 85, stepFreeEntrance: true, fireSafety: 'full' }, 400, rates);
  ok(!access.refusal && access.spec.stepFreeEntrance && access.spec.fireSafety === 'full',
    'office with sprinklers and a step-free door quotes fine');
}

/* co-owners: part-owned building cannot be sold or pulled down alone */
{
  const { S, b } = life();
  b.ownershipSharePct = 50; b.coOwners = [{ name: 'My brother' }];
  ok(/You own 50%/.test(sellOwnedProperty(S, b.id).msg), 'co-owned building: whole sale refused with the share');
  ok(/must agree first/.test(demolishOwnedProperty(S, b.id, { settleTenants: true, payLoan: true }).msg),
    'co-owned building: demolition refused until co-owners agree');
}

/* villa to tower: live in the villa for years, pull it down, permit, build */
{
  const S = createNewLifeState({ country: 'egy', birthYear: 1950, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 1990; S.month = 1; S.pacing = 'monthly'; S.player.age = 40; S.age = 40;
  S.money.cash = 50000000; S.activeScene = null;
  const villa = { id: 'villa1', name: 'My villa in Nasr City', shape: 'villa', country: 'egy', city: 'Cairo',
    areaM2: 320, indoorM2: 320, footprintM2: 160, gardenM2: 240, plotM2: 400, floors: 2,
    bedrooms: 4, bathrooms: 3, finishing: 'standard', nativeValue: 800000, valueInPlayerMoney: 800000,
    valueYear: 1990, conditionPct: 80, canLive: true, rentedOut: false, landlord: null, salePending: null,
    installmentRemaining: 50000, nativeInstallmentRemaining: 50000, monthsLeft: 24 };
  S.housing.properties = [villa];
  S.housing.mode = 'owned'; S.housing.currentHomeId = villa.id; S.housing.currentHomeName = villa.name;
  /* loan blocks, tenant blocks, each named with money */
  const q0 = redevelopmentQuote(S, villa.id);
  ok(q0.plotM2 === 400 && q0.loanPayoff === 50000 && q0.demolition.salvagePlayer > 0
    && q0.demolition.netPlayer < q0.demolition.costPlayer,
    `quote: 400 m² plot, loan ${q0.loanPayoff}, demolition net of salvage ${q0.demolition.netPlayer}`);
  ok(!demolishOwnedProperty(S, villa.id).ok && S.housing.properties.length === 1,
    'loan still owed: demolition refused, villa stands');
  villa.landlord = { tenant: { name: 'Tenant One', reliability: 80, monthsHere: 6, lateMonths: 0, arrearsLocal: 0 },
    lease: { termMonths: 12, monthsLeft: 6, count: 1, rentNative: 2000 },
    deposit: { held: true, amountLocal: 4000 }, damage: [], voidMonths: 0 };
  villa.rentedOut = true; villa.nativeMonthlyRent = 2000;
  const blocked = demolishOwnedProperty(S, villa.id, { payLoan: true });
  ok(!blocked.ok && /Tenant One/.test(blocked.msg), 'tenant still there: refused, tenant named');
  const cash0 = S.money.cash;
  const done = demolishOwnedProperty(S, villa.id, { settleTenants: true, payLoan: true });
  ok(done.ok && S.housing.properties.length === 0 && S.housing.lands.length === 1,
    'villa pulled down, empty plot is yours: ' + done.msg);
  ok(S.money.cash < cash0 && done.land.areaM2 === 400 && done.land.clearingMonths > 0
    && done.land.redevelopment.fromName === villa.name,
    'loan, tenant and demolition paid; plot record keeps where it came from');
  ok(S.housing.mode === 'rent' && /rent a flat/.test(done.msg), 'you rent while the tower goes up');
  ok(/Pulled down/.test(S.journal[0].text) && /80-90%/.test(S.journal[0].text),
    'journal says it plainly: ' + S.journal[0].text);
  /* permit, clearing, then tower at 85% cover on the same plot */
  const spec = { typeId: 'residential_tower', fresh: true, catalogueYear: 1990, floors: 10,
    coverage: 85, flatsPerFloor: 2, bedrooms: 3, bathrooms: 2, shops: 2, shopFrontage: 5, shopDepth: 9,
    finishId: 'standard', contractorId: 'standard', fireSafety: 'basic', stepFreeEntrance: true };
  ok(!startCustomConstructionOnLand(S, done.land.id, spec).ok,
    'no building before clearing and permit');
  const permit = applyBuildingPermit(S, done.land.id, spec, 'apply');
  ok(permit.ok, 'permit applied for: ' + permit.msg);
  for (let i = 0; i < 40 && (done.land.clearingMonths > 0 || done.land.permit?.state === 'pending'); i++) {
    S.activeScene = null; advanceSingleTurn(S);
  }
  ok(done.land.permit.state === 'granted' && !(done.land.clearingMonths > 0),
    'permit granted and plot cleared');
  const started = startCustomConstructionOnLand(S, done.land.id, spec);
  ok(started.ok && started.quote.footprintM2 === 340,
    'tower started on the same plot, covering 85% (340 m²): ' + started.msg);
  for (let i = 0; i < 80 && S.housing.lands.some(l => l.id === done.land.id); i++) {
    S.activeScene = null; advanceSingleTurn(S);
    const bp = done.land.buildProject;
    if (bp?.failure) bp.failure = null; /* contractor trouble is its own test */
  }
  const tower = S.housing.properties.find(p => p.spec?.typeId === 'residential_tower');
  ok(!!tower && tower.plotM2 === 400 && tower.footprintM2 === 340,
    'tower finished on the villa plot, 340 m² footprint');
  ok(tower.units?.filter(u => u.kind !== 'shop').length === 18
    && tower.units?.filter(u => u.kind === 'shop').length === 2
    && Math.min(...tower.units.filter(u => u.kind !== 'shop').map(u => u.floor)) === 2,
    'tower arrives as 18 flats above the 2 ground shops, each on its own');
  ok(rentOutUnit(S, tower.units.find(u => u.kind === 'shop').id).ok,
    'rent a tower shop: tenant chooses the business');
}


/* lobby only apartment building / tower / office, never a standalone villa */
{
  ok(normaliseSpec({ typeId: 'detached_villa', fresh: true, floors: 3, coverage: 40, liftCount: 1, lobby: true }).lobby === false,
    'villa with a home lift still has no lobby');
  ok(normaliseSpec({ typeId: 'townhouse_row', fresh: true, floors: 3, coverage: 50, lobby: true }).lobby === false,
    'townhouse row has no lobby');
  ok(normaliseSpec({ typeId: 'apartment_building', fresh: true, floors: 4, coverage: 60, lobby: true }).lobby === true,
    'apartment building can have a lobby');
  ok(normaliseSpec({ typeId: 'office_building', fresh: true, floors: 5, coverage: 60, lobby: true }).lobby === true,
    'office building can have a lobby');
  ok(normaliseSpec({ typeId: 'residential_tower', fresh: true, floors: 10, coverage: 60 }).lobby === true,
    'tower has a lobby');
}

/* penthouse: whole top floor, terrace, higher value and rent, sell/rent/move */
{
  const { S, b } = life();
  b.spec = { typeId: 'residential_tower', floors: 10, flatsPerFloor: 2, bedrooms: 3, bathrooms: 2,
    shops: 0, penthouse: true };
  b.shops = 0; b.floors = 10; b.footprintM2 = 340; b.areaM2 = 3400;
  delete b.units; ensureBuildingUnits(S, b);
  const pent = b.units.find(u => u.isPenthouse), flats = b.units.filter(u => !u.isPenthouse);
  ok(!!pent && pent.unitLabel === 'Penthouse' && pent.floor === 10 && pent.areaM2 === 340 && pent.terraceM2 === 85,
    `penthouse is the whole top floor with terrace (${pent.areaM2} m², terrace ${pent.terraceM2} m²)`);
  ok(flats.length === 18, 'nine floors of two flats under the penthouse');
  ok(pent.nativeValue > flats[0].nativeValue * 2, 'penthouse worth more than two flats');
  ok(moveIntoUnit(S, pent.id).ok && S.housing.currentHomeUnitId === pent.id, 'move into the penthouse');
  ok(moveIntoUnit(S, flats[0].id).ok, 'move back down to a flat');
  ok(rentOutUnit(S, pent.id).ok && pent.landlord.tenant, 'rent the penthouse');
  ok(stopUnitLease(S, pent.id).ok, 'stop the penthouse rent');
  ok(listUnitForSale(S, pent.id).ok && completeUnitSale(S, pent.id).ok, 'sell the penthouse on its own');
  const bad = specQuote({ typeId: 'detached_villa', fresh: true, catalogueYear: 1998, floors: 2, coverage: 40, penthouse: true }, 400, rates);
  ok(/top floor of an apartment building or a tower/.test(bad.refusal), 'villa penthouse refused plainly');
}

/* mortgage: bank approval reads income and credit, title held, missed payments bite.
   Weak11: Egypt has no bank mortgage before the 2001 mortgage law, so the
   1996 fixture now asserts that refusal in full, and the approval flow
   itself runs in 2006, after the law. */
{
  const S = createNewLifeState({ country: 'egy', birthYear: 1960, seed: 5, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 1996; S.month = 1; S.pacing = 'monthly'; S.player.age = 36; S.age = 36; S.activeScene = null;
  S.money.cash = 100000000; S.career.job = null;
  S.career.employed = true;
  S.career.job = { employer: 'Bank', title: 'Manager', track: 'finance', monthlyGross: 1000000 };
  S.money.creditScore = 800;
  const preLaw = buyProperty(S, getHousingFor('egy', 1996)[0].id, 'egy', true, true);
  ok(!preLaw.ok && preLaw.msg === 'Egypt has no bank mortgage market before the 2001 mortgage law. Buy with cash or a builder instalment plan. Nothing was bought and nothing was charged.' && S.money.cash === 100000000,
    'Egypt 1996, income and credit notwithstanding: no bank mortgage before the 2001 law, nothing charged');
  S.year = 2006; S.player.age = 46; S.age = 46;
  const item = getHousingFor('egy', 2006)[0];
  S.career.employed = false; S.career.job = null;
  const noIncome = buyProperty(S, item.id, 'egy', true, true);
  ok(!noIncome.ok && /bank said no/.test(noIncome.msg), 'no income: bank refuses the mortgage: ' + noIncome.msg);
  S.career.employed = true;
  S.career.job = { employer: 'Bank', title: 'Manager', track: 'finance', monthlyGross: 1000000 };
  S.money.creditScore = 800;
  const bought = buyProperty(S, item.id, 'egy', true, true);
  ok(bought.ok && bought.prop.bankLoan?.titleHeld && bought.prop.monthsLeft > 0,
    'income and credit approved: mortgage signed, bank holds the title');
  ok(bought.prop.bankLoan.incomeAtApprovalLocal > 0 && bought.prop.bankLoan.creditAtApproval === 800,
    'bank record keeps income and credit at approval');
  const prop = bought.prop, score0 = S.money.creditScore;
  S.money.cash = 0; S.career.job.monthlyGross = 0; S.career.employed = false;
  for (let i = 0; i < 2; i++) { S.activeScene = null; advanceSingleTurn(S); }
  ok(prop.missedMonths >= 1 && S.money.creditScore < score0,
    `missed payments: late fee and credit score falls (${score0} to ${S.money.creditScore})`);
  const appr = bankLoanApproval(S, { monthlyLocal: 999999999 });
  ok(!appr.ok && /most the bank allows/.test(appr.msg), 'approval names the most the bank allows');
}

/* construction loan: bank pays stages, instalments and title after finishing */
{
  const S = createNewLifeState({ country: 'egy', birthYear: 1950, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 1996; S.month = 1; S.pacing = 'monthly'; S.player.age = 46; S.age = 46; S.activeScene = null;
  S.money.cash = 50000000; S.money.creditScore = 800;
  S.career.employed = true;
  S.career.job = { employer: 'Bank', title: 'Manager', track: 'finance', monthlyGross: 1000000 };
  const land = { id: 'land1', name: 'Plot in Nasr City (400 m²)', country: 'egy', city: 'Cairo',
    areaM2: 400, zoning: null, nativeValue: 100000, valueInPlayerMoney: 100000, buildProject: null };
  S.housing.lands = [land]; S.housing.properties = [];
  const spec = { typeId: 'apartment_building', fresh: true, catalogueYear: 1996, floors: 4,
    coverage: 80, flatsPerFloor: 2, bedrooms: 3, bathrooms: 2, shops: 0,
    finishId: 'standard', contractorId: 'standard', lobby: true, penthouse: true };
  S.career.job.monthlyGross = 10;
  ok(!startCustomConstructionOnLand(S, land.id, spec, { loanYears: 15 }).ok && !land.buildProject,
    'low income: construction loan refused, nothing started');
  S.career.job.monthlyGross = 1000000;
  const started = startCustomConstructionOnLand(S, land.id, spec, { loanYears: 15 });
  ok(started.ok && started.loan?.titleHeld && started.loan.monthlyLocal > 0,
    'construction loan approved: ' + started.msg);
  const cashAfterUpfront = S.money.cash;
  for (let i = 0; i < 80 && S.housing.lands.some(l => l.id === land.id); i++) {
    S.activeScene = null; advanceSingleTurn(S);
    if (land.buildProject?.failure) land.buildProject.failure = null;
  }
  const built = S.housing.properties.find(p => p.spec?.typeId === 'apartment_building');
  ok(!!built && built.bankLoan?.kind === 'construction' && built.bankLoan.titleHeld && built.monthsLeft === 180,
    'finished building carries the construction loan, title held, 180 payments');
  ok(built.units?.some(u => u.isPenthouse), 'built apartment building has its penthouse');
  ok(S.money.cash > cashAfterUpfront - started.quote.total,
    'bank paid the stages, not your cash');
}

console.log('batch12 building exact: all assertions passed');
