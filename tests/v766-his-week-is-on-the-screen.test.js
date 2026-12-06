/* v766 (parent request, 6 Dec 2026) - THE GAME NEVER SHOWED HIM HIS OWN WEEK. managementCapacityInfo already worked out the hours
   he has claimed, the hours he has free and which businesses have nobody running them, and nothing printed it. One line on the
   businesses list now reads that ledger: the week, what is claimed, what is free, and the shops nobody runs, named.
   Cases: the line is on the list; every figure in it is the ledger's own; the shops with nobody running them are named, not just
   counted; and a life with no businesses gets no line at all. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { managementCapacityInfo } = await import('../src/systems/businessCapacity.js');
const { renderBusinessesScreen } = await import('../src/ui/businessScreens.js');

const open = () => {
  const S = createNewLifeState({ country: 'egy', seed: 21 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 8;
  S.career.businesses = [];
  S.career.business = null;
  return S;
};
const mk = (id, name, extra = {}) => ({ id, typeId: 'cafe', name, country: 'egy', figuresCurrency: 'egy', level: 1, brandValue: 1000,
  repeatRate: 0.5, monthlyRev: 30000, monthlyCost: 20000, capitalInvested: 50000, totalCapitalIn: 50000, staff: [], debtLocal: 0,
  premises: { kind: 'rented', unitId: 'comm_shop', label: 'Shop', monthlyRentLocal: 565, valueNative: 101700, conditionPct: 90 }, ...extra });
const flat = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/* case 1: the line is on the list, and every figure in it is the ledger's own */
{
  const S = open();
  const runs = mk('runs', 'Corner Cafe');
  const hired = mk('hired', 'Harbour Bakery', { manager: { name: 'Sam', wage: 4000 } });
  const empty = mk('empty', 'Northside Workshop', { ownerManaged: false });
  S.career.businesses = [runs, hired, empty];
  const text = flat(renderBusinessesScreen(S, [runs, hired, empty], {}));
  /* read the ledger after the screen is built: the line is printed at render time, and the row figures normalise a record's
     mode as they build, so the numbers the line shows are the ones the cards below it show. */
  const cap = managementCapacityInfo(S);
  assert.ok(/Your week:/.test(text), 'the list prints his week: ' + text.slice(0, 400));
  const total = cap.ownerHoursUsed + cap.jobHours + cap.ownerHoursFree;
  assert.ok(text.includes(`${total}h,`), `the week is the ledger's ${total}h: ${text.slice(0, 400)}`);
  assert.ok(text.includes(`${cap.ownerHoursUsed}h claimed by one business`), 'the claimed hours are the ledger\'s: ' + text.slice(0, 400));
  assert.ok(text.includes(`${cap.ownerHoursFree}h free`), 'the free hours are the ledger\'s: ' + text.slice(0, 400));
  assert.equal(cap.claimingCount, 1, 'one business draws his hours in this life');
  assert.equal(cap.unmanagedCount, 1, 'one business has nobody running it');
}

/* case 2: the shops with nobody running them are named, not just counted */
{
  const S = open();
  const empty = mk('empty', 'Northside Workshop', { ownerManaged: false });
  const empty2 = mk('empty2', 'Old Town Tailor', { ownerManaged: false });
  S.career.businesses = [mk('runs', 'Corner Cafe'), empty, empty2];
  const text0 = flat(renderBusinessesScreen(S, S.career.businesses, {}));
  const cap = managementCapacityInfo(S);
  assert.deepEqual(cap.unmanagedNames, ['Northside Workshop', 'Old Town Tailor'], 'the ledger names them in list order');
  assert.ok(text0.includes('Nobody running: Northside Workshop, Old Town Tailor.'), 'both are named on the line: ' + text0.slice(0, 400));
  assert.equal(cap.unmanagedCount, 2, 'and the count matches the names');
}

/* case 3: no businesses, no line: a heading never prints over an empty section */
{
  const S = open();
  const text = flat(renderBusinessesScreen(S, [], {}));
  assert.ok(!/Your week:/.test(text), 'a life with no businesses gets no week line: ' + text.slice(0, 300));
}

/* case 4: a closed business is not a business with nobody running it */
{
  const S = open();
  const closed = mk('closed', 'Hawaa Tech', { dead: true, ownerManaged: false });
  S.career.businesses = [mk('runs', 'Corner Cafe'), closed];
  const text = flat(renderBusinessesScreen(S, [S.career.businesses[0]], {}));
  const cap = managementCapacityInfo(S);
  assert.equal(cap.unmanagedCount, 0, 'a closed record is not counted as unmanaged');
  assert.deepEqual(cap.unmanagedNames, [], 'and it is not named');
  assert.ok(!/Nobody running/.test(text), 'the line does not claim a shop nobody runs: ' + text.slice(0, 300));
  assert.ok(/Your week:/.test(text), 'the week itself still prints');
}

console.log('v766 his week on the screen: ok');
