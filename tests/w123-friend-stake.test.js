// W123: the friend-business stake is a durable chain bound to the RECORDED
// friend and the RECORDED amount — never the first living friend of the day.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { ALL_RANDOM_LIFE_EVENTS, resolveEventCtx, eventGatePasses } from '../src/systems/eventEngine.js';

const evRoot = ALL_RANDOM_LIFE_EVENTS.find((e) => e.id === 'ev_friend_business_invest');
const evL2 = ALL_RANDOM_LIFE_EVENTS.find((e) => e.id === 'ev_friend_business_invest_l2');
const evL3 = ALL_RANDOM_LIFE_EVENTS.find((e) => e.id === 'ev_friend_business_invest_l3');
assert.ok(evRoot && evL2 && evL3, 'all three chain events registered');

function life(seed) {
  const s = createNewLifeState({ country: 'gbr', seed });
  ensureExtendedState(s);
  s.player.age = 35;
  s.money.cash = 1e7;
  const f1 = createPerson(s, { firstName: 'Firstpal', role: 'friend', age: 34, nationality: 'gbr', residenceCountry: 'gbr' });
  const f2 = createPerson(s, { firstName: 'Secondpal', role: 'friend', age: 36, nationality: 'gbr', residenceCountry: 'gbr' });
  s.people[f1.id] = f1; s.people[f2.id] = f2;
  s.relations.friendIds.push(f1.id, f2.id);
  return { s, f1, f2 };
}

/* 1. The parent pins the friend it built around. */
{
  const { s, f1, f2 } = life(11);
  const sc = evRoot.build(s, resolveEventCtx(s, evRoot));
  assert.ok([f1.id, f2.id].includes(sc.eventParticipantIds?.friend), 'a real friend is pinned');
  const pinned = s.people[sc.eventParticipantIds.friend];
  assert.ok(sc.text.includes(pinned.firstName), 'the scene text names the pinned friend');
  const cashBefore = s.money.cash;
  sc.choices[0].effect(s);
  assert.ok(cashBefore - s.money.cash > 0, 'investing costs real cash');
  sc.choices[1].effect(s); // engine wrapper would no-op on resolutionKey; direct call is fine for the cheer path's deed
}

/* 2. The l2 gate needs the recorded invest choice, 12+ months back, friend alive. */
{
  const { s, f2 } = life(3);
  s.eventOutcomes = { ev_friend_business_invest: { eventId: 'ev_friend_business_invest', year: s.year - 1, month: s.month, turn: 0, choiceIndex: 0, choiceLabel: 'Invest', participants: { friend: f2.id }, cashDelta: -7777 } };
  assert.equal(eventGatePasses(evL2, s), true, 'recorded invest choice opens the sequel');
  s.eventOutcomes.ev_friend_business_invest.choiceIndex = 1;
  assert.equal(eventGatePasses(evL2, s), false, 'cheering grows no sequel');
  s.eventOutcomes.ev_friend_business_invest.choiceIndex = 0;
  s.people[f2.id].alive = false;
  assert.equal(eventGatePasses(evL2, s), false, 'a dead founder grows no sequel (stake left unsettled, disclosed)');
}

/* 3. l2 names the RECORDED friend, not the first friend in the list. */
{
  const { s, f1, f2 } = life(5);
  s.eventOutcomes = { ev_friend_business_invest: { year: s.year - 1, month: s.month, turn: 0, choiceIndex: 0, choiceLabel: 'Invest', participants: { friend: f2.id }, cashDelta: -7777 } };
  const sc = evL2.build(s, resolveEventCtx(s, evL2));
  assert.ok(sc.text.includes('Secondpal'), 'the sequel names the recorded friend');
  assert.ok(!sc.text.includes('Firstpal'), 'the sequel never switches to the first living friend');
}

