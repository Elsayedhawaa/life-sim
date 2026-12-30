import { getBusinesses, getLiveBusinesses, findBusiness } from '../core/businessRecord.js';
export { getBusinesses, findBusiness };
import{activateCompanyTrust,renderTrustPlan}from'./companyTrust.js';
import { businessSalvage } from '../data/businessValuation.js';
import { buildPlayerEstateRecord } from './companyEstate.js';
/* ============================================================================
   World Life 2.11 (W4) — Business Legacy: relocation keep/sell/close,
   remote management, inheritance on death, and the will / heir choice.

   OWNERSHIP: this file owns the per-business legacy mechanics. It does NOT
   own the relocation state machine (that lives in visaMigrationEngine.js,
   which calls into here), the Ventures render (W1, views.js — the
   coordinator wires renderBusinessWillSection / renderWillHeirSection in),
   or the monthly settlement (W1's settleHouseholdMonth — the coordinator
   wires tickRemoteBusinesses(S) into it, one call; see below).

   SHAPE NOTE (v2.10 base + v2.11 contract): the v2.10 base still carries
   ONE business as S.career.business. The v2.11 contract carries a list,
   S.career.businesses[], with S.career.business as a live mirror of
   businesses[0]. Every helper here reads through getBusinesses(S), which
   accepts BOTH shapes, so this file works on the v2.10 base today and on
   the merged v2.11 list tomorrow without changes. A business is never
   kept on a separate list: biz.remote is a flag on the business itself,
   so W1's settlement loop sees remote businesses exactly like local ones.

   REMOTE RULES (coordinator contract, as landed by W1): keeping a
   business after moving abroad sets biz.remote = true and biz.country
   STAYS the origin country. The x0.7 revenue and the monthly manager
   cost are applied by W1's computeBusinessMonth (revMult x0.7, remote
   cost in the P&L) — this file deliberately does NOT cut monthlyRev and
   does NOT charge the wage itself, or the player would be charged
   twice. The manager's wage is recorded here at keep-time
   (biz.remoteManagerWageLocal: highest-paid employee's wage if the
   business has staff, else 15% of monthly revenue) for W1's P&L to read.
   Repeat rate -0.02/month while the player is still abroad is the one
   remote effect W1 does not own: tickRemoteBusinesses(S) below does
   only that, and the coordinator wires it into the monthly settlement
   hook (economyEngine §3, next to W2's monthlyStaffTick). A remote
   business can still be sold or closed at any time afterwards. It is
   NEVER silently sold.

   SALE VALUATION: the money for a sale is ALWAYS paid by Worker 1's
   sellSmallBusiness(S, bizId) (careerEducationEngine.js -> businessEngine
   sellBusiness) — this file never re-implements the valuation formula
   for payment. computeBusinessValuation() below is W1's businessValuation
   itself (the greater of 0.5 x capital or 2.4 x annual NET profit — revenue minus other
   costs, wages and rent), used ONLY to show the player an estimate in
   the decision text; the amount actually paid is whatever
   sellSmallBusiness credits, read off the cash balance before/after.

   CLOSE / SALVAGE: closing goes through W1's closeBusiness, the game's
   one canonical close path: salvage is 0.5 x capital invested, staff
   are fired through W2's fireAllStaff with country-law severance from
   personal cash, and the player is told in a scene. This file adds no
   second close implementation.

   DEATH / INHERITANCE: transferBusinessesOnDeath(S, continuingChildId)
   runs at the TOP of continueAsChild (healthDirectorEngine.js), BEFORE
   the estate is valued — so a business sold to the estate lands in the
   estate cash and is shared out with everything else. A business with a
   living named heir (biz.heirId, else S.willPlan.primaryHeirId) is
   stashed for delivery; deliverInheritedBusinesses() moves it into the
   continuing child's career.businesses (with a journal line) when the
   heir IS that child, and journals it to the heir otherwise. A business
   with NO living heir is sold at the real valuation and the proceeds go
   to the estate, journalled in both lives. A business NEVER silently
   vanishes on death.
   ========================================================================== */

import { recordJournal, walletMove, ensureExtendedState } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney } from '../data/countries.js';
import { convertCurrency } from '../data/economy.js';
import { sellSmallBusiness } from './careerEducationEngine.js';
import { businessValuation, closeBusiness as closeBusinessEngine } from './businessEngine.js';

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* getBusinesses/findBusiness: one owner in core/businessRecord.js (Phase 5). */

/* Keep the v2.10 mirror (S.career.business) pointing at businesses[0].
   W1 owns the canonical sync; this is the same rule, used after any
   list change made from this file so the old single-business readers
   (ledger, goals, HUD) keep seeing the right business. */
export function syncBusinessListMirror(S) {
  if (!S || !S.career) return;
  const list = getBusinesses(S);
  S.career.business = list.length > 0 ? list[0] : null;
  if (Array.isArray(S.career.businesses)) S.career.businesses = list;
}

export function removeBusinessFromList(S, biz) {
  if (!S || !S.career || !biz) return;
  if (Array.isArray(S.career.businesses)) {
    S.career.businesses = S.career.businesses.filter(b => b && b.id !== biz.id);
  }
  if (S.career.business && S.career.business.id === biz.id) S.career.business = null;
  syncBusinessListMirror(S);
}

/* Estimate ONLY, for display in decision text. This IS W1's
   businessValuation (the greater of 0.5 x capital or 2.4 x annual NET profit), not a
   second formula — the payment itself always comes from
   sellSmallBusiness. */
export function computeBusinessValuation(biz) {
  if (!biz) return 0;
  return businessValuation(biz);
}

/* Salvage on a close, per W1's canonical close rule: 0.5 x capital. */
export function computeBusinessSalvage(biz) {
  if (!biz) return 0;
  return businessSalvage(biz);
}

/* A local manager's wage: the highest-paid employee's wage when the
   business has staff, else 15% of monthly revenue. Stored on the business
   at keep-time (biz.remoteManagerWageLocal) so the monthly tick charges
   the same figure every month instead of re-deriving it. */
export function remoteManagerWageLocal(S, biz) {
  if (!biz) return 0;
  const staff = Array.isArray(biz.staff) ? biz.staff : [];
  if (staff.length > 0) {
    return Math.max(0, ...staff.map(m => Number(m.wageLocal) || 0));
  }
  return Math.round((Number(biz.monthlyRev) || 0) * 0.15);
}

/* ------------------------------------------------------------------ */
/* Heirs                                                               */
/* ------------------------------------------------------------------ */

