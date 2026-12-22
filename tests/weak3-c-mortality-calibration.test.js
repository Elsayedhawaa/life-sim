/* Weak3 slice C (2026-12-20): mortality calibration for Japan/Singapore/
   Australia (and every country >15% off), on top of weak-B's excess-only
   competing risks. Base 65e307b2.

   Protocol: 1000 lives per country, age 15-59, both sexes, middle family,
   fitness 50, yearly tickHealthAndMortalityYearly, a checkup every year
   (health +7 capped 92, early-stage diagnosis) and a private treatment
   course for every serious condition not yet treated — a managed life.
   The count compared with WHO is EXPECTED deaths per 1000 (the sum of
   annualDeathProbBreakdown().total over alive years), not realised
   deaths: at 1000 lives the realised count in a low-mortality country
   swings +-15% on seed choice alone, the expected sum does not.

   WHO adult mortality 15-60 per 1000 (GHO WHOSIS_000004, 2019, as in
   tests/v221-mortality-matches-who-adult-rate.test.js) vs expected:
     country  WHO  before  after
     egy      135    150    141
     sau       87    104     94
     uae       34     48     37
     gbr       69     84     74
     usa      105    123    114
     deu       65     82     71
     can       66     82     71
     aus       61     76     66
     nld       54     69     58
     fra       68     83     73
     jpn       49     63     52
     ita       50     65     53
     sgp       46     60     49
     bra      128    144    135
     ind      164    174    166
     che       44     58     47
     swe       50     65     53
     tur       69     84     74
   Before: 14 of 18 more than 15% over WHO, worst UAE +41%, Switzerland
   +32%, Singapore +30%, Japan +29%, Australia +25%. After: all 18 within
   +1% (India) to +9% (UAE/USA/Germany). A managed life sitting a few
   percent over the population rate is the remaining disease excess; the
   baseline alone still matches WHO (v221 test, unchanged).

   The three double counts removed, each measured in the sim:
   1. `p <= 0.0015 ? p` in annualDeathProbBreakdown rolled any small
      disease row as pure excess. A generic chronic condition is capped
      AT the baseline, so at young ages in jpn/sgp/aus p was the baseline
      and it was added a second time (~5/1000 there, ~0 in India).
   2. Leukemia: onset weight 0.15 and a treated row of 0.20/yr (implied
      5-year survival 0.33, contradicting the file's own 0.55) added
      ~10/1000 in every country. Now weight 0.05, row 0.11 = 1-0.55^(1/5).
   3. Hypertension flat rows (0.2/0.5/0.8% a year) were an older US
      all-cause rate; at 35 in Japan treated hypertension alone doubled
      the baseline. Now relative to baseline, capped at the old flats.
   Plus the disease-excess care scale squared (incidence and case
   fatality both track the country factor), the accident share capped at
   a third of baseline (a third of Japanese deaths read "car accident"),
   a smooth health gradient instead of a cliff at health 2, a young-life
   family-wealth gradient fading by 45, and the era factor blended
   1960-1990 instead of stepping on New Year's Day. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const mort = await import('../src/systems/mortalityModel.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { tickHealthAndMortalityYearly } = await import('../src/systems/healthDirectorEngine.js');

const mk = (country, age, conds, extra = {}) => ({
  seed: 1, year: 2026, country, gameOver: false,
  player: { age, gender: 'm', vitals: { health: 80 } },
  skills: { fitness: 50 }, medical: { conditions: conds }, ...extra,
});

// 1. The small-row exemption is gone: a generic chronic condition capped
//    at the baseline adds no excess, even where the baseline is tiny.
{
  const S = mk('jpn', 30, [{ id: 'asthma', label: 'Asthma', chronic: true, managed: true, sinceYear: 2020, deathRiskPerYear: 0.005 }]);
  const bd = mort.annualDeathProbBreakdown(S);
  assert.ok(bd.baseline <= 0.0015, 'young Japan baseline under the old exemption: ' + bd.baseline);
  assert.equal(bd.ranked[0].excess, 0, 'capped generic condition adds no second baseline');
  assert.ok(Math.abs(bd.total - bd.baseline) < 1e-5, 'total equals baseline');
  // The residual acute row is a true excess and still rolls: an old
  // untreated appendicitis can kill, care-scaled in Japan.
  const app = { id: 'appendicitis', label: 'Appendicitis', chronic: false, managed: false, sinceYear: 2020, deathRiskPerYear: 0.05 };
  const bdEgy = mort.annualDeathProbBreakdown(mk('egy', 35, [app]));
  assert.equal(bdEgy.ranked[0].excess, 0.001, 'residual acute excess unscaled in Egypt');
  const bdJpn = mort.annualDeathProbBreakdown(mk('jpn', 35, [app]));
  assert.ok(bdJpn.ranked[0].excess > 0 && bdJpn.ranked[0].excess < 0.001, 'residual acute excess care-scaled in Japan');
  // Accident share never swallows the baseline.
  assert.ok(bd.accident <= bd.baseline / 3 + 1e-12, 'accident at most a third of baseline');
}

// 2. Leukemia row matches its own survival figure; onset is rare.
assert.equal(mort.CANCER_TREATED_ANNUAL.leukemia.II, 0.11, 'leukemia treated row 0.11, not 0.20');
assert.ok(Math.abs((1 - Math.pow(1 - 0.11, 5)) - (1 - 0.55)) < 0.02, 'row implies the stated 5-year survival');
assert.equal(mort.onsetWeight({ id: 'leukemia' }, 40), 0.05, 'leukemia onset weight 0.05');

// 3. Hypertension is relative to baseline where the baseline is small,
//    capped at the old flat row where it is large.
{
  const young = mk('jpn', 35, []);
  const pYoung = mort.diseaseAnnualDeathProb(young,
    { id: 'hypertension', managed: true, treatmentStatus: 'treated', sinceYear: 2020 });
  assert.ok(pYoung < 0.002, 'treated hypertension at 35 in Japan below the old flat 0.002: ' + pYoung);
  assert.ok(pYoung <= mort.baselineAnnualDeathProb(young) * 1.3 + 1e-12, 'near-normal risk when controlled');
  const old = mk('ind', 59, []);
  const pOld = mort.diseaseAnnualDeathProb(old,
    { id: 'hypertension', managed: false, treatmentStatus: 'untreated', sinceYear: 2020 });
  assert.equal(pOld, 0.008, 'untreated hypertension still capped at the old flat row');
}

// 4. Era blends, health and wealth gradients are smooth and centred.
assert.equal(mort.eraMultiplier(1960), 1.3);
assert.equal(mort.eraMultiplier(1990), 1.0);
assert.equal(mort.eraMultiplier(2026), 1.0);
for (let y = 1960; y < 1990; y++) {
  assert.ok(mort.eraMultiplier(y) >= mort.eraMultiplier(y + 1), 'era falls monotonically ' + y);
  assert.ok(mort.eraMultiplier(y) - mort.eraMultiplier(y + 1) < 0.02, 'no era cliff at ' + y);
}
assert.equal(mort.healthDeathMultiplier(80), 1, 'health 80 is the calibration centre');
assert.ok(mort.healthDeathMultiplier(100) < 1 && mort.healthDeathMultiplier(50) > 1
  && mort.healthDeathMultiplier(20) > mort.healthDeathMultiplier(50), 'health gradient direction');
assert.equal(mort.healthDeathMultiplier(null), 1, 'missing health is neutral');
{
  const at = (wealthClass, age) => mort.wealthDeathMultiplier(mk('jpn', age, [], { wealthClass }));
  assert.ok(at('poor', 20) > at('middle', 20) && at('middle', 20) > at('rich', 20)
    && at('rich', 20) > at('ultra_rich', 20), 'young-life wealth gradient');
  assert.equal(at('middle', 20), 1, 'middle family is the calibration centre');
  assert.equal(at('poor', 50), 1, 'family wealth no longer counts at 50');
  assert.ok(at('poor', 35) < at('poor', 20), 'wealth gradient fades with age');
}

// 5. Simulation counts: expected deaths 15-60 per 1000, managed protocol,
//    all 18 countries within 15% of WHO; India stays on 164.
const WHO = { egy: 135, sau: 87, uae: 34, gbr: 69, usa: 105, deu: 65, can: 66, aus: 61, nld: 54, fra: 68, jpn: 49, ita: 50, sgp: 46, bra: 128, ind: 164, che: 44, swe: 50, tur: 69 };
const N = 300;
const rows = [];
for (const [c, target] of Object.entries(WHO)) {
  let expected = 0, deaths = 0;
  for (let i = 0; i < N; i++) {
    const S = createNewLifeState({ country: c, seed: 555000000 + i * 104729, birthYear: 2011, familyTier: 'middle', gender: i % 2 ? 'f' : 'm' });
    ensureExtendedState(S);
    S.player.age = 15; S.year = 2026; S.month = 1; S.turn = 0;
    S.money.cash = 1e12; S.skills.fitness = 50; S.player.vitals.health = 85;
    S.medical.conditions = []; S.activeScene = null; S.sceneQueue = [];
    for (let age = 15; age < 60 && !S.gameOver; age++) {
      S.player.age = age; S.year = 2026 + age - 15; S.skills.fitness = 50;
      S.medical.lastCheckupYear = S.year;
      S.player.vitals.health = Math.min(92, S.player.vitals.health + 7);
      expected += mort.annualDeathProbBreakdown(S).total;
      tickHealthAndMortalityYearly(S);
      S.activeScene = null; S.sceneQueue = [];
      for (const cond of [...S.medical.conditions]) {
        cond.managed = true;
        if (mort.isSeriousCondition(cond.id) && cond.treatmentStatus !== 'treated') {
          S.month = 6;
          mort.runDiseaseTreatment(S, cond.id, 'private');
        }
      }
    }
    if (S.gameOver) deaths++;
  }
  const expPer1000 = expected / N * 1000;
  rows.push(`${c} WHO ${target} expected ${expPer1000.toFixed(0)} realised ${Math.round(deaths / N * 1000)}`);
  assert.ok(Math.abs(expPer1000 - target) / target < 0.15,
    `${c}: expected ${expPer1000.toFixed(0)}/1000 vs WHO ${target} (over 15% off)`);
}
console.log('weak3-c mortality calibration OK\n' + rows.join('\n'));
