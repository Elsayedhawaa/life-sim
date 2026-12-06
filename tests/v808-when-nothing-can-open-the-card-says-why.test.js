/* v808 - WHEN NO WAY CAN OPEN IT, THE CARD DOES NOT PRINT A PRICE. The fallback in that state printed a headline computed
   beside the launch instead of read from it: the only figure on the card, at the moment the shop is furthest from openable,
   and the one figure nothing else on the screen could check. A figure nobody can press is the same class of fault as a button
   that refuses silently. The card says what is true and names the facts that make it true. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const bs = await import('../src/ui/businessScreens.js');

test('the sentence names the hours and the missing manager', () => {
  const s = bs.launchBlockerSentence({ hoursFree: 2, selfFullTimeOk: false, selfPartTimeOk: false, hasManager: false });
  assert.equal(s, 'No way to open this today: 2 h free a week, no manager to run it.');
});

test('the sentence names the money when that is what is short', () => {
  const s = bs.launchBlockerSentence({ hoursFree: 2, selfFullTimeOk: false, selfPartTimeOk: false, hasManager: false, shortText: '1,000 EGP' });
  assert.match(s, /1,000 EGP more than he has/, 'the amount and that it is what he lacks: ' + s);
});

test('with no fact to name it still says the one true thing and prints no figure', () => {
  const s = bs.launchBlockerSentence({});
  assert.equal(s, 'No way to open this today.');
  assert.ok(!/\d/.test(s), 'no figure in the sentence: ' + s);
});

test('a card that can open one way carries the figure and the parts, so the blocker is the only card without them', () => {
  const S = sc.createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
  sc.ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000;
  const flat = String(bs.renderLaunchScreen(S, be.findVentureRow(S, 'cafe'), {})).replace(/<[^>]+>/g, ' ').replace(/[\s\u00a0]+/g, ' ');
  assert.match(flat, /To open [\d,]+ EGP/, 'the figure is on the card when a way works');
  assert.ok(flat.includes('What the press takes'), 'and the parts with it');
  assert.ok(!flat.includes('Not openable yet'), 'and the blocker is not');
});

test('the served bundle carries both strings', () => {
  const bundle = readFileSync(new URL('../dist/world-life.bundle.js', import.meta.url), 'utf8');
  assert.ok(bundle.includes('Not openable yet'), 'the hero label is in the served bundle');
  assert.ok(bundle.includes('No way to open this today'), 'and the sentence it carries');
});
