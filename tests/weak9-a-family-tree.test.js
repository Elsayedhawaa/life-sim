/* Weak9 slice A: the family tree by generation.
 *
 * Audit (base 824c7d34, headless seeded lives): the People tab had no
 * family tree. Family stood in one flat card list — spouse, partner,
 * children, father, mother, siblings, uncles, friends, colleagues,
 * boss, in-laws, grandchildren — so a child stood above a parent and
 * friends and a boss stood inside the family. An ex-spouse was
 * invisible, a widowed spouse appeared only among the memorial
 * stones, an orphan's guardian appeared nowhere, and the dead were
 * split out of their generation. Grandparents are almost never
 * recorded, so they must never be invented.
 *
 * The tree now draws recorded generations only: grandparents;
 * parents, uncles and aunts; you and your generation; children;
 * grandchildren. This test builds one full family on a seeded life
 * (grandparents, dead father, mother, uncle, spouse, ex-wife,
 * widowed wife, brother with a wife, sister, son with a wife,
 * daughter, nephew, granddaughter, a friend and a boss who must stay
 * out), then checks absent parents, half/step words only when
 * recorded, singular counts, and a seeded sweep. Headless only:
 * layout and tap targets are not proved here.
 * Run: node tests/weak9-a-family-tree.test.js */
import assert from 'node:assert/strict';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import { familyTreeRows, renderFamilyTreeHtml } from '../src/ui/familyTree.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
let checks = 0;
const eq = (got, want, m) => { checks++; assert.equal(got, want, `${m}\n  got:  ${got}\n  want: ${want}`); console.log('ok -', m); };

function addPerson(S, opts) {
  const p = createPerson(S, { nationality: S.country, residenceCountry: S.country, city: S.city, ...opts });
  S.people[p.id] = p;
  return p;
}

/* ---- one full family on a seeded life ---- */
const S = createNewLifeState({ seed: 9101, country: 'egy', birthYear: 1990, gender: 'm' });
ensureExtendedState(S);
S.year = 2045; S.player.age = 55;
const father = S.people[S.relations.fatherId];
const mother = S.people[S.relations.motherId];
father.alive = false; father.deathYear = 2030; /* birthYear stays recorded */
mother.birthYear = 1965; mother.age = 80; /* ensure recomputes age from birth year: 2045-1965 */
const grandfather = addPerson(S, { firstName: 'Ibrahim', familyName: father.familyName, gender: 'm', birthYear: 1928, role: 'grandfather', relationLabel: 'Grandfather' });
grandfather.alive = false; grandfather.deathYear = 1999;
const grandmother = addPerson(S, { firstName: 'Fatma', familyName: 'Nasser', gender: 'f', birthYear: 1932, role: 'grandmother', relationLabel: 'Grandmother' });
grandmother.alive = false; /* no death year recorded */
const uncle = addPerson(S, { firstName: 'Samir', familyName: father.familyName, gender: 'm', age: 74, role: 'uncle', relationLabel: 'Uncle' });
S.relations.extendedKinIds.push(uncle.id);
const wife = addPerson(S, { firstName: 'Mona', familyName: 'Aziz', gender: 'f', age: 50, role: 'spouse', relationLabel: 'Wife' });
S.relations.spouseIds.push(wife.id);
const exWife = addPerson(S, { firstName: 'Dina', familyName: 'Khalil', gender: 'f', age: 53, role: 'ex_spouse', relationLabel: 'Former spouse' });
S.relations.exSpouseIds.push(exWife.id);
const lateWife = addPerson(S, { firstName: 'Hoda', familyName: 'Mansour', gender: 'f', birthYear: 1992, role: 'spouse', relationLabel: 'Wife' });
lateWife.alive = false; lateWife.deathYear = 2020;
S.relations.widowedSpouseIds.push(lateWife.id);
/* The seeded siblings stay; give the first a wife on his own record. */
const brother = S.relations.siblingIds.map(id => S.people[id]).find(p => p.gender === 'm')
  || S.people[S.relations.siblingIds[0]];
