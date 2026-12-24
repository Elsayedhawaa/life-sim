import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { tickPeopleAutonomy, answerPeopleDecision, peopleRequestLine } from '../src/systems/peopleAutonomy.js';
import { tickSpouseAutonomy, answerSpouseDecision, spouseDecisionLine } from '../src/systems/spouseAutonomy.js';
import { personMind, rememberChoice } from '../src/systems/personMind.js';
import { noteSocialContact } from '../src/systems/socialEnergy.js';

/* Weak13-B people/social autonomy + NPC voice text.
   Measured before: 5 stock people lines and 8 stock spouse lines for
   everyone forever; a catch-up call asked the month after you talked
   (25-37 of ~80 asks in 20y sims with monthly contact); a refused
   clear-the-air ask repeated 11-14 times in 20 years with resentment
   untouched by accepting it; every accepted kind moved the same
   +5/+3 and answered "You made time" with no journal; a thrifty spouse
   re-asked budget cuts 13 times in 10 years, word for word. */

const life = (country = 'egy', seed = 5) => {
  const s = createNewLifeState({ country, seed }); ensureExtendedState(s);
  s.year = 2026; s.month = 6; s.player.age = 35; s.money.cash = 900000; s.money.savings = 0;
  return s;
};
const mk = (s, role, age, opts = {}) => {
  const p = createPerson(s, { gender: opts.gender || 'm', age, role, nationality: s.country, residenceCountry: opts.country || s.country, relationLabel: opts.label });
  Object.assign(p.rel, { affection: 70, trust: 70, respect: 70, resentment: opts.resent || 0 });
  if (opts.rel) Object.assign(p.rel, opts.rel);
  if (opts.traits) Object.assign(p.traits, opts.traits);
  if (opts.health) p.vitals.health = opts.health;
  s.people[p.id] = p; return p;
};
const now = s => s.year * 12 + s.month;
const pend = (s, p, kind, extra = {}) => { personMind(s, p).pending = { kind, at: now(s), expiresAt: now(s) + 3, amount: 0, country: s.country, ...extra }; };

/* Voice text: named, grounded, stable per ask, different next ask. */
{
  const s = life();
  const mother = mk(s, 'mother', 65, { gender: 'f', label: 'Mother', traits: { warmth: 95 } });
  const abroad = mk(s, 'friend', 40, { country: 'usa', label: 'Friend', traits: { materialism: 95 } });
  abroad.illness = { kind: 'heart disease', sinceYear: 2025 };
  const child = mk(s, 'child', 9, { gender: 'f', label: 'Daughter' });
  pend(s, mother, 'call');
  const line = peopleRequestLine(s, mother);
  assert.equal(line, peopleRequestLine(s, mother), 'one ask reads the same on every render');
  assert.ok(line.startsWith(`${mother.firstName}: "`), 'the person speaks, by name');
  pend(s, abroad, 'illness');
  assert.ok(peopleRequestLine(s, abroad).includes('heart disease'), 'recorded illness is named');
  assert.ok(/United States|heart disease/.test(peopleRequestLine(s, abroad)));
  delete abroad.illness;
  assert.ok(!peopleRequestLine(s, abroad).includes('heart disease'), 'no illness invented without a record');
  pend(s, abroad, 'money', { amount: 5000, country: 'usa' });
  assert.ok(/EGP|£|E£/.test(peopleRequestLine(s, abroad)) || peopleRequestLine(s, abroad).includes('5'), 'money ask names its sum');
  pend(s, child, 'help');
  const childLine = peopleRequestLine(s, child);
  assert.ok(!childLine.includes('It would take some of your time'), 'a 9-year-old does not use the adult stock line');
  const lines = new Set();
  for (const p of [mother, abroad, child]) for (let at = now(s); at < now(s) + 36; at += 6) {
    personMind(s, p).pending = { kind: 'help', at, expiresAt: at + 3, amount: 0, country: s.country };
    lines.add(peopleRequestLine(s, p));
  }
  assert.ok(lines.size >= 8, `asks vary by person and time (${lines.size} distinct)`);
}

/* No catch-up call right after contact; silence is read from record. */
{
  const s = life('usa', 11);
  const friend = mk(s, 'friend', 34, { label: 'Friend' });
  let calls = 0, asks = 0;
  for (let i = 0; i < 120; i++) {
    s.year = 2026 + Math.floor(i / 12); s.month = i % 12 + 1;
    noteSocialContact(s, friend);
    tickPeopleAutonomy(s);
    const q = friend.mind?.pending;
    if (q) { asks++; if (q.kind === 'call') calls++; answerPeopleDecision(s, friend.id, true); }
  }
  assert.ok(asks > 0, 'the friend still asks for things');
  assert.equal(calls, 0, 'never a catch-up call the month after you talked');
}

