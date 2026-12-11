import assert from 'node:assert/strict';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import { COUNTRY_IDS } from '../src/data/countries.js';
import { collectExtendedLifeScenes, adultChildIntroductionChoice } from '../src/systems/storyLibrary.js';
import { introduceNpcPartner, npcPartnerRecordOf, breakupNpcPartner } from '../src/systems/soulEngine.js';

let checks = 0;
const ok = (v, m) => { assert.ok(v, m); checks++; };

const READY = {
  jobTitle: 'Engineer', monthlyIncomeNative: 30000, savingsLocal: 180000,
  degree: 'engineering', leftHome: true,
  traits: { warmth: 85, pride: 35, materialism: 40, traditionalism: 85, ambition: 45, reliability: 85 },
  affection: 90
};
function state(specs, { country = 'egy', seed = 41, year = 2023, month = 6 } = {}) {
  const S = createNewLifeState({ country, birthYear: year - 55, seed });
  ensureExtendedState(S);
  S.player.age = 55; S.year = year; S.month = month; S.pacing = 'monthly';
  S.money.cash = 5000000; S.money.savings = 50000;
  const kids = specs.map((spec, i) => {
    const child = createPerson(S, {
      role: 'child', age: spec.age ?? 30, gender: spec.gender || (i % 2 ? 'm' : 'f'),
      relationLabel: (spec.gender || (i % 2 ? 'm' : 'f')) === 'f' ? 'Daughter' : 'Son',
      nationality: country, residenceCountry: country, city: S.city,
      firstName: spec.firstName, jobTitle: spec.jobTitle, degree: spec.degree,
      monthlyIncomeNative: spec.monthlyIncomeNative, savingsLocal: spec.savingsLocal,
      traits: spec.traits, affection: spec.affection
    });
    child.maritalStatus = 'single'; child.spouseIds = [];
    child.leftHome = spec.leftHome ?? true;
    if (spec.partnerHistory) child.partnerHistory = spec.partnerHistory;
    if (spec.partnerRecord) child.partnerRecord = spec.partnerRecord;
    S.people[child.id] = child;
    return child;
  });
  S.relations.childIds = kids.map(k => k.id);
  return { S, kids };
}
function builders(S) {
  const out = new Map();
  collectExtendedLifeScenes(S, (k, fn) => out.set(k, fn));
  return out;
}
const introKeys = (S) => [...builders(S).keys()]
  .filter(k => k === 'st_child_wedding_wali' || k.startsWith('st_child_introduces_partner_'));
const journalText = (S) => (S.journal || []).map(j => j.text || j.line || '').join('\n');
const weightOf = (choice, child) => choice.eligible.find(e => e.id === child.id)?.weight;

/* Not first-only: three identical eligible children each get chosen over
   many months/seeds, and the choice is stable within a month and pure
   (no RNG consumed, no partner invented by choosing). */
{
  const { S, kids } = state([
    { firstName: 'Amira', age: 30, ...READY },
    { firstName: 'Karim', age: 30, ...READY },
    { firstName: 'Salma', age: 30, ...READY }
  ]);
  const counts = new Map(kids.map(k => [k.id, 0]));
  for (let seed = 1; seed <= 20; seed++) {
    for (let month = 1; month <= 12; month++) {
      S.seed = seed; S.month = month;
      const rngBefore = S.rngState;
      const choice = adultChildIntroductionChoice(S);
      ok(choice && counts.has(choice.child.id), 'choice is one of the eligible children');
      ok(S.rngState === rngBefore, 'choosing consumes no RNG');
      ok(adultChildIntroductionChoice(S).child.id === choice.child.id,
        'same month, same child (restore-stable)');
      counts.set(choice.child.id, counts.get(choice.child.id) + 1);
    }
  }
  for (const k of kids) {
    ok(counts.get(k.id) >= 36, `${k.firstName} chosen a real share (${counts.get(k.id)}/240)`);
  }
  ok(kids.every(k => !npcPartnerRecordOf(S, k)), 'choosing alone invents no partner');
}

