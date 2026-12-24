import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, computeNetWorthLocal } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { ensureConstruction, moveIntoCompany, tickCompanyMonth, finalizeCompanyMonth, companyValuation, accountBalance } from '../src/systems/companyConstruction.js';
import { businessValuation, businessValueParts } from '../src/data/businessValuation.js';
/* v624 - ONE VALUATION OWNER, AND HIS MONEY IS STILL HIS MONEY.
   A company used to be valued two ways: its card read companyValuation (gear + brand + goodwill) while net worth and every
   sale read businessValuation (0.7 x capital + the earnings multiple). Neither counted the money in the company's account,
   so moving 30,000,000 into his own company took 30,000,000 off his net worth, and a losing month in the account moved it
   by nothing. Now one function computes the parts for every type, the account is its own named line for a construction
   company, and the card, the sale and the balance sheet read the same figure. */
const S = createNewLifeState({ country: 'egy', seed: 31 }); ensureExtendedState(S);
S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 100e6;
const b = createBusiness(S, 'enterprise_construction', 'Hawaa Construction', { mode: 'full_time' }).biz;
b.enterprise.stage = 'trading';
ensureConstruction(S, b);
assert.equal(accountBalance(b), 0, 'a fresh company holds nothing');
const nwBefore = computeNetWorthLocal(S);
{const _r=moveIntoCompany(S, b, 30e6);assert.ok(_r.ok,"moveIntoCompany(S, b, 30e6) refused: "+_r.msg);}
const nwAfter = computeNetWorthLocal(S);
assert.equal(accountBalance(b), 30e6, 'the money is in the company account');
assert.equal(nwAfter, nwBefore, 'moving his own money into his own company does not change his net worth');
assert.equal(nwAfter - nwBefore, 0, 'and the movement is exactly zero, not a rounding of one');
/* the month spends 17,970 out of that account: his net worth must fall by exactly that, no more and no less */
const pl = { revenue: 0, costs: 17970, wages: 9885, rent: 6580, other: 1505, tax: 0, net: -17970 };
tickCompanyMonth(S, b, pl); finalizeCompanyMonth(S, b);
assert.equal(accountBalance(b), 30e6 - 17970, 'the account paid the month');
assert.equal(computeNetWorthLocal(S) - nwAfter, -17970, 'and net worth fell by exactly the money the month took');
/* ONE NUMBER, THREE SCREENS: the card, the sale basis and the balance sheet */
{
  const card = companyValuation(S, b).value;
  const sale = businessValuation(b, S);
  const parts = businessValueParts(b, S);
  assert.equal(card, sale, 'the card and the sale price read one figure');
  assert.equal(card, parts.value, 'and both read the one set of parts');
  assert.equal(parts.account, accountBalance(b), 'the account is its own named line in the value');
  assert.equal(parts.value, parts.gear + parts.brand + parts.goodwill + parts.account, 'and the value is those parts summed');
  assert.ok(parts.account >= 30e6 - 17970, 'so the money he moved in is inside the company value, not lost');
}
/* the same company, now sold: the money in the account is part of what the buyer pays for */
{
  const withCash = businessValuation(b, S);
  const drained = { ...b, construction: { ...b.construction, treasury: { ...b.construction.treasury, balance: 0 } } };
  assert.equal(withCash - businessValuation(drained, S), Math.round(accountBalance(b)), 'the account moves the price one for one');
}
/* a shop is untouched by the construction branch: its own rule still prices it */
{
  const T = createNewLifeState({ country: 'usa', seed: 9 }); ensureExtendedState(T);
  T.year = 2026; T.month = 4; T.player.age = 30; T.money.cash = 1e8;
  const shop = createBusiness(T, 'retail_shop', 'Corner Shop', { mode: 'full_time' }).biz;
  shop.history = [{ year: 2026, month: 3, net: -500 }];
  shop.lastPL = { year: 2026, month: 3, net: -500 };
  const parts = businessValueParts(shop, T);
  assert.equal(parts.account, 0, 'a shop has no company account');
  /* weak7-A rule: the sale value is an SDE multiple, not capital PLUS a
     multiple. A losing shop is its asset floor (0.5 x capital, the salvage
     line) plus cash and assets, and the earnings line adds nothing on top. */
  assert.equal(parts.value, Math.round(shop.capitalInvested * 0.5) + parts.cash + parts.assets,
    'a losing shop is its asset floor (0.5 x capital) and cash, not 0.7 x capital plus a multiple');
  assert.equal(parts.floor, Math.round(shop.capitalInvested * 0.5), 'the floor is the 0.5 x capital salvage line');
  assert.equal(parts.earnings, 0, 'a losing average earns nothing above the floor');
}
console.log('ok v624 one valuation');
