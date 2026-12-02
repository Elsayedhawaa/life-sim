/* v493 — the construction company as a working contractor.
   A construction company is not a label on a venture row: it has a base it rents, staff it pays from its own
   account, crews drawn from that staff, gear per crew, a supplier that sets what materials cost on a site, and a
   company account that is separate from the player's own cash. A company with no base, no free crew or no gear
   refuses a project and names the one thing it is missing.

   Every price here comes from somewhere named:
   - wages are the country's own mid salary x the role factor (businessStaff.roleWageLocal), the same wage model the
     rest of the company payroll uses;
   - materials are a share of the sourced construction cost per sqm in the city the site is in
     (propertyMarket.constructionFor), not a flat number;
   - the share of a build that is materials (MATERIAL_SHARE) is an ASSUMPTION, labelled as one on screen, the way
     propertyDev labels its net-to-gross allowance;
   - supplier terms (price index, delivery reliability) are a GAME MODEL, not market quotes. They move the
     materials price around the sourced cost; they never replace it. */
import { nextId, walletMove, recordJournal } from '../core/schema.js';
import { formatMoney } from '../data/countries.js';
import { convertCurrency } from '../data/economy.js';
import { getMarket, constructionFor } from '../data/propertyMarket.js';
import { roleWageLocal, makeEmployee, severanceFor } from './businessStaff.js';
import { employeePerson } from './businessPeople.js';
import { equipmentQuote, ASSET_TYPES, ASSET_TIERS } from './companyEquipment.js';
import { operatingBase } from './companyOperatingContent.js';

/* The three roles a site runs on. Labels are the plain words a player uses, not job titles. */
export const SITE_ROLES = ['architect', 'technician', 'worker'];
export const SITE_ROLE_LABELS = {
  architect: 'Supervising engineer',
  technician: 'Site engineer',
  worker: 'Worker'
};

/* One crew: a site engineer and three workers. A supervising engineer covers two crews. */
export const CREW_SPEC = { technician: 1, worker: 3 };
export const CREWS_PER_SUPERVISOR = 2;

/* Gear a crew needs before it can work: one set of tools and one machine, both working. */
export const CREW_GEAR = { tools: 1, machine: 1 };

/* ASSUMPTION, not a measured figure: the share of a build's construction cost that is materials rather than
   labour, plant and overheads. It is the only place the allowance lives, and the site card prints it as an
   assumption. */
export const MATERIAL_SHARE = 0.55;

/* How many crews each premises level can hold. A home office holds none: a crew needs a yard to load from. */
export const BASE_CREWS = [0, 1, 2, 4];
const BASE_LABELS = ['Home office', 'Trade workshop', 'Contractor yard', 'Regional depot'];

/* Supplier terms. Price index moves the materials bill around the sourced construction cost; reliability is the
   chance a month's delivery arrives late, which holds the build up for that month. */
export const SUPPLIERS = [
  { id: 'merchant', label: "Builders' merchant", priceIndex: 1, reliabilityPct: 90, note: 'Priced at the city construction cost. Delivery on time nine months in ten.' },
  { id: 'bulk', label: 'Bulk materials yard', priceIndex: 0.92, reliabilityPct: 75, note: 'Eight per cent under the merchant. One delivery in four arrives a month late, and a late month is a month the build waits.' },
  { id: 'specialist', label: 'Specialist supplier', priceIndex: 1.12, reliabilityPct: 97, note: 'Twelve per cent over the merchant. Delivery nearly always on time.' }
];

export function supplierFor(id) {
  return SUPPLIERS.find(s => s.id === id) || SUPPLIERS[0];
}

/* Which companies belong on the Real Estate tab: a construction company, or a property company of any kind. */
export function isPropertyCompany(b) {
  if (!b) return false;
  const sector = b.enterprise?.sector || b.customProfile?.sector || '';
  if (sector === 'construction') return true;
  const id = String(b.typeId || '') + ' ' + String(sector);
  return /construction|real_estate|realestate/i.test(id);
}

