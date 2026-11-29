import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { evaluateProgress, achievementDescFor, wealthMilestoneThresholdLocal, getProgress } from '../src/systems/progressEngine.js';
import { getCurrentChapter } from '../src/systems/storyLibrary.js';

/* v2.41 — wealth milestones use local purchasing power, texts speak local.
   Found in the v2.40 hosted proof: a Swiss life crossed "First Million —
   Saved 1M EGP equivalent" at 40,000 CHF net worth, because the trigger was
   a market-FX conversion (1M EGP is about 16k CHF). The threshold is now
   the local purchasing-power equivalent of 1M EGP (2026 basket ratio), and
   the text names the local figure. Egypt is unchanged at exactly 1M EGP. */

function life(country, cash) {
  const S = createNewLifeState({ country, seed: 5150 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 35;
  S.money.cash = cash;
  return S;
}
const has = (S, id) => (S.progress?.achievements || []).some(a => a.id === id);

/* Switzerland: 40,000 CHF no longer fires First Million; the PPP-scaled
   threshold (about 188k CHF) does. */
{
  const poor = life('che', 40_000);
  evaluateProgress(poor);
  assert.ok(!has(poor, 'first_million'), '40k CHF is not a First Million');
  const threshold = wealthMilestoneThresholdLocal(poor, 1_000_000);
  assert.ok(threshold > 150_000 && threshold < 230_000, `CHE threshold ~188k CHF, got ${Math.round(threshold)}`);
  const rich = life('che', 200_000);
  evaluateProgress(rich);
  assert.ok(has(rich, 'first_million'), '200k CHF crosses the CHE threshold');
}

/* USA: threshold around 187k USD. */
{
  const threshold = wealthMilestoneThresholdLocal(life('usa', 0), 1_000_000);
  assert.ok(threshold > 150_000 && threshold < 230_000, `USA threshold ~187k USD, got ${Math.round(threshold)}`);
  const s = life('usa', 100_000);
  evaluateProgress(s);
  assert.ok(!has(s, 'first_million'), '100k USD below threshold');
  s.money.cash = 200_000; evaluateProgress(s);
  assert.ok(has(s, 'first_million'), '200k USD crosses');
}

/* Egypt: exactly 1M EGP, unchanged. */
{
  const s = life('egy', 999_999);
  evaluateProgress(s);
  assert.ok(!has(s, 'first_million'), 'below 1M EGP');
  s.money.cash = 1_000_001; evaluateProgress(s);
  assert.ok(has(s, 'first_million'), 'at 1M EGP');
  s.money.cash = 10_500_000; evaluateProgress(s);
  assert.ok(has(s, 'ten_million'), '10M EGP fires Ten Million in Egypt');
}

/* Milestone text speaks local: CHE names CHF and the 1M EGP anchor;
   Egypt keeps the plain EGP line; neither leaks "EGP equivalent" abroad. */
{
  const cheDesc = achievementDescFor(life('che', 0), 'first_million');
  assert.ok(/CHF/.test(cheDesc), `CHE desc names CHF: ${cheDesc}`);
  assert.ok(/1M EGP/.test(cheDesc), `CHE desc keeps the anchor: ${cheDesc}`);
  const egyDesc = achievementDescFor(life('egy', 0), 'first_million');
  assert.equal(egyDesc, 'Saved 1,000,000 EGP.');
  const helpDesc = achievementDescFor(life('usa', 0), 'helped_family');
  assert.ok(/USD/.test(helpDesc) && !/EGP home/.test(helpDesc), `helped_family localized: ${helpDesc}`);
  const aptAbroad = achievementDescFor(Object.assign(life('deu', 0), { homeCountry: 'deu' }), 'bought_apartment_egy');
  assert.equal(aptAbroad, 'Bought property in Egypt.');
  const aptHome = achievementDescFor(Object.assign(life('egy', 0), { homeCountry: 'egy' }), 'bought_apartment_egy');
  assert.equal(aptHome, 'Bought property back home.');
}

/* The grant journal line and the progress panel use the localized text. */
{
  const s = life('che', 200_000);
  evaluateProgress(s);
  const j = (s.journal || []).map(e => e.text || e.body || '').join('\n');
  assert.ok(/First Million/.test(j) && /CHF/.test(j), 'journal line localized');
  const prog = getProgress(s);
  assert.ok(/CHF/.test(prog.earned.find(a => a.id === 'first_million').desc), 'panel earned desc localized');
  assert.ok(prog.next && !/EGP equivalent/.test(prog.next.desc), 'next-milestone desc has no bare EGP-equivalent wording');
}

/* Chapter pin (v2.40 proof follow-up): a natural adult life at 40 — school
   finished, work history — reads "Building a Life", never "First Steps".
   The First Steps at 41 in the proof screenshot was an injected-save
   artifact (fixture had no education record), not reachable in real play. */
{
  const s = life('usa', 50_000);
  s.education.stage = 'completed';
  s.education.highSchoolScore = 80;
  s.career.employed = true;
  s.career.job = { title: 'Analyst', monthlyGross: 5000 };
  s.player.age = 40;
  assert.equal(getCurrentChapter(s).id, 'building');
  s.career.employed = false; s.career.job = null;
  s.career.jobLoss = { lastJob: { title: 'Analyst' } };
  assert.equal(getCurrentChapter(s).id, 'building', 'between jobs at 40 still reads Building');
}

console.log('v2.41 wealth-milestone localization + PPP thresholds pass');
