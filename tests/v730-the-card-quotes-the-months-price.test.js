/* v730 - EVERY FIGURE A SCREEN PRINTS IS THE FIGURE THE MONTH CHARGES, IN EVERY COUNTRY AND ERA.
   Two shapes, both live. The month charged a unit at a whole currency unit while the stock order priced its own purchase
   unit from another expression and the products screen printed a third figure, rounded before it was formatted; one
   subsystem over, the catalogue card said a coffee cost 0.27 while the settled month's own row said 0.29 - the
   catalogue's input price, which the month never charges, sitting where the charged cost belongs.
   Every assertion below reads the month's own writers and requires the live screen to print that figure. No number is
   written into this test, and every string pinned here is rendered by a screen the app routes to: the Operations desk row
   is renderOperating and the products screen is renderCatalog, both routed from businessScreens. renderCompany and
   renderTech are not routed since the company screens rewrite, so nothing is asserted against them here.
   The delivery walk is the point of the first block: the order quotes a unit with piastres, and the month that receives
   the goods must charge exactly the invoice it quoted, not a recomputation of it. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth } from '../src/systems/businessEngine.js';
import { companyAction, computeCompanyMonth } from '../src/systems/companyLifecycle.js';
import { companyUnitPrice, companyUnitCost, renderOperating, operatingQuote } from '../src/systems/companyOperatingContent.js';
import { renderCatalog, catalogAction } from '../src/systems/companyCatalog.js';
import { quoteItemOrder, itemUnitCost } from '../src/systems/companyItemLedger.js';
import { catalogCardHtml, shelfOrderQuote } from '../src/systems/businessCatalog.js';
import { getVentureCatalog } from '../src/data/ventureCatalog.js';
import { hireBusinessEmployee } from '../src/systems/businessStaff.js';
import { formatMoney, formatUnitMoney } from '../src/data/countries.js';

const flat = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ');
const tax = () => ({ tax: 0, label: 'test' });
const WORLDS = [['usa', 1998], ['egy', 1998], ['usa', 2026], ['egy', 2026]];
const piastre = v => Math.round(v * 100) / 100;
let fractional = 0; const measured = [];

/* A company that keeps stock. The desk row is the screen; the order and the delivery are the model. */
for (const [country, year] of WORLDS) {
  const S = createNewLifeState({ country, seed: 5 }); ensureExtendedState(S);
  S.year = year; S.month = 5; S.player.age = 40; S.money.cash = 1e9;
  const b = createBusiness(S, 'enterprise_retail', 'Shop', { mode: 'full_time' }).biz;
  b.premises = { kind: 'rented', unitId: 'comm_shop', label: 'Small shop', monthlyRentLocal: 500, conditionPct: 90, leaseMonthsLeft: 12 };
  companyAction(S, b, 'niche', 0); b.enterprise.stage = 'trading';
  for (const r of ['sales', 'cashier', 'packager', 'bookkeeper']) hireBusinessEmployee(S, b, r, 'senior');
  const t = b.enterprise, tag = `${country} ${year}`;

  const unit = companyUnitCost(S, b, t), price = companyUnitPrice(S, b, t);
  const desk = flat(renderOperating(S, b, 'operations'));
  assert.ok(desk.includes(`Input ${formatUnitMoney(unit, country)} / unit`), `${tag}: the Operations desk quotes the month's cost (${formatUnitMoney(unit, country)})`);
  const whole = formatMoney(Math.round(unit), country);
  if (whole !== formatUnitMoney(unit, country)) {
    fractional++;
    assert.ok(!desk.includes(`Input ${whole} / unit`), `${tag}: the desk does not print the whole-unit figure ${whole} as the cost`);
  }

  /* the order: one quote, the invoice it becomes, and the month that receives it */
  const ordered = companyAction(S, b, 'order', 'full');
  assert.ok(ordered.ok, `${tag}: the shelf is ordered (${ordered.msg})`);
  const qty = t.pendingStock, quotedUnit = t.pendingStockUnit, quotedCost = t.pendingStockCost;
  assert.ok(qty > 0, `${tag}: the order has units`);
  assert.equal(quotedUnit, unit, `${tag}: the invoice prices at the month's cost, not another rounding of it`);
  assert.equal(quotedCost, piastre(qty * unit), `${tag}: the invoice is its own units at that cost`);

  let pl = null, months = 0;
  while (months++ < 6 && (t.pendingStock || !pl)) { S.month++; pl = computeCompanyMonth(S, b, tax); }
  assert.equal(t.pendingStock, 0, `${tag}: the goods arrive`);
  assert.equal(pl.inventoryCost, quotedCost, `${tag}: the delivered goods are charged the invoice that was quoted, to the piastre`);
  assert.equal(pl.unitCost, companyUnitCost(S, b, t, operatingQuote(S, b)?.input || 1), `${tag}: the P&L prints the month's cost per unit`);
  /* the price writer is the month's own (v726-era, upstream); the identity is what this test can hold across a tick */
  if (pl.units > 0) assert.equal(pl.revenue, piastre(pl.units * pl.price), `${tag}: revenue is the units at that price`);
  measured.push(`${tag} unit ${formatUnitMoney(unit, country)} order ${qty} for ${formatMoney(quotedCost, country)} delivered as ${formatMoney(pl.inventoryCost, country)}`);
}
assert.ok(fractional >= 1, 'at least one world must show a fractional unit cost, or this test proves nothing about rounding');

