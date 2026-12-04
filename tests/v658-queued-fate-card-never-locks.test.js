/* v658 - answering one business fate card must not lock the next queued card for the same person.
   His save (audit, Jun 1998): two money-losing businesses queue two spouse cards in one month. Answering the first moves the
   spouse's affection, which the second card's snapshot compares, so the second came up with every choice disabled and the
   month blocked behind "Answer the decision first". Red before: after the first answer the active card has no enabled choice. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, queueScene } from '../src/core/schema.js';
import { resolveActiveSceneChoice, settleActiveScene, fateCardHasNoWayForward } from '../src/core/gameLoop.js';
import { buildSpouseReactionScene } from '../src/systems/businessFate.js';

function life() {
  const S = createNewLifeState({ country: 'egy', seed: 90210, birthYear: 1970 });
  ensureExtendedState(S);
  S.pacing = 'monthly'; S.player.age = 30; S.player.birthYear = S.year - 30; S.activeScene = null; S.sceneQueue = [];
  S.people.p_901 = { id: 'p_901', firstName: 'Hoda', familyName: 'Fahmy', fullName: 'Hoda Fahmy', gender: 'f', age: 30, birthYear: S.year - 30, birthMonth: 3, alive: true, role: 'spouse', relationLabel: 'Wife', nationality: 'egy', citizenships: ['egy'], residenceCountry: 'egy', city: 'Alexandria' };
  S.relations.spouseIds = ['p_901'];
  ensureExtendedState(S);
  S.people.p_901.rel.affection = 60;
  const mk = (id, name) => ({ id, name, country: 'egy', figuresCurrency: 'egy', monthlyRev: 1000, monthlyCost: 2000, debtLocal: 0, monthsLosing: 3, capitalInvested: 5000, misses: 0, dead: false });
  S.career.businesses = [mk('b_1', 'Hawaa Tech'), mk('b_2', 'Hawaa Specialty')];
  return S;
}
const pressable = (S, sc) => sc.choices.some(c => typeof c.available !== 'function' || c.available(S));

for (const pick of [0, 1]) { /* both answers move affection, so both orders must leave the second card answerable */
  const S = life();
  const c1 = buildSpouseReactionScene(S, S.career.businesses[0], S.people.p_901);
  const c2 = buildSpouseReactionScene(S, S.career.businesses[1], S.people.p_901);
  S.activeScene = c1; S.sceneQueue = [c2]; c2.urgent = true;
  const before = S.people.p_901.rel.affection;
  const r = resolveActiveSceneChoice(S, pick);
  assert.equal(r.ok, true);
  assert.notEqual(S.people.p_901.rel.affection, before, 'the first answer moved affection');
  assert.ok(S.activeScene, 'the second card is the open card');
  assert.match(S.activeScene.title, /Hawaa Specialty/);
  assert.ok(pressable(S, S.activeScene), 'the second card has at least one enabled choice');
  assert.equal(fateCardHasNoWayForward(S, S.activeScene), false);
  const r2 = resolveActiveSceneChoice(S, 0);
  assert.equal(r2.ok, true, 'and it can be answered');
  assert.equal(S.career.businessFateReplies.SpouseReaction_b_2, true, 'the second firing is used once');
}

/* The guarantee: whatever is open when the screen is drawn has an enabled choice, or is gone with a line that says so. */
{
  const S = life();
  const dead = buildSpouseReactionScene(S, S.career.businesses[0], S.people.p_901);
  dead.choices = dead.choices.map(c => ({ ...c, available: () => false }));
  S.activeScene = dead; S.sceneQueue = [];
  settleActiveScene(S);
  assert.ok(!S.activeScene, 'a card with no enabled choice is never left open');
  assert.ok(S.journal.some(j => /could be chosen|Circumstances changed|set aside/.test(JSON.stringify(j))), 'a line says what happened');
}
/* a non-fate card with every choice gated shut (the trainers shape: both need cash) */
{
  const S = life();
  const price = 5000;
  S.money.cash = -200;
  S.activeScene = { key: 'ev_child_wants_trainers', baseId: 'ev_child_wants_trainers', category: 'children', title: 'Sami Wants the Expensive Trainers', text: 'x',
    choices: [{ label: 'Buy', available: st => st.money.cash >= price, effect() {} }, { label: 'Cheaper', available: st => st.money.cash >= 100, effect() {} }] };
  S.sceneQueue = [];
  settleActiveScene(S);
  assert.ok(!S.activeScene, 'the unpayable trainers card is not left open');
  assert.ok(S.journal.some(j => /Expensive Trainers/.test(JSON.stringify(j))), 'the line names the card');
}
/* the next card is promoted when one is dropped */
{
  const S = life();
  const bad = { key: 'k1', baseId: 'k1', title: 'Locked', text: 'x', choices: [{ label: 'a', available: () => false, effect() {} }] };
  const good = { urgent: true, key: 'k2', baseId: 'k2', title: 'Fine', text: 'y', choices: [{ label: 'b', effect() {} }] };
  S.activeScene = bad; S.sceneQueue = [good];
  settleActiveScene(S);
  assert.equal(S.activeScene && S.activeScene.title, 'Fine');
}
console.log('A queued fate card is rebuilt when the card before it moves affection, and no open card is ever fully locked.');

/* the real trainers card, cash below both prices: the free deferral is enabled, costs nothing, banks nothing */
{
  const { EVENTS } = await import('../src/data/eventsEverydayFamily.js').then(m => ({ EVENTS: m.EVENT_DEFS || m.EVENTS || m.default || Object.values(m).find(Array.isArray) }));
  const def = EVENTS.find(e => e.id === 'ev_child_wants_trainers');
  assert.ok(def, 'found the trainers event');
  const S = life();
  S.people.p_900 = { id: 'p_900', firstName: 'Yara', familyName: 'Fahmy', fullName: 'Yara Fahmy', gender: 'f', age: 6, birthYear: S.year - 6, alive: true, role: 'child', relationLabel: 'Daughter', rel: { affection: 70 }, vitals: { happiness: 50 } };
  S.relations.childIds = ['p_900'];
  S.money.cash = -500;
  const sc = def.build(S, { child: S.people.p_900, people: { child: S.people.p_900 } });
  assert.ok(sc.choices.length >= 3, 'a third, free choice exists');
  const en = sc.choices.filter(c => typeof c.available !== 'function' || c.available(S));
  assert.equal(en.length, 1, 'at negative cash only the deferral is enabled');
  assert.match(en[0].label, /Not this month/);
  const cash = S.money.cash, aff = S.people.p_900.rel.affection, n = S.journal.length;
  en[0].effect(S);
  assert.equal(S.money.cash, cash, 'nothing spent'); assert.equal(S.people.p_900.rel.affection, aff, 'no affection moved');
  assert.ok(S.journal.length > n, 'the moment is journalled');
}
