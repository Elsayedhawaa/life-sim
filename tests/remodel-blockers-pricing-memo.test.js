// Blockers D - THE PRICING MEMO NEVER SERVES A STALE PRICE, AND EGYPT RETAIL CAN OPEN.
// The launch card asked the same pricing question dozens of times (evaluateBusinessLaunch built three
// preview shops per call, and every district quote asked it once per street), so one card took ~5 s and
// the Start list ~12 s. Pricing is now memoised on the whole serialised state plus every argument, so
// these checks price a state, change it, and require the second answer to equal the answer a fresh
// state in the changed shape gives on its first pricing - never the first answer warmed over.
// Egypt retail is the other half: its crew asks four heads, the 45 m2 shop ceiling holds three, and the
// household-goods floors the data names for the trade were excluded from the footfall pool, so the press
// refused it in Egypt alone ("no unit can hold it") while the card's unit list offered floors that do.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { evaluateBusinessLaunch, findVentureRow } from '../src/systems/businessEngine.js';
import { launchDistrictQuote, launchUnitFor } from '../src/systems/businessPremises.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function fixture({ cash = 650000, month = 6, year = 2026, seed = 23 } = {}) {
  const S = createNewLifeState({ country: 'egy', seed });
  ensureExtendedState(S);
  S.player.age = 30; S.year = year; S.month = month; S.money.cash = cash;
  return S;
}
const priced = (S, id = 'cafe') => evaluateBusinessLaunch(S, findVentureRow(S, id));

/* Same question, same answer; and the answer is a copy, so mutating it cannot poison the next reader. */
{
  const S = fixture();
  const a = priced(S);
  a.capitalLocal = -1; a.locks.push('poison');
  const b = priced(S);
  assert.ok(b.capitalLocal > 0, 'a mutated answer does not poison the memo');
  assert.ok(!b.locks.includes('poison'), 'a mutated locks list does not poison the memo');
  assert.deepEqual(priced(S), b, 'the same state prices the same twice');
}

/* Cash is in the key: the capital lock appears and disappears with the wallet, matching a fresh state. */
{
  const S = fixture({ cash: 650000 });
  const before = priced(S);
  S.money.cash = 10;
  const after = priced(S);
  const fresh = priced(fixture({ cash: 10 }));
  assert.deepEqual(after, fresh, 'after the cash changes the price is the fresh-state price, not the memo');
  assert.notDeepEqual(after.locks, before.locks, 'the capital lock follows the wallet');
}

/* Month and year are in the key. */
{
  const S = fixture();
  priced(S);
  S.month = 11;
  assert.deepEqual(priced(S), priced(fixture({ month: 11 })), 'a new month prices as a fresh state in that month');
  S.year = 2015;
  assert.deepEqual(priced(S), priced(fixture({ month: 11, year: 2015 })), 'a new year prices as a fresh state in that year');
}

/* The seed is in the key (the preview months draw from it through the clone). */
{
  const S = fixture({ seed: 23 });
  priced(S);
  S.seed = 99; S.rngState = 1234567;
  const fresh = fixture({ seed: 99 }); fresh.rngState = 1234567;
  assert.deepEqual(priced(S), priced(fresh), 'a new seed prices as a fresh state with that seed');
}

/* District is in the key: each street's quote rent is that street's unit rent, asked in any order. */
{
  const S = fixture();
  const streets = ['Nasr City', 'Maadi', 'Heliopolis', 'Mohandessin'];
  const first = streets.map(d => launchDistrictQuote(S, 'cafe', d, S.city).rent);
  const second = [...streets].reverse().map(d => launchDistrictQuote(S, 'cafe', d, S.city).rent).reverse();
  assert.deepEqual(second, first, 'street quotes do not depend on the order they were asked');
  streets.forEach((d, i) => assert.equal(first[i], launchUnitFor(S, 'cafe', d, S.city).monthlyRentLocal,
    `${d}: the quote rent is the unit rent on that street`));
  assert.ok(new Set(first).size > 1, 'different streets price differently');
}

/* Egypt retail opens: a unit is chosen, and it is a floor the data names for the trade. */
{
  const S = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 1e12;
  const unit = launchUnitFor(S, 'retail', null, S.city);
  assert.ok(unit, 'Egypt retail is offered a unit');
  assert.ok(['shop', 'household_shop'].includes(unit.family), `the unit is a named format (${unit.family})`);
  const quote = launchDistrictQuote(S, 'retail', null, S.city);
  assert.ok(quote && quote.usable && quote.unitId === unit.unitId, 'the quote prices the unit the press would open');
}

console.log('remodel blockers pricing memo: pass');
