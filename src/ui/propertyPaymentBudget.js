/* Weak34 slice E leaf: the property payment-budget wording out
   of views.js, byte-identical apart from this header and the
   imports views.js already loads; views.js imports the name
   back and re-exports it by identity, so its export surface
   is unchanged. */
import { esc } from './viewHelpers.js';
import { formatMoney } from '../data/countries.js';

export function propertyPaymentBudgetHtml(S, monthly) {
  if (!(monthly > 0)) return '';
  const summary = S.money?.lastMonthSummary;
  if (!summary || !Number.isFinite(summary.income) || !Number.isFinite(summary.living)) return '<p class="muted">Monthly budget not recorded yet. Check income, living costs and existing debts before signing.</p>';
  const available = summary.income - summary.living - (summary.debt || 0) - (summary.support || 0);
  const after = Math.round(available - monthly);
  return `<details class="property-budget"><summary class="${after < 0 ? 'text-bad' : 'muted'}">Monthly budget: ${esc(formatMoney(after,S.country))} left before housing running costs</summary><p class="muted">Last settled month: ${esc(formatMoney(summary.income, S.country))} take-home income. After its living, debt and support costs, this installment would leave ${esc(formatMoney(after, S.country))}/mo before other housing, running cost or new borrowing. Historical snapshot, not a forecast${!S.career?.employed ? '; no current job' : ''}.</p></details>`;
}
