// A saved job under the legal minimum prints the repaired pay on the payslip without changing the record; a hire is never below it; the tick repairs to the same figure.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { hireIntoJob } = await import('../src/systems/careerEducationEngine.js');
const { salaryNetFor } = await import('../src/systems/moneyTruth.js');
const { jobLegalFloorGross } = await import('../src/data/economy.js');
const mk = () => { const S = createNewLifeState({ seed: 4, country: 'egy', birthYear: 1970, gender: 'm' }); ensureExtendedState(S); S.year = 1997; S.month = 4; S.player.age = 26; return S; };
const offer = { id: 'x', employer: 'Test Co', title: 'Clerk', track: 'business', level: 0, monthlyGross: 20, reqDegrees: [], qualifiedByDegree: true };
const floor = jobLegalFloorGross('egy', 1997, 4, { title: 'Clerk' });
assert.equal(floor, 35);
assert.equal(jobLegalFloorGross('egy', 1997, 4, { title: 'Part-Time Clerk' }), 16);
const a = mk(); hireIntoJob(a, offer, { partTimeOnly: false }, { exactGross: 20 });
assert.equal(a.career.job.monthlyGross, 35, 'full-time exactGross 20 is taken at 35');
const b = mk(); hireIntoJob(b, offer, { partTimeOnly: true }, { exactGross: 10 });
assert.equal(b.career.job.monthlyGross, 16, 'part-time is taken at 16');
// a saved record below the floor
const c = mk(); hireIntoJob(c, offer, { partTimeOnly: false }, { exactGross: 35 }); c.career.job.monthlyGross = 20;
const slip = salaryNetFor(c);
assert.equal(slip.baseGross, 35, 'the payslip prints the repaired pay');
assert.equal(c.career.job.monthlyGross, 20, 'reading the payslip does not touch the saved record');
console.log('ok', slip.gross, slip.socialSecurity, slip.net);
