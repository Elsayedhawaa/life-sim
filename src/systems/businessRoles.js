import{renderPortraitSvg}from '../ui/portraits.js';
import{STAFF_BENEFITS,employeeBenefitsCost,benefitsCost}from './businessBenefits.js';
import{staffPreference,fulfillEmployeeRequest,staffActionQuote,employeePerson}from './businessPeople.js';
import{shopOwnMoney}from './businessCatalog.js';
/* ============================================================================
   World Life 2.0 — Business Roles, Real (v2.17 W3, §4)
   Hiring in real positions with real titles and real effects.
   ----------------------------------------------------------------------------
   MODEL — every role moves a REAL number in the next month's P&L:
   - Quality q = (effectiveSkill - 50) / 50, in [-1, +1]. Skill 50 is
     break-even: an average worker keeps the place running and adds
     nothing. Skill 80 helps, skill 40 hurts a little, skill 20 hurts
     a lot. Fit shifts effective skill: good fit +5, poor fit -5.
   - Money channels (revenueAdd / costAdd) are fractions of the
     business's monthlyRev, so a role's effect scales with the size of
     the business instead of being a made-up flat figure. A chef in a
     kiosk moves less money than a chef in a big restaurant — same
     skill, same percentages, real scale.
   - revenueMult channels multiply together across staff; every other
     channel adds. repeatRateDelta moves the share of customers who
     come back (0..1); moraleDelta moves the team's morale.
   - A dishonest money-handler (cashier / bookkeeper / accountant with
     emp.dishonest === true) STEALS: costAdd up 2% of monthlyRev.
     makeEmployee derives dishonesty at hire from the draws already
     made (poor fit + low skill, businessStaff.js); the player sees
     it as a till that never adds up, in the staff list and in the
     P&L notes — and firing the thief stops it.
   CONTRACT (W2's fold reads this, this file only stamps it):
   - roleEffects(S, biz) -> { revenueMult, revenueAdd, costAdd,
       repeatRateDelta, moraleDelta, notes } — PURE: reads the current
       staff, returns what the staff does this month, mutates nothing.
       Defaults: revenueMult 1, revenueAdd 0, costAdd 0,
       repeatRateDelta 0, moraleDelta 0, notes [].
   - stampMonthEffects(S, biz) -> the same object, stored on
       biz.monthEffects. Action functions below stamp after every
       change (hire / fire / train / promote / quit / seed). NEVER
       write the P&L directly here; never touch the settlement.
   - Notes are plain words for the P&L breakdown, one per person
       whose effect is big enough to matter (|q| >= 0.1 or dishonest):
       "Chef Amira: regulars coming back (+4%), prices hold (+3%)".
   TRAINING: +8 skill, costs half a month's wage, skill caps at 95.
   PROMOTION: needs skill >= 60, target role must be one this business
   type hires; wage rises to the new role's wage, morale +10 (a
   promotion feels good), effect grows because the role is bigger.
   ========================================================================== */

import { clamp } from '../core/rng.js';
import { recordJournal, walletMove } from '../core/schema.js';
import {convertCurrency} from '../data/economy.js';
import { formatMoney } from '../data/countries.js';
import {
  ensureStaffArray, staffRolesForType, roleWageLocal, hireWageFor
} from './businessStaff.js';

/* ------------------------------------------------------------------ */
/* Effect table — one row per role. Coefficients are per unit q.       */
/* Money coefficients are fractions of biz.monthlyRev.                */
/* ------------------------------------------------------------------ */
/* Channels: repeatRate (0..1), revenueMult (multiplier delta),
   revenueAdd (fraction of monthlyRev), costAdd (fraction of
   monthlyRev; negative = saves money), moraleDelta (morale points). */
