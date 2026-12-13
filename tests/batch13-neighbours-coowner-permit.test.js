/* Batch13 slice B: neighbours next to demolition/new tower, co-owner
   consent to sell/pull down/build (ask, buy out, refusal reasons on the
   record), and a permit on a normal bought empty plot (country/era,
   cost/time, refusal with numbers, small work exempt, no double). */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { coOwnerBlocker, coOwnerConsentQuote, askCoOwners, buyOutCoOwners } from '../src/systems/propertyLandlord.js';
import { purchaseLandPlot, applyBuildingPermit, startCustomConstructionOnLand,
  demolishOwnedProperty, redevelopmentQuote, sellOwnedProperty, landBuildQuote,
  tickMegaSystemsMonthly } from '../src/systems/completeLifeSystems.js';
import { neighboursFor, neighbourWorksQuote, tickNeighbourWorks,
  resolveNeighbourComplaint } from '../src/systems/plotNeighbours.js';
import { permitQuoteFor } from '../src/systems/landSpec.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life(year = 1996) {
  const S = createNewLifeState({ country: 'egy', birthYear: year - 34, seed: 13, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 1; S.pacing = 'monthly'; S.player.age = 34; S.age = 34;
  S.money.cash = 90000000; S.activeScene = null;
  S.housing.properties = []; S.housing.lands = [];
  return S;
}
const villa = (extra = {}) => ({ id: 'villa1', name: 'My villa in Nasr City', shape: 'villa', country: 'egy',
  city: 'Cairo', district: 'Nasr City', areaM2: 320, indoorM2: 320, footprintM2: 160, gardenM2: 240,
  plotM2: 400, floors: 2, bedrooms: 4, bathrooms: 3, finishing: 'standard', nativeValue: 1000000,
  valueInPlayerMoney: 1000000, valueYear: 1996, conditionPct: 90, canLive: true, rentedOut: false,
  landlord: null, salePending: null, ...extra });
const towerSpec = { typeId: 'residential_tower', fresh: true, catalogueYear: 1996, floors: 10,
  coverage: 85, flatsPerFloor: 2, bedrooms: 3, bathrooms: 2, shops: 0,
  finishId: 'standard', contractorId: 'standard', fireSafety: 'basic', stepFreeEntrance: true };

/* ---- neighbours: named from the record, same plot same people ---- */
{
  const S = life(); const v = villa();
  const a = neighboursFor(S, v), b = neighboursFor(S, v);
  ok(a.length === 2 && a[0].name !== a[1].name, `two named neighbours: ${a.map(n => n.name).join(' and ')}`);
  assert.deepEqual(a, b, 'same record, same neighbours');
  ok(a[0].side === 'left' && a[1].side === 'right' && a.every(n => n.years >= 3), 'left and right, years on the street');
  const careful = neighbourWorksQuote(S, v, { kind: 'demolition', months: 2, plan: 'careful', basePlayer: 100000, floors: 2 });
  const normal = neighbourWorksQuote(S, v, { kind: 'demolition', months: 2, plan: 'normal', basePlayer: 100000, floors: 2 });
  const rushed = neighbourWorksQuote(S, v, { kind: 'demolition', months: 2, plan: 'rushed', basePlayer: 100000, floors: 2 });
  ok(careful.chanceMonthly < normal.chanceMonthly && normal.chanceMonthly < rushed.chanceMonthly,
    `careful ${careful.chanceMonthly} < normal ${normal.chanceMonthly} < rushed ${rushed.chanceMonthly} complaint chance a month`);
  ok(careful.months === 3 && rushed.months === 1 && careful.upfrontPlayer > 0,
    'careful takes a month more and costs screens money; rushed saves the month');
  const good = neighbourWorksQuote(S, v, { kind: 'build', months: 14, contractorId: 'premium', hours: 'day', basePlayer: 1000000, floors: 10 });
  const cheapLong = neighbourWorksQuote(S, v, { kind: 'build', months: 14, contractorId: 'budget', hours: 'long', basePlayer: 1000000, floors: 10 });
  ok(good.chanceMonthly < cheapLong.chanceMonthly / 3,
    `good builder + day hours ${good.chanceMonthly} vs cheap builder + long hours ${cheapLong.chanceMonthly}`);
  ok(/will hear noise and dust for about 14 months/.test(good.line) && /court about/.test(good.line),
    'quote line is plain, with months and money: ' + good.line);
}

/* ---- demolition: neighbours on the record, complaint, pay, court ---- */
{
  const S = life(); const v = villa(); S.housing.properties = [v];
  const q = redevelopmentQuote(S, v.id, { neighbourPlan: 'rushed' });
  ok(q.neighbours.neighbours.length === 2 && q.demolition.months >= 1, 'demolition quote names the neighbours');
  const done = demolishOwnedProperty(S, v.id, { settleTenants: true, payLoan: true, neighbourPlan: 'normal' });
  ok(done.ok && done.land.neighbours?.plan === 'normal' && done.land.neighbours.monthsLeft === done.land.clearingMonths,
    'demolition writes the neighbours record: ' + done.msg.slice(0, 90));
  ok(/Neighbours .* hear the noise and dust/.test(S.journal[0].text), 'journal names the neighbours plainly');
  const land = done.land;
  const hit = tickNeighbourWorks(S, land, { force: 'complaint' });
  ok(hit.complaint && land.neighbours.pending?.name === hit.complaint, `${hit.complaint} complained`);
  const cash0 = S.money.cash;
  const paid = resolveNeighbourComplaint(S, land.id, 'pay');
  ok(paid.ok && S.money.cash === cash0 - land.neighbours.compensationPlayer && !land.neighbours.pending,
    'paying the complaint costs the quoted money and closes it');
  tickNeighbourWorks(S, land, { force: 'complaint' });
  const refused = resolveNeighbourComplaint(S, land.id, 'refuse');
  ok(refused.ok && land.neighbours.court?.monthsLeft === 3, 'refusing sends it to court for about 3 months');
  const cash1 = S.money.cash;
  for (let i = 0; i < 3; i++) tickNeighbourWorks(S, land, { force: 'none' });
  ok(!land.neighbours.court && S.money.cash === cash1 - land.neighbours.compensationPlayer * 3,
    'court pay-out is three times the complaint money');
  ok(/won in court/.test(S.journal[0].text), 'journal says the court result plainly');
}

/* ---- co-owners: ask to sell / pull down / build, buy out ---- */
{
  const S = life();
  const v = villa({ ownershipSharePct: 50, coOwners: [{ name: 'My brother', sharePct: 50, affection: 85 }] });
  S.housing.properties = [v];
  ok(/You own 50%/.test(coOwnerBlocker(v, 'sell')), 'blocker names the share: ' + coOwnerBlocker(v, 'sell'));
  ok(!sellOwnedProperty(S, v.id).ok, 'cannot list for sale before asking');
  const cq = coOwnerConsentQuote(S, v, 'sell');
  ok(cq.fairTotalPlayer === 500000 && /worth about/.test(cq.line), 'buy-out price is their share of the value: ' + cq.line);
  const asked = askCoOwners(S, v.id, 'sell');
  ok(asked.ok && asked.granted && v.coOwnerConsent.action === 'sell' && v.coOwnerConsent.answers[0].yes,
    'close brother agrees to sell, answer on the record: ' + asked.msg);
  ok(sellOwnedProperty(S, v.id).ok, 'sale can be listed after the yes');
  const cashBeforeSale = S.money.cash;
  const closed = sellOwnedProperty(S, v.id, { complete: true });
  ok(closed.ok && /My brother got/.test(closed.msg)
    && S.money.cash - cashBeforeSale < 600000 && S.money.cash > cashBeforeSale,
    'consented sale pays each owner their share, not all to you: ' + closed.msg);
  ok(/must agree first/.test(coOwnerBlocker(v, 'demolish') || ''),
    'agreeing to sell is not agreeing to pull it down');
}
{
  const S = life();
  const v = villa({ ownershipSharePct: 50, coOwners: [{ name: 'My sister', sharePct: 50, affection: 30, livesHere: true }] });
  S.housing.properties = [v];
  const asked = askCoOwners(S, v.id, 'demolish');
  ok(asked.ok && !asked.granted && /live in/.test(asked.answers[0].reason),
    'sister who lives there refuses demolition, reason plain: ' + asked.msg);
  ok(!demolishOwnedProperty(S, v.id, { settleTenants: true, payLoan: true }).ok && S.housing.properties.length === 1,
    'demolition stays blocked after the no');
  const cash0 = S.money.cash;
  const cheap = buyOutCoOwners(S, v.id, { offerPlayer: 100000 });
  ok(!cheap.ok && S.money.cash === cash0 && /worth about/.test(cheap.msg),
    'cheap buy-out refused with numbers, no money moved: ' + cheap.msg);
  const bought = buyOutCoOwners(S, v.id);
  ok(bought.ok && bought.price === 500000 && v.ownershipSharePct === 100 && !v.coOwners.length,
    'full-price buy-out: the whole place is yours');
  ok(demolishOwnedProperty(S, v.id, { settleTenants: true, payLoan: true }).ok,
    'after the buy-out the demolition can go ahead');
}
{
  /* co-owned plot: building needs its own yes */
  const S = life();
  const land = { id: 'land1', name: 'Plot in Nasr City (400 m²)', country: 'egy', city: 'Cairo',
    district: 'Nasr City', areaM2: 400, zoning: null, nativeValue: 400000, valueInPlayerMoney: 400000,
    buildProject: null, ownershipSharePct: 60, coOwners: [{ name: 'My cousin', sharePct: 40, affection: 80 }] };
  S.housing.lands = [land];
  const spec = { typeId: 'detached_villa', fresh: true, catalogueYear: 1996, floors: 2, coverage: 40,
    bedrooms: 3, bathrooms: 2, finishId: 'standard', contractorId: 'standard' };
  ok(/must agree first/.test(startCustomConstructionOnLand(S, land.id, spec).msg),
    'cannot build on a co-owned plot before asking');
  ok(/must agree first/.test(applyBuildingPermit(S, land.id, spec).msg),
    'cannot even ask for the permit before the co-owner agrees to build');
  const asked = askCoOwners(S, land.id, 'build');
  ok(asked.granted, 'cousin agrees to build: ' + asked.msg);
  ok(applyBuildingPermit(S, land.id, spec).ok, 'permit can be asked for after the yes');
}

/* ---- permit on a normal bought empty plot ---- */
{
  const egy96 = permitQuoteFor({ floors: 10 }, 1000000, { country: 'egy', year: 1996, builtArea: 3400 });
  const deu96 = permitQuoteFor({ floors: 10 }, 1000000, { country: 'deu', year: 1996, builtArea: 3400 });
  const egy70 = permitQuoteFor({ floors: 10 }, 1000000, { country: 'egy', year: 1970, builtArea: 3400 });
  const egy20 = permitQuoteFor({ floors: 10 }, 1000000, { country: 'egy', year: 2020, builtArea: 3400 });
  ok(deu96.months > egy96.months && deu96.fee > egy96.fee,
    `Germany slower and dearer than Egypt (${deu96.months}mo vs ${egy96.months}mo)`);
  ok(egy70.months < egy96.months && egy70.fee < egy96.fee && egy20.months > egy96.months && egy20.fee > egy96.fee,
    'era moves it: 1970 quicker/cheaper, 2020 slower/dearer than 1996');
  const small = permitQuoteFor({ floors: 1 }, 100000, { country: 'egy', year: 1996, builtArea: 50 });
  ok(small.exempt && small.fee === 0 && /60 m² or less/.test(small.exemptLine), 'small one-floor work is exempt');
  ok(!permitQuoteFor({ floors: 2 }, 100000, { country: 'egy', year: 1996, builtArea: 50 }).exempt,
    'two floors is not small work');
}
{
  const S = life(2026);
  const bought = purchaseLandPlot(S, 'land_nc_5th');
  ok(bought.ok, 'bought a normal empty plot: ' + bought.msg);
  const land = S.housing.lands[0];
  const spec = { ...towerSpec, catalogueYear: 2026, zoning: undefined };
  const q = landBuildQuote(S, land.id, { typeId: 'detached_villa', fresh: true, catalogueYear: 2026,
    floors: 2, coverage: 40, bedrooms: 3, bathrooms: 2, finishId: 'standard', contractorId: 'standard' });
  ok(q.permit && q.permit.fee > 0 && q.permit.months >= 3, `empty plot quotes a permit: fee ${q.permit.fee}, ${q.permit.months} months`);
  const villaSpec = { typeId: 'detached_villa', fresh: true, catalogueYear: 2026, floors: 2, coverage: 40,
    bedrooms: 3, bathrooms: 2, finishId: 'standard', contractorId: 'standard' };
  const blocked = startCustomConstructionOnLand(S, land.id, villaSpec, { requirePermit: true });
  ok(!blocked.ok && /Ask for the building permit first/.test(blocked.msg) && /months/.test(blocked.msg),
    'no building before the permit, numbers plain: ' + blocked.msg);
  const cash0 = S.money.cash;
  const applied = applyBuildingPermit(S, land.id, villaSpec);
  ok(applied.ok && land.permit.state === 'pending' && S.money.cash === cash0 - q.permit.fee,
    'permit asked for, fee is the quoted fee: ' + applied.msg);
  const again = applyBuildingPermit(S, land.id, villaSpec);
  ok(!again.ok && S.money.cash === cash0 - q.permit.fee, 'no double permit while waiting, nothing charged again');
  ok(!startCustomConstructionOnLand(S, land.id, villaSpec, { requirePermit: true }).ok,
    'still no building while waiting');
  for (let i = 0; i < 24 && land.permit.state === 'pending'; i++) tickMegaSystemsMonthly(S);
  ok(land.permit.state === 'granted', 'permit granted after the wait');
  const cash1 = S.money.cash;
  ok(!applyBuildingPermit(S, land.id, villaSpec).ok && S.money.cash === cash1,
    'no double permit after the grant, nothing charged');
  const started = startCustomConstructionOnLand(S, land.id, villaSpec, { requirePermit: true });
  ok(started.ok && land.neighbours?.neighbours.length === 2,
    'building starts with the permit, neighbours on the record: ' + started.msg.slice(0, 80));
  void spec;
}
{
  /* refusal with plain numbers, and build-without route */
  const S = life();
  const land = { id: 'land2', name: 'Plot in Nasr City (400 m²)', country: 'egy', city: 'Cairo',
    district: 'Nasr City', areaM2: 400, zoning: 'residential', nativeValue: 400000,
    valueInPlayerMoney: 400000, buildProject: null };
  S.housing.lands = [land];
  const bad = applyBuildingPermit(S, land.id, { typeId: 'residential_tower', fresh: true,
    catalogueYear: 1996, floors: 30, coverage: 85 });
  ok(!bad.ok && /Permit refused/.test(bad.msg) && /30/.test(bad.msg),
    'permit refused with the numbers in it: ' + bad.msg);
  const villaSpec = { typeId: 'detached_villa', fresh: true, catalogueYear: 1996, floors: 2, coverage: 40,
    bedrooms: 3, bathrooms: 2, finishId: 'standard', contractorId: 'standard' };
  const without = applyBuildingPermit(S, land.id, villaSpec, 'build_without');
  ok(without.ok && land.permit.state === 'without' && /fine can follow/.test(without.msg),
    'building with no permit is a named choice with its risk');
  ok(startCustomConstructionOnLand(S, land.id, villaSpec, { requirePermit: true }).ok,
    'the no-permit choice lets building start, fine risk on the record');
}
{
  /* small work exempt end to end */
  const S = life();
  const land = { id: 'land3', name: 'Small plot (200 m²)', country: 'egy', city: 'Cairo',
    district: 'Nasr City', areaM2: 200, zoning: 'resort_chalet', nativeValue: 100000,
    valueInPlayerMoney: 100000, buildProject: null };
  S.housing.lands = [land];
  const chalet = { typeId: 'chalet', fresh: true, catalogueYear: 1996, floors: 1, coverage: 25,
    bedrooms: 1, bathrooms: 1, finishId: 'standard', contractorId: 'standard' };
  const q = landBuildQuote(S, land.id, chalet);
  ok(q.builtArea <= 60 && q.permit.exempt, `small chalet ${q.builtArea} m² needs no permit`);
  ok(startCustomConstructionOnLand(S, land.id, chalet, { requirePermit: true }).ok
    && land.permit.state === 'exempt', 'small work starts at once, exempt on the record');
}

/* ---- screen: permit step, neighbours, co-owner buttons ---- */
{
  const S = life();
  const v = villa({ ownershipSharePct: 50, coOwners: [{ name: 'My brother', sharePct: 50, affection: 85 }] });
  S.housing.properties = [v];
  const land = { id: 'land4', name: 'Plot in Nasr City (400 m²)', country: 'egy', city: 'Cairo',
    district: 'Nasr City', areaM2: 400, zoning: null, nativeValue: 400000,
    valueInPlayerMoney: 400000, buildProject: null };
  S.housing.lands = [land];
  const html = renderRealEstateTabHtml(S, {}) + renderRealEstateTabHtml(S,
    { reSub: 'lands', propMarket: 'local', landSpec: { lid: land.id, spec: { ...towerSpec } } });
  ok(html.includes('Ask co-owners to sell') && html.includes('Buy their shares'),
    'screen offers asking and buying out co-owners');
  ok(html.includes('Building permit needed first') && html.includes('Ask for building permit'),
    'spec screen shows the permit step before building');
  ok(!html.includes('Start building: pay'), 'no start button before the permit');
  ok(/will hear noise and dust/.test(html) && html.includes('Work hours and neighbours'),
    'spec screen names the neighbours and the work-hours choice');
}

console.log('batch13 neighbours/co-owner/permit: all assertions passed');
