/* Weak32 slice E leaf: the borrowing-capacity wording figures
   out of views.js, byte-identical apart from this header and
   the imports views.js already loads; views.js imports both
   names back and re-exports them by identity, so its export
   surface is unchanged. */
import { creditScore } from '../systems/familyName.js';
import { getCountry } from '../data/countries.js';
import { eraLocalCost } from '../data/economy.js';
import { liquidFundsLocal } from '../core/schema.js';

/* What the player could borrow on top of cash + savings. The Banks tab
   offers personal loans up to 18× the monthly basket (Express 3×,
   Standard 8×, Executive 18×), so loan capacity here is the Executive
   18× figure less any loan balances already owed — and 0 when the
   player could not be approved at all, mirroring takePersonalLoan's
   gates (21+, credit score 560+, not bankrupt, fewer than 2 loans). */
export function loanCapacityLocal(S) {
  if (!S || !S.money) return 0;
  if ((S.player?.age || 0) < 21) return 0;
  if (creditScore(S) < 560) return 0;
  if (S.year <= (S.money.bankruptUntilYear || 0)) return 0;
  if ((S.money.loans || []).length >= 2) return 0;
  const cObj = getCountry(S.country);
  const top = eraLocalCost((cObj.monthlyBasket2026?.rentStandard || 0) * 18, S.country, S.year);
  const owed = (S.money.loans || []).reduce((a, l) => a + (l.balance || 0), 0);
  return Math.max(0, Math.round(top - owed));
}

/* Everything the player could put toward a home today: cash + savings +
   loan capacity. This is what "view cheaper" filters on. */
export function affordableFundsLocal(S) {
  return liquidFundsLocal(S) + loanCapacityLocal(S);
}
