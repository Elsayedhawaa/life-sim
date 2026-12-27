// Placeholder actors: extended-kin scenes name a person in state, or stay silent.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { ALL_RANDOM_LIFE_EVENTS, resolveEventCtx, eventGatePasses, sceneContradictions } from '../src/systems/eventEngine.js';

const byId = (id) => ALL_RANDOM_LIFE_EVENTS.find((e) => e.id === id);
const KIN = /\b(your|a|their) (cousin|aunt|mother-in-law|father-in-law|in-laws)\b/i; /* 'you are an aunt now' (sibling's baby) is a real consequence, not an actor */
const kinEvents = ALL_RANDOM_LIFE_EVENTS.filter((e) => KIN.test(e.build?.toString() || ''));
assert.equal(kinEvents.length, 0, `no cousin/aunt/in-law placeholder scenes left: ${kinEvents.map((e) => e.id)}`);

function life() {
  const S = createNewLifeState({ country: 'egy', seed: 7, siblingCount: 0 }) /* cast is added below; no born siblings */;
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2026; S.month = 3; S.money.cash = 1000;
  S.housing.mode = 'rent'; S.housing.monthlyRent = 100;
  S.career.employed = true; S.career.job = { title: 'Clerk', employer: 'Port Authority' };
  return S;
}
function add(S, opts, rel) {
  const p = createPerson(S, opts);
  S.people[p.id] = p;
  if (rel) S.relations[rel].push(p.id);
  return p;
}

// Without the people, every rewritten scene stays silent.
{
  const S = life();
  S.relations.siblingIds = []; S.relations.friendIds = [];
  for (const id of ['ev_family_aunt_visits', 'ev_family_cousin_job_referral', 'ev_family_cousin_stay',
    'ev_family_aunt_gossip', 'ev_marriage_inlaws_visit', 'ev_marriage_mother_in_law_lovely',
    'ev_money_wedding_gift_cash', 'ev_money_wedding_contribution', 'ev_child_language_fading']) {
    assert.equal(eventGatePasses(byId(id), S), false, `${id} blocked with no cast`);
  }
}

// With the people on record, the scenes name them.
{
  const S = life();
  const sib = add(S, { firstName: 'Mona', age: 30, role: 'sibling', residenceCountry: 'gbr' }, 'siblingIds');
  const friend = add(S, { firstName: 'Karim', age: 34, role: 'friend' }, 'friendIds');
  const spouse = add(S, { firstName: 'Sara', age: 33, role: 'spouse' }, 'spouseIds');
  const inLaw = add(S, { firstName: 'Omar', age: 62, role: 'in_law', relationLabel: "Sara's Father" }, 'inLawIds');
  S.marriage = { ...(S.marriage || {}), status: 'married' };
  /* Weak18-A gift window: wedding contribution opens after the sibling's
     engagement and closes at their wedding. */
  S.eventOutcomes = { ev_family_sib_engaged: { choiceIndex: 0, year: 2026, month: 1, participants: { sib: sib.id } } };
  S.eventFiredTurns = { ev_family_sib_engaged: { turn: 1, year: 2026, month: 1 } };
  assert.equal(resolveEventCtx(S).inLaw?.id, inLaw.id, 'inLaw resolves to the spouse father record');
  const cases = [
    ['ev_family_aunt_visits', 'Mona'], ['ev_family_cousin_job_referral', 'Karim'],
    ['ev_family_cousin_stay', 'Karim'], ['ev_family_aunt_gossip', 'Mona'],
    ['ev_marriage_inlaws_visit', 'Omar'], ['ev_marriage_mother_in_law_lovely', 'Omar'],
    ['ev_money_wedding_contribution', 'Mona'],
  ];
  for (const [id, name] of cases) {
    const ev = byId(id);
    assert.equal(eventGatePasses(ev, S), true, `${id} opens with cast`);
    const sc = ev.build(S, resolveEventCtx(S, ev));
    assert.ok(`${sc.title} ${sc.text}`.includes(name), `${id} names ${name}: ${sc.title}`);
    assert.deepEqual(sceneContradictions(S, sc, ev), [], `${id} no contradictions`);
  }
  // Wedding gift: dad gives, at the sibling's wedding, mom still gets half.
  /* Weak18-A: the gift opens in the two months after the sibling's wedding. */
  S.eventOutcomes.ev_family_sib_wedding = { choiceIndex: 0, year: 2026, month: 3, participants: { sib: sib.id } };
  S.eventFiredTurns.ev_family_sib_wedding = { turn: 2, year: 2026, month: 3 };
  const ev = byId('ev_money_wedding_gift_cash');
  assert.equal(eventGatePasses(ev, S), true, 'wedding gift opens with mom/dad/sib');
  const sc = ev.build(S, resolveEventCtx(S, ev));
  const dad = S.people[S.relations.fatherId];
  assert.ok(sc.text.includes(dad.firstName) && sc.text.includes('Mona'), `wedding gift names dad and sibling: ${sc.text}`);
  // A child's partner in inLawIds is not the father-in-law.
  inLaw.alive = false;
  assert.equal(resolveEventCtx(S).inLaw, null, 'dead in-law leaves the cast');
  assert.equal(eventGatePasses(byId('ev_marriage_inlaws_visit'), S), false, 'in-law scene silent when he is dead');
}