/* Weighting: age/readiness/traits move the draw. A settled 32-year-old
   outweighs a 23-year-old still studying at home, and wins most draws
   even sitting second in childIds. */
{
  const { S, kids } = state([
    { firstName: 'Young', age: 23, jobTitle: 'University Student', monthlyIncomeNative: 0,
      savingsLocal: 0, leftHome: false, affection: 45,
      traits: { warmth: 30, pride: 85, materialism: 60, traditionalism: 25, ambition: 90, reliability: 35 } },
    { firstName: 'Settled', age: 32, ...READY }
  ]);
  const choice = adultChildIntroductionChoice(S);
  ok(weightOf(choice, kids[1]) > weightOf(choice, kids[0]) * 2,
    `ready child outweighs unready (${weightOf(choice, kids[1]).toFixed(1)} vs ${weightOf(choice, kids[0]).toFixed(1)})`);
  let settled = 0;
  for (let seed = 1; seed <= 30; seed++) for (let month = 1; month <= 12; month++) {
    S.seed = seed; S.month = month;
    if (adultChildIntroductionChoice(S).child.id === kids[1].id) settled++;
  }
  ok(settled > 252, `ready second child wins most draws (${settled}/360)`);
}

/* Pending introduction wins outright: the second child's partner is
   already on the record, so the scene rebuilds for that child and that
   partner — the first child is not substituted, and the journal names
   the actual child and partner. */
{
  const { S, kids } = state([
    { firstName: 'First', age: 34, ...READY },
    { firstName: 'Second', age: 29, ...READY }
  ]);
  const partner = introduceNpcPartner(S, kids[1]);
  const choice = adultChildIntroductionChoice(S);
  ok(choice.child.id === kids[1].id && choice.pending, 'pending child chosen, not the first');
  const keys = introKeys(S);
  ok(keys.length === 1, 'one introduction scene offered');
  const scene = builders(S).get(keys[0])();
  ok(scene.speakerId === kids[1].id, 'scene speaker is the actual child');
  ok(scene.text.includes(kids[1].fullName) && scene.text.includes(partner.fullName),
    'scene names the actual child and partner');
  ok(!npcPartnerRecordOf(S, kids[0]), 'no partner invented for the sibling');
  scene.choices[1].effect(S);
  ok(journalText(S).includes(partner.fullName) && journalText(S).includes(kids[1].firstName),
    'journal names the actual partner and child');
  ok(!journalText(S).includes(kids[0].fullName), 'journal does not name the sibling');
}

/* A sibling's first introduction is not blocked by the shared legacy key
   having been spent, and the family spacing cap holds: one new
   introduction per calendar year, the next sibling the year after. */
{
  const { S, kids } = state([
    { firstName: 'Elder', age: 33, ...READY },
    { firstName: 'Younger', age: 30, ...READY }
  ]);
  S.sceneCounts = { st_child_wedding_wali: 1 };
  const keys = introKeys(S);
  ok(keys.length === 1 && keys[0].startsWith('st_child_introduces_partner_'),
    'sibling first introduction gets its own key after the legacy key is spent');
  const scene = builders(S).get(keys[0])();
  const chosen = kids.find(k => k.id === scene.speakerId);
  const other = kids.find(k => k.id !== scene.speakerId);
  const partner = npcPartnerRecordOf(S, chosen)?.partner;
  ok(partner && scene.text.includes(chosen.fullName) && scene.text.includes(partner.fullName),
    'scene names the chosen child and their partner');
  ok(keys[0] === `st_child_introduces_partner_${chosen.id}_1`, 'key names the chosen child');
  scene.choices[0].effect(S);
  ok(journalText(S).includes(chosen.fullName) && journalText(S).includes(partner.fullName),
    'gift journal names the actual child and partner in full');
  /* Same year: the other sibling waits, even once this couple moves on. */
  S.sceneCounts[keys[0]] = 1;
  chosen.partnerRecord.stage = 'engaged'; partner.partnerRecord.stage = 'engaged';
  ok(adultChildIntroductionChoice(S) === null, 'no second family introduction in one year');
  ok(introKeys(S).length === 0, 'no introduction scene offered that year');
  S.year++; S.player.age++; kids.forEach(k => k.age++);
  const next = adultChildIntroductionChoice(S);
  ok(next && next.child.id === other.id && next.introCount === 0,
    'the other sibling introduces first-time the next year');
  const nextKeys = introKeys(S);
  ok(nextKeys[0] === `st_child_introduces_partner_${other.id}_1`,
    'next sibling key is their own first introduction');
}