const brothersWife = addPerson(S, { firstName: 'Rania', familyName: 'Haddad', gender: 'f', age: 48, role: 'in-law', relationLabel: 'Sister-in-law' });
brother.spouseIds = [brothersWife.id];
brother.partnerRecord = { partnerId: brothersWife.id, stage: 'married' };
S.relations.inLawIds.push(brothersWife.id);
const son = addPerson(S, { firstName: 'Karim', familyName: S.player.familyName, gender: 'm', age: 28, role: 'child', relationLabel: 'Son' });
son.parentIds = ['player', exWife.id]; /* the ex is his mother: no half/step word may follow */
const daughter = addPerson(S, { firstName: 'Layla', familyName: S.player.familyName, gender: 'f', age: 24, role: 'child', relationLabel: 'Daughter' });
daughter.parentIds = ['player', wife.id];
S.relations.childIds.push(son.id, daughter.id);
const sonsWife = addPerson(S, { firstName: 'Nour', familyName: 'Saleh', gender: 'f', age: 27, role: 'in-law', relationLabel: 'Daughter-in-law' });
son.spouseIds = [sonsWife.id];
son.partnerRecord = { partnerId: sonsWife.id, stage: 'married' };
S.relations.inLawIds.push(sonsWife.id);
const nephew = addPerson(S, { firstName: 'Omar', familyName: S.player.familyName, gender: 'm', age: 20, role: 'nephew', relationLabel: 'Nephew' });
nephew.parentIds = [brother.id];
const granddaughter = addPerson(S, { firstName: 'Salma', familyName: S.player.familyName, gender: 'f', age: 3, role: 'grandchild', relationLabel: 'Granddaughter' });
granddaughter.parentIds = [son.id, sonsWife.id];
const friend = addPerson(S, { firstName: 'Tarek', familyName: 'Fouad', gender: 'm', age: 55, role: 'friend', relationLabel: 'Friend' });
S.relations.friendIds.push(friend.id);
const boss = addPerson(S, { firstName: 'Adel', familyName: 'Rizk', gender: 'm', age: 60, role: 'boss', relationLabel: 'Manager at Nile Bank' });
S.relations.bossId = boss.id;
ensureExtendedState(S);

const rows = familyTreeRows(S);
const rowText = id => (rows.find(r => r.id === id)?.entries || [])
  .map(e => `${e.name} — ${e.label} · ${e.detail}`).join(' | ');
eq(rows.map(r => r.title).join(' / '),
  'Grandparents / Parents, uncles and aunts / You and your generation / Children / Grandchildren',
  'five generation rows, oldest first, no other row');
eq(rowText('grandparents'),
  `${grandfather.fullName} — Grandfather · 1928–1999 | Fatma Nasser — Grandmother · born 1932, died`,
  'grandparents row: dead marked with recorded years, unrecorded death year not guessed');
ok(rowText('parents').startsWith(`${father.fullName} — Father · ${father.birthYear}–2030`),
  'dead father stays with the parents, years shown');
ok(rowText('parents').includes(`${mother.fullName} — Mother · Age 80`), 'mother with her age');
ok(rowText('parents').includes('Samir') && rowText('parents').includes('Uncle · Age 74'),
  'uncle stands with the parents generation');
const yours = rowText('yours');
ok(yours.startsWith(`${S.player.fullName} — You · Age 55`), 'you lead your generation');
ok(yours.includes('Mona Aziz — Wife · Age 50'), 'wife shown as wife');
ok(yours.includes('Dina Khalil — Ex-wife · Age 53'), 'ex-spouse shown as ex');
ok(yours.includes('Hoda Mansour — Wife · 1992–2020'), 'widowed wife shown as wife with her years, not as ex');
ok(yours.includes('Rania Haddad — Sister-in-law · Age 48'), "brother's wife beside him as sister-in-law");
const children = rowText('children');
ok(children.includes('Karim') && children.includes('Son · Age 28'), 'son in the children row');
ok(children.includes('Nour Saleh — Daughter-in-law · Age 27'), "son's wife as daughter-in-law");
ok(children.includes('Layla') && children.includes('Daughter · Age 24'), 'daughter in the children row');
ok(children.includes('Omar') && children.includes('Nephew · Age 20'), 'nephew in the children generation');
ok(children.indexOf('Karim') < children.indexOf('Layla'), 'children oldest first');
eq(rowText('grandchildren'), `Salma ${S.player.familyName} — Granddaughter · Age 3`,
  'grandchild in her own row');
