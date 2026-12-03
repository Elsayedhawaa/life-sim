/* ============================================================================
   v555 — THE STEPS A STAGED COMPANY ACTUALLY NEEDS, in one list.
   His words: "start small" told him nothing and the game then made him press
   Next Month fifteen times before anything sold. Measured on the live head,
   every staged type needs between two and four decisions, and the rest of the
   waiting was the engine's progress bar with no action in it.

   This module is the single list. A step is one thing the player does, what it
   costs, what it unlocks, and whether the business can trade without it. The
   screens render these objects and the engine's own actions are what complete
   them, so there is no second description to drift: every cost below is read
   from the same figure the action charges, and tests/company-steps.test.js
   asserts that against a real click on each action.

   The month count on the row is steps.length, never a stored number, so adding
   a step changes the row by itself.
   ============================================================================ */
import { COMPANY_SECTORS, companyBase } from './companyLifecycle.js';
import { roleWageLocal } from './businessStaff.js';
import { convertCurrency } from '../data/economy.js';

const done = (v) => v === true;

/* One step object. `costLocal` is what the click charges, in the business's own
   money; `unlocks` is one short line for the row; `required` means the business
   cannot trade at all until it is done. */
function step(id, label, costLocal, unlocks, required, isDone) {
  return { id, label, costLocal: Math.max(0, Math.round(costLocal || 0)), unlocks, required: !!required, done: !!isDone };
}

export function companyOpenSteps(S, biz) {
  const t = biz?.enterprise;
  const p = COMPANY_SECTORS[t?.sector];
  if (!t || !p) return [];
  const base = companyBase(S, biz);
  const bookCountry = biz.figuresCurrency || biz.country || S.country;
  const steps = [];
  /* 1. The market. Without a product brief there is nothing to prepare for. */
  steps.push(step('niche', `Choose the ${p.unit === 'orders' ? 'range' : 'market'}`,
    0, `${p.unit === 'orders' ? 'What you sell, and its price' : 'What you sell'}`, true, t.niche !== null));
  /* 2. Premises, when the sector refuses to open from home. Cost is the same
        figure companyAction('premises') charges: base x [0,2,10,50][next]. */
  const needOffice = Number(p.minPremises) || 0;
  if (needOffice > 0) {
    const next = Math.min(3, (Number(t.office) || 0) + 1);
    steps.push(step('premises', `Move into a ${p.premises[next].toLowerCase()}`,
      Math.round(base * [0, 2, 10, 50][next]), `Room to trade, and a rent of ${Math.round(base * (p.rent[next] || 0))} a month`, true,
      (Number(t.office) || 0) >= needOffice));
  }
  /* 3. The role the sector cannot trade without (a pharmacist, a doctor, a
        driver, a teacher). Onboarding is one month's wage, the same charge
        hireBusinessEmployee makes. */
  if (p.core) {
    const have = (biz.staff || []).some(w => String(w.role || '') === p.core);
    const wage = Math.round(convertCurrency(roleWageLocal(S, p.core, biz.country || S.country, biz), biz.country || S.country, bookCountry, S.year));
    steps.push(step('core', `Hire a ${p.core}`, wage, `Nothing is served without one`, true, have));
  }
  /* 4. The first stock order, when the sector sells goods. The bill is the
        same one companyAction('order') charges, and it now lands the month
        after the first sales (see the settlement). */
  if (p.stock) {
    /* The bill cannot be known before the market is chosen: the order is sized
       from the range's capacity and priced from its unit cost. Until then the
       step says so rather than printing a figure that is not the charge. */
    const qty = Math.round(Math.max(Number(t.capacity) || 0, Number(t.baseCapacity) || 0));
    const unit = Math.max(1, Math.round((Number(t.unitCost) || 0)));
    const priced = t.niche !== null && Number(t.unitCost) > 0;
    const st = step('stock', 'Order the first stock', priced ? qty * unit : 0,
      priced ? 'Something to sell on the first day' : 'Priced once you choose the market', false,
      (Number(t.stock) || 0) > 0 || (Number(t.pendingStock) || 0) > 0);
    st.priced = priced;
    steps.push(st);
  }
  /* 5. Open. Nothing sells until this click. */
  steps.push(step('open', 'Open for business', 0, 'Trading starts the next month', true, t.stage === 'trading'));
  return steps;
}

/* The month count on the row comes from the list, never from a stored figure. */
export function companyStepsMonths(S, biz) { return companyOpenSteps(S, biz).length; }

/* All in, from picking the type to the first month it sells: the capital the
   launch charges plus every step that charges money. */
export function companyAllInLocal(S, biz, capitalLocal = 0) {
  const steps = companyOpenSteps(S, biz);
  const stepCost = steps.reduce((n, s) => n + (s.done ? 0 : s.costLocal), 0);
  return { capitalLocal: Math.round(capitalLocal || 0), stepCost, allIn: Math.round((capitalLocal || 0) + stepCost), months: steps.length, steps };
}

/* The next step the player has to take, for the row's one-line "what next". */
export function companyNextStep(S, biz) {
  const steps = companyOpenSteps(S, biz);
  return steps.find(s => !s.done && s.required) || steps.find(s => !s.done) || null;
}