/* Which companies carry crews and sites. A property brokerage is a property company but it does not build. */
export function isConstructionCompany(b) {
  return !!b && (b.enterprise?.sector === 'construction' || b.customProfile?.sector === 'construction');
}

export function companyBookCurrency(S, b) {
  return b?.figuresCurrency || b?.country || S?.country || null;
}

export function ensureConstruction(S, b) {
  if (!b) return null;
  if (!b.construction) {
    b.construction = {
      version: 1,
      treasury: { balance: 0, history: [], arrears: 0, arrearsMonths: 0, materialsPaid: 0, opened: null },
      crews: [],
      serial: 0,
      supplierId: 'merchant',
      lastMonth: null
    };
  }
  const c = b.construction;
  if (!c.treasury) c.treasury = { balance: 0, history: [], arrears: 0, arrearsMonths: 0, materialsPaid: 0, opened: null };
  if (!Array.isArray(c.crews)) c.crews = [];
  if (!c.supplierId) c.supplierId = 'merchant';
  c.serial = c.serial || 0;
  return c;
}

export function companyById(S, id) {
  return (S?.career?.businesses || []).find(b => b && b.id === id) || null;
}

export function propertyCompanies(S) {
  return (S?.career?.businesses || []).filter(b => b && !b.dead && isPropertyCompany(b));
}

/* The base the company works from, with the crew limit that comes with it. */
export function siteBase(b) {
  const level = Math.max(0, Math.min(3, Number(b?.enterprise?.office) || 0));
  return {
    level,
    label: b?.premises?.label || BASE_LABELS[level],
    rent: Math.max(0, Number(b?.premises?.monthlyRentLocal) || 0),
    crews: BASE_CREWS[level]
  };
}

/* Working gear on hand, counted the way a crew uses it: one tools lot and one machine per crew. */
export function gearCoverage(b) {
  const lots = (b?.equipment?.lots || []).filter(l => l && !l.failed && !l.repairDue);
  const count = type => lots.filter(l => l.type === type).reduce((n, l) => n + (Number(l.quantity) || 0), 0);
  const tools = count('tools');
  const machines = count('machine');
  return { tools, machines, crews: Math.min(tools, machines) };
}

export function crewMemberIds(crew) {
  if (!crew) return [];
  return [crew.engineerId, ...(crew.workerIds || [])].filter(Boolean);
}

export function assignedStaffIds(b) {
  const ids = new Set();
  for (const crew of b?.construction?.crews || []) for (const id of crewMemberIds(crew)) ids.add(id);
  return ids;
}

export function freeStaff(b, role) {
  const taken = assignedStaffIds(b);
  return (b?.staff || []).filter(e => e && e.role === role && !taken.has(e.id));
}

export function supervisorNeed(crewCount) {
  return Math.ceil(Math.max(0, crewCount) / CREWS_PER_SUPERVISOR);
}

export function staffCap(b) {
  return 2 + siteBase(b).crews * 5;
}

/* ---------------------------------------------------------------- account */

export function accountBalance(b) {
  return Math.round(Number(b?.construction?.treasury?.balance) || 0);
}

/* The company account and the player's cash are two books. Money crosses only when the player moves it. */
export function moveIntoCompany(S, b, amountLocal) {
  const c = ensureConstruction(S, b);
  const amount = Math.round(Number(amountLocal) || 0);
  if (!(amount > 0)) return { ok: false, msg: 'Enter an amount to move into the company.' };
  if ((Number(S.money.cash) || 0) < amount) return { ok: false, msg: 'Not enough cash to move that much into the company.' };
  const book = companyBookCurrency(S, b);
  const inBook = Math.round(convertCurrency(amount, S.country, book, S.year));
  walletMove(S, -amount, `${b.name}: money moved into the company`, 'business');
  c.treasury.balance = accountBalance(b) + inBook;
  c.treasury.opened = c.treasury.opened || { year: S.year, month: S.month };
  recordJournal(S, `Moved ${formatMoney(amount, S.country)} from your own cash into ${b.name}. The company account holds ${formatMoney(c.treasury.balance, book)}.`, 'money');
  return { ok: true, msg: `Moved ${formatMoney(amount, S.country)} into the company. The account holds ${formatMoney(c.treasury.balance, book)}.` };
}

