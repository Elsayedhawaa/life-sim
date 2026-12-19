/* Slice D estate / primary heir / continuation / death summary. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(k) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const views = await import('../src/ui/views.js');
const { continueAsChild, triggerPlayerDeath } = await import('../src/systems/healthDirectorEngine.js');
const { primaryHeirEffectText, renderWillHeirSection } = await import('../src/systems/businessLegacy.js');
const { getCurrentChapter } = await import('../src/systems/storyLibrary.js');
const { buildPlayerEstateRecord } = await import('../src/systems/companyEstate.js');

function life(country = 'egy') {
  const S = createNewLifeState({ seed: 12, country, birthYear: 1946, familyTier: 'wealthy', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 80; S.money.cash = 5000000;
  return S;
}

/* Death summary: grammar, major events only, Legacy reasons, itemized sale. */
{
  const S = life();
  const child = createPerson(S, { age: 53, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' });
  S.people[child.id] = child; S.relations.childIds = [child.id];
  S.housing.properties.push({ id: 'prop_test_home', name: 'Zamalek Apartment', shape: 'apartment', country: 'egy', city: 'Cairo', valueInPlayerMoney: 2000000, nativeValue: 2000000, conditionPct: 90, furnishedRooms: {}, upgrades: [] });
  S.journal = [
    { text: 'You died.', year: 2026, month: 1, age: 80, category: 'milestone' },
    { text: 'You paid zakat this year.', year: 2025, month: 1, age: 79, category: 'milestone' },
    { text: 'You married Sara in a small wedding.', year: 1975, month: 6, age: 29, category: 'milestone' },
    { text: 'Your son was born.', year: 1973, month: 3, age: 27, category: 'milestone' },
    { text: 'Born in a village near Cairo, Egypt in 1946.', year: 1946, month: 1, age: 0, category: 'milestone' },
  ];
  S.gameOver = true; S.player.alive = false; S.player.deathCause = 'peacefully';
  const html = views.renderLegacyScreenHtml(S);
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(text, /Passed away peacefully in Egypt\./);
  assert.ok(!text.includes('of peacefully'), 'no "of peacefully"');
  assert.ok(!text.includes('zakat'), 'routine zakat line is not a closing line');
  assert.match(text, /You married Sara in a small wedding\./);
  assert.match(text, /Born in a village near Cairo, Egypt\./);
  assert.ok(!text.includes('near Egypt'), 'no "near Egypt"');
  assert.ok(!text.includes('in 1946'), 'birth year is not repeated in the line');
  assert.match(text, /Why that score:/);
  assert.match(text, /Before you choose who continues: the sale of Zamalek Apartment is sold into the estate for/);
  assert.match(text, /receives [\d,]+ EGP in cash/);
  /* Printed parts add to the estate total. */
  const rec = buildPlayerEstateRecord(S);
  const partsSum = rec.settlement.estate.parts.reduce((n, x) => n + x.amount, 0);
  assert.equal(partsSum, rec.settlement.estate.total, 'estate parts add to the printed total');
}

/* Continuation: prior job/education/journal, Legacy explained, age framing. */
{
  const S = life();
  const child = createPerson(S, { age: 53, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' });
  child.birthYear = 1973;
  child.career = { ...(child.career || {}), title: 'Operations Coordinator', savingsLocal: 1000 };
  child.education = { degree: { name: 'BCom' }, highSchoolScore: 65 };
  S.people[child.id] = child; S.relations.childIds = [child.id];
  S.journal = [{ text: 'You married Sara in a small wedding.', year: 1975, month: 6, age: 29, category: 'milestone' }];
  triggerPlayerDeath(S, 'peacefully');
  const next = continueAsChild(S, child.id);
  assert.ok(next, 'child continues');
  assert.equal(next.player.age, 53);
  assert.equal(next.career.lastJobTitle, 'Operations Coordinator', 'prior job carried');
  assert.ok(next.career.history?.length, 'work history carried');
  assert.equal(next.education.degrees.length, 1, 'degree carried');
  assert.ok(next.previousGenerationJournal?.length >= 1, 'previous journal readable');
  const journalText = next.journal.map(j => j.text).join('\n');
  assert.match(journalText, /Milestones and Legacy:/);
  assert.match(journalText, /finished with a Legacy Score of \d+\/100/);
  assert.match(journalText, /You carry your own record with you: work as Operations Coordinator and a degree/);
  const chapter = getCurrentChapter(next);
  assert.notEqual(chapter.id, 'first_steps', 'a 53-year-old is not First Steps');
  assert.ok(!chapter.beats.some(b => /first job/i.test(b.text)), 'no first-job beat at 53');
}

/* Primary heir: truth by law. */
{
  const S = life('egy');
  const child = createPerson(S, { age: 40, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' });
  S.people[child.id] = child; S.relations.childIds = [child.id];
  const fixed = primaryHeirEffectText(S, child.fullName);
  assert.match(fixed, /Cash shares are fixed by .* and naming .* does not change them\./);
  const willHtml = renderWillHeirSection(S);
  assert.match(willHtml.replace(/<[^>]+>/g, ' '), /does not change them/);
  const S2 = life('usa');
  const child2 = createPerson(S2, { age: 40, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'usa', residenceCountry: 'usa' });
  S2.people[child2.id] = child2; S2.relations.childIds = [child2.id];
  S2.willPlan = { charityPct: 0, primaryHeirId: child2.id, draftedYear: 2026 };
  const willText = primaryHeirEffectText(S2, child2.fullName);
  assert.match(willText, /takes the whole estate after charity and tax, because the law here lets your will decide\./);
}
console.log('ok full-review-d estate continuation');