/* Eligible heirs, in the order the will offers them:
   living spouse(s), living ADULT children, living parents, living ADULT
   siblings. If NOBODY in those groups is alive and adult, the fallback is
   the eldest living child of any age (the business is held for them until
   they turn 18 — the UI says so). Each entry: { person, relation, adult }.
   Returns [] when nobody is alive in any of those groups — the caller
   must then refuse plainly instead of naming an heir. */
export function listEligibleHeirs(S) {
  if (!S || !S.people) return [];
  const rel = S.relations || {};
  const alive = (id) => (id && S.people[id] && S.people[id].alive ? S.people[id] : null);
  const out = [];
  const seen = new Set();
  const push = (person, relation) => {
    if (!person || seen.has(person.id)) return;
    seen.add(person.id);
    out.push({ person, relation, adult: (Number(person.age) || 0) >= 18 });
  };

  for (const id of (rel.spouseIds || [])) push(alive(id), 'spouse');
  /* A partner on the record (Claire) can be named in a will even where
     intestacy would give a partner nothing; "no heir" while she lives
     is the record not being read. */
  if (rel.partnerId) push(alive(rel.partnerId), 'partner');
  for (const person of Object.values(S.people || {})) {
    if (person && person.alive && person.role === 'spouse' && person.maritalStatus !== 'divorced') push(person, 'spouse');
  }
  const adultChildren = [];
  const allChildren = [];
  const childIds = new Set(rel.childIds || []);
  for (const person of Object.values(S.people || {})) {
    if (person && person.alive && ((person.parentIds || []).includes('player') || person.role === 'child')) childIds.add(person.id);
  }
  for (const id of childIds) {
    const ch = alive(id);
    if (!ch) continue;
    allChildren.push(ch);
    if ((Number(ch.age) || 0) >= 18) adultChildren.push(ch);
  }
  adultChildren.sort((a, b) => (Number(b.age) || 0) - (Number(a.age) || 0));
  for (const ch of adultChildren) push(ch, 'child');
  push(alive(rel.fatherId), 'father');
  push(alive(rel.motherId), 'mother');
  for (const id of (rel.siblingIds || [])) {
    const sib = alive(id);
    if (sib && (Number(sib.age) || 0) >= 18) push(sib, 'sibling');
  }
  for (const person of Object.values(S.people || {})) {
    if (person && person.alive && (Number(person.age) || 0) >= 18
      && (person.role === 'grandchild' || (person.parentIds || []).some(pid => childIds.has(pid)))) push(person, 'grandchild');
  }
  /* Weak18-B: next in line can be named too. A living adult nephew,
     niece, uncle, aunt or cousin was offered no button and told
     "nobody can inherit" while the estate settlement now reaches
     them when nobody closer survives. */
  const siblingIds = new Set(rel.siblingIds || []);
  for (const person of Object.values(S.people || {})) {
    if (!person || !person.alive || (Number(person.age) || 0) < 18) continue;
    if (person.role === 'nephew' || person.role === 'niece'
      || (person.parentIds || []).some(pid => siblingIds.has(pid))) {
      push(person, (person.gender || 'm') === 'f' ? 'niece' : 'nephew');
    } else if (person.role === 'uncle' || person.role === 'aunt') {
      push(person, (person.gender || 'm') === 'f' ? 'aunt' : 'uncle');
    } else if (person.role === 'cousin') push(person, 'cousin');
  }

  const adults = out.filter(e => e.adult);
  allChildren.sort((a, b) => (Number(b.age) || 0) - (Number(a.age) || 0));
  /* v721 A PLAYER WITH A CHILD CAN NAME THE CHILD. Minor children were dropped whenever any adult
     was eligible, so a father with a son could not name the son while his mother and brother were
     listed. They come after the adults, marked as under 18 and held in trust. */
  const minors = allChildren
    .filter(c => (Number(c.age) || 0) < 18)
    .map(c => ({ person: c, relation: 'child', adult: false }));
  if (adults.length > 0) return [...adults, ...minors];
  /* No living adult in any group: eldest living child, held in trust. */
  if (minors.length > 0) return [minors[0]];
  return [];
}

export function heirDisplayName(S, personId) {
  const p = personId && S.people ? S.people[personId] : null;
  return p ? (p.fullName || p.firstName || 'Unnamed') : null;
}

/* Name the heir for ONE business (from the business card). Weak19-B:
   this used to also overwrite the will's primary heir, so naming the
   bakery for a son silently flipped the whole estate (in will-law
   countries) away from the daughter named for the cafe. A business
   heir is for that business. The primary heir is set only when none
   is named yet, and the message says which happened. */
export function setBusinessHeir(S, biz, personId) {
  ensureExtendedState(S);
  if ((S.player?.age ?? 0) < 18) return { ok: false, msg: 'A will is for an adult. Naming an heir opens at 18.' };
  if (!biz) return { ok: false, msg: 'No business found.' };
  const eligible = listEligibleHeirs(S);
  const match = eligible.find(e => e.person.id === personId);
  if (!match) {
    if (eligible.length === 0) {
      return { ok: false, msg: 'Nobody can inherit. No living spouse, child, parent, sibling or next-in-line relative. The business will be sold, and the money joins what you leave behind.' };
    }
    return { ok: false, msg: 'That person cannot inherit this business. Choose a living spouse, adult child, parent, adult sibling or adult next-in-line relative.' };
  }
  const name = match.person.fullName || match.person.firstName;
  /* Weak14-A: naming the heir already named writes no new journal line. */
  if (biz.heirId === personId && S.willPlan?.primaryHeirId === personId) {
    return { ok: true, msg: `${name} will inherit ${biz.name}.` };
  }
  biz.heirId = personId;
  if (!S.willPlan) S.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: null };
  const primaryBefore = S.willPlan.primaryHeirId;
  const primaryKept = primaryBefore && primaryBefore !== personId && S.people[primaryBefore]?.alive;
  if (!primaryKept) S.willPlan.primaryHeirId = personId;
  if (!S.willPlan.draftedYear) S.willPlan.draftedYear = S.year;
  const primaryName = primaryKept ? (S.people[primaryBefore].fullName || S.people[primaryBefore].firstName) : null;
  recordJournal(
    S,
    `Named ${name} (${match.relation}) as heir to ${biz.name} in your will${match.adult ? '' : ', held in trust until they turn 18'}.${primaryKept ? ` ${primaryName} stays the primary heir for the rest of the estate.` : ''}`,
    'milestone'
  );
  return { ok: true, msg: primaryKept
    ? `${name} will inherit ${biz.name}. ${primaryName} stays your primary heir.`
    : `${name} will inherit ${biz.name}.` };
}

