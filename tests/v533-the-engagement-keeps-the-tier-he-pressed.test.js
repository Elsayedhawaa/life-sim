// v533: the engagement record keeps the tier that was pressed (it fell back to 'standard'), everything that reads it agrees,
// and the printed parts on each Propose button add up to the charge to the unit.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const me = await import('../src/systems/marriageFamilyEngine.js');
const mk = (country, year) => {
  const S = sc.createNewLifeState({ country, gender: 'm', seed: 9, birthYear: year - 26 }); sc.ensureExtendedState(S);
  S.year = year; S.month = 1; S.player.age = 26; S.activeScene = null; S.sceneQueue = []; S.turn = 300; S.money.cash = 2e9;
  S.career.employed = true; S.career.job = { title: 'Junior Psychologist', employer: 'Cleopatra Hospital', employmentFraction: 1, monthlyGross: 20000, workMode: 'normal', performance: 70, startYear: year - 2 };
  S.housing.mode = 'rent'; S.housing.monthlyRent = 4000; S.legal.military.status = 'exempt';
  {const _r=me.introducePartnerProspect(S, 'family_intro');assert.ok(_r.ok,"me.introducePartnerProspect(S, 'family_intro') refused: "+_r.msg);}
  return { S };
};
let proposed = 0;
for (const [country, year] of [['egy', 2024], ['egy', 2012], ['sau', 2024], ['usa', 2024]]) for (const tier of ['modest', 'standard', 'generous']) {
  const { S } = mk(country, year);
  const q = me.engagementQuote(S, tier);
  /* the printed parts: gold and screening are printed as money; every printed part is an integer, so the parts add up to the charge */
  assert.ok(Number.isInteger(q.shabkaCost) && Number.isInteger(q.medicalFee) && Number.isInteger(q.ringCost), `${country} ${tier}: whole units`);
  assert.equal(q.shabkaCost + q.ringCost + q.medicalFee, q.upfrontPlayerCost, `${country} ${tier}: the parts add up to the charge`);
  /* pressing it */
  const partner = S.people[S.relations.partnerId];
  const before = S.money.cash, r = me.proposeEngagement(S, tier, true);
  assert.ok(r.ok, `${country} ${tier}: ${r.msg}`);
  proposed++;
  assert.equal(before - S.money.cash, q.upfrontPlayerCost, `${country} ${tier}: cash falls by the button`);
  assert.equal(S.marriage.engagement.tier, tier, `${country} ${tier}: the record holds the tier pressed`);
  const couple = S.marriage.couples.at(-1);
  assert.equal(couple.money.engagementTier, tier);
  assert.equal(S.marriage.engagement.shabkaGrams, q.shabkaGrams);
  if (country === 'egy') assert.equal(S.marriage.engagement.qaimaValueLocal, me.qaimaQuote(S, tier, true).value, `${country} ${tier}: the recorded Qa'ima is that tier's`);
}
assert.ok(proposed >= 4, 'engagements were actually proposed: ' + proposed);
console.log('v533 ok', proposed);
