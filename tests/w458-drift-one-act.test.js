import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const se = await import('../src/systems/socialEnergy.js');
const soul = await import('../src/systems/soulEngine.js');
const ui = await import('../src/ui/socialEnergy.js');

const makeState = () => {
  const S = createNewLifeState({ country: 'egy', seed: 11, birthYear: 1971 }); ensureExtendedState(S);
  S.player.age = 26;
  S.year = 1997; S.month = 4; S.turn = 200;
  let id = S.relations.friendIds[0];
  if (!id) {
    id = Object.keys(S.people).find(k => k !== 'player' && S.people[k] && S.people[k].rel && S.people[k].alive);
    S.relations.friendIds.push(id);
  }
  const p = S.people[id];
  p.rel.lastContactYear = 1991; p.rel.lastContactMonth = 4;
  p.rel.driftState = 'drifting';
  p.rel.affection = 50; p.rel.trust = 50; p.rel.resentment = 20;
  return { S, p };
};

/* One act, one effect: a call from the person card and the drift notice's
   "reach out now" must leave the same record and the same words. */
const a = makeState();
const noticeSpan = se.quietSpan(se.driftGapMonths(a.S, a.p));
const r = soul.callPerson(a.S, a.p.id);
assert.ok(r.ok, r.msg);
assert.equal(a.p.rel.driftState, 'none');
assert.equal(a.p.rel.affection, 62, 'the card call grants the notice path 12 affection, not 4');
assert.equal(a.p.rel.trust, 56);
assert.equal(r.msg, `You reached out to ${a.p.firstName}. The friendship is alive again.`);
assert.ok((a.p.rel.memories || [])[0].summary.includes('The friendship is alive again.'));
assert.ok(JSON.stringify(a.S.journal).includes('The friendship is alive again.'));

/* The card names the silence with the same words the notice used. */
const b = makeState();
const cardText = ui.renderDriftWarningHtml(b.S, b.p);
assert.ok(cardText.includes(noticeSpan), `card says the notice's span (${noticeSpan}): ${cardText}`);
assert.ok(!cardText.includes('over a year'), 'a six-year silence is not "over a year"');

/* The visit is the same act in person: same numbers, visit words. */
const v = makeState();
const rv = soul.visitPerson(v.S, v.p.id);
assert.ok(rv.ok, rv.msg);
assert.equal(v.p.rel.driftState, 'none');
assert.equal(v.p.rel.affection, 62, 'a visit that ends a silence grants the same 12, not 9');
assert.equal(v.p.rel.trust, 56);
assert.equal(rv.msg, `You reached out to ${v.p.firstName}. The friendship is alive again.`);
const visitLine = (v.p.rel.memories || [])[0].summary;
assert.ok(visitLine.includes('The friendship is alive again.'));
const vJournal = JSON.stringify(v.S.journal);
assert.ok(vJournal.includes('The friendship is alive again.'), 'the visit journals the reconnect');
assert.ok(!vJournal.includes('You called '), 'a visit does not journal a phone call');

/* An ordinary call to a friend who is not drifting keeps its own effect. */
const c = makeState();
c.p.rel.driftState = 'none'; c.p.rel.lastContactYear = 1997; c.p.rel.lastContactMonth = 3;
const r3 = soul.callPerson(c.S, c.p.id);
assert.ok(r3.ok, r3.msg);
assert.equal(c.p.rel.affection, 54, 'a plain call is still 4 affection');
console.log('ok w458 drift one act');
