/* v676bf - A SHOP ON THE COST SIDE ALONE SAYS WHY. The slip printed four business cost lines and three revenue lines, so a shop
   appeared to cost money and earn none with nothing explaining it. The line under the cost is read from the shop's own record, and
   only when it sold nothing; where the record says none of these things the slip prints nothing rather than a guess. */
import assert from 'node:assert/strict';
import { openSave } from './fixtures/v676o-his-save.mjs';
import { shopSilentNote, renderMonthlyCashflowSlipHtml } from '../src/ui/documents.js';

const S = openSave();
const shop = S.career.businesses.find(b => /Edinburgh/.test(b.name));
assert.ok(shop, 'his Edinburgh shop is in the save');
shop.lastPL = { ...(shop.lastPL || {}), revenue: 0, spoilage: 0 };

/* 1. nobody was in it: owner-managed with his hours at zero - the case on his own slip */
shop.ownerManaged = true; shop.ownerHoursPerWeek = 0; shop.manager = null; shop.staff = [];
assert.equal(shopSilentNote(shop), 'nobody was working there');

/* 2. and the stock it wrote off that month is named, in the shop's own money */
shop.lastPL = { ...shop.lastPL, spoilage: 702 };
assert.equal(shopSilentNote(shop), 'nobody was working there; 702 GBP of stock spoiled');
shop.lastPL = { ...shop.lastPL, spoilage: 0 };

/* 3. the other route to an empty shop: not owner-managed, but no manager and no staff either */
shop.ownerManaged = false; shop.ownerHoursPerWeek = 20; shop.manager = null; shop.staff = [];
assert.equal(shopSilentNote(shop), 'nobody was working there');

/* 4. sold: the costs are the tail of it */
shop.staff = [{ id: 'e1', name: 'A', role: 'chef' }];
shop.dead = true; shop.deathCause = 'sold'; shop.soldYear = 1999; shop.soldMonth = 1; shop.soldPrice = 50000;
assert.equal(shopSilentNote(shop), 'sold in 1/1999; the costs above are the tail of it');

/* 5. closed */
shop.dead = true; delete shop.deathCause; delete shop.soldYear; delete shop.soldMonth;
shop.deadYear = 1999; shop.deadMonth = 1;
assert.equal(shopSilentNote(shop), 'closed in 1/1999; nothing was sold');

/* 6. open with people in it and nothing on the shelves */
shop.dead = false; shop.shelf = {}; shop.shelfWarning = null;
assert.equal(shopSilentNote(shop), 'open, but nothing was on the shelves');
shop.shelfWarning = { days: 6, month: 199805 };
assert.equal(shopSilentNote(shop), 'open, but nothing was on the shelves, 6 days of trade left');

/* 7. none of those states: the slip says nothing rather than inventing a reason */
shop.shelfWarning = null; shop.shelf = { latte: 40 };
assert.equal(shopSilentNote(shop), '', 'a staffed shop with stock and no marker prints no line');

/* 8. the slip prints the line under that shop's own cost row, once, and only for the shop that sold nothing */
const fresh = openSave();
const ed = fresh.career.businesses.find(b => /Edinburgh/.test(b.name));
ed.lastPL = { ...(ed.lastPL || {}), revenue: 0, spoilage: 702 };
ed.ownerManaged = true; ed.ownerHoursPerWeek = 0; ed.manager = null; ed.staff = [];
const html = renderMonthlyCashflowSlipHtml(fresh);
const at = html.indexOf('nobody was working there');
assert.ok(at > 0, 'the slip carries the line');
assert.match(html.slice(Math.max(0, at - 900), at), /Edinburgh[^<]*running costs/, 'and it sits under that shop\'s own cost row');
assert.equal((html.match(/nobody was working there/g) || []).length, 1, 'once, for the one shop that sold nothing');
assert.match(html.slice(at, at + 200), /702 GBP of stock spoiled/, 'with the waste it wrote off');

/* a month already settled stores its lines without any note, and its revenue lines carry the conversion beside the shop name:
   a shop that did sell must not be told it sold nothing. */
const held = openSave();
const heldSt = (await import('../src/ui/documents.js')).computeMonthlyStatement(held);
const stored = { ...heldSt, businesses: { ...heldSt.businesses, lines: heldSt.businesses.lines.map(l => ({ label: l.label, amount: l.amount })) } };
const heldHtml = (await import('../src/ui/documents.js')).renderMonthlyStatementHtml(held, stored, { held: true });
assert.equal(/nobody was working there|nothing was on the shelves|nothing was sold|tail of it/.test(heldHtml), false, 'a stored slip with takings on every shop prints nothing extra');

/* 9. the slip stored before the roster emptied: its line carries an empty note, and the shop's record covers that very month.
   The record is the truth for the month it settled, so the line prints - this is his own 1/1999 slip, where the cost line
   printed with nothing under it. */
const { computeMonthlyStatement, renderMonthlyStatementHtml } = await import('../src/ui/documents.js');
const late = openSave();
const lateShop = late.career.businesses.find(b => /Edinburgh/.test(b.name));
lateShop.ownerManaged = true; lateShop.ownerHoursPerWeek = 0; lateShop.manager = null; lateShop.staff = [];
lateShop.lastPL = { ...(lateShop.lastPL || {}), revenue: 0, spoilage: 702 };
const lateSt = computeMonthlyStatement(late);
const lateStored = {
  ...lateSt,
  incomeLines: lateSt.incomeLines.filter(l => !/Edinburgh/.test(String(l.label || ''))),
  businesses: { ...lateSt.businesses, lines: lateSt.businesses.lines.map(l => ({ label: l.label, amount: l.amount, note: '' })) }
};
const lateHtml = renderMonthlyStatementHtml(late, lateStored, { held: true });
assert.match(lateHtml, /nobody was working there; 702 GBP of stock spoiled/, 'the stored month prints the line under its own cost row');

/* 10. a month the record no longer covers keeps its own silence rather than borrowing a state that started later */
const olderSt = { ...lateStored, month: 6 };
const olderHtml = renderMonthlyStatementHtml(late, olderSt, { held: true });
assert.equal(/nobody was working there/.test(olderHtml), false, 'an older month is not told about a state that began after it');

/* every shop selling something prints no extra line at all */
const all = openSave();
const plain = renderMonthlyCashflowSlipHtml(all);
assert.equal(/nobody was working there|nothing was on the shelves|nothing was sold|tail of it/.test(plain), false, 'a slip with revenue on every shop prints nothing extra');
console.log('v676bf silent shop line: ok');
