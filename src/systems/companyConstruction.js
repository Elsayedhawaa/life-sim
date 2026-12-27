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
import { formatMoney, missingCountry, aboutMoney } from '../data/countries.js';
import { convertCurrency } from '../data/economy.js';
import { getMarket, constructionFor } from '../data/propertyMarket.js';
import { roleWageLocal, makeEmployee, severanceFor } from './businessStaff.js';
import { pickFirstName, pickFamilyName } from '../data/names.js';
import { employeePerson } from './businessPeople.js';
import { equipmentQuote, ASSET_TYPES, ASSET_TIERS, gearBookNow } from './companyEquipment.js';
import { companyBuildDueNextMonth } from './propertyDev.js';
import { lastSettledNet } from './settledMonths.js'; /* v624 - one runway definition, shared with businessRunway */
import { businessValueParts } from '../data/businessValuation.js'; /* v624 - one valuation owner */
import { operatingBase } from './companyOperatingContent.js';
import { businessLoanTerms, takeBusinessLoan } from './businessLoans.js';
import { eraDepositRates, wageFactor } from '../data/economy.js';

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

/* Plain names for the gear a site runs on. */
export const ASSET_TYPE_LABELS = { tools: 'Tools', machine: 'Machine', desk: 'Desk', computer: 'Computer', fitout: 'Fit-out' };

/* Gear a crew needs before it can work: one set of tools and one machine, both working. */
export const CREW_GEAR = { tools: 1, machine: 1 };

/* ASSUMPTION, not a measured figure: the share of a build's construction cost that is materials rather than
   labour, plant and overheads. It is the only place the allowance lives, and the site card prints it as an
   assumption. */
export const MATERIAL_SHARE = 0.55;

/* How many crews each premises level can hold. A home office holds none: a crew needs a yard to load from. */
/* v624 - the opening rung holds one crew: a company that opens unable to put a crew on site is a broken start, not a
   hard one. Rung 0 is kept as it was so an older save that reads at rung 0 keeps its meaning, but no construction
   company opens there: a builder opens in the yard it rents, which is rung 1. */
export const BASE_CREWS = [1, 1, 2, 4];
/* v562 - A BASE IS A UNIT, NOT A HOUSE. The first rung was a home office, and home is not an address a business trades
   from. The rungs now read as sizes in plain words, the same words the premises desk uses: Small unit, Medium unit,
   Large unit, Very large unit. The crew allowance per rung is unchanged. */
export const BASE_LABELS = ['Small unit', 'Medium unit', 'Large unit', 'Very large unit'];
/* the names older saves carry, so a base already built at one of those rungs keeps its level and its crews */
export const LEGACY_BASE_LABELS = ['Home office', 'Trade workshop', 'Contractor yard', 'Regional depot'];
/* v624 - ONLY A WORD THAT NO LONGER MEANS ANYTHING IS REWRITTEN. A legacy label still tells the loader which rung the base
   is, which is all the loader needs; renaming it also overwrote what the player saved. "Regional depot" and "Contractor
   yard" are good English and describe a real unit, so they stay. "Home office" is the one word v562 made false: home is not
   an address a business trades from, so that label (and an empty one) is brought up to the current words. */
export const RENAMED_LEGACY_LABELS = ['Home office'];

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
  /* v624 - A BUILDER OPENS IN ITS YARD. The company rents a workshop unit (the "Small yard" family), and that yard is
     the second rung of the base ladder: one crew on site, which is what v581 says the opening unit runs. Before this the
     company was recorded at rung 0 while it paid for a yard, so it opened unable to put a crew on site and its staff cap
     was 2 against a six-person roster. The rung follows the unit it actually rents, and only while the record has none. */
  if (b.enterprise && !Number(b.enterprise.office) && /yard|workshop/i.test(String(b.premises?.unitId || '') + ' ' + String(b.premises?.label || ''))) b.enterprise.office = 1;
  /* Weak19-E old-save shape: a construction record that is not an object (or a treasury/crew list of the wrong shape) crashed the companies tab and the settled month; repair it to the empty record here, where every reader already comes. */
  if (!b.construction || typeof b.construction !== 'object' || Array.isArray(b.construction)) {
    b.construction = {
      version: 1,
      treasury: { balance: 0, history: [], arrears: 0, arrearsMonths: 0, materialsPaid: 0, opened: null, paidIn: 0, takenOut: 0 },
      crews: [],
      serial: 0,
      supplierId: 'merchant',
      reputation: 35,
      tenders: [],
      jobs: [],
      log: [],
      tenderMonth: null,
      lastMonth: null
    };
  }
  const c = b.construction;
  if (!c.treasury || typeof c.treasury !== 'object' || Array.isArray(c.treasury)) c.treasury = { balance: 0, history: [], arrears: 0, arrearsMonths: 0, materialsPaid: 0, opened: null };
  if (!Array.isArray(c.crews)) c.crews = [];
  if (!Array.isArray(c.tenders)) c.tenders = [];
  if (!Array.isArray(c.jobs)) c.jobs = [];
  if (!Array.isArray(c.log)) c.log = [];
  if (!Array.isArray(c.treasury.history)) c.treasury.history = [];
  /* Older saves have people and crews on the books with nothing written about them.
     Give them the one true line we know (they joined, and this crew was formed) rather than inventing a career. */
  for (const e of (b.staff || [])) {
    if (!Array.isArray(e.history) || !e.history.length) {
      e.history = [{ year: S.year, month: S.month, text: `Joined ${b.name} as ${(SITE_ROLE_LABELS[e.role] || e.role).toLowerCase()}.` }];
    }
  }
  for (const crew of (c.crews || [])) {
    if (!Array.isArray(crew.history)) crew.history = [];
    if (/^Crew \d+$/.test(String(crew.name || ''))) {
      const eng = (b.staff || []).find(e => e.id === crew.engineerId);
      if (eng && eng.name) crew.name = `${String(eng.name).split(' ')[0]}'s crew`;
    }
  }
  if (!Array.isArray(c.crews)) c.crews = [];
  if (!c.supplierId) c.supplierId = 'merchant';
  if (typeof c.reputation !== 'number') c.reputation = 35;
  if (!Array.isArray(c.tenders)) c.tenders = [];
  if (!Array.isArray(c.jobs)) c.jobs = [];
  if (!Array.isArray(c.log)) c.log = [];
  c.serial = c.serial || 0;
  return c;
}

export function companyById(S, id) {
  return (S?.career?.businesses || []).find(b => b && b.id === id) || null;
}

export function propertyCompanies(S) {
  return (S?.career?.businesses || []).filter(b => b && !b.dead && isPropertyCompany(b));
}

/* v498 THE LABEL AND THE ALLOWANCE AGREE ON LOAD. An old save can hold premises.label "Contractor yard" with
   enterprise.office still 1, and then the card names a yard while the company is allowed one crew. The base is read
   through this one function everywhere, so it reconciles the two the first time the company is read: the level is the
   higher of the two, because a player who paid for the bigger space is never quietly downgraded, and the label is then
   written back from the level so the words and the allowance can never disagree again. */
export function siteBase(b) {
  let level = Math.max(0, Math.min(3, Number(b?.enterprise?.office) || 0));
  const storedLabel = String(b?.premises?.label || '').trim().toLowerCase();
  const named = BASE_LABELS.findIndex(l => storedLabel === l.toLowerCase());
  const legacy = LEGACY_BASE_LABELS.findIndex(l => storedLabel === l.toLowerCase());
  /* a base named with an old word keeps the rung that word meant, and the card then names it in the new words */
  const namedLevel = named >= 0 ? named : legacy;
  if (namedLevel > level) level = namedLevel;
  if (b && b.enterprise && Number(b.enterprise.office) !== level) b.enterprise.office = level;
  /* v624 - THE UNIT KEEPS ITS OWN NAME. A unit rented as "Small yard" is not renamed into the rung's words: only a
     label written by an older build (a legacy word) or an empty one is brought up to the current words. The rung
     decides the crew allowance; it does not rename the place the player rented. */
  const legacyWord = legacy >= 0 ? String(LEGACY_BASE_LABELS[legacy]).toLowerCase() : '';
  const labelIsFalse = !b?.premises?.label || RENAMED_LEGACY_LABELS.some(l => l.toLowerCase() === legacyWord);
  if (b && b.premises && labelIsFalse) b.premises.label = BASE_LABELS[level];
  return {
    level,
    label: String(b?.premises?.label || BASE_LABELS[level]),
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
  /* unpaid wages and bills are a debt of the company: money coming in pays that down first, and only the rest
     reaches the account. Otherwise a player could pour cash in against arrears that never shrink. */
  const owed = Math.round(Number(c.treasury.arrears) || 0);
  c.treasury.paidIn = Math.round((Number(c.treasury.paidIn) || 0) + inBook);
  const paid = Math.min(owed, inBook);
  if (paid > 0) {
    c.treasury.arrears = Math.max(0, owed - paid);
    if (c.treasury.arrears === 0) c.treasury.arrearsMonths = 0;
    logLine(S, b, `${formatMoney(paid, book)} cleared the unpaid wages and bills${c.treasury.arrears > 0 ? `; ${formatMoney(c.treasury.arrears, book)} is still owed` : ''}.`);
  }
  c.treasury.balance = accountBalance(b) + (inBook - paid);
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
  c.treasury.takenOut = Math.round((Number(c.treasury.takenOut) || 0) + inBook);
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
    return { ok: false, msg: `The company account holds ${formatMoney(accountBalance(b), book)}. The starting cost, one month's wage (${formatMoney(onboarding, book)}), comes out of the company, so move money in first.` };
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
  staffHistory(S, b, emp.id, `Hired as ${SITE_ROLE_LABELS[role].toLowerCase()} at ${formatMoney(wage, book)} a month.`);
  logLine(S, b, `${emp.name} joined as a ${SITE_ROLE_LABELS[role].toLowerCase()}, ${formatMoney(wage, book)} a month.`);
  recordJournal(S, `Hired ${emp.name} as a ${SITE_ROLE_LABELS[role].toLowerCase()} at ${b.name}, ${formatMoney(wage, book)} a month on the company wage bill.`, 'career');
  return { ok: true, msg: `Hired ${emp.name} as a ${SITE_ROLE_LABELS[role].toLowerCase()}, ${formatMoney(wage, book)} a month. The starting cost came out of the company account.` };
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
    return { ok: false, msg: `Leaving pay for ${emp.name} is ${formatMoney(charge, book)} (${sev.months} month${sev.months === 1 ? '' : 's'} under ${b.country || S.country} law) and the company account holds ${formatMoney(accountBalance(b), book)}.` };
  }
  staff.splice(idx, 1);
  b.employees = staff.length;
  c.treasury.balance = accountBalance(b) - charge;
  for (const crew of c.crews) {
    if (crew.engineerId === staffId) crew.engineerId = null;
    if (Array.isArray(crew.workerIds)) crew.workerIds = crew.workerIds.filter(id => id !== staffId);
    if (!crew.engineerId || !crew.workerIds.length) crew.incomplete = true;
  }
  try { const p = employeePerson(S, b, emp); if (p) { p.career.employed = false; p.career.employer = null; p.career.monthlyIncomeNative = 0; } } catch (_) {}
  staffHistory(S, b, emp.id, `Let go. Leaving pay ${formatMoney(charge, book)}.`);
  logLine(S, b, `${emp.name} was let go. Leaving pay ${formatMoney(charge, book)} came out of the account.`);
  recordJournal(S, `Let ${emp.name} go from ${b.name}. Leaving pay ${formatMoney(charge, book)} came out of the company account.`, 'career');
  return { ok: true, msg: `Let ${emp.name} go. Leaving pay ${formatMoney(charge, book)} came out of the company account.` };
}

