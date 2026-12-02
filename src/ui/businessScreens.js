/* v534 — THE BUSINESS SIDE, REBUILT.
   Text rule on every screen here: labels and figures only. No sentences, no explanations, no derivations, no headlines that
   describe the screen. One figure per fact, computed once (businessLastMonthNet for profit, businessRunway for months left,
   the engine for anything projected). One primary button per screen. Real navigation with state: the list, a business with
   four tabs, a branch that knows the tab it came from, and a projection before opening.
   Sources for every number live in code comments, never on the screen. */
import { businessLastMonthNet } from '../systems/moneyTruth.js';
import { businessRunway } from '../systems/businessGrowth.js';
import { listBranches, branchSetupCost } from '../systems/businessBranches.js';
import { formatMoney, getCountry } from '../data/countries.js';
import { createBusiness, businessValuation } from '../systems/businessEngine.js';
import { launchSmallBusiness } from '../systems/careerEducationEngine.js';
import { computeBusinessMonthFull } from '../systems/businessMonthly.js';
import { techAction } from '../systems/techStartup.js';
import { getBusinessLoan, businessLoanTerms } from '../systems/businessLoans.js';
import { ensureExitState, MBO_DISCOUNT, ipoThreshold, franchiseThreshold, FRANCHISE_MAX, IPO_COST_RATE, FRANCHISE_ROYALTY_RATE } from '../systems/businessExits.js';
import { OPS_STOCK_PACKS, usesPhysicalStock, opsMonthlyUnits, opsUnitCost, ensureOpsState } from '../systems/businessOperations.js';
import { staffRolesForType, roleWageLocal } from '../systems/businessStaff.js';
import { equipmentPlan, equipmentQuote, equipmentAssetValue, ASSET_TYPES, ASSET_TIERS } from '../systems/companyEquipment.js';
import { businessIsManaged } from '../systems/businessCapacity.js';
import { managerWageForBusiness, managerShortlist } from '../systems/businessManager.js';
import { menuLines, menuExtrasAvailable, menuTotals, menuReconciliation, shopLook, shopLookCost, seatUpgradeCost, shopSeatLine, fitOwnRoom, shopItemPrice, shopWebState, shopWebPanel, managerBudget, staffWageBill, managerRosterState, managerBudgetShown, CAFE_LOOKS } from '../systems/businessShop.js';
import { hasCatalog } from '../systems/businessCatalog.js';
import { operatingBase } from '../systems/companyOperatingContent.js';
import { convertCurrency } from '../data/economy.js';

