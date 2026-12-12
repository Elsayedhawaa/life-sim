/* Batch13 slice A: building insurance + property tax charged monthly.
   Owner pays (lived in, tenanted or empty), per home/unit, never twice;
   cover is chosen per home; claims pay on a proper repair; sold or
   pulled-down homes stop; old saves migrate from the flat home policy. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { propertyChargesForMonth, setPropertyInsurance, insuranceClaimFor,
  fixDamage, normalizeLandlordState, ensureBuildingUnits } from '../src/systems/propertyLandlord.js';
import { demolishOwnedProperty } from '../src/systems/completeLifeSystems.js';
import { computeMonthlyStatement, renderMonthlyCashflowSlipHtml } from '../src/ui/documents.js';
import { renderLandlordSectionHtml } from '../src/ui/propertyLandlord.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life(country = 'usa', year = 2026) {
  const S = createNewLifeState({ country, birthYear: year - 40, seed: 5, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 3; S.pacing = 'monthly'; S.player.age = 40; S.age = 40;
  S.money.cash = 500000; S.activeScene = null;
  return S;
}
function home(id, over = {}) {
  return { id, name: `Home ${id}`, shape: 'apartment', country: 'usa', city: 'Austin',
    areaM2: 120, rooms: 3, finishing: 'standard', nativeValue: 400000,
    valueInPlayerMoney: 400000, valueYear: 2026, conditionPct: 90,
    canLive: true, rentedOut: false, landlord: null, salePending: null, ...over };
}
const taxLines = S => S.ledger.filter(e => /Property tax on homes/.test(e.label || ''));
const insLines = S => S.ledger.filter(e => /Insurance on homes/.test(e.label || ''));

/* 1. owner-occupied: tax + chosen premium, once a month, on ledger,
      summary and statement; second settle same month does not re-charge */
{
  const S = life();
  const p = home('h1');
  S.housing.properties = [p];
  S.housing.mode = 'owned'; S.housing.currentHomeId = 'h1';
  ok(setPropertyInsurance(S, 'h1', 'basic').ok, 'choose basic cover');
  const q = propertyChargesForMonth(S, p);
  ok(q.taxLocal > 0 && q.premiumLocal > 0, `quote tax ${q.taxLocal}/mo premium ${q.premiumLocal}/mo`);
  settleHouseholdMonth(S);
  ok(taxLines(S).length === 1 && Math.abs(taxLines(S)[0].delta) === q.taxLocal, 'tax charged once, quoted figure');
  ok(insLines(S).length === 1 && Math.abs(insLines(S)[0].delta) === q.premiumLocal, 'premium charged once, quoted figure');
  ok(S.money.lastMonthSummary.propTax === q.taxLocal && S.money.lastMonthSummary.propIns === q.premiumLocal,
    'summary buckets carry both');
  const st = computeMonthlyStatement(S);
  ok(st.propTax === q.taxLocal && st.propIns === q.premiumLocal, 'statement carries both rows');
  const slip = renderMonthlyCashflowSlipHtml(S);
  ok(slip.includes('Property tax on homes you own (estimate)') && slip.includes('Insurance on homes you own'),
    'slip prints both rows, tax labelled estimate');
  settleHouseholdMonth(S); /* same month again: guard, no double charge */
  ok(taxLines(S).length === 1 && insLines(S).length === 1, 'same month settled twice charges once');
  S.month = 4; settleHouseholdMonth(S);
  ok(taxLines(S).length === 2 && insLines(S).length === 2, 'next month charges again');
  const html = renderLandlordSectionHtml(S);
  ok(html.includes('Tax and insurance on homes you own') && html.includes('data-action="prop-insurance"')
    && html.includes('Basic cover'), 'property screen shows tax, cover and choice buttons');
}

