// W123: the uncle-investment stake is a durable chain, not a vanishing cost.
// The sequel amounts must come from the RECORDED cashDelta, never a fresh draw.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ALL_RANDOM_LIFE_EVENTS, resolveEventCtx, eventGatePasses } from '../src/systems/eventEngine.js';

const evRoot = ALL_RANDOM_LIFE_EVENTS.find((e) => e.id === 'ev_family_uncle_investment');
const evL2 = ALL_RANDOM_LIFE_EVENTS.find((e) => e.id === 'ev_family_uncle_investment_l2');
const evL3 = ALL_RANDOM_LIFE_EVENTS.find((e) => e.id === 'ev_family_uncle_investment_l3');
assert.ok(evRoot && evL2 && evL3, 'all three chain events registered');

function life(seed) {
  const s = createNewLifeState({ country: 'gbr', seed });
  ensureExtendedState(s);
  s.player.age = 35;
  s.money.cash = 1e7;
  return s;
}

/* 1. The parent scene names a generated uncle and persists him only on invest. */
{
  const s = life(11);
  const sc = evRoot.build(s, resolveEventCtx(s, evRoot));
  const m = sc.text.match(/Your uncle (\w+) has a business idea/);
  assert.ok(m, 'the uncle is named in the scene text');
  const cashBefore = s.money.cash;
  sc.choices[0].effect(s);
  const invested = cashBefore - s.money.cash;
  assert.ok(invested > 0, 'investing costs real cash');
  assert.equal(s.extendedKin?.shopUncle?.firstName, m[1], 'the same uncle is persisted');
  const s2 = life(11);
  const sc2 = evRoot.build(s2, resolveEventCtx(s2, evRoot));
  sc2.choices[1].effect(s2);
  assert.equal(s2.extendedKin, undefined, 'asking for numbers creates no stake record');
}

/* 2. The l2 gate needs the recorded invest choice, at least 12 months back. */
{
  const s = life(3);
  s.year = 2027; s.month = 3;
  assert.equal(eventGatePasses(evL2, s), false, 'no outcome, no sequel');
  s.eventOutcomes = { ev_family_uncle_investment: { eventId: 'ev_family_uncle_investment', year: 2026, month: 3, turn: 0, choiceIndex: 2, choiceLabel: 'Say no', participants: {}, cashDelta: 0 } };
  assert.equal(eventGatePasses(evL2, s), false, 'a refusal grows no sequel');
  s.eventOutcomes.ev_family_uncle_investment.choiceIndex = 0;
  s.eventOutcomes.ev_family_uncle_investment.cashDelta = -12345;
  s.eventOutcomes.ev_family_uncle_investment.year = 2026; s.eventOutcomes.ev_family_uncle_investment.month = 9;
  assert.equal(eventGatePasses(evL2, s), false, 'six months is too soon');
  s.eventOutcomes.ev_family_uncle_investment.year = 2026; s.eventOutcomes.ev_family_uncle_investment.month = 3;
  assert.equal(eventGatePasses(evL2, s), true, 'recorded invest choice 12 months back opens the sequel');
}

