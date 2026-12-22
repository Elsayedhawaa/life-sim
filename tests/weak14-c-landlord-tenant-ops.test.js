/* Weak14-C landlord/tenant operations: notice to leave by country
   instead of an instant free ending, eviction needs grounds, holiday
   guests are not charged the management cut twice, a previous
   tenant's cheap fix is not charged to the next tenant, deposit
   records add up (arrears first on every route), repeat grants do
   not restart, era-gated court names, a country cap on rent rises
   with the deposit topped up, and a flat inside a building can be
   let from its own landlord card. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  openTenantSearch, signTenantCandidate, endTenancy, startEviction,
  tickLandlordMonth, landlordRentForMonth, rentNetOfManagement,
  holidayGuestsQuote, marketMonthlyRentNative, effectiveMonthlyRentLocal,
  setTenancyArrearsLocal, tenantArrearsLocal, settleDeposit,
  settleDepositOnSale, giveTenantTime, agreePaymentPlan, writeOffArrears,
  renewLease, findPropertyOrUnit, fixDamage, stopUnitLease
} from '../src/systems/propertyLandlord.js';
import { evictionLawFor, rentRaiseCapPct } from '../src/data/propertyLandlordData.js';
import { renderLandlordSectionHtml } from '../src/ui/propertyLandlord.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const life = (country = 'egy', year = 2026) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = 36; S.money.cash = 50000000;
  S.activeScene = null; S.sceneQueue = [];
  const v = { id: 'v1', name: 'Flat', shape: 'apartment', country, city: 'Cairo',
    areaM2: 100, bedrooms: 2, bathrooms: 1, rooms: 4, finishing: 'standard',
    nativeValue: 2000000, valueInPlayerMoney: 2000000, valueYear: year,
    conditionPct: 95, furnishedRooms: {}, upgrades: [], rentedOut: true,
    tenantMode: 'long_term', landlord: null };
  S.housing.properties = [v];
  S.housing.mode = 'rent'; S.housing.currentHomeId = 'elsewhere';
  return [S, v];
};
const sign = (S, v) => {
  assert.equal(openTenantSearch(S, v).ok, true);
  const r = signTenantCandidate(S, v, 0, { postNow: true });
  assert.equal(r.ok, true, r.msg);
  return r;
};
const nextMonth = (S) => { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } };

/* Ending a paying tenancy gives the country's notice; rent is due
   through it, the deposit settles when they actually leave, and a
   second tap does not restart the clock. */
{
  const [S, v] = life('jpn'); /* 6 months' notice in the model */
  sign(S, v);
  const dep = v.landlord.deposit.amountLocal;
  const cash0 = S.money.cash;
  const r = endTenancy(S, v, 'you ended the rental contract');
  assert.equal(r.ok, true, r.msg);
  assert.equal(r.notice, true);
  assert.equal(r.noticeMonths, 6, 'Japan notice period from the law table');
  assert.ok(v.landlord.tenant, 'the tenant is still there during notice');
  assert.equal(S.money.cash, cash0, 'no deposit moves on the day notice is given');
  const again = endTenancy(S, v, 'you ended the rental contract');
  assert.equal(again.ok, false);
  assert.equal(again.msg.includes('already has notice to leave'), true, again.msg);
  assert.equal(v.landlord.noticeToLeave.monthsLeft, 6, 'the clock did not restart');
  const rent = landlordRentForMonth(S, v);
  assert.ok(rent.amount > 0 || rent.late || tenantArrearsLocal(S, v, v.landlord.tenant) > 0,
    'rent is still due during notice');
  for (let i = 0; i < 6; i++) { nextMonth(S); tickLandlordMonth(S, v); }
  assert.equal(v.landlord.tenant, null, 'the tenant leaves when the notice runs out');
  assert.equal(v.landlord.deposit.held, false, 'the deposit settled on leaving');
  assert.ok(dep > 0);
  const html = renderLandlordSectionHtml(S);
  assert.equal(html.includes('Find a tenant now'), true, 'the empty flat can be let again');
}

/* Eviction needs grounds; a paying tenant cannot be forced out. */
{
  const [S, v] = life();
  sign(S, v);
  const cash0 = S.money.cash;
  const r = startEviction(S, 'v1');
  assert.equal(r.ok, false);
  assert.equal(r.msg,
    `${v.landlord.tenant.name} owes no rent and has a job, so there are no grounds to force them out of Flat. Give notice instead: 1 month here, rent still due until they go. Nothing was charged.`);
  assert.equal(S.money.cash, cash0, 'nothing was charged');
  setTenancyArrearsLocal(S, v, v.landlord.tenant, 5000);
  assert.equal(startEviction(S, 'v1').ok, true, 'arrears are grounds');
}

