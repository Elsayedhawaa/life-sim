/* Batch14 slice C: headless playtest of the batch10-13 exact flows, plus the
   simple-English / logical-choice fixes found by reading those screens as a
   player: a unit building no longer says "(let, no tenant yet)" while a flat
   is rented; the home card and Finance name the same money paid to parents,
   and Finance stops showing it when both parents are gone; listing a shop or
   the whole building names the tenant offer it ends instead of ending it in
   silence; land, develop and parents-home words read plain. Numbers unchanged. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensureBuildingUnits, rentOutUnit, stopUnitLease, tickLandlordMonth, moveIntoUnit,
  listUnitForSale, completeUnitSale, acceptShopOffer, counterShopOffer,
  declineShopOffer, shopOfferFor, setPropertyInsurance, propertyChargesForMonth,
  penthouseConversionQuote, convertTopFloorToPenthouse, askCoOwners } from '../src/systems/propertyLandlord.js';
import { sellOwnedProperty, demolishOwnedProperty, redevelopmentQuote,
  applyBuildingPermit, startCustomConstructionOnLand } from '../src/systems/completeLifeSystems.js';
import { specQuote, normaliseSpec, permitQuoteFor } from '../src/systems/landSpec.js';
import { buyProperty } from '../src/systems/economyEngine.js';
import { getHousingFor } from '../src/data/institutions.js';
import { askParentsHousehold, familyTrustRecord } from '../src/systems/familyFortune.js';
import { neighboursFor } from '../src/systems/plotNeighbours.js';
import { advanceSingleTurn, fastForwardTurns } from '../src/core/gameLoop.js';
import { renderRealEstateTabHtml, renderFinanceTabHtml, renderPeopleTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

function life(cls = 'middle', birthYear = 1962, year = 1996) {
  const S = createNewLifeState({ country: 'egy', birthYear, seed: 7, familyTier: cls });
  ensureExtendedState(S);
  S.year = year; S.month = 1; S.pacing = 'monthly';
  S.player.age = year - birthYear; S.age = S.player.age;
  S.money.cash = 9000000; S.activeScene = null; S.sceneQueue = [];
  return S;
}
function building(S) {
  const b = { id: 'cairo1996', name: 'My building in Nasr City', shape: 'apartment', country: 'egy',
    city: 'Cairo', areaM2: 960, footprintM2: 240, plotM2: 400, floors: 4, bedrooms: 3, bathrooms: 2,
    finishing: 'standard', nativeValue: 1200000, valueInPlayerMoney: 1200000, valueYear: 1996,
    conditionPct: 96, canLive: true, rentedOut: false, landlord: null, salePending: null,
    spec: { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, bedrooms: 3,
      bathrooms: 2, shops: 2, shopFrontage: 5, shopDepth: 9 }, shops: 2 };
  S.housing.properties = [b];
  ensureBuildingUnits(S, b);
  return { b, flats: b.units.filter(u => u.kind !== 'shop'), shops: b.units.filter(u => u.kind === 'shop') };
}

/* flats and shops per unit: rent, stop, move in, sell, each on its own */
{
  const S = life(); const { b, flats, shops } = building(S);
  ok(flats.length === 6 && shops.length === 2, 'building opens into 6 flats and 2 shops');
  ok(rentOutUnit(S, flats[0].id).ok && flats[0].landlord.tenant, 'rent one flat, tenant named');
  const html = renderRealEstateTabHtml(S, {});
  ok(!html.includes('(let, no tenant yet)'),
    'building with a rented flat does not say "let, no tenant yet"');
  ok(html.includes('1 rented out'), 'building summary counts the rented flat');
  const stopFlat = stopUnitLease(S, flats[0].id);
  ok(stopFlat.ok && stopFlat.notice && flats[0].rentedOut, 'stop that flat rent gives notice first (weak14-c)');
  S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } tickLandlordMonth(S, flats[0]);
  ok(!flats[0].rentedOut && !flats[0].landlord?.tenant, 'notice runs out: flat tenant leaves');
  ok(moveIntoUnit(S, flats[1].id).ok && S.housing.currentHomeUnitId === flats[1].id,
    'move into another flat');
  ok(listUnitForSale(S, flats[2].id).ok && completeUnitSale(S, flats[2].id).ok
    && !b.units.some(u => u.id === flats[2].id), 'sell one flat, the rest stays');
  ok(listUnitForSale(S, shops[1].id).ok && completeUnitSale(S, shops[1].id).ok,
    'sell one shop on its own');
}

