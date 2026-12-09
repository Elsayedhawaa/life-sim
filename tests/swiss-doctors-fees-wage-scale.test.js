import assert from 'node:assert/strict';
const { consultationFeeLocal, publicConsultationFeeLocal, swissWageFeeLocal } = await import('../src/data/consultationFees.js');
for (const y of [1998, 2026]) {
  console.log(y, 'public', publicConsultationFeeLocal('che', y), 'fertility/private', consultationFeeLocal('che', y), 'rhinoplasty', swissWageFeeLocal(y, 'rhinoplasty'));
}
assert.ok(publicConsultationFeeLocal('che', 2026) > 100);
assert.ok(consultationFeeLocal('che', 2026) > consultationFeeLocal('che', 1998));
assert.ok(swissWageFeeLocal(2026, 'rhinoplasty') > swissWageFeeLocal(1998, 'rhinoplasty'));
console.log('PASS swiss-doctors-fees-wage-scale');
const { swissProcedureFeeLocal, consultationBasis } = await import('../src/data/consultationFees.js');
const { ALL_SURGERIES } = await import('../src/data/megaCareerEduMedical.js');
const byId = id => ALL_SURGERIES.find(s => s.id === id);
for (const id of ['appendectomy','cabg','cataract','rhinoplasty']) console.log(id, swissProcedureFeeLocal(byId(id), 2026));
assert.ok(swissProcedureFeeLocal(byId('cabg'), 2026) > swissProcedureFeeLocal(byId('rhinoplasty'), 2026));
assert.ok(swissProcedureFeeLocal(byId('rhinoplasty'), 2026) > swissProcedureFeeLocal(byId('appendectomy'), 2026));
assert.ok(swissProcedureFeeLocal(byId('appendectomy'), 2026) > swissProcedureFeeLocal(byId('cataract'), 2026));
assert.match(consultationBasis('che', 2026), /mid wage/);