export function moveOutOfCompany(S, b, amountLocal) {
  const c = ensureConstruction(S, b);
  const book = companyBookCurrency(S, b);
  const wanted = Math.round(Number(amountLocal) || 0);
  if (!(wanted > 0)) return { ok: false, msg: 'Enter an amount to take out.' };
  const inBook = Math.round(convertCurrency(wanted, S.country, book, S.year));
  if (inBook > accountBalance(b)) return { ok: false, msg: `The company account holds ${formatMoney(accountBalance(b), book)}, less than that.` };
  c.treasury.balance = accountBalance(b) - inBook;
  walletMove(S, wanted, `${b.name}: money taken out of the company`, 'business');
  recordJournal(S, `Took ${formatMoney(wanted, S.country)} out of ${b.name}. The company account holds ${formatMoney(c.treasury.balance, book)}.`, 'money');
  return { ok: true, msg: `Took ${formatMoney(wanted, S.country)} out. The account holds ${formatMoney(c.treasury.balance, book)}.` };
}

/* ---------------------------------------------------------------- staff */

/* Hiring and firing for a site: onboarding and severance come out of the company account, not the player's cash.
   The wage itself is the country's own mid salary x the role factor, the same figure the payroll charges. */
export function hireSiteStaff(S, b, role) {
  const c = ensureConstruction(S, b);
  if (!isConstructionCompany(b)) return { ok: false, msg: 'This company does not run a site.' };
  if (!SITE_ROLES.includes(role)) return { ok: false, msg: 'A site hires a supervising engineer, a site engineer or a worker.' };
  if ((b.staff || []).length >= staffCap(b)) {
    return { ok: false, msg: `${b.name} has ${(b.staff || []).length} staff, the most this base can hold. Rent a bigger base or let someone go.` };
  }
  const book = companyBookCurrency(S, b);
  const wage = Math.round(convertCurrency(roleWageLocal(S, role, b.country || S.country), b.country || S.country, book, S.year));
  const onboarding = wage;
  if (accountBalance(b) < onboarding) {
    return { ok: false, msg: `The company account holds ${formatMoney(accountBalance(b), book)}. Onboarding one month's wage (${formatMoney(onboarding, book)}) comes out of the company, so move money in first.` };
  }
  const emp = makeEmployee(S, b, role);
  emp.wageLocal = wage;
  emp.hiredYear = S.year;
  emp.hiredMonth = S.month;
  emp.hoursPerWeek = 40;
  b.staff = b.staff || [];
  b.staff.push(emp);
  b.employees = b.staff.length;
  c.treasury.balance = accountBalance(b) - onboarding;
  try { employeePerson(S, b, emp); } catch (_) {}
  recordJournal(S, `Hired ${emp.name} as a ${SITE_ROLE_LABELS[role].toLowerCase()} at ${b.name}, ${formatMoney(wage, book)} a month on the company payroll.`, 'career');
  return { ok: true, msg: `Hired ${emp.name} as a ${SITE_ROLE_LABELS[role].toLowerCase()}, ${formatMoney(wage, book)} a month. Onboarding came out of the company account.` };
}

export function fireSiteStaff(S, b, staffId) {
  const c = ensureConstruction(S, b);
  const staff = b?.staff || [];
  const idx = staff.findIndex(e => e && e.id === staffId);
  if (idx < 0) return { ok: false, msg: 'That person no longer works here.' };
  const emp = staff[idx];
  const book = companyBookCurrency(S, b);
  const sev = severanceFor(S, b, emp);
  const charge = Math.round(convertCurrency(sev.amount, b.country || S.country, book, S.year));
  if (accountBalance(b) < charge) {
    return { ok: false, msg: `Severance for ${emp.name} is ${formatMoney(charge, book)} (${sev.months} month${sev.months === 1 ? '' : 's'} under ${b.country || S.country} law) and the company account holds ${formatMoney(accountBalance(b), book)}.` };
  }
  staff.splice(idx, 1);
  b.employees = staff.length;
  c.treasury.balance = accountBalance(b) - charge;
  for (const crew of c.crews) {
    if (crew.engineerId === staffId) crew.engineerId = null;
    if (Array.isArray(crew.workerIds)) crew.workerIds = crew.workerIds.filter(id => id !== staffId);
    if (!crew.engineerId || !crew.workerIds.length) crew.incomplete = true;
  }
  try { const p = employeePerson(S, b, emp); if (p) { p.career.employed = false; p.career.employer = null; p.career.monthlyIncomeLocal = 0; } } catch (_) {}
  recordJournal(S, `Let ${emp.name} go from ${b.name}. Severance ${formatMoney(charge, book)} came out of the company account.`, 'career');
  return { ok: true, msg: `Let ${emp.name} go. Severance ${formatMoney(charge, book)} came out of the company account.` };
}