export const ROLE_EFFECTS = {
  /* Food — the chef is the food: regulars and price tolerance. */
  chef:      { repeatRate: 0.06, revenueMult: 0.03, revenueAdd: 0,    costAdd: 0,     moraleDelta: 0, verb: 'cooks, food quality brings regulars back and lets prices hold' },
  baker:     { repeatRate: 0.04, revenueMult: 0.02, revenueAdd: 0.02, costAdd: 0,     moraleDelta: 0, verb: 'bakes, fresh goods bring regulars back' },
  barista:   { repeatRate: 0.03, revenueMult: 0.01, revenueAdd: 0.03, costAdd: 0,     moraleDelta: 0, verb: 'makes the coffee, regulars come back for a good cup' },
  waiter:    { repeatRate: 0,    revenueMult: 0.02, revenueAdd: 0.08, costAdd: 0,     moraleDelta: 0, verb: 'serves tables, more covers a night, faster service' },
  /* Money-handling — the till, the books. */
  cashier:   { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.02, costAdd: -0.03, moraleDelta: 0, verb: 'runs the till, a tight till stops theft and keeps the queue moving' },
  bookkeeper:{ repeatRate: 0,    revenueMult: 0,    revenueAdd: 0,    costAdd: -0.04, moraleDelta: 0, verb: 'keeps the books, fewer tax mistakes and late fees' },
  accountant:{ repeatRate: 0,    revenueMult: 0,    revenueAdd: 0,    costAdd: -0.04, moraleDelta: 0, verb: 'does the accounts, clients stay with an accountant they trust, and the books have fewer tax mistakes' },
  /* Reach and customers. */
  driver:    { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.06, costAdd: 0,     moraleDelta: 0, verb: 'drives deliveries, further reach, more orders' },
  marketing: { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.08, costAdd: 0,     moraleDelta: 0, verb: 'brings in new customers, word gets out' },
  sales:     { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.08, costAdd: 0,     moraleDelta: 0, verb: 'sells, more customers walk out with something' },
  agent:     { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.08, costAdd: 0,     moraleDelta: 0, verb: 'brings in clients, more deals closed' },
  /* The place itself. */
  security:{repeatRate:0,revenueMult:0,revenueAdd:0,costAdd:0,moraleDelta:0,verb:'protects the place, reduces robbery losses'},
  cleaner:   { repeatRate: 0.02, revenueMult: 0.01, revenueAdd: 0,    costAdd: 0,     moraleDelta: 0, verb: 'keeps the place clean, customers notice, and come back' },
  manager:   { repeatRate: 0,    revenueMult: 0.04, revenueAdd: 0,    costAdd: 0,     moraleDelta: 5, verb: 'runs the team, better service and a steadier crew' },
  /* Front of house. */
  receptionist: { repeatRate: 0.02, revenueMult: 0, revenueAdd: 0.02, costAdd: 0,     moraleDelta: 0, verb: 'greets customers, a good first minute brings them back' },
  /* Skilled work — the work itself is the product. */
  developer: { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.07, costAdd: 0,     moraleDelta: 0, verb: 'builds the product, better work, more paying customers' },
  designer:  { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.06, costAdd: 0,     moraleDelta: 0, verb: 'designs, better work wins more clients' },
  teacher:   { repeatRate: 0.02, revenueMult: 0,    revenueAdd: 0.06, costAdd: 0,     moraleDelta: 0, verb: 'teaches, students stay and tell their friends' },
  stylist:   { repeatRate: 0.02, revenueMult: 0,    revenueAdd: 0.06, costAdd: 0,     moraleDelta: 0, verb: 'cuts and styles, happy clients rebook' },
  trainer:   { repeatRate: 0.02, revenueMult: 0,    revenueAdd: 0.06, costAdd: 0,     moraleDelta: 0, verb: 'trains clients, members renew' },
  pharmacist:{ repeatRate: 0.01, revenueMult: 0,    revenueAdd: 0.05, costAdd: 0,     moraleDelta: 0, verb: 'serves patients, trusted advice brings them back' },
  doctor:    { repeatRate: 0.02, revenueMult: 0,    revenueAdd: 0.06, costAdd: 0,     moraleDelta: 0, verb: 'treats patients, good care brings them back' },
  dentist:   { repeatRate: 0.02, revenueMult: 0,    revenueAdd: 0.06, costAdd: 0,     moraleDelta: 0, verb: 'treats patients, good care brings them back' },
  vet:       { repeatRate: 0.02, revenueMult: 0,    revenueAdd: 0.06, costAdd: 0,     moraleDelta: 0, verb: 'treats animals, owners come back' },
  physio:    { repeatRate: 0.02, revenueMult: 0,    revenueAdd: 0.06, costAdd: 0,     moraleDelta: 0, verb: 'treats patients, good care brings them back' },
  nurse:     { repeatRate: 0.02, revenueMult: 0,    revenueAdd: 0.04, costAdd: 0,     moraleDelta: 0, verb: 'looks after patients, good care brings them back' },
  lawyer:    { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.07, costAdd: 0,     moraleDelta: 0, verb: 'wins cases, clients come back and recommend the firm' },
  paralegal: { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.04, costAdd: -0.01, moraleDelta: 0, verb: 'does the casework, fewer mistakes, faster files' },
  architect: { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.06, costAdd: 0,     moraleDelta: 0, verb: 'designs, a good plan wins the client the next project too' },
  consultant:{ repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.07, costAdd: 0,     moraleDelta: 0, verb: 'advises clients, good advice brings them back' },
  technician:{ repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.05, costAdd: -0.01, moraleDelta: 0, verb: 'does the technical work, jobs done right, fewer callbacks' },
  dispatcher:{ repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.04, costAdd: -0.01, moraleDelta: 0, verb: 'runs the routes, vans on time, fewer wasted trips' },
  packager:  { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.03, costAdd: -0.01, moraleDelta: 0, verb: 'packs orders, fewer mistakes, faster dispatch' },
  assistant: { repeatRate: 0.01, revenueMult: 0,    revenueAdd: 0.04, costAdd: 0,     moraleDelta: 0, verb: 'helps out, errands, paperwork, whatever the day needs' },
  worker:    { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.04, costAdd: 0,     moraleDelta: 0, verb: 'does the shift work. The day runs because they are there' },
  dishwasher:{ repeatRate: 0.01, revenueMult: 0,    revenueAdd: 0.01, costAdd: 0,     moraleDelta: 0, verb: 'keeps the dishes moving. A backed-up kitchen loses tables' },
  nanny:     { repeatRate: 0.01, revenueMult: 0,    revenueAdd: 0.04, costAdd: 0,     moraleDelta: 0, verb: 'looks after the children, parents trust the place' },
  director:  { repeatRate: 0,    revenueMult: 0.04, revenueAdd: 0,    costAdd: 0,     moraleDelta: 5, verb: 'runs the business, better decisions, steadier crew' },
  executive: { repeatRate: 0,    revenueMult: 0.04, revenueAdd: 0,    costAdd: 0,     moraleDelta: 5, verb: 'runs the business, better decisions, steadier crew' },
  head:      { repeatRate: 0,    revenueMult: 0.04, revenueAdd: 0,    costAdd: 0,     moraleDelta: 5, verb: 'runs the business, better decisions, steadier crew' },
  cto:       { repeatRate: 0,    revenueMult: 0.04, revenueAdd: 0,    costAdd: 0,     moraleDelta: 5, verb: 'runs the technology, better product, steadier crew' },
  cfo:       { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0,    costAdd: -0.04, moraleDelta: 5, verb: 'runs the money, fewer mistakes, steadier crew' },
  weaver:    { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.05, costAdd: 0,     moraleDelta: 0, verb: 'weaves, better cloth sells for more' },
  typesetter:{ repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.04, costAdd: 0,     moraleDelta: 0, verb: 'sets the print, clean work, happy customers' },
  photographer: { repeatRate: 0, revenueMult: 0,   revenueAdd: 0.06, costAdd: 0,     moraleDelta: 0, verb: 'takes the photos, good shots bring clients back' },
  /* Anything else a type hires: the work itself is the product. */
  _generic:  { repeatRate: 0,    revenueMult: 0,    revenueAdd: 0.05, costAdd: 0,     moraleDelta: 0, verb: 'does the work, good work brings more business' }
};

export const MONEY_HANDLING_ROLES = ['cashier', 'bookkeeper', 'accountant'];
/* A dishonest money-handler steals 2% of monthly revenue a month. */
export const THEFT_FRACTION = 0.02;

export function roleEffectSpec(role) {
  return ROLE_EFFECTS[String(role || '').toLowerCase()] || ROLE_EFFECTS._generic;
}

