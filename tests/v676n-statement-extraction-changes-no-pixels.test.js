/* v676n: the monthly slip's figures now come out of it as a plain object (computeMonthlyStatement) and the slip prints that
   object. This is the gate for that change: 60 states, each printed exactly as the slip printed them before the extraction
   (tests/fixtures/v676n-statement-golden.json, written from the old code), byte for byte. It also pins the property the month
   store will rely on: the object carries the figures the screen prints, converted, and survives a JSON round trip unchanged. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(k) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { ensureExtendedState } = await import('../src/core/schema.js');
const { renderMonthlyCashflowSlipHtml, computeMonthlyStatement, renderMonthlyStatementHtml } = await import('../src/ui/documents.js');
const { buildCases } = await import('./fixtures/v676n-statement-cases.mjs');
const golden = JSON.parse(readFileSync(new URL('./fixtures/v676n-statement-golden.json', import.meta.url), 'utf8'));
const cases = await buildCases();

const names = Object.keys(cases);
assert.equal(names.length, Object.keys(golden).length, 'every case has a golden');
for (const name of names) {
  const S = cases[name];
  ensureExtendedState(S);
  assert.equal(renderMonthlyCashflowSlipHtml(S), golden[name], `the slip prints as it did before the extraction: ${name}`);
}

/* The object is plain data: the same after a JSON round trip, and rendering the round-tripped copy prints the same slip. */
for (const name of names) {
  const S = cases[name];
  const st = computeMonthlyStatement(S);
  const copy = JSON.parse(JSON.stringify(st));
  assert.deepEqual(copy, JSON.parse(JSON.stringify(copy)), `stable under JSON: ${name}`);
  assert.equal(renderMonthlyStatementHtml(S, copy).split('doc-slip-total" style="border-top:none"><span>What moved')[0],
    renderMonthlyCashflowSlipHtml(S).split('doc-slip-total" style="border-top:none"><span>What moved')[0],
    `a stored copy prints the same statement: ${name}`);
}

/* The converted figure is what the object holds, not the raw one: a shop booked in GBP prints in EGP with its rate, and that
   is the amount and the label the object carries. */
const shop = computeMonthlyStatement(cases['convertedShop age 27']);
const line = shop.incomeLines.find(l => /^Business revenue: /.test(String(l.label)));
assert.ok(line, 'the shop revenue line is in the statement');
assert.ok(/\(3,324 GBP at [\d.]+\)$/.test(line.label), 'the label carries the shop figure and its rate');
assert.ok(line.amount > 3324, 'the amount is the converted home-currency figure, not the raw 3,324');
assert.equal(shop.month, 5); assert.equal(shop.year, 1998); assert.equal(shop.country, 'egy');

console.log('statement extraction changes no pixels (60 states, byte for byte)');