/* Holiday guests: the quoted net is the charge, no second cut. */
{
  const [S, v] = life();
  v.tenantMode = 'short_term';
  const q = holidayGuestsQuote(S, v, marketMonthlyRentNative(S, { ...v, tenantMode: 'long_term' }));
  const net = rentNetOfManagement(S, v);
  assert.equal(net.fee, 0, 'no management fee on top of the holiday quote');
  assert.equal(net.net, effectiveMonthlyRentLocal(S, v), 'the charge equals the quoted net');
  assert.ok(q.netNative > 0);
}

/* A previous tenant's cheap-fixed damage is not the next tenant's bill. */
{
  const [S, v] = life();
  sign(S, v);
  v.landlord.damage.push({ id: 'd2', key: 'window', label: 'Broken window', costLocal: 8000,
    condHit: 2, tenantCaused: true, status: 'open', year: 2026, month: 6 });
  assert.equal(fixDamage(S, 'v1', 'd2', 'cheap').ok, true);
  v.landlord.lease.monthsLeft = 0;
  assert.equal(endTenancy(S, v, 'left').ok, true);
  const d2 = v.landlord.damage.find(d => d.id === 'd2');
  assert.equal(d2.tenantCaused, false, 'the old tenant\'s window is marked as theirs');
  assert.equal(d2.previousTenantDamage, true);
  sign(S, v);
  d2.status = 'open'; /* the cheap fix fails under the new tenant */
  v.landlord.lease.monthsLeft = 0;
  const end = endTenancy(S, v, 'left');
  assert.deepEqual(end.deductions, [], 'the new tenant is not charged for it');
}

/* Deposit records add up: arrears first, then damage, kept + returned
   is the whole deposit, on the leaving route and the sale route. */
{
  const [S, v] = life();
  sign(S, v);
  const dep = v.landlord.deposit.amountLocal;
  setTenancyArrearsLocal(S, v, v.landlord.tenant, 5000);
  v.landlord.damage.push({ id: 'd1', key: 'wall', label: 'Wall', costLocal: 3000,
    condHit: 4, tenantCaused: true, status: 'open', year: 2026, month: 6 });
  v.landlord.lease.monthsLeft = 0;
  const end = endTenancy(S, v, 'left');
  assert.equal(end.msg.includes('The deposit covered 5,000 EGP of the 5,000 EGP rent owed'), true, end.msg);
  assert.equal(settleDeposit(S, 'v1', 'keep').ok, true);
  assert.equal(v.landlord.deposit.keptLocal + v.landlord.deposit.returnedLocal, dep,
    'kept (arrears + damage) plus returned is the whole deposit');
  assert.equal(v.landlord.deposit.keptLocal, 8000);
}
{
  const [S, v] = life();
  sign(S, v);
  const dep = v.landlord.deposit.amountLocal;
  setTenancyArrearsLocal(S, v, v.landlord.tenant, 6000);
  v.landlord.damage.push({ id: 'd1', key: 'wall', label: 'Wall', costLocal: 2000,
    condHit: 4, tenantCaused: true, status: 'open', year: 2026, month: 6 });
  const r = settleDepositOnSale(S, v, 'sold');
  assert.equal(r.kept, 8000, 'sale route takes arrears first, then damage');
  assert.equal(r.kept + r.returned, dep);
  assert.equal(tenantArrearsLocal(S, v, v.landlord.tenant), 0, 'the arrears were paid from the deposit');
}

/* Repeat grants do not restart; writing off nothing ends nothing. */
{
  const [S, v] = life();
  sign(S, v);
  const t = v.landlord.tenant;
  assert.equal(writeOffArrears(S, 'v1').ok, false, 'no arrears, nothing to write off');
  assert.ok(v.landlord.tenant, 'the tenant was not sent away for nothing');
  t.jobLost = true;
  assert.equal(giveTenantTime(S, 'v1').ok, true);
  const rel = t.relationship;
  const again = giveTenantTime(S, 'v1');
  assert.equal(again.ok, false);
  assert.equal(again.msg.includes('already has time to find work'), true, again.msg);
  assert.equal(t.relationship, rel, 'no goodwill farmed from the second tap');
  setTenancyArrearsLocal(S, v, t, 9000);
  assert.equal(agreePaymentPlan(S, 'v1').ok, true);
  assert.equal(agreePaymentPlan(S, 'v1').ok, false, 'a plan already agreed is not agreed again');
}