/* ---------------------------------------------------------------- crews */

function hasStaff(b, role, need) {
  return freeStaff(b, role).length >= need;
}

/* Everything a new crew needs, in the order a player would fix it. Null means a crew can be formed. */
export function crewFormBlocker(S, b) {
  const c = ensureConstruction(S, b);
  const base = siteBase(b);
  if (base.crews === 0) {
    return { code: 'base', msg: `${b.name} works from a home office, which cannot hold a crew. Rent a trade workshop or bigger under Site: a base is what a crew loads from.` };
  }
  if (c.crews.length >= base.crews) {
    return { code: 'capacity', msg: `${base.label} holds ${base.crews} crew${base.crews === 1 ? '' : 's'} and ${b.name} already has ${c.crews.length}. Rent a bigger base to run more sites at once.` };
  }
  const architects = (b.staff || []).filter(e => e && e.role === 'architect').length;
  if (architects < supervisorNeed(c.crews.length + 1)) {
    return { code: 'supervisor', msg: `A supervising engineer covers ${CREWS_PER_SUPERVISOR} crews. ${c.crews.length + 1} crews need ${supervisorNeed(c.crews.length + 1)} and ${b.name} has ${architects}. Hire a supervising engineer.` };
  }
  for (const [role, need] of Object.entries(CREW_SPEC)) {
    const have = freeStaff(b, role).length;
    if (have < need) {
      return { code: 'staff', msg: `A crew is ${CREW_SPEC.technician} site engineer and ${CREW_SPEC.worker} workers. ${b.name} has ${have} free ${SITE_ROLE_LABELS[role].toLowerCase()}${have === 1 ? '' : 's'} and needs ${need}. Hire more, or release a crew that is on a site.` };
    }
  }
  const gear = gearCoverage(b);
  if (gear.crews < c.crews.length + 1) {
    return { code: 'gear', msg: `Each crew needs a working set of tools and a machine. ${b.name} has ${gear.tools} tools and ${gear.machines} machines, enough for ${gear.crews}. Buy or lease the missing gear under Site.` };
  }
  return null;
}

export function formCrew(S, b) {
  const c = ensureConstruction(S, b);
  const blocker = crewFormBlocker(S, b);
  if (blocker) return { ok: false, code: blocker.code, msg: blocker.msg };
  const engineer = freeStaff(b, 'technician')[0];
  const workers = freeStaff(b, 'worker').slice(0, CREW_SPEC.worker);
  c.serial += 1;
  const crew = {
    id: nextId(S, 'crew'),
    number: c.serial,
    name: 'Crew ' + c.serial,
    engineerId: engineer.id,
    workerIds: workers.map(w => w.id),
    formedYear: S.year,
    formedMonth: S.month,
    projectId: null
  };
  c.crews.push(crew);
  recordJournal(S, `${b.name}: ${crew.name} formed, ${engineer.name} with ${workers.map(w => w.name).join(' and ')}.`, 'career');
  return { ok: true, msg: `${crew.name} formed: ${engineer.name} with ${workers.length} workers. It has no site yet.`, crew };
}