/* 2. no cover: tax still owed, no premium; Gulf home: no yearly tax */
{
  const S = life();
  S.housing.properties = [home('h2')];
  settleHouseholdMonth(S);
  ok(taxLines(S).length === 1 && insLines(S).length === 0, 'no cover chosen: tax only');
  const G = life('uae');
  const gp = home('g1', { country: 'uae', city: 'Dubai' });
  G.housing.properties = [gp];
  ok(propertyChargesForMonth(G, gp).taxLocal === 0, 'UAE home: no yearly property tax');
  setPropertyInsurance(G, 'g1', 'full');
  settleHouseholdMonth(G);
  ok(taxLines(G).length === 0 && insLines(G).length === 1, 'UAE: premium charged, tax not invented');
}

/* 3. tenanted home: owner pays, premium higher than lived-in */
{
  const S = life();
  const p = home('h3', { rentedOut: true });
  S.housing.properties = [p];
  setPropertyInsurance(S, 'h3', 'basic');
  const tenanted = propertyChargesForMonth(S, p).premiumLocal;
  p.rentedOut = false;
  const livedIn = propertyChargesForMonth(S, p).premiumLocal;
  ok(tenanted > livedIn, `tenanted premium ${tenanted} > lived-in ${livedIn}`);
  p.rentedOut = true;
  settleHouseholdMonth(S);
  ok(insLines(S).length === 1 && taxLines(S).length === 1, 'tenant in place: owner still charged both');
}

/* 4. building: per unit, not building + units */
{
  const S = life('egy', 2026);
  const b = { id: 'b1', name: 'My building', shape: 'apartment', country: 'egy', city: 'Cairo',
    areaM2: 960, footprintM2: 240, plotM2: 400, floors: 4, bedrooms: 3, bathrooms: 2,
    finishing: 'standard', nativeValue: 12000000, valueInPlayerMoney: 12000000, valueYear: 2026,
    conditionPct: 96, canLive: true, rentedOut: false, landlord: null, salePending: null,
    spec: { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, bedrooms: 3,
      bathrooms: 2, shops: 2, shopFrontage: 5, shopDepth: 9 }, shops: 2 };
  S.housing.properties = [b];
  ensureBuildingUnits(S, b);
  const perUnit = b.units.reduce((n, u) => n + propertyChargesForMonth(S, u).taxLocal, 0);
  settleHouseholdMonth(S);
  ok(S.money.lastMonthSummary.propTax === perUnit && perUnit > 0,
    `building tax is the sum of its ${b.units.length} units (${perUnit}), no extra building charge`);
}

/* 5. claim: proper fix pays share back; tenant damage and cheap fix do not */
{
  const S = life();
  const p = home('h5', { rentedOut: true });
  S.housing.properties = [p];
  setPropertyInsurance(S, 'h5', 'full');
  settleHouseholdMonth(S); /* premium paid */
  const L = normalizeLandlordState(S, p);
  L.tenant = { personId: 'x', name: 'Tenant One', jobTitle: 'Teacher', employer: 'School',
    reliability: 80, relationship: 60, monthsHere: 3, lateMonths: 0, arrearsLocal: 0 };
  const dmg = { id: 'd1', key: 'plumbing', label: 'Burst pipe / plumbing leak', costLocal: 4800,
    condHit: 5, tenantCaused: false, status: 'open', year: S.year, month: S.month };
  L.damage.push(dmg);
  const claim = insuranceClaimFor(S, p, dmg);
  ok(claim > 0 && claim < dmg.costLocal, `full cover pays ${claim} of ${dmg.costLocal}, never more than the bill`);
  const cash0 = S.money.cash;
  const r = fixDamage(S, 'h5', 'd1', 'full');
  ok(r.ok && S.money.cash === cash0 - dmg.costLocal + claim, 'fix charges bill, insurer pays share back');
  ok(p.insurance.claims.length === 1 && p.insurance.claims[0].paidLocal === claim, 'claim on the home record');
  const tenantDmg = { ...dmg, id: 'd2', tenantCaused: true, status: 'open' };
  ok(insuranceClaimFor(S, p, tenantDmg) === 0, 'tenant-caused damage: deposit pays, not insurance');
  /* cover bought after the damage does not pay for it */
  const S2 = life();
  const p2 = home('h5b', { rentedOut: true });
  S2.housing.properties = [p2];
  const old = { ...dmg, year: 2026, month: 1 };
  S2.month = 3; setPropertyInsurance(S2, 'h5b', 'full');
  ok(insuranceClaimFor(S2, p2, old) === 0, 'no buying cover after the break');
}

