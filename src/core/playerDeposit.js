/* Phase 5 consolidation: the deposit read moved down from
   systems/playerTenancy so core/schema no longer imports a systems file
   for net worth. Same arithmetic. */
import { convertCurrency } from '../data/economy.js';

export function playerDepositValue(S) {
  const l = S.housing?.playerLease;
  return l?.status === 'active' ? Math.max(0, convertCurrency(l.deposit, l.country, S.country, S.year)) : 0;
}
