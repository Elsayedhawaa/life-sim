/* Every era track start year in the catalogue states what stands behind it, and the record agrees with the gate that runs. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { ERA_TRACK_START_BASIS } = await import('../src/data/eraTrackStartBasis.js');
const { getMergedCareerTracks, ERA_TRACK_START } = await import('../src/systems/careerEducationEngine.js');
for (const [id, r] of Object.entries(ERA_TRACK_START_BASIS)) {
  assert.ok(r.basis === 'sourced' || r.basis === 'estimate', id + ': basis is sourced or estimate');
  assert.ok(r.note && r.note.length > 20, id + ': says what was found');
  if (r.basis === 'sourced') assert.ok(r.source, id + ': a sourced year names its source');
  if (ERA_TRACK_START[id] !== undefined) assert.equal(ERA_TRACK_START[id], r.year, id + ': the table and the record carry one year, the one the board uses');
  assert.equal(!!getMergedCareerTracks(r.year - 1)[id], false, id + ' is absent the year before ' + r.year);
  assert.equal(!!getMergedCareerTracks(r.year)[id], true, id + ' is on the board in ' + r.year);
}
for (const id of ['ai_ml', 'ai_automation', 'cloud_devops_engineer', 'data_science', 'fintech_product', 'ecommerce_growth', 'ecommerce_operations', 'social_media_management', 'last_mile_delivery_ops']) assert.ok(ERA_TRACK_START_BASIS[id], id + ' has a basis record');
console.log('era track start basis ok');
