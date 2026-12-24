import assert from 'node:assert/strict';
/* v522 - THE SENTENCE UNDER THE FARA'ID SPLIT IS COMPUTED FROM THE SPLIT. It was one static paragraph (1/8 wife, 1/6 each parent, the
   rest to children at 2:1) printed under whatever the settlement had produced, so a death with parents only (33.33% / 66.67%) sat under
   a sentence about wives and children. faraidSentence(st) reads the settlement's own lines: it names only the shares this estate used.
   The fractions in the sentence are checked against the lines' own fractions, case by case. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { estateSettlement, faraidSentence } = await import('../src/systems/estateShares.js');
const { renderLegacyScreenHtml } = await import('../src/ui/views.js');
function build({ spouse = null, kids = [], parents = [], charity = 0, player = 'm' }) {
  const S = ensureExtendedState(createNewLifeState({ seed: 21, country: 'egy', birthYear: 1960 }));
  S.year = 2026; S.month = 6; S.player.religion = 'muslim'; S.player.gender = player; S.money.cash = 900000; S.money.savings = 0;
  for (const id of Object.keys(S.people)) { const p = S.people[id]; if (p.role === 'father' || p.role === 'mother') delete S.people[id]; }
  S.relations.spouseIds = []; S.relations.childIds = [];
  /* The heir set is explicit, not inherited from the seed: seed 21 gives three living sisters, and with no father
     before them the sisters take the residue with a daughter (art. 21 residuaries), so there would be no return
     to distribute (art. 30); two or more siblings also cut the mother to 1/6 (art. 14). Clear them. */
  for (const id of (S.relations.siblingIds || [])) delete S.people[id];
  S.relations.siblingIds = [];
  const add = (o) => { const p = createPerson(S, { familyName: S.player.familyName, ...o }); p.alive = true; S.people[p.id] = p; return p; };
  if (spouse) S.relations.spouseIds = [add({ firstName: 'Nour', gender: spouse, role: spouse === 'f' ? 'wife' : 'husband', birthYear: 1962 }).id];
  kids.forEach((g, i) => S.relations.childIds.push(add({ firstName: 'Kid' + i, gender: g, role: 'child', birthYear: 1990 + i }).id));
  parents.forEach(r => add({ firstName: r === 'mother' ? 'Mona' : 'Fathi', gender: r === 'mother' ? 'f' : 'm', role: r, birthYear: 1935 }));
  S.willPlan = { charityPct: charity, primaryHeirId: null, draftedYear: 2026 };
  S.player.alive = false; S.gameOver = true; S.player.deathCause = 'natural causes';
  return S;
}
const say = (o) => { const S = build(o); const st = estateSettlement(S, 'player'); assert.ok(st.ok && st.law === 'faraid'); return { S, st, text: faraidSentence(st) }; };
let r;
r = say({ parents: ['mother', 'father'] });
assert.match(r.text, /a third to the mother and two thirds to the father/);
assert.ok(!/wife|husband|children|1\/8|1\/6|charity/.test(r.text), 'parents only: nothing about spouses, children or charity: ' + r.text);
r = say({ parents: ['mother'] }); assert.match(r.text, /all to the mother/); assert.ok(!/father|the rest/.test(r.text));
r = say({ spouse: 'f', kids: ['m', 'f'], parents: ['mother', 'father'] });
assert.match(r.text, /1\/8 to the surviving wife/); assert.match(r.text, /1\/6 to each surviving parent/); assert.match(r.text, /children at 2:1/);
assert.equal(r.st.lines.find(l => l.relation === 'wife').fraction, 1 / 8);
r = say({ spouse: 'f', parents: ['father'] }); assert.match(r.text, /1\/4 to the surviving wife/); assert.match(r.text, /the rest to the father/); assert.ok(!/1\/6|children/.test(r.text));
r = say({ spouse: 'm', kids: ['f', 'f'], player: 'f' }); assert.match(r.text, /1\/4 to the surviving husband/); assert.match(r.text, /2\/3 to the daughters together, equally/); assert.match(r.text, /returns to the daughters/); assert.ok(!/2:1|parent/.test(r.text));
r = say({ spouse: 'm', player: 'f', parents: ['mother'] }); assert.match(r.text, /1\/2 to the surviving husband/);
r = say({ kids: ['m'], charity: 10 }); assert.match(r.text, /the rest to the son/); assert.match(r.text, /after 10% to charity taken first/);
r = say({ kids: ['m', 'm'], parents: ['mother'] }); assert.match(r.text, /1\/6 to the surviving mother/); assert.match(r.text, /sons equally/);
/* the page prints that sentence and no other */
const S = build({ parents: ['mother', 'father'] });
const html = renderLegacyScreenHtml(S);
assert.ok(html.includes(faraidSentence(estateSettlement(S, 'player'))), 'the page prints the computed sentence');
assert.ok(!html.includes('1/8 to a surviving wife (1/4 to a surviving husband)'), 'the static paragraph is gone');
console.log('v522 ok');
