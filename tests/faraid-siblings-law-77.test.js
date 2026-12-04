import assert from 'node:assert/strict';
/* v654 - BROTHERS AND SISTERS INHERIT FROM THE PLAYER, LAW 77 OF 1943 arts 13, 14, 17, 19, 20, 28, 29 and 30
   (https://alhasswalawfirm.com/law-library/law-77-1943). The save records the player's siblings as children of the same
   father and mother, so they are full siblings. Red before: estateSettlement ignored them, so a life with no spouse, child or
   parent refused, and a daughter with a living sister took everything. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { estateSettlement, faraidSentence } = await import('../src/systems/estateShares.js');
function build({ spouse = null, kids = [], parents = [], sibs = [] , player = 'm' }) {
  const S = ensureExtendedState(createNewLifeState({ seed: 21, country: 'egy', birthYear: 1960 }));
  S.year = 2026; S.month = 6; S.player.religion = 'muslim'; S.player.gender = player; S.money.cash = 900000; S.money.savings = 0;
  for (const id of Object.keys(S.people)) { const p = S.people[id]; if (p.role === 'father' || p.role === 'mother' || p.role === 'sibling') delete S.people[id]; }
  S.relations.spouseIds = []; S.relations.childIds = []; S.relations.siblingIds = [];
  const add = (o) => { const p = createPerson(S, { familyName: S.player.familyName, ...o }); p.alive = true; S.people[p.id] = p; return p; };
  if (spouse) S.relations.spouseIds = [add({ firstName: 'Nour', gender: spouse, role: spouse === 'f' ? 'wife' : 'husband', birthYear: 1962 }).id];
  kids.forEach((g, i) => S.relations.childIds.push(add({ firstName: 'Kid' + i, gender: g, role: 'child', birthYear: 1990 + i }).id));
  parents.forEach(r => add({ firstName: r === 'mother' ? 'Mona' : 'Fathi', gender: r === 'mother' ? 'f' : 'm', role: r, birthYear: 1935 }));
  sibs.forEach((g, i) => S.relations.siblingIds.push(add({ firstName: 'Sib' + i, gender: g, role: 'sibling', birthYear: 1962 + i }).id));
  S.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: 2026 };
  S.player.alive = false; S.gameOver = true; S.player.deathCause = 'natural causes';
  return S;
}
const pct = x => (100 * x).toFixed(2);
const shares = (o) => { const S = build(o); const st = estateSettlement(S, 'player'); assert.ok(st.ok && st.law === 'faraid', 'settles'); const m = {}; for (const l of st.lines) m[l.relation] = (m[l.relation] || 0) + l.fraction; assert.equal(st.lines.reduce((n, l) => n + l.amount, 0), st.distributable, 'lines add to the estate'); return { S, st, m }; };
const eq = (m, want) => { for (const [k, v] of Object.entries(want)) assert.equal(pct(m[k] || 0), v, `${k}: ${pct(m[k] || 0)} vs ${v}`); assert.equal(Object.keys(m).length, Object.keys(want).length, 'same set of heirs: ' + Object.keys(m)); };
let r;
/* one brother and nothing else: he is the residuary heir (arts 16, 17) */
r = shares({ sibs: ['m'] }); eq(r.m, { brother: '100.00' });
/* brother and sister: 2:1 (art 19(3)) */
r = shares({ sibs: ['m', 'f'] }); eq(r.m, { brother: '66.67', sister: '33.33' });
/* sisters alone: 1/2 for one, 2/3 together for two, then the return among them (arts 13a, 30) */
eq(shares({ sibs: ['f'] }).m, { sister: '100.00' });
eq(shares({ sibs: ['f', 'f'] }).m, { sister: '100.00' });
/* wife and one sister: 1/4 and 1/2, the rest returns to the sister, never to the wife */
r = shares({ spouse: 'f', sibs: ['f'] }); eq(r.m, { wife: '25.00', sister: '75.00' });
/* husband and sister: 1/2 and 1/2 (arts 11, 13a) */
eq(shares({ spouse: 'm', sibs: ['f'], player: 'f' }).m, { husband: '50.00', sister: '50.00' });
/* husband and two sisters: 1/2 + 2/3 is more than the whole, so each is cut (art 15) */
r = shares({ spouse: 'm', sibs: ['f', 'f'], player: 'f' }); eq(r.m, { husband: '42.86', sister: '57.14' }); assert.equal(r.st.awl, true);
/* a daughter and a sister: the sister takes what is left after the daughter's 1/2 (art 20) */
r = shares({ kids: ['f'], sibs: ['f'] }); eq(r.m, { daughter: '50.00', sister: '50.00' });
assert.match(faraidSentence(r.st), /1\/2 to the daughter, the rest to the sister, because there is no son and no father/);
/* a daughter, a mother and two sisters: mother 1/6 because of two siblings (art 14), sisters the rest */
eq(shares({ kids: ['f'], parents: ['mother'], sibs: ['f', 'f'] }).m, { daughter: '50.00', mother: '16.67', sister: '33.33' });
/* a son shuts siblings out (arts 17, 28, 29) and the sentence says so */
r = shares({ kids: ['m'], sibs: ['f', 'm'] }); eq(r.m, { son: '100.00' });
assert.match(faraidSentence(r.st), /brothers and sisters take nothing while a son is alive/);
/* the father shuts them out, but two siblings still cut the mother to 1/6 (art 14) */
r = shares({ parents: ['father', 'mother'], sibs: ['f', 'm'] }); eq(r.m, { mother: '16.67', father: '83.33' });
assert.match(faraidSentence(r.st), /because two or more brothers and sisters survive/);
assert.match(faraidSentence(r.st), /take nothing while the father is alive/);
/* one sibling does not cut the mother */
eq(shares({ parents: ['father', 'mother'], sibs: ['f'] }).m, { mother: '33.33', father: '66.67' });
/* a wife alone takes the whole by the return (art 30, last clause); with a sibling she is not alone */
r = shares({ spouse: 'f' }); eq(r.m, { wife: '100.00' });
eq(shares({ spouse: 'f', sibs: ['m'] }).m, { wife: '25.00', brother: '75.00' });
/* nobody at all still refuses and says so */
const none = estateSettlement(build({}), 'player'); assert.equal(none.ok, false); assert.match(none.reason, /brother or sister/);
for (const t of [faraidSentence(r.st)]) { assert.ok(!/game/i.test(t) && !t.includes('\u2014')); }
console.log('Brothers and sisters inherit by Law 77 of 1943; a spouse alone takes the return.');
