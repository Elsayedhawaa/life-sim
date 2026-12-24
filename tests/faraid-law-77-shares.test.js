import assert from 'node:assert/strict';
/* v653 - THE FARA'ID SHARES FOLLOW LAW 77 OF 1943, art. 9, 11, 12, 14, 15, 19, 21 and 30 (text read at
   https://alhasswalawfirm.com/law-library/law-77-1943). Audit case: wife, father, mother and ONE daughter printed 12.50 / 16.67 /
   16.67 / 54.17. The daughter alone takes 1/2 (art. 12a), the father takes 1/6 and the leftover as the male residuary (art. 21),
   so it is wife 12.50, mother 16.67, father 20.83, daughter 50.00. Red before: the daughter took the whole residue. */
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

const pct = x => (100 * x).toFixed(2);
const shares = (o) => { const S = build(o); const st = estateSettlement(S, 'player'); assert.ok(st.ok && st.law === 'faraid', 'settles'); const m = {}; for (const l of st.lines) m[l.relation] = (m[l.relation] || 0) + l.fraction; return { S, st, m }; };
const eq = (m, want) => { for (const [k, v] of Object.entries(want)) assert.equal(pct(m[k] || 0), v, `${k}: ${pct(m[k] || 0)} vs ${v}`); assert.equal(Object.keys(m).length, Object.keys(want).length, 'same set of heirs'); };
let r;
/* the audit case, and the page reads the same settlement */
r = shares({ spouse: 'f', kids: ['f'], parents: ['mother', 'father'] });
eq(r.m, { wife: '12.50', mother: '16.67', father: '20.83', daughter: '50.00' });
const html = renderLegacyScreenHtml(r.S);
for (const v of ['12.50%', '16.67%', '20.83%', '50.00%']) assert.ok(html.includes(v), 'the page prints ' + v);
assert.ok(!html.includes('54.17%'), 'the old figure is gone');
assert.equal(r.st.lines.reduce((n, l) => n + l.amount, 0), r.st.distributable, 'the lines add to the estate');
/* one daughter, father only: 1/6 + leftover = 1/2 each */
eq(shares({ kids: ['f'], parents: ['father'] }).m, { father: '50.00', daughter: '50.00' });
/* two daughters, father: 2/3, father 1/6 + 1/6 */
eq(shares({ kids: ['f', 'f'], parents: ['father'] }).m, { father: '33.33', daughter: '66.67' });
/* a son takes the residue, the father stays at 1/6 */
eq(shares({ spouse: 'f', kids: ['m'], parents: ['father', 'mother'] }).m, { wife: '12.50', father: '16.67', mother: '16.67', son: '54.17' });
/* return (art. 30): no father, so the leftover goes back to mother and daughter in proportion, not to the wife */
r = shares({ spouse: 'f', kids: ['f'], parents: ['mother'] });
eq(r.m, { wife: '12.50', mother: '21.88', daughter: '65.63' });
assert.match(faraidSentence(r.st), /returns to the mother and the daughter/);
assert.match(faraidSentence(r.st), /never to the wife/);
/* a daughter alone with the wife: the return goes to her, the wife keeps 1/8 */
eq(shares({ spouse: 'f', kids: ['f'] }).m, { wife: '12.50', daughter: '87.50' });
/* awl (art. 15): wife 1/8, both parents 1/6, two daughters 2/3 add to 9/8, each is cut in proportion */
r = shares({ spouse: 'f', kids: ['f', 'f'], parents: ['mother', 'father'] });
eq(r.m, { wife: '11.11', mother: '14.81', father: '14.81', daughter: '59.26' });
assert.match(faraidSentence(r.st), /cut in proportion/);
/* mother with a spouse and the father only: 1/3 of what is left after the spouse (art. 14) */
eq(shares({ spouse: 'f', parents: ['mother', 'father'] }).m, { wife: '25.00', mother: '25.00', father: '50.00' });
/* a spouse alone with no brother or sister: the last clause of art. 30 returns the rest to the spouse (v654) */
r = shares({ spouse: 'f' });
eq(r.m, { wife: '100.00' });
assert.match(faraidSentence(r.st), /1\/4 to the surviving wife, and the rest comes back to her because there is no other heir/);
console.log('Fara\'id shares follow Law 77 of 1943: fixed shares, residuary, return and awl.');
