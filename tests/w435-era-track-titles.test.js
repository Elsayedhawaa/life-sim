// w435 - v420: modern track and job titles are era-gated. Before their year a track
// keeps its pay and requirements but reads the job name people really had, and an
// early era never loses a track (counts per era are pinned in w429 and here).
import assert from 'node:assert/strict';
import { getMergedCareerTracks, eraTrackTitles } from '../src/systems/careerEducationEngine.js';

const MODERN = [
  { re: /data scien|\bML\b|head of ai|\bDS\b/i, before: 2010, why: 'data scientist (coined 2008)' },
  { re: /\bUX\b/, before: 1995, why: 'UX (term 1993)' },
  { re: /\bSOC\b|CISO|cyber/i, before: 2000, why: 'SOC analyst, CISO, cybersecurity' },
  { re: /product manager|\bPM\b|\bCPO\b|chief product/i, before: 2000, why: 'product manager' },
  { re: /cloud|devops/i, before: 2009, why: 'cloud and DevOps (AWS 2006, DevOps 2009)' },
  { re: /mobile app/i, before: 2008, why: 'mobile apps (App Store 2008)' },
  { re: /streaming/i, before: 2008, why: 'streaming' },
  { re: /giga/i, before: 2017, why: 'giga-tourism' }
];
const counts = {};
for (const y of [1960, 1978, 1989, 1990, 1995, 1999, 2005, 2007, 2008, 2009, 2016, 2026]) {
  const t = getMergedCareerTracks(y);
  counts[y] = Object.keys(t).length;
  for (const tr of Object.values(t)) {
    const names = [tr.label, ...tr.rungs.map(r => r.title)];
    for (const n of names) for (const m of MODERN) if (y < m.before) assert.ok(!m.re.test(n), `${tr.id} reads "${n}" in ${y} (${m.why})`);
  }
}
/* nothing is removed by the rename: the track set is the same one the year already had */
/* The rename never removes a track. Each one is checked in the years it legitimately exists: v670 gives data science 2008 and
   cybersecurity 2005, so the rename rule is proved from their first year on rather than from 1978, and the two rules do not
   conflict. */
const EXISTS_FROM = { software: 1900, tech: 1900, analytics: 1900, product_design: 1900, product: 1900, cybersecurity: 2005, data_science: 2008 };
for (const [id, from] of Object.entries(EXISTS_FROM)) {
  for (const y of [1978, 1995, 2005, 2008, 2026]) if (y >= from) assert.ok(getMergedCareerTracks(y)[id], `${id} still a track in ${y}`);
}
/* modern wording is intact in 2026 */
const t26 = getMergedCareerTracks(2026);
assert.equal(t26.data_science.rungs[1].title, 'Data Scientist');
assert.equal(t26.cybersecurity.rungs[0].title, 'SOC Analyst');
assert.equal(t26.product_design.rungs[0].title, 'Junior UX Designer');
assert.equal(t26.product.rungs[1].title, 'Product Manager');
/* the rungs map one to one: pay multipliers and experience gates are unchanged across the rename */
for (const [id, from] of Object.entries(EXISTS_FROM)) {
  const y = Math.max(from, 1978);
  const a = getMergedCareerTracks(y)[id], b = getMergedCareerTracks(2026)[id];
  assert.deepEqual(a.rungs.map(r => [r.minExp, r.mult]), b.rungs.map(r => [r.minExp, r.mult]), `${id} pay and experience gates unchanged from ${y}`);
}
/* v625: the era title also carries the era occupation's pay, for the tracks whose modern job did not exist yet (ERA_TRACK_PAY).
   The rung multipliers above are untouched, so the whole ladder moves with the entry rung. Every other track keeps one
   multiplier in every year. */