/* shop tenant chooses the business and negotiates; listing ends an offer out loud */
{
  const S = life(); const { shops } = building(S);
  const r = rentOutUnit(S, shops[0].id);
  const offer = shopOfferFor(S, shops[0]);
  ok(r.ok && offer && /their business, their choice/.test(r.msg) && !shops[0].landlord.tenant,
    'tenant chooses the business, nothing signed yet: ' + r.msg);
  const c = counterShopOffer(S, shops[0].id, offer.marketNative);
  ok(c.ok || shopOfferFor(S, shops[0]), 'ask for the market rent, offer still live');
  const live = shopOfferFor(S, shops[0]);
  if (!live) ok(!!shops[0].landlord.tenant?.trade, 'tenant took the market rent and signed, trade on record');
  else if (live.status === 'countered') {
    ok(acceptShopOffer(S, shops[0].id).ok || declineShopOffer(S, shops[0].id).ok,
      'countered offer can be settled, no dead buttons');
  } else if (live) {
    ok(acceptShopOffer(S, shops[0].id).ok && shops[0].landlord.tenant.trade,
      'accept signs the tenant and their chosen trade');
    ok(stopUnitLease(S, shops[0].id).ok, 'stop the shop lease');
  }
  const S2 = life(); const two = building(S2);
  rentOutUnit(S2, two.shops[0].id);
  const name = shopOfferFor(S2, two.shops[0]).fullName;
  const listed = listUnitForSale(S2, two.shops[0].id);
  ok(listed.ok && listed.msg.includes(name) && /that offer is ended, nothing was signed/.test(listed.msg),
    'listing the shop names the offer it ends: ' + listed.msg);
  ok(!shopOfferFor(S2, two.shops[0]), 'no live offer buttons left on a listed shop');
  const S3 = life(); const three = building(S3);
  rentOutUnit(S3, three.shops[0].id);
  const whole = sellOwnedProperty(S3, three.b.id);
  ok(whole.ok && /that offer is ended, nothing was signed/.test(whole.msg)
    && !shopOfferFor(S3, three.shops[0]),
    'listing the whole building names the offer it ends: ' + whole.msg);
}

/* parents: one answer from either, trust in Bank/Finance, four wealth classes */
{
  const amounts = {};
  for (const cls of ['poor', 'middle', 'rich', 'ultra_rich']) {
    const S = life(cls); S.money.cash = 0;
    const mother = S.people[S.relations.motherId], father = S.people[S.relations.fatherId];
    mother.alive = true; father.alive = true;
    const a = askParentsHousehold(S, mother);
    amounts[cls] = a.amount || 0;
    const fin = renderFinanceTabHtml(S, {});
    ok(/trust fund/i.test(fin), cls + ': trust fund shown in Finance (Bank) tab');
    ok(!/trust fund/i.test(renderPeopleTabHtml(S, {})), cls + ': no trust fund card in People');
  }
  ok(amounts.middle < amounts.rich && amounts.rich * 10 < amounts.ultra_rich,
    `help scales by class: middle ${amounts.middle} < rich ${amounts.rich} << ultra ${amounts.ultra_rich}`);
  const S = life('ultra_rich'); S.money.cash = 0;
  const m = S.people[S.relations.motherId], f = S.people[S.relations.fatherId];
  m.alive = true; f.alive = true;
  const a1 = askParentsHousehold(S, m);
  ok(a1.ok && a1.amount > 0, 'ultra-rich parents cover a fair ask: ' + a1.msg);
  ok(!!familyTrustRecord(S), 'trust record exists for the Bank tab to read');
}

/* money paid to parents: home card and Finance agree; gone parents, no figure */
{
  const S = life();
  const home = renderRealEstateTabHtml(S, {});
  const fin = renderFinanceTabHtml(S, {});
  const homeFig = home.match(/You pay your family ([\d,]+ EGP) a month toward the home/);
  const finFig = fin.match(/What you pay your parents to live at home<\/strong><p>([\d,]+ EGP)\/mo/);
  ok(homeFig && finFig && homeFig[1] === finFig[1],
    `home card and Finance name the same figure (${homeFig && homeFig[1]} = ${finFig && finFig[1]})`);
  ok(!home.includes('family board'), 'no hard "family board" words on the home card');
  S.people[S.relations.fatherId].alive = false;
  S.people[S.relations.motherId].alive = false;
  ok(!renderFinanceTabHtml(S, {}).includes('What you pay your parents to live at home'),
    'both parents gone: Finance shows no payment nobody charges');
  ok(renderRealEstateTabHtml(S, {}).includes('nobody charges you for the home'),
    'both parents gone: home card says so plainly');
}