/* 3. l2 pays against the RECORDED amount on every branch, and settles or routes. */
{
  const AMOUNT = 12345;
  let thriving = null, struggling = null;
  for (let seed = 1; seed <= 400 && (!thriving || !struggling); seed++) {
    const s = life(seed);
    s.eventOutcomes = { ev_family_uncle_investment: { eventId: 'ev_family_uncle_investment', year: s.year - 1, month: s.month, turn: 0, choiceIndex: 0, choiceLabel: 'Invest', participants: {}, cashDelta: -AMOUNT } };
    s.extendedKin = { shopUncle: { firstName: 'Testuncle', investedYear: s.year - 1, investedMonth: s.month } };
    const sc = evL2.build(s, resolveEventCtx(s, evL2));
    assert.ok(sc.text.includes('Testuncle'), 'the sequel names the same uncle');
    if (/footing/.test(sc.text)) thriving = { s, sc }; else struggling = { s, sc };
  }
  assert.ok(thriving && struggling, 'both l2 branches reachable across seeds');
  {
    const { s, sc } = thriving;
    const before = s.money.cash;
    sc.choices[0].effect(s);
    const gain = s.money.cash - before;
    assert.ok(gain >= AMOUNT * 1.2 && gain <= AMOUNT * 1.6, `buyout ${gain} within 120-160% of the recorded ${AMOUNT}`);
    assert.equal(s.loanSettlements?.ev_family_uncle_investment?.how, 'repaid_with_profit', 'stake settled');
  }
  {
    const { s, sc } = thriving;
    const s3 = life(7);
    s3.eventOutcomes = { ev_family_uncle_investment: { year: s3.year - 1, month: s3.month, turn: 0, choiceIndex: 0, choiceLabel: 'Invest', participants: {}, cashDelta: -AMOUNT } };
    const sc3 = evL2.build(s3, resolveEventCtx(s3, evL2));
    const before = s3.money.cash;
    sc3.choices[sc3.choices.length - 1].effect(s3); // let it ride / stand by him
    if (/footing/.test(sc3.text)) {
      assert.equal(s3.money.cash, before, 'letting it ride moves no money');
      assert.equal(s3.loanSettlements, undefined, 'letting it ride does not settle');
    }
  }
  {
    const { s, sc } = struggling;
    const before = s.money.cash;
    sc.choices[0].effect(s);
    const back = s.money.cash - before;
    assert.ok(back >= AMOUNT * 0.2 && back <= AMOUNT * 0.5, `recovery ${back} within 20-50% of the recorded ${AMOUNT}`);
    assert.equal(s.loanSettlements?.ev_family_uncle_investment?.how, 'partial_recovery');
    const s4 = life(9);
    s4.eventOutcomes = { ev_family_uncle_investment: { year: s4.year - 1, month: s4.month, turn: 0, choiceIndex: 0, choiceLabel: 'Invest', participants: {}, cashDelta: -AMOUNT } };
    let sc4 = evL2.build(s4, resolveEventCtx(s4, evL2));
    for (let seed = 10; /footing/.test(sc4.text) && seed <= 400; seed++) {
      const t = life(seed);
      t.eventOutcomes = { ev_family_uncle_investment: { year: t.year - 1, month: t.month, turn: 0, choiceIndex: 0, choiceLabel: 'Invest', participants: {}, cashDelta: -AMOUNT } };
      s4 = t; sc4 = evL2.build(s4, resolveEventCtx(s4, evL2));
    }
    assert.ok(!/footing/.test(sc4.text), 'found a struggling build');
    const before4 = s4.money.cash;
    sc4.choices[1].effect(s4);
    assert.equal(s4.money.cash, before4, 'standing by him recovers nothing');
    assert.equal(s4.loanSettlements?.ev_family_uncle_investment?.how, 'written_off');
  }
}

/* 4. l3 only follows the let-it-ride branch, pays against the recorded amount, settles. */
{
  const AMOUNT = 12345;
  const mk = (seed, choiceIndex = 1, monthsBack = 12) => {
    const s = life(seed);
    s.eventOutcomes = {
      ev_family_uncle_investment: { year: s.year - 2, month: s.month, turn: 0, choiceIndex: 0, choiceLabel: 'Invest', participants: {}, cashDelta: -AMOUNT },
      ev_family_uncle_investment_l2: { year: s.year - 1, month: s.month, turn: 0, choiceIndex, choiceLabel: 'x', participants: {}, cashDelta: 0 },
    };
    return s;
  };
  assert.equal(eventGatePasses(evL3, mk(5, 0)), false, 'taking the l2 buyout grows no l3');
  assert.equal(eventGatePasses(evL3, mk(5, 1)), true, 'letting it ride opens l3');
  let win = null, loss = null;
  for (let seed = 1; seed <= 400 && (!win || !loss); seed++) {
    const s = mk(seed);
    const sc = evL3.build(s, resolveEventCtx(s, evL3));
    if (/queue outside/.test(sc.text)) win = { s, sc }; else loss = { s, sc };
  }
  assert.ok(win && loss, 'both l3 branches reachable across seeds');
  {
    const before = win.s.money.cash;
    win.sc.choices[0].effect(win.s);
    const gain = win.s.money.cash - before;
    assert.ok(gain >= AMOUNT * 2.0 && gain <= AMOUNT * 2.6, `l3 buyout ${gain} within 200-260% of the recorded ${AMOUNT}`);
    assert.equal(win.s.loanSettlements?.ev_family_uncle_investment?.how, 'repaid_big');
  }
  {
    const before = loss.s.money.cash;
    loss.sc.choices[0].effect(loss.s);
    assert.equal(loss.s.money.cash, before, 'a total loss moves no money');
    assert.equal(loss.s.loanSettlements?.ev_family_uncle_investment?.how, 'lost');
  }
}

console.log('PASS w123-uncle-stake');