assert.equal(getMergedCareerTracks(2008).data_science.payMult, 1.20);
assert.equal(getMergedCareerTracks(2009).data_science.payMult, 1.20);
assert.equal(getMergedCareerTracks(2010).data_science.payMult, getMergedCareerTracks(2026).data_science.payMult);
assert.equal(getMergedCareerTracks(2005).cybersecurity.payMult, getMergedCareerTracks(2026).cybersecurity.payMult);
assert.equal(getMergedCareerTracks(1999).web_development.payMult, 1.35);
assert.equal(getMergedCareerTracks(2000).web_development.payMult, getMergedCareerTracks(2026).web_development.payMult);
for (const id of ['product_design', 'product', 'software', 'analytics', 'tech']) assert.equal(getMergedCareerTracks(1978)[id].payMult, getMergedCareerTracks(2026)[id].payMult, id + ' keeps one multiplier in every year');
assert.equal(eraTrackTitles('data_science', 2010), null);
assert.ok(eraTrackTitles('data_science', 2009));
assert.ok(!getMergedCareerTracks(2007).cloud_devops_engineer && !getMergedCareerTracks(2007).mobile_app_development && getMergedCareerTracks(2009).cloud_devops_engineer, 'cloud and mobile tracks start in their year');
/* sampled boundaries: every gate flips in exactly its year (mutation anchors) */
const lab = (id, y) => getMergedCareerTracks(y)[id].label;
assert.equal(lab('software', 1989), 'Systems Programming'); assert.equal(lab('software', 1990), 'Software Engineering');
assert.equal(lab('software', 2007), 'Software Engineering'); assert.equal(lab('software', 2008), 'Software Engineering'); assert.equal(lab('software', 2009), 'Software & Cloud Engineering');
assert.equal(lab('tech', 1989), 'Computer Programming'); assert.equal(lab('tech', 1990), 'Software / Tech');
assert.equal(lab('analytics', 1989), 'Statistics & Management Reporting'); assert.equal(lab('analytics', 1990), 'Business Analyst');
assert.equal(lab('analytics', 2010), 'Data Analytics / Business Intelligence');
assert.equal(lab('data_science', 2009), 'Statistics & Applied Mathematics'); assert.equal(lab('data_science', 2010), 'Data Science / ML');
/* cybersecurity starts in 2005 as its own name: v670 does not print a 1997 job called Computer Security, so the 2000 flip it
   used to pin now happens where the track begins */
assert.ok(!getMergedCareerTracks(1999).cybersecurity);
assert.equal(lab('cybersecurity', 2005), 'Cybersecurity');
assert.equal(lab('product_design', 1999), 'Industrial & Product Design'); assert.equal(lab('product_design', 2000), 'Product Design (UX)');
assert.equal(lab('product', 1999), 'Product & Brand Management'); assert.equal(lab('product', 2000), 'Product Management');
assert.equal(lab('sovereign_pe', 1978), 'Merchant & Investment Banking'); assert.equal(lab('sovereign_pe', 1995), 'Merchant & Investment Banking'); assert.equal(lab('sovereign_pe', 2004), 'Merchant & Investment Banking'); assert.equal(lab('sovereign_pe', 2005), 'Sovereign Wealth & Private Equity');
assert.ok(!/sovereign wealth/i.test(JSON.stringify(getMergedCareerTracks(1995).sovereign_pe)), 'no sovereign wealth wording in 1995');
const firstYear = id => { for (let y = 1950; y <= 2026; y++) if (getMergedCareerTracks(y)[id]) return y; return null; };
assert.equal(firstYear('cloud_devops_engineer'), 2009); assert.equal(firstYear('mobile_app_development'), 2008); assert.equal(firstYear('digital_content_creator'), 2005);
/* a saved pending promotion interview survives an early era's renamed rung: compared by rung index */
{
  const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
  const { restorePromotionInterviewScene } = await import('../src/systems/careerActions.js');
  /* data science is a 2008 track, so the saved interview lives in 2009: the era title there is Statistics & Applied Mathematics
     and the modern rung the player applied for has not arrived yet, which is the case this pins */
  const mkS = (pend) => { const S = createNewLifeState({ seed: 4, country: 'usa', birthYear: 1950, gender: 'm' }); ensureExtendedState(S); S.year = 2009; S.player.age = 28; S.career.employed = true; S.career.job = { track: 'data_science', level: 0, title: 'Junior Statistician', employer: 'X' }; S.career.jobActions = S.career.jobActions || {}; return [S, pend]; };
  for (const pend of [{ rungTitle: 'Data Scientist', stage: 'interview', appliedYear: 2009 }, { rungTitle: 'Statistician', rungLevel: 1, stage: 'interview', appliedYear: 2009 }]) {
    const [S] = mkS(pend); const { ensureJobActionState } = await import('../src/systems/careerActions.js');
    const st = ensureJobActionState(S); st.promotion = { ...pend };
    const scene = restorePromotionInterviewScene(S, { key: 'promotion_interview' });
    assert.ok(scene, 'interview restored: ' + JSON.stringify(pend)); assert.ok(S.career.jobActions?.promotion || st.promotion, 'flag kept');
  }
  const [S2] = mkS(); const { ensureJobActionState: e2 } = await import('../src/systems/careerActions.js'); const st2 = e2(S2);
  st2.promotion = { rungTitle: 'Statistician', rungLevel: 3, stage: 'interview', appliedYear: 2009 };
  assert.equal(restorePromotionInterviewScene(S2, { key: 'promotion_interview' }), null, 'a different rung level still clears');
}
console.log('w435 ok - tracks per year', JSON.stringify(counts));
