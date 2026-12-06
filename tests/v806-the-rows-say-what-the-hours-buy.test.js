/* v806 - THE HOURS ARE WHY THE PART-TIME WAY EXISTS. His week is capped and the hours go to shops oldest first, so 18 hours is
   not a smaller version of 40: it is the only way he runs a second shop himself, and the 22 it leaves him are the benefit the
   row never mentioned. The manager row costs him none of his week, and it speaks for a manager he has actually picked: a name
   and a price for someone he never chose is a promise the card cannot keep. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const bs = await import('../src/ui/businessScreens.js');

const card = (ui = {}) => {
  const S = sc.createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
  sc.ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000;
  const html = String(bs.renderLaunchScreen(S, be.findVentureRow(S, 'cafe'), ui));
  return { html, rows: [...html.matchAll(/<div class="bd-way">[\s\S]*?<\/div>/g)].map(m => m[0]) };
};
const flat = h => h.replace(/<[^>]+>/g, ' ').replace(/[\s\u00a0]+/g, ' ');

test('the part-time row states the hours it takes and the ones it gives back', () => {
  const { rows } = card();
  const partTime = flat(rows[1]);
  assert.ok(partTime.includes(`${be.BUSINESS_PART_TIME_HOURS} h of your ${be.BUSINESS_FULL_TIME_HOURS}`), 'the hours against his full week: ' + partTime);
  assert.ok(partTime.includes(`${be.BUSINESS_FULL_TIME_HOURS - be.BUSINESS_PART_TIME_HOURS} left`), 'and what it leaves him: ' + partTime);
});

test('the manager row carries no name and no price until a manager is picked', () => {
  const { rows } = card();
  const manager = flat(rows[2]);
  assert.ok(!/\d+ EGP to open/.test(manager), 'no press is quoted for a manager he has not chosen: ' + manager);
  assert.ok(/Choose a manager/.test(manager), 'the row says to choose one: ' + manager);
  const { rows: after } = card({ bizLaunchMgr_cafe: { name: 'Fixture Manager', skill: 60, wage: 12000, loyalty: 50, personId: 'p_fix' } });
  assert.ok(/Fixture Manager/.test(flat(after[2])), 'a picked manager is named on his row: ' + flat(after[2]));
  assert.ok(/\d+ EGP to open/.test(flat(after[2])), 'and his row carries its press: ' + flat(after[2]));
});
