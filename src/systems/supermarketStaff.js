/* v498 SUPERMARKET STAFFING — what the floor needs to trade, and what happens when it is short.
   The model is deliberately plain and every figure it prints is either counted from the business's own staff list or
   comes from the supermarket data file with its basis written down:

   - A department that has no staffer does not trade that shift. Its share of the floor's takings is lost.
   - A till with no cashier is shut. The floor trades on the tills that are open.
   - Nothing here invents a penalty: the loss is the share of the floor those shut pieces represent, counted in
     departments and tills, so the card can name it in numbers ("tills 4 of 7 open, short 3 cashiers"). */

import { tierForLevel, departmentsForLevel, postsForLevel, tillsForLevel, SUPERMARKET_TRADING } from '../data/supermarket.js';
import { convertCurrency } from '../data/economy.js';

const roleOf = e => String(e?.role || '').toLowerCase();

/* How many people the business has on each role. */
function countsByRole(biz) {
  const out = {};
  for (const e of (Array.isArray(biz?.staff) ? biz.staff : [])) {
    const r = roleOf(e);
    out[r] = (out[r] || 0) + 1;
  }
  return out;
}

/* The whole picture for one supermarket: what it needs, what it has, what is short, which departments and tills are
   trading, and the share of the floor that is actually open. */
export function supermarketCoverage(biz) {
  const level = Math.max(1, Number(biz?.level) || 1);
  const tier = tierForLevel(level);
  const floorSqm = Number(biz?.floorSqm) || tier.floorSqm;
  const have = countsByRole(biz);
  const used = {};
  const departments = departmentsForLevel(level).map(d => {
    let staffed = true;
    for (const role of d.roles) {
      const need = d.staff;
      const left = Math.max(0, (have[role] || 0) - (used[role] || 0));
      const got = Math.min(need, left);
      used[role] = (used[role] || 0) + got;
      if (got < need) staffed = false;
    }
    return { ...d, staffed };
  });
  const tillsNeeded = tillsForLevel(level, floorSqm);
  const cashiersFree = Math.max(0, (have.cashier || 0) - (used.cashier || 0));
  const tillsOpen = Math.min(tillsNeeded, cashiersFree);
  used.cashier = (used.cashier || 0) + tillsOpen;

  const posts = postsForLevel(level, floorSqm).map(p => {
    const got = used[p.role] != null ? Math.min(used[p.role], p.count) : Math.min(have[p.role] || 0, p.count);
    return { ...p, have: got, short: Math.max(0, p.count - got) };
  });

  const openDepartments = departments.filter(d => d.staffed).length;
  const departmentShare = departments.length ? openDepartments / departments.length : 1;
  const tillShare = tillsNeeded ? tillsOpen / tillsNeeded : 1;
  /* Half the takings walk past a department and half through a till, so the trading share is the average of the two. */
  const tradingShare = Math.max(0, Math.min(1, (departmentShare + tillShare) / 2));

  return {
    level, tier, floorSqm,
    departments, openDepartments, closedDepartments: departments.length - openDepartments,
    tillsNeeded, tillsOpen, tillsShut: Math.max(0, tillsNeeded - tillsOpen),
    posts, shortByRole: posts.filter(p => p.short > 0).map(p => ({ role: p.role, short: p.short })),
    tradingShare
  };
}

/* The one line the card puts on its face. Numbers, never adjectives. */
export function supermarketCoverageLine(cov) {
  if (!cov) return '';
  const parts = [`tills ${cov.tillsOpen} of ${cov.tillsNeeded} open`];
  const shortCashiers = (cov.shortByRole.find(x => x.role === 'cashier') || {}).short || 0;
  if (shortCashiers > 0) parts.push(`short ${shortCashiers} cashier${shortCashiers === 1 ? '' : 's'}`);
  if (cov.closedDepartments > 0) parts.push(`${cov.closedDepartments} department${cov.closedDepartments === 1 ? '' : 's'} shut`);
  const otherShort = cov.shortByRole.filter(x => x.role !== 'cashier').reduce((n, x) => n + x.short, 0);
  if (otherShort > 0) parts.push(`short ${otherShort} more post${otherShort === 1 ? '' : 's'}`);
  return parts.join(' · ');
}

/* What the floor trades: the share of the full takings the open departments and tills can actually serve. */
export function supermarketTradingShare(biz) {
  return supermarketCoverage(biz).tradingShare;
}


/* WHAT THE FLOOR EARNS IF HE RUNS IT HIMSELF, against what it earns if he lets it.
   Turnover is not a sales figure from anywhere: it follows from the rent the floor would earn, divided by the share of
   turnover a grocer of this kind pays for its space. The pre-rent operating margin then gives the profit before rent,
   and the rent he gives up comes off it. The wage bill is NOT subtracted here: it is already inside the operating
   margin (the operator's own note 1 says adjusted EBITDA is after wages), so the card shows wages beside the staffing
   line as information, never as a second charge. */
export function supermarketEconomics({ rentMonthly = 0, floorSqm = 0, wageBillMonthly = 0, buildCost = 0 } = {}) {
  const rent = Math.max(0, Number(rentMonthly) || 0);
  const rentYear = rent * 12;
  const turnoverYear = rentYear / SUPERMARKET_TRADING.occupancyRatio;
  const preRentOperatingYear = turnoverYear * SUPERMARKET_TRADING.preRentOperatingMargin;
  const tradingYear = preRentOperatingYear - rentYear;
  return {
    floorSqm: Math.max(0, Number(floorSqm) || 0),
    rentYear,
    rentMonthly: rent,
    turnoverYear,
    turnoverMonthly: turnoverYear / 12,
    preRentOperatingYear,
    tradingYear,
    tradingMonthly: tradingYear / 12,
    lettingYear: rentYear,
    lettingMonthly: rent,
    wageBillMonthly: Math.max(0, Number(wageBillMonthly) || 0),
    buildCost: Math.max(0, Number(buildCost) || 0),
    tradingReturn: Number(buildCost) > 0 ? tradingYear / Number(buildCost) : null,
    lettingReturn: Number(buildCost) > 0 ? rentYear / Number(buildCost) : null,
    occupancyRatio: SUPERMARKET_TRADING.occupancyRatio,
    preRentOperatingMargin: SUPERMARKET_TRADING.preRentOperatingMargin,
    label: SUPERMARKET_TRADING.label
  };
}
