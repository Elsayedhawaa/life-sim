/* v767 - WHAT A BUYER WOULD PAY IS NOT WHAT THE SHOP IS WORTH ON THE BOOKS.
   Ruling, 6 Dec 2026: "NET WORTH: THE MULTIPLE IS A SALE PRICE, NOT A POSSESSION... Until a shop is sold, net worth carries what the shop is
   actually worth on the books: its capital, its stock, its cash. The capitalised multiple appears on the shop card as an indicative sale
   price, labelled as what someone would pay for it, and it enters net worth only when he actually sells."
   Before this commit the net worth line read businessValueParts().value, which is 0.7 x capital + 2.8 years of the average settled month +
   retained cash + assets. On his own Egyptian shop that counted 5,771,914 of profit a second time, on top of the cash the same profit had
   already paid him: measured over six settled months on the live tree, cash rose 2,013,852 and the company line rose 5,897,378. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, netWorthLines } from '../src/core/schema.js';
import { businessValuation, companyBookValue, companyStockValue } from '../src/data/businessValuation.js';

const months = (net) => Array.from({ length: 12 }, (_, i) => ({ year: 2025, month: i + 1, net }));

function state() {
  const s = createNewLifeState({ country: 'egy', seed: 767 });
  ensureExtendedState(s);
  s.money.cash = 1_000_000;
  return s;
}
function line(s, b) {
  s.career.businesses = [b];
  s.career.business = b;
  const found = netWorthLines(s).find(l => l.id === 'company:' + b.id);
  return found ? found.value : 0;
}

/* A PROFITABLE SHOP: capital 10,000 (0.7 x = 7,000 on the books), 1,000 items in stock at 2.00 (2,000), 4,000 of retained cash, and a
   settled year averaging 1,000 a month. The books carry 13,000. A buyer pays 46,600 - the same 13,000 plus 2.8 years of that 1,000. */
const profitable = {
  id: 'biz_book', name: 'Book shop', country: 'egy', typeId: 'enterprise_retail', capitalInvested: 10000, equityOwned: 100,
  retainedCash: 4000, enterprise: { sector: 'retail', niche: 0, stock: 1000, unitCost: 2, cash: 0 }, staff: [], history: months(1000)
};
let s = state();
const book = companyBookValue(s, profitable);
const salePrice = businessValuation(profitable, s);
assert.equal(companyStockValue(profitable), 2000, 'the stock counts at what it cost');
assert.equal(book, 13000, 'capital on the books, plus stock, plus retained cash');
/* The multiple is the tree's own: 0.7 x capital + 2.8 years of the average month + retained cash + assets. It does not carry stock (a sale
   prices the business, and stock is not in that formula), which is why the sale price is 44,600 while the books are 13,000 with the 2,000 of
   stock inside them. The sale price is left exactly as it was: this commit moves what NET WORTH counts, not what a buyer pays. */
assert.equal(salePrice, 44600, 'the card still carries a sale price: the books plus 2.8 years of the average month');
assert.equal(line(s, profitable), 13000, 'net worth carries the books, not the sale price');
assert.notEqual(line(s, profitable), salePrice, 'the multiple is not in net worth while he owns it');

/* A SHOP LOSING 500 A MONTH AND HOLDING NO STOCK: the books and the old multiple are the same 11,000, so its line does not move at all.
   That is the shape of every shop on an existing save that was not earning - and on his own save, measured, the four shops that hold no
   stock moved only by the earnings term that was double-counted. */
const losing = { ...profitable, id: 'biz_loss', history: months(-500), enterprise: { sector: 'retail', niche: 0, stock: 0, unitCost: 2, cash: 0 } };
s = state();
assert.equal(companyBookValue(s, losing), 11000);
assert.equal(businessValuation(losing, s), 11000, 'a loss-maker never had an earnings term, so nothing about it moves');
assert.equal(line(s, losing), 11000);

/* THE SAME SHOP WITH 2,000 OF STOCK ON THE SHELF: the books carry the stock because the stock is his, and the sale price does not, because
   the multiple is what a buyer pays for the business. A loss-maker can therefore be worth more on the books than it would fetch, which is
   the honest way round. */
const losingStocked = { ...losing, id: 'biz_loss_stocked', enterprise: { sector: 'retail', niche: 0, stock: 1000, unitCost: 2, cash: 0 } };
s = state();
assert.equal(companyBookValue(s, losingStocked), 13000);
assert.equal(businessValuation(losingStocked, s), 11000);
assert.equal(line(s, losingStocked), 13000);

/* A CONSTRUCTION COMPANY IS CARRIED AT ITS GEAR, ITS BRAND AND ITS ACCOUNT, NOT AT ZERO AND NOT AT ITS GOODWILL. */
const site = {
  id: 'biz_site', name: 'Site company', country: 'egy', typeId: 'enterprise_construction', capitalInvested: 50000, equityOwned: 100,
  enterprise: { sector: 'construction' }, construction: { treasury: { balance: 7000, history: months(2000) } },
  brandValue: 3000, equipment: { lots: [] }, staff: [], history: []
};
s = state();
const siteBook = companyBookValue(s, site);
assert.equal(siteBook, 10000, 'account 7,000 plus brand 3,000, with no gear on this one');
assert.ok(businessValuation(site, s) > siteBook, 'the sale price still carries the goodwill on top of the books');
assert.equal(line(s, site), 10000, 'net worth carries the site company at its books, not at zero');

/* A PART-OWNED SHOP IS CARRIED AT HIS SHARE OF ITS BOOKS. */
const shared = { ...profitable, id: 'biz_shared', equityOwned: 40 };
s = state();
assert.equal(line(s, shared), Math.round(13000 * 0.4));

console.log('v767: net worth carries a business at its books - capital, stock, cash, gear, brand - and the sale multiple is a price on the card, counted only when he sells.');