/* Name the will's primary heir (from the will screen). Businesses that
   already name their own heir keep it; businesses with no heir follow
   the will's primary heir at death. */

/* What naming a primary heir actually does, by the law that will
   divide this estate. One sentence, used on the will screen and in
   the journal, so the choice is never a silent no-op. */
export function primaryHeirEffectText(S, name) {
  const rec = buildPlayerEstateRecord(S);
  const st = rec.settlement;
  const hasBiz = (S.career?.businesses || []).some(b => b && !b.dead && !b.isBranch);
  const who = name || 'The primary heir';
  if ((st?.law === 'will' || st?.law === 'england_wales') && S.willPlan?.primaryHeirId) return `${who} takes the whole estate after charity and tax${st.mahr?.owed > 0 ? ' and the deferred mahr owed' : ''}, because ${st.law === 'england_wales' ? 'England and Wales lets your will decide; the statutory shares apply only where there is no will' : 'the law here lets your will decide'}.`;
  const law = st?.lawLabel || 'the inheritance law that applies here';
  if (hasBiz) return `Cash shares are fixed by ${law} and naming ${who} does not change them. Your businesses pass to ${who} when you die, unless a business names its own heir.`;
  return `Cash shares are fixed by ${law} and naming ${who} does not change them. You have no business yet; this records who comes first.`;
}

export function setWillPrimaryHeir(S, personId) {
  ensureExtendedState(S);
  if ((S.player?.age ?? 0) < 18) return { ok: false, msg: 'A will is for an adult. Naming an heir opens at 18.' };
  const eligible = listEligibleHeirs(S);
  const match = eligible.find(e => e.person.id === personId);
  if (!match) {
    if (eligible.length === 0) {
      return { ok: false, msg: 'Nobody can inherit. No living spouse, child, parent, sibling or next-in-line relative. Without an heir, your businesses will be sold, and the money joins what you leave behind.' };
    }
    return { ok: false, msg: 'That person cannot be your heir. Choose a living spouse, adult child, parent, adult sibling or adult next-in-line relative.' };
  }
  const name = match.person.fullName || match.person.firstName;
  /* Weak14-A: naming the heir already named writes no new journal line. */
  if (S.willPlan?.primaryHeirId === personId && S.willPlan?.draftedYear) {
    return { ok: true, msg: `${name} is now your primary heir. ${primaryHeirEffectText(S, name)}` };
  }
  if (!S.willPlan) S.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: null };
  S.willPlan.primaryHeirId = personId;
  if (!S.willPlan.draftedYear) S.willPlan.draftedYear = S.year;
  recordJournal(
    S,
    `Named ${name} (${match.relation}) as the primary heir in your will${match.adult ? '' : ', held in trust until they turn 18'}. ${primaryHeirEffectText(S, name)}`,
    'milestone'
  );
  return { ok: true, msg: `${name} is now your primary heir. ${primaryHeirEffectText(S, name)}` };
}

/* Weak19-B succession choice the other way: once an heir was named
   there was no way back. Clearing a business heir means that business
   is sold into the estate at death; clearing the primary heir means
   the law's own shares decide again. Both journalled, both reversible
   by naming someone again. */
export function clearBusinessHeir(S, biz) {
  ensureExtendedState(S);
  if (!biz) return { ok: false, msg: 'No business found.' };
  if (!biz.heirId) return { ok: true, msg: `${biz.name} already has no named heir. It will be sold into your estate.` };
  const was = heirDisplayName(S, biz.heirId);
  biz.heirId = null;
  recordJournal(S, `Removed ${was || 'the named heir'} as heir to ${biz.name}. If nobody is named when you die, ${biz.name} is sold and the money joins your estate.`, 'milestone');
  return { ok: true, msg: `${biz.name} has no named heir now. It will be sold into your estate unless you name someone.` };
}

export function clearWillPrimaryHeir(S) {
  ensureExtendedState(S);
  const was = S.willPlan?.primaryHeirId ? heirDisplayName(S, S.willPlan.primaryHeirId) : null;
  if (!was) return { ok: true, msg: 'No primary heir is named. The law decides the shares.' };
  S.willPlan.primaryHeirId = null;
  recordJournal(S, `Removed ${was} as primary heir. The shares are decided by law again, and a business with no heir of its own is sold into the estate.`, 'milestone');
  return { ok: true, msg: `${was} is no longer your primary heir. The law decides the shares.` };
}

/* ------------------------------------------------------------------ */
/* Relocation: keep / sell / close (per business)                      */
/* ------------------------------------------------------------------ */

/* Pure data for the decision UI (and for probes): one entry per business
   the player must decide about before the move completes. `currency` is
   the currency the figures are currently in (biz.figuresCurrency — see
   convertBusinessFiguresInPlace — else the business's country), so the
   decision text never labels player-currency figures as origin money. */
export function buildRelocationBusinessChoices(S) {
  /* Closed stays closed, including move-home: only live businesses are
     relocation choices. */
  return getLiveBusinesses(S).map(biz => {
    const monthlyProfit = Math.round((Number(biz.monthlyRev) || 0) - (Number(biz.monthlyCost) || 0));
    const staffCount = Array.isArray(biz.staff)
      ? biz.staff.length
      : (typeof biz.employees === 'number' ? biz.employees : 0);
    return {
      biz,
      bizId: biz.id,
      name: biz.name,
      country: biz.country || S.country,
      currency: biz.figuresCurrency || biz.country || S.country,
      monthlyRev: Number(biz.monthlyRev) || 0,
      monthlyCost: Number(biz.monthlyCost) || 0,
      monthlyProfit,
      staffCount,
      valuation: computeBusinessValuation(biz),
      salvage: computeBusinessSalvage(biz),
      remoteManagerWage: remoteManagerWageLocal(S, biz)
    };
  });
}

/* A remote business's books live in ONE currency at a time, tracked on
   biz.figuresCurrency (default: the business's country). W1's settlement
   reads the figures as player currency, so when the player moves, the
   kept business's figures are converted to the new player currency here
   (called from finishPendingRelocation, after the move) — otherwise a
   Cairo café would pay out 200,000 "pounds" a month in London. The
   business itself stays in its origin country; only the books are
   re-denominated, and a later move converts them again from wherever
   they currently are. */
