/* v486 - THE CAUSE READS THE CAPACITY LINE BEFORE THE REPEAT RATE. A shop that had nobody on the floor told him its customers
   had stopped coming back, which sent him to win back trade that was never served. When the month's capacity rows show a post
   that needed hours and did not have them, that is the cause, and it names the post and both figures. The repeat-rate sentence
   keeps the genuine case: a staffed shop whose customers really did stop returning. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { distressCause } from '../src/systems/businessGrowth.js';

const S = createNewLifeState({ country: 'egy', seed: 11 }); ensureExtendedState(S);

test('v486: a post with no hours is the cause, named with its hours, not the customers', () => {
  const biz = { name: 'A shop', totalCapitalIn: 100000, capitalInvested: 100000, debtLocal: 0, repeatRate: 0.01, manager: null };
  const pl = { capacity: [{ role: 'chef', neededHours: 3, availableHours: 0, line: 'Nothing is served without a chef.' }] };
  const cause = distressCause(S, biz, pl);
  assert.match(cause, /chef/, 'the post is named');
  assert.match(cause, /3 hours/, 'the hours it needed are named');
  assert.match(cause, /had none/, 'and that it had none');
  assert.doesNotMatch(cause, /stopped coming back/, 'the customers are not blamed for a month nobody served');
});

test('v486: a post that had some hours still reads as short, with both figures', () => {
  const biz = { name: 'A shop', totalCapitalIn: 100000, capitalInvested: 100000, debtLocal: 0, repeatRate: 0.01 };
  const cause = distressCause(S, biz, { capacity: [{ role: 'waiter', neededHours: 40, availableHours: 12 }] });
  assert.match(cause, /waiter/);
  assert.match(cause, /40 hours/);
  assert.match(cause, /had 12/);
});

test('v486: a staffed shop whose customers really left still reads as the repeat rate', () => {
  const biz = { name: 'A shop', totalCapitalIn: 100000, capitalInvested: 100000, debtLocal: 0, repeatRate: 0.18 };
  const cause = distressCause(S, biz, { capacity: [{ role: 'chef', neededHours: 3, availableHours: 3 }] });
  assert.match(cause, /customers stopped coming back/);
  assert.match(cause, /18%/);
});

test('v486: the month it is called with is the month it reads, and lastPL is the fallback', () => {
  const biz = { name: 'A shop', totalCapitalIn: 100000, capitalInvested: 100000, debtLocal: 0, repeatRate: 0.4,
    lastPL: { capacity: [{ role: 'baker', neededHours: 6, availableHours: 0 }] } };
  assert.match(distressCause(S, biz), /baker/, 'a caller with no month in hand reads the last settled one');
  const cause = distressCause(S, biz, { capacity: [] });
  assert.match(cause, /months of losses/, 'an empty capacity list with a healthy repeat rate falls through to the plain answer');
});