/* Era-gated venues: no Ejar in 1970, no deposit scheme in 1970. */
{
  assert.equal(evictionLawFor('sau', 1970).court, 'the general court');
  assert.equal(evictionLawFor('sau', 2026).court, 'the Rental Disputes Committee (Ejar)');
  assert.equal(evictionLawFor('uae', 1990).court, 'the Rent Committee');
  assert.equal(evictionLawFor('gbr', 1970).depositNote.includes('no deposit-protection scheme yet'), true);
  assert.equal(evictionLawFor('fra', 2026).court, 'the local court (tribunal judiciaire)');
}

/* A rent rise over the country cap is refused; an agreed rise tops
   the deposit up to the same months at the new rent. */
{
  const [S, v] = life('fra');
  sign(S, v);
  v.landlord.lease.monthsLeft = 0; v.landlord.lease.renewalOffered = true;
  const cap = rentRaiseCapPct('fra');
  const over = renewLease(S, 'v1', 'raise', cap + 5);
  assert.equal(over.ok, false);
  assert.equal(over.msg.includes(`capped at ${cap}%`), true, over.msg);
}
{
  const [S, v] = life();
  sign(S, v);
  /* a tenant who can carry a rise, and will take it */
  S.people[v.landlord.tenant.personId].career.monthlyIncomeNative = 900000;
  v.landlord.tenant.relationship = 100;
  v.landlord.lease.monthsLeft = 0; v.landlord.lease.renewalOffered = true;
  const dep0 = v.landlord.deposit.amountLocal;
  const rent0 = effectiveMonthlyRentLocal(S, v);
  let r = renewLease(S, 'v1', 'raise', 5);
  if (r.outcome === 'negotiated' || r.outcome === 'accepted') {
    const rent1 = effectiveMonthlyRentLocal(S, v);
    assert.ok(rent1 > rent0, 'the rent rose');
    assert.equal(v.landlord.deposit.amountLocal, v.landlord.deposit.months * rent1,
      'the deposit was topped up to the same months at the new rent');
    assert.ok(v.landlord.deposit.topUpLocal > 0);
    assert.ok(dep0 < v.landlord.deposit.amountLocal);
  } else {
    assert.equal(r.outcome, 'left', 'the tenant may refuse and leave: ' + JSON.stringify(r));
  }
}

/* A worn-out tenancy does not renew because the button was tapped. */
{
  const [S, v] = life();
  sign(S, v);
  v.landlord.tenant.relationship = 10;
  v.landlord.lease.monthsLeft = 0; v.landlord.lease.renewalOffered = true;
  const r = renewLease(S, 'v1', 'same');
  assert.equal(r.outcome, 'left');
  assert.equal(v.landlord.tenant, null);
}

/* A flat inside a building: the landlord card's buttons resolve the
   unit, candidates quote the deposit and the net, and stopping the
   lease gives notice instead of emptying the flat the same day. */
{
  const [S, v] = life();
  const unit = { ...v, id: 'u1', name: 'Flat 1, Building', unitLabel: 'Flat 1',
    isUnit: true, kind: 'flat', landlord: null };
  const b = { id: 'b1', name: 'Building', shape: 'apartment_building', country: 'egy',
    city: 'Cairo', areaM2: 400, valueInPlayerMoney: 8000000, nativeValue: 8000000,
    conditionPct: 95, units: [unit], rentedOut: false };
  S.housing.properties = [b];
  assert.equal(findPropertyOrUnit(S, 'u1'), unit, 'the unit lookup the buttons use');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.equal(main.includes("openTenantSearch(S, findPropertyOrUnit(S, btn.dataset.id))"), true,
    'Find a tenant resolves units, not only top-level properties');
  assert.equal(main.includes("signTenantCandidate(S, findPropertyOrUnit(S, btn.dataset.id)"), true,
    'Sign resolves units too');
  assert.equal(openTenantSearch(S, unit).ok, true);
  const html = renderLandlordSectionHtml(S);
  assert.equal(html.includes('signing takes a deposit of'), true, 'candidates quote the deposit');
  assert.equal(html.includes('after the'), true, 'candidates quote the agent fee and net');
  assert.equal(signTenantCandidate(S, unit, 0, { postNow: true }).ok, true);
  const stop = stopUnitLease(S, 'u1');
  assert.equal(stop.notice, true, 'stopping a let flat gives notice first');
  assert.equal(unit.rentedOut, true, 'the flat stays let during notice');
  assert.ok(unit.landlord.tenant, 'the tenant is still there during notice');
  nextMonth(S); tickLandlordMonth(S, unit); /* Egypt: 1 month */
  assert.equal(unit.landlord.tenant, null, 'the tenant leaves when notice runs out');
  assert.equal(unit.rentedOut, false, 'and only then comes off the market');
}

console.log('weak14-c landlord/tenant operations: all assertions passed');
