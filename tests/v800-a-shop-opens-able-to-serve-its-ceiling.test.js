// v800 - A SHOP NEVER OPENS UNABLE TO SERVE ITS OWN CEILING.
// v798 sized the opening crew by the sourced retail sales per employee (Census SUSB 2022, NAICS 44-45, 369,697 USD a year,
// 30,808 a month). That figure is a FLOOR capacity: what a shop of these heads turns over. A shop that sells from an item
// list binds on the COUNTER instead - items a head can hand over in a month (itemsPerPerson, 3,460 at 3 minutes an item)
// times the trade's own ticket - and at a small unit the counter is the smaller of the two. Sized on the floor alone the
// shop opened one head short of what its own month wanted.
//
// RED PROVED ON 6d1b4819 BEFORE THE FIX (USA 2026, cafe, 45 m2, full time self-run): the door asked for a rota of 3 and the
// opening roster was 1 hire, so the shop had 2 heads against a rota of 3, served 9,536 units where the same shop with the
// crew it needs serves 14,294, and booked 35,847 against 53,735 - the counter was the limit before the player had done
// anything. This test asserts the relationship, not a headcount: the crew a counter trade opens with is at least the rota
// its own door asks for, at the unit size most players open at and at a larger one, and a trade with no item list is not
// touched by the counter constraint at all.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness, computeBusinessMonth } = await import('../src/systems/businessEngine.js');
const { launchOpeningRoster } = await import('../src/systems/businessPremises.js');

const mk = () => { const S = createNewLifeState({ country: 'usa', seed: 11 }); ensureExtendedState(S); S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 6e7; return S; };

/* THE CREW A COUNTER TRADE OPENS WITH IS AT LEAST THE ROTA ITS DOOR ASKS FOR. */
for (const areaM2 of [45, 120]) {
  const S = mk();
  const biz = createBusiness(S, 'cafe', 'C', { runBy: 'self', mode: 'full_time', unitAreaM2: areaM2 }).biz;
  S.career.businesses = [biz];
  const pl = computeBusinessMonth(S, biz);
  const rotaNeeded = Number(pl?.chain?.rotaNeeded) || 0;
  const heads = (Array.isArray(biz.staff) ? biz.staff.length : 0) + (biz.manager ? 0 : 1);
  assert.ok(rotaNeeded > 0, `usa cafe ${areaM2}: the door asks for a rota to serve it`);
  assert.ok(heads >= rotaNeeded,
    `usa cafe ${areaM2}: the shop opens with at least the rota its door asks for (${heads} heads against a rota of ${rotaNeeded}); on 6d1b4819 a 45 m2 cafe opened with 2 against 3`);
}

/* AND THE MONTH IT SETTLES IS NOT A COUNTER-LIMITED HALF OF WHAT THE SAME SHOP SELLS WITH THE CREW IT NEEDS. */
{
  const S = mk();
  const open = createBusiness(S, 'cafe', 'C', { runBy: 'self', mode: 'full_time' }).biz;
  S.career.businesses = [open];
  const openRev = Number(computeBusinessMonth(S, open)?.revenue) || 0;
  const S2 = mk();
  const full = createBusiness(S2, 'cafe', 'C', { runBy: 'self', mode: 'full_time' }).biz;
  for (let i = 0; i < 8; i++) full.staff.push({ role: 'barista', wageLocal: 3000, skill: 50, loyalty: 60, id: 'x' + i, personId: null });
  S2.career.businesses = [full];
  const fullRev = Number(computeBusinessMonth(S2, full)?.revenue) || 0;
  assert.ok(openRev >= fullRev * 0.8,
    `usa cafe 45 m2: the shop as it opens sells close to what the same shop sells with hands to spare (${Math.round(openRev)} against ${Math.round(fullRev)}); on 6d1b4819 it sold 35,847 against 45,666`);
}

/* A TRADE WITH NO ITEM LIST IS NOT TOUCHED: retail_shop has no catalogue, so the counter constraint is not read for it and the
   sourced floor figure still sizes the crew, which is what v798's own test asserts. */
{
  const S = mk();
  const plan = launchOpeningRoster(S, 'retail_shop', { areaM2: 45, mode: 'full_time', runBy: 'self' });
  assert.equal(plan.heads, 0, 'usa retail 45 m2: still nobody hired, the owner serves the whole ceiling');
}
console.log('ok v800 a shop opens able to serve its own ceiling');