const allText = rows.flatMap(r => r.entries.map(e => e.name)).join(' ');
ok(!allText.includes('Tarek Fouad') && !allText.includes('Adel Rizk'),
  'friend and boss are not family and stay out of the tree');
ok(!/half|step/i.test(rows.flatMap(r => r.entries.map(e => e.label)).join(' ')),
  'no half/step word worked out from a child having a different other parent');
const names = rows.flatMap(r => r.entries.map(e => e.id));
eq(new Set(names).size, names.length, 'nobody stands in the tree twice');

const html = renderFamilyTreeHtml(S);
ok(html.includes('data-panel="people-family-tree"'), 'tree is one folded tap card');
ok(strip(html).includes(`Family tree ${names.length} people · tap to open`),
  'head names the tree and the exact count');
ok(strip(html).includes('Only family on record is shown.'), 'one plain line: recorded family only');
const tab = renderPeopleTabHtml(S, { peopleSub: 'circle' });
ok(tab.includes('data-panel="people-family-tree"'), 'tree stands on the People tab');
ok(tab.indexOf('people-family-tree') < tab.indexOf('people-closeness'),
  'tree before the closeness drawing and the cards');
eq((tab.match(/data-panel="people-family-tree"/g) || []).length, 1, 'tree drawn once');

/* ---- absent parents are never invented ---- */
for (const [structure, absentWord] of [['single_mother', 'Father'], ['single_father', 'Mother'], ['orphan', null]]) {
  const T = createNewLifeState({ seed: 9202, country: 'egy', birthYear: 2000, familyStructure: structure });
  ensureExtendedState(T);
  const tRows = familyTreeRows(T);
  const tText = tRows.flatMap(r => r.entries.map(e => `${e.name} ${e.label}`)).join(' | ');
  if (absentWord) ok(!new RegExp(`— ${absentWord}\\b| ${absentWord} ·`).test(tText)
    && !tRows.flatMap(r => r.entries).some(e => e.label === absentWord),
    `${structure}: absent ${absentWord.toLowerCase()} not shown`);
  if (structure === 'orphan') {
    ok(!tRows.flatMap(r => r.entries).some(e => ['Father', 'Mother'].includes(e.label)),
      'orphan: neither parent invented');
    ok(tRows.flatMap(r => r.entries).some(e => /guardian/i.test(e.label)),
      'orphan: the guardian who raised them is on the tree');
  }
  ok(!tRows.some(r => r.id === 'grandparents'),
    `${structure}: no grandparents invented for a new life`);
}

/* ---- half/step only when recorded ---- */
{
  const T = createNewLifeState({ seed: 9303, country: 'gbr', birthYear: 1985, gender: 'f' });
  ensureExtendedState(T);
  const half = addPerson(T, { firstName: 'Eve', familyName: T.player.familyName, gender: 'f', age: 30, role: 'sibling', relationLabel: 'Half-sister' });
  T.relations.siblingIds.push(half.id);
  const stepdad = addPerson(T, { firstName: 'Paul', familyName: 'Reed', gender: 'm', age: 70, role: 'stepfather', relationLabel: 'Stepfather' });
  const stepson = addPerson(T, { firstName: 'Ben', familyName: 'Reed', gender: 'm', age: 12, role: 'stepchild', relationLabel: 'Stepson' });
  T.relations.childIds.push(stepson.id);
  const labels = familyTreeRows(T).flatMap(r => r.entries.map(e => `${e.name}:${e.label}`)).join(' | ');
  ok(labels.includes('Eve') && labels.includes(':Half-sister'), 'recorded half-sister keeps her word');
  ok(labels.includes(':Stepfather'), 'recorded stepfather keeps his word, with the parents');
  ok(labels.includes(':Stepson'), 'recorded stepson keeps his word, with the children');
}