export function disbandCrew(S, b, crewId) {
  const c = ensureConstruction(S, b);
  const idx = c.crews.findIndex(x => x.id === crewId);
  if (idx < 0) return { ok: false, msg: 'No such crew.' };
  const crew = c.crews[idx];
  if (crew.projectId) return { ok: false, msg: `${crew.name} is on a site. Take it off the project first, or the build stops.` };
  c.crews.splice(idx, 1);
  return { ok: true, msg: `${crew.name} broken up. Its people are free for another crew.` };
}

export function crewOnProject(b, projectId) {
  const c = b?.construction;
  return (c?.crews || []).find(x => x.projectId === projectId) || null;
}


/* --------------------------------------------------------------- gear */

/* Site gear is bought or leased out of the company account, at the same equipment prices the rest of the game
   charges: tools and a machine are what a crew needs to work. */
export function siteGearQuote(S, b, type, tier, lease) {
  if (!ASSET_TYPES[type] || !ASSET_TIERS[tier]) return null;
  return equipmentQuote(operatingBase(S, b), type, tier, 1, lease);
}

export function buySiteGear(S, b, type, tier, lease) {
  const c = ensureConstruction(S, b);
  if (!['tools', 'machine'].includes(type)) return { ok: false, msg: 'A crew needs tools and a machine.' };
  const q = siteGearQuote(S, b, type, tier, lease);
  if (!q) return { ok: false, msg: 'Choose one of the listed grades.' };
  const book = companyBookCurrency(S, b);
  const upFront = Math.round(Number(q.cost) || 0);
  const firstMonth = Math.round(Number(q.monthly) || 0);
  if (accountBalance(b) < upFront + firstMonth) {
    return { ok: false, msg: `${lease ? 'The first lease month' : 'The purchase'} costs ${formatMoney(upFront + firstMonth, book)} and the company account holds ${formatMoney(accountBalance(b), book)}. Move money in first.` };
  }
  const now = S.year * 12 + S.month;
  b.equipment = b.equipment || { version: 1, lastMonth: now, serial: 0, lots: [] };
  b.equipment.serial = (Number(b.equipment.serial) || 0) + 1;
  const lot = {
    ...q,
    id: 'asset_' + b.equipment.serial,
    bookValue: q.leased ? 0 : q.cost,
    age: 0,
    bought: now,
    ...(q.leased ? { leaseStart: now, leaseEnd: now + 12, leaseTerm: 12 } : {})
  };
  b.equipment.lots.push(lot);
  c.treasury.balance = accountBalance(b) - (upFront + firstMonth);
  recordJournal(S, `${b.name}: ${ASSET_TYPES[type].name} ${lease ? 'leased' : 'bought'} for the site, ${formatMoney(upFront + firstMonth, book)} from the company account.`, 'career');
  return { ok: true, msg: `${ASSET_TYPES[type].name} ${lease ? 'leased at ' + formatMoney(firstMonth, book) + ' a month' : 'bought for ' + formatMoney(upFront, book)}. Paid from the company account.` };
}


/* Service for a broken lot, paid from the company account. The lot is offline until the next month, the same
   one-month repair the equipment ledger uses everywhere. */
export function repairSiteGear(S, b, lotId) {
  const c = ensureConstruction(S, b);
  const lot = (b.equipment?.lots || []).find(l => l.id === lotId);
  if (!lot) return { ok: false, msg: 'No such lot.' };
  if (lot.repairDue || lot.replacement) return { ok: false, msg: 'Work on this lot is already booked.' };
  if (lot.leased) return { ok: false, msg: 'Leased gear is repaired by the provider next month; the rent carries on.' };
  if (!lot.failed && (Number(lot.condition) || 0) >= 85) return { ok: false, msg: 'This lot does not need service.' };
  const book = companyBookCurrency(S, b);
  const q = siteGearQuote(S, b, lot.type, lot.tier === 'legacy' ? 'standard' : lot.tier, false);
  const cost = Math.max(1, Math.round((q?.cost || 0) * 0.15));
  if (accountBalance(b) < cost) return { ok: false, msg: `Service costs ${formatMoney(cost, book)} and the company account holds ${formatMoney(accountBalance(b), book)}.` };
  const now = S.year * 12 + S.month;
  c.treasury.balance = accountBalance(b) - cost;
  lot.failed = true;
  lot.repairDue = now + 1;
  lot.repairPaid = cost;
  return { ok: true, msg: `Service paid for ${formatMoney(cost, book)}. The lot is offline this month and back next month.` };
}