/* Breakup waiting: a child whose couple ended years ago outweighs one
   whose couple ended last year, and a repeat is weighted below a
   sibling's first introduction, all else equal. */
{
  const ended = (endedYear) => ({
    partnerHistory: [{ partnerId: `ex_${endedYear}`, stageReached: 'introduced',
      introducedYear: endedYear - 2, endedYear, reason: 'drift' }],
    partnerRecord: { partnerId: `ex_${endedYear}`, stage: 'ended', endedYear }
  });
  const { S, kids } = state([
    { firstName: 'Recent', age: 32, ...READY, ...ended(2022) },
    { firstName: 'LongAgo', age: 32, ...READY, ...ended(2017) },
    { firstName: 'FirstTimer', age: 32, ...READY }
  ]);
  const choice = adultChildIntroductionChoice(S);
  ok(weightOf(choice, kids[1]) > weightOf(choice, kids[0]),
    'longer since the breakup, heavier weight');
  ok(weightOf(choice, kids[2]) > weightOf(choice, kids[1]),
    'a first introduction outweighs a repeat, all else equal');
  /* In the year of the split itself, that child is not eligible at all. */
  kids[0].partnerRecord.endedYear = S.year;
  kids[0].partnerHistory[0].endedYear = S.year;
  ok(!adultChildIntroductionChoice(S).eligible.some(e => e.id === kids[0].id),
    'no new introduction in the year of the split');
}

/* Real breakup flow: after the elder splits and a year passes, the elder
   can be chosen again as a repeat while the younger sibling's first
   introduction also stays in the draw — neither is first-only. */
{
  const { S, kids } = state([
    { firstName: 'Elder', age: 33, ...READY },
    { firstName: 'Younger', age: 30, ...READY }
  ]);
  const ex = introduceNpcPartner(S, kids[0]);
  breakupNpcPartner(S, kids[0], 'drift');
  S.year++; S.player.age++; kids.forEach(k => k.age++); ex.age++;
  S.sceneCounts = { st_child_wedding_wali: 1 };
  const choice = adultChildIntroductionChoice(S);
  ok(choice.eligible.length === 2, 'both the repeat and the first-timer are eligible');
  ok(choice.eligible.find(e => e.id === kids[0].id).introCount === 1, 'elder counts as a repeat');
  ok(choice.eligible.find(e => e.id === kids[1].id).introCount === 0, 'younger counts as a first');
}

/* Family repetition cap: two repeat introductions already done across
   the family closes the scene to further repeats, but a sibling's first
   introduction is never capped by them. */
{
  const twice = (tag) => ({
    partnerHistory: [2016, 2020].map(y => ({ partnerId: `ex_${tag}_${y}`,
      stageReached: 'introduced', introducedYear: y - 1, endedYear: y, reason: 'drift' })),
    partnerRecord: { partnerId: `ex_${tag}_2020`, stage: 'ended', endedYear: 2020 }
  });
  const once = {
    partnerHistory: [{ partnerId: 'ex_once', stageReached: 'introduced',
      introducedYear: 2019, endedYear: 2021, reason: 'drift' }],
    partnerRecord: { partnerId: 'ex_once', stage: 'ended', endedYear: 2021 }
  };
  const { S, kids } = state([
    { firstName: 'Aya', age: 36, ...READY, ...twice('aya') },
    { firstName: 'Omar', age: 34, ...READY, ...twice('omar') },
    { firstName: 'Repeat', age: 32, ...READY, ...once },
    { firstName: 'FirstTimer', age: 29, ...READY }
  ]);
  const choice = adultChildIntroductionChoice(S);
  ok(choice && choice.child.id === kids[3].id,
    'first introduction still offered after the family repeat cap');
  ok(choice.eligible.length === 1, 'repeat children are capped out of the draw');
  S.relations.childIds = kids.slice(0, 3).map(k => k.id);
  ok(adultChildIntroductionChoice(S) === null,
    'no repeat introduction scene once the family cap is spent');
}

/* All 18 countries: a choice is made, the scene builds, and it names the
   chosen child and a real recorded partner, with no placeholder text. */
{
  ok(COUNTRY_IDS.length === 18, `18 countries (${COUNTRY_IDS.length})`);
  for (const country of COUNTRY_IDS) {
    const { S, kids } = state([
      { firstName: 'Elder', age: 31, ...READY },
      { firstName: 'Younger', age: 28, ...READY }
    ], { country, seed: 9 });
    const choice = adultChildIntroductionChoice(S);
    ok(choice && kids.some(k => k.id === choice.child.id), `${country}: a child is chosen`);
    const keys = introKeys(S);
    ok(keys.length === 1, `${country}: one introduction scene`);
    const scene = builders(S).get(keys[0])();
    const partner = npcPartnerRecordOf(S, choice.child)?.partner;
    ok(scene.speakerId === choice.child.id && partner
      && scene.text.includes(choice.child.fullName) && scene.text.includes(partner.fullName),
      `${country}: scene names the chosen child and partner`);
    ok(!/undefined|NaN|\[object/.test(scene.title + scene.text), `${country}: no placeholder text`);
  }
}

console.log(`adult-child introduction choice ok (${checks} checks)`);
