/* v498 SUPERMARKET STAFFING — what the floor needs to trade, and what happens when it is short.
   Every figure it prints is either counted from the business's own staff records (biz.staff, the same records the hire
   and fire actions write) or comes from the supermarket data file with its basis written down:

   - A trading day is one shift: one person per post staffs it for the day. A department with half its people trades
     half the day, and the share it loses is lost from the floor's takings.
   - A till with no cashier for the shift is shut. The floor trades on the tills that are open.
   - Nothing here invents a penalty: the loss is the share of the floor those shut pieces represent, counted in tills,
     departments and posts, so the card can name it in numbers ("tills 4 of 7 open, short 3 cashiers"). */

import { supermarketDemand } from './supermarketDemand.js';
import { DISTRICT_CENSUS } from '../data/supermarketDemand.js';
import { tierForLevel, levelForArea, departmentsForLevel, postsForLevel, tillsForLevel, SUPERMARKET_TRADING, SHIFTS_PER_DAY } from '../data/supermarket.js';

const roleOf = e => String(e?.role || '').toLowerCase();

/* How many people the business has on each role. Reads the real staff records, not a headcount. */
function countsByRole(biz) {
  const out = {};
  for (const e of (Array.isArray(biz?.staff) ? biz.staff : [])) {
    const r = roleOf(e);
    out[r] = (out[r] || 0) + 1;
  }
  return out;
}

/* The whole picture for one supermarket: what it needs, what it has, what is short, which departments and tills are
   trading, and the share of the floor that is actually open.

   Staff are shared out fairly rather than in list order: a role that is half filled staffs half the day in every
   department that uses it, so four sales people against eight sales posts means every aisle is covered for one of the
   two shifts, not two aisles covered and two dark. */
export function supermarketCoverage(biz) {
  const floorSqm = Number(biz?.floorSqm) || 0;
  const level = Math.max(1, Number(biz?.level) || levelForArea(floorSqm) || 1);
  const tier = tierForLevel(level);
  const shifts = SHIFTS_PER_DAY;
  const have = countsByRole(biz);
  const departments = departmentsForLevel(level);
  const tillsNeeded = tillsForLevel(level, floorSqm);

  /* What each role needs for the whole trading day, across every department and the tills. */
  const needByRole = {};
  for (const d of departments) for (const role of d.roles) needByRole[role] = (needByRole[role] || 0) + d.staff * shifts;
  /* v503 self-checkout lanes replace manned tills; one attendant watches four lanes, and the attendant is a cashier post */
  const lanes = Math.max(0, Math.min(tillsNeeded - 1, Number(biz?.sco?.lanes) || 0));
  const attendants = lanes > 0 ? Math.ceil(lanes / 4) : 0;
  const mannedTills = tillsNeeded - lanes;
  needByRole.cashier = (needByRole.cashier || 0) + (mannedTills + attendants) * shifts;
  for (const p of postsForLevel(level, floorSqm)) {
    if (needByRole[p.role] == null) needByRole[p.role] = p.count * shifts;
  }
  const coverByRole = {};
  for (const role of Object.keys(needByRole)) {
    coverByRole[role] = needByRole[role] ? Math.min(1, (have[role] || 0) / needByRole[role]) : 1;
  }

  const deptRows = departments.map(d => {
    const cover = Math.min(...d.roles.map(role => coverByRole[role] ?? 1));
    return { ...d, shifts, cover, state: cover >= 1 ? 'open' : cover > 0 ? 'half' : 'shut' };
  });

  const cashierPosts = (mannedTills + attendants) * shifts;
  const tillCover = cashierPosts ? Math.min(1, (have.cashier || 0) / cashierPosts) : 1;
  /* Tills the player can count as open, whole tills with a cashier, and the day-share they serve. */
  const tillsOpen = Math.min(mannedTills, Math.floor((have.cashier || 0) / shifts));

  const posts = Object.keys(needByRole).map(role => {
    const need = needByRole[role];
    const got = Math.min(need, have[role] || 0);
    return {
      role, need, have: got, short: Math.max(0, need - got),
      department: (departments.find(d => d.roles.includes(role)) || {}).id || (role === 'cashier' ? 'tills' : role)
    };
  });

  const openDepartments = deptRows.filter(d => d.state === 'open').length;
  const halfDepartments = deptRows.filter(d => d.state === 'half').length;
  const shutDepartments = deptRows.filter(d => d.state === 'shut').length;
  const departmentShare = deptRows.length ? deptRows.reduce((n, d) => n + d.cover, 0) / deptRows.length : 1;
  /* Half the takings walk past a department and half through a till, so the trading share is the average of the two. */
  const tradingShare = Math.max(0, Math.min(1, (departmentShare + tillCover) / 2));

  const staffNeeded = posts.reduce((n, p) => n + p.need, 0);
  /* What is actually on the payroll, not what the rota can use: a floor carrying more people than the rota needs must
     say so, because their wages are real and come off the profit. */
  const staffHave = Array.isArray(biz?.staff) ? biz.staff.length : 0;
  return {
    level, tier, floorSqm, shifts,
    departments: deptRows, openDepartments, halfDepartments, shutDepartments, closedDepartments: shutDepartments,
    tillsNeeded: mannedTills, tillsTotal: tillsNeeded, lanes, attendants, tillsOpen, tillsShut: Math.max(0, mannedTills - tillsOpen), tillCover,
    posts, staffNeeded, staffHave, shortByRole: posts.filter(p => p.short > 0).map(p => ({ role: p.role, short: p.short })),
    tradingShare
  };
}