/* A service trade has no shelf: its goods line is the units times the cost the desk prints. */
for (const [country, year] of [['usa', 1998], ['egy', 2026]]) {
  const S = createNewLifeState({ country, seed: 9 }); ensureExtendedState(S);
  S.year = year; S.month = 5; S.player.age = 40; S.money.cash = 1e9;
  const b = createBusiness(S, 'enterprise_education', 'School', { mode: 'full_time' }).biz;
  b.premises = { kind: 'rented', unitId: 'comm_shop', label: 'Small unit', monthlyRentLocal: 500, conditionPct: 90, leaseMonthsLeft: 12 };
  companyAction(S, b, 'niche', 0); b.enterprise.stage = 'trading';
  for (const r of ['teacher', 'bookkeeper']) hireBusinessEmployee(S, b, r, 'senior');
  const t = b.enterprise, tag = `${country} ${year} service`;
  assert.ok(flat(renderOperating(S, b, 'operations')).includes(`Input ${formatUnitMoney(companyUnitCost(S, b, t), country)} / unit`), `${tag}: the desk quotes the month's cost`);
  measured.push(`${tag} unit ${formatUnitMoney(companyUnitCost(S, b, t), country)}`);
}

/* The catalogue card a shop player opens: its price field, its Cost line and its order button, each against the month. */
for (const [country, year] of WORLDS) {
  const S = createNewLifeState({ country, seed: 7 }); ensureExtendedState(S);
  S.year = year; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  createBusiness(S, 'cafe', 'Cafe'); const b = S.career.businesses[0];
  for (let i = 0; i < 4; i++) { S.month++; computeBusinessMonth(S, b); }
  const last = b.lastPL, tag = `${country} ${year} catalogue`;
  const html = catalogCardHtml(S, b);
  let checked = 0;
  for (const line of getVentureCatalog(b.typeId).items) {
    const row = last.items.find(x => x.id === line.id);
    if (!row || !(Number(row.units) > 0)) continue;
    const block = html.split('prod-row').find(r => r.includes(`data-item="${line.id}"`)) || '';
    const field = (block.match(/value="([^"]*)"[^>]*data-catalog-price/) || [])[1];
    const cardCost = (block.match(/Cost <b>([\d.,]+) /) || [])[1];
    const chargedUnit = Math.round(row.cogs / row.units * 100) / 100;
    assert.equal(Number(field), row.price, `${tag}: ${line.id}'s price field is the month's line price`);
    assert.equal(Number(cardCost), chargedUnit, `${tag}: ${line.id}'s Cost is the cost the month charged (${chargedUnit})`);
    assert.equal(row.unitCost, chargedUnit, `${tag}: ${line.id}'s settled row carries the charged cost, not a catalogue price`);
    checked++;
  }
  assert.ok(checked >= 3, `${tag}: at least three lines sold, or this block proves nothing`);
  const goods = last.items.reduce((n, i) => n + (Number(i.cogs) || 0), 0);
  assert.equal(Math.round(goods), Math.round(last.items.reduce((n, i) => n + Math.round((Number(i.unitCost) || 0) * (Number(i.units) || 0)), 0)),
    `${tag}: the month's goods are its own rows at their own cost`);
  const item = getVentureCatalog(b.typeId).items[0].id;
  const order = shelfOrderQuote(S, b, item, 7);
  assert.ok(order.ok, `${tag}: the order quote is available`);
  assert.equal(order.cost, Math.round(order.units * order.unitCost), `${tag}: the order button's total is its units at its own cost`);
  measured.push(`${tag} lines ${checked} goods ${Math.round(goods)}`);
}

/* The live products screen is renderCatalog: businessScreens routes 'products' to it. The screen, the order button and
   the month read one writer for the per-unit cost, so a rounded unit can never enter a calculation. */
for (const [country, year] of WORLDS) {
  const S = createNewLifeState({ country, seed: 71 }); ensureExtendedState(S);
  S.year = year; S.month = 1; S.player.age = 30; S.money.cash = 1e9;
  const b = createBusiness(S, 'enterprise_retail', 'Shop', { mode: 'full_time' }).biz;
  b.enterprise.stage = 'live';
  assert.ok(catalogAction(S, b, 'enable').ok, `${country} ${year}: the catalogue opens`);
  const op = operatingQuote(S, b), factor = op?.input || 1, item = b.catalog.items[0];
  const tag = `${country} ${year} products screen`;
  const unit = itemUnitCost(item, factor), screen = flat(renderCatalog(S, b, 'products'));
  assert.ok(screen.includes(`direct input ${formatUnitMoney(unit, country)} / unit`), `${tag}: the screen quotes the real unit ${formatUnitMoney(unit, country)}`);
  const whole = formatMoney(Math.round(unit), country);
  if (whole !== formatUnitMoney(unit, country)) assert.ok(!screen.includes(`direct input ${whole} / unit`), `${tag}: the rounded figure ${whole} is not printed as the unit`);
  for (const qty of [1, 7, 40]) {
    const q = quoteItemOrder(item, qty, factor, op?.supplier?.[3] ?? 1);
    assert.ok(q, `${tag}: the order is available`);
    assert.equal(q.unit, unit, `${tag}: the order prices at the screen's unit`);
    assert.equal(q.cost, piastre(qty * unit), `${tag}: the order total is its units at the real unit`);
  }
  measured.push(`${tag} unit ${formatUnitMoney(unit, country)} order 40 for ${formatMoney(piastre(40 * unit), country)}`);
}

console.log('v730 every screen figure is the month\'s:\n  ' + measured.join('\n  '));