/* Clearing the air: accepting lets resentment down; refusing twice
   becomes space taken, not the same card for a decade. */
{
  const s = life('usa', 3);
  const sib = mk(s, 'sibling', 40, { label: 'Brother', rel: { trust: 30, respect: 30 }, resent: 50 });
  pend(s, sib, 'fallout');
  const r = answerPeopleDecision(s, sib.id, true);
  assert.equal(r.msg, `You cleared the air with ${sib.firstName}.`);
  assert.equal(sib.rel.resentment, 36, 'resentment actually falls when the air is cleared');
  assert.equal(sib.rel.trust, 36);
  assert.ok(s.journal.some(j => j.text === `You and ${sib.firstName} cleared the air instead of letting it sit.`));

  const s2 = life('usa', 3);
  const sib2 = mk(s2, 'sibling', 40, { label: 'Brother', rel: { trust: 30, respect: 30 }, resent: 50 });
  rememberChoice(s2, sib2, 'fallout', 'declined');
  s2.month = 12; rememberChoice(s2, sib2, 'fallout', 'declined');
  personMind(s2, sib2).lastDecision = now(s2) - 7;
  let spaced = false;
  for (let i = 0; i < 36 && !spaced; i++) {
    s2.year = 2027 + Math.floor(i / 12); s2.month = i % 12 + 1;
    tickPeopleAutonomy(s2);
    if (sib2.mind?.noContactUntil > now(s2)) spaced = true;
    if (sib2.mind?.pending) sib2.mind.pending = null;
  }
  assert.ok(spaced, 'twice-refused clear-the-air becomes six months of space');
  assert.ok(s2.journal.some(j => j.text === `${sib2.firstName} stopped asking to clear the air and took six months of space instead.`));
}

/* Each kind answered is a different act, on the record. */
{
  const s = life('usa', 3);
  const outcomes = {};
  for (const kind of ['call', 'help', 'illness', 'fallout']) {
    const p = mk(s, 'friend', 40, { label: 'Friend', rel: { affection: 50, trust: 50, respect: 50 }, resent: 20 });
    pend(s, p, kind);
    const r = answerPeopleDecision(s, p.id, true);
    outcomes[kind] = [r.msg, p.rel.affection, p.rel.trust, p.rel.resentment];
    assert.ok((p.rel.memories || []).length >= 1, `${kind} leaves a memory`);
  }
  assert.notEqual(outcomes.call[0], outcomes.illness[0]);
  assert.ok(outcomes.illness[1] > outcomes.call[1], 'checking on the sick lands harder than a call');
  assert.ok(outcomes.fallout[3] < 20 && outcomes.call[3] === 20, 'only clearing the air drops resentment');
  const p = mk(s, 'friend', 40, { label: 'Friend', rel: { affection: 50, trust: 50, respect: 50 }, resent: 20 });
  pend(s, p, 'illness');
  const no = answerPeopleDecision(s, p.id, false);
  assert.equal(no.msg, `You did not check in. ${p.firstName} noticed.`);
  assert.equal(p.rel.affection, 46); assert.equal(p.rel.resentment, 24);
}

/* Illness checked on is not re-asked within the year. */
{
  const s = life('usa', 8);
  const p = mk(s, 'friend', 55, { label: 'Friend', health: 30 });
  rememberChoice(s, p, 'illness', 'helped');
  personMind(s, p).lastDecision = now(s) - 7;
  let illnessAsks = 0;
  for (let i = 0; i < 11; i++) {
    s.year = 2026 + Math.floor((5 + i) / 12); s.month = (5 + i) % 12 + 1;
    tickPeopleAutonomy(s);
    if (p.mind?.pending) { if (p.mind.pending.kind === 'illness') illnessAsks++; p.mind.pending = null; personMind(s, p).lastDecision = now(s) - 7; }
  }
  assert.equal(illnessAsks, 0, 'no repeat sick check-in ask inside a year of answering one');
}

/* Spouse: grounded words, a no remembered for a year, refusing to
   talk lands on trust/resentment. */
{
  const s = life('usa', 9); s.player.age = 40;
  const wife = mk(s, 'spouse', 38, { gender: 'f', label: 'Wife' });
  s.relations.spouseIds = [wife.id];
  const m = personMind(s, wife);
  m.thrift = 90; m.ambition = 10; m.adventure = 10; m.wantsChildren = false; m.family = 10;
  m.pending = { kind: 'budget', at: now(s) };
  const line = spouseDecisionLine(s, wife);
  assert.ok(line.startsWith(`${wife.firstName}: "`), 'the spouse speaks, by name');
  assert.equal(line, spouseDecisionLine(s, wife), 'stable per ask');
  let budgets = 0; const lines = new Set();
  for (let i = 0; i < 120; i++) {
    s.year = 2026 + Math.floor(i / 12); s.month = i % 12 + 1;
    noteSocialContact(s, wife); tickSpouseAutonomy(s);
    const q = wife.mind?.pending;
    if (q) { if (q.kind === 'budget') budgets++; lines.add(spouseDecisionLine(s, wife, q)); answerSpouseDecision(s, wife.id, false); }
  }
  assert.ok(budgets <= 9, `declined budget re-asked at most yearly, not 13x/10y (${budgets})`);
  assert.ok(lines.size >= 4, `spouse asks vary in words (${lines.size} distinct)`);

  const s2 = life('usa', 9);
  const w2 = mk(s2, 'spouse', 38, { gender: 'f', label: 'Wife', rel: { affection: 60, trust: 60, respect: 60 }, resent: 30 });
  s2.relations.spouseIds = [w2.id];
  personMind(s2, w2).pending = { kind: 'boundary', at: now(s2), reason: 'trust' };
  answerSpouseDecision(s2, w2.id, false);
  assert.equal(w2.rel.trust, 56, 'refusing to talk costs trust');
  assert.equal(w2.rel.resentment, 36);
  personMind(s2, w2).pending = { kind: 'boundary', at: now(s2), reason: 'trust' };
  const yes = answerSpouseDecision(s2, w2.id, true);
  assert.equal(yes.msg, `Agreed with ${w2.firstName} about making time to talk.`);
  assert.equal(w2.rel.resentment, 26, 'talking lets resentment down');
  assert.ok(s2.journal.some(j => j.text === `You agreed with ${w2.firstName} about making time to talk.`));
}

console.log('weak13-b people/social autonomy + voice text ok');
