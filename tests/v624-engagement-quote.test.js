import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { introducePartnerProspect, proposeEngagement, engagementQuote } from '../src/systems/marriageFamilyEngine.js';
/* v624 - THE BUTTON AND THE CHARGE ARE ONE NUMBER. The propose-engagement buttons printed the Shabka in grams while pressing
   one spent money, and the view could not print the money without recomputing it. engagementQuote is now the one owner: the
   charge reads it and the button prints it. This pins that the two agree in every tier, in a Shabka country and a ring
   country, so they cannot drift apart again. */
function fresh(country) {
  const S = createNewLifeState({ country, gender: 'm', seed: 9, birthYear: 1998 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 26; S.activeScene = null; S.sceneQueue = []; S.turn = 300; S.money.cash = 2e6;
  S.career.employed = true;
  S.career.job = { title: 'Analyst', employer: 'X', employmentFraction: 1, monthlyGross: 20000, workMode: 'normal', performance: 70, startYear: 2022 };
  S.housing.mode = 'rent'; S.housing.monthlyRent = 4000; S.legal.military.status = 'exempt';
  {const _r=introducePartnerProspect(S, 'family_intro');assert.ok(_r.ok,"introducePartnerProspect(S, 'family_intro') refused: "+_r.msg);}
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