// Child language: their grandmother is the named mother on record.
{
  const S = life();
  S.homeCountry = 'egy'; S.country = 'gbr';
  const child = add(S, { firstName: 'Lina', age: 9, role: 'child' }, 'childIds');
  const ev = byId('ev_child_language_fading');
  assert.equal(eventGatePasses(ev, S), true, 'language scene opens abroad with child and mother');
  const sc = ev.build(S, resolveEventCtx(S, ev));
  const mom = S.people[S.relations.motherId];
  assert.ok(sc.text.includes(mom.firstName) && sc.text.includes('Lina'), `language scene names mother and child: ${sc.text}`);
  assert.deepEqual(sceneContradictions(S, sc, ev), [], 'their grandmother is the living mother');
  mom.alive = false;
  assert.equal(eventGatePasses(ev, S), false, 'language scene silent when mother is dead');
}

// The shop uncle is one real record, reused on rebuild, persisted by id.
{
  const S = life();
  S.money.cash = 1e7;
  const ev = byId('ev_family_uncle_investment');
  const sc = ev.build(S, resolveEventCtx(S, ev));
  const m = sc.text.match(/Your uncle (\w+) has a business idea/);
  assert.ok(m, 'uncle named');
  const uncles = Object.values(S.people).filter((p) => p.role === 'uncle' && p.alive);
  assert.equal(uncles.length, 1, 'one uncle record in state');
  assert.equal(uncles[0].firstName, m[1], 'scene names the record');
  const sc2 = ev.build(S, resolveEventCtx(S, ev));
  assert.ok(sc2.text.includes(m[1]), 'rebuild names the same uncle');
  assert.equal(Object.values(S.people).filter((p) => p.role === 'uncle').length, 1, 'rebuild creates no second uncle');
  sc.choices[0].effect(S);
  assert.equal(S.extendedKin.shopUncle.personId, uncles[0].id, 'stake persists the person id');
}

// Contradiction guard catches placeholder kin words; a dead boss leaves ctx.
{
  const S = life();
  for (const text of ['Your cousin calls you.', 'Your aunt is visiting.', 'Your mother-in-law said so.']) {
    assert.ok(sceneContradictions(S, { title: 'x', text, choices: [] }).length, `guard: ${text}`);
  }
  const boss = add(S, { firstName: 'Bossman', age: 50, role: 'boss' }, null);
  S.career.job.bossId = boss.id;
  assert.equal(resolveEventCtx(S).boss?.id, boss.id, 'living boss in cast');
  boss.alive = false;
  assert.equal(resolveEventCtx(S).boss, null, 'dead boss leaves the cast');
}

console.log('PASS placeholder-actors-real-people');
