import{benefitsCost,employerOnCost}from './businessBenefits.js';
import{partTimeWageFactor}from './businessEngine.js';
import{BUSINESS_PART_TIME_HOURS,BUSINESS_FULL_TIME_HOURS,BUSINESS_PART_TIME_REV_MULT}from './businessEngine.js';
import{counterRolesFor}from './businessCatalog.js';
import{ownerHoursForBusiness}from './businessCapacity.js';
/* v618 — ONE PAYROLL, TWO BASES, AND EACH ONE SAYS WHICH IT IS.
   A business's payroll has two true readings: what the month it last settled actually charged, and what a month at the
   roster it has today would charge. Both are real, and they differ the moment a wage, a hire or a benefit changes. Screens
   used to read whichever was nearer and print it as "last month", so the same payroll read 4,418 on one screen and 5,656 on
   the next and neither screen was lying. This returns both, each with the label it must be printed under, so a screen
   picks a basis instead of inventing one. The settled basis is the month's own lines; the roster basis is the same three
   lines the month would charge, computed the same way the month computes them. */
const PAYROLL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function payrollBases(S, biz) {
  const b = biz || {};
  const staff = Array.isArray(b.staff) ? b.staff : [];
  const mgrRow = staff.find((st) => String(st.role || '').toLowerCase() === 'manager') || null;
  const rosterWages = staff.reduce((n, st) => n + (mgrRow && st === mgrRow ? 0 : (Number(st.wageLocal) || 0)), 0);
  const rosterBenefits = benefitsCost(b);
  const rosterManager = mgrRow ? Math.max(0, Math.round(Number(mgrRow.wageLocal) || 0)) : Math.max(0, Math.round(Number(b.manager && b.manager.wage) || 0));
  const rosterEmployer = b.employerCostsV1 === true ? employerOnCost(b.country || (S && S.country), S && S.year, rosterWages + rosterManager) : 0;
  const roster = {
    basis: 'roster', label: 'A month at the roster you have today', headcount: staff.length,
    wages: rosterWages, benefits: rosterBenefits, manager: rosterManager, employerCosts: rosterEmployer, total: rosterWages + rosterBenefits + rosterManager + rosterEmployer
  };
  const pl = b.lastPL || null;
  if (!pl) return { settled: null, roster };
  const sWages = pl.staffWages != null ? Math.round(Number(pl.staffWages) || 0) : Math.max(0, Math.round((Number(pl.wages) || 0) - (Number(pl.benefits) || 0)));
  const sBenefits = Math.round(Number(pl.benefits) || 0);
  const sManager = Math.round(Number(pl.manager) || 0);
  const mi = Number(pl.month);
  const yi = Number(pl.year) || Number(S && S.year) || 0;
  const when = mi >= 1 && mi <= 12 && yi ? `${PAYROLL_MONTHS[mi - 1]} ${yi}` : 'the month it last settled';
  const sEmployer = Math.round(Number(pl.employerCosts) || 0);
  const settled = { basis: 'settled', label: `Charged in ${when}`, year: yi, month: mi, wages: sWages, benefits: sBenefits, manager: sManager, employerCosts: sEmployer, total: sWages + sBenefits + sManager + sEmployer };
  return { settled, roster };
}
/* v674 - WHY THE CHARGE IS NOT THE ROSTER BILL, IN ONE PLACE. A part-time shop opens 18 of the 40 hours a week, and a shop
   opened before the rota was priced by mode (v673) pays its roster the 18/40 share of the full-time bill: Manchester's
   roster reads 2,280 GBP a month and the month charges 1,026, Edinburgh's 3,040 and 1,368, both exactly 45% - 18/40, not a
   proration and not a leak. The two figures are both true and the screens printed them side by side with nothing saying
   which was which, so the Team tab and the statement looked like they disagreed. This returns the sentence that says it, or
   '' when the business pays its full roster. The Team tab prints it under the payroll line; the month's own charge still
   comes from the settlement (pl.staffWages). */
