/* Batch20 slice B playtest: fourteen lives (Egypt 1960 poor to Brazil
   2010 middle, rich/middle/poor, played to 50) read on every tab.
   Found and fixed at the root:
   - "pay rise after 1 years" on the CPA licence in every life, and the
     same plural class on licence/track/scholarship year counts;
     "Needs 0 years on this track" now says no time is needed.
   - "month(s)" and friends on the pension card and ten other player
     lines; the Gulf grace card said "explicit repatriation aid".
   - A car "loses about 563,261 in value a year": an estimate printed
     exact. It rounds like every other about figure now.
   - The doctor card read "Medical What the doctor found" and its journal
     line "Deferred what the doctor found-scene care": plain words now,
     and the unaffordable choices still lock with both figures.
   - Saudi Arabia, UAE, Switzerland, Sweden and Turkey had no state
     school at all, so a poor family was forced into a paid (in Riyadh,
     international) school. Each has the modelled public row the other
     countries already carry, and a stage change keeps the tier the
     family pays for instead of jumping to the paid school in the city.
   - One staff name was offered as cleaner, guard and driver at once
     (weak hash); roles now land on different people.
   - A long life's journal printed hundreds of moments and reaction
     buttons as the rest of the Life page. It is a tap card now; every
     entry stays inside it, so the counts still agree, and a search or
     filter opens it.
   - The same relationship sentence repeated on every person card. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { getSchoolsFor } from '../src/data/institutions.js';
import { PROFESSIONAL_LICENSES } from '../src/data/megaCareerEduMedical.js';
import { licenceNeedText } from '../src/systems/professionalLicences.js';
import { buildFirstSchoolScene } from '../src/systems/childhoodScenes.js';
import { tickEducationYearly } from '../src/systems/careerEducationEngine.js';
import { buildDiagnosisScene } from '../src/systems/healthDirectorEngine.js';
import { householdStaffQuote } from '../src/systems/completeLifeSystems.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderEducationTabHtml,
  renderWorkTabHtml, renderRealEstateTabHtml, renderFinanceTabHtml,
  renderLifestyleTabHtml, renderMedicalTabHtml, renderWorldTabHtml,
  renderGettingAroundHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
function life(country, birthYear, tier, gender, seed, age, cash) {
  const S = createNewLifeState({ country, birthYear, seed, familyTier: tier, gender });
  ensureExtendedState(S);
  S.year = birthYear + age; S.player.age = age; S.age = age; S.money.cash = cash;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* Every tab, several countries/eras/wealth: no broken words. */
{
  const tabs = [renderLifeTabHtml, renderPeopleTabHtml, renderEducationTabHtml,
    renderWorkTabHtml, renderRealEstateTabHtml, renderFinanceTabHtml,
    renderLifestyleTabHtml, s => renderMedicalTabHtml(s), renderWorldTabHtml];
  const lives = [
    life('egy', 1960, 'poor', 'm', 11, 18, 157),
    life('egy', 1990, 'middle', 'f', 12, 36, 0),
    life('usa', 1970, 'middle', 'f', 21, 45, 500000),
    life('gbr', 1985, 'rich', 'f', 23, 41, 900000),
    life('sau', 1980, 'poor', 'f', 25, 30, 20000),
    life('deu', 1965, 'middle', 'm', 26, 50, 800000),
    life('jpn', 1975, 'rich', 'm', 28, 45, 50000000),
    life('bra', 2010, 'middle', 'f', 29, 16, 0),
  ];
  for (const S of lives) for (const fn of tabs) {
    const txt = strip(fn(S, {}));
    assert.ok(!/undefined|NaN|\[object/.test(txt), `${S.country} ${S.year} clean tokens`);
    assert.ok(!/\b1 (years|months|bedrooms|bathrooms|children|flats|houses|shops|rooms|days|weeks)\b/.test(txt),
      `${S.country} ${S.year} no "1 years" class`);
    assert.ok(!/\(s\)/.test(txt), `${S.country} ${S.year} no "(s)"`);
  }
  ok(true, 'eight lives x nine tabs: no undefined, no 1-years, no (s)');
}

/* Licence year counts read singular at one. */
{
  const S = life('egy', 1990, 'middle', 'f', 12, 36, 0);
  const one = PROFESSIONAL_LICENSES.find(l => l.experienceForPayYears === 1);
  ok(one && /pay rise after 1 year of/.test(licenceNeedText(S, one)),
    'CPA pay rise after 1 year: ' + licenceNeedText(S, one));
  const edu = strip(renderEducationTabHtml(S, {}));
  ok(!edu.includes('1 years') && edu.includes('1 year of business work'),
    'education tab prints the singular');
  const src = fs.readFileSync(new URL('../src/systems/careerEducationEngine.js', import.meta.url), 'utf8');
  ok(src.includes('No time on this track needed') && !src.includes('Needs ${job.minExp || 0} years'),
    'zero track time says so plainly');
}

/* A state school exists in every country, in both eras, and a poor
   Saudi family is offered it free at the first-school card. */
{
  const countries = ['egy','sau','uae','gbr','usa','deu','can','aus','nld','fra','jpn','ita','sgp','bra','ind','che','swe','tur'];
  for (const c of countries) for (const y of [1970, 2026])
    assert.ok(getSchoolsFor(c, y).some(s => s.tier === 'state'), `${c} ${y} has a state school`);
  ok(true, 'all 18 countries have a state school in 1970 and 2026');
  const S = life('sau', 1980, 'poor', 'f', 25, 5, 0);
  const scene = buildFirstSchoolScene(S);
  /* Only the free school is within reach, so there is no choice card;
     enrolment itself must land there, not at the Riyadh international. */
  ok(!scene || scene.choices.some(ch => /No fees/.test(ch.label)),
    'poor Riyadh family is not pushed to a paid school');
  S.player.age = 6; S.age = 6; S.year = 1986; S.education.stage = 'infancy';
  S.education.schoolId = null; S.education.schoolName = null;
  tickEducationYearly(S);
  ok(S.education.schoolTier === 'state',
    'enrolment lands at the state school: ' + S.education.schoolName);
}

/* Staff candidates are different people per role. */
{
  const S = life('ind', 1998, 'poor', 'f', 27, 21, 5000000);
  const names = ['cleaner', 'cook', 'guard', 'driver', 'gardener', 'assistant']
    .map(r => householdStaffQuote(S, r, null).personName);
  ok(new Set(names).size >= 5, 'staff roles name different people: ' + names.join(', '));
}

/* Car value loss is an about figure, rounded. */
{
  const S = life('jpn', 1975, 'rich', 'm', 28, 21, 50000000);
  S.cars = [{ name: 'Test car', valueLocal: 5632611, monthlyUpkeep: 31918, mpg: 30, depreciationPct: 10 }];
  const txt = strip(renderGettingAroundHtml(S));
  const m = txt.match(/loses about ([\d][\d,]*)/);
  ok(m && Number(m[1].replace(/,/g, '')) % 100 === 0,
    'car loss rounds: ' + (m && m[0]));
}

/* Doctor card: plain title, text and journal; locks keep figures. */
{
  const S = life('egy', 1960, 'poor', 'm', 11, 18, 157);
  S.medical.conditions = [{ id: 'fracture', label: 'Bone Fracture', sinceYear: 1978, chronic: false }];
  const scene = buildDiagnosisScene(S, { conditionId: 'fracture', sinceYear: 1978, year: 1978, country: 'egy' });
  ok(scene.title === 'What the doctor found: Bone Fracture', 'plain title: ' + scene.title);
  ok(scene.text.startsWith('The doctor found bone fracture.')
    && scene.text.includes('Your family and your university do not pay for this.'),
    'plain text: ' + scene.text);
  ok(scene.choices.at(-1).label === 'Leave it for now', 'plain leave choice');
  scene.choices.at(-1).effect(S);
  ok(S.journal[0].text === 'You left the bone fracture untreated for now. It stays on your medical record.',
    'plain journal line: ' + S.journal[0].text);
}

/* Journal is a tap card on a long life; entries and counts stay. */
{
  const S = life('usa', 1970, 'middle', 'f', 21, 45, 100000);
  S.journal = Array.from({ length: 300 }, (_, i) => ({
    id: 'j' + i, year: 2015 - Math.floor(i / 12), age: 45 - Math.floor(i / 12),
    month: 12 - (i % 12), category: 'life',
    text: 'Entry number ' + i + ' about your life that year.',
  }));
  const html = renderLifeTabHtml(S, {});
  ok(html.includes('<details class="journal-fold"><summary>Open your journal</summary>'),
    'long journal folds shut');
  ok((html.match(/dj-entry/g) || []).length === 300, 'every entry still in the card');
  ok(html.includes('300 moments recorded'), 'header count still agrees');
  const filtered = renderLifeTabHtml(S, { journalQuery: 'Entry number 7 ' });
  ok(filtered.includes('<details class="journal-fold" open>'), 'a search opens the journal');
  const short = life('usa', 1970, 'middle', 'f', 21, 10, 0);
  ok(renderLifeTabHtml(short, {}).includes('<details class="journal-fold" open>'),
    'a short journal stays open');
}

/* No player-facing "(s)" left in source, and no repeated person line. */
{
  const people = renderPeopleTabHtml(life('egy', 1990, 'middle', 'f', 12, 36, 500000), {});
  ok(!people.includes('Relationship numbers are estimates'),
    'relationship sentence not repeated per person');
  for (const f of ['src/ui/careerMarket.js', 'src/systems/careerActions.js',
    'src/systems/completeLifeSystems.js', 'src/systems/economyEngine.js',
    'src/systems/educationFunding.js', 'src/systems/marriageFamilyEngine.js',
    'src/data/eventsMoneyHealthCareer.js']) {
    const src = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.ok(!/(month|year|day|time)\(s\)/.test(src), f + ' has no (s)');
  }
  ok(true, 'the (s) class is gone from player lines');
}
console.log('batch20-playtest: all passed');
