/* v799 - EACH ALTERNATIVE PRICES ITS OWN PRESS. The card carried one figure for every way of running the shop, priced from
   capital plus openingStockPlan's default shelf plus the district quote's rent and payroll, and the player read that figure as
   the price of the button he meant to press. So a player holding 700,000 read the full-time press and concluded he could not
   open a cafe, when the part-time press he would take costs 677,891 and he could. The headline and the parts under it are the
   launch's own ledger now, and every row is quoted with the unit, the shelf and the way its own button carries, so the price on
   a row is the bill that row's button takes. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { findVentureRow, createBusiness } = await import('../src/systems/businessEngine.js');
const { renderLaunchScreen } = await import('../src/ui/businessScreens.js');

const fresh = () => {
  const S = createNewLifeState({ country: 'egy', seed: 23 }); ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 6; S.money.cash = 5e8;
  return S;
};
const card = S => String(renderLaunchScreen(S, { ...findVentureRow(S, 'cafe'), lastPL: null }, {}));
const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/[\s\u00a0]+/g, ' ');
const headlineOf = html => Number((plain(html).match(/To open ([\d,]+) EGP/) || [])[1].replace(/,/g, ''));
/* press a row exactly as its button carries it, and read the cash that left */
const pressRow = tag => {
  const at = n => (tag.match(new RegExp(' data-' + n + '="([^"]*)"')) || [])[1];
  const S = fresh(); const before = S.money.cash;
  const opts = { mode: at('mode'), runBy: at('runby') };
  if (at('district')) opts.district = at('district');
  if (at('unit')) { opts.unitId = at('unit'); opts.unitLabel = at('unit-label'); opts.unitRent = Number(at('unit-rent')); opts.rentUpfrontLocal = Number(at('unit-rent')); opts.unitCondition = Number(at('unit-cond')); }
  opts.stockMonthUnits = Number(at('stock-month')) || 0;
  const out = createBusiness(S, 'cafe', 'Fixture Launch', opts);
  return out && out.ok !== false ? Math.round(before - S.money.cash) : null;
};
const buttons = html => [...html.matchAll(/<button class="bd-mini" data-action="launch-business"[^>]*>/g)].map(m => m[0]);

test('the headline is what the full-time button takes, to the pound', () => {
  const html = card(fresh());
  const fullTime = buttons(html).find(t => /data-mode="full_time" data-runby="self"/.test(t));
  const paid = pressRow(fullTime);
  assert.ok(paid > 0, 'the full-time launch runs in this state');
  assert.equal(headlineOf(html), paid, 'the headline is the press it describes');
});

test('the parts under the headline add up to the headline', () => {
  const html = card(fresh());
  const flat = plain(html); const at = flat.indexOf('What the press takes');
  assert.ok(at >= 0, 'the card names the parts of the bill');
  const note = flat.slice(at, at + 400).split(/No street picked|Where it trades|How you run it/)[0];
  const parts = [...note.matchAll(/([\d,]+) EGP/g)].map(m => Number(m[1].replace(/,/g, '')));
  assert.equal(parts.length, 4, 'stock, hiring, rent and the capital it holds: ' + note.slice(0, 200));
  assert.equal(parts.reduce((a, b) => a + b, 0), headlineOf(html), 'the four parts are the headline');
});

test('each way prices its own press, not the first one that works', () => {
  const html = card(fresh());
  const shown = [...plain(html).matchAll(/([\d,]+) EGP to open/g)].map(m => Number(m[1].replace(/,/g, '')));
  const paid = {};
  for (const t of buttons(html)) {
    const mode = (t.match(/data-mode="([^"]*)"/) || [])[1], runBy = (t.match(/data-runby="([^"]*)"/) || [])[1];
    paid[`${mode}:${runBy}`] = pressRow(t);
  }
  assert.ok(paid['part_time:self'] > 0, 'the part-time launch runs in this state');
  assert.ok(shown.includes(paid['full_time:self']), 'the full-time row names the full-time press');
  assert.ok(shown.includes(paid['part_time:self']), 'the part-time row names the part-time press');
  assert.notEqual(paid['part_time:self'], paid['full_time:self'], 'the two presses differ, so one figure cannot serve both');
});

test('the parts and the row prices survive a full ledger', () => {
  /* the ledger is newest first and capped at 400 lines, so on a save that has been played for a while its length stops
     growing and a count taken before the launch says nothing about what the launch wrote. This is the state his own save is
     in, and it took the parts and every row price off the card. */
  const S = fresh();
  S.ledger = Array.from({ length: 400 }, (_, i) => ({ label: 'old line ' + i, delta: -1, category: 'general' }));
  const html = card(S);
  const flat = plain(html);
  assert.ok(flat.includes('What the press takes'), 'the card still names the parts: ' + flat.slice(0, 200));
  const rows = [...flat.matchAll(/([\d,]+) EGP to open/g)].map(m => Number(m[1].replace(/,/g, '')));
  assert.ok(rows.length >= 2, 'the way rows still name their own press: ' + JSON.stringify(rows));
  assert.ok(rows.includes(headlineOf(html)), 'the headline is still one of the presses on a row');
});