export function payrollHoursNote(S, biz) {
  const f = partTimeWageFactor(biz);
  if (!(f < 1)) return '';
  const pct = Math.round(f * 100);
  const hours = `Part-time: the shop opens ${BUSINESS_PART_TIME_HOURS} of the ${BUSINESS_FULL_TIME_HOURS} hours a week, so the month charges ${pct}% of the roster's full-time bill.`;
  /* v793 - THE ROSTER LINE IS TODAY'S TEAM, THE CHARGED LINE IS THE SETTLED MONTH. They agree only while the roster has not
     changed since that month settled: a person who quits, a wage that moves or a hire after the settle leaves the two figures
     at different bases, and the old sentence read the charge as a share of a roster it never came from. The share is the
     mode's own 18 of 40, so it is true of the month it was charged in, and the sentence now says which roster it means. */
  const staff = Array.isArray(biz && biz.staff) ? biz.staff : [];
  const mgrRow = staff.find((st) => String(st.role || '').toLowerCase() === 'manager') || null;
  const rosterWages = staff.reduce((n, st) => n + (mgrRow && st === mgrRow ? 0 : (Number(st.wageLocal) || 0)), 0);
  const bases = payrollBases(S, biz);
  const charged = bases.settled ? Math.round(Number(bases.settled.wages) || 0) : null;
  /* no roster and nothing charged: a share of nothing is not a sentence a player should read */
  if (!(rosterWages > 0)) {
    return charged > 0 ? `${hours} The roster is empty today, and the charged line is what the month took with the team it had then.` : '';
  }
  if (charged === null || Math.abs(Math.round(f * rosterWages) - charged) <= 1) {
    return `${hours} The roster line above is the full-time bill, the charged line is what the month took.`;
  }
  return `${hours} The roster above is the team you have today and the charged line is what the month took when it settled, which was ${pct}% of the roster then. The two differ because the roster changed after that month.`
}
/* OPTION B, PARENT RULING 11 DEC 2026: WHAT PART-TIME ACTUALLY COSTS ONCE THE COUNTER IS COVERED.
   A shop's opening hours are not a free choice of the owner: they are what the people behind the counter can cover. With
   nobody on the floor a part-time owner opens only when he is there, which v806 already charges as the door cut. With the
   counter covered the shop opens the full day whatever he does, so his shorter week changes his hours and not the trade -
   and since 11 Dec 2026 the roster is paid as hired, so it does not change the wage bill either. This is the sentence that
   says which of those two shops the player is looking at, and it never promises hours the shop cannot free: a shop in a
   country he is not in claims no owner hours, so it does not claim to free any. */
export function partTimeOwnerHoursLine(S, biz) {
  if (!biz || String(biz.mode || '') !== 'part_time') return '';
  if (biz.manager) return '';
  const freed = BUSINESS_FULL_TIME_HOURS - BUSINESS_PART_TIME_HOURS;
  const covered = counterRolesFor(biz).length > 0;
  if (!covered) {
    return `Nobody but you is behind the counter, so part-time opens the shop ${BUSINESS_PART_TIME_HOURS} of the ${BUSINESS_FULL_TIME_HOURS} hours a week and takings run at ${Math.round(BUSINESS_PART_TIME_REV_MULT * 100)} per cent of a full week's.`;
  }
  return ownerHoursForBusiness(S, biz) > 0
    ? `Your hours only: the crew keeps this shop open, so part-time costs you no trade and frees ${freed} of your hours.`
    : 'Your hours only: the crew keeps this shop open, so part-time costs you no trade, and your hours are not what the shop runs on.';
}
/* v554 — ONE FUNCTION OWNS A MONTH'S COST TOTAL.
   The card a player reads and the settlement that takes his money must be the same list, not two lists that happen to
   agree today: the rows on the screen add up to the pound to the number the wallet moved, because both read this.
   Every line comes from the settled month's own fields, in the order a month runs. A saving is a negative line and
   prints with a plus, so a month that went right says which line did it. Money that landed in other costs without its
   own name still prints as its own line instead of vanishing into the total. */