/* 4. l2/l3 amounts derive from the RECORDED amount on every branch; ledger settles. */
{
  const AMOUNT = 7777;
  const mkL2 = (seed) => {
    const { s, f2 } = life(seed);
    s.eventOutcomes = { ev_friend_business_invest: { year: s.year - 1, month: s.month, turn: 0, choiceIndex: 0, choiceLabel: 'Invest', participants: { friend: f2.id }, cashDelta: -AMOUNT } };
    return s;
  };
  let works = null, folds = null;
  for (let seed = 1; seed <= 400 && (!works || !folds); seed++) {
    const s = mkL2(seed);
    const sc = evL2.build(s, resolveEventCtx(s, evL2));
    if (/Is Working/.test(sc.title)) works = { s, sc }; else folds = { s, sc };
  }
  assert.ok(works && folds, 'both l2 branches reachable across seeds');
  {
    const before = works.s.money.cash;
    works.sc.choices[0].effect(works.s);
    const gain = works.s.money.cash - before;
    assert.ok(gain >= AMOUNT * 1.3 && gain <= AMOUNT * 1.7, `buyout ${gain} within 130-170% of the recorded ${AMOUNT}`);
    assert.equal(works.s.loanSettlements?.ev_friend_business_invest?.how, 'repaid_with_profit');
  }
  {
    const s = mkL2(8);
    const sc = evL2.build(s, resolveEventCtx(s, evL2));
    const before = s.money.cash;
    sc.choices[sc.choices.length - 1].effect(s);
    if (/Is Working/.test(sc.title)) {
      assert.equal(s.money.cash, before, 'staying in moves no money');
      assert.equal(s.loanSettlements, undefined, 'staying in does not settle');
    }
  }
  {
    const before = folds.s.money.cash;
    folds.sc.choices[0].effect(folds.s);
    const back = folds.s.money.cash - before;
    assert.ok(back >= AMOUNT * 0.2 && back <= AMOUNT * 0.5, `recovery ${back} within 20-50% of the recorded ${AMOUNT}`);
    assert.equal(folds.s.loanSettlements?.ev_friend_business_invest?.how, 'partial_recovery');
  }
}
{
  const AMOUNT = 7777;
  const mk = (seed, choiceIndex = 1) => {
    const { s, f2 } = life(seed);
    s.eventOutcomes = {
      ev_friend_business_invest: { year: s.year - 2, month: s.month, turn: 0, choiceIndex: 0, choiceLabel: 'Invest', participants: { friend: f2.id }, cashDelta: -AMOUNT },
      ev_friend_business_invest_l2: { year: s.year - 1, month: s.month, turn: 0, choiceIndex, choiceLabel: 'x', participants: { friend: f2.id }, cashDelta: 0 },
    };
    return s;
  };
  assert.equal(eventGatePasses(evL3, mk(5, 0)), false, 'taking the l2 buyout grows no l3');
  assert.equal(eventGatePasses(evL3, mk(5, 1)), true, 'staying in opens l3');
  let win = null, loss = null;
  for (let seed = 1; seed <= 400 && (!win || !loss); seed++) {
    const s = mk(seed);
    const sc = evL3.build(s, resolveEventCtx(s, evL3));
    if (/Sells the Business/.test(sc.title)) win = { s, sc }; else loss = { s, sc };
  }
  assert.ok(win && loss, 'both l3 branches reachable across seeds');
  {
    const before = win.s.money.cash;
    win.sc.choices[0].effect(win.s);
    const gain = win.s.money.cash - before;
    assert.ok(gain >= AMOUNT * 2.0 && gain <= AMOUNT * 2.6, `l3 payout ${gain} within 200-260% of the recorded ${AMOUNT}`);
    assert.equal(win.s.loanSettlements?.ev_friend_business_invest?.how, 'repaid_big');
  }
  {
    const before = loss.s.money.cash;
    loss.sc.choices[0].effect(loss.s);
    assert.equal(loss.s.money.cash, before, 'a total loss moves no money');
    assert.equal(loss.s.loanSettlements?.ev_friend_business_invest?.how, 'lost');
  }
}

console.log('PASS w123-friend-stake');
