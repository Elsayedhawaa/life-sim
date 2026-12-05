// One owner for the credit score: the number the Wallet prints is the number a lender reads.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { creditScore, familyNameCreditPoints } = await import('../src/systems/familyName.js');
const { renderFinanceTabHtml } = await import('../src/ui/views.js');
const { openCreditCard } = await import('../src/systems/completeLifeSystems.js');
const { cardsOnOffer } = await import('../src/data/cardEra.js');
const { V1_CREDIT_CARDS } = await import('../src/data/megaFinanceAndMarkets.js');

const mk = (seed) => {
  const S = createNewLifeState({ country: 'egy', seed, birthYear: 1995, familyTier: 'very_wealthy' });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2025;
  return S;
};

/* His shape: a known family name in the home country is worth 30 points to a lender. */
const S = mk(790);
assert.equal(familyNameCreditPoints(S), 30, 'the name is worth 30 points here');

const cards = cardsOnOffer(S, V1_CREDIT_CARDS);
assert.ok(cards.length > 0, 'the screen has cards to show');
const spec = cards.find(c => (c.reqScore || 580) > 600) || cards[0];
const req = spec.reqScore || 580;

/* A score 10 short of the card's line: the stored number is short, the lender's number clears it. */
S.money.creditScore = req - 10;
assert.equal(creditScore(S), req + 20, 'the lender reads the stored score plus the name');

const cardsHtml = renderFinanceTabHtml(S, { finSub: 'cards' });
assert.ok(cardsHtml.includes(`Your credit score ${req + 20}`), 'the card prints the score a lender reads');
/* Every card prints the player's own number once, and its chip states the outcome against that card's own line, card by card.
   The required figure itself prints once, as the REQ SCORE figure (v223), so this row does not repeat it. */
const yours = [...cardsHtml.matchAll(/Your credit score (\d+)/g)].map(m => Number(m[1]));
const chips = [...cardsHtml.matchAll(/(SCORE SHORT|CAN APPLY|IN WALLET|UNDER 21)/g)].map(m => m[1]);
assert.equal(yours.length, chips.length, 'one chip per card');
assert.equal(yours.length, cards.length, 'every card prints the number its chip tests');
yours.forEach((have, i) => {
  const need = cards[i].reqScore == null ? null : cards[i].reqScore;
  assert.equal(chips[i] === 'CAN APPLY', need == null || have >= need, `card ${i + 1}: ${have} against ${need} reads ${chips[i]}`);
});
assert.ok(!cardsHtml.includes(`Your credit score ${req - 10}`), 'and it never prints the bare stored number');

const banksHtml = renderFinanceTabHtml(S, { finSub: 'banks' });
assert.ok(banksHtml.includes(`Credit Score: ${req + 20}`), 'the bank screen prints the same number');

const opened = openCreditCard(S, spec.id);
assert.equal(opened.ok, true, 'the engine opens the card the screen offers: ' + opened.msg);

/* The refusal path prints the number it actually tested, not the stored one. */
const S2 = mk(791);
S2.money.creditScore = req - 40;
const denied = openCreditCard(S2, spec.id);
assert.equal(denied.ok, false, 'a score short of the line is still refused');
assert.ok(denied.msg.includes(`(yours: ${req - 10})`), 'the refusal prints the score it tested: ' + denied.msg);

console.log('ok credit score one owner');
