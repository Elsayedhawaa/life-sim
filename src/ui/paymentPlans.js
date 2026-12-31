/* Weak33 slice E leaf: the payment-plan visibility figures out
   of views.js, byte-identical apart from this header and the
   imports views.js already loads; views.js imports both names
   back and re-exports them by identity, so its export surface
   is unchanged. */
import { PAYMENT_PLANS, paymentPlanOnMarket } from '../data/megaRealEstate.js';
import { BNPL_PROVIDERS } from '../data/megaCarsAndShop.js';

export function visiblePaymentPlans(country, year) {
  /* Weak31-A: Islamic plans join the list where a window is modelled. */
  const plans = [...PAYMENT_PLANS.slice(0, 16), ...PAYMENT_PLANS.filter(p => p.islamicKind)]
    .filter(p => paymentPlanOnMarket(p, country, year));
  const cash = plans.filter(p => Number(p.years) === 0);
  const bestCash = cash.length ? cash.reduce((a,b) => (Number(a.totalMarkup ?? 1) <= Number(b.totalMarkup ?? 1) ? a : b)) : null;
  return plans.filter(p => Number(p.years) !== 0 || p === bestCash);
}

/* v421: buy-now-pay-later is named only once the player's country has it (the provider table's own availableFrom year; Egypt 2018, Saudi 2020, ...). Before that the tab is just Credit Cards. A save that already holds a split plan keeps the wording. */
export function bnplExists(S) {
  const b = BNPL_PROVIDERS[S.country] || BNPL_PROVIDERS.default;
  return S.year >= Number(b.availableFrom || 0) || (S.bnplPlans || []).length > 0;
}
