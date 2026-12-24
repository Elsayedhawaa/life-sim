import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { estateSettlement, faraidSentence, heirsOf } from '../src/systems/estateShares.js';
/* Audit item 4: third-life estate delivery. A man died in January 2061 at 75 leaving 153,103,825 EGP and the screen said nobody was recorded, while two dead sisters' three sons stood in the closing lines; and the will card never fired in fifteen years past 60. */
function estateLife({ country = 'egy', religion = 'muslim', cash = 153103825 } = {}) {
  const S = ensureExtendedState(createNewLifeState({ seed: 5, country, birthYear: 1986 }));
  S.year = 2061; S.month = 1; S.player.age = 75;
  S.player.religion = religion; S.player.gender = 'm';
  S.money.cash = cash; S.money.savings = 0;
  S.relations.spouseIds = []; S.relations.childIds = [];
  S.relations.fatherId = null; S.relations.motherId = null;
  for (const id of [...(S.relations.siblingIds || [])]) delete S.people[id];
  S.relations.siblingIds = [];
  S.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: 2050 };
  return S;
}
function kin(S, firstName, gender, role, birthYear, { alive = true, parentIds = [] } = {}) {
  const p = createPerson(S, { firstName, familyName: S.player.familyName, gender, role, birthYear });
  p.alive = alive; p.parentIds = parentIds;
  S.people[p.id] = p;
  return p;
}
const sum = (st) => st.lines.reduce((n, l) => n + l.amount, 0);

/* 1. The fault case, exact: dead sisters Menna and Ghada, three nephews. */
{
  const S = estateLife();
  const menna = kin(S, 'Menna', 'f', 'sibling', 1990, { alive: false });
  const ghada = kin(S, 'Ghada', 'f', 'sibling', 1993, { alive: false });
  S.relations.siblingIds = [menna.id, ghada.id];
  kin(S, 'Karim', 'm', 'nephew', 2015, { parentIds: [menna.id] });
  kin(S, 'Omar', 'm', 'nephew', 2018, { parentIds: [menna.id] });
  kin(S, 'Youssef', 'm', 'nephew', 2020, { parentIds: [ghada.id] });
  assert.equal(heirsOf(S, 'player').extended.length, 3, 'the nephews are collected');
  const st = estateSettlement(S, 'player');
  assert.ok(st.ok, 'the estate settles: ' + (st.reason || ''));
  assert.deepEqual(st.lines.map(l => l.amount).sort((a, b) => b - a),
    [51034609, 51034608, 51034608], 'three nephews, equal thirds, pooled not per stirpes');
  assert.equal(sum(st), 153103825, 'the lines add to the whole estate');
  assert.ok(st.lines.every(l => l.relation === 'nephew' && l.basis === 'dhawi_al_arham'));
  assert.equal(faraidSentence(st),
    "The shares are Sharia Al-Fara'id: all to the nephews as dhawi al-arham, the nearest blood left, because no fixed-share or residuary heir survives.");
}

/* 2. Wife + nephews: she keeps 1/4, no return to her while dhawi stand. */
{
  const S = estateLife({ cash: 1200000 });
  const wife = kin(S, 'Nour', 'f', 'spouse', 1990);
  wife.maritalStatus = 'married'; S.relations.spouseIds = [wife.id];
  const sis = kin(S, 'Menna', 'f', 'sibling', 1990, { alive: false });
  S.relations.siblingIds = [sis.id];
  kin(S, 'Karim', 'm', 'nephew', 2015, { parentIds: [sis.id] });
  const st = estateSettlement(S, 'player');
  assert.ok(st.ok);
  assert.equal(st.lines.find(l => l.id === wife.id).amount, 300000, 'wife 1/4');
  assert.equal(st.lines.find(l => l.relation === 'nephew').amount, 900000, 'nephew 3/4');
  assert.equal(sum(st), st.distributable);
}

/* 3. Brother's son is residuary; brother alive shuts him out; sister
      fixed 1/2 beside him. */
{
  const S = estateLife({ cash: 900000 });
  const bro = kin(S, 'Tarek', 'm', 'sibling', 1990, { alive: false });
  S.relations.siblingIds = [bro.id];
  kin(S, 'Karim', 'm', 'nephew', 2015, { parentIds: [bro.id] });
  let st = estateSettlement(S, 'player');
  assert.ok(st.ok && st.lines.length === 1 && st.lines[0].amount === 900000
    && st.lines[0].basis === 'residue', "brother's son takes all as residuary");

  const S2 = estateLife({ cash: 900000 });
  const bro2 = kin(S2, 'Tarek', 'm', 'sibling', 1990);
  S2.relations.siblingIds = [bro2.id];
  kin(S2, 'Karim', 'm', 'nephew', 2015, { parentIds: [bro2.id] });
  st = estateSettlement(S2, 'player');
  assert.ok(st.ok && st.lines.length === 1 && st.lines[0].relation === 'brother',
    'living brother takes all, his son nothing');
}

