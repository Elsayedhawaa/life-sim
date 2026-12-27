import { getCountry, COUNTRY_IDS, formatMoney } from '../data/countries.js';
import { eraSalary, convertCurrency } from '../data/economy.js';
import { ensureExtendedState, nextId, walletMove, recordJournal } from '../core/schema.js';
import { normalizeBusiness, syncBusinessMirror, consecutiveProfitableMonths, averageStaffSkill } from './businessEngine.js';
import { seedStartingStaff } from './businessStaff.js';
import { esc } from '../core/htmlEscape.js';

/* Weak19-A: a company cannot open in a country that does not exist yet.
   The quote happily priced a UAE subsidiary in 1965. */
const COUNTRY_FROM = { uae: 1971, sgp: 1965 };

export function growthStage(S, biz) {
  const members = (S.career.businesses || []).filter(b => !b.dead && (b.id === biz.id || b.parentBusinessId === biz.id));
  const countries = new Set(members.map(b => b.country));
  return countries.size >= 3 ? 'Multinational group' : countries.size >= 2 ? 'International company' : members.length >= 3 ? 'Regional chain' : members.length >= 2 ? 'Multi-site business' : biz.level >= 2 ? 'Established business' : 'Small business';
}

/* Weak19-A: the quote now carries the whole monthly bill and a modelled
   first-market result, labelled modelled. Before, monthlyFixed left out
   the three seeded staff (638,137 a month on the measured Egypt-to-USA
   cafe) and sales read as a promise: quote sales 3,813,189 against
   settled takings of about 490,000 and a net of about -2,350,000 a
   month, with no screen anywhere that even offered the opening. */
export function internationalQuote(S, biz, dest) {
  if (!COUNTRY_IDS.includes(dest) || dest === (biz.country || S.country)) return null;
  if (S.year < (COUNTRY_FROM[dest] || 0)) return null;
  const base = eraSalary(getCountry(dest).annualSalaryTiers2026.mid / 12, dest, S.year);
  const convert = n => Math.round(convertCurrency(n, dest, S.country, S.year));
  const q = {
    country: dest,
    setup: convert(base * 24),
    rent: convert(base * .5),
    managerWage: convert(base * .7),
    staffWages: convert(base * 1.65),
    sales: convert(base * 10)
  };
  q.other = Math.round(q.sales * .08);
  q.total = q.setup + q.rent + q.managerWage;
  q.monthlyFixed = q.rent + q.managerWage + q.staffWages + q.other;
  /* A new market starts low: repeat trade near the floor, nobody knows
     the name. Modelled first-year takings at three tenths of full trade,
     goods at 45% of takings, before tax. An estimate, not a promise. */
  q.expectedSales = Math.round(q.sales * .3);
  q.modelledResult = Math.round(q.expectedSales * .55) - q.monthlyFixed;
  return q;
}

export function internationalReadiness(S, biz) {
  const reasons = [];
  if (!biz || biz.dead || biz.isBranch) reasons.push('Choose a live parent business.');
  else {
    if (biz.enterprise || biz.tech) reasons.push('This lifecycle grows through its capacity and market model; companies abroad are not built yet.');
    if ((biz.level || 1) < 3) reasons.push('Reach level 3.');
    if (!biz.manager) reasons.push('Hire a manager at headquarters.');
    if (consecutiveProfitableMonths(biz) < 6) reasons.push('Needs 6 profitable months in a row.');
    if (averageStaffSkill(biz) < 65) reasons.push('Needs average team skill 65.');
    const last = Math.max(0, ...(S.career.businesses || []).filter(b => b.parentBusinessId === biz.id && b.international).map(b => (b.foundedYear || 0) * 12 + (b.foundedMonth || 0)));
    if (last && S.year * 12 + S.month - last < 12) reasons.push('One new country a year. The last opening needs a year of management first.');
  }
  return { ok: !reasons.length, reasons };
}

