// There was no business a salaried player could open: the cheapest entry in the catalogue is
// 12,000 USD 2026, which is 669,960 EGP in Egypt, against a credit ceiling of 18x the rent
// basket (198,000). The shelf offered four things he could not buy.
// Pins: one owner-operated counter row below every other entry; it seeds no staff because the
// bottom rung is you; it is the first listing on every shelf; it stands in a kiosk, not a shop
// floor; and it clears money in the player's own city rather than only in the cheapest one.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { BUSINESS_TYPES } from '../src/data/institutions.js';
import { V1_BUSINESS_TYPES, EXTRA_BUSINESSES } from '../src/data/megaCareerEduMedical.js';
import { listBusinessesForSale, makeForSaleListing, buyBusiness } from '../src/systems/businessAcquisitions.js';
import { unitFamiliesFor } from '../src/systems/businessPremises.js';
import { isOwnerOperated as ownerOperatedRow } from '../src/systems/businessStaff.js';
import { launchSmallBusiness } from '../src/systems/careerEducationEngine.js';

const mk = (country = 'egy', city) => {
  const s = createNewLifeState({ country, seed: 11, birthYear: 1998, gender: 'm' });
  ensureExtendedState(s); s.year = 2026; s.player.age = 28;
  return s;
};

// 1. The row exists, is owner-operated, and sits below every other priced entry.
{
  const row = BUSINESS_TYPES.find(b => b.id === 'repair_counter');
  assert.ok(row, 'the counter is in the catalogue');
  assert.equal(row.ownerOperated, true, 'the row itself says the owner works it');
  const others = [...BUSINESS_TYPES, ...(EXTRA_BUSINESSES || []), ...(V1_BUSINESS_TYPES || [])]
    .filter(b => b.id !== 'repair_counter' && Number(b.capitalUsd2026 || 0) > 0);
  const cheapestOther = Math.min(...others.map(b => Number(b.capitalUsd2026)));
  assert.ok(Number(row.capitalUsd2026) < cheapestOther, `the counter (${row.capitalUsd2026}) is below the cheapest other entry (${cheapestOther})`);
  assert.equal(ownerOperatedRow('repair_counter'), true, 'the engine reads the row property');
  assert.equal(ownerOperatedRow('cafe'), false, 'the other rows keep their team');
}

// 2. It stands in a kiosk, and the kiosk is a third of the shop floor.
{
  const fams = unitFamiliesFor('repair_counter').map(f => f.id);
  assert.deepEqual(fams, ['kiosk'], 'the counter rents a kiosk and nothing bigger');
  const sizes = unitFamiliesFor('repair_counter')[0].sizes;
  assert.equal(sizes[0].areaM2, 15, 'fifteen square metres, a third of the 45 square metre small shop');
}

// 3. Egypt: it clears money in the player's own city, not only in the cheapest one.
{
  for (const [city, minClear] of [['Cairo', 10000], ['Alexandria', 20000], ['New Cairo', 10000], ['Sheikh Zayed', 15000]]) {
    const s = mk('egy');
    const listing = makeForSaleListing(s, { typeId: 'repair_counter', city });
    assert.ok(listing, `a counter is listed in ${city}`);
    assert.equal(listing.premises.label, 'Kiosk counter', `the counter stands in a kiosk in ${city}`);
    const rent = Number(listing.premises.monthlyRentLocal) || 0;
    const clear = listing.monthlyRev - listing.monthlyCost - rent;
    assert.ok(clear > minClear, `${city}: clears ${Math.round(clear)} a month after rent, wanted over ${minClear}`);
    assert.equal((listing.staff || []).length, 0, `${city}: nobody is on the payroll but the player`);
  }
}

// 4. Every shelf carries it first, and it is the cheapest thing on that shelf.
{
  for (const country of ['egy', 'gbr', 'usa', 'ind']) {
    const s = mk(country);
    const shelf = listBusinessesForSale(s);
    assert.equal(shelf.length, 4, `${country}: four listings`);
    assert.equal(shelf[0].typeId, 'repair_counter', `${country}: the counter is the first thing offered`);
    const asks = shelf.map(l => Number(l.ask) || 0);
    assert.equal(Math.min(...asks), Number(shelf[0].ask), `${country}: and the cheapest`);
  }
}

// 5. Buying it puts a working, staffless counter in his hands and takes the ask, not a guess.
{
  const s = mk('egy');
  s.money.cash = 500000;
  const listing = listBusinessesForSale(s)[0];
  const before = s.money.cash;
  const r = buyBusiness(s, listing.id);
  assert.equal(r.ok, true, 'the counter can be bought: ' + (r.msg || ''));
  const biz = (s.career.businesses || []).find(b => b.typeId === 'repair_counter');
  assert.ok(biz, 'the business exists after the purchase');
  assert.equal((biz.staff || []).length, 0, 'the player is the counter');
  assert.ok(s.money.cash < before, 'the ask was paid');
  assert.equal(biz.premises.label, 'Kiosk counter', 'and it trades from the kiosk');
}
console.log('the bottom rung is openable: a kiosk counter that clears money in his own city.');

// 6. He can also open one himself, from nothing: it sizes to the kiosk, hires nobody, and bills the ruled month.
{
  for (const country of ['egy', 'gbr', 'usa', 'ind', 'jpn']) {
    const s = mk(country);
    s.money.cash = 200000000;
    const r = launchSmallBusiness(s, 'repair_counter', '', { mode: 'full_time', runBy: 'self' });
    assert.equal(r.ok, true, `${country}: an owner-operated counter launches: ` + (r.msg || ''));
    const biz = (s.career.businesses || []).slice(-1)[0];
    assert.equal(biz.typeId, 'repair_counter', `${country}: it is the counter`);
    assert.ok(String(biz.premises.label).startsWith('Kiosk counter'), `${country}: in the kiosk, its smallest format (got ${biz.premises.label})`);
    assert.equal((biz.staff || []).length, 0, `${country}: and it hires nobody, the player is the counter`);
  }
  const s = mk('egy');
  s.money.cash = 200000000;
  const r = launchSmallBusiness(s, 'repair_counter', '', { mode: 'full_time', runBy: 'self' });
  assert.equal(r.ok, true, 'Cairo launches');
  const biz = (s.career.businesses || []).slice(-1)[0];
  assert.equal(Math.round(biz.monthlyRev), 83745, 'the ruled month: 83,745 a month in Cairo');
}
console.log('the counter opens from nothing too: a kiosk, no payroll, the ruled month.');
