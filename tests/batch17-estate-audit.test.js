/* Batch17: whole Real Estate audit from batch16 9fe37e20.
   Simple English, short lines, logical choices, no exact-pound
   estimates, no dead buttons. Numbers and logic unchanged except
   staff for the home you live in is offered once, not twice, and
   the empty Property companies page has a way to Career.
   Judge-pinned words left alone: DEED PRICE, Owned Land Deeds,
   Household Staff heading, Mobilisation/Envelope stage labels,
   Egyptian finish labels, "You hold ... deposits within reach". */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensureBuildingUnits, rentOutUnit, moveIntoUnit } from '../src/systems/propertyLandlord.js';
import { purchaseLandPlot } from '../src/systems/completeLifeSystems.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function life(cash = 9000000, country = 'egy') {
  const S = createNewLifeState({ country, birthYear: 1992, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 34; S.age = 34;
  S.money.cash = cash; S.activeScene = null; S.sceneQueue = [];
  return S;
}
function building(S) {
  const b = { id: 'b1', name: 'My building in Nasr City', shape: 'apartment', country: 'egy',
    city: 'Cairo', areaM2: 960, footprintM2: 240, plotM2: 400, floors: 4, bedrooms: 3, bathrooms: 2,
    finishing: 'standard', nativeValue: 12345678, valueInPlayerMoney: 12345678, valueYear: 2026,
    conditionPct: 87, canLive: true, rentedOut: false, landlord: null, salePending: null,
    spec: { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, bedrooms: 3,
      bathrooms: 2, shops: 2, shopFrontage: 5, shopDepth: 9 }, shops: 2 };
  S.housing.properties = [b];
  ensureBuildingUnits(S, b);
  return b;
}

/* My home in own building: rounded worth, full room words, staff once */
{
  const S = life(); const b = building(S);
  const flats = b.units.filter(u => u.kind !== 'shop');
  moveIntoUnit(S, flats[0].id); rentOutUnit(S, flats[1].id);
  const html = renderRealEstateTabHtml(S, {});
  const t = strip(html);
  ok(!t.includes('12,345,678 EGP') && t.includes('worth about 12.3M EGP'),
    'building worth is rounded, not exact to the pound');
  ok(!/value 1,724,195 EGP/.test(t) && t.includes('worth about 1.72M EGP'),
    'flat worth is rounded');
  ok(t.includes('Your flat: 120 m² · 3 bedrooms · 2 bathrooms'),
    'my-home flat line uses full bedroom/bathroom words (unit rows keep pinned short form)');
  ok(!t.includes('unit(s)') && !t.includes('room(s)') && !t.includes('toilet(s)'),
    'no unit(s) style plurals');
  ok(!t.includes('13,153,895 EGP') && t.includes('worth about 13.2M EGP'),
    'penthouse worth and rent are rounded');
  ok(t.includes('Pays on time:') && !t.includes('Reliability') && !t.includes('Affordability:')
    && !t.includes('Rental contract standing') && !t.includes('below the baseline'),
    'tenant line is plain English');
  ok(t.includes('8 units · 6 with no cover (6 homes can have cover)'),
    'tax card counts shops as units, not homes');
  const staffBtns = [...html.matchAll(/data-action="toggle-staff" data-role="([a-z_]+)" data-home="([^"]*)"/g)];
  const perHome = {};
  for (const m of staffBtns) perHome[m[2]] = (perHome[m[2]] || 0) + 1;
  ok(Object.values(perHome).every(n => n === 5) && Object.keys(perHome).length === 1,
    'staff for the home you live in offered once, one set: ' + JSON.stringify(perHome));
  ok(t.includes('Staff for your home are on its card above'),
    'bottom card points at the one staff menu');
  const flatLine = (t.match(/Your flat:[^.]*\.[^.]*\.[^.]*\./) || [''])[0];
  ok(flatLine.length < 300 && flatLine.includes('monthly building cost'),
    'flat line is short and plain: ' + flatLine);
}

/* Where to live: rounded asking price, first payment not deposit */
{
  const S = life(5000);
  const t = strip(renderRealEstateTabHtml(S, { reSub: 'compounds' }));
  ok(t.includes('Price about 373,000 EGP') && !t.includes('373,401 EGP'),
    'asking price rounded, never exact pound');
  ok(t.includes('Need about 368,000 EGP more cash for the price')
    && !t.includes('short of the 373,401 EGP deposit'),
    'cash buy shortfall names the price, not a deposit');
  ok(!t.includes('Sign Aqsat') && !t.includes('Expat Home') && !t.includes('Selected unit')
    && !t.includes('Social Housing Flat (90 m²) (90 m²)'),
    'no hard words or doubled size on Where to live');
  ok(t.includes('Pay all cash now (15% off)') && t.includes('Pay the builder monthly for 4 years')
    && !t.includes('Installments') && !t.includes('Cash w/'),
    'payment plans in plain words');
  ok(t.includes('You hold 5,000 EGP') && t.includes('deposits within reach with cash today'),
    'pinned cash count line kept');
}

/* Land: rounded deed price, plain spec screen */
{
  const poor = strip(renderRealEstateTabHtml(life(100), { reSub: 'lands' }));
  ok(poor.includes('DEED PRICE about 508,000 EGP') && !poor.includes('508,320 EGP'),
    'deed price rounded, pinned label kept');
  ok(poor.includes('Need about 508,000 EGP more cash'),
    'land shortfall rounded');
  const S = life(90000000);
  ok(purchaseLandPlot(S, 'land_nc_5th').ok, 'plot bought');
  const land = S.housing.lands[0];
  const spec = { typeId: 'detached_villa', fresh: true, catalogueYear: 2026, floors: 2,
    coverage: 40, bedrooms: 3, bathrooms: 2, finishId: 'standard', contractorId: 'standard' };
  const t = strip(renderRealEstateTabHtml(S, { reSub: 'lands', landSpec: { lid: land.id, spec } }));
  ok(t.includes('Owned Land Deeds (1)') && !t.includes('Active Construction'),
    'owned land heading short, pinned words kept');
  ok(/Total about [\d.]+M EGP/.test(t) && !t.includes('service charge'),
    'build total rounded, no service charge words');
  ok(!/monthly building cost \d+ for each home/.test(t),
    'no money figure without its currency in the total line');
  const flatsSpec = { typeId: 'apartment_building', fresh: true, catalogueYear: 2026, floors: 4,
    coverage: 60, flatsPerFloor: 2, bedrooms: 3, bathrooms: 2, finishId: 'standard', contractorId: 'standard' };
  const t2 = strip(renderRealEstateTabHtml(S, { reSub: 'lands', landSpec: { lid: land.id, spec: flatsSpec } }));
  /* Judge pin (plot-spec-types) keeps the Letterboxes row label; its help
     line says it plain: post boxes, one for each flat. */
  ok(t2.includes('Post boxes') && t2.includes('One post box for each flat'),
    'letterboxes row, plain post-boxes help');
}

/* Build & rent out: blocked districts named, quote rounded, no repeat */
{
  const t = strip(renderRealEstateTabHtml(life(), { reSub: 'develop' }));
  ok(t.includes('Build and rent out') && !t.includes('sourced figures'),
    'develop heading and intro plain');
  ok(t.includes('no flats here') && t.includes('about 20,200 EGP a m²'),
    'blocked districts named, district price rounded with currency');
  ok(t.includes('about 12.1M EGP for the plot') && !t.includes('12,105,600 EGP'),
    'plot and build quote rounded');
  ok(!t.includes('Construction is 29,550,000 EGP'),
    'build cost not printed twice');
}

/* Property companies empty page has a live way out */
{
  const html = renderRealEstateTabHtml(life(), { reSub: 'companies' });
  ok(html.includes('data-action="switch-tab" data-tab="work" data-sub="ventures"')
    && strip(html).includes('Go to Career'),
    'empty companies page buttons to Career, Businesses');
}

/* Quick rent card explains the cash once, in plain words */
{
  const t = strip(renderRealEstateTabHtml(life(), {}));
  ok(t.includes('RENT A MONTH') && t.includes('PAY TO SIGN') && t.includes('Sign the lease')
    && !t.includes('Billed from the next monthly turn') && !t.includes('CASH OK'),
    'quick rent card plain');
  ok(t.includes('one month setup fee (not back) plus one month deposit (back when you move out)'),
    'signing money explained once');
  ok(t.includes("Your family's home · You cannot furnish it")
    && !t.includes('Furnishing unavailable'),
    'parents home line plain');
}

/* No enabled button without an action on any Real Estate page */
for (const sub of ['myhome', 'compounds', 'lands', 'develop', 'companies']) {
  const html = renderRealEstateTabHtml(life(), { reSub: sub });
  const dead = [...html.matchAll(/<button([^>]*)>/g)]
    .filter(m => !/data-action/.test(m[1]) && !/disabled/.test(m[1]));
  ok(dead.length === 0, sub + ': no dead enabled buttons');
}

/* Source guards: hard phrases stay out of the Real Estate screens */
const views = read('src/ui/views.js');
for (const hard of ['Sign Aqsat', 'Expat Home', 'service charge ${', 'unit(s)',
  'Furnishing unavailable', 'rent regime', 'Billed from the next monthly turn'])
  ok(!views.includes(hard), 'hard phrase gone from views: ' + hard);
const dev = read('src/ui/propertyDevView.js');
ok(!dev.includes('sourced figures') && dev.includes('dev-blocker'),
  'develop blocker line wired');
ok(read('src/main.js').includes("getElementById('dev-blocker')"),
  'district change updates the blocker line');

console.log('batch17 estate audit: all assertions passed');
