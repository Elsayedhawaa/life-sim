import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { introducePartnerProspect, proposeEngagement, engagementQuote, proposalGate } from '../src/systems/marriageFamilyEngine.js';
/* v624 - THE BUTTON AND THE CHARGE ARE ONE NUMBER. The propose-engagement buttons printed the Shabka in grams while pressing
   one spent money, and the view could not print the money without recomputing it. engagementQuote is now the one owner: the
   charge reads it and the button prints it. This pins that the two agree in every tier, in a Shabka country and a ring
   country, so they cannot drift apart again.
   The courtship hold is deliberate design from c553b850: proposalGate needs 2 months after a family introduction,
   3 otherwise, before proposing. This fixture advances the courtship past that gate; it does not bypass it. */
function fresh(country) {
  const S = createNewLifeState({ country, gender: 'm', seed: 9, birthYear: 1998 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 26; S.activeScene = null; S.sceneQueue = []; S.turn = 300; S.money.cash = 2e6;
  S.career.employed = true;
  S.career.job = { title: 'Analyst', employer: 'X', employmentFraction: 1, monthlyGross: 20000, workMode: 'normal', performance: 70, startYear: 2022 };
  S.housing.mode = 'rent'; S.housing.monthlyRent = 4000; S.legal.military.status = 'exempt';
  {const _r=introducePartnerProspect(S, 'family_intro');assert.ok(_r.ok,"introducePartnerProspect(S, 'family_intro') refused: "+_r.msg);}
  const partner = S.people[S.relations.partnerId];
  assert.equal(proposalGate(S, partner).ok, false, country + ': proposing in the introduction month is refused by the courtship gate');
  partner.courtship.startedAt -= 3; /* three months of courtship: past the family-introduction 2 and the general 3 */
  const gate = proposalGate(S, partner);
  assert.ok(gate.ok && gate.monthsDating >= gate.needMonths, country + ': after three months the gate opens, monthsDating ' + gate.monthsDating + ' >= needMonths ' + gate.needMonths);
  partner.rel.affection = 90; partner.rel.trust = 90; /* three months together and the bond is warm: consent is the partner's to give */
  return S;
}
for (const country of ['egy', 'usa']) {
  for (const tier of ['modest', 'standard', 'generous']) {
    const S = fresh(country);
    const q = engagementQuote(S, tier);
    assert.equal(q.upfrontPlayerCost, q.goldCash + q.medicalFee, country + ' ' + tier + ': the quote adds up');
    const before = S.money.cash;
    assert.ok(proposeEngagement(S, tier, true).ok, country + ' ' + tier + ' proposes');
    assert.equal(before - S.money.cash, q.upfrontPlayerCost, country + ' ' + tier + ': the charge is the quoted figure');
    assert.ok(q.paysGoldInCash, 'gold is paid in cash, never deducted in grams');
    if (country === 'egy') assert.ok(q.shabkaGrams > 0 && q.shabkaCost > 0, 'Egypt quotes a Shabka in grams and its cash value');
    else assert.equal(q.shabkaGrams, 0, 'a ring country quotes no Shabka');
  }
}
const S = fresh('egy');
const modest = engagementQuote(S, 'modest').upfrontPlayerCost;
const standard = engagementQuote(S, 'standard').upfrontPlayerCost;
const generous = engagementQuote(S, 'generous').upfrontPlayerCost;
assert.ok(modest < standard && standard < generous, 'the three tiers cost more in that order');
assert.equal(engagementQuote(S, 'nonsense').tier, 'standard', 'an unknown tier is the standard one');
console.log('ok v624 engagement quote');
