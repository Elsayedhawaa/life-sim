// Life tab duplicates have one owner each; the Your Progress milestone
// ladder and the What Is At Stake panel stay; People actionable cards
// render above the decorative portrait wall.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');

const s = createNewLifeState({ country: 'egy', seed: 77, birthYear: 1996 });
ensureExtendedState(s);
s.player.age = 30; s.year = 2026; s.money.cash = 10000000;
s.player.religion = 'muslim'; s.credentials.zakatLastYearPaid = 2020;
s.career.employed = true;
s.career.job = { id: 'x', track: 'bpo', level: 0, title: 'Advisor', employer: 'Vodafone Egypt', monthlyGross: 20000, monthsInRole: 14, performance: 80, leave: { annualDays: 21, usedDays: 0, year: 2026, extraDays: 0 } };

const life = v.renderLifeTabHtml(s, {});
const count = re => (life.match(re) || []).length;
assert.equal(count(/data-action="pay-zakat"/g), 1, 'exactly one pay-zakat button on Life tab');
assert.equal(count(/Legacy Score: \d+\/100/g), 1, 'exactly one Legacy Score: pill');
assert.ok(life.includes('Your Progress'), 'Your Progress panel present');
assert.ok(life.includes('milestones earned'), 'milestone ladder present');
assert.ok(life.includes('What Is At Stake Right Now'), 'What Is At Stake panel present');
assert.ok(life.includes('Why your Legacy Score is'), 'goals card copy kept');
assert.ok(life.includes('your Legacy Score as it stands today'), 'goals card copy kept');

const people = v.renderPeopleTabHtml(s, {});
const cards = people.indexOf('npc-grid');
const wall = people.indexOf('pw-wall');
assert.ok(cards >= 0 && wall >= 0, 'both person cards and portrait wall render');
assert.ok(cards < wall, 'actionable person cards above portrait wall');

console.log('life-tab duplicates and people order ok');