/* 4. Dhawi classes: daughter's son (class 1) before sister's son
      (class 3); brother's daughter preferred to sister's son (art. 34);
      nephew and niece 2:1. */
{
  const S = estateLife({ cash: 600000 });
  const dau = kin(S, 'Salma', 'f', 'child', 2012, { alive: false });
  const sis = kin(S, 'Menna', 'f', 'sibling', 1990, { alive: false });
  S.relations.siblingIds = [sis.id];
  kin(S, 'Karim', 'm', 'grandchild', 2035, { parentIds: [dau.id] });
  kin(S, 'Omar', 'm', 'nephew', 2015, { parentIds: [sis.id] });
  let st = estateSettlement(S, 'player');
  assert.ok(st.ok && st.lines.length === 1 && st.lines[0].relation === 'grandson',
    "daughter's son wins class 1");

  const S2 = estateLife({ cash: 600000 });
  const bro = kin(S2, 'Tarek', 'm', 'sibling', 1990, { alive: false });
  const sis2 = kin(S2, 'Menna', 'f', 'sibling', 1992, { alive: false });
  S2.relations.siblingIds = [bro.id, sis2.id];
  kin(S2, 'Laila', 'f', 'niece', 2016, { parentIds: [bro.id] });
  kin(S2, 'Omar', 'm', 'nephew', 2015, { parentIds: [sis2.id] });
  st = estateSettlement(S2, 'player');
  assert.ok(st.ok && st.lines.length === 1 && st.lines[0].relation === 'niece',
    "brother's daughter preferred, art. 34");

  const S3 = estateLife({ cash: 900000 });
  const sis3 = kin(S3, 'Menna', 'f', 'sibling', 1990, { alive: false });
  S3.relations.siblingIds = [sis3.id];
  kin(S3, 'Karim', 'm', 'nephew', 2015, { parentIds: [sis3.id] });
  kin(S3, 'Laila', 'f', 'niece', 2016, { parentIds: [sis3.id] });
  st = estateSettlement(S3, 'player');
  assert.equal(st.lines.find(l => l.relation === 'nephew').amount, 600000, 'nephew 2/3');
  assert.equal(st.lines.find(l => l.relation === 'niece').amount, 300000, 'niece 1/3');
}

/* 5. Mother + nephew: the return to the fixed heir comes before dhawi. */
{
  const S = estateLife({ cash: 600000 });
  const mother = kin(S, 'Fatma', 'f', 'mother', 1960);
  S.relations.motherId = mother.id;
  const sis = kin(S, 'Menna', 'f', 'sibling', 1990, { alive: false });
  S.relations.siblingIds = [sis.id];
  kin(S, 'Karim', 'm', 'nephew', 2015, { parentIds: [sis.id] });
  const st = estateSettlement(S, 'player');
  assert.ok(st.ok && st.lines.length === 1 && st.lines[0].relation === 'mother'
    && st.lines[0].amount === 600000, 'mother takes all by the return');
}

/* 6. Nobody at all: honest escheat, in every law. Nephew-only settles
      in England and Wales, Turkey and will-law countries too. */
for (const [country, religion] of [['egy', 'muslim'], ['gbr', 'christian'], ['tur', 'muslim'], ['usa', 'christian']]) {
  const S = estateLife({ country, religion, cash: 500000 });
  const st = estateSettlement(S, 'player');
  assert.equal(st.ok, false, country + ' nobody');
  assert.equal(st.escheat, true, country + ' escheat named');
  assert.equal(st.reason,
    'No heir is recorded in this save — no living spouse, child, parent, brother or sister, nephew, niece or grandchild — so with no will the estate passes to the state.');

  const S2 = estateLife({ country, religion, cash: 500000 });
  const sis = kin(S2, 'Menna', 'f', 'sibling', 1990, { alive: false });
  S2.relations.siblingIds = [sis.id];
  kin(S2, 'Karim', 'm', 'nephew', 2015, { parentIds: [sis.id] });
  const st2 = estateSettlement(S2, 'player');
  assert.ok(st2.ok, country + ' nephew-only settles: ' + (st2.reason || ''));
  assert.equal(sum(st2), st2.distributable, country + ' lines add up');
}

/* 7. Dead nephew excluded; role-only nephew (no parentIds) collected. */
{
  const S = estateLife({ cash: 400000 });
  kin(S, 'Karim', 'm', 'nephew', 2015, { alive: false });
  kin(S, 'Omar', 'm', 'nephew', 2018);
  const st = estateSettlement(S, 'player');
  assert.ok(st.ok && st.lines.length === 1 && st.lines[0].name.startsWith('Omar'),
    'living role-only nephew takes, dead one does not');
}

/* 11. Will card delivery: eligible past 60, it is the next curated
      scene, not one candidate in a uniform pool behind a monthly roll. */
{
  const { pickCuratedLifeScene } = await import('../src/systems/healthDirectorEngine.js');
  const S = ensureExtendedState(createNewLifeState({ seed: 11, country: 'egy', birthYear: 1961 }));
  S.year = 2026; S.month = 6; S.player.age = 65; S.turn = 700; S.pacing = 'monthly';
  S.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: null };
  S.sceneCounts = {}; S.activeScene = null; S.sceneQueue = [];
  for (let i = 0; i < 12; i++) {
    const sc = pickCuratedLifeScene(S);
    assert.equal(sc?.baseId, 'st_sixty_estate_reflection',
      'every curated pick past 60 without a will is the will card, pick ' + i);
    assert.equal(sc.title, 'Will, deeds, and accounts');
  }
  S.willPlan.draftedYear = 2026;
  const after = pickCuratedLifeScene(S);
  assert.notEqual(after?.baseId, 'st_sixty_estate_reflection', 'drafted will stops the guarantee');
}


console.log('audit estate delivery - OK');