export function openInternationalBusiness(S, biz, dest) {
  ensureExtendedState(S);
  const ready = internationalReadiness(S, biz);
  if (!ready.ok) return { ok: false, msg: ready.reasons.join(' ') };
  const q = internationalQuote(S, biz, dest);
  if (!q) return { ok: false, msg: 'Choose another supported country for this year.' };
  if ((S.career.businesses || []).some(b => b.parentBusinessId === biz.id && b.country === dest && !b.dead)) return { ok: false, msg: 'You already have a company there.' };
  if (S.money.cash < q.total) return { ok: false, msg: 'Not enough cash for setup, rent and the manager starting cost.' };
  const c = getCountry(dest);
  const b = normalizeBusiness(S, {
    id: nextId(S, 'biz'), typeId: biz.typeId, name: `${biz.name} · ${c.name}`, country: dest,
    figuresCurrency: S.country, city: c.cities[0], level: 1, monthlyRev: q.expectedSales, monthlyCost: q.other,
    capitalInvested: q.setup, totalCapitalIn: q.setup, staff: [], history: [], repeatRate: .3,
    mode: 'full_time', foundedYear: S.year, foundedMonth: S.month, isBranch: true,
    parentBusinessId: biz.id, branchType: 'subsidiary', international: true,
    ownerManaged: false, ownerHoursPerWeek: 0,
    manager: { name: `${c.name} Country Director`, skill: 65, wage: q.managerWage, loyalty: 60, policy: 'safe', hiredYear: S.year, hiredMonth: S.month, personId: nextId(S, 'mgr') },
    premises: { kind: 'rented', label: 'Local office', monthlyRentLocal: q.rent, conditionPct: 90, leaseMonthsLeft: 12, areaM2: 120 }
  });
  seedStartingStaff(S, b, 3);
  const ratio = convertCurrency(1, dest, S.country, S.year);
  for (const e of b.staff) e.wageLocal = Math.round(e.wageLocal * ratio);
  b.monthlyCost = q.other;
  b.remote = false;
  walletMove(S, -q.total, `Opened ${c.name} company owned by another company · ${biz.name}`, 'business');
  S.career.businesses.push(b);
  syncBusinessMirror(S);
  recordJournal(S, `Opened ${b.name}. Local team, director and office now settle in household currency. New-market demand starts low. Setup includes a model following the rules allowance, not verified legal approval.`, 'career');
  return { ok: true, msg: `${b.name} opened. Director, rent and wage bill recur monthly.`, biz: b, cost: q.total };
}

/* Weak19-A: the opening had no screen at all - the action existed, no
   button reached it. One panel in the growth area, every figure the
   charge and the monthly bill are made of, modelled figures labelled. */
export function renderInternational(S, biz) {
  if (!biz || biz.dead || biz.isBranch || biz.enterprise || biz.tech) return '';
  const ready = internationalReadiness(S, biz);
  const home = S.country;
  const rows = COUNTRY_IDS.filter(d => d !== (biz.country || S.country)).map(dest => {
    const q = internationalQuote(S, biz, dest);
    if (!q) return '';
    const c = getCountry(dest);
    return `<p>${esc(c.name)}: open for ${formatMoney(q.total, home)} (setup ${formatMoney(q.setup, home)}, first rent and director included). Monthly bill about ${formatMoney(q.monthlyFixed, home)}: rent ${formatMoney(q.rent, home)}, director ${formatMoney(q.managerWage, home)}, team about ${formatMoney(q.staffWages, home)}, other ${formatMoney(q.other, home)}. Modelled first-year takings ${formatMoney(q.expectedSales, home)} a month, modelled result ${formatMoney(q.modelledResult, home)} a month before tax. An estimate, not a promise.</p><button class="btn btn-sm" data-action="biz-international" data-biz="${esc(biz.id)}" data-dest="${dest}" ${ready.ok && S.money.cash >= q.total ? '' : 'disabled'}>Open in ${esc(c.name)}</button>`;
  }).join('');
  return `<details data-panel="international_${esc(biz.id)}"><summary>Company in another country · ${esc(growthStage(S, biz))}</summary>${ready.ok ? '' : `<div class="muted">${esc(ready.reasons.join(' '))}</div>`}${rows}<div class="muted">One new country a year. A new market starts low and can lose money while repeat trade builds.</div></details>`;
}