const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (S, v) => esc(formatMoney(Math.round(Number(v) || 0), S.country));
const signed = (S, v) => `${(Number(v) || 0) < 0 ? '−' : ''}${esc(formatMoney(Math.abs(Math.round(Number(v) || 0)), S.country))}`;
/* Prices are printed to the piastre: a 10% step on a 3 EGP coffee has to move the number on screen, or the button is a lie. */
const priceText = (S, v) => `${(Number(v) || 0).toFixed(2)} ${esc(formatMoney(0, S.country).replace(/[0-9.,\s]/g, ''))}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* One word for the state of a business. */
export function businessStatusWord(S, biz) {
  if (!biz) return '';
  if (biz.dead) return 'Closed';
  /* The word comes from the same figure printed beside it: businessTotals, the whole business including every branch.
     A profitable parent with a losing branch reads Losing, because the money on the row reads a loss. */
  const t = businessTotals(S, biz);
  if (!t.hasPL) return 'New';
  return t.net < 0 ? 'Losing' : 'Profitable';
}

/* ONE UNIT, ONE FIGURE, ONE WORD. A branch row, the home-site row and the branch screen all read this, so a row can
   never print a word from one record beside a figure from another. The business row above them uses businessTotals. */
function unitLine(S, unit) {
  const net = businessLastMonthNet(S, unit);
  const word = unit.dead ? 'Closed'
    : (unit.isBranch && !unit.manager) ? 'Unmanaged'
      : !net.hasPL ? 'New'
        : net.net < 0 ? 'Losing' : 'Profitable';
  return { net, word };
}

/* Months of money left, and only when it is short enough to act on. */
function runwayMonths(S, biz) {
  const rw = businessRunway(S, biz);
  if (!rw.losing || rw.months === null || rw.months >= 12) return '';
  return `${rw.months} mo`;
}

/* A BUSINESS IS EVERY UNIT IT RUNS. Its row, its headline and its totals are the parent record plus every branch record, added
   once each with businessLastMonthNet. A branch never appears in the portfolio total on its own, so nothing is counted twice
   and nothing is left out. */
export function businessTotals(S, biz) {
  const recs = [biz, ...listBranches(S, biz)];
  const settled = recs.map(r => businessLastMonthNet(S, r)).filter(x => x.hasPL);
  const sum = k => settled.reduce((n, x) => n + (Number(x[k]) || 0), 0);
  return { hasPL: settled.length > 0, net: sum('net'), revenue: sum('revenue'), costs: sum('costs'), tax: sum('tax') };
}

/* Customers from the engine's own sold units last month. */
function customersOf(pl) {
  if (!Array.isArray(pl?.items)) return null;
  const n = Math.round(pl.items.reduce((a, i) => a + (Number(i.units) || 0), 0));
  return n || null;
}

/* ---------------------------------------------------------------- 1. businesses */
export function renderBusinessesScreen(S, portfolio, unmanaged = null) {
  const rows = portfolio.map(biz => {
    const net = businessTotals(S, biz);
    const left = runwayMonths(S, biz);
    const word = (unmanaged && unmanaged.has(biz.id)) ? 'Unmanaged' : businessStatusWord(S, biz);
    return `<button class="biz-row" data-action="biz-open" data-biz="${esc(biz.id)}">
      <span class="biz-row-main"><span class="biz-row-title">${esc(biz.name)}</span><span class="biz-tag">${esc(word)}</span></span>
      <span class="biz-row-money"><strong class="${(net.net || 0) < 0 ? 'text-bad' : 'text-good'}">${net.hasPL ? signed(S, net.net) : '—'}</strong>${left ? `<small>${esc(left)}</small>` : ''}</span>
    </button>`;
  }).join('');
  /* The total is the sum of the rows above it and nothing else: same function per row, added once. A branch is part of its
     parent business, not a row here, so it is not added a second time. */
  const settled = portfolio.filter(b => businessTotals(S, b).hasPL);
  const totalNet = settled.reduce((n, b) => n + businessTotals(S, b).net, 0);
  const total = settled.length
    ? `<div class="biz-total"><small>Last month, all together</small><strong class="${totalNet < 0 ? 'text-bad' : 'text-good'}">${signed(S, totalNet)}</strong></div>`
    : '';
  return `${total}<div class="biz-list">${rows || '<p class="muted">No businesses</p>'}</div>
    <div class="biz-actions"><button class="btn btn-primary" data-action="biz-desk" data-desk="start">New business</button></div>`;
}

/* ---------------------------------------------------------------- 2. a business */
const TABS = [['overview', 'Overview'], ['branches', 'Branches'], ['staff', 'Staff'], ['products', 'Products']];

/* Overview is a list, not a dashboard: the headline profit is above, and every line under it is a row you can tap. */
function overviewTab(S, biz) {
  const t = businessTotals(S, biz);
  const rw = businessRunway(S, biz);
  const cust = [biz, ...listBranches(S, biz)].reduce((n, r) => n + (customersOf(r.lastPL) || 0), 0);
  const row = (label, value, action, area = '') => {
    const inner = `<span class="biz-row-main"><span class="biz-row-title">${esc(label)}</span></span>
      <span class="biz-row-figs">${value === '' ? '' : `<strong>${value}</strong>`}</span>`;
    return action
      ? `<button class="biz-row biz-row-flat" data-action="${action}"${area ? ` data-area="${area}"` : ''}>${inner}<span class="biz-row-go" aria-hidden="true">›</span></button>`
      : `<div class="biz-row biz-row-flat">${inner}</div>`;
  };
  const loan = getBusinessLoan(S, biz);
  const eq = hasEquipment(biz) ? equipmentAssetValue(biz) : null;
  const exitState = ensureExitState(S, biz);
  const valuation = exitState ? businessValuation(exitState) : null;
  if (usesPhysicalStock(biz)) ensureOpsState(S, biz);
  const stockOnHand = usesPhysicalStock(biz) ? Math.round(Number(biz.stockLevel) || 0) : null;
  return `<div class="biz-list">
    ${row('Takings', t.hasPL ? money(S, t.revenue) : '—', 'biz-tab', 'products')}
    ${row('Costs', t.hasPL ? money(S, t.costs) : '—', 'biz-list', 'costs')}
    ${row('Tax', t.hasPL ? money(S, t.tax) : '—')}
    ${row('Cash', money(S, rw.equity))}
    ${row('Customers', cust ? cust.toLocaleString() : '—', 'biz-tab', 'branches')}
    ${row('Loans', loan ? money(S, loan.balance) : `from ${money(S, businessLoanTerms(S, 0, { typeId: biz.typeId }).minAmount)}`, 'biz-list', 'loans')}
    ${eq === null ? '' : row('Equipment', money(S, eq), 'biz-list', 'equipment')}
    ${row('Operations', stockOnHand === null ? '—' : `${stockOnHand.toLocaleString()} units`, 'biz-list', 'operations')}
    ${row('Sell this business', valuation === null ? '—' : money(S, valuation), 'biz-list', 'exit')}
  </div>`;
}

function branchesTab(S, biz, uiState) {
  const branches = listBranches(S, biz);
  const homeCust = customersOf(biz.lastPL);
  const home = unitLine(S, biz);
  const homeRow = `<button class="biz-row" data-action="biz-branch" data-biz="${esc(biz.id)}" data-branch="${esc(biz.id)}">
      <span class="biz-row-main"><span class="biz-row-title biz-row-title-wrap">${esc(biz.premises?.kind === 'home' ? 'Home' : (biz.city || 'Main'))}</span><span class="biz-tag">${esc(home.word)}</span></span>
      <span class="biz-row-figs"><small>${homeCust === null ? '—' : `${homeCust.toLocaleString()} customers`}</small><small class="${(home.net.net || 0) < 0 ? 'text-bad' : 'text-good'}">profit ${home.net.hasPL ? signed(S, home.net.net) : '—'}</small></span><span class="biz-row-go" aria-hidden="true">›</span>
    </button>`;
  const rows = branches.map(br => {
    const line = unitLine(S, br);
    const cust = customersOf(br.lastPL);
    return `<button class="biz-row" data-action="biz-branch" data-biz="${esc(biz.id)}" data-branch="${esc(br.id)}">
      <span class="biz-row-main"><span class="biz-row-title biz-row-title-wrap">${esc(br.name)}</span><span class="biz-tag">${esc(line.word)}</span></span>
      <span class="biz-row-figs"><small>${cust === null ? '—' : `${cust.toLocaleString()} customers`}</small><small class="${(line.net.net || 0) < 0 ? 'text-bad' : 'text-good'}">profit ${line.net.hasPL ? signed(S, line.net.net) : '—'}</small></span><span class="biz-row-go" aria-hidden="true">›</span>
    </button>`;
  }).join('');
  /* Add branch: the city and what it costs, chosen here. The price is branchSetupCost, the same function the opening charges. */
  const cities = uiState && uiState.bizAddBranch
    ? `<div class="biz-picks">${(getCountry(biz.country || S.country).cities || []).map(c => `<button class="btn btn-sm" data-action="biz-branch-open" data-biz="${esc(biz.id)}" data-city="${esc(c)}" data-branch-type="shop">${esc(c)} · ${money(S, branchSetupCost(S, biz, c)?.setupCost ?? 0)}</button>`).join('')}</div>`
    : '';
  return `${homeRow}${rows}${cities}`;
}

function staffTab(S, biz) {
  /* One person per block: the name owns its own line, the role and the place sit under it with the wage, and the Fire button
     sits on that second line. A name can never be squeezed to a column of single letters. */
  const place = (rec) => (rec.isBranch ? rec.name : (rec.premises?.kind === 'home' ? 'Home' : (rec.city || 'Main')));
  const people = [{ rec: biz, list: biz.staff || [] }, ...listBranches(S, biz).map(br => ({ rec: br, list: br.staff || [] }))];
  const rows = people.flatMap(({ rec, list }) => list.map(e => `<div class="biz-person">
      <div class="biz-person-name">${esc(e.name)}</div>
      <div class="biz-person-meta"><span class="biz-person-role">${esc(e.role || '')}</span><span class="biz-person-place">${esc(place(rec))}</span><span class="mono">${money(S, e.wageLocal || 0)}</span><button class="btn btn-sm" data-action="biz-fire" data-biz="${esc(rec.id)}" data-staff="${esc(e.id)}">Fire</button></div>
    </div>`)).join('');
  const roles = [...new Set((biz.lastPL?.items || []).map(i => i.role).filter(Boolean))];
  const hires = roles.length
    ? `<div class="biz-picks">${roles.map(r => `<button class="btn btn-sm" data-action="biz-hire" data-biz="${esc(biz.id)}" data-role="${esc(r)}" data-tier="mid">Hire ${esc(r)}</button>`).join('')}</div>`
    : '';
  return `<div class="biz-people">${rows || '<p class="muted">No staff</p>'}</div>${hires}`;
}

function productsTab(S, biz) {
  /* The menu is the shop. Each line carries its own price, what it costs to make, and what it sold last month, and it
     opens its own screen where the price moves. */
  const lines = menuLines(S, biz);
  if (!lines.length) return `<div class="biz-list">${flatRow('Menu', 'not set')}</div>`;
  const rows = lines.map(l => {
    const moved = l.priceLast !== null && Math.abs(l.priceLast - l.price) > 0.004;
    const subs = `${priceText(S, l.price)} · margin ${priceText(S, l.margin)}${moved ? `\nsold at ${priceText(S, l.priceLast)} last month` : ''}`;
    return `<button class="biz-row biz-row-flat" data-action="biz-item" data-biz="${esc(biz.id)}" data-item="${esc(l.id)}">
      <span class="biz-row-main"><span class="biz-row-title">${esc(l.label)}</span>${subs.split('\n').map(x => `<span class="biz-row-sub">${esc(x)}</span>`).join('')}</span>
      <span class="biz-row-figs"><small>${l.soldLast === null ? '—' : `${Math.round(l.soldLast).toLocaleString()} sold`}</small></span>
      <span class="biz-row-go" aria-hidden="true">›</span>
    </button>`;
  }).join('');
  const rec = menuReconciliation(S, biz, lines);
  const seat = shopSeatLine(S, biz);
  return `<div class="biz-list">${rows}
    ${rec ? flatRow('Menu lines, last month', money(S, rec.menuLast)) : ''}
    ${rec && rec.offMenu !== 0 ? flatRow('Beyond the menu, last month', signed(S, rec.offMenu), '', '', rec.sub) : ''}
    ${rec ? flatRow('Takings, last month', money(S, rec.takings)) : ''}
    ${flatRow('Seats', `${seat.seats}`, 'biz-look', ` data-biz="${esc(biz.id)}"`)}
    ${flatRow('Room a day', '', '', '', `${seat.seats} seats serve ${seat.perDay} customers a day, the menu asks for ${seat.askPerDay}${seat.full ? (seat.askPerDay > seat.perDay ? ', more than the room serves' : ', as much as the room serves') : ''}`)}
    ${flatRow('Website and online ordering', shopWebState(S, biz).word, 'biz-web', ` data-biz="${esc(biz.id)}"`)}
  </div>`;
}

export function renderBusinessHomeScreen(S, biz, tab = 'overview', uiState = null) {
  const net = businessTotals(S, biz);
  const pl = biz.lastPL || null;
  const monthLabel = pl ? `${MONTHS[(pl.month || 1) - 1]} ${pl.year}` : '';
  const body = tab === 'branches' ? branchesTab(S, biz, uiState)
    : tab === 'staff' ? staffTab(S, biz)
      : tab === 'products' ? productsTab(S, biz)
        : overviewTab(S, biz);
  /* One primary button, and it is the one that changes the next month's money. */
  /* One primary button per tab, and it acts in the tab: add a branch, hire, or set prices. */
  const primary = tab === 'branches' ? `<button class="btn btn-primary" data-action="biz-add-branch">Add branch</button>`
    : tab === 'staff' ? `<button class="btn btn-primary" data-action="biz-list" data-area="hire">Hire</button>`
      : tab === 'products' ? (hasCatalog(biz.typeId)
        ? `<button class="btn btn-primary" data-action="biz-list" data-area="additem">Add item</button>`
        : hasEquipment(biz)
          ? `<button class="btn btn-primary" data-action="biz-area" data-area="products">Build and release</button>`
          : `<button class="btn btn-primary" data-action="biz-list" data-area="stock">Order stock</button>`)
        : '';
  return `<div class="biz-home">
    <div class="biz-home-head"><button class="btn btn-sm" data-action="biz-back">‹ Businesses</button><h3>${esc(biz.name)}</h3></div>
    <div class="biz-headline"><small>Profit${monthLabel ? `, ${esc(monthLabel)}` : ''}</small><strong class="${(net.net || 0) < 0 ? 'text-bad' : 'text-good'}">${net.hasPL ? signed(S, net.net) : '—'}</strong></div>
    <nav class="biz-tabs" aria-label="Business">${TABS.map(([id, label]) => `<button class="${tab === id ? 'active' : ''}" aria-pressed="${tab === id}" data-action="biz-tab" data-area="${id}">${label}</button>`).join('')}</nav>
    ${body}
    <div class="biz-actions">${primary}</div>
  </div>`;
}

/* ---------------------------------------------------------------- 3. a branch */
export function renderBranchScreen(S, parent, branch) {
  const line = unitLine(S, branch);
  const net = line.net;
  const pl = branch.lastPL || null;
  const rw = businessRunway(S, branch);
  const staff = (branch.staff || []).length;
  const cust = customersOf(pl);
  const rows = [
    ['Status', branch.dead ? 'Closed' : (branch.manager ? 'Managed' : 'Unmanaged')],
    ['Where', `${esc(branch.city || '')}${branch.premises?.label ? ` · ${esc(branch.premises.label)}` : ''}`],
    ['Rent', money(S, pl?.rent ?? branch.premises?.monthlyRentLocal ?? 0)],
    ['Staff', `${staff}`],
    ['Customers', cust === null ? '—' : cust.toLocaleString()],
    ['Profit', net.hasPL ? signed(S, net.net) : '—'],
    ['Cash', money(S, rw.equity)],
    ['Runway', rw.losing && rw.months !== null ? `${rw.months} mo` : '—'],
  ].map(([k, v]) => `<div class="biz-line"><span class="biz-line-label">${esc(k)}</span><span class="biz-line-value">${v}</span></div>`).join('');
  return `<div class="biz-home">
    <div class="biz-home-head"><button class="btn btn-sm" data-action="biz-branch-back">‹ ${esc(parent.name)}</button><h3>${esc(branch.name)}</h3></div>
    <div class="biz-pl">${rows}</div>
    <div class="biz-actions"><button class="btn btn-primary" data-action="biz-area" data-area="operations">Move</button></div>
  </div>`;
}

/* ---------------------------------------------------------------- 4. before you open */
export function projectBusiness(S, typeId, opts = {}) {
  let clone, made, biz;
  const attempts = opts.mode
    ? [{ mode: opts.mode, runBy: opts.runBy || 'self' }]
    : [{ mode: 'full_time', runBy: 'self' }, { mode: 'part_time', runBy: 'self' }, { mode: 'full_time', runBy: 'manager' }];
  for (const a of attempts) {
    try { clone = structuredClone(S); } catch (_) { return null; }
    clone.career = clone.career || {};
    clone.career.businesses = [];
    clone.career.business = null;
    made = launchSmallBusiness(clone, typeId, 'Projection', a) || createBusiness(clone, typeId, 'Projection', a);
    if (made && made.ok !== false) { biz = (clone.career.businesses || []).slice(-1)[0]; if (biz) { opts = { ...opts, ...a }; break; } }
  }
  if (!biz) return null;
  if (biz.tech && !biz.tech.niche) { try { techAction(clone, biz, 'niche', 'saas'); } catch (_) {} }
  let pl = null, firstEarningMonth = null;
  for (let i = 1; i <= 36; i++) {
    clone.month = (clone.month || 1) + 1;
    if (clone.month > 12) { clone.month = 1; clone.year = (clone.year || 2000) + 1; }
    if (biz.tech && biz.tech.stage === 'ready') { try { techAction(clone, biz, 'release'); } catch (_) {} }
    const monthPl = computeBusinessMonthFull(clone, biz);
    if (!monthPl) continue;
    pl = monthPl;
    if (firstEarningMonth === null && (Number(monthPl.revenue) || 0) > 0) { firstEarningMonth = i; break; }
  }
  if (!pl) return null;
  const setup = Math.max(0, Number(biz.capitalInvested) || 0);
  if (firstEarningMonth === null) return { cannotEarn: true, setup, stage: biz.tech ? biz.tech.stage : (biz.enterprise ? biz.enterprise.stage : null) };
  const net = Number(pl.net) || 0;
  return {
    revenue: Number(pl.revenue) || 0, rent: Number(pl.rent) || 0, wages: (Number(pl.wages) || 0) + (Number(pl.manager) || 0),
    other: Number(pl.other) || 0, tax: Number(pl.tax) || 0, net, setup, firstEarningMonth,
    monthsToZero: net < 0 && setup > 0 ? Math.floor(setup / Math.abs(net)) : null,
    mode: opts.mode || 'full_time', runBy: opts.runBy || 'self',
  };
}

/* ---------------------------------------------------------------- 4b. the row lists
   Every one of these is a list of rows. A row either is a figure, or it does the thing and comes back with one line.
   Nothing here explains itself, and no figure is invented: each one is read from the function that owns it. */
function hasEquipment(biz) { return !!(biz && (biz.tech || biz.enterprise)); }

const flatRow = (label, value, action = '', attrs = '', sub = '') => {
  const subLines = sub ? sub.split('\n') : [];
  const inner = `<span class="biz-row-main"><span class="biz-row-title">${esc(label)}</span>${subLines.map(l => `<span class="biz-row-sub">${esc(l)}</span>`).join('')}</span>
      <span class="biz-row-figs">${value === '' ? '' : `<strong>${value}</strong>`}</span>`;
  return action
    ? `<button class="biz-row biz-row-flat" data-action="${action}"${attrs}>${inner}<span class="biz-row-go" aria-hidden="true">›</span></button>`
    : `<div class="biz-row biz-row-flat">${inner}</div>`;
};

/* Costs, split the way last month's P&L split them, and they add up to the printed total. */
function costsList(S, biz) {
  const units = [biz, ...listBranches(S, biz)].filter(u => u.lastPL);
  if (!units.length) return `<div class="biz-list">${flatRow('Last month', '—')}</div>`;
  const sum = key => units.reduce((n, u) => n + Math.round(Number(u.lastPL[key]) || 0), 0);
  const wages = sum('wages'), rent = sum('rent'), other = sum('other'), safety = sum('safetyCost');
  const total = businessTotals(S, biz);
  return `<div class="biz-list">
    ${flatRow('Wages', money(S, wages))}
    ${flatRow('Rent', money(S, rent))}
    ${flatRow('Stock and other', money(S, other))}
    ${safety ? flatRow('Safety', money(S, safety)) : ''}
    ${flatRow('All costs', money(S, total.costs))}
  </div>`;
}

/* One loan at a time, the same record the loan engine services. No loan yet: the three amounts the lender offers. */
function loansList(S, biz) {
  const loan = getBusinessLoan(S, biz);
  if (loan) {
    const one = Math.min(loan.balance, Math.round(loan.monthlyPayment));
    const ten = Math.min(loan.balance, Math.max(one, Math.round(loan.balance * 0.1)));
    return `<div class="biz-list">
      ${flatRow('Balance', money(S, loan.balance))}
      ${flatRow('Payment', `${money(S, loan.monthlyPayment)}/mo`)}
      ${flatRow('Rate', `${(Number(loan.annualRate) * 100).toFixed(1)}% APR`)}
      ${flatRow('Months left', String(Math.round(Number(loan.remainingMonths) || 0)))}
      ${flatRow(`Pay extra ${money(S, one)}`, money(S, one), 'biz-loan-extra', ` data-biz="${esc(biz.id)}" data-amount="${one}"`)}
      ${ten > one ? flatRow(`Pay extra ${money(S, ten)}`, money(S, ten), 'biz-loan-extra', ` data-biz="${esc(biz.id)}" data-amount="${ten}"`) : ''}
    </div>`;
  }
  const terms = businessLoanTerms(S, 0, { typeId: biz.typeId });
  if (!(terms.maxAmount > 0)) return `<div class="biz-list">${flatRow('No loan offered', '—')}</div>`;
  const amounts = [terms.minAmount, Math.round((terms.minAmount + terms.maxAmount) / 2), terms.maxAmount];
  return `<div class="biz-list">${amounts.map(a => {
    const t = businessLoanTerms(S, a, { typeId: biz.typeId });
    return flatRow(`Borrow ${money(S, a)}`, `${money(S, t.monthlyPayment)}/mo`, 'biz-loan-take', ` data-biz="${esc(biz.id)}" data-type="${esc(biz.typeId)}" data-amount="${a}"`);
  }).join('')}</div>`;
}

/* Gear: what it is worth, what is short, and the one tap that fills the shortage at the standard grade. */
function equipmentList(S, biz) {
  const base = operatingBase(S, biz);
  const plan = equipmentPlan(biz);
  const rows = [flatRow('Resale value', money(S, equipmentAssetValue(biz)))];
  if (!biz.equipment) {
    rows.push(flatRow('Track equipment', '—', 'equipment-choice', ` data-biz="${esc(biz.id)}" data-kind="enable"`));
    return `<div class="biz-list">${rows.join('')}</div>`;
  }
  for (const r of (plan.rows || []).filter(x => x.needed)) {
    const qty = Math.max(1, r.short || Math.ceil(r.needed / 2));
    rows.push(flatRow(ASSET_TYPES[r.type].name, `need ${r.needed} · own ${r.count}`));
    for (const tier of ['standard']) {
      const q = equipmentQuote(base, r.type, tier, qty);
      if (!q) continue;
      rows.push(flatRow(`Buy ${qty} ${ASSET_TIERS[tier].name.toLowerCase()}`, money(S, q.cost), 'equipment-choice', ` data-biz="${esc(biz.id)}" data-kind="buy" data-type="${esc(r.type)}" data-tier="${tier}"`));
      const l = equipmentQuote(base, r.type, tier, qty, true);
      if (l) rows.push(flatRow(`Lease ${qty} ${ASSET_TIERS[tier].name.toLowerCase()}`, `${money(S, l.monthly)}/mo`, 'equipment-choice', ` data-biz="${esc(biz.id)}" data-kind="lease" data-type="${esc(r.type)}" data-tier="${tier}"`));
    }
  }
  return `<div class="biz-list">${rows.join('')}</div>`;
}

/* Selling out. The valuation is the same number the exit engine pays against. */
function exitList(S, biz) {
  const b = ensureExitState(S, biz);
  if (!b) return `<div class="biz-list">${flatRow('Valuation', '—')}</div>`;
  const valuation = businessValuation(b);
  const offer = b.exitOffer && b.exitOffer.kind === 'trade' ? b.exitOffer : null;
  const rows = [flatRow('Valuation', money(S, valuation))];
  if (offer) {
    rows.push(flatRow('Sell to a buyer', money(S, offer.counter ?? offer.offer), 'biz-trade-accept', ` data-biz="${esc(b.id)}"`));
    if (!offer.negotiated) rows.push(flatRow('Ask for more', '—', 'biz-trade-negotiate', ` data-biz="${esc(b.id)}"`));
  } else {
    rows.push(flatRow('Ask a buyer', '—', 'biz-trade-offer', ` data-biz="${esc(b.id)}"`));
  }
  if (b.manager) rows.push(flatRow(`Sell to ${b.manager.name}`, money(S, Math.round(valuation * MBO_DISCOUNT)), 'biz-mbo', ` data-biz="${esc(b.id)}"`));
  const ipo = ipoThreshold(S, b);
  if (ipo.ok && !b.publicFloat) rows.push(flatRow('List it on the market', money(S, Math.max(1000, Math.round(valuation * IPO_COST_RATE))), 'biz-ipo', ` data-biz="${esc(b.id)}"`));
  const fran = franchiseThreshold(S, b);
  const franchisees = b.franchisees || [];
  if (fran.ok && franchisees.length < FRANCHISE_MAX) {
    rows.push(flatRow('Add a franchisee', `+${money(S, Math.round((Number(b.monthlyRev) || 0) * FRANCHISE_ROYALTY_RATE))}/mo`, 'biz-franchise', ` data-biz="${esc(b.id)}"`));
  }
  for (const f of franchisees) {
    rows.push(flatRow(f.name, `${money(S, f.monthlyRoyalty)}/mo`, 'biz-revoke-franchise', ` data-biz="${esc(b.id)}" data-franchisee="${esc(f.id)}"`, f.status === 'bad' ? 'damaging the brand' : 'in good standing'));
  }
  return `<div class="biz-list">${rows.join('')}</div>`;
}

/* Hiring: one row per role, at the wage the hire actually charges. */
function hireList(S, biz) {
  const countryId = S.country;
  const book = biz.country || S.country;
  const mgr = biz.manager;
  /* The manager is one row, not a row plus a role: his own wage, and the one thing he does for the shop. */
  const mgrWage = mgr ? Math.round(Number(mgr.wage) || 0) : Math.round(managerWageForBusiness(S, biz, 50));
  const mgrRow = flatRow('Manager', `${money(S, mgrWage)}/mo`, 'biz-manager', ` data-biz="${esc(biz.id)}"`,
    mgr ? `${mgr.name} runs the shifts` : 'not hired · going rate');
  const roles = staffRolesForType(biz.typeId).filter(r => String(r).toLowerCase() !== 'manager');
  const rows = [mgrRow];
  for (const role of roles) {
    const wage = Math.round(convertCurrency(roleWageLocal(S, role, book, biz), book, countryId, S.year));
    const label = String(role).charAt(0).toUpperCase() + String(role).slice(1);
    rows.push(flatRow(label, `${money(S, wage)}/mo`, 'biz-hire', ` data-biz="${esc(biz.id)}" data-role="${esc(role)}"`));
  }
  return `<div class="biz-list">${rows.join('')}</div>`;
}

/* The manager: his wage budget, what the roster takes out of it, the one line he left last month, and the switch that
   puts the shop back in the owner's hands. He hires only what the budget covers; when it does not cover it, he says so. */
function managerList(S, biz) {
  const mgr = biz.manager;
  const data = ` data-biz="${esc(biz.id)}"`;
  const bill = staffWageBill(S, biz);
  if (!mgr) {
    const short = managerShortlist(S, biz);
    const chips = short.length
      ? `<div class="biz-picks">${short.map(c => `<button class="btn btn-sm" data-action="biz-hire-manager" data-biz="${esc(biz.id)}" data-person="${esc(c.personId || '')}" data-name="${esc(c.name)}" data-skill="${c.skill}" data-wage="${c.wage}" data-loyalty="${c.loyalty}">${esc(String(c.name).split(' ')[0])} · ${money(S, c.wage)}/mo</button>`).join('')}</div>`
      : '';
    return `<div class="biz-list">
      ${flatRow('Manager', 'Not hired')}
      ${flatRow('The roster takes', `${money(S, bill)} a month`)}
      ${chips}
    </div>`;
  }
  const shown = managerBudgetShown(S, biz);
  const budget = shown.budget;
  const state = managerRosterState(S, biz);
  const form = `<div class="biz-newitem">
      <div class="biz-newitem-title">His wage budget, a month</div>
      <input class="text-input" type="number" inputmode="numeric" min="0" step="100" data-mgrbudget="1" value="${budget}" aria-label="Wage budget">
      <button type="button" class="btn btn-primary" data-action="biz-manager-budget-set"${data}>Set it</button>
    </div>`;
  return `<div class="biz-list">
    ${flatRow('Manager', esc(mgr.name), '', '', `runs the shifts · ${money(S, Math.round(Number(mgr.wage) || 0))} a month`)}
    ${flatRow('Where the roster stands', `<span class="${state.good ? 'text-good' : 'text-bad'}">${esc(state.word)}</span>`)}
    ${flatRow('The roster takes', `${money(S, shown.spent)} a month`, '', '', `of his ${money(S, budget)} budget`)}
    ${flatRow('Last month', '', '', '', biz.managerReport ? biz.managerReport.line : 'He has not run a month yet.')}
    ${flatRow('Run it myself', '', 'biz-take-over', data)}
  </div>${form}`;
}

/* Stock: what is on the shelf, then the three orders, priced at the unit cost the stock engine charges. */
function stockList(S, biz) {
  if (!usesPhysicalStock(biz)) {
    return `<div class="biz-list">${flatRow('Stock', 'not used', 'biz-area', ` data-area="operations"`)}</div>`;
  }
  ensureOpsState(S, biz);
  const demand = opsMonthlyUnits(biz);
  const unitCost = opsUnitCost(S, biz);
  const rows = [flatRow('On the shelf', `${Math.round(Number(biz.stockLevel) || 0).toLocaleString()} units`)];
  for (const pack of OPS_STOCK_PACKS) {
    const qty = Math.round(demand * pack.frac);
    rows.push(flatRow(pack.label, money(S, qty * unitCost), 'biz-ops-stock-order', ` data-biz="${esc(biz.id)}" data-qty="${qty}"`, `${qty.toLocaleString()} units`));
  }
  return `<div class="biz-list">${rows.join('')}</div>`;
}

/* The hub the old card used to be: every flow it held, one row each, one list behind each row. */
function operationsList(S, biz) {
  if (usesPhysicalStock(biz)) ensureOpsState(S, biz);
  const rows = [];
  if (usesPhysicalStock(biz)) rows.push(flatRow('Stock', `${Math.round(Number(biz.stockLevel) || 0).toLocaleString()} units`, 'biz-list', ' data-area="stock"'));
  if (hasEquipment(biz)) rows.push(flatRow('Equipment', money(S, equipmentAssetValue(biz)), 'biz-list', ' data-area="equipment"'));
  rows.push(flatRow('Premises', biz.premises ? 'held' : 'none', 'biz-area', ' data-area="operations"'));
  rows.push(flatRow('Marketing', '—', 'biz-area', ' data-area="growth"'));
  rows.push(flatRow('Ownership', '—', 'biz-area', ' data-area="ownership"'));
  return `<div class="biz-list">${rows.join('')}</div>`;
}

/* One menu line, with its own numbers, and the two taps that move its price. */
function itemList(S, biz, itemId) {
  const line = menuLines(S, biz).find(l => l.id === itemId);
  if (!line) return `<div class="biz-list">${flatRow('Item', 'not on the menu')}</div>`;
  /* Each price tap shows the price it would set, so the row says what the tap does before it is taken. */
  const up = Math.round(line.price * 1.1 * 100) / 100;
  const down = Math.round(line.price / 1.1 * 100) / 100;
  return `<div class="biz-list">
    ${flatRow('Price now', priceText(S, line.price))}
    ${flatRow('Raise it 10%', priceText(S, up), 'biz-menu-step', ` data-biz="${esc(biz.id)}" data-item="${esc(line.id)}" data-dir="up"`)}
    ${flatRow('Cut it 10%', priceText(S, down), 'biz-menu-step', ` data-biz="${esc(biz.id)}" data-item="${esc(line.id)}" data-dir="down"`)}
    ${flatRow('Costs to make', priceText(S, line.cost))}
    ${flatRow('Margin each', priceText(S, line.margin))}
    ${flatRow('Sold last month', line.soldLast === null ? '—' : Math.round(line.soldLast).toLocaleString())}
    ${flatRow('Next month, sold', Math.round(line.units).toLocaleString())}
    ${flatRow('Next month, takings', money(S, line.takings))}
    ${flatRow('Take it off the menu', '', 'biz-menu-remove', ` data-biz="${esc(biz.id)}" data-item="${esc(line.id)}"`)}
  </div>`;
}

/* The website and online ordering: one switch, its build cost and lead time, what the courier takes on each order,
   and the month's three figures that add up (adds, delivery, what is left). */
function webList(S, biz) {
  const p = shopWebPanel(S, biz);
  const data = ` data-biz="${esc(biz.id)}"`;
  const now = 'at the demand the shop has now';
  const rows = [
    flatRow('Where it stands', p.word),
    p.built ? '' : flatRow('Build it', money(S, p.cost), 'biz-web-build', data, 'takes orders from next month'),
    p.settled ? '' : flatRow('Delivery, each order', money(S, p.deliveryEach), '', '', 'paid to the courier'),
    p.settled
      ? flatRow('Online orders, last month', `${p.orders.toLocaleString()} orders`)
      : flatRow('Online orders a month', `${p.orders.toLocaleString()} orders`, '', '', now),
    p.settled ? flatRow('Added last month', money(S, p.adds)) : flatRow('Adds a month', money(S, p.adds)),
    p.settled ? flatRow('Delivery cost, last month', money(S, p.deliveryMonth)) : flatRow('Delivery costs a month', money(S, p.deliveryMonth)),
    p.settled ? flatRow('So it made', signed(S, p.makes)) : flatRow('So it makes', signed(S, p.makes)),
    p.built ? flatRow('Take it down', '', 'biz-web-close', data) : ''
  ];
  return `<div class="biz-list">${rows.join('')}</div>`;
}

/* What else can go on the menu, at its own price and cost. */
function addItemList(S, biz) {
  const extras = menuExtrasAvailable(S, biz);
  const rows = extras.map(i => {
    const price = shopItemPrice(S, biz, i);
    return flatRow(i.label, `${priceText(S, price.price)} · cost ${priceText(S, price.cost)}`, 'biz-menu-add', ` data-biz="${esc(biz.id)}" data-item="${esc(i.id)}"`);
  }).join('');
  /* His own item, at the foot: a name, a price and a cost to make, and it goes on the menu. No explanation. */
  const form = `<div class="biz-newitem">
      <div class="biz-newitem-title">Make your own item</div>
      <input class="text-input" type="text" data-custom="name" maxlength="24" placeholder="Name" aria-label="Name">
      <input class="text-input" type="number" inputmode="decimal" min="0" step="0.5" data-custom="price" placeholder="Price, EGP" aria-label="Price">
      <input class="text-input" type="number" inputmode="decimal" min="0" step="0.5" data-custom="cost" placeholder="Cost to make, EGP" aria-label="Cost to make">
      <button type="button" class="btn btn-primary" data-action="biz-menu-custom" data-biz="${esc(biz.id)}">Put it on the menu</button>
    </div>`;
  return `<div class="biz-list">${rows || flatRow('Nothing left to add', '—')}</div>${form}`;
}

/* The look of the place: three styles, each with its fit-out and its seats, and the room he can add to. */
function lookList(S, biz) {
  const now = shopLook(biz);
  const ownRow = now.customRoom
    ? flatRow('Your own fit-out', `${now.seats} seats`, '', '', `fitted for ${money(S, biz.shop && biz.shop.fitOut ? biz.shop.fitOut : 0)}\n+${Math.round((now.priceMult - 1) * 100)}% price · +${Math.round((now.trafficMult - 1) * 100)}% custom`)
    : '';
  const rows = ownRow + CAFE_LOOKS.map(l => {
    const cost = shopLookCost(S, biz, l.id);
    const chosen = now.id === l.id;
    const fitted = money(S, biz.shop && biz.shop.fitOut ? biz.shop.fitOut : 0);
    const effects = `${l.seats} seats\n+${Math.round((l.priceMult - 1) * 100)}% price · +${Math.round((l.trafficMult - 1) * 100)}% custom`;
    return chosen
      ? flatRow(l.label, 'In use', '', '', `${l.seats} seats\nFitted for ${fitted}`)
      : flatRow(l.label, money(S, cost), 'biz-look-pick', ` data-biz="${esc(biz.id)}" data-look="${esc(l.id)}"`, effects);
  }).join('');
  const seat = shopSeatLine(S, biz);
  return `<div class="biz-list">${rows}
    ${flatRow('Seats now', `${seat.seats}`)}
    ${flatRow('Add 4 seats', money(S, seatUpgradeCost(S, biz, 4)), 'biz-look-seats', ` data-biz="${esc(biz.id)}" data-seats="4"`)}
    ${flatRow('Room a day', '', '', '', `${seat.seats} seats serve ${seat.perDay} customers a day, the menu asks for ${seat.askPerDay}${seat.full ? (seat.askPerDay > seat.perDay ? ', more than the room serves' : ', as much as the room serves') : ''}`)}
  </div>${ownRoomForm(S, biz)}`;
}

/* Fit the room his own way: the seats he wants and the money he puts in. The lift that money buys is on the same curve as
   the three rooms above, so the form never promises more than the presets do for the same spend. */
function ownRoomForm(S, biz) {
  return `<div class="biz-newitem">
      <div class="biz-newitem-title">Fit it your own way</div>
      <input class="text-input" type="number" inputmode="numeric" min="1" max="80" data-room="seats" placeholder="Seats" aria-label="Seats">
      <input class="text-input" type="number" inputmode="numeric" min="0" step="100" data-room="spend" placeholder="Money for the room, EGP" aria-label="Money for the room">
      <button type="button" class="btn btn-primary" data-action="biz-look-own" data-biz="${esc(biz.id)}">Fit it</button>
    </div>`;
}

const LIST_TITLES = { costs: 'Costs', loans: 'Loans', equipment: 'Equipment', exit: 'Sell this business', hire: 'Hire', stock: 'Stock', operations: 'Operations', item: 'Menu line', additem: 'Add to the menu', look: 'The look of the place', web: 'Website and online ordering', manager: 'Manager' };

export function renderBizListScreen(S, biz, listId, uiState = null) {
  if (!biz) return '';
  const itemId = uiState && uiState.bizItem;
  const body = listId === 'item' ? itemList(S, biz, itemId)
    : listId === 'additem' ? addItemList(S, biz)
      : listId === 'look' ? lookList(S, biz)
        : listId === 'web' ? webList(S, biz)
          : listId === 'manager' ? managerList(S, biz)
        : listId === 'costs' ? costsList(S, biz)
    : listId === 'loans' ? loansList(S, biz)
      : listId === 'equipment' ? equipmentList(S, biz)
        : listId === 'exit' ? exitList(S, biz)
          : listId === 'hire' ? hireList(S, biz)
            : listId === 'stock' ? stockList(S, biz)
              : listId === 'operations' ? operationsList(S, biz)
                : '';
  /* A menu line's screen is named after the line itself, so he knows which item he opened. */
  const line = listId === 'item' ? menuLines(S, biz).find(l => l.id === itemId) : null;
  const title = line ? line.label : (LIST_TITLES[listId] || '');
  return `<div class="biz-home">
    <div class="biz-home-head"><button class="btn btn-sm" data-action="biz-list-back">‹ ${esc(biz.name)}</button><h3>${esc(title)}</h3></div>
    ${body}
  </div>`;
}

export function renderBusinessPlanScreen(S, bp) {
  const p = projectBusiness(S, bp.id);
  const f = v => money(S, v);
  const back = `<button class="btn btn-sm" data-action="biz-back">‹ Businesses</button>`;
  const head = `<div class="biz-home-head">${back}<h3>${esc(bp.label || bp.id)}</h3></div>`;
  if (!p) return `<div class="biz-home">${head}<div class="biz-pl"><div class="biz-line"><span class="biz-line-label">Projection</span><span class="biz-line-value">—</span></div></div></div>`;
  if (p.cannotEarn) return `<div class="biz-home">${head}<div class="biz-pl">
    <div class="biz-line"><span class="biz-line-label">Month 36</span><span class="biz-line-value">${esc(p.stage || '—')}</span></div>
    <div class="biz-line"><span class="biz-line-label">Takings</span><span class="biz-line-value mono">0 EGP</span></div>
    <div class="biz-line"><span class="biz-line-label">To open</span><span class="biz-line-value mono">${f(p.setup)}</span></div></div></div>`;
  const months = p.monthsToZero;
  const rows = [
    ['Month', String(p.firstEarningMonth)],
    ['Takings', f(p.revenue)],
    ['Rent', f(p.rent)],
    ['Wages', f(p.wages)],
    ['Other', f(p.other + p.tax)],
    ['Profit', signed(S, p.net)],
    ['To open', f(p.setup)],
    ['Runway', months === null ? '—' : (months > 600 ? '50+ yr' : `${months} mo`)],
  ].map(([k, v]) => `<div class="biz-line"><span class="biz-line-label">${esc(k)}</span><span class="biz-line-value mono">${v}</span></div>`).join('');
  return `<div class="biz-home">${head}<div class="biz-pl">${rows}</div></div>`;
}
