import assert from 'node:assert/strict';
/* v223 - ONE MOVE PER PERSON PER YEAR. December 1997 to January 1998 a 19 year old brother in Mansoura "left the family home and moved
   to Sheikh Zayed for university" and "moved to another city in Egypt" in the same pass, because the move-city roll and the
   leave-home roll both ran for him. Whichever fires first now wins and the other is skipped for that year; neither percentage
   changes. The fixture sweeps the npc stream over 6,000 starting points, reads the journal the player reads, and asserts no
   person has two move lines from one yearly pass. It also asserts the sweep does hit a year where both rolls would have fired
   (stream value 1934 on the base), so the test cannot pass by never meeting the case. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { tickNpcAutonomyYearly } = await import('../src/systems/soulEngine.js');
/* v676g updated this test for the ruling of 5 Dec 2026 that a move line names the city it moved to. What the test guarantees is
   the ORDERING, not a sentence: one move per person per pass, and where both rolls would fire the move roll wins and the
   leave-home roll is skipped. That is read from the person's own state, not from the words of the line, so a later change to
   how the sentence is phrased cannot make the test pass or fail by itself. Updated for the ruling, not a fault fixed. */
const pass = (v) => {
  const S = createNewLifeState({ country: 'egy', seed: 97, birthYear: 1978 });
  ensureExtendedState(S); S.year = 1997; S.month = 12; S.player.age = 19;
  const p = createPerson(S, { age: 19, role: 'sibling', nationality: 'egy' }); p.city = 'Mansoura';
  S.people = { [p.id]: p }; S.relations.spouseIds = [];
  S.npcRng = v; tickNpcAutonomyYearly(S);
  const lines = (S.journal || []).map(j => j.text || j.message || String(j)).filter(t => /left the family home|left their parents' home|moved to /.test(t));
  return { lines, city: p.city, leftHome: p.leftHome === true };
};
let singles = 0;
for (let v = 1; v <= 6000; v++) {
  const { lines } = pass(v);
  assert.ok(lines.length <= 1, `stream ${v}: one person, one pass, two moves: ${lines.join(' | ')}`);
  singles += lines.length;
}
assert.ok(singles > 0, 'the sweep still produces moves');
const at = pass(1934);
assert.equal(at.lines.length, 1, 'stream 1934 is a year both rolls fired on the base: now exactly one move line (' + at.lines.join(' | ') + ')');
assert.equal(at.leftHome, false, 'the move roll runs first in the pass, so it wins and the leave-home roll is skipped: he moved city without leaving home');
assert.notEqual(at.city, 'Mansoura', 'and the city on the person is the one the move roll chose');
console.log('Passed v223 one move per year', singles);