export function convertBusinessFiguresInPlace(S, biz, toCountry) {
  if (!biz || !toCountry) return { ok: false, msg: 'No business or destination.' };
  const from = biz.figuresCurrency || biz.country || S.country;
  if (from === toCountry) {
    biz.figuresCurrency = toCountry;
    return { ok: true, converted: false };
  }
  const conv = (v) => Math.round(convertCurrency(Number(v) || 0, from, toCountry, S.year));
  biz.monthlyRev = conv(biz.monthlyRev);
  biz.monthlyCost = conv(biz.monthlyCost);
  if(biz.enterprise)for(const key of ['price','unitCost','fixed','burn','reserve','pendingStockCost','wipUnitCost','wipPrice','pendingStockUnit'])if(Number.isFinite(biz.enterprise[key]))biz.enterprise[key]=conv(biz.enterprise[key]);
  if(biz.inputs){for(const input of Object.values(biz.inputs.inputs)){input.value=conv(input.value);for(const l of input.lots||[])for(const key of ['value','exposure','refunded','legacyExposure','legacyRefunded','quarantinedValue'])if(Number.isFinite(l[key]))l[key]=conv(l[key]);for(const supplier of input.suppliers)supplier.unit=convertCurrency(supplier.unit,from,toCountry,S.year);for(const order of [input.pending,input.lastReceipt])if(order){order.unit=convertCurrency(order.unit,from,toCountry,S.year);order.cost=conv(order.cost);}}}
  if(biz.catalog){biz.catalog=JSON.parse(JSON.stringify(biz.catalog));const row=r=>{for(const k of ['price','revenue','direct','contribution','invoice'])if(Number.isFinite(r[k]))r[k]=conv(r[k]);};for(const item of biz.catalog.items){for(const k of ['price','basePrice','input','stockValue'])item[k]=conv(item[k]);if(item.pending)for(const k of ['unit','cost'])item.pending[k]=conv(item.pending[k]);if(item.wip)for(const k of ['price','input','totalCost','paid'])item.wip[k]=conv(item.wip[k]);for(const h of item.history||[])row(h);if(item.last)row(item.last);}if(biz.catalog.lastResult){for(const k of ['revenue','inventoryCost','variableCost','directConsumed'])biz.catalog.lastResult[k]=conv(biz.catalog.lastResult[k]);for(const r of biz.catalog.lastResult.rows||[])row(r);}}
  if(biz.inputs)for(const d of biz.inputs.deliveries||[])for(const key of ['revenue','refunded','unpaid','creditCanceled','cashRefunded'])if(Number.isFinite(d[key]))d[key]=conv(d[key]);
  if(biz.customers)for(const h of biz.customers.history||[])if(Number.isFinite(h.cost))h.cost=conv(h.cost);
  if(biz.compliance)for(const h of biz.compliance.history||[])for(const key of ['base','premium','gross','deductible','limit','claim','uninsured','cost','auditFee'])if(Number.isFinite(h[key]))h[key]=conv(h[key]);
  if(biz.contracts){for(const o of biz.contracts.orders||[])for(const key of ['price','total','deposit','escrow','penalty','materialCost','inputPaid','penaltyPaid','refunded','releasedDeposit'])if(Number.isFinite(o[key]))o[key]=conv(o[key]);}
  if(biz.receivables){for(const i of biz.receivables.invoices||[]){for(const k of ['original','balance','writeoff'])if(Number.isFinite(i[k]))i[k]=conv(i[k]);if(i.factor)for(const k of ['gross','paid','fee'])i.factor[k]=conv(i.factor[k]);}for(const h of biz.receivables.history||[])for(const k of ['earned','credit','cashSales','collected','badDebt','cashRevenue','outstanding'])h[k]=conv(h[k]);}
  if(biz.growth){for(const entry of biz.growth.history||[])entry.cost=conv(entry.cost);for(const location of biz.growth.locations||[]){location.monthly=conv(location.monthly);if(location.site){convertBusinessFiguresInPlace(S,location.site,toCountry);if(location.site.manager?.employee)location.site.manager.employee.wageLocal=conv(location.site.manager.employee.wageLocal);}}if(biz.growth.project)biz.growth.project.monthly=conv(biz.growth.project.monthly);}
  if(biz.operating?.history)for(const entry of biz.operating.history)entry.cost=conv(entry.cost);
  if(biz.trustPlan){biz.trustPlan.monthlyFee=conv(biz.trustPlan.monthlyFee);biz.trustPlan.currency=toCountry;}
  if(biz.equipment){for(const l of biz.equipment.lots)for(const key of ['cost','bookValue','monthly','repairPaid','terminationFee'])if(l[key]!=null)l[key]=conv(l[key]);for(const l of biz.equipment.lots)if(l.replacement)for(const key of ['cost','monthly'])l.replacement[key]=conv(l.replacement[key]);if(biz.equipment.terminationFees)biz.equipment.terminationFees=conv(biz.equipment.terminationFees);if(biz.equipment.distributions)biz.equipment.distributions=conv(biz.equipment.distributions);}
  if(biz.tech?.servers){const s=biz.tech.servers;if(s.cloud)s.cloud.monthly=conv(s.cloud.monthly);for(const r of [...s.racks,...(s.pending?[s.pending]:[])])for(const k of ['cost','bookValue','power','maintenance'])if(Number.isFinite(r[k]))r[k]=conv(r[k]);if(s.backup)s.backup.monthly=conv(s.backup.monthly);if(s.assetDistributions)s.assetDistributions=conv(s.assetDistributions);if(s.last)for(const k of ['rental','power','maintenance','backup','cost'])s.last[k]=conv(s.last[k]);}
  if(biz.tech)for(const key of ['price','cloud','fixed','burn','bookings','capitalRaised','reserve'])if(Number.isFinite(biz.tech[key]))biz.tech[key]=conv(biz.tech[key]);
  biz.capitalInvested = conv(biz.capitalInvested);
  for(const key of ['totalCapitalIn','retainedCash','retainedEarnings','debtLocal','brandValue'])if(Number.isFinite(biz[key]))biz[key]=conv(biz[key]);
  if(biz.manager&&Number.isFinite(biz.manager.wage))biz.manager.wage=conv(biz.manager.wage);
  for(const ask of biz.managerAsks||[])if(Number.isFinite(ask.cost))ask.cost=conv(ask.cost);
  if(biz.embezzlement){if(Number.isFinite(biz.embezzlement.stolenTotal))biz.embezzlement.stolenTotal=conv(biz.embezzlement.stolenTotal);const caught=biz.embezzlement.caught;if(caught)for(const key of ['stolenTotal','recovered','unrecovered','courtRecovered'])if(Number.isFinite(caught[key]))caught[key]=conv(caught[key]);}
  if(biz.premises){/* v766 - the rent follows the book; the unit's own value does not, because valueNative is the unit's own country's money and a change of book is not a change of country. */for(const key of ['monthlyRentLocal'])if(Number.isFinite(biz.premises[key]))biz.premises[key]=conv(biz.premises[key]);if(Number.isFinite(biz.premises.pendingReview?.newRentLocal))biz.premises.pendingReview.newRentLocal=conv(biz.premises.pendingReview.newRentLocal);}
  const lineSeen=new Set();const convertPL=pl=>{if(!pl)return;if(pl.lines)for(const r of pl.lines){if(lineSeen.has(r))continue;lineSeen.add(r);for(const k of ['price','revenue','direct','contribution','invoice'])if(Number.isFinite(r[k]))r[k]=conv(r[k]);}for(const key of ['revenue','rent','wages','other','remote','manager','costs','profit','tax','net','headOffice','regionalManager','reinvest','harvestOut','safetyCost','cloud','fixed','price','investorDistribution','fundingUsed','unitCost','inventoryCost','variableCost'])if(Number.isFinite(pl[key]))pl[key]=conv(pl[key]);};
  const seen=new Set();for(const pl of [...(biz.history||[]),biz.lastPL])if(pl&&!seen.has(pl)){seen.add(pl);convertPL(pl);}
  for(const eff of [biz._lastRoleEffects,biz._opsAppliedEffects])if(eff)for(const key of ['revenueAdd','costAdd'])if(Number.isFinite(eff[key]))eff[key]=conv(eff[key]);
  if (biz.remoteManagerWageLocal) biz.remoteManagerWageLocal = conv(biz.remoteManagerWageLocal);
  if (Array.isArray(biz.staff)) {
    for (const m of biz.staff) {
      if (m.wageLocal) m.wageLocal = conv(m.wageLocal);
      if(Number.isFinite(m.retirementBalance))m.retirementBalance=conv(m.retirementBalance);
    }
  }
  for(const price of Object.values(biz.prices||{})){
    if(Number.isFinite(price.price))price.price=conv(price.price);
    if(Number.isFinite(price.standard))price.standard=conv(price.standard);
  }
  for(const delivery of biz.pendingDeliveries||[]){
    if(Number.isFinite(delivery.unitCost))delivery.unitCost=conv(delivery.unitCost);
    if(Number.isFinite(delivery.cost))delivery.cost=conv(delivery.cost);
  }
  if(biz.monthEffects)for(const key of ['revenueAdd','costAdd'])if(Number.isFinite(biz.monthEffects[key]))biz.monthEffects[key]=conv(biz.monthEffects[key]);
  biz.figuresCurrency = toCountry;
  return { ok: true, converted: true, from, to: toCountry };
}
/* v577 - A SHOP ABROAD KEEPS ITS OWN BOOKS. Every business was opened with `figuresCurrency: S.country`, so a Manchester
   shop's takings, wages, rent and tax were Egyptian-pound numbers wearing a UK name and the exchange rate was never used.
   A business whose country is not the currency it keeps its books in is moved onto its own money once: the figures are
   converted at that year's rate, the rent is re-derived from its own city's rent table, the fixed other-cost line is set
   from the venture's own cost at that country's scale, and the roster's wages are brought onto the current formula for its
   role and country. It runs on load and settles nothing; the month then runs in the book's currency and repatriation is
   where the rate bites. */