/* ------------------------------------------------------------ suppliers */

export function setSupplier(S, b, supplierId) {
  const c = ensureConstruction(S, b);
  const s = SUPPLIERS.find(x => x.id === supplierId);
  if (!s) return { ok: false, msg: 'Choose one of the listed suppliers.' };
  c.supplierId = s.id;
  return { ok: true, msg: `${b.name} buys materials from ${s.label} from now on.` };
}

/* What materials cost on a site, from the city's sourced construction cost. */
export function materialsForProject(S, project, supplierId) {
  const market = getMarket(project.country, project.era, project.cityId || project.city);
  const perSqm = constructionFor(market)?.perSqm || null;
  if (!perSqm) return null;
  const sup = supplierFor(supplierId);
  const total = Math.round(perSqm * (Number(project.buildArea) || 0) * MATERIAL_SHARE * sup.priceIndex);
  const months = Math.max(1, Number(project.totalMonths) || 1);
  return {
    perSqm,
    share: MATERIAL_SHARE,
    supplierId: sup.id,
    supplierLabel: sup.label,
    priceIndex: sup.priceIndex,
    total,
    perMonth: Math.ceil(total / months),
    currency: market.currency
  };
}

/* A late delivery: a hash of the project and the month, so the same site behaves the same way every run. */
export function deliveryLate(project, supplierId, monthIndex) {
  const sup = supplierFor(supplierId);
  const lateChance = Math.max(0, Math.min(100, 100 - sup.reliabilityPct)) / 100;
  if (lateChance <= 0) return false;
  const key = String(project.id) + ':' + String(monthIndex) + ':' + sup.id;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return (h % 10000) / 10000 < lateChance;
}

/* --------------------------------------------------------------- projects */

/* Can this company take this plot? Names the one thing missing. */
export function projectBlocker(S, b, plot) {
  if (!b || b.dead) return { code: 'company', msg: 'Choose one of your construction companies.' };
  if (!isConstructionCompany(b)) return { code: 'company', msg: `${b.name} is not a construction company, so it cannot build.` };
  if ((b.country || S.country) !== plot.country) return { code: 'country', msg: `${b.name} is registered in ${b.country || S.country} and this plot is in ${plot.country}. One company builds in its own country.` };
  const c = ensureConstruction(S, b);
  const base = siteBase(b);
  if (base.crews === 0) return { code: 'base', msg: `${b.name} has no site base. A home office cannot hold a crew: rent a trade workshop or bigger under Site first.` };
  const free = (c.crews || []).filter(x => !x.projectId && !x.incomplete);
  if (!free.length) {
    return { code: 'crew', msg: `${b.name} has no free crew. ${c.crews.length} of ${base.crews} crews are on sites: a company with ${c.crews.length} crew${c.crews.length === 1 ? '' : 's'} cannot run ${c.crews.length + 1} projects.` };
  }
  const gear = gearCoverage(b);
  if (gear.crews < (c.crews.filter(x => x.projectId).length + 1)) {
    return { code: 'gear', msg: `The crews on site need a working set of tools and a machine each. ${b.name} has ${gear.tools} tools and ${gear.machines} machines. Buy or lease the missing gear under Site.` };
  }
  const market = getMarket(plot.country, plot.era, plot.cityId || plot.city);
  const perSqm = constructionFor(market)?.perSqm || null;
  if (!perSqm) return { code: 'price', msg: 'No sourced construction cost for this city, so a company cannot price materials here.' };
  const quote = materialsForProject(S, { country: plot.country, era: plot.era, cityId: plot.cityId, city: plot.city, buildArea: plot.sizeSqm * plot.floors, totalMonths: 6 + plot.floors }, c.supplierId);
  if (accountBalance(b) < (quote?.perMonth || 0)) {
    return { code: 'account', msg: `The first month of materials on this site is ${formatMoney(quote.perMonth, companyBookCurrency(S, b))} and ${b.name} holds ${formatMoney(accountBalance(b), companyBookCurrency(S, b))}. Move money into the company, or take the project with a contractor instead.` };
  }
  return null;
}