/* The one line the card puts under the run-it line. Numbers, never adjectives. */
export function supermarketCoverageLine(cov) {
  if (!cov) return '';
  const parts = [`${cov.shortByRole.length ? 'Understaffed: ' : ''}tills ${cov.tillsOpen} of ${cov.tillsNeeded} open`];
  const shortCashiers = (cov.shortByRole.find(x => x.role === 'cashier') || {}).short || 0;
  if (shortCashiers > 0) parts.push(`short ${shortCashiers} cashier${shortCashiers === 1 ? '' : 's'}`);
  if (cov.shutDepartments > 0) parts.push(`${cov.shutDepartments} department${cov.shutDepartments === 1 ? '' : 's'} shut`);
  if (cov.halfDepartments > 0) parts.push(`${cov.halfDepartments} on one shift`);
  const otherShort = cov.shortByRole.filter(x => x.role !== 'cashier').reduce((n, x) => n + x.short, 0);
  if (otherShort > 0) parts.push(`short ${otherShort} more post${otherShort === 1 ? '' : 's'}`);
  return parts.join(' · ');
}

/* What the floor trades: the share of the full takings the open departments and tills can actually serve. */
export function supermarketTradingShare(biz) {
  return supermarketCoverage(biz).tradingShare;
}


/* One month of a floor the player runs, in one place so the card and the settlement can never disagree: the share of the
   floor that is staffed, the sourced margin on that share, the rent given up, and any wage bill that does not fit inside
   the margin. `afterWages` is what the player is actually credited. */
export function supermarketRunMonthly({ rentMonthly = 0, floorSqm = 0, wageBillMonthly = 0, tradingShare = 0, district = null, year = 2026, country = null } = {}) {
  country = country || (district && DISTRICT_CENSUS[district] ? 'egy' : null); /* a census district is Egypt's; any other district names no country, and the rent basis below needs none */
  const econ = supermarketEconomics({ rentMonthly, floorSqm, wageBillMonthly, district, year, country });
  const share = Math.max(0, Math.min(1, Number(tradingShare) || 0));
  const margin = econ.preRentOperatingMonthly * share;
  const wages = Math.max(0, Number(wageBillMonthly) || 0);
  const wageExcess = Math.max(0, wages - margin);
  return { econ, share, margin, wages, wageExcess, trading: margin - econ.rentMonthly, afterWages: margin - econ.rentMonthly - wageExcess };
}

/* WHAT THE FLOOR EARNS IF HE RUNS IT HIMSELF, against what it earns if he lets it.
   Turnover is the district's demand (people x food spend x the share the floor wins), capped at what the floor can serve
   (supermarketDemand.js). The pre-rent operating margin then gives the profit before rent,
   and the rent he gives up comes off it. The wage bill is NOT subtracted here: it is already inside the operating
   margin (the operator's own note 1 says adjusted EBITDA is after wages), so the card shows wages beside the staffing
   line as information, never as a second charge. */
export function supermarketEconomics({ rentMonthly = 0, floorSqm = 0, wageBillMonthly = 0, buildCost = 0, district = null, year = 2026, country = null } = {}) {
  country = country || (district && DISTRICT_CENSUS[district] ? 'egy' : null); /* a census district is Egypt's; any other district names no country, and the rent basis below needs none */
  const rent = Math.max(0, Number(rentMonthly) || 0);
  const rentYear = rent * 12;
  /* v514 turnover is what the district can buy and the floor can serve, not the rent the floor pays. A district with no
     census population has no demand figure: turnover is 0 and the refusal travels with the result. */
  const demand = supermarketDemand({ district, floorSqm, year, country });
  /* no population for the district: stay on the old rent-derived basis and say so, never a silent zero */
  const turnoverYear = demand.ok ? demand.soldYear : rentYear / SUPERMARKET_TRADING.occupancyRatio;
  const preRentOperatingYear = turnoverYear * SUPERMARKET_TRADING.preRentOperatingMargin;
  const tradingYear = preRentOperatingYear - rentYear;
  /* The sourced margin already pays the operator's wages. A rota that costs more than the whole margin cannot fit
     inside it, and the part that does not fit comes off the profit: that is not a second charge on the same wages, it
     is the excess above the envelope, and the card prints the number when it happens. */
  const wages = Math.max(0, Number(wageBillMonthly) || 0);
  const wageExcessMonthly = Math.max(0, wages - preRentOperatingYear / 12);
  return {
    floorSqm: Math.max(0, Number(floorSqm) || 0),
    rentYear,
    rentMonthly: rent,
    turnoverYear,
    turnoverMonthly: turnoverYear / 12,
    preRentOperatingYear,
    tradingYear,
    tradingMonthly: tradingYear / 12,
    preRentOperatingMonthly: preRentOperatingYear / 12,
    wageExcessMonthly,
    afterWagesMonthly: tradingYear / 12 - wageExcessMonthly,
    lettingYear: rentYear,
    lettingMonthly: rent,
    wageBillMonthly: wages,
    buildCost: Math.max(0, Number(buildCost) || 0),
    tradingReturn: Number(buildCost) > 0 ? tradingYear / Number(buildCost) : null,
    lettingReturn: Number(buildCost) > 0 ? rentYear / Number(buildCost) : null,
    demand,
    demandRefusal: demand.ok ? null : demand.refusal,
    basis: demand.ok ? 'demand' : 'rent',
    walkOutMonthly: demand.ok ? demand.walkOutMonthly : 0,
    occupancyRatio: SUPERMARKET_TRADING.occupancyRatio,
    preRentOperatingMargin: SUPERMARKET_TRADING.preRentOperatingMargin,
    label: SUPERMARKET_TRADING.label
  };
}