export function alignBusinessBooksToCountry(S, biz) {
  if (!S || !biz || biz.dead) return { ok: false, changed: false };
  const country = biz.country || S.country;
  const book = biz.figuresCurrency || S.country;
  if (!country || country === book) return { ok: true, changed: false };
  convertBusinessFiguresInPlace(S, biz, country);
  return { ok: true, changed: true, from: book, to: country };
}


/* KEEP — manage from abroad. biz.country stays the origin country.
   monthlyRev is NOT cut here: W1's computeBusinessMonth multiplies
   revenue x0.7 for remote businesses and charges the manager's wage in
   the P&L, so cutting it here would apply the penalty twice. */
export function keepBusinessRemote(S, biz) {
  if (!biz) return { ok: false, msg: 'No business found.' };
  if (biz.remote) return { ok: false, msg: `${biz.name} is already managed from abroad.` };
  const origin = biz.country || S.country;
  biz.remote = true;
  biz.country = origin;
  if (!biz.figuresCurrency) biz.figuresCurrency = origin;
  biz.remoteManagerWageLocal = remoteManagerWageLocal(S, biz);
  biz.remoteSinceYear = S.year;
  biz.remoteSinceMonth = S.month;
  if (!Array.isArray(biz.history)) biz.history = [];
  biz.history.push({ year: S.year, month: S.month, event: 'kept_remote', note: `Kept after moving abroad; money taken in x0.7, manager ${formatMoney(biz.remoteManagerWageLocal, origin)}/mo.` });
  recordJournal(
    S,
    `Kept ${biz.name} in ${countryNameInSentence(origin)} and will manage it from abroad. Money taken in runs at 70% under remote management, with a local manager costing ${formatMoney(biz.remoteManagerWageLocal, origin)} a month.`,
    'money'
  );
  return { ok: true, msg: `Keeping ${biz.name}, managed from abroad at 70% money taken in.` };
}

/* Coming home to a remote business's country ends remote management:
   no more manager cost, repeat-rate decay stops, full revenue resumes
   (W1's multiplier no longer applies once remote is false). */
export function restoreBusinessLocal(S, biz) {
  if (!biz || !biz.remote) return { ok: false, msg: 'Not managed remotely.' };
  biz.remote = false;
  biz.remoteManagerWageLocal = 0;
  biz.remoteSinceYear = null;
  biz.remoteSinceMonth = null;
  if (!Array.isArray(biz.history)) biz.history = [];
  biz.history.push({ year: S.year, month: S.month, event: 'returned_local', note: 'Owner back in country, full sales restored.' });
  recordJournal(S, `Back in ${countryNameInSentence(biz.country)}, you are running ${biz.name} yourself again at full money taken in.`, 'money');
  return { ok: true, msg: `Running ${biz.name} yourself again.` };
}

/* SELL — at the real valuation. The money is paid by W1's
   sellSmallBusiness(S, bizId), which removes the business from the list
   and syncs the mirror itself. The amount credited is read off the cash
   balance, never re-derived here. */