export function businessCostLines(pl) {
  const rows = [];
  const push = (id, label, amount, detail = '') => {
    const a = Math.round(Number(amount) || 0);
    if (a !== 0) rows.push({ id, label, amount: a, detail });
  };
  push('rent', 'Rent', pl?.rent || 0);
  /* v568 - THE PAYROLL, AS THE THREE THINGS IT IS. The month paid wages to the roster, benefits on top, and the manager's
     own wage, once each. The old row added the manager into "Wages charged last month" and the roster already held him, so
     the same man was charged twice and no row on the screen said so. */
  push('wages', 'Wages charged last month', (Number(pl?.staffWages != null ? pl.staffWages : (Number(pl?.wages) || 0) - (Number(pl?.benefits) || 0))) || 0, 'what the month charged the roster');
  push('benefits', 'Benefits on the wages', pl?.benefits || 0);
  push('manager', 'Manager', pl?.manager || 0);
  push('employerCosts', 'Employer payroll costs', pl?.employerCosts || 0, 'social insurance and payroll charges on the wages');
  /* Weak29-A, corrected: no VAT line here. These rows are the month's
     trading costs and they add up to pl.costs; VAT paid over is tax
     collected from customers on top of the month's net-of-VAT prices,
     less the tax on what the business buys, held for the tax office.
     Printing it as a cost counted it twice and left costs larger
     than the sum of the lines the month names. It is carried on the
     month as pl.vat and shown on the Tax panel, modelled. */
  push('goods', 'Goods', pl?.goods || 0, 'what the items sold cost');
  /* v559 - A SOFTWARE COMPANY'S BILLS HAVE NAMES TOO. Hosting and the platform fee sat inside one lump called other costs,
     so a studio with a 3,015 cloud bill read as 3,158 of nothing in particular. */
  /* v604 - THE COURIER IS ITS OWN LINE. A shop running delivery without a driver pays it out of the month; a driver on the
     payroll removes it. */
  push('courier', 'Courier', pl?.courier || 0, 'the deliveries, with no driver on the wage bill');
  push('cloud', 'Hosting and servers', pl?.cloud || 0, 'what the servers cost a month');
  push('platform', 'Platform and tools', pl?.fixed || 0, 'the software the product runs on');
  const oh = Array.isArray(pl?.overheads) ? pl.overheads : [];
  const ohTotal = oh.reduce((s, o) => s + (Number(o.amount) || 0), 0);
  for (const o of oh) push(o.id || o.label, o.label, o.amount, '');
  const named = (Number(pl?.goods) || 0) + ohTotal + (Number(pl?.cloud) || 0) + (Number(pl?.fixed) || 0);
  /* the decisions he runs carry their own monthly cost; it sits inside other, and it is named before anything is left over */
  push('decisions', 'Services you run, fixed each month', pl?.decisionCost || 0);
  /* Weak19-A: standing upgrades/new lines carry their running-cost share
     as its own named line; inside other it was absorbed by the residual
     floor and the saving never reached the month. */
  push('standing', Number(pl?.standingCostDelta) < 0 ? 'Upgraded equipment saving' : 'Upgrades and new lines, running costs', pl?.standingCostDelta || 0);
  push('safety', 'Robbery loss', pl?.safetyCost || 0, 'taken, after what security stopped');
  /* v797 - A COST LINE CANNOT BE NEGATIVE. This row was left to go negative when the payroll, the rent and the overheads came to
     more than the month's own cost figure, and the shortfall was named in a note instead of absorbed (v771's ruling). A negative
     cost line is not a month that saved money, it is the month saying its own cost figure is too low for the people and the
     premises it carries - and it was that line that showed the composition fault in the first place, so it should not be
     expressible. The row floors at zero and the shortfall is named on the month (costContradiction) rather than printed as a
     negative cost. This supersedes v771's no-floor ruling at the parent's instruction, 6 Dec 2026. */
  const residualOther = (Number(pl?.other) || 0) - named - (Number(pl?.decisionCost) || 0) - (Number(pl?.safetyCost) || 0);
  push('other', 'Other costs', Math.max(0, residualOther), residualOther < 0 ? "the wage bill, the rent and the other running costs come to more than the month's own cost figure; the shortfall is named on the month" : '');
  if (residualOther < 0 && pl) {
    pl.costContradiction = Math.max(Number(pl.costContradiction) || 0, Math.round(-residualOther));
    pl.costContradictionNote = pl.costContradictionNote || "The month's own cost figure is " + Math.round(-residualOther) + ' short of the wage bill, the rent and the other running costs it carries.';
  }
  push('remote', 'Remote management', pl?.remote || 0);
  push('reinvest', 'Growth reinvestment', pl?.reinvest || 0);
  push('headOffice', 'Head office', pl?.headOffice || 0);
  push('regionalManager', 'Regional manager', pl?.regionalManager || 0);
  push('staffSavings', 'Staff savings', -(Number(pl?.staffSavings) || 0));
  /* v891 - a credit the month carried that the staff did not earn says so on its own row */
  push('monthEffectCredit', pl?.monthEffectCreditLabel || 'Month effect credit', -(Number(pl?.monthEffectCredit) || 0), 'a credit the month carried, not a saving the roster made');
  push('supplyChainSaving', 'Supply-chain saving', -(Number(pl?.supplyChainSaving) || 0));
  return rows;
}
export function businessCostTotal(pl) {
  return businessCostLines(pl).reduce((s, r) => s + r.amount, 0);
}
