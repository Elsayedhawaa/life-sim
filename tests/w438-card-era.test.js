// w438 - v423: (1) card products are gated by year through one table, (2) applyPromotion stores the rung level and restore compares it.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { V1_CREDIT_CARDS } from '../src/data/megaFinanceAndMarkets.js';
import { CARD_AVAILABLE_FROM, CARD_COUNTRY_FIRST, cardsOnOffer, cardFirstYear, cardTierHeader } from '../src/data/cardEra.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';
import { openCreditCard, cardLimitBenefit } from '../src/systems/completeLifeSystems.js';
import { applyPromotion, ensureJobActionState, restorePromotionInterviewScene } from '../src/systems/careerActions.js';
/* guard: every catalog card has a year; a new card cannot skip the gate */
for (const [cc, list] of Object.entries(V1_CREDIT_CARDS)) {
  assert.ok(CARD_COUNTRY_FIRST[cc], cc + ': country first-card year');
  for (const c of list) assert.ok(Number.isFinite(CARD_AVAILABLE_FROM[c.id]), c.id + ': has availableFrom year');
}
const mk = (cc, y) => { const S = createNewLifeState({ seed: 4, country: cc, birthYear: y - 30, gender: 'm' }); ensureExtendedState(S); S.year = y; S.player.age = 30; return S; };
const counts = {};
for (const cc of Object.keys(V1_CREDIT_CARDS)) {
  for (const y of [1960, 1978, 1995, 2000, 2009, 2026]) {
    const offer = cardsOnOffer(mk(cc, y), V1_CREDIT_CARDS);
    (counts[cc] ||= {})[y] = offer.length;
    for (const c of offer) { if (!c.generic) assert.ok(y >= cardFirstYear(c, cc), `${cc} ${y}: ${c.id} not before its year`); }
    if (y >= CARD_COUNTRY_FIRST[cc]) assert.ok(offer.length > 0, `${cc} ${y}: never empty once cards exist`);
    else assert.equal(offer.length, 0, `${cc} ${y}: no cards before the country first card`);
    if (y < 2003) assert.ok(!offer.some(c => c.tier === 'infinite'), `${cc} ${y}: no Infinite tier before 2003`);
    if (y < 2016) assert.ok(!offer.some(c => /Sapphire Reserve|Venture X|Avios Plus|Monzo Flex/.test(c.name)), `${cc} ${y}: modern products absent`);
    const hdr = cardTierHeader(offer);
    if (!offer.some(c => /sharia/i.test(c.name))) assert.ok(!/Islamic/.test(hdr), `${cc} ${y}: no Islamic header without a Sharia card`);
  }
}
for (const c of cardsOnOffer(mk('usa', 1978), V1_CREDIT_CARDS)) assert.ok(!c.cashbackRate, 'generic early card has no cashback');
/* named anchors */
const names = (cc, y) => cardsOnOffer(mk(cc, y), V1_CREDIT_CARDS).map(c => c.id);
assert.deepEqual(names('usa', 1978).filter(i => !i.startsWith('generic')), []);
assert.ok(names('usa', 2016).includes('chase_sapphire') && !names('usa', 2015).includes('chase_sapphire'));
assert.ok(names('usa', 2021).includes('capital_venture_x') && !names('usa', 2020).includes('capital_venture_x'));
assert.ok(names('egy', 1992).length > 0 && names('egy', 1991).length === 0);
assert.ok(!names('egy', 2000).includes('nbe_world_elite') && names('egy', 2008).includes('nbe_world_elite'));
assert.ok(names('usa', 2010).every(i => i !== 'chase_freedom') && names('usa', 2016).includes('chase_freedom') && !names('usa', 2015).includes('chase_freedom'), 'Freedom Unlimited from 2016');
assert.ok(names('gbr', 2022).includes('barclaycard_avios') && !names('gbr', 2021).includes('barclaycard_avios'));
assert.ok(names('gbr', 2021).includes('monzo_flex') && !names('gbr', 2020).includes('monzo_flex'));
assert.ok(cardsOnOffer(mk('sau', 2008), V1_CREDIT_CARDS).some(c => c.tier === 'infinite') && !cardsOnOffer(mk('sau', 2007), V1_CREDIT_CARDS).some(c => c.id === 'snb_alfursan'));
assert.ok(cardsOnOffer(mk('usa', 2016), V1_CREDIT_CARDS).some(c => c.tier === 'infinite') && !cardsOnOffer(mk('usa', 2015), V1_CREDIT_CARDS).some(c => c.tier === 'infinite'));
assert.ok(names('deu', 1978).length > 0, 'Germany has a card in 1978');
{ const html = renderFinanceTabHtml(mk('usa', 1978), { finSub: 'cards' }); assert.ok(!/Sapphire|Venture X|Freedom Unlimited/.test(html), 'cards screen 1978 shows no modern card'); assert.ok(/Classic Credit Card/.test(html)); }
{ const html = renderFinanceTabHtml(mk('usa', 2026), { finSub: 'cards' }); assert.ok(/Sapphire/.test(html), 'cards screen 2026 shows the modern card'); }
/* open is gated by the same list */
{ const S = mk('usa', 1978); S.money.creditScore = 800; assert.equal(openCreditCard(S, 'chase_sapphire').ok, false, 'Sapphire cannot be opened in 1978'); }
/* an old save holding a card the era table now hides keeps it and its benefit still works */
{ const S = mk('usa', 1978); S.creditCards.push({ id: 'cc_old', catalogId: 'chase_sapphire', name: 'Chase Sapphire Reserve', tier: 'infinite', limit: 5000, balance: 0, cashbackRate: 0.02 });
  const r = cardLimitBenefit(S, 'cc_old'); assert.equal(r.ok, true, 'held hidden card still works'); assert.ok(/Chase Sapphire Reserve/.test(r.msg) && /limit/.test(r.msg), 'result names the card and limit');
  const sc = [S.activeScene, ...S.sceneQueue].find(q => q && /card_limit_cc_old/.test(q.key || '')); const perk = V1_CREDIT_CARDS.usa.find(c => c.id === 'chase_sapphire').perks[0];
  assert.ok(sc && sc.text.includes(perk), 'benefit scene lists the catalog perk of the hidden card (spec still found)'); assert.equal(S.creditCards.length, 1, 'held card kept'); }
/* promotion: applyPromotion stores the next rung level and restore compares it */
{
  /* test updated for the era table, not a fault fixed: data_science is not on the board until 2008, so a 1978 fixture on it has no ladder and the top-rung line is right. The fixture takes accounting, which has five rungs in 1978. */
  const mkP = () => { const S = mk('usa', 1978); S.career.employed = true; S.career.job = { track: 'accounting', level: 1, title: 'x', employer: 'X', monthsInRole: 12, performance: 95 }; S.career.trackExperience = { accounting: 20 }; return S; };
  const S = mkP(); const r = applyPromotion(S); assert.equal(r.ok, true, r.msg);
  const st = ensureJobActionState(S);
  assert.equal(st.promotion.rungLevel, 2, 'stores job.level + 1');
  assert.ok(restorePromotionInterviewScene(S, { key: 'promotion_interview' }), 'restore keeps a matching interview');
  st.promotion.rungLevel = 1; assert.equal(restorePromotionInterviewScene(S, { key: 'promotion_interview' }), null, 'wrong level clears');
}
console.log('w438 ok', JSON.stringify(counts));