export function sellBusinessAtValuation(S, biz) {
  if (!biz) return { ok: false, msg: 'No business found.' };
  if((biz.growth?.locations||[]).some(l=>l.site))return{ok:false,msg:'Merge separate site records before this exit.'};
  const list = getBusinesses(S);
  if (!list.some(b => b.id === biz.id)) return { ok: false, msg: 'That business is no longer yours.' };
  /* v623 - A PARENT WITH OPEN BRANCHES DOES NOT CLOSE. Closing a parent left its branches trading with no parent: they
     kept their staff and their rent and lost the business they belonged to. The screen now refuses, but a screen guard
     only protects the screen, so the refusal lives here, where every path to closing a business arrives. A branch is
     closed or sold first. The involuntary path in businessEngine is deliberately not guarded: a parent that cannot pay its
     bills still fails, and its branches fail with it. */
  const openBranches = list.filter(b => b && b !== biz && b.parentBusinessId === biz.id && !b.dead && !b.closedYear);
  if (openBranches.length) {
    const names = openBranches.slice(0, 3).map(b => b.name).join(', ');
    const more = openBranches.length > 3 ? ` and ${openBranches.length - 3} more` : '';
    return { ok: false, msg: `${biz.name} still has ${openBranches.length === 1 ? 'a branch trading' : `${openBranches.length} branches trading`}: ${names}${more}. Close or sell ${openBranches.length === 1 ? 'it' : 'them'} first.` };
  }
  const cashBefore = Number(S.money.cash) || 0;
  const res = sellSmallBusiness(S, biz.id);
  /* Safety net only — sellBusiness already removed it and re-synced. */
  removeBusinessFromList(S, biz);
  syncBusinessListMirror(S);
  if (!res || !res.ok) {
    return { ok: false, msg: (res && res.msg) || 'Could not sell that business.' };
  }
  const amount = Math.round((Number(S.money.cash) || 0) - cashBefore);
  return { ok: true, msg: res.msg, amount };
}

/* CLOSE — through W1's closeBusiness, the game's one canonical close
   path: salvage 0.5 x capital, staff fired through W2's fireAllStaff
   with country-law severance, and the player told in a scene. */
export function closeBusiness(S, biz) {
  if (!biz) return { ok: false, msg: 'No business found.' };
  if((biz.growth?.locations||[]).some(l=>l.site))return{ok:false,msg:'Merge separate site records before this exit.'};
  const list = getBusinesses(S);
  if (!list.some(b => b.id === biz.id)) return { ok: false, msg: 'That business is no longer yours.' };
  /* quietScene (v2.11 merge): the relocation decision scene already
     tells the player — the engine's "Has Closed" scene would say it twice. */
  const res = closeBusinessEngine(S, biz, 'closed before moving abroad', { quietScene: true });
  if (!res || !res.ok) return { ok: false, msg: (res && res.msg) || 'Could not close that business.' };
  return { ok: true, msg: res.msg, amount: res.salvage, salvage: res.salvage, staffFired: res.staffCount };
}

/* Apply ONE relocation decision for ONE business. Called from the
   decision-scene effects (visaMigrationEngine) and from the
   biz-relocate-* button handlers (main.js) — same function, same result.
   Returns the decision applied; the caller advances the chain (next
   business, or finish the relocation). */
export function applyRelocationBusinessDecision(S, bizId, decision) {
  const biz = findBusiness(S, bizId);
  if (!biz) return { ok: false, msg: 'That business is no longer yours.' };
  if (decision === 'keep') return keepBusinessRemote(S, biz);
  if (decision === 'sell') return sellBusinessAtValuation(S, biz);
  if (decision === 'close') return closeBusiness(S, biz);
  return { ok: false, msg: 'Unknown business decision.' };
}

/* Monthly tick for remote businesses. THE COORDINATOR WIRES THIS INTO
   the monthly settlement hook (economyEngine §3, next to W2's
   monthlyStaffTick) — it is NOT called from here, so the settlement
   stays the one place money moves each month. It does ONLY the one
   remote effect W1's P&L does not own: repeat rate -0.02 per month
   while the player is still abroad (no decay while the player is back
   in the business's country — that is visiting). The x0.7 revenue and
   the manager's wage are already in W1's computeBusinessMonth, so
   charging them here too would double-charge the player. No journal
   each month — the repeat-customer rate is visible on the business card. */
export function tickRemoteBusinesses(S) {
  if (!S) return { businesses: 0, repeatRateLost: 0 };
  let count = 0;
  let lost = 0;
  for (const biz of getBusinesses(S)) {
    if (!biz || !biz.remote) continue;
    count += 1;
    if (S.country !== (biz.country || S.country)) {
      /* v2.17: a business run from abroad slowly loses its regulars —
         repeat customers fall 0.02 a month while the owner is away. */
      biz.repeatRate = Math.max(0, (Number(biz.repeatRate ?? 0.5)) - 0.02);
      lost += 1;
    }
  }
  return { businesses: count, repeatRateLost: lost };
}

/* ------------------------------------------------------------------ */
/* Death / inheritance                                                 */
/* ------------------------------------------------------------------ */

/* Resolve one business at death. Returns { heir, heirId } when a living
   heir is named (the business's own heir first, else the will's primary
   heir), or { heir: null } when there is none (dead heir counts as none). */
export function resolveBusinessHeir(S, biz) {
  const heirId = (biz && biz.heirId) || (S.willPlan && S.willPlan.primaryHeirId) || null;
  const heir = heirId && S.people ? S.people[heirId] : null;
  if (heir && heir.alive) return { heir, heirId: heir.id };
  return { heir: null, heirId: null };
}

/* Plain-words preview for the death screen: what will happen to each
   business. No money moves here — the transfer itself happens in
   continueAsChild. */
export function describeBusinessDeathOutcome(S) {
  return getBusinesses(S).map(biz => {
    if (biz.dead || biz.closedYear) return { biz, heir: null, closed: true,
      text: `${biz.name} had already closed before your death, so it passes to no heir and adds nothing to the estate.` };
    const { heir } = resolveBusinessHeir(S, biz);
    if (heir) return { biz, heir, text: `Your will names ${heir.fullName || heir.firstName} as heir to ${biz.name}.` };
    return { biz, heir: null, text: `No heir is named for ${biz.name}. It will be sold and the money will go to your estate.` };
  });
}

/* Run at the TOP of continueAsChild, BEFORE the estate is valued, so a
   business sold to the estate is shared out with everything else.
   - Living named heir: the business is taken out of the dead player's
     list and returned in outcome.inherited for delivery (see
     deliverInheritedBusinesses). Nothing is sold, nothing vanishes.
   - No living heir: sold at the real valuation via sellSmallBusiness;
     the proceeds land in the dead player's cash (the estate) and are
     journalled in both lives.
   Returns { inherited: [{biz, heir}], soldToEstate: [{biz, amount}] }. */
