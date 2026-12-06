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

/* THE CREW FOLLOWS FROM IT, AT BOTH ENDS OF THE UNITS THE GAME SELLS. */
{
  const S = mk('usa');
  const perM2 = shopCeilingPerM2V783('usa');
  const heads = (area) => { const plan = launchOpeningRoster(S, 'retail_shop', { areaM2: area, mode: 'full_time', runBy: 'self' }); return plan.heads; };
  const want = (area) => Math.max(0, Math.max(1, Math.ceil(Math.round(perM2.perM2Month * area) / (SHOP_SALES_PER_EMPLOYEE_V798.usa.annualUsd / 12))) - 1);
  assert.equal(heads(45), want(45), `usa: a 45 m2 shop's ceiling is served by the owner alone (hires ${heads(45)}, want ${want(45)})`);
  assert.equal(heads(45), 0, 'usa: and that is nobody hired');
  assert.equal(heads(250), want(250), `usa: a 250 m2 shop hires the crew its ceiling needs (hires ${heads(250)}, want ${want(250)})`);
  assert.equal(heads(250), 4, 'usa: four hires plus the owner is five heads for a 132,750 ceiling');
  assert.ok(heads(750) >= heads(250), 'usa: a bigger floor never hires fewer people');
}

/* WHERE NO SOURCED FIGURE EXISTS THE DERIVATION STANDS, and the reference rota opens the shop as it did. Egypt has no readable
   sales per employee in this repo; v783's derived figure is what it uses, and that is not changed here. */
{
  const S = mk('egy');
  const plan = launchOpeningRoster(S, 'retail_shop', { areaM2: 250, mode: 'full_time', runBy: 'self' });
  assert.ok(plan.heads > 4, 'egy: with no sourced figure the trade still opens on its reference rota (' + plan.heads + ' hires)');
  assert.equal(SHOP_SALES_PER_EMPLOYEE_V798.egy, undefined, 'egy: and no figure is invented for it');
}
console.log('ok v798 what one head serves is sourced, and the crew is sized by it');