/* v2.22 GAME DESIGN (mine, unsourced; NEW LIVES ONLY, gated on
   S.rules.repeatCap so old saves keep their numbers): professional
   service work is relationship work — a client who trusts their
   accountant or lawyer comes back year after year, the same way a
   patient returns to a good doctor (the medical rows above already
   carry repeatRate 0.02). Without a channel here a firm had no way
   to hold clients but the monthly profit verdict: two bad months
   started a spiral no staff could dig out of (probe at b28b820:
   accounting_firm seed 23 bled repeat customers from 48% to 12% and
   closed at month 20, seed 19 followed the same slope). Values sit
   at or under the food/medical rows — the partner (accountant,
   lawyer) holds the relationship, the support roles hold it less.
   Symmetric in skill like every role: a BAD professional loses
   clients at the same rate, so a poor firm still fails. */
const PRO_REPEAT_V222 = { accountant: 0.03, lawyer: 0.03, consultant: 0.02, architect: 0.02, paralegal: 0.01 };

function repeatSpecFor(S, role, spec) {
  const base = spec.repeatRate || 0;
  if (!S?.rules?.repeatCap) return base;
  return Math.max(base, PRO_REPEAT_V222[String(role || '').toLowerCase()] || 0);
}

/* Plain-words hire blurb for a role — what the button says BEFORE the
   player hires. Used by the staff section in businessStaff.js. */
export function roleHireBlurb(role) {
  const spec = roleEffectSpec(role);
  const label = roleLabel(role);
  return `${label}, ${spec.verb}`;
}

export function roleLabel(role) {
  const r = String(role || '').toLowerCase();
  if (r === 'marketing') return 'Marketing person';
  if (r === 'bookkeeper') return 'Bookkeeper';
  return r.charAt(0).toUpperCase() + r.slice(1);
}

/* Effective skill: fit moves it a little (good fit +5, poor fit -5). */
export function effectiveSkill(emp) {
  const base = Number(emp?.skill) || 0;
  const fit = emp?.fit || 'average';
  return clamp(base + (fit === 'good' ? 5 : fit === 'poor' ? -5 : 0), 0, 100);
}

/* Quality: -1 (skill 0) .. 0 (skill 50, break-even) .. +1 (skill 100). */
export function roleQuality(emp) {
  return (effectiveSkill(emp) - 50) / 50;
}

function pctStr(x) {
  const n = Math.round(x * 100);
  return `${n > 0 ? '+' : ''}${n}%`;
}

/* One employee's contribution this month. Pure.
   v2.20 I3 — the MONEY channels scale on ABSOLUTE skill, not on
   deviation from 50: the old q = (skill − 50) / 50 made an average
   worker contribute ~nothing (a skill-51 cashier added +9 EGP to a
   stall taking 20,900). A worker doing the job produces output; skill
   scales how much: s = 0.5 + skill/100 (0.5 at skill 0, 1.0 at skill
   50, 1.5 at skill 100), so the same skill-51 cashier now adds
   1.01 × 0.02 × 20,900 ≈ 422 EGP and saves 1.01 × 0.03 × 20,900 ≈
   633 EGP on the till. The STATE channels (repeat rate, morale) stay
   on deviation-from-50 on purpose: they land EVERY month, so an
   absolute scale would ratchet them — an average chef would add
   regulars every month until the rate pinned at 1.0, an average
   manager would lift morale every month until it pinned at 100.
   Average stays neutral there; skill moves the money. */
/* v772 - ASSUMPTIONS, LABELLED: the most a whole roster can add to a trade's takings, and the most it can take off its costs, each as
   a share of the row's own takings. Not sourced; a source for what staff add to a trade replaces them. */
export const ROLE_REVENUE_ADD_CEILING = 0.15;
export const ROLE_COST_SAVING_CEILING = 0.10;
export function roleEffectForEmployee(S, biz, emp) {
  const spec = roleEffectSpec(emp?.role);
  const q = roleQuality(emp);
  const skill=effectiveSkill(emp);
  const s=skill<35?(skill-35)/35:0.5+skill/100;
  const base = Math.max(0, Number(biz?.monthlyRev) || 0);
  const revenueMult = 1 + s * (spec.revenueMult || 0);
  const revenueAdd = Math.round(s * (spec.revenueAdd || 0) * base);
  let costAdd = Math.round(s * (spec.costAdd || 0) * base);
  const repeatRateDelta = q * repeatSpecFor(S, emp?.role, spec);
  const moraleDelta = q * (spec.moraleDelta || 0);
  const dishonest = emp?.dishonest === true && MONEY_HANDLING_ROLES.includes(String(emp.role || '').toLowerCase());
  if(dishonest)costAdd=Math.max(0,costAdd)+Math.round(THEFT_FRACTION*base);
  return {
    revenueMult, revenueAdd, costAdd, repeatRateDelta, moraleDelta,
    dishonest, quality: q, note: personEffectText(S, biz, emp, { revenueMult, revenueAdd, costAdd, repeatRateDelta, moraleDelta, dishonest, quality: q })
  };
}

/* v2.22 — the repeat note names who comes back for each trade. */
const REPEAT_NOTE_NOUN = { accountant: 'clients', bookkeeper: 'clients', lawyer: 'clients', paralegal: 'clients', consultant: 'clients', architect: 'clients', agent: 'clients', vet: 'clients', stylist: 'clients', doctor: 'patients', dentist: 'patients', physio: 'patients', nurse: 'patients', teacher: 'students', trainer: 'members' };

/* Plain-words line for one person: what they do for the business.
   Used by the staff list and by the P&L notes (same words, one source). */