/* skip ahead: child past a notice moves; adult stops at a real choice */
{
  const S = life('middle', 1990, 2000); S.month = 9; S.player.age = 10; S.age = 10;
  S.activeScene = { key: 'n', title: 'News', choices: [{ label: 'Carry on', dismiss: true }] };
  const r = fastForwardTurns(S, 12);
  ok(S.year === 2001 && r.stepsRun === 1, 'child skip past a notice moves one year');
  const A = life('poor', 1960, 2000); A.month = 6;
  A.activeScene = { key: 'x', title: 'A real choice', choices: [{ label: 'Pay' }, { label: 'Refuse' }] };
  const blocked = fastForwardTurns(A, 12);
  ok(blocked.stepsRun === 0 && A.month === 6, 'adult skip stops at a real choice, time does not move');
}

/* coverage 80-90%, lobby never on a villa, permit quote plain */
{
  const rates = { perM2: 1000, convert: n => n, year: 1998, district: 'Nasr City' };
  for (const cov of [80, 85, 90]) {
    const q = specQuote({ typeId: 'residential_tower', fresh: true, catalogueYear: 1998,
      floors: 10, coverage: cov }, 400, rates);
    ok(!q.refusal && q.footprintM2 === 400 * cov / 100, `tower covers ${cov}% of the plot`);
  }
  const over = specQuote({ typeId: 'residential_tower', fresh: true, catalogueYear: 1998,
    floors: 10, coverage: 95 }, 400, rates);
  ok(/can cover 25-90%/.test(over.refusal), 'over 90% refused in plain words: ' + over.refusal);
  ok(normaliseSpec({ typeId: 'detached_villa', fresh: true, floors: 2, coverage: 40, lobby: true }).lobby === false,
    'standalone villa has no lobby');
  ok(normaliseSpec({ typeId: 'apartment_building', fresh: true, floors: 4, coverage: 60, lobby: true }).lobby === true,
    'building of flats can have a lobby');
  const pq = permitQuoteFor({ floors: 10 }, 1000000, { country: 'egy', year: 1996, builtArea: 3400 });
  ok(!pq.exempt && pq.fee > 0 && pq.months > 0, `permit quote carries fee ${pq.fee} and ${pq.months} months`);
}

/* demolish villa, neighbours named, permit, tower on the same plot */
{
  const S = life('middle', 1950, 1990); S.player.age = 40; S.age = 40;
  const villa = { id: 'villa1', name: 'My villa in Nasr City', shape: 'villa', country: 'egy',
    city: 'Cairo', areaM2: 300, footprintM2: 160, plotM2: 400, floors: 2, bedrooms: 4, bathrooms: 3,
    finishing: 'standard', nativeValue: 800000, valueInPlayerMoney: 800000, valueYear: 1990,
    conditionPct: 80, canLive: true, rentedOut: false, landlord: null, salePending: null };
  S.housing.properties = [villa]; S.housing.currentHomeId = villa.id; S.housing.mode = 'own';
  const nb = neighboursFor(S, villa);
  ok(nb.length === 2 && nb[0].name !== nb[1].name,
    `neighbours named: ${nb.map(n => n.name).join(' and ')}`);
  const q = redevelopmentQuote(S, villa.id);
  ok(q.plotM2 === 400 && /80-90%/.test(renderRealEstateTabHtml(S, {}) + JSON.stringify(q)),
    'pull-down quote keeps the 400 m² plot');
  const done = demolishOwnedProperty(S, villa.id, { settleTenants: true, payLoan: true });
  ok(done.ok && S.housing.lands.length === 1 && done.land.areaM2 === 400,
    'villa pulled down, plot stays yours: ' + done.msg.slice(0, 100));
  const spec = { typeId: 'residential_tower', fresh: true, catalogueYear: 1990, floors: 10,
    coverage: 85, flatsPerFloor: 2, bedrooms: 3, bathrooms: 2, shops: 2, shopFrontage: 5,
    shopDepth: 9, finishId: 'standard', contractorId: 'standard', fireSafety: 'basic',
    stepFreeEntrance: true };
  ok(!startCustomConstructionOnLand(S, done.land.id, spec).ok,
    'no building before clearing and permit');
  ok(applyBuildingPermit(S, done.land.id, spec, 'apply').ok, 'permit applied for');
  for (let i = 0; i < 40 && (done.land.clearingMonths > 0 || done.land.permit?.state === 'pending'); i++) {
    S.activeScene = null; advanceSingleTurn(S);
  }
  ok(done.land.permit.state === 'granted', 'permit granted');
  const started = startCustomConstructionOnLand(S, done.land.id, spec);
  ok(started.ok && started.quote.footprintM2 === 340,
    'tower started on the villa plot covering 85%: ' + started.msg.slice(0, 100));
}

