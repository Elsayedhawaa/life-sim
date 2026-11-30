// v396: the pilot ladder is anchored to published pay (sources in src/systems/payShape.js). The entry rung is First Officer, not a paid Cadet.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { payShape } = await import('../src/systems/payShape.js');
const { getMergedCareerTracks } = await import('../src/systems/careerEducationEngine.js');
const usd = (track, payMult, m) => Math.round(48000 * payShape('usa', track, payMult, m));
assert.equal(usd('aviation', 2.25, 1), 94000, 'first officer: Flying Magazine average first-year pay');
assert.equal(usd('aviation', 2.25, 2), 198100, 'captain: BLS median');
assert.equal(usd('aviation', 2.25, 3), 280570, 'senior captain: OEWS mean');
assert.equal(usd('aviation_pilot', 1.88, 1), 94000);
for (const y of [1960, 2026]) {
  for (const id of ['aviation', 'aviation_pilot']) {
    const t = getMergedCareerTracks(y)[id]; if (!t) continue;
    assert.ok(!t.rungs.some(r => /cadet/i.test(r.title)), id + ' has no paid Cadet rung in ' + y);
    assert.equal(t.rungs[0].title, 'First Officer');
  }
}
console.log('w406 ok');