/* ---------------------------------------------------------------- crews */

function hasStaff(b, role, need) {
  return freeStaff(b, role).length >= need;
}

/* Everything a new crew needs, in the order a player would fix it. Null means a crew can be formed. */
/* v498 SPACE LIMITS SITES, NOT EXISTENCE. The base used to be a gate on forming a crew, so a home-office company was
   told it could not have one at all and a company whose base was full was told the same. Space is now what stops
   another crew going ON SITE at once (siteCapacityBlocker), never what stops a crew existing: people can be hired and
   formed into a crew at any base, and the base decides how many of those crews can be on sites in the same month. */
export function siteCapacityBlocker(S, b) {
  const c = ensureConstruction(S, b);
  const base = siteBase(b);
  const onSite = (c.crews || []).filter(x => x.projectId).length;
  if (onSite < base.crews) return null;
  return {
    code: 'capacity',
    msg: `${base.label} runs ${base.crews} crew${base.crews === 1 ? '' : 's'} on site at a time and ${onSite} ${onSite === 1 ? 'is' : 'are'} on site. Rent a bigger base to run more at once.`
  };
}

export function crewFormBlocker(S, b) {
  const c = ensureConstruction(S, b);
  const base = siteBase(b);
  const architects = (b.staff || []).filter(e => e && e.role === 'architect').length;
  if (architects < supervisorNeed(c.crews.length + 1)) {
    return { code: 'supervisor', msg: `A supervising engineer covers ${CREWS_PER_SUPERVISOR} crews. ${c.crews.length + 1} crew${c.crews.length + 1 === 1 ? '' : 's'} need${c.crews.length + 1 === 1 ? 's' : ''} ${supervisorNeed(c.crews.length + 1)} and ${b.name} has ${architects}. Hire a supervising engineer.` };
  }
  for (const [role, need] of Object.entries(CREW_SPEC)) {
    const have = freeStaff(b, role).length;
    if (have < need) {
      return { code: 'staff', msg: `A crew is ${CREW_SPEC.technician} site engineer and ${CREW_SPEC.worker} workers. ${b.name} has ${have} free ${SITE_ROLE_LABELS[role].toLowerCase()}${have === 1 ? '' : 's'} and needs ${need}. Hire more, or release a crew that is on a site.` };
    }
  }
  const gear = gearCoverage(b);
  if (gear.crews < c.crews.length + 1) {
    return { code: 'gear', msg: `Each crew needs a working set of tools and a machine. ${b.name} has ${gear.tools} tool${gear.tools === 1 ? '' : 's'} and ${gear.machines} machine${gear.machines === 1 ? '' : 's'}, enough for ${gear.crews}. Buy or lease the missing gear under Site.` };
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
    name: `${String(engineer.name || '').split(' ')[0] || 'Crew ' + c.serial}'s crew`,
    engineerId: engineer.id,
    workerIds: workers.map(w => w.id),
    formedYear: S.year,
    formedMonth: S.month,
    projectId: null
  };
  c.crews.push(crew);
  staffHistory(S, b, engineer.id, `Put on ${crew.name} as its site engineer.`);
  for (const w of workers) staffHistory(S, b, w.id, `Put on ${crew.name}.`);
  logLine(S, b, `${crew.name} formed: ${engineer.name} with ${workers.map(w => w.name).join(', ')}.`);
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
    hours: 0,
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
  const capacity = siteCapacityBlocker(S, b);
  if (capacity) return capacity;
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
export function payContractMonth(S, project, amount, opts = {}) {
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
  /* v527 — A COMPANY-OWNED PLOT. The company is both the developer and the builder, so the instalment (and any finance
     interest due with it) leaves its own account and nothing comes in; the materials are part of that instalment and are
     not charged a second time. A short account stops the month in words, before anything moves. */
  if (opts.ownerPays) {
    const extra = Math.round(Number(opts.extra) || 0);
    const need = incoming + extra;
    if (accountBalance(b) < need) {
      return { ok: false, reason: 'account', shortfall: need - accountBalance(b), msg: `This month's instalment costs ${formatMoney(need, book)} and the ${b.name} account holds ${formatMoney(accountBalance(b), book)}. Move money in; nothing was taken and the build waits.` };
    }
    const nowO = S.year * 12 + S.month;
    c.treasury.balance = accountBalance(b) - need;
    c.treasury.materialsPaid = Math.round((Number(c.treasury.materialsPaid) || 0) + due);
    addMonthTotal(c.treasury, 'materialsThisMonth', nowO, due);
    /* v585 — the instalment is a real outflow from the account, so the month keeps its own running total and the
       statement prints it on a named line instead of leaving it as a gap between the statement and the Cash row. */
    addMonthTotal(c.treasury, 'buildThisMonth', nowO, need);
    c.log = [{ year: S.year, month: S.month, text: `Paid this month's build instalment of ${formatMoney(need, book)} from the company account (${formatMoney(due, book)} of it is materials from ${mats.supplierLabel}).` }].concat(c.log || []).slice(0, 40);
    return { ok: true, banked: 0, materials: due, supplier: mats.supplierLabel, paidFromAccount: need };
  }
  if (accountBalance(b) + incoming < due) {
    const shortfall = due - (accountBalance(b) + incoming);
    return { ok: false, reason: 'materials', msg: `${b.name} cannot pay ${formatMoney(due, book)} for this month's materials: the account holds ${formatMoney(accountBalance(b), book)} and this month's instalment is ${formatMoney(incoming, book)}, ${formatMoney(shortfall, book)} short. Move money in, or switch to a cheaper supplier.`, shortfall };
  }
  const now = S.year * 12 + S.month;
  c.treasury.balance = accountBalance(b) + incoming - due;
  c.treasury.materialsPaid = Math.round((Number(c.treasury.materialsPaid) || 0) + due);
  addMonthTotal(c.treasury, 'contractThisMonth', now, incoming);
  addMonthTotal(c.treasury, 'materialsThisMonth', now, due);
  return { ok: true, banked: incoming, materials: due, supplier: mats.supplierLabel };
}

/* A build finished: the crew comes off the site and is free again. */
export function releaseProjectCrew(S, b, projectId) {
  const c = ensureConstruction(S, b);
  for (const crew of c.crews) if (crew.projectId === projectId) crew.projectId = null;
}

/* ------------------------------------------------------- the month */

function hashOf(key) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < String(key).length; i++) { h ^= String(key).charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

function logLine(S, b, text) {
  const c = ensureConstruction(S, b);
  c.log = [{ year: S.year, month: S.month, text }].concat(c.log || []).slice(0, 40);
}

function staffHistory(S, b, employeeId, text) {
  const e = (b.staff || []).find(x => x && x.id === employeeId);
  if (!e) return;
  e.history = [{ year: S.year, month: S.month, text }].concat(e.history || []).slice(0, 10);
}

function addMonthTotal(t, key, monthKey, amount) {
  /* callers pass the running total's own name ('contractThisMonth'); its month stamp is 'contractMonth' */
  const mk = key.endsWith('ThisMonth') ? key.slice(0, -'ThisMonth'.length) + 'Month' : key + 'Month';
  if (t[mk] !== monthKey) { t[mk] = monthKey; t[key] = 0; }
  t[key] = Math.round((Number(t[key]) || 0) + (Number(amount) || 0));
}

/* The developer's money arriving on a site the company is building. */
export function creditCompanyContract(S, b, amount) {
  const c = ensureConstruction(S, b);
  const t = c.treasury;
  const now = S.year * 12 + S.month;
  t.balance = Math.round((Number(t.balance) || 0) + (Number(amount) || 0));
  addMonthTotal(t, 'contractThisMonth', now, amount);
  return c;
}

/* ------------------------------------------------------- tenders */

/* Work that is not the player's own plot: the sizes a contractor bids for. Each scope is priced off the city's
   sourced construction cost per sqm, so a tender is a real area times a real price. What a scope asks for is
   capacity, not standing: the crews it takes and the working gear those crews need. Reputation opens nothing; it
   only tilts the odds of winning, so a well-known company wins more of the bids it makes. */
export const TENDER_SCOPES = [
  { id: 'fitout', label: 'Shop fit-out', area: 180, months: 2, crews: 1 },
  { id: 'villa', label: 'Villa shell and finish', area: 320, months: 4, crews: 1 },
  { id: 'office', label: 'Office unit fit-out', area: 900, months: 5, crews: 2 },
  { id: 'block', label: 'Six-floor apartment block', area: 2400, months: 9, crews: 3 },
  { id: 'compound', label: 'Compound of twelve villas', area: 4200, months: 14, crews: 4 }
];

/* Crews a job takes. Tenders dealt to an older save carry no crews field, so the scope's own figure is the fallback. */
export function tenderCrews(tender) {
  const byScope = TENDER_SCOPES.find(sc => sc.id === tender?.scope);
  return Math.max(1, Number(tender?.crews) || Number(byScope?.crews) || 1);
}

export function reputationBand(rep) {
  const r = Math.max(0, Math.min(100, Number(rep) || 0));
  if (r >= 80) return 'Well known';
  if (r >= 62) return 'Established';
  if (r >= 45) return 'Known locally';
  if (r >= 25) return 'Small contractor';
  return 'New and unproven';
}

/* The month's board: every size of job is open to bid for. Deterministic: the same company in the same month sees
   the same work, so a save reloads to the same board. Nothing is held back by reputation; a job too big for the
   crews on the books states what it needs instead of hiding. */
export function rollTenders(S, b) {
  const c = ensureConstruction(S, b);
  const now = S.year * 12 + S.month;
  if (c.tenderMonth === now) return c.tenders;
  c.tenderMonth = now;
  const market = getMarket(b.country || S.country, S.year, S.city);
  const perSqm = constructionFor(market)?.perSqm || null;
  if (!perSqm) { c.tenders = []; return c.tenders; }
  c.tenders = TENDER_SCOPES.map(sc => {
    const seed = hashOf(String(b.id) + ':' + now + ':' + sc.id);
    const area = Math.round(sc.area * (0.85 + (seed % 30) / 100));
    return {
      id: 'tender_' + now + '_' + sc.id,
      scope: sc.id,
      label: sc.label,
      area,
      crews: sc.crews,
      months: sc.months,
      price: Math.round(perSqm * area),
      perSqm,
      opens: now,
      closes: now + 2
    };
  });
  return c.tenders;
}

/* What a bid is worth: the chance of winning depends on the crews the company can put on the job, how far under the
   asking price it bids, and a little on reputation. A low bid wins more often and can lose money. Reputation is the
   smallest term on purpose: it tilts a bid, it never decides whether the company may make one. */
export function bidOdds(S, b, tender, discount = 0) {
  const c = ensureConstruction(S, b);
  const crews = (c.crews || []).filter(x => !x.projectId).length;
  const rep = Number(c.reputation) || 0;
  /* a bigger job is harder to win: the floor area counts against the odds */
  const size = Math.min(0.12, (Number(tender.area) || 0) / 3000);
  /* Weak19-C: bidding under the asking price RAISES the chance, as the
     comment above and the tender card always said. The sign was minus,
     so 10% under showed a worse chance than asking and the cheapest
     bid was the one most likely to lose. Discount is clamped to the
     card's own range so no caller can bid a negative price. */
  const d = Math.max(0, Math.min(0.25, Number(discount) || 0));
  const chance = Math.max(0.05, Math.min(0.9, 0.22 + rep / 400 + crews * 0.06 - size + d * 2.5));
  return { chance, crews };
}

/* What one job asks for, in the player's own numbers: free crews, working gear for those crews. Null code means the
   company can bid. Reputation is not one of the requirements and never appears here. */
export function tenderRequirement(S, b, tender) {
  const c = ensureConstruction(S, b);
  const need = tenderCrews(tender);
  const free = (c.crews || []).filter(x => !x.projectId).length;
  const gear = gearCoverage(b).crews;
  const base = siteBase(b);
  const crews = `${need} free crew${need === 1 ? '' : 's'}`;
  if (free < need) {
    return {
      code: 'crews', met: false, need, free, gear,
      line: `Needs ${crews}; ${b.name} has ${free}${base.crews === 0 ? ' and works from a small unit, which holds none' : ''}. Hire people and form the crew under Site.`
    };
  }
  if (gear < need) {
    return {
      code: 'gear', met: false, need, free, gear,
      line: `Needs working gear for ${need} crew${need === 1 ? '' : 's'}; the yard covers ${gear}. Buy or lease the missing tools and machine under Site.`
    };
  }
  return { code: null, met: true, need, free, gear, line: `Needs ${crews}; ${b.name} has ${free}.` };
}

/* v584 - A CREW ON A PROJECT THAT IS NOT ON THE BOOKS IS A FREE CREW. His only crew was tied to a development unit that no
   longer exists, so every tender answered "no free crew" and the company booked nothing for months while it paid its wages
   and its rent. A crew whose project has gone is released here, by name, in the company's own log. */
export function reconcileCrews(S, b, c = null) {
  const cc = c || ensureConstruction(S, b);
  const live = new Set((cc.jobs || []).filter(j => j && !j.done).map(j => j.id));
  /* Weak19-C: a crew on the company's own development site is on a live
     project. It was missing here, so bidding for a tender freed that
     crew and put it on two sites at once; the build then stalled with
     "no crew on site" through no choice of the player's. */
  for (const pr of (S.propertyDev && S.propertyDev.projects) || []) {
    if (pr && !pr.done && !pr.abandoned && pr.companyId === b.id) live.add(pr.id);
  }
  const devLive = new Set((((S.propertyDev && S.propertyDev.units) || [])).filter(u => u && !u.sold).map(u => 'dev:' + u.id));
  let freed = 0;
  for (const crew of cc.crews || []) {
    if (!crew || !crew.projectId) continue;
    if (live.has(crew.projectId) || devLive.has(crew.projectId)) continue;
    const gone = crew.projectId;
    crew.projectId = null;
    freed += 1;
    logLine(S, b, `${crew.name} came off ${gone}: that project is no longer on the books, so the crew can bid again.`);
  }
  return freed;
}

export function bidTender(S, b, tenderId, discount = 0) {
  const c = ensureConstruction(S, b);
  reconcileCrews(S, b, c);
  const now = S.year * 12 + S.month;
  rollTenders(S, b);
  const tender = (c.tenders || []).find(t => t.id === tenderId);
  if (!tender) return { ok: false, msg: 'That tender is no longer open.' };
  if (now > tender.closes) return { ok: false, msg: 'The tender has closed.' };
  /* Weak19-C: one bid per tender. A won tender could be bid again and
     won again on the same deterministic roll, farming duplicate jobs;
     a lost tender could be re-bid at another discount until it won.
     A real tender takes one sealed bid, win or lose. */
  if (tender.taken || tender.bidPlaced) return { ok: false, msg: 'You already bid on that tender. One bid per tender; the next board comes next month.' };
  discount = Math.max(0, Math.min(0.25, Number(discount) || 0));
  const free = (c.crews || []).filter(x => !x.projectId);
  if (!free.length) return { ok: false, msg: `${b.name} has no free crew to put on the job, so it cannot bid.` };
  const requirement = tenderRequirement(S, b, tender);
  if (!requirement.met) return { ok: false, msg: requirement.line };
  const { chance } = bidOdds(S, b, tender, discount);
  const roll = (hashOf(String(b.id) + ':' + tender.id + ':' + Math.round(discount * 100)) % 10000) / 10000;
  const won = roll < chance;
  tender.bidPlaced = true;
  const price = Math.round(tender.price * (1 - discount));
  if (!won) {
    logLine(S, b, `Bid ${formatMoney(price, companyBookCurrency(S, b))} for the ${tender.label.toLowerCase()} and lost it. ${Math.round(chance * 100)}% chance at the time.`);
    return { ok: true, won: false, msg: `Lost the ${tender.label.toLowerCase()}. ${Math.round(chance * 100)}% chance at the time; the client went elsewhere.` };
  }
  const crew = free[0];
  const mats = materialsForProject(S, { country: b.country || S.country, era: S.year, cityId: S.city, city: S.city, buildArea: tender.area, totalMonths: tender.months }, c.supplierId);
  const job = {
    id: 'job_' + (c.serial + 1) + '_' + now,
    tenderId: tender.id,
    label: tender.label,
    area: tender.area,
    months: tender.months,
    monthsLeft: tender.months,
    price,
    perMonth: Math.ceil(price / tender.months),
    materialsPerMonth: mats ? Math.ceil(mats.total / tender.months) : 0,
    supplierId: c.supplierId,
    crewId: crew.id,
    started: now,
    problems: [],
    done: false
  };
  c.jobs.push(job);
  tender.taken = true;
  crew.projectId = job.id;
  c.reputation = Math.min(100, (Number(c.reputation) || 0) + 2);
  logLine(S, b, `Won the ${tender.label.toLowerCase()}, ${tender.area} m² at ${formatMoney(price, companyBookCurrency(S, b))}. ${crew.name} went on it.`);
  return { ok: true, won: true, msg: `Won it: ${tender.label.toLowerCase()}, ${formatMoney(price, companyBookCurrency(S, b))} over ${tender.months} months. ${crew.name} is on the job.`, job };
}

/* ------------------------------------------------------- the month's work */

const JOB_PROBLEMS = [
  { id: 'weather', text: 'Rain stopped work for a week', months: 1, cost: 0.02, rep: 0 },
  { id: 'inspection', text: 'A site inspection failed on finishing', months: 0, cost: 0.04, rep: -3 },
  { id: 'materials', text: 'A materials delivery came short', months: 1, cost: 0.01, rep: 0 }
];

/* Retention and the payment clock, both from the Egyptian public-works rule, both disclosed on the job card. */
export const RETENTION_RATE = 0.05;
export const PAYMENT_LAG_MONTHS = 2;
const LATE_PAY_PCT = 18;
export const CBE_LATE_RATE = 0.225;

/* Claims that have reached their due month land in the account, with financing cost for any month the client ran late. */
function settleClaims(S, b, job, now) {
  const c = ensureConstruction(S, b);
  const t = c.treasury;
  for (const claim of job.claims || []) {
    if (claim.paidMonth != null) continue;
    const due = claim.dueMonth + (claim.lateMonths || 0);
    if (now < due) continue;
    const fee = Math.round(claim.net * CBE_LATE_RATE / 12 * (claim.lateMonths || 0));
    t.balance = Math.round((Number(t.balance) || 0) + claim.net + fee);
    addMonthTotal(t, 'contractThisMonth', now, claim.net + fee);
    claim.paidMonth = now;
    claim.lateFee = fee;
    if (fee > 0) {
      logLine(S, b, `${job.label}: the client paid late, so ${formatMoney(fee, companyBookCurrency(S, b))} of financing cost came with the claim.`);
    }
  }
}

export function tickJobs(S, b) {
  const c = ensureConstruction(S, b);
  const now = S.year * 12 + S.month;
  const book = companyBookCurrency(S, b);
  const t = c.treasury;
  for (const job of c.jobs) {
    if (job.done) continue;
    settleClaims(S, b, job, now);
    /* Weak19-C: one month of work per job per month. A second tick in
       the same month raised a second claim and charged materials
       again for the same month on site. */
    if (job.lastTickMonth === now) continue;
    job.lastTickMonth = now;
    const crew = (c.crews || []).find(x => x.id === job.crewId);
    if (!crew || crew.incomplete) {
      job.stalled = 'No crew on the job.';
      continue;
    }
    /* v497 STAGED PAYMENTS. The client does not hand over the month's work when it is done. Each month on site is a
       progress claim: 5% of it is held back until handover (Egyptian public-works retention, Law 182 of 2018 and its
       Regulation art. 93), and the rest is due 60 days later (Law art. 45). The claim is a dated receivable, not a loss,
       so the job card shows what is claimed, what is held and when it is due. A client that pays late owes financing
       cost at the Central Bank rate, which is what Law art. 45 provides. */
    const incoming = job.monthsLeft <= 1 ? Math.max(0, job.price - (job.paid || 0)) : job.perMonth;
    job.paid = Math.round((Number(job.paid) || 0) + incoming);
    const retention = Math.round(incoming * RETENTION_RATE);
    job.claims = job.claims || [];
    job.retentionHeld = Math.round((Number(job.retentionHeld) || 0) + retention);
    job.claims.push({
      id: `${job.id}-c${now}`,
      monthKey: now,
      gross: Math.round(incoming),
      retention,
      net: Math.round(incoming) - retention,
      dueMonth: now + PAYMENT_LAG_MONTHS,
      lateMonths: (hashOf(String(job.id) + ':late:' + now) % 100) < LATE_PAY_PCT ? 1 + (hashOf(String(job.id) + ':l2:' + now) % 2) : 0,
      paidMonth: null,
    });
    const due = job.monthsLeft <= 1 ? Math.max(0, (job.materialsPerMonth * job.months) - (job.materialsPaid || 0)) : job.materialsPerMonth;
    t.balance = Math.round((Number(t.balance) || 0) - due);
    addMonthTotal(t, 'materialsThisMonth', now, due);
    job.materialsPaid = Math.round((Number(job.materialsPaid) || 0) + due);
    job.stalled = null;
    /* one problem a month at most, from the same deterministic roll the rest of the company uses */
    const roll = (hashOf(String(job.id) + ':' + now) % 10000) / 10000;
    if (roll < 0.14) {
      const p = JOB_PROBLEMS[hashOf(job.id + now) % JOB_PROBLEMS.length];
      const cost = Math.round(job.price * p.cost);
      t.balance = Math.round((Number(t.balance) || 0) - cost);
      c.reputation = Math.max(0, Math.min(100, (Number(c.reputation) || 0) + p.rep));
      job.monthsLeft += p.months;
      if (p.months) job.delayMonths = (Number(job.delayMonths) || 0) + p.months;
      job.problems.push({ year: S.year, month: S.month, text: p.text, cost });
      logLine(S, b, `${job.label}: ${p.text}. It cost ${formatMoney(cost, book)}${p.months ? ' and put the job back a month' : ''}.`);
    }
    job.monthsLeft -= 1;
    if (job.monthsLeft <= 0) {
      job.done = true;
      job.doneYear = S.year; job.doneMonth = S.month;
      /* handover releases the retention as one final claim on the same 60-day clock */
      if ((job.retentionHeld || 0) > 0) {
        job.claims = job.claims || [];
        job.claims.push({ id: `${job.id}-ret`, monthKey: now, gross: job.retentionHeld, retention: 0, net: job.retentionHeld, dueMonth: now + PAYMENT_LAG_MONTHS, lateMonths: 0, paidMonth: null, retentionRelease: true });
        job.retentionHeld = 0;
      }
      c.reputation = Math.min(100, (Number(c.reputation) || 0) + 4);
      crew.projectId = null;
      logLine(S, b, `${job.label} finished. ${crew.name} came off it. Reputation up.`);
    }
  }
}

/* Gear records the hours it runs: a lot on a site runs a full month, a lot in the yard idles. */
export function tickSiteGear(S, b) {
  const c = ensureConstruction(S, b);
  const onSite = (c.crews || []).some(x => x.projectId);
  for (const lot of b.equipment?.lots || []) {
    lot.hours = Math.round((Number(lot.hours) || 0) + (onSite ? 168 : 24));
    if (lot.serviceDue == null) lot.serviceDue = 2000;
  }
}

/* The month's statement, in the shape a report reads: what came in, what went out, and one line about what happened. */
export function companyStatement(S, b) {
  const c = ensureConstruction(S, b);
  const h = (c.treasury.history || [])[0] || null;
  if (!h) return null;
  const book = companyBookCurrency(S, b);
  const money = v => formatMoney(Math.round(Number(v) || 0), book);
  const sites = (c.jobs || []).filter(j => !j.done).length + ((S.propertyDev?.projects || []).filter(p => p.companyId === b.id && !p.done && !p.abandoned).length);
  const inBits = [], outBits = [];
  if (h.revenue > 0) inBits.push(`${money(h.revenue)} from trading`);
  if (h.contractIn > 0) inBits.push(`${money(h.contractIn)} in contract instalments`);
  if (h.materials > 0) outBits.push(`${money(h.materials)} on materials`);
  if (h.wages > 0) outBits.push(`${money(h.wages)} on wages`);
  if (h.manager > 0) outBits.push(`${money(h.manager)} on the manager`); /* Weak19-E: the manager was in the month's costs but not in the statement, so income less the listed spending did not equal the amount kept. */
  if (h.rent > 0) outBits.push(`${money(h.rent)} on the base`);
  if (h.other > 0) outBits.push(`${money(h.other)} on running costs`);
  if (h.overheads > 0) outBits.push(`${money(h.overheads)} on power, insurance, repairs and equipment`); /* Weak19-E: overheads are charged in the month's costs beside "other", not inside it, and the statement listed neither them nor the manager nor the investors, so its own numbers did not add up. */
  if (h.tax > 0) outBits.push(`${money(h.tax)} in tax`);
  if (h.investor > 0) outBits.push(`${money(h.investor)} to the investors`); /* Weak19-E: the investors' share left the account unlisted too, so the statement still did not add up on a company with investors. */
  const join = arr => arr.length < 2 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
  const income = inBits.length ? `${join(inBits)} came in` : 'Nothing came in';
  const spend = outBits.length ? `${join(outBits)} went out` : 'nothing went out';
  const kept = h.net + h.contractIn - h.materials;
  /* v585 — THE STATEMENT CLOSES ON THE ACCOUNT. The month's trading is kept apart from what the company's own build
     took out of the same account, so the three numbers add up: what it opened with, what it kept, what the build took,
     and what it closed with. The closing figure is the account itself, the same number the Cash row prints. */
  const build = Math.round(Number(h.build) || 0);
  const closesAt = h.closesAt == null ? Math.round(Number(h.balance) || 0) : Math.round(Number(h.closesAt) || 0);
  /* v560 - THE STATEMENT CLOSES ON THE ACCOUNT THE CASH ROW PRINTS. The month's history entry closed at 524,301 while the
     live account held 315,882: 208,419 left the same account after the month closed, and no line on the page named it, so
     the page told him a balance the next month did not open at. The gap prints as its own line and the statement closes
     on the live account, so the two figures are one figure. It is named as his own build only where the company has an
     open build of its own and the log names that instalment; otherwise it says only that the money left.
     STOPGAP until companyConstruction records the payment against the month it left in. */
  const live = Math.round(Number(c.treasury.balance) || 0);
  const gap = Math.round(live - closesAt);
  const left = gap === 0 ? 0 : -gap;
  const ownBuild = (S.propertyDev?.projects || []).some(p => p && p.companyId === b.id && !p.done && !p.abandoned);
  const leftLabel = left === 0 ? '' : (left > 0 && ownBuild ? 'To your own build' : left > 0 ? 'Left this account, not shown above' : 'Came into this account, not shown above');
  const closesOn = gap === 0 ? closesAt : live;
  const opening = closesAt - kept + build;
  const running = sites ? `${sites} site${sites === 1 ? '' : 's'} running. ` : '';
  const buildBit = build > 0 ? `, and ${money(build)} went to your own build` : '';
  const leftBit = left > 0 ? `, and ${money(left)} left the account after the month closed` : left < 0 ? `, and ${money(-left)} came into it after the month closed` : '';
  const line = `${MONTH_LABEL(h.month)} ${h.year}: ${running}${income}. ${spend}. ${kept >= 0 ? money(kept) + ' kept' : money(-kept) + ' short'}${buildBit}${leftBit}. The account closed at ${money(closesOn)}.`;
  return { ...h, kept, line, sites, build, opening, closesAt: closesOn, left, leftLabel };
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function MONTH_LABEL(m) { return MONTH_NAMES[(Number(m) || 1) - 1] || ''; }

/* The month's trading settles into the company account, not the player's cash. A month the account cannot cover is
   arrears the card states in words, and the team feels it. */
export function settleCompanyAccountMonth(S, b, pl) {
  const c = ensureConstruction(S, b);
  const t = c.treasury;
  const now = S.year * 12 + S.month;
  /* the investor's share of a positive month leaves the company account; it is not the founder's money */
  const investor = Math.round(Number(pl?.investorDistribution) || 0);
  const net = Math.round((Number(pl?.net) || 0) - investor);
  const materials = t.materialsMonth === now ? Math.round(Number(t.materialsThisMonth) || 0) : 0;
  const contractIn = t.contractMonth === now ? Math.round(Number(t.contractThisMonth) || 0) : 0;
  t.balance = Math.round((Number(t.balance) || 0) + net);
  let arrears = 0;
  if (t.balance < 0) {
    arrears = -t.balance;
    t.balance = 0;
    t.arrears = Math.round((Number(t.arrears) || 0) + arrears);
    t.arrearsMonths = (Number(t.arrearsMonths) || 0) + 1;
    for (const e of b.staff || []) e.morale = Math.max(5, (Number(e.morale) || 50) - 5);
    logLine(S, b, `The account could not cover ${formatMoney(arrears, companyBookCurrency(S, b))} this month. Wages and bills went unpaid.`);
  } else {
    t.arrearsMonths = 0;
  }
  t.history = [{
    year: S.year, month: S.month,
    revenue: Math.round(Number(pl?.revenue) || 0),
    wages: Math.round(Number(pl?.wages) || 0),
    manager: Math.round(Number(pl?.manager) || 0),
    rent: Math.round(Number(pl?.rent) || 0),
    other: Math.round(Number(pl?.other) || 0),
    overheads: Math.round(Number(pl?.overheadsTotal) || 0),
    tax: Math.round(Number(pl?.tax) || 0),
    materials, contractIn, investor, net, balance: t.balance, arrears
  }].concat(t.history || []).slice(0, 24);
  t.lastMonth = now;
  return { net, arrears, balance: t.balance, materials, contractIn };
}

/* v585 — THE MONTH IS NOT CLOSED UNTIL THE BUILD HAS PAID. The company's own site takes its instalment from the same
   account after the trading has settled, so the balance the settlement recorded was the account before that draw: his
   May statement closed at 275,960 while the account held 67,541, and the 208,419 between them was the build. This runs
   after the build has been paid and makes the closing line the account, with the build named as its own line. */
export function finalizeCompanyMonth(S, b) {
  const c = ensureConstruction(S, b);
  const t = c.treasury;
  const now = S.year * 12 + S.month;
  const h = (t.history || [])[0];
  if (!h || Number(h.year) !== Number(S.year) || Number(h.month) !== Number(S.month)) return null;
  h.build = t.buildMonth === now ? Math.round(Number(t.buildThisMonth) || 0) : 0;
  h.closesAt = Math.round(Number(t.balance) || 0);
  h.balance = h.closesAt; /* the history entry's balance is the account, always */
  return h;
}

/* Every construction company's month, closed once the build has paid. Called at the end of the month's tick. */
export function finalizeCompanyMonths(S) {
  const out = [];
  for (const b of S.career?.businesses || []) if (b && !b.dead && isConstructionCompany(b)) out.push(finalizeCompanyMonth(S, b));
  return out;
}

/* Everything that happens to a construction company in a month, in one call the settlement makes. */
export function tickCompanyMonth(S, b, pl) {
  /* Gear runs and jobs are paid first, so the statement closes on money that has actually moved this month:
     a client's instalment lands in the account before wages and bills are settled against it. */
  tickSiteGear(S, b);
  tickJobs(S, b);
  const settled = settleCompanyAccountMonth(S, b, pl);
  runStaffingBrief(S, b);
  rollTenders(S, b);
  rollCompanyBuyer(S, b);
  return settled;
}

/* ---------------------------------------------------------------- hiring is the manager's job

   v498. The player sets a headcount per role and a monthly wage budget, once. The manager fills the roles from the
   people who actually applied that month, cheapest first, and stops when the budget or the base is used up. Nothing is
   hired one person at a time, and nothing is silent: a role that cannot be filled is an exception with the reason, and
   the card shows only those exceptions. */

export function staffingBrief(S, b) {
  const c = ensureConstruction(S, b);
  if (!c.brief || typeof c.brief !== 'object') c.brief = {};
  const brief = c.brief;
  if (typeof brief.on !== 'boolean') brief.on = false;
  brief.budgetLocal = Math.max(0, Math.round(Number(brief.budgetLocal) || 0));
  if (!brief.headcount || typeof brief.headcount !== 'object') brief.headcount = {};
  for (const role of SITE_ROLES) brief.headcount[role] = Math.max(0, Math.round(Number(brief.headcount[role]) || 0));
  if (!Array.isArray(brief.exceptions)) brief.exceptions = [];
  return brief;
}

export function setStaffingBrief(S, b, { on, budgetLocal, headcount } = {}) {
  if (!isConstructionCompany(b)) return { ok: false, msg: 'This company does not run a site.' };
  const brief = staffingBrief(S, b);
  if (on !== undefined) brief.on = Boolean(on);
  if (budgetLocal !== undefined) brief.budgetLocal = Math.max(0, Math.round(Number(budgetLocal) || 0));
  if (headcount) for (const role of SITE_ROLES) {
    if (headcount[role] !== undefined) brief.headcount[role] = Math.max(0, Math.round(Number(headcount[role]) || 0));
  }
  const book = companyBookCurrency(S, b);
  const total = SITE_ROLES.reduce((n, r) => n + brief.headcount[r], 0);
  if (brief.on && total === 0) { brief.on = false; return { ok: false, msg: 'A brief with no headcount does nothing, so it is off. Set how many of each role you want.' }; }
  if (brief.on && brief.budgetLocal <= 0) { brief.on = false; return { ok: false, msg: 'A brief needs a monthly wage budget. Set one and the manager will hire inside it.' }; }
  return { ok: true, msg: brief.on ? `The manager hires to ${total} staff inside ${formatMoney(brief.budgetLocal, book)} a month of wages.` : 'The staffing brief is off. The manager hires nobody.' };
}

/* One month of the brief. Called from the company's month tick, after the account has been settled, so a hire is paid
   for out of money the company actually has. */
export function runStaffingBrief(S, b) {
  const c = ensureConstruction(S, b);
  const brief = staffingBrief(S, b);
  brief.exceptions = [];
  if (!brief.on) return { hired: [], exceptions: [] };
  const now = Number(S.year) * 12 + Number(S.month);
  if (brief.lastRun === now) return { hired: [], exceptions: brief.exceptions };
  brief.lastRun = now;
  rollApplicants(S, b);
  const book = companyBookCurrency(S, b);
  const money = v => formatMoney(Math.round(Number(v) || 0), book);
  let budget = brief.budgetLocal;
  const hired = [];
  for (const role of SITE_ROLES) {
    const want = brief.headcount[role];
    if (!want) continue;
    const label = (SITE_ROLE_LABELS[role] || role).toLowerCase();
    let have = (b.staff || []).filter(e => e && e.role === role).length;
    while (have < want) {
      if ((b.staff || []).length >= staffCap(b)) {
        brief.exceptions.push({ role, code: 'space', text: `The base holds ${staffCap(b)} staff and it is full, so the ${label} the brief asks for cannot be hired. Rent a bigger base.` });
        break;
      }
      const pool = ((c.applicants && c.applicants[role]) || []).slice().sort((x, y) => (x.wageLocal || 0) - (y.wageLocal || 0));
      if (!pool.length) {
        brief.exceptions.push({ role, code: 'none', text: `Nobody applied for the ${label} job this month. The brief asks for ${want} and ${have} are on the books.` });
        break;
      }
      const app = pool[0];
      if ((app.wageLocal || 0) > budget) {
        brief.exceptions.push({ role, code: 'budget', text: `The cheapest ${label} this month asks ${money(app.wageLocal)} a month and the brief has ${money(budget)} of wage budget left.` });
        break;
      }
      const res = hireApplicant(S, b, role, app.id);
      if (!res.ok) { brief.exceptions.push({ role, code: 'refused', text: res.msg }); break; }
      budget -= Number(app.wageLocal) || 0;
      have += 1;
      hired.push(res.employee);
    }
  }
  return { hired, exceptions: brief.exceptions };
}

/* ---------------------------------------------------------------- how the company is doing, and what to do next */

/* One word for the money, from the account against the bills it has to carry, never from a guess. */
export function companyHealth(S, b) {
  const c = ensureConstruction(S, b);
  const t = c.treasury;
  const book = companyBookCurrency(S, b);
  const money = v => formatMoney(Math.round(Number(v) || 0), book);
  const h = (t.history || [])[0] || null;
  const balance = Math.round(Number(t.balance) || 0);
  const bills = h ? Math.round((Number(h.wages) || 0) + (Number(h.rent) || 0) + (Number(h.other) || 0)) : 0;
  const losing = Number(b.monthsLosing) || 0;
  if (Number(t.arrears) > 0) {
    return { word: 'crisis', why: `the account could not cover ${money(t.arrears)} of wages and bills, and the team has felt it` };
  }
  if (bills > 0 && balance < bills) {
    /* crisis is the unpaid debt above; once it is cleared the word moves back to struggling even if the account is
       still thin, so a company that paid its people is never stuck on crisis */
    return { word: 'struggling', why: `${money(balance)} in the account against ${money(bills)} of wages and bills a month` };
  }
  const kept = h ? (Number(h.net) || 0) + (Number(h.contractIn) || 0) - (Number(h.materials) || 0) : 0;
  if (bills > 0 && kept > 0 && balance >= bills * 2) {
    return { word: 'growing', why: `last month kept ${money(kept)} and the account covers ${Math.floor(balance / bills)} months of bills` };
  }
  if (bills === 0) return { word: 'stable', why: 'no wages or bills are due yet' };
  return { word: 'stable', why: `${money(balance)} in the account, ${money(bills)} of bills a month` };
}

/* What a job has actually made so far, against the materials and crew wages it has used. */
export function jobHealth(S, b, job) {
  const c = ensureConstruction(S, b);
  const book = companyBookCurrency(S, b);
  const money = v => formatMoney(Math.round(Number(v) || 0), book);
  const monthsRun = Math.max(0, (Number(job.months) || 1) - (Number(job.monthsLeft) || 0));
  const crew = (c.crews || []).find(x => x.id === job.crewId);
  const wages = crew ? crewMemberIds(crew).reduce((n, id) => n + (Number((b.staff || []).find(e => e.id === id)?.wageLocal) || 0), 0) * monthsRun : 0;
  const problems = (job.problems || []).reduce((n, p) => n + (Number(p.cost) || 0), 0);
  const cost = Math.round((Number(job.materialsPaid) || 0) + wages + problems);
  const paid = Math.round(Number(job.paid) || 0);
  const late = Number(job.delayMonths) || 0;
  const word = paid >= cost * 1.15 ? 'on budget' : paid >= cost ? 'little profit on each sale' : 'losing money';
  const why = `${money(paid)} in, ${money(cost)} out on materials, wages and problems${late ? `, ${late} month${late === 1 ? '' : 's'} behind` : ''}`;
  return { word, why, paid, cost, late };
}

/* The year ahead, as a labelled guess: the instalments still to come on work already won, this month's trading, and
   the wages and bills being paid now. Nothing that has not happened yet is in it. */
export function yearAhead(S, b) {
  const c = ensureConstruction(S, b);
  const book = companyBookCurrency(S, b);
  const money = v => formatMoney(Math.round(Number(v) || 0), book);
  const h = (c.treasury.history || [])[0] || null;
  const trading = h ? Math.round(Number(h.revenue) || 0) : 0;
  let instalments = 0, materialsToCome = 0;
  /* v561 - A STOPPED SITE PAYS NOTHING. The twelve-month line used to project a suspended build's remaining instalments
     and materials as if those months would run, so a site that had stopped still read as 474,720 EGP going out. A
     suspended build adds nothing to the guess; the short line names what it needs to start again instead. */
  const stopped = [];
  /* the stopped sites are named on the card itself, from suspensionCost, so the card and the line under it read one number */
  for (const job of c.jobs || []) {
    if (job.done) continue;
    instalments += Math.max(0, (Number(job.price) || 0) - (Number(job.paid) || 0));
    materialsToCome += Math.max(0, Math.round((Number(job.materialsPerMonth) || 0) * (Number(job.monthsLeft) || 0)) - 0);
  }
  for (const p of (S.propertyDev?.projects || [])) {
    if (p.companyId !== b.id || p.done) continue;
    if (p.suspended) { stopped.push(p); continue; }
    instalments += Math.max(0, (Number(p.companyContract) || 0) - (Number(p.companyPaid) || 0));
    materialsToCome += Math.max(0, Math.round((Number(p.materialsPerMonth) || 0) * (Number(p.monthsLeft) || 0)));
  }
  const bills = h ? Math.round((Number(h.wages) || 0) + (Number(h.rent) || 0) + (Number(h.other) || 0)) : 0;
  const income = instalments + trading * 12;
  const costs = bills * 12 + materialsToCome;
  const net = income - costs;
  /* v553 — THE YEAR IS NOT THE ACCOUNT. The line called a man holding 991,815 EGP "104,040 EGP short" because it counted
     the year's bills and never the money that pays them. It now nets the year against the same cash the Cash row prints
     (accountBalance), so "short" only ever means the account really ends the year short. */
  const cash = accountBalance(b);
  const endCash = cash + net;
  const endWords = endCash >= 0 ? `${money(endCash)} left in the account` : `${money(-endCash)} short by the end of the year`;
  return {
    income, costs, net, trading, instalments, bills, materialsToCome, cash, endCash,
    short: `${money(income)} in · ${money(costs)} out · ${endWords}`,
    line: `A guess from the work on the books today: about ${aboutMoney(income, book)} in, about ${aboutMoney(costs, book)} out over the next twelve months. It counts the ${money(instalments)} still to come on jobs you have won, this month's trading of ${money(trading)} repeated, ${money(bills)} of wages and bills a month, and ${money(materialsToCome)} of materials those jobs still need. The account holds ${money(cash)} today, so the year would end with ${endCash >= 0 ? money(endCash) : `${money(-endCash)} short`}. New work, a tender you have not won and anything you buy are not in it.`
  };
}

/* What the company is short: the wages and bills it could not pay, and any materials bill on a running job that the
   account cannot carry this month. The month's own wages are charged when the month closes, so they are not counted
   twice here: a month that cannot pay them becomes arrears, and that is the number this reads. */
export function companyShortfall(S, b) {
  const c = ensureConstruction(S, b);
  const t = c.treasury;
  const h = (t.history || [])[0] || null;
  const bills = h ? Math.round((Number(h.wages) || 0) + (Number(h.rent) || 0) + (Number(h.other) || 0)) : 0;
  const balance = Math.round(Number(t.balance) || 0);
  const owed = Math.round(Number(t.arrears) || 0);
  const materials = (c.jobs || []).filter(j => !j.done).reduce((n, j) => n + Math.max(0, Math.round(Number(j.materialsPerMonth) || 0) - balance), 0);
  return { owed, bills, balance, materials, needed: owed > 0 ? owed : materials };
}

/* The button behind the shortfall card: it works the amount out again at the moment it is pressed, so a second
   press after the arrears are cleared cannot pay the same debt twice. */
export function coverCompanyShortfall(S, b) {
  const { needed, owed, bills, balance } = companyShortfall(S, b);
  if (needed <= 0) return { ok: false, msg: 'Nothing is short in the company account this month.' };
  if ((Number(S.money.cash) || 0) < needed) return { ok: false, msg: `That needs ${formatMoney(needed, companyBookCurrency(S, b))} and your own cash cannot cover it.` };
  const moved = moveIntoCompany(S, b, needed);
  if (!moved.ok) return moved;
  const after = companyShortfall(S, b);
  const book = companyBookCurrency(S, b);
  return {
    ok: true,
    msg: after.needed > 0
      ? `Moved ${formatMoney(needed, book)} in. ${formatMoney(after.owed, book)} of unpaid bills is still owed.`
      : `Moved ${formatMoney(needed, book)} in. The company account is square for this month.`
  };
}

/* The one thing to do next, worked out from the company's own state: the shortfall first, the fix in the button. */
export function nextActions(S, b) {
  const c = ensureConstruction(S, b);
  const base = siteBase(b);
  const book = companyBookCurrency(S, b);
  const money = v => formatMoney(Math.round(Number(v) || 0), book);
  const out = [];
  const t = c.treasury;
  const h = (t.history || [])[0] || null;
  const bills = h ? Math.round((Number(h.wages) || 0) + (Number(h.rent) || 0) + (Number(h.other) || 0)) : 0;
  const balance = Math.round(Number(t.balance) || 0);
  const gap = companyShortfall(S, b);
  if (gap.needed > 0) {
    const why = gap.owed > 0
      ? `${money(gap.owed)} of wages and bills went unpaid and the account holds ${money(gap.balance)}.`
      : `A running job needs ${money(gap.materials)} more in the account than it holds for this month's materials.`;
    out.push({ code: 'topup', short: `Put in ${money(gap.needed)} · it clears the shortfall`, text: `${why} Put in ${money(gap.needed)} and it clears.`, label: `Put in ${money(gap.needed)}`, action: 'cc-topup', amount: gap.needed });
  }
  const crews = c.crews || [];
  const free = crews.filter(x => !x.projectId);
  const gear = gearCoverage(b);
  if (crews.length && gear.crews < crews.length) {
    const missing = gear.tools <= gear.machines ? 'tools' : 'machine';
    const q = siteGearQuote(S, b, missing, 'standard', false);
    out.push({ code: 'gear', short: `No working ${missing} · a set costs ${money(q.total ?? q.price ?? q.cost ?? 0)}`, text: `${crews[gear.crews] ? crews[gear.crews].name : 'A crew'} has no working ${missing}: a crew with neither tools nor a machine cannot be put on a site. A set costs ${money(q.total ?? q.price ?? q.cost ?? 0)}.`, label: `Buy ${missing}`, action: 'cc-gear', type: missing });
  }
  const now = S.year * 12 + S.month;
  /* only jobs the company can actually crew: a bid on a job that needs four crews is not a next step for a yard
     with one, so the card never offers one */
  const biddable = (c.tenders || []).filter(x => !x.taken && now <= x.closes && tenderRequirement(S, b, x).met);
  const closing = biddable.filter(x => x.closes - now <= 1).sort((a, b2) => a.closes - b2.closes)[0];
  if (free.length && closing) {
    const odds = bidOdds(S, b, closing, 0);
    out.push({ code: 'closing', short: `${closing.label} closes this month · ${Math.round(odds.chance * 100)}% at asking`, text: `${closing.label} closes this month: ${money(closing.price)} for ${closing.area} m². ${free[0].name} is free and the chance at asking price is ${Math.round(odds.chance * 100)}%.`, label: `Bid ${money(closing.price)}`, action: 'cc-bid', tender: closing.id, discount: 0 });
  } else if (free.length) {
    const open = biddable.slice().sort((a, b2) => b2.price - a.price)[0];
    if (open) {
      const odds = bidOdds(S, b, open, 0);
      out.push({ code: 'idle', short: `${free.length} crew${free.length === 1 ? '' : 's'} free · ${open.label} pays ${money(open.price)}`, text: `${free.length === 1 ? free[0].name : `${free.length} crews`} ${free.length === 1 ? 'is' : 'are'} free and earning nothing while wages run. ${open.label} is open at ${money(open.price)}, ${Math.round(odds.chance * 100)}% at asking price.`, label: `Bid ${money(open.price)}`, action: 'cc-bid', tender: open.id, discount: 0 });
    } else if (base.crews === 0) {
      out.push({ code: 'base', short: `Small unit holds no crew · medium unit ${money(Math.round(companyBase(S, b) * 2))}`, text: `${b.name} works from a small unit, which cannot hold a crew. A medium unit holds one and costs ${money(Math.round(companyBase(S, b) * 2))} to set up.`, label: 'Rent a trade workshop', action: 'company-action', kind: 'premises' });
    }
  }
  const lateJob = (c.jobs || []).filter(j => !j.done && (Number(j.delayMonths) || 0) > 0).sort((a, b2) => b2.delayMonths - a.delayMonths)[0];
  if (lateJob) {
    out.push({ code: 'late', short: `${lateJob.label} · ${lateJob.delayMonths} month${lateJob.delayMonths === 1 ? '' : 's'} behind`, text: `${lateJob.label} is ${lateJob.delayMonths} month${lateJob.delayMonths === 1 ? '' : 's'} behind after ${(lateJob.problems || []).length} problem${(lateJob.problems || []).length === 1 ? '' : 's'}. It still pays ${money(Math.max(0, (lateJob.price || 0) - (lateJob.paid || 0)))} on completion.`, label: 'See the job', action: 'cc-jump', target: 'work' });
  }
  const shortMaterials = (c.jobs || []).filter(j => !j.done && (Number(j.materialsPerMonth) || 0) > balance).sort((a, b2) => b2.materialsPerMonth - a.materialsPerMonth)[0];
  if (shortMaterials) {
    const need = Math.round(shortMaterials.materialsPerMonth - balance);
    out.push({ code: 'materials', short: `Put in ${money(need)} · materials due this month`, text: `${shortMaterials.label} needs ${money(shortMaterials.materialsPerMonth)} of materials this month and the account holds ${money(balance)}. Put in ${money(need)} or the delivery is late.`, label: `Put in ${money(need)}`, action: 'cc-topup', amount: need });
  }
  return out;
}

/* ---------------------------------------------------------------- who is looking for work */

export const SITE_ROLE_DUTIES = {
  architect: 'Covers 2 crews: checks the drawings, signs off each stage and answers the inspection.',
  technician: 'Runs one crew: sets out the work, orders the day and answers for the quality.',
  worker: 'Does the work on the site: three of them to a crew.'
};

function seededRng(seed) {
  let h = Number(seed) || 1;
  return () => { h = (h * 1103515245 + 12345) & 0x7fffffff; return h / 0x7fffffff; };
}

/* The people who applied this month. They are made once and kept on the save, so the count on the card is a count of
   real applicant records, not a number worked out at render time. */
export function rollApplicants(S, b) {
  const c = ensureConstruction(S, b);
  const now = S.year * 12 + S.month;
  if (c.applicantMonth === now && c.applicants) return c.applicants;
  c.applicantMonth = now;
  const countryId = b.country || S.country;
  const book = companyBookCurrency(S, b);
  /* v498 — the pool is people, not placeholders. Nobody already on the payroll applies to their own company, and the
     wage a person asks follows what they can do: the role's own rate is the middle of the band, a strong applicant
     asks above it and a beginner below it. A flat rate for every applicant made a 47 and a 70 look the same on the
     card, which is exactly the kind of number that reads as invented. */
  const taken = new Set((b.staff || []).map(e => String(e.name || '').trim().toLowerCase()).filter(Boolean));
  const out = {};
  for (const role of SITE_ROLES) {
    const seed = hashOf(String(b.id) + ':applicants:' + now + ':' + role);
    const rng = seededRng(seed);
    const count = Math.max(0, Math.min(4, Math.round(rng() * 4)));
    const list = [];
    for (let i = 0; i < count; i++) {
      for (let tries = 0; tries < 8; tries++) {
        const gender = rng() < 0.5 ? 'm' : 'f';
        const first = pickFirstName(countryId, gender, rng);
        const last = pickFamilyName(countryId, rng);
        const name = `${first} ${last}`;
        const key = name.trim().toLowerCase();
        const skill = 38 + Math.floor(rng() * 44);
        const morale = 45 + Math.floor(rng() * 40);
        const rate = convertCurrency(roleWageLocal(S, role, countryId), countryId, book, S.year);
        /* 38 skill asks about 0.78 of the role's rate, 82 asks about 1.30, and the middle lands on the rate itself */
        const wage = Math.round(rate * (0.78 + ((skill - 38) / 44) * 0.52));
        if (taken.has(key)) continue;
        taken.add(key);
        list.push({ id: 'app_' + now + '_' + role + '_' + i, name, role, skill, morale, wageLocal: wage, appliedYear: S.year, appliedMonth: S.month });
        break;
      }
    }
    out[role] = list;
  }
  c.applicants = out;
  return out;
}

/* Hiring an applicant: same money rules as hiring off the street, but the person is the one on the card. */
export function hireApplicant(S, b, role, applicantId) {
  const c = ensureConstruction(S, b);
  if (!isConstructionCompany(b)) return { ok: false, msg: 'This company does not run a site.' };
  if ((b.staff || []).length >= staffCap(b)) return { ok: false, msg: `${b.name} has ${(b.staff || []).length} staff, the most this base can hold. Rent a bigger base or let someone go.` };
  rollApplicants(S, b);
  const pool = (c.applicants && c.applicants[role]) || [];
  const app = pool.find(x => x.id === applicantId) || pool[0];
  if (!app) return { ok: false, msg: `Nobody applied for the ${(SITE_ROLE_LABELS[role] || role).toLowerCase()} job this month.` };
  const book = companyBookCurrency(S, b);
  if (accountBalance(b) < app.wageLocal) {
    return { ok: false, msg: `The company account holds ${formatMoney(accountBalance(b), book)}. The starting cost, one month's wage (${formatMoney(app.wageLocal, book)}), comes out of the company, so move money in first.` };
  }
  const emp = {
    id: nextId(S, 'emp'), name: app.name, gender: 'f', role, wageLocal: app.wageLocal, morale: app.morale,
    skill: app.skill, hiredYear: S.year, hiredMonth: S.month, hoursPerWeek: 40, fit: 'average', dishonest: false
  };
  b.staff = b.staff || [];
  b.staff.push(emp);
  b.employees = b.staff.length;
  const t = c.treasury;
  t.balance = Math.round((Number(t.balance) || 0) - app.wageLocal);
  t.history = [{ year: S.year, month: S.month, revenue: 0, wages: app.wageLocal, rent: 0, other: 0, tax: 0, materials: 0, contractIn: 0, investor: 0, net: -app.wageLocal, balance: t.balance, arrears: 0, note: 'onboarding' }].concat(t.history || []).slice(0, 24);
  emp.history = [{ year: S.year, month: S.month, text: `Applied in ${MONTH_LABEL(S.month)} and was hired as ${(SITE_ROLE_LABELS[role] || role).toLowerCase()}.` }];
  c.applicants[role] = pool.filter(x => x.id !== app.id);
  logLine(S, b, `${emp.name} joined as a ${(SITE_ROLE_LABELS[role] || role).toLowerCase()}, ${formatMoney(app.wageLocal, book)} a month.`);
  recordJournal(S, `${b.name}: hired ${emp.name} as ${(SITE_ROLE_LABELS[role] || role).toLowerCase()}.`, 'career');
  return { ok: true, msg: `${emp.name} starts as ${(SITE_ROLE_LABELS[role] || role).toLowerCase()} at ${formatMoney(app.wageLocal, book)} a month.`, employee: emp };
}

/* ---------------------------------------------------------------- the owner's stake, and the runway */

/* What the player owns, and how much of his own cash is sitting inside the company rather than in his pocket. */
export function ownerStake(S, b) {
  const c = ensureConstruction(S, b);
  const t = c.treasury;
  const paidIn = Math.round(Number(t.paidIn) || 0);
  const takenOut = Math.round(Number(t.takenOut) || 0);
  return {
    sharePct: Math.max(0, 100 - Math.round(Number(b?.enterprise?.investorShare) || 0)),
    paidIn, takenOut,
    inside: Math.max(0, paidIn - takenOut),
    investorShare: Math.round(Number(b?.enterprise?.investorShare) || 0)
  };
}

/* How long the account lasts at the wages and bills it is actually paying, and what happens when it runs out. */
export function companyRunway(S, b, extra = 0) {
  const c = ensureConstruction(S, b);
  const t = c.treasury;
  const book = companyBookCurrency(S, b);
  const money = v => formatMoney(Math.round(Number(v) || 0), book);
  const h = (t.history || [])[0] || null;
  const bills = h ? Math.round((Number(h.wages) || 0) + (Number(h.rent) || 0) + (Number(h.other) || 0)) : 0;
  const build = companyBuildDueNextMonth(S, b.id);
  const owed = Math.round(Number(t.arrears) || 0);
  const cash = accountBalance(b) + Math.round(Number(extra) || 0);
  const burn = bills + build.due;
  /* v624 - ONE RUNWAY, ONE DEFINITION, THE SAME NUMBER WHEREVER IT IS PRINTED. This runway used to divide the account by
     the bills PLUS the next instalment of his own build, so a company losing 15,068 a month with 315,882 in the account
     read "Cash lasts about 1 month" while the home block counted 28 against a different month and the truth was 20. A
     build instalment is money going into his own asset, not a monthly loss (patch 0008), so the runway is the account
     divided by the loss of the last settled month: the same definition, and the same number, businessRunway prints.
     The instalment is named on its own line (buildNote, and buildLine in businessRunway), never folded into the loss.
     billMonths keeps the old bills-and-build coverage for the top-up ladder, which answers a different question: if he
     puts money in, how long do the wages and bills keep getting paid. */
  const lastNet = lastSettledNet(b);
  const losing = lastNet < 0;
  const months = losing ? cash / Math.abs(lastNet) : null;
  const billMonths = burn > 0 ? cash / burn : null;
  const whole = months == null ? null : Math.floor(months);
  const unpaid = owed > 0 ? `, and ${money(owed)} of wages and bills is already unpaid` : '';
  const buildNote = build.due > 0
    ? ` Its own build asks the account for ${money(build.due)} next month: that is money going into the build, not a loss, and if the account cannot cover it the build waits rather than the company closing.`
    : '';
  if (!losing) {
    const line = lastNet > 0
      ? `It made money last month, so there is no countdown: the account holds ${money(cash)}.${buildNote}`
      : (burn <= 0
          ? 'No wages or bills are due yet, so there is nothing to run out of.'
          : `No month has settled a loss yet; the account holds ${money(cash)} against ${money(burn)} of wages, bills and build a month.${buildNote}`);
    return { bills, build: build.due, burn, months: null, billMonths, lastNet, cash, owed, short: 'no loss last month', line, buildLines: build.lines };
  }
  const short = `${money(cash)} · ${months < 1 ? 'under a month' : `about ${whole} month${whole === 1 ? '' : 's'}`} at the last settled month's loss`;
  const line = months < 1
    ? `${money(cash)} covers less than a month at the loss of the last settled month, ${money(Math.abs(lastNet))} a month${unpaid}.${buildNote} When the bills cannot be paid the wages go unpaid, the team's morale drops, and the company ends up in the record as a failure unless money or work arrives.`
    : `${money(cash)} covers about ${whole} month${whole === 1 ? '' : 's'} at the loss of the last settled month, ${money(Math.abs(lastNet))} a month${unpaid}.${buildNote} When the bills cannot be paid the wages go unpaid, the team's morale drops, and the company ends up in the record as a failure unless money or work arrives.`;
  return { bills, build: build.due, burn, months, billMonths, lastNet, cash, owed, short, line, buildLines: build.lines };
}

/* Gear sold on at what is left in it: a used price of 60% of the book value at its condition (a model, and plainly
   below what it cost). */
export const USED_GEAR_SHARE = 0.6;
export function gearSalePrice(lot, S) {
  /* v518 - the book value in the year being played, so the card and the sale read one figure */
  const book = S ? gearBookNow(lot, S) : (Number(lot?.bookValue) || Number(lot?.cost) || 0);
  const cond = Number(lot?.condition);
  return Math.round(book * (Number.isFinite(cond) ? cond : 100) / 100 * USED_GEAR_SHARE);
}

export function sellGearLot(S, b, lotId) {
  const c = ensureConstruction(S, b);
  const lots = b.equipment?.lots || [];
  const lot = lots.find(l => l.id === lotId);
  if (!lot) return { ok: false, msg: 'That piece of gear is not on the books.' };
  if (lot.leased) return { ok: false, msg: 'Leased gear goes back to the lessor; there is nothing to sell.' };
  const price = gearSalePrice(lot, S);
  b.equipment.lots = lots.filter(l => l.id !== lotId);
  c.treasury.balance = accountBalance(b) + price;
  const book = companyBookCurrency(S, b);
  logLine(S, b, `Sold the ${ASSET_TYPE_LABELS[lot.type] || lot.type} at ${Math.round(Number(lot.condition) || 0)}% for ${formatMoney(price, book)}.`);
  recordJournal(S, `${b.name}: sold a ${String(lot.type)} for ${formatMoney(price, book)}.`, 'business');
  return { ok: true, msg: `Sold for ${formatMoney(price, book)}. It went into the company account, which now holds ${formatMoney(accountBalance(b), book)}. Your own cash did not change.` };
}

/* Sell every piece of gear the company owns, for the ladder's one-click version. */
export function sellAllGear(S, b) {
  const c = ensureConstruction(S, b);
  const sellable = (b.equipment?.lots || []).filter(l => !l.leased);
  if (!sellable.length) return { ok: false, msg: 'There is no owned gear to sell.' };
  let total = 0;
  for (const lot of sellable) total += gearSalePrice(lot, S);
  b.equipment.lots = (b.equipment.lots || []).filter(l => l.leased);
  c.treasury.balance = accountBalance(b) + total;
  const book = companyBookCurrency(S, b);
  logLine(S, b, `Sold ${sellable.length} item${sellable.length === 1 ? '' : 's'} of gear for ${formatMoney(total, book)}. There is no machine left to work with.`);
  return { ok: true, msg: `Sold ${sellable.length} item${sellable.length === 1 ? '' : 's'} for ${formatMoney(total, book)}.` };
}

/* A wage cut across the payroll: it saves money this month and costs morale, which the crew feels. */
export function cutWages(S, b, percent = 0.1) {
  const c = ensureConstruction(S, b);
  const staff = b.staff || [];
  if (!staff.length) return { ok: false, msg: 'Nobody is on the wage bill to cut.' };
  const pct = Math.max(0.05, Math.min(0.3, Number(percent) || 0.1));
  const book = companyBookCurrency(S, b);
  let saved = 0;
  for (const e of staff) {
    const before = Number(e.wageLocal) || 0;
    const after = Math.max(1, Math.round(before * (1 - pct)));
    saved += before - after;
    e.wageLocal = after;
    e.morale = Math.max(5, (Number(e.morale) || 50) - 8);
    staffHistory(S, b, e.id, `Wage cut ${Math.round(pct * 100)}% to ${formatMoney(after, book)} a month.`);
  }
  logLine(S, b, `Wages cut ${Math.round(pct * 100)}% across the wage bill, saving ${formatMoney(saved, book)} a month. Morale fell.`);
  return { ok: true, saved, msg: `Wages cut ${Math.round(pct * 100)}%: ${formatMoney(saved, book)} a month saved, and the team is unhappy about it.` };
}

/* The valuation, in the same shape as the Value line: a profit multiple plus the gear and the brand, labelled. */
export function companyValuation(S, b) {
  const c = ensureConstruction(S, b);
  const h = (c.treasury.history || [])[0] || null;
  /* the Profit row on the card is the last settled month, so it stays a one-month figure even though the goodwill term
     is a trailing average */
  const kept = h ? Math.round((Number(h.net) || 0) + (Number(h.contractIn) || 0) - (Number(h.materials) || 0)) : 0;
  /* v624 - THE CARD READS THE ONE VALUATION. gear, brand, goodwill and the money in the account come from
     businessValueParts, the same function net worth and every sale read, so the card, the sale price and the balance
     sheet cannot print three numbers for one company again. */
  const parts = businessValueParts(b, S);
  /* v518 - the gear reads in the played year's money here and in the liquidation below, so Value and Sold for parts agree */
  const liquidation = (b.equipment?.lots || []).reduce((n, l) => n + (l.leased ? 0 : gearSalePrice(l, S)), 0);
  return { kept, gear: parts.gear, brand: parts.brand, multiple: parts.multiple, goodwill: parts.goodwill, account: parts.account, value: parts.value, liquidation };
}

export function listCompanyForSale(S, b, askPrice) {
  const c = ensureConstruction(S, b);
  const v = companyValuation(S, b);
  const ask = Math.round(Number(askPrice) || v.value);
  c.forSale = { ask, listedYear: S.year, listedMonth: S.month, buyer: null };
  logLine(S, b, `Put up for sale at ${formatMoney(ask, companyBookCurrency(S, b))}.`);
  return { ok: true, msg: `Up for sale at ${formatMoney(ask, companyBookCurrency(S, b))}. A buyer takes time to appear.` };
}

/* A buyer takes time: each month the listing stands there is a chance one comes forward, better when the company is
   healthy and priced near what it is worth. */
export function rollCompanyBuyer(S, b) {
  const c = ensureConstruction(S, b);
  if (!c.forSale || c.forSale.buyer) return c.forSale || null;
  const now = S.year * 12 + S.month;
  const monthsListed = now - (Number(c.forSale.listedYear) * 12 + Number(c.forSale.listedMonth));
  if (monthsListed < 1) return c.forSale;
  const v = companyValuation(S, b);
  const health = companyHealth(S, b).word;
  const healthBonus = health === 'growing' ? 0.2 : health === 'stable' ? 0.1 : health === 'struggling' ? 0 : -0.1;
  const priceFactor = v.value > 0 ? Math.min(1.2, Math.max(0.3, Number(c.forSale.ask) / v.value)) : 0.5;
  const chance = Math.max(0.02, Math.min(0.6, 0.08 + healthBonus + (priceFactor - 1) * -0.3 + monthsListed * 0.03));
  const roll = (hashOf(String(b.id) + ':buyer:' + now) % 10000) / 10000;
  if (roll < chance) {
    const names = ['Nile Build Group', 'Delta Contracting', 'Cairo Works Holdings', 'Alexandria Site Services'];
    const name = names[hashOf(String(b.id) + ':buyer:name') % names.length];
    c.forSale.buyer = { name, price: Math.round(Number(c.forSale.ask) || v.value), year: S.year, month: S.month };
    logLine(S, b, `${name} offered ${formatMoney(c.forSale.buyer.price, companyBookCurrency(S, b))} for the company.`);
  }
  return c.forSale;
}

/* v518 - a buyer's offer is money from the month it was made, and the button used to pay it years later at that money.
   The offer now reads in the year being played, and the card quotes the same figure the button pays. An offer with no
   recorded year keeps its own figure. */
export function companyOfferNow(S, b, offer) {
  const price = Math.round(Number(offer && offer.price) || 0);
  if (!(price > 0)) return 0;
  const from = Number(offer && offer.year) || 0;
  const to = Number(S && S.year) || 0;
  if (!from || !to || to <= from) return price;
  const c = (b && b.country) || (S && S.country) || missingCountry();
  const f = wageFactor(c, to) / (wageFactor(c, from) || 1);
  return Number.isFinite(f) && f > 0 ? Math.round(price * f) : price;
}

export function sellCompany(S, b) {
  const c = ensureConstruction(S, b);
  const book = companyBookCurrency(S, b);
  if (!c.forSale) return { ok: false, msg: 'The company is not up for sale.' };
  if (!c.forSale.buyer) return { ok: false, msg: 'No buyer has come forward yet. The listing stands until one does.' };
  const price = companyOfferNow(S, b, c.forSale.buyer);
  const local = Math.round(convertCurrency(price, book, S.country, S.year));
  b.dead = true;
  b.deathCause = 'sold';
  b.soldYear = S.year; b.soldMonth = S.month; b.soldPrice = price;
  walletMove(S, local, `${b.name}: sold`, 'business');
  logLine(S, b, `Sold to ${c.forSale.buyer.name} for ${formatMoney(price, book)}.`);
  recordJournal(S, `${b.name} was sold to ${c.forSale.buyer.name} for ${formatMoney(price, book)}.`, 'career');
  return { ok: true, msg: `Sold to ${c.forSale.buyer.name} for ${formatMoney(price, book)}.` };
}

/* Closing a company: sell the gear, pay everyone what the country's notice rules say, settle or write off what is
   owed, and leave a dated line saying what happened. */
export function closeCompany(S, b, reason = 'closed by the owner') {
  const c = ensureConstruction(S, b);
  const book = companyBookCurrency(S, b);
  const money = v => formatMoney(Math.round(Number(v) || 0), book);
  let fromGear = 0;
  for (const lot of [...(b.equipment?.lots || [])]) {
    if (lot.leased) continue;
    fromGear += gearSalePrice(lot, S);
  }
  const severance = (b.staff || []).reduce((n, e) => n + Math.round((Number(severanceFor(S, b, e).amount) || 0)), 0);
  const paid = Math.min(accountBalance(b) + fromGear, severance);
  const unpaidSeverance = Math.max(0, severance - paid);
  const writtenOff = Math.round(Number(c.treasury.arrears) || 0) + Math.round(Number(b.debtLocal) || 0) + unpaidSeverance;
  b.equipment = { ...(b.equipment || {}), lots: [] };
  c.treasury.balance = 0;
  c.treasury.arrears = 0;
  b.debtLocal = 0;
  b.dead = true;
  b.deathCause = 'closed';
  b.closedYear = S.year; b.closedMonth = S.month;
  for (const e of b.staff || []) e.history = [{ year: S.year, month: S.month, text: `${b.name} closed; the post ended.` }].concat(e.history || []);
  b.staff = [];
  b.employees = 0;
  c.closed = { year: S.year, month: S.month, gearSold: fromGear, severance, severancePaid: paid, writtenOff, reason };
  logLine(S, b, `Closed in ${MONTH_LABEL(S.month)} ${S.year}: gear sold for ${money(fromGear)}, ${money(paid)} of leaving pay paid, ${money(writtenOff)} written off.`);
  recordJournal(S, `${b.name} closed: gear sold for ${money(fromGear)}, ${money(paid)} leaving pay paid, ${money(writtenOff)} written off as a loss.`, 'career');
  return { ok: true, msg: `${b.name} is closed. Gear sold for ${money(fromGear)}; ${money(paid)} of leaving pay went to the team; ${money(writtenOff)} was written off.` };
}

/* The ladder a company that cannot pay is offered: every way out, with what it costs, before the click. */
export function recoveryOptions(S, b) {
  const c = ensureConstruction(S, b);
  const gap = companyShortfall(S, b);
  if (gap.needed <= 0) return [];
  const book = companyBookCurrency(S, b);
  const money = v => formatMoney(Math.round(Number(v) || 0), book);
  const out = [];
  const after = companyRunway(S, b, gap.needed);
  const left = Math.max(0, Math.round(Number(c.treasury.balance) || 0) + gap.needed - gap.owed);
  out.push({
    code: 'topup',
    short: `Clears ${money(gap.owed)} owed · leaves ${money(left)} · ${after.billMonths == null ? 'no bills yet' : after.billMonths < 1 ? 'under a month of bills' : `${Math.floor(after.billMonths)} months of bills`}`,
    text: `Put ${money(gap.needed)} in from your own cash: it clears the ${money(gap.owed)} owed and leaves ${money(left)}, which covers ${after.billMonths == null ? 'no bills yet' : after.billMonths < 1 ? 'less than a month' : `about ${Math.floor(after.billMonths)} month${Math.floor(after.billMonths) === 1 ? '' : 's'}`} of wages and bills at ${money(gap.bills)} a month.`,
    label: `Put in ${money(gap.needed)}`, action: 'cc-topup'
  });
  const payroll = (b.staff || []).reduce((n, e) => n + (Number(e.wageLocal) || 0), 0);
  if (payroll > 0) {
    out.push({
      code: 'cut',
      short: `Saves ${money(Math.round(payroll * 0.1))} a month · morale falls`,
      text: `Cut every wage 10%: about ${aboutMoney(Math.round(payroll * 0.1), book)} a month saved, and morale falls across the team.`,
      label: 'Cut wages 10%', action: 'cc-cut-wages'
    });
  }
  const sellable = (b.equipment?.lots || []).filter(l => !l.leased);
  if (sellable.length) {
    const total = sellable.reduce((n, l) => n + gearSalePrice(l, S), 0);
    out.push({
      code: 'sell-gear',
      short: `${money(total)} for ${sellable.length} item${sellable.length === 1 ? '' : 's'} · nothing left to work with`,
      text: `Sell the gear at what is left in it: ${money(total)} for ${sellable.length} item${sellable.length === 1 ? '' : 's'}, and no machine to work with afterwards.`,
      label: `Sell gear for ${money(total)}`, action: 'cc-sell-gear'
    });
  }
  const terms = businessLoanTerms(S, Math.max(1, gap.needed), { typeId: b.typeId });
  const totalRepay = Math.round(terms.monthlyPayment * terms.months);
  const credit = Math.round(Number(S.money?.creditScore) || 0);
  const creditOk = credit >= terms.reqScore;
  out.push({
    code: 'loan',
    short: `${money(terms.monthlyPayment)}/month · ${terms.months} months · ${money(totalRepay)} back · ${(terms.annualRate * 100).toFixed(1)}% APR`,
    text: `Bank loan of ${money(gap.needed)}: ${money(terms.monthlyPayment)} a month for ${terms.months} months, ${money(totalRepay)} back in all at ${(terms.annualRate * 100).toFixed(1)}% APR (${terms.source}). It needs credit ${terms.reqScore}; yours is ${credit}.`,
    label: `Borrow ${money(gap.needed)}`,
    action: 'cc-loan',
    requirement: { what: 'credit', need: terms.reqScore, have: credit, met: creditOk }
  });
  const last = lastResortTerms(S, Math.max(1, gap.needed));
  out.push({
    code: 'loan-last',
    short: `${money(last.monthlyPayment)}/month · ${last.months} months · ${money(last.total)} back · ${(last.annualRate * 100).toFixed(1)}% APR`,
    text: `Lender of last resort: ${money(gap.needed)} at ${(last.annualRate * 100).toFixed(1)}% APR over ${last.months} months: ${money(last.monthlyPayment)} a month, ${money(last.total)} back in all. No credit check, and it costs far more than the bank: ${last.source}.`,
    label: `Borrow ${money(gap.needed)} at ${(last.annualRate * 100).toFixed(1)}%`,
    action: 'cc-loan-last'
  });
  const closing = closeCosts(S, b);
  out.push({
    code: 'close',
    short: `Gear ${money(closing.fromGear)} · leaving pay ${money(closing.severance)} · ${money(closing.writtenOff)} written off`,
    text: `Close the company: gear sold for ${money(closing.fromGear)}, ${money(closing.severance)} of leaving pay, ${money(closing.writtenOff)} written off. It stops here and the record says so.`,
    label: 'Close the company', action: 'cc-close'
  });
  return out;
}

function closeCosts(S, b) {
  const c = ensureConstruction(S, b);
  let fromGear = 0;
  for (const lot of (b.equipment?.lots || [])) if (!lot.leased) fromGear += gearSalePrice(lot, S);
  const severance = (b.staff || []).reduce((n, e) => n + Math.round((Number(severanceFor(S, b, e).amount) || 0)), 0);
  const paid = Math.min(accountBalance(b) + fromGear, severance);
  return { fromGear, severance, paid, writtenOff: Math.round(Number(c.treasury.arrears) || 0) + Math.round(Number(b.debtLocal) || 0) + Math.max(0, severance - paid) };
}

/* The lender of last resort: no credit check, a much higher rate and a shorter term, priced off the country's own
   deposit rate plus 20 points. It is plainly worse than the bank loan and says so. */
export const LAST_RESORT_SPREAD = 0.20;
export const LAST_RESORT_MONTHS = 12;
export function lastResortTerms(S, amountLocal) {
  const countryId = S.country;
  const rates = eraDepositRates(countryId, S.year);
  const annualRate = Number((Number(rates.cd1Yr) + LAST_RESORT_SPREAD).toFixed(4));
  const amt = Math.max(0, Math.round(Number(amountLocal) || 0));
  const months = LAST_RESORT_MONTHS;
  const r = annualRate / 12;
  const monthlyPayment = r > 0 ? Math.round((amt * r) / (1 - Math.pow(1 + r, -months))) : Math.round(amt / months);
  return {
    annualRate, months, monthlyPayment, amount: amt,
    total: Math.round(monthlyPayment * months),
    source: `the ${(Number(rates.cd1Yr) * 100).toFixed(1)}% one-year deposit rate in ${S.year} plus 20 points`
  };
}

export function takeLastResortLoan(S, b) {
  const gap = companyShortfall(S, b);
  if (gap.needed <= 0) return { ok: false, msg: 'Nothing is short in the company account this month.' };
  const t = lastResortTerms(S, gap.needed);
  const loan = {
    id: nextId(S, 'loan'),
    label: `Lender of last resort, ${b.name} (12m)`,
    balance: t.amount,
    monthlyPayment: t.monthlyPayment,
    annualRate: t.annualRate,
    remainingMonths: t.months,
    country: S.country,
    missedMonths: 0,
    purpose: 'business',
    businessId: b.id,
    assetKind: 'business',
    productId: null,
    lastResort: true
  };
  S.money.loans = S.money.loans || [];
  S.money.loans.push(loan);
  const c = ensureConstruction(S, b);
  const book = companyBookCurrency(S, b);
  const owed = Math.round(Number(c.treasury.arrears) || 0);
  const paid = Math.min(owed, t.amount);
  if (paid > 0) {
    c.treasury.arrears = Math.max(0, owed - paid);
    if (c.treasury.arrears === 0) c.treasury.arrearsMonths = 0;
  }
  c.treasury.balance = accountBalance(b) + (t.amount - paid);
  c.treasury.paidIn = Math.round((Number(c.treasury.paidIn) || 0) + t.amount);
  logLine(S, b, `Borrowed ${formatMoney(t.amount, book)} from a lender of last resort at ${(t.annualRate * 100).toFixed(1)}% over ${t.months} months.`);
  recordJournal(S, `${b.name} borrowed ${formatMoney(t.amount, book)} from a lender of last resort at ${(t.annualRate * 100).toFixed(1)}%: ${formatMoney(t.monthlyPayment, book)} a month for ${t.months} months.`, 'money');
  return { ok: true, msg: `Borrowed ${formatMoney(t.amount, book)} at ${(t.annualRate * 100).toFixed(1)}%. ${formatMoney(t.monthlyPayment, book)} a month for ${t.months} months, ${formatMoney(t.total, book)} in all.`, terms: t };
}

/* A loan that goes straight to the shortfall: taken on the player's credit, moved into the company, arrears paid. */
export function loanCoverShortfall(S, b) {
  const gap = companyShortfall(S, b);
  if (gap.needed <= 0) return { ok: false, msg: 'Nothing is short in the company account this month.' };
  const taken = takeBusinessLoan(S, b, gap.needed, { typeId: b.typeId });
  if (!taken.ok) return taken;
  const moved = moveIntoCompany(S, b, gap.needed);
  if (!moved.ok) return moved;
  return { ok: true, msg: `${taken.msg} It went straight into the company and cleared what was owed.` };
}