/* mortgage and construction loan: bank reads income, holds the title.
   Weak11: Egypt has no bank mortgage before the 2001 mortgage law, so
   1996 asserts that refusal in full and the approval flow runs in 2006. */
{
  const S = life('middle', 1960, 1996); S.money.cash = 100000000; S.career.job = null;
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
    'mortgage signed, bank holds the title');
  const land = { id: 'land1', name: 'Plot in Nasr City (400 m²)', country: 'egy', city: 'Cairo',
    areaM2: 400, zoning: null, nativeValue: 100000, valueInPlayerMoney: 100000, buildProject: null };
  S.housing.lands = [land];
  const spec = { typeId: 'apartment_building', fresh: true, catalogueYear: 1996, floors: 4,
    coverage: 80, flatsPerFloor: 2, bedrooms: 3, bathrooms: 2, shops: 0,
    finishId: 'standard', contractorId: 'standard', lobby: true, penthouse: true };
  S.career.job.monthlyGross = 10;
  ok(!startCustomConstructionOnLand(S, land.id, spec, { loanYears: 15 }).ok && !land.buildProject,
    'low income: construction loan refused, nothing started');
  S.career.job.monthlyGross = 1000000;
  const started = startCustomConstructionOnLand(S, land.id, spec, { loanYears: 15 });
  ok(started.ok && started.loan?.titleHeld && started.loan.monthlyLocal > 0,
    'construction loan approved, title held: ' + started.msg.slice(0, 100));
}

/* penthouse conversion, insurance/tax monthly, co-owner consent */
{
  const S = life(); const { b, flats } = building(S);
  const q = penthouseConversionQuote(S, b.id);
  ok(q.ok && q.totalPlayer > 0, 'penthouse conversion quoted with money');
  ok(convertTopFloorToPenthouse(S, b.id).ok, 'penthouse conversion starts');
  ok(!convertTopFloorToPenthouse(S, b.id).ok, 'cannot start the same conversion twice');
  const S2 = life(); const two = building(S2);
  ok(setPropertyInsurance(S2, two.flats[0].id, 'basic').ok, 'choose basic cover on one flat');
  const charges = propertyChargesForMonth(S2, two.flats[0]);
  ok(charges.taxLocal > 0 && charges.premiumLocal > 0,
    `tax ${charges.taxLocal} and insurance ${charges.premiumLocal} charged monthly per flat`);
  const empty = propertyChargesForMonth(S2, two.flats[1]);
  ok(empty.taxLocal > 0 && empty.premiumLocal === 0,
    'empty flat still taxed, no cover no premium');
  two.b.ownershipSharePct = 50; two.b.coOwners = [{ name: 'My brother' }];
  ok(!sellOwnedProperty(S2, two.b.id).ok, 'co-owned building cannot be sold alone');
  const asked = askCoOwners(S2, two.b.id, 'sell');
  ok(asked && typeof asked.msg === 'string' && asked.msg.length > 0,
    'asking co-owners answers in plain words: ' + asked.msg);
}

/* simple English sweep: hard words gone, plain words in, ids untouched */
{
  const views = read('src/ui/views.js'), dev = read('src/ui/propertyDevView.js'),
    cause = read('src/systems/causeChains.js');
  for (const [hard, plain, src] of [
    ['Owning the land and building land plots', 'Land to buy and build on', views],
    ['title in their names', 'in their names', views],
    ['folds into their estate', 'goes into what they leave behind', views],
    ['paid outright from your cash', 'You pay the full price in cash', views],
    ['family board toward the home', 'a month toward the home', views],
    ['-finish band', 'middle', dev],
    ['bonds cool with silence', 'the bond gets weaker when you do not talk', cause],
  ]) {
    ok(!src.includes(hard), 'hard wording gone: ' + hard);
    ok(src.includes(plain), 'plain wording in: ' + plain);
  }
  ok(views.includes('data-action="buy-land"') && views.includes('What you pay your parents'),
    'action ids and card names untouched');
  const lands = renderRealEstateTabHtml(life(), { reSub: 'lands' });
  ok(lands.includes('Land to buy and build on'), 'land screen heading reads plain');
  const develop = renderRealEstateTabHtml(life(), { reSub: 'develop' });
  ok(!develop.includes('finish band'), 'develop screen has no "finish band"');
}
console.log('batch14 playtest english/logic: all assertions passed');