export function personEffectText(S, biz, emp, precomputed) {
  const c = precomputed || roleEffectForEmployee(S, biz, emp);
  const name = emp?.name || 'This employee';
  const label = roleLabel(emp?.role);
  const base = Math.max(0, Number(biz?.lastPL?.revenue) || Number(biz?.monthlyRev) || 0);
  const parts = [];
  if (Math.abs(c.repeatRateDelta) >= 0.005) {
    /* v2.22 — name who actually comes back: clients for a firm,
       patients for a practice, members for a gym, students for a
       school. "Regulars" stays for shops and food. */
    const noun = REPEAT_NOTE_NOUN[String(emp?.role || '').toLowerCase()] || 'regulars';
    parts.push(c.repeatRateDelta > 0
      ? `${noun} coming back (${pctStr(c.repeatRateDelta)})`
      : `${noun} drifting away (${pctStr(c.repeatRateDelta)})`);
  }
  if (Math.abs(c.revenueMult - 1) >= 0.005) {
    parts.push(c.revenueMult > 1
      ? `customers pay a little more (${pctStr(c.revenueMult - 1)})`
      : `customers put off by the service (${pctStr(c.revenueMult - 1)})`);
  }
  if (base > 0 && Math.abs(c.revenueAdd) >= Math.max(1, base * 0.005)) {
    parts.push(c.revenueAdd > 0
      ? `brings in extra sales (${pctStr(c.revenueAdd / base)})`
      : `loses sales (${pctStr(c.revenueAdd / base)})`);
  }
  if (base > 0 && Math.abs(c.costAdd) >= Math.max(1, base * 0.005)) {
    parts.push(c.costAdd < 0
      ? `saves on costs (${pctStr(c.costAdd / base)})`
      : `costs extra (${pctStr(c.costAdd / base)})`);
  }
  if (Math.abs(c.moraleDelta) >= 1) {
    parts.push(c.moraleDelta > 0 ? 'lifts the team' : 'drags the team down');
  }
  if (emp?.role === 'security') {
    /* Same formulas as tickBusinessSafety: robbery chance 4% x (1 - skill/120), loss 5% of monthly sales x (1 - skill/120). Random, so the guard shows up in the books only in a month a robbery happens. */
    const k = 1 - Math.max(0, Math.min(100, Number(emp.skill) || 0)) / 120;
    parts.push(`cuts robbery risk to about ${(4 * k).toFixed(1)}% a month (from 4%) and the loss to ${(5 * k).toFixed(1)}% of monthly sales (from 5%). It only shows in the books in a month a robbery happens`);
  }
  if (c.dishonest) {
    parts.push('the till never adds up, money is going missing');
  }
  /* v2.20 I4 — an average worker adds nothing, and the row already
     shows their name, role, wage, skill and morale: a line that says
     "no gain, no loss" is dead text, so nothing is printed for them
     (the staff list skips the empty line). */
  if (parts.length === 0) {
    return '';
  }
  return `${label} ${name}: ${parts.join(', ')}.`;
}

/* The monthEffects object for the business's CURRENT staff. PURE —
   reads staff and monthlyRev, mutates nothing. revenueMults multiply
   together, everything else adds. */
export function roleEffects(S, biz) {
  const staff = Array.isArray(biz?.staff) ? biz.staff : [];
  const out = { revenueMult: 1, revenueAdd: 0, costAdd: 0, repeatRateDelta: 0, moraleDelta: 0, notes: [] };
  /* v772 RULING (parent, 6 Dec 2026): A ROSTER'S GAIN DIMINISHES PER EXTRA HAND OF ONE KIND AND CANNOT PASS A CEILING.
     Each role's extra sales and cost saving were a flat share of the row's takings with no diminishing return and no ceiling, so
     ten people lifted a US logistics company's takings by a third and cut a pharmacy's costs by a fifth out of headcount alone: the
     reach-compounding fault again. For a business launched under v772 (roleCeilingV772) the nth person of the same role counts
     1/n of their gain, and the whole roster's extra sales and cost saving are bounded at a share of the row's takings. Costs that
     a person ADDS (theft, overpay) are not diminished or capped. THE TWO CEILINGS ARE ASSUMPTIONS, NOT SOURCED FIGURES: no repo
     source gives what a whole roster adds to a trade's takings, so they are set and labelled as such until one is cited.
     A business launched before v772 keeps the uncapped sums it has always had. */
  const capped = biz && biz.roleCeilingV772 === true;
  const seenRole = {};
  let rawRevAdd = 0, rawSave = 0, posCost = 0;
  for (const emp of staff) {
    const c0 = roleEffectForEmployee(S, biz, emp);
    const roleKey = String((emp && emp.role) || '').toLowerCase();
    seenRole[roleKey] = (seenRole[roleKey] || 0) + 1;
    const w = capped ? 1 / seenRole[roleKey] : 1;
    const c = capped ? { ...c0, revenueAdd: c0.revenueAdd > 0 ? Math.round(c0.revenueAdd * w) : c0.revenueAdd, costAdd: c0.costAdd < 0 ? Math.round(c0.costAdd * w) : c0.costAdd } : c0;
    if (c.revenueAdd > 0) rawRevAdd += c.revenueAdd;
    if (c.costAdd < 0) rawSave += c.costAdd; else posCost += c.costAdd;
    out.revenueMult *= c.revenueMult;
    out.revenueAdd += c.revenueAdd;
    out.costAdd += c.costAdd;
    out.repeatRateDelta += c.repeatRateDelta;
    out.moraleDelta += c.moraleDelta;
    if (Math.abs(c.quality) >= 0.1 || c.dishonest) {
      /* v2.20 I4 — never push an empty note into the P&L notes. */
      if (c.note) out.notes.push(c.note);
    }
  }
  out.revenueMult = Number(out.revenueMult.toFixed(4));
  if (capped) {
    const baseRev = Math.max(0, Number(biz?.monthlyRev) || 0);
    const revCeil = Math.round(ROLE_REVENUE_ADD_CEILING * baseRev), saveCeil = Math.round(ROLE_COST_SAVING_CEILING * baseRev);
    const negRevAdd = out.revenueAdd - rawRevAdd;
    const revAdd = Math.min(rawRevAdd, revCeil), save = Math.max(rawSave, -saveCeil);
    out.revenueAdd = revAdd + negRevAdd;
    out.costAdd = save + posCost;
    out.roleCeilingHit = (rawRevAdd > revCeil) || (rawSave < -saveCeil);
    if (baseRev > 0 && (revAdd > 0 || save < 0)) {
      /* v772 - THE SENTENCE SAYS WHAT THE ROSTER DID THIS MONTH AND NOTHING ABOUT WHY IT STOPPED THERE (parent, 6 Dec 2026).
         The ceiling is an assumption, and a line that explained it would read as though it had been measured. */
      out.notes.push('The staff together: ' + (revAdd > 0 ? 'extra sales of ' + pctStr(revAdd / baseRev) + ' of takings' : '') + (revAdd > 0 && save < 0 ? ', ' : '') + (save < 0 ? 'costs down ' + pctStr(-save / baseRev) + ' of takings' : '') + '.');
    }
  }
  out.revenueAdd = Math.round(out.revenueAdd);
  out.costAdd = Math.round(out.costAdd);
  /* v554 — THE BASE IS REMEMBERED WITH THE EFFECT. A role's money is a share of the month's takings, and it was
     priced on biz.monthlyRev, the business's own stored baseline. A catalogue business no longer settles on that
     baseline (it sells what its catalogue sells), so the settlement re-prices these two figures on the takings it
     actually made. Without this a corner shop billed a 26,571 "staff saving" and 106,514 of "extra sales" against
     3,091 of real trade, because the share was taken off a number five times the shop's sales. */
  out._roleBase = Math.max(0, Number(biz?.monthlyRev) || 0);
  out.repeatRateDelta = Number(out.repeatRateDelta.toFixed(4));
  out.moraleDelta = Number(out.moraleDelta.toFixed(1));
  return out;
}

