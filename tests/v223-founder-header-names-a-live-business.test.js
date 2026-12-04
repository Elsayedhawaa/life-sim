/* The header said "Founder · Hawaa Tech" for a company closed for want of funding; the Businesses list had only Specialty. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { careerStatusWord } = await import('../src/ui/views.js');
const mk = (extra) => ({ player: { age: 40 }, education: {}, legal: {}, career: { employed: false, job: null, retired: false, ...extra } });
const tech = { id: 't', name: 'Hawaa Tech', dead: true };
const spec = { id: 's', name: 'Hawaa Specialty' };
const branch = { id: 'm', name: 'Hawaa Specialty, Second shop Manchester', isBranch: true };
assert.equal(careerStatusWord(mk({ business: tech, businesses: [tech, branch, spec] })), 'Founder · Hawaa Specialty', 'a closed first company is not the header');
assert.equal(careerStatusWord(mk({ business: spec, businesses: [spec] })), 'Founder · Hawaa Specialty');
assert.ok(!/Founder/.test(careerStatusWord(mk({ business: tech, businesses: [tech] }))), 'nothing trades, nobody is a founder');
assert.equal(careerStatusWord(mk({ business: spec })), 'Founder · Hawaa Specialty', 'a save with no list keeps the single business');
console.log('v223 T10: the founder header names a live business - OK');