export function transferBusinessesOnDeath(S, continuingChildId = null) {
  ensureExtendedState(S);
  const outcome = { inherited: [], soldToEstate: [] };
  const businesses = [...getBusinesses(S)];
  for (const biz of businesses) {
    /* A closed business is not inherited and not sold again: it is
       named as closed and excluded, whoever the will names. */
    if (biz.dead || biz.closedYear) {
      removeBusinessFromList(S, biz);
      outcome.closedExcluded = [...(outcome.closedExcluded || []), { biz }];
      recordJournal(S, `${biz.name} had already closed, so no heir takes it and nothing from it joins the estate.`, 'milestone');
      continue;
    }
    const trust=activateCompanyTrust(S,biz);if(trust){const heir=S.people[trust.beneficiaries[0].personId];removeBusinessFromList(S,biz);outcome.inherited.push({biz,heir,trust});continue;}
    let { heir } = resolveBusinessHeir(S, biz);
    if(!heir&&(biz.familyCoOwners||[]).length&&continuingChildId)heir=S.people[continuingChildId];
    if (heir) {
      biz.heirId = heir.id;
      removeBusinessFromList(S, biz);
      outcome.inherited.push({ biz, heir });
      recordJournal(
        S,
        `${biz.name} passes to ${heir.fullName || heir.firstName} (${heir.id === continuingChildId ? 'your heir, who continues this life' : 'named heir in your will'}).`,
        'milestone'
      );
    } else {
      const sold = sellBusinessAtValuation(S, biz);
      const amount = sold && sold.ok ? (sold.amount || 0) : 0;
      outcome.soldToEstate.push({ biz, amount });
      recordJournal(
        S,
        `No heir was named for ${biz.name}, so it was sold for ${formatMoney(amount, S.country)} and the money went to your estate.`,
        'money'
      );
    }
  }
  return outcome;
}

/* Deliver the stashed inherited businesses into the continuing child's
   life (called from continueAsChild AFTER nextS exists). A business whose
   heir IS the continuing child moves into nextS.career.businesses with a
   journal line, so the heir actually runs it. A business whose heir is
   someone else is journalled to the continuing child so they are told
   what happened to it — it belongs to that heir now, not to this life. */
export function deliverInheritedBusinesses(nextS, outcome, continuingChildId, deadPlayerGender = 'm') {
  if (!nextS || !outcome) return { delivered: [], toldAbout: [] };
  ensureExtendedState(nextS);
  const delivered = [];
  const toldAbout = [];
  const parentWord = deadPlayerGender === 'f' ? 'mother' : 'father';
  for (const { biz } of (outcome.closedExcluded || [])) {
    recordJournal(nextS, `${biz.name} had already closed before the death, so it was not inherited.`, 'milestone');
  }
  for (const { biz, heir, trust } of (outcome.inherited || [])) {
    if (biz.dead || biz.closedYear) continue;
    if(trust)continue;
    if (heir && heir.id === continuingChildId) {
      if (!Array.isArray(nextS.career.businesses)) nextS.career.businesses = [];
      const copy = structuredClone(biz);copy.heirId=heir.id;convertBusinessFiguresInPlace(nextS,copy,nextS.country);


      nextS.career.businesses.push(copy);
      nextS.career.business = copy;
      delivered.push(copy);
      recordJournal(
        nextS,
        `You inherited ${biz.name} from your ${parentWord} and now run it yourself.`,
        'milestone'
      );
    } else {
      const owner=nextS.people?.[heir.id];if(owner){owner.ownedBusinesses??=[];if(!owner.ownedBusinesses.some(b=>b.id===biz.id))owner.ownedBusinesses.push(structuredClone(biz));owner.career??={};owner.career.businessOwnerIds=owner.ownedBusinesses.map(b=>b.id);}
      toldAbout.push({ biz, heir });
      recordJournal(
        nextS,
        `${heir.fullName || heir.firstName} inherited ${biz.name} from your ${parentWord}.`,
        'milestone'
      );
    }
  }
  for (const { biz, amount } of (outcome.soldToEstate || [])) {
    recordJournal(
      nextS,
      `No heir was named for ${biz.name}, so it was sold for ${formatMoney(amount, nextS.country)} and the money went to the estate.`,
      'money'
    );
  }
  return { delivered, toldAbout };
}

/* ------------------------------------------------------------------ */
/* Render sections (HTML strings — the coordinator wires them into     */
/* views.js; this file never touches views.js itself)                  */
/* ------------------------------------------------------------------ */

/* Will section for ONE business card (Ventures card). Shows the current
   heir or the plain warning that the business will be sold to the
   estate, plus a Name-your-heir button per eligible person. Buttons use
   the biz-set-heir action (data-person + data-biz) handled in main.js. */
export function renderBusinessWillSection(S, biz) {
  if (!biz) return '';
  if (biz.dead || biz.closedYear) return `<div style="border-top:1px dashed var(--line-soft);padding-top:8px;margin-top:8px"><div class="muted"><strong>Will &amp; heir:</strong> ${esc(biz.name)} is closed. A closed business passes to no heir and adds nothing to the estate.</div></div>`;
  const { heir } = resolveBusinessHeir(S, biz);
  const eligible = listEligibleHeirs(S);
  const heirLine = biz.trustPlan?'Company trust plan overrides the individual heir for this company.':heir
    ? `Heir: <strong>${esc(heir.fullName || heir.firstName)}</strong>, ${esc(biz.name)} passes to them when you die.`
    : `<strong>No heir named</strong>, ${esc(biz.name)} will be sold and the money will go to your estate.`;
  const buttons = eligible.length > 0
    ? eligible.map(e => `
      <button class="btn btn-sm ${heir && heir.id === e.person.id ? 'btn-navy' : ''}" data-action="biz-set-heir" data-biz="${esc(biz.id)}" data-person="${esc(e.person.id)}">
        ${heir && heir.id === e.person.id ? '✓ ' : ''}${esc(e.person.fullName || e.person.firstName)} (${esc(e.relation)}${e.adult ? '' : ', under 18, held in trust'})
      </button>`).join('')
    : `<span class="muted">Nobody can inherit. No living spouse, child, parent, sibling or next-in-line relative.</span>`;
  return `
    <div style="border-top:1px dashed var(--line-soft);padding-top:8px;margin-top:8px">
      <div class="muted" style="margin-bottom:6px"><strong>Will &amp; heir:</strong> ${heirLine}</div>${biz.estateTrust?'<p class="muted">Held in trust until age 18: the business waits. No free trustee, no child work.</p>':''}
      ${renderTrustPlan(S,biz)}<div style="display:flex;flex-wrap:wrap;gap:6px">
        ${buttons}${biz.heirId ? `<button class="btn btn-sm" data-action="biz-clear-heir" data-biz="${esc(biz.id)}">No heir: sell ${esc(biz.name)} into my estate</button>` : ''}
      </div>${estateRulesHtml()}
    </div>`;
}