/* Stamp the current staff effect onto the business for W2's fold to
   read at settlement. Call after every staff change.
   v2.17 merge fix — a plain replace would wipe any operations effect
   the player already stamped this month (marketing, overtime), so the
   stamp is a DELTA: it removes the role contribution stamped last
   time and adds the fresh one, leaving everything else in the object
   alone. biz._lastRoleEffects is cleared by the settlement fold when
   it clears monthEffects, so a stale previous month can never be
   subtracted from a fresh month. */
export function stampMonthEffects(S, biz) {
  if (!biz) return null;
  const fresh = roleEffects(S, biz);
  const prev = (biz._lastRoleEffects && typeof biz._lastRoleEffects === 'object') ? biz._lastRoleEffects : null;
  const me = (biz.monthEffects && typeof biz.monthEffects === 'object')
    ? biz.monthEffects
    : { revenueMult: 1, revenueAdd: 0, costAdd: 0, repeatRateDelta: 0, moraleDelta: 0, notes: [] };
  if (prev && biz.monthEffects) {
    /* Remove the old role contribution, add the fresh one. */
    me.revenueMult = ((Number(me.revenueMult) || 1) / (Number(prev.revenueMult) || 1)) * fresh.revenueMult;
    me.revenueAdd = (Number(me.revenueAdd) || 0) - (Number(prev.revenueAdd) || 0) + fresh.revenueAdd;
    me.costAdd = (Number(me.costAdd) || 0) - (Number(prev.costAdd) || 0) + fresh.costAdd;
    me._roleRevAdd = fresh.revenueAdd;
    me._roleCostAdd = fresh.costAdd;
    me._roleBase = fresh._roleBase;
    me.repeatRateDelta = (Number(me.repeatRateDelta) || 0) - (Number(prev.repeatRateDelta) || 0) + fresh.repeatRateDelta;
    me.moraleDelta = (Number(me.moraleDelta) || 0) - (Number(prev.moraleDelta) || 0) + fresh.moraleDelta;
    const prevNames = Array.isArray(prev.staffNames) ? prev.staffNames : [];
    me.notes = (me.notes || []).filter(n =>
      !(prev.notes || []).includes(n) &&
      !prevNames.some(nm => typeof n === 'string' && n.includes(' ' + nm + ':')));
    me.notes.push(...(fresh.notes || []));
  } else {
    /* Fresh slate (first stamp, or a new month): merge the fresh role
       effects in, keeping any operations effects already stamped. */
    me.revenueMult = (Number(me.revenueMult) || 1) * fresh.revenueMult;
    me.revenueAdd = (Number(me.revenueAdd) || 0) + fresh.revenueAdd;
    me.costAdd = (Number(me.costAdd) || 0) + fresh.costAdd;
    me._roleRevAdd = fresh.revenueAdd;
    me._roleCostAdd = fresh.costAdd;
    me._roleBase = fresh._roleBase;
    me.repeatRateDelta = (Number(me.repeatRateDelta) || 0) + fresh.repeatRateDelta;
    me.moraleDelta = (Number(me.moraleDelta) || 0) + fresh.moraleDelta;
    me.notes.push(...(fresh.notes || []));
  }
  biz.monthEffects = me;
  biz._lastRoleEffects = {
    revenueMult: fresh.revenueMult, revenueAdd: fresh.revenueAdd, costAdd: fresh.costAdd,
    /* v891 - THE BASE TRAVELS WITH THE EFFECT. This stamp dropped _roleBase, _roleRevAdd and _roleCostAdd, so from the second
       month onward the settlement had no base to re-price against and used 1, so a corner shop's till saving stayed priced on
       its REFERENCE takings (1,906,250) while the shop took 471,797: 89,784 of "Staff savings" against a 46,000 payroll. The
       three fields are what v554 and v838 need to price the roster's share on the month it actually traded. */
    _roleBase: Number(fresh._roleBase) || 0,
    _roleRevAdd: Number(fresh.revenueAdd) || 0,
    _roleCostAdd: Number(fresh.costAdd) || 0,
    repeatRateDelta: fresh.repeatRateDelta, moraleDelta: fresh.moraleDelta,
    notes: [...(fresh.notes || [])],
    staffNames: (Array.isArray(biz.staff) ? biz.staff : []).map(e => e.name).filter(Boolean)
  };
  return biz.monthEffects;
}

/* ------------------------------------------------------------------ */
/* Training — costs money, raises skill by a real, stated amount.      */
/* ------------------------------------------------------------------ */
/* ONE OWNER FOR THE EMPTY ROSTER LINE. The hiring desk says it, and a branch's Team tab says the same sentence when nobody is
   on its roster, so the two screens cannot drift apart. */
export const NO_STAFF_LINE = 'No staff yet, it is just you.';
export const TRAIN_SKILL_GAIN = 8;
export const TRAIN_COST_FACTOR = 0.5; /* half a month's wage */
export const TRAIN_MAX_SKILL = 95;

export function trainingCostFor(emp) {
  return Math.max(1, Math.round((Number(emp?.wageLocal) || 0) * TRAIN_COST_FACTOR));
}

