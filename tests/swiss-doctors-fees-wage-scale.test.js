import assert from 'node:assert/strict';
const { consultationFeeLocal, publicConsultationFeeLocal, swissWageFeeLocal } = await import('../src/data/consultationFees.js');
for (const y of [1998, 2026]) {
  console.log(y, 'public', publicConsultationFeeLocal('che', y), 'fertility/private', consultationFeeLocal('che', y), 'rhinoplasty', swissWageFeeLocal(y, 'rhinoplasty'));
}
assert.ok(publicConsultationFeeLocal('che', 2026) > 100);
assert.ok(consultationFeeLocal('che', 2026) > consultationFeeLocal('che', 1998));
assert.ok(swissWageFeeLocal(2026, 'rhinoplasty') > swissWageFeeLocal(1998, 'rhinoplasty'));
console.log('PASS swiss-doctors-fees-wage-scale');
