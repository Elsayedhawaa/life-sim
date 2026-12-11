import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { evaluateBusinessLaunch, findVentureRow } from '../src/systems/businessEngine.js';
import { managerShortlist } from '../src/systems/businessManager.js';
import { cloneForPreview, launchMonthPreview } from '../src/systems/businessMonthly.js';
import { launchPreviewMonth } from '../src/ui/businessScreens.js';

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

/* The card carries two numbers on two builds by ruling: the first month is measured with the real shelf, the steady month leaves the shelf out and stays on the press build so it remains the forecast v668 pins; do not re-flag that difference as a fault.
/* USA 2025, seed 7, part-time manager-run, default unit. The launch quote
   (launchMonthPreview, the month evaluateBusinessLaunch carries) landed on
   no settled month for these three trades: cafe quoted net 5,580 on
   takings 47,681 against a settled 10,445 on 63,162, bakery quoted staff
   savings 560 against 695 settled, bookstore quoted 4,389 against 4,899.
   Two causes, both in the quote's build: the manager shortlist was drawn
   on the quote copy itself, shifting the hires' rng, and the quote opened
   with no stockMonthUnits, so its shelf was sized by the anchored-door
   fallback instead of the serve month the button carries and the cafe
   opened stock-bound. The quote must now equal the first settled month
   the press dry run prices, line for line. */
function state() {
  const S = createNewLifeState({ country: 'usa', seed: 7 });
  ensureExtendedState(S);
  S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 1e12;
  return S;
}

for (const id of ['cafe', 'bakery', 'bookstore']) {
  const S = state();
  const quote = launchMonthPreview(S, findVentureRow(S, id), {
    runBy: 'manager', mode: 'part_time', months: 1, pressBuild: true, cashAside: true
  });
  assert.ok(quote, `${id}: the quote prices a month`);

  const S2 = state();
  const ev = evaluateBusinessLaunch(S2, findVentureRow(S2, id));
  const clone = cloneForPreview(S2);
  const mgr = managerShortlist(clone, {
    country: S2.country, monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal,
    staff: [], mode: 'full_time', manager: null, typeId: id
  })[0];
  const settled = launchPreviewMonth(S2, id, null, {
    mode: 'part_time', runBy: 'manager',
    manager: { name: mgr.name, skill: mgr.skill, wage: mgr.wage, loyalty: mgr.loyalty, personId: mgr.personId }
  }).pl;
  assert.ok(settled, `${id}: the press dry run settles a month`);

  for (const field of ['revenue', 'goods', 'staffSavings', 'net']) {
    assert.equal(quote[field], Math.round(Number(settled[field]) || 0),
      `${id} ${field}: quote ${quote[field]}, settled ${Math.round(Number(settled[field]) || 0)}`);
  }
}
/* AN ACTIVE WORLD EVENT. The quote carried no world-event revenue multiplier while the settle reads one on every real month,
   so during an event the quote priced takings the month could not pay: Cairo bookshop 2025, Nasr City, full-time self, quoted
   208,243 of takings and 143,688 of goods against a settled 187,269 and 129,215 - 187,269 / 208,243 = 0.8993, the 0.9 the
   event put on Egypt's business revenue that year. The gap hid here because every scenario above is priced with no event
   active. This one is priced inside one. */
{
  const egy = (seed) => {
    const S = createNewLifeState({ country: 'egy', seed });
    ensureExtendedState(S);
    S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 1e12;
    return S;
  };
  const S = egy(5);
  const quote = launchMonthPreview(S, findVentureRow(S, 'bookstore'), { runBy: 'self', mode: 'full_time', district: 'Nasr City' });
  assert.ok(quote, 'the quote prices a month inside an active event');
  const settled = launchPreviewMonth(egy(5), 'bookstore', 'Nasr City', { mode: 'full_time', runBy: 'self' }).pl;
  assert.ok(settled, 'the press dry run settles a month inside an active event');
  for (const field of ['revenue', 'goods', 'wages', 'net']) {
    assert.equal(quote[field], Math.round(Number(settled[field]) || 0),
      `egypt 2025 bookstore ${field}: quote ${quote[field]}, settled ${Math.round(Number(settled[field]) || 0)}`);
  }
}
console.log('PASS launch-quote-matches-settled');