/* ---- partner is never wife/husband; one-person tree is no tree ---- */
{
  const T = createNewLifeState({ seed: 9404, country: 'usa', birthYear: 1995, gender: 'm' });
  ensureExtendedState(T);
  const partner = addPerson(T, { firstName: 'June', familyName: 'Park', gender: 'f', age: 29, role: 'partner', relationLabel: 'Wife' });
  T.relations.partnerId = partner.id;
  const yoursT = familyTreeRows(T).find(r => r.id === 'yours').entries;
  eq(yoursT.find(e => e.name === 'June Park').label, 'Partner',
    'a partner labelled Wife on an old save still reads Partner');
  const lone = createNewLifeState({ seed: 9505, country: 'usa', birthYear: 1995, familyStructure: 'orphan' });
  ensureExtendedState(lone);
  lone.relations.siblingIds = []; lone.relations.guardianId = null;
  for (const p of Object.values(lone.people)) if (p.id !== lone.player.id) delete lone.people[p.id];
  eq(renderFamilyTreeHtml(lone), '', 'a tree of one person is not drawn');
}

/* ---- a child's ex stays off; a widowed in-law stays ---- */
{
  const T = createNewLifeState({ seed: 9454, country: 'egy', birthYear: 1975, gender: 'f' });
  ensureExtendedState(T);
  const child = addPerson(T, { firstName: 'Yusuf', familyName: T.player.familyName, gender: 'm', age: 30, role: 'child', relationLabel: 'Son' });
  child.parentIds = ['player'];
  T.relations.childIds.push(child.id);
  const childEx = addPerson(T, { firstName: 'Sara', familyName: 'Adel', gender: 'f', age: 29, role: 'in-law', relationLabel: "Yusuf's ex-partner" });
  childEx.partnerRecord = { partnerId: child.id, stage: 'ended' };
  const lateInLaw = addPerson(T, { firstName: 'Maha', familyName: 'Samy', gender: 'f', birthYear: 2000, role: 'in-law', relationLabel: 'Daughter-in-law' });
  lateInLaw.alive = false; lateInLaw.deathYear = 2040;
  child.partnerRecord = { partnerId: lateInLaw.id, stage: 'widowed' };
  T.relations.inLawIds.push(lateInLaw.id);
  const tText = familyTreeRows(T).flatMap(r => r.entries.map(e => `${e.name} — ${e.label} · ${e.detail}`)).join(' | ');
  ok(!tText.includes('Sara Adel'), "a child's ex is history and stays off the tree");
  ok(tText.includes('Maha Samy — Daughter-in-law · 2000–2040'),
    'a widowed daughter-in-law stays beside her husband, with her years');
}

/* ---- seeded sweep: shape holds across lives ---- */
let swept = 0, withTree = 0;
for (const country of ['egy', 'usa', 'gbr', 'sau', 'deu', 'jpn'])
  for (const birthYear of [1965, 1990, 2010])
    for (const familyStructure of ['both_parents', 'single_mother', 'orphan', 'divorced']) {
      const T = createNewLifeState({ seed: 9600 + swept, country, birthYear, familyStructure });
      ensureExtendedState(T);
      T.player.age = 40; T.year = birthYear + 40; ensureExtendedState(T);
      const tRows = familyTreeRows(T);
      const ids = tRows.flatMap(r => r.entries.map(e => e.id));
      assert.equal(new Set(ids).size, ids.length, `duplicate in tree ${country} ${birthYear} ${familyStructure}`);
      assert.ok(tRows.some(r => r.id === 'yours' && r.entries[0].isPlayer), 'player leads their row');
      assert.ok(!tRows.some(r => r.id === 'grandparents'), 'no invented grandparents');
      const tHtml = renderFamilyTreeHtml(T);
      assert.ok(!/undefined|NaN|\[object Object\]/.test(tHtml), 'clean render');
      assert.ok(!/\b1 people\b/.test(strip(tHtml)), 'singular count word');
      const tabHtml = renderPeopleTabHtml(T, { peopleSub: 'circle' });
      assert.ok(tabHtml.includes('people-family-tree'), 'tree on tab');
      swept++; if (tHtml) withTree++;
    }
ok(swept === 72 && withTree === 72, `seeded sweep: ${swept} lives, tree on all ${withTree}`);

console.log(`weak9-a family tree ok (${checks} exact checks + sweep)`);
