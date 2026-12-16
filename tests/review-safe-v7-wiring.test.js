/* Review-safe v7 wiring, extracted from the manual stack's
   review-phase4 spouse-untold-spending and slop-cut sections, plus the
   boss-ask and child age-gate wiring in the same slice. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { formatMoney } from '../src/data/countries.js';
import { tickSpouseUntoldSpending } from '../src/systems/spouseAutonomy.js';
import { tickPeopleAutonomy } from '../src/systems/peopleAutonomy.js';
import { pruneMemories } from '../src/systems/npcMemory.js';
import { eventGatePasses } from '../src/systems/eventEngine.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };

function life(seed = 7) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1990, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.pacing = 'monthly';
  S.player.age = 36; S.age = 36;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* A spouse buys something without asking: the ledger names it and the
   journal says the whole thing in one sentence. */
{
  let spent = null;
  for (let seed = 1; seed <= 40 && !spent; seed++) {
    const S = life(seed);
    const sp = { id: 'sp1', firstName: 'Mona', fullName: 'Mona Test', alive: true,
      gender: 'f', age: 34, residenceCountry: 'egy', rel: { affection: 70, trust: 70 },
      vitals: { happiness: 70 }, career: { title: 'Teacher', monthlyIncomeNative: 5000 } };
    S.people[sp.id] = sp; S.relations.spouseIds = [sp.id];
    S.money.cash = 500000;
    const cash0 = S.money.cash;
    tickSpouseUntoldSpending(S);
    if (S.money.cash < cash0) spent = { S, sp, cash0 };
  }
  assert.ok(spent, 'a spouse with spare money and low thrift sometimes buys without asking');
  assert.equal(spent.sp.untoldSpending.length, 1, 'the untold purchase is recorded once');
  const buy = spent.sp.untoldSpending[0];
  assert.equal(spent.cash0 - spent.S.money.cash, buy.costLocal, 'the shared cash falls by exactly the price paid');
  assert.ok(spent.S.ledger.some(l => l.label === `Mona bought ${buy.thing}`),
    'the ledger names the spouse and the thing bought');
  const line = spent.S.journal.map(j => j.text).find(t => t.startsWith('You saw it in the ledger:'));
  assert.equal(line,
    `You saw it in the ledger: Mona bought ${buy.thing} for ${formatMoney(buy.costLocal, 'egy')} without asking first.`);
}

/* Small moments fade quietly: no forgotten-moments count is kept. */
{
  const person = { rel: { memoriesForgotten: { count: 5 },
    memories: Array.from({ length: 7 }, (_, i) => ({ kind: 'small', summary: 'm' + i, weight: 1 })) } };
  pruneMemories(person);
  assert.equal(person.rel.memoriesForgotten, undefined, 'the forgotten-moments count is no longer kept');
}

/* A boss ask left in the people circle is cleared with no penalty,
   because no people card ever renders it. */
{
  const S = life(11);
  const boss = createPerson(S, { age: 45, gender: 'm', role: 'boss', nationality: 'egy' });
  S.people[boss.id] = boss;
  boss.mind = { ...(boss.mind || {}), pending: { kind: 'money', at: S.year * 12 + S.month - 6 } };
  const affection = boss.rel.affection;
  tickPeopleAutonomy(S);
  assert.equal(boss.mind.pending, null, 'the invisible boss ask is cleared');
  assert.equal(boss.rel.affection, affection, 'clearing the invisible boss ask costs no affection');
}

/* No age gate written means an adult card. */
{
  const S = life(13);
  S.player.age = 10;
  assert.equal(eventGatePasses({ gates: {} }, S), false, 'a child does not get a card with no age gate written');
  assert.equal(eventGatePasses({ gates: { minAge: 6, maxAge: 17 } }, S), true, 'a child gets a card written for a child');
  S.player.age = 30;
  assert.equal(eventGatePasses({ gates: {} }, S), true, 'an adult still gets the card with no age gate written');
}

console.log('v7 wiring: untold spouse spending is named in the ledger, small moments fade quietly, invisible boss asks clear free, and ungated cards are adult cards.');