export function trainBusinessEmployee(S, biz, staffId) {
  if (!biz) return { ok: false, msg: 'No business selected.' };
  const staff = ensureStaffArray(S, biz);
  const emp = staff.find(e => e.id === staffId);
  if (!emp) return { ok: false, msg: 'That employee no longer works here.' };
  if ((Number(emp.skill) || 0) >= TRAIN_MAX_SKILL) {
    return { ok: false, msg: `${emp.name} is already as good as training can make them (skill ${Math.round(emp.skill)}).` };
  }
  /* v794 - THE SHOP PAYS TO TRAIN ITS OWN PEOPLE, IN ITS OWN MONEY. The course was priced in the shop's country and then taken
     out of the household wallet in the player's currency, so a Manchester course left a UK shop's books untouched and left his
     Egyptian cash lighter, and the button on a pound card quoted Egyptian pounds. The cost is the shop's cost, so it comes out
     of the shop's own money (capital plus what it has kept) in the shop's currency, and a shop that cannot afford it says so
     instead of quietly reaching into his pocket. */
  const bookCur = biz.figuresCurrency || biz.country || S.country;
  const cost = Math.max(0, Math.round(trainingCostFor(emp)));
  const own = shopOwnMoney(biz);
  if (own < cost) {
    return { ok: false, msg: `${biz.name} has ${formatMoney(own, bookCur)} of its own money and the course costs ${formatMoney(cost, bookCur)}. Training is paid by the shop, not by you.` };
  }
  const before = Math.round(Number(emp.skill) || 0);
  biz.retainedEarnings = Math.round((Number(biz.retainedEarnings) || 0) - cost);
  emp.skill = clamp((Number(emp.skill) || 0) + TRAIN_SKILL_GAIN, 0, TRAIN_MAX_SKILL);
  const after = Math.round(emp.skill);
  fulfillEmployeeRequest(S,biz,emp,'training');
  recordJournal(S, `Sent ${emp.name} (${emp.role}) on a training course at ${biz.name} for ${formatMoney(cost, bookCur)} of the shop's money. Skill ${before} → ${after}.`, 'career');
  stampMonthEffects(S, biz);
  return { ok: true, msg: `Trained ${emp.name}: skill ${before} → ${after} (+${TRAIN_SKILL_GAIN}) for ${formatMoney(cost, bookCur)} of the shop's money.`, cost, skillGain: TRAIN_SKILL_GAIN, newSkill: after, employee: emp };
}

/* ------------------------------------------------------------------ */
/* Promotion — into a higher role, with a higher wage and a bigger     */
/* effect. Needs skill 60+ and the target role must be one this        */
/* business type hires.                                                */
/* ------------------------------------------------------------------ */
export const PROMOTION_MIN_SKILL = 60;
export const PROMOTION_MORALE_GAIN = 10;

export const PROMOTION_TARGETS = {
  waiter: ['manager'], cashier: ['manager', 'bookkeeper'], cleaner: ['waiter', 'cashier'],
  barista: ['manager'], sales: ['manager'], packager: ['dispatcher', 'manager'],
  receptionist: ['manager'], teacher: ['manager'], stylist: ['manager'],
  trainer: ['manager'], nurse: ['manager'], paralegal: ['manager'],
  technician: ['manager'], driver: ['dispatcher', 'manager'],
  developer: ['manager'], designer: ['manager'], agent: ['manager'],
  assistant: ['manager'], baker: ['manager', 'chef'], weaver: ['manager'],
  typesetter: ['manager'], photographer: ['manager'], pharmacist: ['manager'],
  bookkeeper: ['accountant', 'manager'], marketing: ['manager'],
  dispatcher: ['manager'], chef: ['manager']
};

export function promotionTargetsFor(S, biz, emp) {
  if (!emp) return [];
  const roles = staffRolesForType(biz);
  const wanted = PROMOTION_TARGETS[String(emp.role || '').toLowerCase()] || ['manager'];
  return wanted.filter(t => t !== emp.role && roles.includes(t));
}

export function promoteBusinessEmployee(S, biz, staffId, newRole) {
  if (!biz) return { ok: false, msg: 'No business selected.' };
  const staff = ensureStaffArray(S, biz);
  const emp = staff.find(e => e.id === staffId);
  if (!emp) return { ok: false, msg: 'That employee no longer works here.' };
  const targets = promotionTargetsFor(S, biz, emp);
  if (!newRole || !targets.includes(newRole)) {
    return { ok: false, msg: `${emp.name} (${emp.role}) cannot move into that role here. This business hires: ${staffRolesForType(biz).join(', ')}.` };
  }
  if ((Number(emp.skill) || 0) < PROMOTION_MIN_SKILL) {
    return { ok: false, msg: `${emp.name} needs skill ${PROMOTION_MIN_SKILL} to be promoted (now ${Math.round(emp.skill)}). Train them first.` };
  }
  const oldRole = emp.role;
  const oldWage = Number(emp.wageLocal) || 0;
  /* v223 B2 - a promotion pays the wage a hire of that role pays (hireWageFor passes the business), not the band wage. */
  const newWage = hireWageFor(S, biz, newRole);
  emp.role = newRole;
  emp.wageLocal = newWage;
  emp.morale = clamp((Number(emp.morale) || 0) + PROMOTION_MORALE_GAIN, 0, 100);
  emp.promotedFrom = oldRole;
  recordJournal(S, `Promoted ${emp.name} from ${oldRole} to ${newRole} at ${biz.name}. Wage ${formatMoney(oldWage,biz.figuresCurrency||biz.country||S.country)} → ${formatMoney(newWage,biz.figuresCurrency||biz.country||S.country)}/month; they are proud of it (morale +${PROMOTION_MORALE_GAIN}).`, 'career');
  stampMonthEffects(S, biz);
  return { ok: true, msg: `Promoted ${emp.name}: ${oldRole} → ${newRole}, wage ${formatMoney(newWage,biz.figuresCurrency||biz.country||S.country)}/month.`, oldRole, newRole, newWage, employee: emp };
}

/* ------------------------------------------------------------------ */
/* Render — the staff list: role, wage, skill and what each person    */
/* does for the business, plus hire / train / promote / fire.          */
/* Delivered for the coordinator to wire into views.js (see           */
/* INSERTION POINT below).                                             */
/* ------------------------------------------------------------------ */
/* INSERTION POINT (coordinator): src/ui/views.js, line 2229, inside
   the business card template — REPLACE the anchor line
     ${renderBusinessStaffSection(S, biz)}
   with
     ${renderStaffListHtml(S, biz)}
   and add to the views.js imports (next to the existing
   renderBusinessStaffSection import, line 106):
     import { renderStaffListHtml } from '../systems/businessRoles.js';
   renderBusinessStaffSection stays as the fallback until wired; both
   render the same staff and the same hire actions (biz-hire /
   biz-fire). Train and promote need the two main.js branches
   (biz-train, biz-promote) next to the biz-hire branch. */
function escHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* v498 — HEALTH IN WORDS, NOT A SCORE. A morale of 71 and a skill of 62 are numbers a player has to decode, and they read
   as a dashboard rather than as a team. The same figures are banded into the words a manager would use, and the number
   stays available on the person's own record for anyone who wants it. */
export function moraleWord(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 'not known yet';
  if (n < 35) return 'looking for other work';
  if (n < 50) return 'strained';
  if (n < 65) return 'steady';
  if (n < 80) return 'in good spirits';
  return 'content';
}
export function skillWord(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 'not known yet';
  if (n < 35) return 'learning the job';
  if (n < 55) return 'capable';
  if (n < 75) return 'experienced';
  return 'an expert';
}
export function teamHealthWord(avgMorale, avgSkill, count) {
  if (!count) return 'No team yet, so there is no mood to read.';
  return `The team is ${moraleWord(avgMorale)} and ${skillWord(avgSkill)}.`;
}

export function renderStaffListHtml(S, biz, selectedId=null) {
  if (!biz) return '';
  const staff = ensureStaffArray(S, biz);
  const roles = staffRolesForType(biz);
  const countryId = biz.figuresCurrency||biz.country || S.country;
  const wages=staff.reduce((sum,e)=>sum+(Number(e.wageLocal)||0),0)+benefitsCost(biz);
  const avgMorale = staff.length ? staff.reduce((s, e) => s + (Number(e.morale) || 0), 0) / staff.length : null;
  const avgSkill = staff.length ? staff.reduce((s, e) => s + (Number(e.skill) || 0), 0) / staff.length : null;
  const eff = roleEffects(S, biz);
  /* v2.20 I4 — the staff summary names only the parts that are real.
     A line of zeroes ("add +0 revenue, repeat +0%") is dead text:
     when nothing moves, no line is printed at all. */
  const effectParts = [];
  if (eff.revenueAdd !== 0) effectParts.push(`add ${eff.revenueAdd >= 0 ? '+' : ''}${formatMoney(eff.revenueAdd, countryId)} money taken in`);
  if (eff.costAdd !== 0) effectParts.push(eff.costAdd <= 0 ? `save ${formatMoney(Math.abs(eff.costAdd), countryId)}` : `cost ${formatMoney(eff.costAdd, countryId)} extra`);
  /* A repeat-rate move that rounds to 0% is no move at all — naming it
     ("repeat customers 0%") is the same dead text as the zeroes above. */
  if (Math.round(eff.repeatRateDelta * 100) !== 0) effectParts.push(`repeat customers ${eff.repeatRateDelta > 0 ? '+' : ''}${Math.round(eff.repeatRateDelta * 100)}%`);
  const effectSummary = biz.enterprise?'Core roles add room to work. All hires add recurring wage bill.':biz.tech?'Engineers build the product; sales bring users; support reduces churn.':staff.length === 0
    ? NO_STAFF_LINE
    : effectParts.length ? `Staff ${effectParts.join(', ')} this month.` : '';
  const rows = staff.length === 0
    ? `<div class="muted">No role employees yet. Hire below; wages come out of the business every month. Managers are listed separately.</div>`
    : staff.filter(emp=>emp.id===(staff.find(e=>e.id===selectedId)||staff[0])?.id).map(emp => {
        const effectLine = biz.enterprise?'Contributes to the operating team. Wage is charged every month.':biz.tech?({developer:'Builds prototypes, ships features and improves quality.',designer:'Improves development speed and product quality.',sales:'Acquires new users after release.',marketing:'Acquires new users after release.',support:'Reduces customer churn.',cto:'Builds products with the engineering team.',bookkeeper:'Administration, charged as wage bill.'}[emp.role]||'Support role, charged as wage bill.'):personEffectText(S, biz, emp);
        /* v2.18 W3 — the row above already names the person and their
           role, so the effect line drops its "Role Name: " prefix here.
           personEffectText keeps the prefix: the P&L notes use the same
           words with no name line next to them, so they still need it. */
        const effectPrefix = `${roleLabel(emp.role)} ${emp.name}: `;
        /* v2.18 W3 — the effect fragment keeps its lowercase start, as
           it had after the colon: the row above already names the
           person and their role. */
        const effectShown = effectLine.startsWith(effectPrefix)
          ? effectLine.slice(effectPrefix.length)
          : effectLine;
        const targets = promotionTargetsFor(S, biz, emp);
        const canPromote = targets.length > 0 && (Number(emp.skill) || 0) >= PROMOTION_MIN_SKILL;
        const trainCost = trainingCostFor(emp);
        const promoteBtns = targets.map(t => {
          const wage = hireWageFor(S, biz, t);
          const disabled = (Number(emp.skill) || 0) < PROMOTION_MIN_SKILL;
          return `<button class="btn btn-sm" data-action="biz-promote" data-biz="${escHtml(biz.id)}" data-staff="${escHtml(emp.id)}" data-role="${escHtml(t)}" ${disabled ? 'disabled' : ''} title="${disabled ? `Needs skill ${PROMOTION_MIN_SKILL} (now ${Math.round(emp.skill)})` : `Promote to ${escHtml(t)}, wage ${formatMoney(wage, countryId)}/month, bigger effect`}">${disabled ? `Promote to ${escHtml(t)} (needs skill ${PROMOTION_MIN_SKILL})` : `Promote to ${escHtml(t)} (${formatMoney(wage, countryId)}/mo)`}</button>`;
        }).join(' ');
        return `
      <div class="biz-staff-row" style="padding:6px 0;border-bottom:1px solid var(--hatch-widget-border, #ddd);">
        <div>
          <span style="float:left;margin-right:8px">${renderPortraitSvg(employeePerson(S,biz,emp),44)}</span><strong>${escHtml(emp.name)}</strong> · ${escHtml(roleLabel(emp.role))}
          <span class="muted">· ${formatMoney(emp.wageLocal, countryId)}/mo · ${escHtml(skillWord(emp.skill))} · ${escHtml(moraleWord(emp.morale))}</span>
          <div class="muted">${escHtml(staffPreference(S,biz,emp))}${emp.request?` · Wants ${emp.request.kind==='raise'?'pay review':emp.request.kind==='rest'?'time off':'training'}`:''}</div>
          ${emp.request?.kind==='raise'?`<button class="btn btn-sm" data-action="biz-staff-request" data-biz="${escHtml(biz.id)}" data-staff="${escHtml(emp.id)}" data-accept="yes">Raise 10% · ${formatMoney(Math.round(emp.wageLocal*1.1),countryId)}/mo</button>`:''}
          ${/* v674 - A QUESTION THE GAME ASKS IS A QUESTION THE PLAYER CAN ANSWER, WHATEVER IT IS ABOUT. Only a pay review had an
                accept control on this row; a time-off request offered Decline and nothing else, and a training request was answered
                by the Train button below with nothing saying so. The day off goes through the rota's own action (giveDayOff, which
                already fulfils the request), so there is one day-off mechanic, not two. */''}
          ${emp.request?.kind==='rest'?`<button class="btn btn-sm" data-action="biz-ops-dayoff" data-biz="${escHtml(biz.id)}" data-staff="${escHtml(emp.id)}" title="Answer the time-off question: a day off next month, morale +8, a little less trade">Give the day off · morale +8</button>`:''}
          ${/* v804 - THE QUESTION NAMES THE CONTROL THAT ANSWERS IT. This span described the course and left the player to find
                the Train button below on his own, which is the control the request is answered with; where the shop has not got
                the money for it, it says the button stays off until it does. */''}
          ${emp.request?.kind==='training'?`<span class="muted" style="align-self:center">The course costs ${formatMoney(trainCost,countryId)} from the shop's own money. ${shopOwnMoney(biz)>=trainCost?'Answer with Train below.':'Train below stays off until the shop has that much of its own.'}</span>`:''}
          ${emp.request?`<button class="btn btn-sm" data-action="biz-staff-request" data-biz="${escHtml(biz.id)}" data-staff="${escHtml(emp.id)}" data-accept="no">Decline request</button>`:''}
          <section class="biz-person-section"><h5>Pay &amp; conduct</h5><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">
          ${[['raise','Raise 10% · '+formatMoney(staffActionQuote(S,biz,emp,'raise').wage,countryId)+'/mo'],['cut','Offer 10% pay cut'],['bonus','Bonus · '+formatMoney(staffActionQuote(S,biz,emp,'bonus').cost,countryId)],['warn','Give warning']].map(([kind,label])=>`<button class="btn btn-sm" data-action="biz-staff-action" data-biz="${escHtml(biz.id)}" data-staff="${escHtml(emp.id)}" data-kind="${kind}">${escHtml(label)}</button>`).join('')}</div><div class="muted">Pay cuts require agreement. Warnings reduce trust.</div></section>
          <section class="biz-person-section"><h5>Benefits · ${formatMoney(employeeBenefitsCost(emp),countryId)}/mo</h5><div class="muted">Optional packages, not set by law coverage. Recurring wage bill costs.</div>${Object.entries(STAFF_BENEFITS).map(([id,b])=>`<button class="btn btn-sm" data-action="biz-benefit" data-biz="${escHtml(biz.id)}" data-staff="${escHtml(emp.id)}" data-benefit="${id}">${emp.benefits?.[id]?'✓ Remove':'Add'} ${b.label} · ${formatMoney(Math.round(emp.wageLocal*b.rate),countryId)}/mo</button>`).join('')}</section>
          ${effectShown ? `<div style="font-size:12px;">${escHtml(effectShown)}</div>` : ''}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">
          <button class="btn btn-sm" data-action="biz-train" data-biz="${escHtml(biz.id)}" data-staff="${escHtml(emp.id)}" title="Training course: +${TRAIN_SKILL_GAIN} skill, costs ${formatMoney(trainCost, countryId)}">Train · ${formatMoney(trainCost, countryId)}</button>
          ${promoteBtns}
          <button class="btn btn-sm btn-danger" data-action="biz-fire" data-biz="${escHtml(biz.id)}" data-staff="${escHtml(emp.id)}">Fire</button>
        </div>
      </div>`;
      }).join('');
  /* v2.20 I4 — ONE hire path for a manager: the Manager section's
     candidate list. The staff-role "Hire Manager" button is removed
     (a manager is not a staff role to hire off this list — the Manager
     section shows real candidates with their asking wage). The
     onboarding cost is stated once, in the rules line below — not
     repeated in every button's tooltip. */
  const hireBtns = roles.filter(role => String(role).toLowerCase() !== 'manager').map(role => {
    /* v223 B - the quote is the wage the press charges: hireWageFor, not the band wage roleWageLocal gives without the business. */
    const wage = hireWageFor(S, biz, role);
    return `<button class="btn btn-sm" data-action="biz-hire" data-biz="${escHtml(biz.id)}" data-role="${escHtml(role)}" title="${escHtml(roleHireBlurb(role))}">Hire ${escHtml(roleLabel(role))}</button><span class="biz-hire-quote">${formatMoney(wage,countryId)}/mo · ${escHtml(roleEffectSpec(role).verb)}</span>`;
  }).map(h=>`<div class="biz-hire-row">${h}</div>`).join('');
  return `
  <div class="biz-staff-section" style="margin-top:10px;">

    <div class="muted" style="margin-bottom:6px;">Wage bill + benefits ${formatMoney(wages, countryId)}/mo${avgMorale === null ? '' : ` · ${escHtml(teamHealthWord(avgMorale, avgSkill, staff.length))}`}</div>
    ${effectSummary ? `<div class="muted" style="margin-bottom:6px;">${escHtml(effectSummary)}</div>` : ''}
    <div class="biz-roster">${staff.map(emp=>`<button data-action="biz-employee" data-staff="${escHtml(emp.id)}" class="${emp.id===(staff.find(e=>e.id===selectedId)||staff[0])?.id?'active':''}">${renderPortraitSvg(employeePerson(S,biz,emp),32)}<span><strong>${escHtml(emp.name)}</strong><small>${escHtml(roleLabel(emp.role))}</small></span><span class="biz-roster-score">morale ${escHtml(moraleWord(emp.morale))}</span></button>`).join('')}</div>
    ${rows}
    <details class="biz-hiring"><summary>Hire an employee</summary>${hireBtns}</details>
    <details class="biz-employment-rules"><summary>Employment costs &amp; rules</summary><div class="muted" style="font-size:12px;margin-top:4px;">Hiring costs one month's wage to start them. Firing costs leaving pay based on the country table, paid from your own cash. And shakes the team (morale −8). Lasting trouble can lead to people quitting. A bad hire hurts: low skill loses customers and sales, and a dishonest cashier steals from the till.</div></details>
  </div>`;
}