/* One month of a company-run build: the developer's instalment lands in the company account, then the company pays
   that month's materials out of it. A short account stops the build with the reason and the amount. */
export function payContractMonth(S, project, amount) {
  const b = companyById(S, project.companyId);
  if (!b || b.dead) return { ok: false, reason: 'company', msg: 'The company that took this project is gone.' };
  const c = ensureConstruction(S, b);
  const book = companyBookCurrency(S, b);
  const crew = crewOnProject(b, project.id);
  if (!crew || crew.incomplete) {
    return { ok: false, reason: 'crew', msg: `No crew is on site. ${b.name} stopped work: put a crew on this project before the next month.` };
  }
  const supId = project.supplierId || c.supplierId;
  const mats = project.materials || materialsForProject(S, project, supId);
  if (!mats) return { ok: false, reason: 'price', msg: 'No sourced construction cost for this city, so materials cannot be priced.' };
  /* a late delivery holds the site up for the month and nothing moves: no instalment, no materials bill */
  if (deliveryLate(project, mats.supplierId, S.year * 12 + S.month)) {
    return { ok: false, reason: 'delivery', msg: `${mats.supplierLabel} delivered late, so the site waits this month. No instalment was taken and no materials were charged.` };
  }
  /* the site and the company are in the same country (projectBlocker refuses otherwise), so the city's materials
     figure is already in the company's own money: no currency conversion here */
  const due = Math.round(Number(mats.perMonth) || 0);
  const incoming = Math.round(Number(amount) || 0);
  if (accountBalance(b) + incoming < due) {
    const shortfall = due - (accountBalance(b) + incoming);
    return { ok: false, reason: 'materials', msg: `${b.name} cannot pay ${formatMoney(due, book)} for this month's materials: the account holds ${formatMoney(accountBalance(b), book)} and this month's instalment is ${formatMoney(incoming, book)}, ${formatMoney(shortfall, book)} short. Move money in, or switch to a cheaper supplier.`, shortfall };
  }
  c.treasury.balance = accountBalance(b) + incoming - due;
  c.treasury.materialsPaid = Math.round((Number(c.treasury.materialsPaid) || 0) + due);
  return { ok: true, banked: incoming, materials: due, supplier: mats.supplierLabel };
}

/* A build finished: the crew comes off the site and is free again. */
export function releaseProjectCrew(S, b, projectId) {
  const c = ensureConstruction(S, b);
  for (const crew of c.crews) if (crew.projectId === projectId) crew.projectId = null;
}

/* The month's trading settles into the company account, not the player's cash. A month the account cannot cover is
   arrears the card states in words, and the team feels it. */
export function settleCompanyAccountMonth(S, b, pl) {
  const c = ensureConstruction(S, b);
  const t = c.treasury;
  /* the investor's share of a positive month leaves the company account; it is not the founder's money */
  const net = Math.round((Number(pl?.net) || 0) - (Number(pl?.investorDistribution) || 0));
  t.balance = Math.round((Number(t.balance) || 0) + net);
  let arrears = 0;
  if (t.balance < 0) {
    arrears = -t.balance;
    t.balance = 0;
    t.arrears = Math.round((Number(t.arrears) || 0) + arrears);
    t.arrearsMonths = (Number(t.arrearsMonths) || 0) + 1;
    for (const e of b.staff || []) e.morale = Math.max(5, (Number(e.morale) || 50) - 5);
    recordJournal(S, `${b.name}: the company account could not cover ${formatMoney(arrears, companyBookCurrency(S, b))} this month. Wages and bills went unpaid and the team felt it. Move money into the company or cut costs.`, 'money');
  } else {
    t.arrearsMonths = 0;
  }
  t.history = [{ year: S.year, month: S.month, net, balance: t.balance, arrears }].concat(t.history || []).slice(0, 24);
  t.lastMonth = S.year * 12 + S.month;
  return { net, arrears, balance: t.balance };
}
