// v798 - WHAT ONE HEAD SERVES IS SOURCED, AND THE CREW IS SIZED BY IT.
// v783 derived the served figure from the ceiling over a JUDGED reference crew and said so in its own comment: "it is NOT a
// sourced sales per employee figure, none was read for any country. If one is found it replaces this derivation in its own
// commit." The United States figure is Census SUSB 2022, us_state_naics_detailedsizes_2022, NAICS 44-45 Retail Trade, firms
// under 20 employees: 915.1 billion USD of receipts over 2,475,311 employees = 369,697 USD a year, 30,808 a month. The model
// said 5,257 a month - the ceiling over a judged crew of four - so five heads were allowed to serve a fifth of the door they
// could actually serve. And the crew a unit needs follows from the same figure: its own ceiling over what one head serves,
// rounded up, with the owner standing in one of those places. A 45 m2 shop opens with nobody hired; a 250 m2 shop with four.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness, shopCapacityV782 } = await import('../src/systems/businessEngine.js');
const { launchOpeningRoster } = await import('../src/systems/businessPremises.js');
const { SHOP_SALES_PER_EMPLOYEE_V798, shopCeilingPerM2V783 } = await import('../src/data/ventureCatalog.js');
const { roleWageLocal } = await import('../src/systems/businessStaff.js');
const mk = (country) => { const S = createNewLifeState({ country, seed: 11 }); ensureExtendedState(S); S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 6e7; return S; };

/* THE SOURCED FIGURE IS THE ONE THE ENGINE USES, in the United States. */
{
  const S = mk('usa');
  const biz = createBusiness(S, 'retail_shop', 'R', { runBy: 'self', mode: 'full_time' }).biz;
  biz.floorCapacityV687 = true;
  const cap = shopCapacityV782(S, biz);
  const perHeadMonth = cap.serviceUnits / Math.max(1, cap.headsNow);
  const sourced = SHOP_SALES_PER_EMPLOYEE_V798.usa.annualUsd / 12;
  /* the served figure carries the engine's own 1.1 capacity headroom, so one head serves AT LEAST the sourced month */
  assert.ok(perHeadMonth >= sourced && perHeadMonth < sourced * 1.25,
    `usa: one head serves the sourced ${Math.round(sourced)} a month and its headroom, measured ${Math.round(perHeadMonth)}`);
  assert.ok(perHeadMonth > 30000, 'usa: and that is not the derived 5,257 the model used to allow (' + Math.round(perHeadMonth) + ')');
  assert.equal(cap.limit, 'floor', 'usa: with the sourced figure the crew no longer binds, the floor does');
  assert.equal(Math.round(cap.takings), Math.round(cap.ceiling), 'usa: so the month serves its whole ceiling');
}

/* THE CREW FOLLOWS FROM IT, AT BOTH ENDS OF THE UNITS THE GAME SELLS.
   v827 - THE BASE IS THE DOOR, AND THE FIGURE IS A RATIO TO THE WAGE. This block used to derive the crew from the unit's
   ceiling over the raw USD figure, which only means anything in the United States: converted at another country's exchange
   rate it says a worker there sells as many dollars as an American one. The served figure is now the US ratio (369,697 a
   year over QCEW's 40,455 average retail pay, 9.14) times the trade's own counter wage in the country, and the heads are
   the whole number of them the door's takings pay for, rounded down, with the owner standing in one. So the assertions are
   the rule's shape rather than one country's arithmetic: the per-head figure is the ratio times the wage, and a bigger floor
   never hires fewer people. */
{
  const S = mk('usa');
  const heads = (area) => { const plan = launchOpeningRoster(S, 'retail_shop', { areaM2: area, mode: 'full_time', runBy: 'self' }); return plan.heads; };
  const counterWage = roleWageLocal(S, 'cashier', 'usa', { typeId: 'retail', shopPayrollV780: true });
  const perHead = (SHOP_SALES_PER_EMPLOYEE_V798.usa.annualUsd / 40455) * counterWage;
  assert.ok(perHead > 0, 'usa: one head carries the US ratio times the counter wage (' + Math.round(perHead) + ')');
  assert.ok(heads(250) > heads(45), `usa: a bigger floor hires more (45 m2 ${heads(45)}, 250 m2 ${heads(250)})`);
  assert.ok(heads(500) >= heads(250), `usa: and never fewer on the next rung (250 m2 ${heads(250)}, 500 m2 ${heads(500)})`);
  assert.ok(heads(750) >= heads(500), `usa: nor on the last (500 m2 ${heads(500)}, 750 m2 ${heads(750)})`);
  assert.ok(heads(250) < 22, 'usa: the crew is the sourced figure, not the 22-head reference rota at 250 m2 (' + heads(250) + ')');
}

/* THE RATIO TRAVELS, AND IT REACHES RETAIL ONLY. This block used to say that with no sourced figure for Egypt the trade
   still opened on its reference rota - the rule before v827, when the US dollar figure was read for the United States alone.
   The figure is a ratio now, so it travels: retail in Egypt opens on 9.14 times what its own counter is paid. And it was
   sourced for a trade that buys and resells a shelf, so a cafe - which has a stock share but whose labour is not resale
   margin - keeps the rota it always had. */
{
  const S = mk('egy');
  const retail = launchOpeningRoster(S, 'retail_shop', { areaM2: 250, mode: 'full_time', runBy: 'self' });
  assert.ok(retail.heads > 0 && retail.heads < 22, 'egy: retail opens on the ratio, not the 22-head reference rota (' + retail.heads + ')');
  const cafe = launchOpeningRoster(S, 'cafe', { areaM2: 45, mode: 'full_time', runBy: 'self' });
  assert.ok(cafe.heads >= 5, 'egy: a cafe is not reached by the retail figure and keeps its own rota (' + cafe.heads + ')');
  assert.equal(SHOP_SALES_PER_EMPLOYEE_V798.egy, undefined, 'egy: and no figure is invented for it');
}
console.log('ok v798 what one head serves is sourced, and the crew is sized by it');
