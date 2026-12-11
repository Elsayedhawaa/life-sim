import assert from 'node:assert/strict';
import '../src/systems/eventEngine.js';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import { eventGatePasses, getRandomLifeEventById, resolveEventCtx } from '../src/systems/eventEngine.js';

let checks = 0;
const ok = (v, m) => { assert.ok(v, m); checks++; };
const ev = getRandomLifeEventById('ev_money_inheritance_small');

function state() {
  const S = createNewLifeState({ country: 'egy', birthYear: 1986, seed: 7 });
  ensureExtendedState(S);
  S.country = 'egy'; S.homeCountry = 'egy'; S.year = 2026; S.month = 6;
  S.player.age = 40; S.money.cash = 100000; S.money.savings = 0;
  S.relations.motherId = null; S.relations.fatherId = null;
  return S;
}
function parent(S, role, firstName, alive = true) {
  const p = createPerson(S, { role, age: 68, firstName });
  p.alive = alive; p.residenceCountry = S.country;
  S.people[p.id] = p;
  S.relations[role === 'mother' ? 'motherId' : 'fatherId'] = p.id;
  return p;
}
const scene = S => ev.build(S, resolveEventCtx(S, ev));
const share = S => scene(S).choices.find(c => c.label.startsWith('Share it with'));

/* No living parent: the letter still arrives, no share choice invented. */
{
  const S = state(); parent(S, 'mother', 'Fatma', false); parent(S, 'father', 'Hassan', false);
  ok(eventGatePasses(ev, S, { ignoreHistory: true }), 'inheritance fires with both parents dead');
  ok(!share(S), 'no share choice with no living parent');
  ok(scene(S).choices.length === 2, 'save and debt choices remain');
}
/* One living parent: share names only her, journal names only her. */
{
  const S = state(); parent(S, 'mother', 'Fatma'); parent(S, 'father', 'Hassan', false);
  ok(eventGatePasses(ev, S, { ignoreHistory: true }), 'inheritance fires with one parent living');
  const c = share(S);
  ok(c && c.label === 'Share it with Fatma', `share label names living mother only: ${c?.label}`);
  c.effect(S);
  const line = S.journal.map(j => JSON.stringify(j)).filter(t => t.includes('gave half the inheritance')).join('\n');
  ok(line.includes('to Fatma,'), 'journal names Fatma');
  ok(!line.includes('Hassan'), 'journal never names dead father');
}
/* Both living: unchanged behaviour. */
{
  const S = state(); parent(S, 'mother', 'Fatma'); parent(S, 'father', 'Hassan');
  const c = share(S);
  ok(c && c.label === 'Share it with Fatma and Hassan', `share label names both: ${c?.label}`);
}
/* Under 30 still gated. */
{
  const S = state(); S.player.age = 29;
  ok(!eventGatePasses(ev, S, { ignoreHistory: true }), 'min age 30 still applies');
}
console.log(`inheritance one-parent ok (${checks} checks)`);
