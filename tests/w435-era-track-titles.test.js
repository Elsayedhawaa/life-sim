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
for (const y of [1960, 1978, 1990, 1995, 1999, 2005, 2009, 2016, 2026]) {
  const t = getMergedCareerTracks(y);
  counts[y] = Object.keys(t).length;
  for (const tr of Object.values(t)) {
    const names = [tr.label, ...tr.rungs.map(r => r.title)];
    for (const n of names) for (const m of MODERN) if (y < m.before) assert.ok(!m.re.test(n), `${tr.id} reads "${n}" in ${y} (${m.why})`);
  }
}
/* nothing is removed by the rename: the track set is the same one the year already had */
for (const id of ['software', 'tech', 'analytics', 'data_science', 'cybersecurity', 'product_design', 'product']) {
  for (const y of [1978, 1995, 2005, 2026]) assert.ok(getMergedCareerTracks(y)[id], `${id} still a track in ${y}`);
}
/* modern wording is intact in 2026 */
const t26 = getMergedCareerTracks(2026);
assert.equal(t26.data_science.rungs[1].title, 'Data Scientist');
assert.equal(t26.cybersecurity.rungs[0].title, 'SOC Analyst');
assert.equal(t26.product_design.rungs[0].title, 'Junior UX Designer');
assert.equal(t26.product.rungs[1].title, 'Product Manager');
/* the rungs map one to one: pay multipliers and experience gates are unchanged across the rename */
for (const id of ['data_science', 'cybersecurity', 'product_design', 'product', 'software', 'tech', 'analytics']) {
  const a = getMergedCareerTracks(1978)[id], b = getMergedCareerTracks(2026)[id];
  assert.deepEqual(a.rungs.map(r => [r.minExp, r.mult]), b.rungs.map(r => [r.minExp, r.mult]), `${id} pay and experience gates unchanged`);
  assert.equal(a.payMult, b.payMult);
}
assert.equal(eraTrackTitles('data_science', 2010), null);
assert.ok(eraTrackTitles('data_science', 2009));
assert.ok(!getMergedCareerTracks(2007).cloud_devops_engineer && !getMergedCareerTracks(2007).mobile_app_development && getMergedCareerTracks(2009).cloud_devops_engineer, 'cloud and mobile tracks start in their year');
console.log('w435 ok - tracks per year', JSON.stringify(counts));