/* 6. lapse: premium the month cannot cover is not charged, told once */
{
  const S = life();
  const p = home('h6');
  S.housing.properties = [p];
  setPropertyInsurance(S, 'h6', 'full');
  S.money.cash = 10; S.money.savings = 0;
  settleHouseholdMonth(S);
  ok(insLines(S).length === 0 && p.insurance.lapsed, 'cannot pay: premium lapses, not charged');
  ok(S.journal.some(j => /cover has lapsed/.test(j.text || '')), 'lapse told in journal');
  ok(taxLines(S).length === 1, 'tax still owed in a broke month');
}

/* 7. old save: flat home policy becomes basic cover, flat charge stops */
{
  const S = life();
  S.insurance.home = true;
  const p = home('h7'); /* no insurance record: old save */
  S.housing.properties = [p];
  settleHouseholdMonth(S);
  ok(p.insurance.cover === 'basic', 'old flat policy migrated to basic cover on the home');
  ok(insLines(S).length === 1, 'premium charged per home');
  ok(S.journal.some(j => /old home insurance is now basic cover/.test(j.text || '')), 'migration told once');
  const living = S.money.lastMonthSummary.living;
  S.month = 4; settleHouseholdMonth(S);
  ok(insLines(S).length === 2
    && S.journal.filter(j => /old home insurance/.test(j.text || '')).length === 1,
    'second month: still per home, migration not repeated');
  ok(Number.isFinite(living), 'living bucket still settles (flat home line no longer inside it)');
}

/* 8. sold / pulled down: charges stop */
{
  const S = life();
  S.housing.properties = [home('h8')];
  setPropertyInsurance(S, 'h8', 'basic');
  settleHouseholdMonth(S);
  S.housing.properties = []; /* sold: record leaves the list */
  S.month = 4; settleHouseholdMonth(S);
  ok(taxLines(S).length === 1 && insLines(S).length === 1, 'sold home: no further tax or premium');

  const V = life('egy', 2026);
  const villa = { id: 'v1', name: 'My villa', shape: 'villa', country: 'egy', city: 'Cairo',
    areaM2: 320, indoorM2: 320, footprintM2: 160, plotM2: 400, floors: 2, bedrooms: 4,
    bathrooms: 3, finishing: 'standard', nativeValue: 8000000, valueInPlayerMoney: 8000000,
    valueYear: 2026, conditionPct: 80, canLive: true, rentedOut: false, landlord: null, salePending: null };
  V.housing.properties = [villa];
  V.housing.mode = 'owned'; V.housing.currentHomeId = 'v1';
  setPropertyInsurance(V, 'v1', 'basic');
  settleHouseholdMonth(V);
  ok(taxLines(V).length === 1 && insLines(V).length === 1, 'villa charged while it stands');
  const done = demolishOwnedProperty(V, 'v1', { settleTenants: true, payLoan: true });
  ok(done.ok && V.housing.properties.length === 0, 'villa pulled down: ' + done.msg);
  V.month = 4; settleHouseholdMonth(V);
  ok(taxLines(V).length === 1 && insLines(V).length === 1, 'pulled-down home: charges stop, plot alone not taxed');
}

/* 9. rural cabin: its own block only, no second tax/insurance */
{
  const S = life();
  S.housing.properties = [{ id: 'cab', ruralCabin: true, name: 'Cabin', country: 'usa',
    nativeValue: 100000, valueInPlayerMoney: 100000, annualTaxNative: 1200,
    annualInsuranceNative: 600, maintenanceRate: 0.03, conditionPct: 90, landlord: null }];
  settleHouseholdMonth(S);
  ok(taxLines(S).length === 0 && insLines(S).length === 0, 'cabin keeps its own block, charged once there');
}

console.log('batch13-insurance-tax: all ok');
