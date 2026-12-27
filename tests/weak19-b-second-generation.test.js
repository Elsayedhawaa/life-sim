import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { continueAsChild, triggerPlayerDeath, buildLegacySummary } from '../src/systems/healthDirectorEngine.js';
import { tickNpcAutonomyYearly, npcHaveChild, interactWithPerson, buildNpcFamilyTransitionScene } from '../src/systems/soulEngine.js';
import { setBusinessHeir, setWillPrimaryHeir, clearBusinessHeir, clearWillPrimaryHeir, renderBusinessWillSection, renderWillHeirSection } from '../src/systems/businessLegacy.js';

/* Weak19-B second generation / dynasty / adult children.
   Probe before: heir unemployed, kin flattened, stuck adult child,
   great-grandchild a "friend", per-business heir flipping the whole
   estate, ask-help farm, dead continue button. */

function base(country = 'egy', seed = 7) {
  const s = createNewLifeState({ country, seed, birthYear: 1960 });
  ensureExtendedState(s);
  s.year = 2026; s.month = 5; s.player.age = 66; s.money.cash = 800000;
  return s;
}
function add(s, opts, extra = {}) {
  const p = createPerson(s, opts);
  Object.assign(p, extra);
  s.people[p.id] = p;
  return p;
}

/* 1. Continue as child: NPC title+wage job survives, kin keep their
      places, married heir rents instead of living free in the sold home. */
{
  const s = base();
  const wife = add(s, { age: 63, gender: 'f', role: 'spouse', relationLabel: 'Wife', nationality: 'egy', residenceCountry: 'egy' });
  s.relations.spouseIds = [wife.id];
  const son = add(s, { age: 38, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player', wife.id], leftHome: true });
  const dil = add(s, { age: 36, gender: 'f', role: 'in-law', relationLabel: 'Daughter-in-law', nationality: 'egy', residenceCountry: 'egy' },
    { spouseIds: [son.id] });
  son.spouseIds = [dil.id]; son.maritalStatus = 'married';
  const gc = add(s, { age: 20, gender: 'f', role: 'grandchild', relationLabel: 'Granddaughter', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: [son.id, dil.id] });
  const ggc = add(s, { age: 1, gender: 'm', role: 'great_grandchild', relationLabel: 'Great-grandson', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: [gc.id] });
  const dau = add(s, { age: 35, gender: 'f', role: 'child', relationLabel: 'Daughter', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player', wife.id], leftHome: true });
  const dauHus = add(s, { age: 37, gender: 'm', role: 'in-law', relationLabel: 'Son-in-law', nationality: 'egy', residenceCountry: 'egy' },
    { spouseIds: [dau.id] });
  dau.spouseIds = [dauHus.id];
  const nephew = add(s, { age: 15, gender: 'm', role: 'nephew', relationLabel: 'Nephew', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: [dau.id, dauHus.id] });
  s.relations.childIds = [son.id, dau.id];
  s.relations.inLawIds = [dil.id, dauHus.id];
  /* The shape NPC autonomy actually writes: title + wage, no job object. */
  son.career = { title: 'Senior Engineer', employer: 'Nile Works', monthlyIncomeNative: 20000, savingsLocal: 50000 };
  triggerPlayerDeath(s, 'test');
  const n = continueAsChild(s, son.id);
  assert.ok(n, 'heir continues');
  assert.equal(n.generation, 2);
  assert.equal(n.career.employed, true, 'heir keeps the job the record says he has');
  assert.equal(n.career.job.title, 'Senior Engineer');
  assert.equal(n.career.job.monthlyGross, 20000, 'quote is the wage: exact, not re-rolled');
  assert.equal(n.career.job.employer, 'Nile Works');
  assert.equal(n.money.savings, 50000, 'his own savings carry');
  assert.equal(n.people[gc.id].role, 'child');
  assert.equal(n.people[ggc.id].role, 'grandchild', 'heir grandchild is a grandchild, not an acquaintance');
  assert.equal(n.people[ggc.id].relationLabel, 'Grandson');
  assert.equal(n.people[nephew.id].role, 'nephew');
  assert.equal(n.people[dauHus.id].role, 'in-law');
  assert.equal(n.people[dauHus.id].relationLabel, 'Brother-in-law');
  assert.ok(n.relations.inLawIds.includes(dauHus.id));
  assert.ok(n.relations.extendedKinIds.includes(nephew.id));
  assert.ok(n.relations.extendedKinIds.includes(ggc.id));
  assert.equal(n.housing.mode, 'rent', 'married heir who left home does not live rent-free in the sold family home');
  assert.ok(n.housing.monthlyRent > 0);
  assert.ok(n.journal.some(j => j.text.includes('modelled')), 'rent labelled modelled');
  assert.equal(continueAsChild(s, dau.id), null, 'one continuation only');
}

/* 2. Death page offers a parentIds-only child; the button must work. */
{
  const s = base();
  const c = add(s, { age: 34, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player'] });
  triggerPlayerDeath(s, 'test');
  assert.deepEqual(buildLegacySummary(s).livingChildren.map(x => x.id), [c.id]);
  const n = continueAsChild(s, c.id);
  assert.ok(n, 'offered child can actually continue');
  assert.equal(n.player.age, 34);
}

/* 3. Minor heir with no living parent lives with an adult sibling. */
{
  const s = base();
  const sis = add(s, { age: 28, gender: 'f', role: 'child', relationLabel: 'Daughter', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player'], leftHome: true });
  const kid = add(s, { age: 10, gender: 'f', role: 'child', relationLabel: 'Daughter', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player'] });
  s.relations.childIds = [sis.id, kid.id];
  triggerPlayerDeath(s, 'test');
  const n = continueAsChild(s, kid.id);
  assert.ok(n);
  assert.equal(n.housing.mode, 'guardian');
  assert.equal(n.relations.guardianId, sis.id);
}

/* 4. Stuck adult child: first job and leaving home stay possible past
      the old exact-22 / 18-24 windows; savings are not wiped by a job. */
{
  const s = base(); s.player.age = 58;
  const c = add(s, { age: 30, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player'], leftHome: false, householdWith: 'player' });
  c.career.title = 'School Leaver'; c.career.monthlyIncomeNative = 0; c.career.savingsLocal = 400000;
  s.relations.childIds = [c.id];
  for (let y = 0; y < 10; y++) { s.year++; c.age++; tickNpcAutonomyYearly(s); s.sceneQueue = []; s.activeScene = null; }
  assert.equal(c.leftHome, true, 'a 40-year-old is not stuck at home for ever');
  assert.ok(c.career.monthlyIncomeNative > 0, 'first job door did not close at 22');
  assert.ok(c.career.savingsLocal >= 400000, 'starting work never wipes savings already there');
}

/* 5. A grandchild's baby is a great-grandchild, in the family. */
{
  const s = base(); s.player.age = 75;
  const gc = add(s, { age: 26, gender: 'f', role: 'grandchild', relationLabel: 'Granddaughter', nationality: 'egy', residenceCountry: 'egy' },
    { leftHome: true });
  const hus = add(s, { age: 28, gender: 'm', role: 'in-law', relationLabel: 'In-law', nationality: 'egy', residenceCountry: 'egy' },
    { spouseIds: [gc.id] });
  gc.spouseIds = [hus.id]; gc.maritalStatus = 'married';
  npcHaveChild(s, gc, hus);
  const baby = Object.values(s.people).find(p => p.age === 0);
  assert.equal(baby.role, 'great_grandchild');
  assert.match(baby.relationLabel, /^Great-grand/);
  assert.ok(s.journal.some(j => j.text.includes('You are a great-grandparent now.')));
}

/* 6. Succession choice: per-business heir does not flip the primary;
      clearing an heir is a real choice both places. */
{
  const s = base('usa'); s.player.age = 60;
  const a = add(s, { age: 35, gender: 'f', role: 'child', relationLabel: 'Daughter', nationality: 'usa', residenceCountry: 'usa' },
    { parentIds: ['player'] });
  const b = add(s, { age: 32, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'usa', residenceCountry: 'usa' },
    { parentIds: ['player'] });
  s.relations.childIds = [a.id, b.id];
  const cafe = { id: 'b1', name: 'Cafe', heirId: null };
  const bakery = { id: 'b2', name: 'Bakery', heirId: null };
  s.career.businesses = [cafe, bakery];
  assert.ok(setBusinessHeir(s, cafe, a.id).ok);
  assert.equal(s.willPlan.primaryHeirId, a.id, 'first naming sets the primary');
  const r = setBusinessHeir(s, bakery, b.id);
  assert.ok(r.ok);
  assert.equal(bakery.heirId, b.id);
  assert.equal(cafe.heirId, a.id);
  assert.equal(s.willPlan.primaryHeirId, a.id, 'naming the bakery heir does not flip the whole estate');
  assert.ok(r.msg.includes('stays your primary heir'), 'the choice says what it did');
  assert.ok(renderBusinessWillSection(s, bakery).includes('data-action="biz-clear-heir"'));
  assert.ok(clearBusinessHeir(s, bakery).ok);
  assert.equal(bakery.heirId, null, 'cleared business heir: sold into the estate');
  assert.equal(s.willPlan.primaryHeirId, a.id, 'clearing one business leaves the primary alone');
  assert.ok(renderWillHeirSection(s).includes('data-action="will-clear-heir"'));
  assert.ok(clearWillPrimaryHeir(s).ok);
  assert.equal(s.willPlan.primaryHeirId, null);
  assert.ok(setWillPrimaryHeir(s, b.id).ok, 'naming again after clearing works');
  assert.equal(s.willPlan.primaryHeirId, b.id);
}

/* 7. Ask-help farm closed: one grant a year, and a rich parent is refused. */
{
  const s = base(); s.player.age = 60; s.money.cash = 1000;
  const c = add(s, { age: 35, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player'], leftHome: true });
  c.career = { title: 'Engineer', monthlyIncomeNative: 30000, savingsLocal: 1000000 };
  c.rel.affection = 90; c.rel.trust = 90; c.rel.resentment = 0;
  s.relations.childIds = [c.id];
  const first = interactWithPerson(s, c.id, 'ask_for_help', {});
  assert.ok(first.ok, 'real need is helped');
  const cashAfter = s.money.cash, savAfter = c.career.savingsLocal;
  s.turn++; s.month++;
  const second = interactWithPerson(s, c.id, 'ask_for_help', {});
  assert.equal(second.ok, false, 'no monthly drain');
  assert.equal(s.money.cash, cashAfter);
  assert.equal(c.career.savingsLocal, savAfter);
  /* A year later, but the parent is holding plenty: refused plainly. */
  s.year++; s.money.cash = 5000000;
  const rich = interactWithPerson(s, c.id, 'ask_for_help', {});
  assert.equal(rich.ok, false);
  assert.ok(rich.msg.includes('Ask when you actually need it.'));
  assert.equal(c.career.savingsLocal, savAfter, 'rich ask takes nothing');
}

/* 8. Adult-child job-loss milestone: exact support quote, practical
      help raises rehire, sending nothing while able is remembered. */
{
  const s = base(); s.player.age = 60; s.money.cash = 100000;
  const c = add(s, { age: 35, gender: 'f', role: 'child', relationLabel: 'Daughter', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player'], leftHome: true });
  c.career = { title: 'Seeking Work', monthlyIncomeNative: 0, savingsLocal: 5000 };
  s.relations.childIds = [c.id];
  const scene = buildNpcFamilyTransitionScene(s, { kind: 'jobloss', personId: c.id, year: s.year, amount: 20000, country: 'egy', details: 'Her wage was 20,000 EGP/mo.' });
  assert.ok(scene);
  assert.equal(scene.choices.length, 3);
  assert.ok(scene.choices[0].label.includes('20,000'), 'quote is one month of the lost wage');
  scene.choices[0].effect(s);
  assert.equal(c.career.savingsLocal, 25000, 'charge equals quote, into her savings');
  assert.equal(s.money.cash, 80000);
  scene.choices[0].effect(s);
  assert.equal(c.career.savingsLocal, 25000, 'answered once, never twice');

  const s2 = base(); s2.player.age = 60; s2.money.cash = 100000;
  const c2 = add(s2, { age: 35, gender: 'f', role: 'child', relationLabel: 'Daughter', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player'], leftHome: true });
  c2.career = { title: 'Seeking Work', monthlyIncomeNative: 0, savingsLocal: 5000 };
  c2.rel.resentment = 0;
  s2.relations.childIds = [c2.id];
  const scene2 = buildNpcFamilyTransitionScene(s2, { kind: 'jobloss', personId: c2.id, year: s2.year, amount: 20000, country: 'egy' });
  scene2.choices[1].effect(s2); /* send nothing */
  assert.ok(c2.rel.resentment > 0, 'refusing while able is remembered');
  assert.ok(s2.journal.some(j => j.text.includes('noticed')));

  const s3 = base(); s3.player.age = 60; s3.money.cash = 0;
  const c3 = add(s3, { age: 35, gender: 'f', role: 'child', relationLabel: 'Daughter', nationality: 'egy', residenceCountry: 'egy' },
    { parentIds: ['player'], leftHome: true });
  c3.career = { title: 'Seeking Work', monthlyIncomeNative: 0, savingsLocal: 5000 };
  s3.relations.childIds = [c3.id];
  const scene3 = buildNpcFamilyTransitionScene(s3, { kind: 'jobloss', personId: c3.id, year: s3.year, amount: 20000, country: 'egy' });
  assert.equal(scene3.choices[0].available(), false, 'support locked when cash cannot cover the quote');
  scene3.choices[2].effect(s3); /* practical help */
  assert.equal(c3.jobSearchHelpUntilYear, s3.year + 1, 'practical help is a real rehire boost window');
}

console.log('ok weak19-b second generation');