/* The leave-behind rules, said once, short. Both heir cards print this. */
function estateRulesHtml() {
  return '<details><summary>Rules for what you leave behind</summary><p class="muted">The company counts in what you leave. Whoever inherits pays their share in cash, or over 24 months with no interest. Unpaid company bills stay with the company. A child under 18 holds it only through a paid trust plan.</p></details>';
}

/* Heir section for the will card (Finance tab, next to the charity
   buttons — coordinator wires it in). Same biz-set-heir action, without
   data-biz, so it sets the will's primary heir. */

/* The will screen while the player is alive and the death page print
   the same record: buildPlayerEstateRecord is the one settlement, with
   named companies in kind, charity and UK tax struck once. The old
   preview divided net worth as cash and hid the tax, so its lines
   were not the lines probate paid. */
function willSharesHtml(S) {
  const record = buildPlayerEstateRecord(S);
  const st = record.settlement;
  const money = (v) => formatMoney(v, S.country);
  if (!st.ok) return `<div class="muted"><strong>If you died today:</strong> your estate is ${esc(money(record.gross || 0))}. ${esc(st.reason || '')} The shares cannot be divided until the save holds the heirs.</div>`;
  /* Weak29-C: a part label ending '(modelled)' nested inside this
     list's own brackets reads ', modelled' here; the death page
     prints the same part as its own line, brackets and all.
     Weak31-D: settlement fees/losses are their own rows, not parts. */
  const parts = st.estate.parts.filter(x => !['inheritance tax paid', 'probate fee paid', 'contest court costs paid', 'missing heir search fee paid', 'self-custody crypto unreachable, key lost', 'missing heir share held unclaimed'].includes(x.label))
    .map(x => `${esc(money(x.amount))} in ${esc(String(x.label).replace(/ \(modelled\)$/, ', modelled'))}`).join(', ');
  /* Every figure follows from the one above it: the estate, the deferred
     mahr paid first, the charity share of what is left, the tax, and
     what is divided. The record already takes them in that order. */
  const owed = Number(st.mahr && st.mahr.owed) || 0;
  const wife = owed > 0 && st.mahr.wifeId ? S.people[st.mahr.wifeId] : null;
  const mahrRow = owed > 0
    ? `<div class="muted">Deferred mahr${wife ? ` owed to ${esc(wife.fullName || wife.firstName)}` : ''}, paid first: ${esc(money(owed))}. That leaves ${esc(money(Math.max(0, record.gross - owed)))}.${st.mahr.unpaid > 0 ? ` The estate cannot pay the last ${esc(money(st.mahr.unpaid))} of the mahr.` : ''}</div>`
    : '';
  const held = st.lifeInterest?.amount || 0;
  const divided = st.distributable + held;
  const charity = st.charity > 0
    ? `<div class="muted">Your will leaves ${esc(String(st.charityPct))}% of ${owed > 0 ? 'that' : 'it'} (${esc(money(st.charity))}) to charity${st.tax > 0 ? '.' : `, so ${esc(money(divided))} is divided.`}</div>`
    : '';
  const taxRow = st.tax > 0
    ? `<div class="muted">Inheritance tax of ${esc(money(st.tax))} comes off, so ${esc(money(divided))} is divided.</div>`
    : (st.charity > 0 ? '' : `<div class="muted">${esc(money(divided))} is divided.</div>`);
  const lifeRow = held > 0
    ? `<li><span>Held for the children, the income of it to the survivor for life; the capital is not paid now</span><span class="figs">${esc(money(held))}</span></li>`
    : '';
  return `<div class="muted" style="margin-bottom:6px"><strong>If you died today:</strong> the estate is ${esc(money(record.gross))}${parts ? ` (${parts})` : ''}.</div>
        ${mahrRow}${charity}${taxRow}${(st.depthLines || []).map(line => `<div class="muted">${esc(line)}</div>`).join('')}
        <ul class="trc-lines">${st.lines.map(l => `<li><span>${esc(l.name)}, ${esc(l.relation)}${l.amount > 0 && l.fraction > 0 ? ' (' + (l.fraction * 100).toFixed(2) + '%)' : ' (no share: the debts are larger than the estate)'}${l.charge > 0 ? `, after an estate charge of ${esc(money(l.charge))}` : ''}</span><span class="figs">${esc(money(l.amount))}</span></li>`).join('')}${lifeRow}</ul>
`;
}

/* extraHtml is printed under the heir buttons and above the "Rules for what you leave behind" disclosure: the
   custody line belongs with the heir list, not inside a rules disclosure the player has to open. */
export function renderWillHeirSection(S, extraHtml = '') {
  ensureExtendedState(S);
  const primaryId = S.willPlan ? S.willPlan.primaryHeirId : null;
  const primary = primaryId && S.people ? S.people[primaryId] : null;
  const eligible = listEligibleHeirs(S);
  const hasBiz = (S.career?.businesses || []).some(b => b && !b.dead && !b.isBranch);
  const heirLine = (primary && primary.alive)
    ? `Primary heir: <strong>${esc(primary.fullName || primary.firstName)}</strong>. ${esc(primaryHeirEffectText(S, primary.fullName || primary.firstName))}`
    : hasBiz ? `<strong>No primary heir named</strong>, your businesses will be sold and the money will go to your estate. ${esc(primaryHeirEffectText(S, 'A primary heir'))}`
    : `<strong>No primary heir named</strong>. ${esc(primaryHeirEffectText(S, 'A primary heir'))}`;
  const buttons = eligible.length > 0
    ? eligible.map(e => `
      <button class="btn btn-sm ${primary && primary.id === e.person.id ? 'btn-navy' : ''}" data-action="biz-set-heir" data-person="${esc(e.person.id)}">
        ${primary && primary.id === e.person.id ? '✓ ' : ''}${esc(e.person.fullName || e.person.firstName)} (${esc(e.relation)}${e.adult ? '' : ', under 18, held in trust'})
      </button>`).join('')
    : `<span class="muted">Nobody can inherit. No living spouse, child, parent, sibling or next-in-line relative.</span>`;
  return `
    <div style="border-top:1px dashed var(--line-soft);padding-top:8px;margin-top:8px">
      ${willSharesHtml(S)}</div>
    <div style="border-top:1px dashed var(--line-soft);padding-top:8px;margin-top:8px">
      <div class="muted" style="margin-bottom:6px">${heirLine}</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        ${buttons}${primary && primary.alive ? `<button class="btn btn-sm" data-action="will-clear-heir">No primary heir: let the law decide</button>` : ''}
      </div>${extraHtml}${estateRulesHtml()}
    </div>`;
}
