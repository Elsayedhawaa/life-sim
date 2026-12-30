/* v554 — THE BUSINESS DESK.
   A business is a place you run, so the desk is laid out like one: a portfolio you read in one glance, one business at a
   time, and a row of tabs where each tab is one job and nothing else is on it.
     Portfolio  — every business as one row: what it made last month and how long its money lasts.
     Overview   — the month at a glance: four figures, the year's bars, and the one thing to do next.
     Money      — the statement: takings, every cost by name, tax, what you keep.
     Team       — the people and what they cost.
     Products   — the price list, the stock, and what stopped a sale.
     Places     — where it stands, and where else it could stand.
     Growth     — level, room to grow, and the branch or the bigger site.
     More       — the deep desks (contracts, lots, compliance, equipment, succession), each on its own screen.
   HOUSE RULES for every line on these screens (his standing instruction, /memory/knowledge/preferences/world-life-design.md):
   a figure or a control, never a paragraph; money with separators and no decimals; a label that is true of the state it
   names; one word means one thing; nothing that explains the model to the player. */
import { convertCurrency } from '../data/economy.js';
import { businessLastMonthNet } from '../systems/moneyTruth.js';
import { businessRunway } from '../systems/businessGrowth.js';
import { listBranches, branchTypeLabel } from '../systems/businessBranches.js';
import { businessCostLines, payrollHoursNote, partTimeOwnerHoursLine } from '../systems/businessCostLines.js';
import { benefitsCost } from '../systems/businessBenefits.js';
import { businessLevelCap, districtRentIndex, districtsForCity, HOME_STAFF_CAP, listCommercialPremises, premisesAreaM2, premisesFactsFor, premisesFrontageM, MOVE_FITOUT_DAYS_SAME_STREET, MOVE_FITOUT_DAYS_OTHER_STREET } from '../systems/businessPremises.js';
import { districtMonthQuote } from '../systems/districtQuote.js';
import { businessIsManaged, managementCapacityInfo, unmanagedCardLine } from '../systems/businessCapacity.js';
import { staffRolesForType, roleWageLocal } from '../systems/businessStaff.js';
import { managerShortlist } from '../systems/businessManager.js';
import { expandBlocker, evaluateBusinessLaunch, evaluateBusinessLaunchLight, createBusiness, findVentureRow, ventureViabilityWarningHtml, BUSINESS_FULL_TIME_HOURS, BUSINESS_PART_TIME_HOURS, shopCeilingForAreaV783, memoisedPricing, withStablePricingState, withDerivedPricingState, isStablePricingState } from '../systems/businessEngine.js';
import { computeBusinessMonthFull, cloneForPreview, launchRowWords, forecastSteadyMonth } from '../systems/businessMonthly.js';
import { hashSeed } from '../core/rng.js';
import { worldEventEffects } from '../systems/worldEvents.js';
import { renderSiteTabHtml, crewRosterHtml } from './companyConstructionView.js';
import { launchSmallBusiness } from '../systems/careerEducationEngine.js';
import { techAction } from '../systems/techStartup.js';
import { demandChain, districtDoorTable, doorTakingsFor, DISTRICTS_NOT_ON_CARD, SERVICE, TICKET, openingRampShare, OPENING_RAMP } from '../systems/companyDemandChain.js';
import { FOOTFALL_TRADES } from '../data/ventureCatalog.js';
import { aboutMoney, getCountry, countryNameInSentence } from '../data/countries.js';
import { canLegallyEarnSalary } from '../systems/economyEngine.js';
import { itemPriceMult, settlesFromCatalog, displayCatalogFor, catalogCardHtml, currentChainFor, shopTicketLocal, openingStockPlan, emptyShelfMonth, hireFigures, SHOP_STANDING_ORDER_DAYS } from '../systems/businessCatalog.js';
import { launchDistrictQuote, launchDoorUnitFor, launchRotaCapacity, launchUnitFor, unitStreet, defaultLaunchStreet, steadyMonthForLaunch } from '../systems/businessPremises.js';
import { hireBusinessEmployee } from '../systems/businessStaff.js';
import { staffingRequirement } from '../systems/businessSafety.js';
import { businessSector } from './businessVisuals.js';
import { renderStaffListHtml, roleLabel, trainingCostFor, TRAIN_SKILL_GAIN, NO_STAFF_LINE } from '../systems/businessRoles.js';
import { shopOwnMoney } from '../systems/businessCatalog.js';
import { streetNeighbours, blockCompetitor } from '../systems/streetNeighbours.js';
import { regularsFor, regularsNote } from '../systems/shopRegulars.js';
import { contestedShareFor } from '../systems/rivalShare.js';
import { blockHasSameTradeNeighbour, districtDensity } from '../systems/streetNeighbours.js';
import { renderManagerSectionHtml } from '../systems/businessManager.js';
import { renderBusinessPremisesSection } from '../systems/businessPremises.js';
import { renderBranchesHtml } from '../systems/businessBranches.js';
import { renderBusinessLoanSection } from '../systems/businessLoans.js';
import { renderExitsHtml } from '../systems/businessExits.js';
import { resolveBusinessHeir } from '../systems/businessLegacy.js';
import { renderDecisionsHtml, leverSpec, leverPhrase } from '../systems/businessDecisions.js';
import { renderBrandHtml } from '../systems/businessGrowth.js';
import { renderMarketingSectionHtml } from '../systems/businessOperations.js';
import { renderOperating } from '../systems/companyOperatingContent.js';
import { companyOpenBlocker, companyOutOfStock } from '../systems/companyLifecycle.js';
import { renderCatalog } from '../systems/companyCatalog.js';
import { renderInputs } from '../systems/companyInputUI.js';
import { renderEquipment, equipmentPlan, equipmentQuote } from '../systems/companyEquipment.js';
import { isConstructionCompany, siteBase, gearCoverage, freeStaff, CREW_SPEC, ownerStake } from '../systems/companyConstruction.js';
import { operatingBase } from '../systems/companyOperatingContent.js';
import { renderContracts } from '../systems/companyContracts.js';
import { renderLots } from '../systems/companyLots.js';
import { renderCompliance } from '../systems/companyCompliance.js';
import { renderCompetition } from '../systems/companyCompetition.js';
import { renderCustomers } from '../systems/companyCustomers.js';
import { MONTH_NAMES, businessLineLabel, ledgerMarker, ledgerSince, ensureExtendedState } from '../core/schema.js';
import { businessBookCurrency, setBookCurrency, getBookCurrency, businessKindOf, BUSINESS_VOCABULARY, playerFamilyStakes, familyStakeBookValue } from '../core/businessRecord.js';

/* ---------------------------------------------------------------- words and figures */
import { esc } from '../core/htmlEscape.js';
const code = country => { try { return getCountry(country).currency; } catch (_) { return String(country || '').toUpperCase(); } };
/* Money on a player screen: whole units, separators, the sign in front, and no decimals anywhere. */
/* v577 - A SHOP ABROAD PRINTS ITS OWN MONEY. A business keeps its books in its own country's currency, so its screens print
   that currency; BOOK is set for the length of one business's render and every money() inside it follows, without a currency
   argument on each call. The portfolio total is the exception: it is the household's money, so it converts. */
/* BOOK: one owner in core/businessRecord.js (Phase 5). */
const money = (S, v, cur) => { const n = Math.round(Number(v) || 0); return `${n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('en-US')} ${code(cur || getBookCurrency() || S.country)}`; };
const num = v => Math.round(Number(v) || 0).toLocaleString('en-US');
/* ONE CONVENTION FOR COSTS, ON EVERY SCREEN. A cost is a positive figure and the profit is the subtraction; a saving is
   the only thing that carries a plus, and zero prints 0. The portfolio tiles used to print −13,443 while a business's own
   screen printed 13,443, which is two conventions for one number. */
const cost = (S, v, cur) => { const n = Math.round(Number(v) || 0); return n < 0 ? `+${Math.abs(n).toLocaleString('en-US')} ${code(cur || S.country)}` : money(S, Math.abs(n), cur); };
const signed = (S, v, cur) => { const n = Math.round(Number(v) || 0); return n === 0 ? money(S, 0, cur) : `${n < 0 ? '−' : '+'}${Math.abs(n).toLocaleString('en-US')} ${code(cur || S.country)}`; };

/* THE BRACKETS CARRY THE SIGN. A figure in home currency sits in brackets already, so a minus inside them printed the sign
   twice and, at 0.7rem, printed it illegibly. One formatter: thousands separated, and a negative shown by its brackets. */
const bracketMoney = (S, v, cur) => { const n = Math.round(Number(v) || 0); return n < 0 ? `(${money(S, -n, cur)})` : money(S, n, cur); };
const monthShort = m => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Math.max(0, Math.min(11, (Number(m) || 1) - 1))];
/* The settled month by name: "April 1997". A card that says only "Last month" cannot be checked against the ledger. */
const monthName = (y, m) => `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Math.max(0, Math.min(11, (Number(m) || 1) - 1))]} ${Number(y) || ''}`.trim();

/* v786c - ONE OWNER FOR "THIS MONTH" OR "LAST MONTH" OVER A SETTLED RECORD. The tense follows the record's month against the
   calendar: a settled month that is the current month is "This month", the month before is "Last month", anything older is
   "Last settled month". The branch hero used to print "Last month, September 1998" and its tile "Last month" over the same
   record the workspace hero called "This month, September 1998": one record under two labels. */
function settledTense(S, pl, hasPL) {
  if (!hasPL || !pl) return { word: 'Last month', isThis: false, isLast: true, has: false };
  const nowIdx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
  const plIdx = (Number(pl.year) || 0) * 12 + (Number(pl.month) || 1);
  const isThis = plIdx === nowIdx, isLast = plIdx === nowIdx - 1;
  return { word: isThis ? 'This month' : isLast ? 'Last month' : 'Last settled month', isThis, isLast, has: true };
}

const TABS = [['overview', 'Overview'], ['money', 'Money'], ['team', 'Team'], ['products', 'Products'], ['places', 'Places'], ['growth', 'Growth'], ['more', 'More']];

function tabsHtml(biz, area, extra = []) {
  /* EVERY TAB NOW HAS A DESK BEHIND IT. renderBranchArea answers money, products, team, places, growth and the More desks,
     so nothing falls through to the branch's overview any more. Growth came back with branchGrowthHtml behind it; it had
     been taken off because it printed the overview, which is a tab that goes nowhere. */
  const all = TABS.concat(extra);
  return `<nav class="bd-tabs" aria-label="Business">${all.map(([id, label]) =>
    `<button class="${area === id ? 'active' : ''}" aria-pressed="${area === id}" data-action="biz-tab" data-area="${id}">${esc(label)}</button>`).join('')}</nav>`;
}

/* Batch58 audit: cover at a loss is an estimate, and a rich household
   over a small loss read "2378.1 months" — tenths nobody can act on,
   no separator. Ten months and over reads in whole months with a
   separator; under ten keeps its tenth, where the difference between
   0.8 and 2.4 months is the warning itself. The stored figure and
   the death rule are unchanged. */
const coverMonthsWords = cover => typeof cover !== 'number' ? '—'
  : cover >= 10 ? `${num(cover)} month${Math.round(cover) === 1 ? '' : 's'}`
  : `${cover} month${cover === 1 ? '' : 's'}`;

/* One figure with its label. The unit is the tile's business, so the number stays big. */
function tile(label, value, cls = '') {
  return `<div class="bd-tile"><span>${esc(label)}</span><strong class="${cls}">${value}</strong></div>`;
}
/* v676g - ONE MONTHS LIST FOR A SHOP AND FOR ITS BRANCHES. The branch money tab printed last month's rows and no history at all, so
   a branch had no Months section; the remittance that left his diary had nowhere to land on a branch. Both screens now print the
   same list from the same function, each from its own history. */
function monthsListHtml(S, biz, country) {
  const history = (Array.isArray(biz.history) ? biz.history : []).slice(-6).reverse();
  if (!history.length) return '';
  /* v676c - THE MONTH CARRIES WHAT IT SENT HOME. A shop abroad keeps its books in its own money, and that month's remittance
     used to be a line in his life journal; it belongs here, beside the month it belongs to. The row already prints what reached
     the household in his money, so the note prints only what that row cannot say: the shop's own figure and the rate. */
  return sectionHead('Months') + history.map(h => {
    const r = h.remittance;
    let note = '';
    if (r && Number(r.book)) {
      const rate = `${Number(r.fx).toFixed(4)} ${code(r.homeCur)} to the ${code(r.bookCur)}`;
      note = Number(r.home) < 0 ? `cost you ${money(S, Math.abs(r.home), r.homeCur)} at ${rate}` : `sent home ${money(S, r.home, r.homeCur)} at ${rate}`;
    }
    return row(`${monthShort(h.month)} ${h.year}`, signed(S, h.net, country), Number(h.net) < 0 ? 'neg' : '', note);
  }).join('');
}
function row(label, value, cls = '', note = '') {
  return `<div class="bd-row${cls ? ` ${cls}` : ''}"><span class="bd-row-label">${esc(label)}${note ? `<small>${esc(note)}</small>` : ''}</span><span class="bd-row-value">${value}</span></div>`;
}
/* v839 - THE SHELF IS A MONTHLY BILL, IN MONEY. The shelf was talked about in units on every screen that mentions it - what is
   on it, what it covers, what was ordered - and in money only on the Money tab's Goods cost line. A shop's shelf is about a
   month of its own goods, bought again every month, so the card says that in the one unit the player budgets in. The figure
   is the settled month's own goods cost (pl.goods, the same writer the Money tab's Goods line reads): nothing here prices a
   shelf of its own, and a month with no goods charges prints nothing. */
export function shelfMonthRow(S, pl, country) {
  const aMonth = Math.round(Number(pl && pl.goods) || 0);
  if (!(aMonth > 0)) return '';
  return row('Shelf a month', money(S, aMonth, country), '', 'what a month of its trade costs in goods');
}
/* v839 - AND THE LAUNCH CARD SAYS IT BEFORE HE PRESSES. The opening shelf is a charge in the bill and the first month's goods
   are a row in the month table, so what neither of them says is the thing that decides whether the shop survives: a shelf is
   bought again every month, out of the shop's own money, and a shop opened on a shelf it cannot buy twice runs dry in its
   second month. The shop's own money is capitalInvested, the field the restock itself reads (businessCatalog.shopOwnMoney,
   which adds what it has kept - nothing yet on a shop that has not traded), so the comparison is the engine's own two figures
   and nothing on the card is priced a second time. The shortfall prints only when there is one: a verdict with no number in it
   when the money is there, and the figure he is short when it is not. */
export function shelfFundNote(S, country, pm, openProj) {
  const aMonth = Math.round(Number(pm && pm.goods) || 0);
  if (!(aMonth > 0)) return '';
  const held = Math.round(Number(openProj && openProj.biz && openProj.biz.capitalInvested) || 0);
  if (!(held > 0)) return '';
  if (held >= aMonth) return `<div class="bd-note">The shelf it has to keep: the Goods line above, bought again every month. The shop's own money covers a month of it.</div>`;
  /* v841 - WORKING CAPITAL, NOT CAPITAL. The shelf he is buying is spent when he opens, so a month of goods has to be in the
     shop's own money ON TOP of it. The note printed only capital against a month's goods, which understated the bill by the
     whole opening shelf; it now names the full figure it needs, the figure it starts with, and what he can do about it, since
     after v841 there is something to do: the shop card takes his money. Parent ruling, 7 Dec 2026. */
  return `<div class="bd-note warn">The shelf it has to keep: the Goods line above, bought again every month, and the shelf you buy now is used up at opening. It needs ${money(S, aMonth, country)} of the shop's own money to buy a month of it; it starts with ${money(S, held, country)}, about ${aboutMoney(aMonth - held, country || getBookCurrency() || S.country)} short, so it would run dry in its second month. Put that in after opening, or open smaller.</div>`;
}
/* v841 - WHAT THE SHOP NEEDS PUT IN, in money: a month of its goods less the money it already has of its own. Read off the
   shop's own last settled month, the same figure the Money tab's Goods row prints, so the card and the shop screen cannot
   disagree about what a month costs. */
export function shopFundNeed(biz) {
  const aMonth = Math.round(Number(biz && biz.lastPL && biz.lastPL.goods) || 0);
  if (!(aMonth > 0)) return 0;
  const own = Math.round((Number(biz && biz.capitalInvested) || 0) + (Number(biz && biz.retainedEarnings) || 0));
  return Math.max(0, aMonth - own);
}
/* WHY A LICENSED TRADE'S MONTH EARNS NOTHING. A clinic with no doctor takes no patients, and the engine refuses the month
   rather than discounting it. It records which of the two ways the role could be filled is missing: nobody on the payroll
   holds it, and he does not hold it himself. Both are true on a clinic he just opened, so both print, each in the words
   that are true of it. The card names it once; the month says what it cost. */
function blockedRoleParts(rec) {
  const role = rec && rec.blockedRole ? String(rec.blockedRole) : '';
  if (!role) return [];
  const parts = [];
  if (rec.blockedRoster) parts.push(`no ${role} on the wage bill`);
  if (!rec.blockedOwnerQualified) parts.push('you are not qualified to do this yourself');
  return parts.length ? parts : [`no ${role} on the wage bill`];
}
const capFirst = t => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

function sectionHead(title, right = '') {
  return `<div class="bd-section-head"><h4>${esc(title)}</h4>${right}</div>`;
}

/* Batch53 audit: a business page printed every section flat — Places
   ran to 614 visible words on a settled cafe, the district table,
   the block and the regulars all open at once. A section that is
   read, not pressed, folds into one tap card in the page; its head
   carries the count and the key figure, and every row, note and
   button stays inside. The pill is built by the caller, escaped. */
function foldSection(panel, title, pill, body) {
  return `<details class="tap-section" data-panel="${panel}"><summary><span>${esc(title)}</span><span class="hud-pill">${pill}</span></summary>${body}</details>`;
}

/* Twelve months of net, drawn from the business's own settled history. No chart without two months of it. */
function barsHtml(S, biz) {
  const rows = (Array.isArray(biz.history) ? biz.history : []).slice(-12);
  if (rows.length < 2) return '';
  const max = Math.max(1, ...rows.map(r => Math.abs(Number(r.net) || 0)));
  const bars = rows.map(r => {
    const n = Math.round(Number(r.net) || 0);
    const h = Math.max(4, Math.round(Math.abs(n) / max * 100));
    return `<div class="bd-bar" title="${esc(monthShort(r.month))} ${esc(String(r.year))}: ${esc(money(S, n))}"><i class="${n < 0 ? 'neg' : 'pos'}" style="height:${h}%"></i><span>${esc(monthShort(r.month))}</span></div>`;
  }).join('');
  return `<div class="bd-chart">${bars}</div>`;
}

/* What a month settled at, in the one shape the whole desk uses. businessLastMonthNet owns the figure.
   A LAST MONTH ONLY COUNTS IF IT CARRIES A MONTH. An old save can hold a record with a net and nothing else (Nile Apps:
   {"net": -1}), a leftover rather than a month, and summing it puts a figure on screen the game cannot explain: the hero
   counted a net while the tiles summed three fields that were not there. A record is a settled month only when revenue,
   costs, tax and net are all numbers, even when they are zero. Nothing is written to the record and nothing is migrated. */
function monthOf(S, biz) {
  const net = businessLastMonthNet(S, biz);
  const pl = (biz && biz.lastPL) || null;
  const complete = !!pl && ['revenue', 'costs', 'tax', 'net'].every(k => typeof pl[k] === 'number' && Number.isFinite(pl[k]));
  return { net: complete ? net : { ...net, hasPL: false }, pl, hasPL: !!net.hasPL && complete };
}

/* ---------------------------------------------------------------- 1. the portfolio */
/* A loss that would take more than ten years to spend the money is not a countdown the player can act on, so the row says
   so instead of printing a figure nobody can read. Ten years is the horizon businessRunwayText already uses. */
const RUNWAY_HORIZON_MONTHS = 120;

/* EVERY ROW SAYS WHAT ITS FIGURE IS. A profitable row used to carry nothing and a losing one said "Never runs out", which
   is not true of a business losing money: what it means is that the loss outlives the ten-year horizon, so it says
   "losing money" and stops. No row is left without a label. */
function rowNote(S, m, rw) {
  if (m.net >= 0) return `profit ${settledTense(S, m, true).word.toLowerCase()}`;
  /* v586 — a company under a month of money is not "0 months left": the row says the same thing the company card says */
  /* v223 T9b - THE LEAD NEVER FLIPS. A losing row read "99 months left" on one shop and "losing money" on the next, and a row
     changed its first words as the months passed. Every loss leads with "losing money"; the countdown follows it only
     inside the horizon. */
  if (rw && rw.losing && rw.months !== null && rw.months <= RUNWAY_HORIZON_MONTHS) return rw.months < 1 ? 'losing money, under a month left' : `losing money, ${rw.months} month${rw.months === 1 ? '' : 's'} left`;
  return 'losing money';
}

/* ONE LIST, ONE SET OF FIGURES. The rows, the count and the three tiles are all read off this one array, so a business
   cannot be counted in the header and left out of a tile, or listed in a row and left out of the total. */
export function renderBusinessesScreen(S, listed, totals) {
  const figures = (listed || []).filter(b => b && !b.dead).map(biz => ({ biz, m: monthOf(S, biz).net, rw: businessRunway(S, biz) }));
  const settled = figures.filter(f => f.m.hasPL);
  /* The portfolio is the household's money: every row's figure is converted from that business's own book at the year's
     rate before it is summed, and the rate is printed under the total so the conversion is not invisible. */
  const bookOf = b => businessBookCurrency(S, b);
  /* THE FIGURE PRINTS IN THE MONEY OF THE COUNTRY THE BUSINESS IS IN. A branch books its money in the group's currency, so
     the Alexandria branch printed its month labelled with the book and the row read -438 GBP for an Egyptian shop. The row
     now converts the book figure into the business's own country's money and labels it with that; the home figure under it
     is the same money in his own currency. */
  const ownOf = b => b.country || b.figuresCurrency || S.country;
  const inOwn = (b, v) => { const book = bookOf(b), own = ownOf(b); return book === own ? (Number(v) || 0) : convertCurrency(Number(v) || 0, book, own, S.year); };
  const inHome = (b, v) => { const own = ownOf(b); return own === S.country ? (Number(v) || 0) : convertCurrency(Number(v) || 0, own, S.country, S.year); };
  const foreignRates = [...new Set(figures.map(f => ownOf(f.biz)).filter(b => b !== S.country))];
  const sum = settled.reduce((t, f) => ({
    rev: t.rev + inHome(f.biz, f.m.revenue),
    cost: t.cost + inHome(f.biz, f.m.costs),
    tax: t.tax + inHome(f.biz, f.m.tax),
    net: t.net + inHome(f.biz, f.m.net)
  }), { rev: 0, cost: 0, tax: 0, net: 0 });

  const rows = figures.map(({ biz, m, rw }) => {
    const hasPL = m.hasPL;
    const branches = biz.isBranch ? 0 : listBranches(S, biz).length;
    /* NO HOME ON A SCREEN. A business run from a house is not a place he can name, and "Run from home" on the Places
       desk told him the shop had an address it does not have. Where there is no district or unit to name, the row is not
       printed. */
    const place = biz.premises?.unitId ? (biz.premises.district || biz.premises.label || '') : (biz.premises?.district || '');
    const meta = [biz.city || '', place, branches ? `${branches} branch${branches === 1 ? '' : 'es'}` : '', biz.isBranch ? 'Branch' : ''].filter(Boolean).join(' · ');
    const left = hasPL ? rowNote(S, m, rw) : 'No month yet';
    const open = biz.isBranch
      ? `data-action="biz-branch" data-biz="${esc(biz.parentBusinessId || '')}" data-branch="${esc(biz.id)}"`
      : `data-action="biz-open" data-biz="${esc(biz.id)}"`;
    return `<button class="bd-biz${biz.isBranch ? ' is-branch' : ''}" ${open}>
      <span class="bd-biz-name">${esc(businessLineLabel(biz))}<small>${esc(meta)}</small></span>
      <span class="bd-biz-fig"><strong class="${hasPL ? (m.net < 0 ? 'neg' : 'pos') : ''}">${hasPL ? signed(S, inOwn(biz, m.net), ownOf(biz)) : '—'}</strong>${hasPL && ownOf(biz) !== S.country ? `<small class="bd-biz-home">${bracketMoney(S, inHome(biz, m.net), S.country)}</small>` : ''}${left ? `<small>${esc(left)}</small>` : ''}</span>
    </button>`;
  }).join('');

  /* The header counts the same set it sums. When some listed businesses have no settled month yet, the label says how
     many of them the figure covers instead of printing a count the list below contradicts. */
  const counted = settled.length === figures.length
    ? `${settled.length} business${settled.length === 1 ? '' : 'es'}`
    : `${settled.length} of ${figures.length} businesses`;
  /* one word for the whole sum: when the records are not all from the same month the sum is of the last settled months */
  const summaryWords = [...new Set(settled.map(f => settledTense(S, f.m, true).word))];
  const summaryWord = summaryWords.length === 1 ? summaryWords[0] : 'Last settled month';
  const summary = settled.length ? `
    <div class="bd-summary">
      <div class="bd-summary-top"><span>${summaryWord} · ${counted}</span><strong class="${sum.net < 0 ? 'neg' : 'pos'}">${signed(S, sum.net)}</strong></div>
      <div class="bd-summary-grid">
        ${tile('Takings', money(S, sum.rev))}
        ${tile('Costs', cost(S, sum.cost))}
        ${tile('Tax', cost(S, sum.tax))}
      </div>
      ${foreignRates.length ? `<p class="muted">A business abroad keeps its own books. Its month is converted to ${code(S.country)} at ${foreignRates.map(c => `${convertCurrency(1, c, S.country, S.year).toFixed(4)} ${code(S.country)} to the ${code(c)}`).join(', ')} before it is counted here.</p>` : ''}
    </div>` : figures.length ? `<div class="bd-empty">No month settled yet</div>` : '';

  /* v576 - A WARNING HE HAS TO OPEN A BUSINESS TO FIND IS A WARNING HE MISSES, and then a business closes and it looks like it
     came out of nowhere. Any business on its first or second funding warning is named here, on the list, with what it loses a
     month, before he advances anything. Tapping the line opens the business where the decision is. */
  const fundingWarn = figures
    .filter(f => f.biz && !f.biz.dead && (Number(f.biz.fundingStage) || 0) > 0 && (Number(f.biz.fundingStage) || 0) < 3
      && f.m.hasPL && f.m.net < 0 && settledTense(S, f.biz.lastPL, true).word !== 'Last settled month')
    .map(f => {
      const loss = Math.max(0, Math.round(-(Number(f.m.net) || 0)));
      const second = (Number(f.biz.fundingStage) || 0) === 2;
      const word = f.biz.tech ? 'reserve' : 'account';
      return `<button class="bd-alert" data-action="biz-open" data-biz="${esc(f.biz.id)}">${esc(businessLineLabel(f.biz))}: no runway. It loses ${money(S, loss)} a month and its ${word} does not cover it${second ? ', and this is the second warning' : ''}. Fund it or shut it down.</button>`;
    }).join('');

  /* v766 - HIS WEEK, ON THE LIST HE OPENS. managementCapacityInfo already works out the hours he has claimed, the hours he has
     free and which businesses have nobody running them; nothing printed it, so the week he was spending was invisible. The
     line reads that ledger and nothing else: no second walk of the businesses, no hours computed here. When a business is
     named it is the same record the card below shows, so the count and the cards cannot drift apart. */
  const week = figures.length ? managementCapacityInfo(S) : null;
  const weekLine = (() => {
    if (!week) return '';
    const total = week.ownerHoursUsed + week.jobHours + (week.secondJobHours || 0) + week.ownerHoursFree;
    const parts = [];
    if (week.jobHours > 0) parts.push(`${num(week.jobHours)}h at your job`);
    if (week.secondJobHours > 0) parts.push(`${num(week.secondJobHours)}h at your second job`);
    if (week.claimingCount > 0) parts.push(`${num(week.ownerHoursUsed)}h claimed by ${week.claimingCount === 1 ? 'one business' : `${week.claimingCount} businesses`}`);
    parts.push(`${num(week.ownerHoursFree)}h free`);
    const none = week.unmanagedCount === 0 ? ''
      : week.unmanagedNames.length === week.unmanagedCount
        ? `<span class="bd-week-none">Nobody running: ${esc(week.unmanagedNames.join(', '))}.</span>`
        : `<span class="bd-week-none">${week.unmanagedCount} business${week.unmanagedCount === 1 ? '' : 'es'} with nobody running ${week.unmanagedCount === 1 ? 'it' : 'them'}.</span>`;
    return `<div class="bd-week"><span><strong>Your week:</strong> ${num(total)}h, ${parts.join(', ')}.</span>${none}</div>`;
  })();

  /* Slice C: family/inherited stakes are holdings, listed here with the
     same record the monthly profit share pays from. */
  const stakes = playerFamilyStakes(S);
  const stakesHtml = stakes.length ? `
    <div class="bd-stakes">
      <h3>Family stakes you hold</h3>
      ${stakes.map(st => {
        const value = familyStakeBookValue(st);
        const last = st.biz.npcOwnerAccount;
        return `<div class="bd-stake" data-family-stake="${esc(st.biz.id)}">
          <strong>${esc(st.biz.name)}</strong> · you hold ${st.percent}% · run by ${esc(st.owner.fullName || st.owner.firstName || 'family')}
          <div class="muted">Your share is worth about ${esc(money(S, value))} on the books. ${last ? `Last settled month ${last.month}/${last.year}: the business made ${esc(money(S, last.net))} for its owner; your share of profit is paid to you monthly when there is profit.` : 'No month settled yet; your share of profit is paid monthly when there is profit.'}</div>
          <button class="btn btn-sm" data-action="sell-family-stake" data-biz="${esc(st.biz.id)}" data-owner="${esc(st.owner.id)}">Sell your ${st.percent}% to ${esc(st.owner.firstName || 'the owner')} for ${esc(money(S, value))}</button>
        </div>`;
      }).join('')}
    </div>` : '';

  return `<div class="bd">
    ${fundingWarn ? `<div class="bd-fund-warn">${fundingWarn}</div>` : ''}
    ${weekLine}
    ${summary}
    ${rows ? `<div class="bd-biz-list">${rows}</div>` : stakes.length ? '' : `<div class="bd-empty">${(S.career?.businesses || []).some(b => b && b.dead) ? 'No business trading now. Your closed businesses stay in your history.' : 'No businesses yet'}</div>`}
    ${stakesHtml}
    <button class="bd-cta" data-action="biz-desk" data-desk="start">Open a business</button>
  </div>`;
}

/* ---------------------------------------------------------------- 2. one business */
export function renderBusinessWorkspace(S, biz, area = 'overview') {
  if (!biz) return '';
  setBookCurrency(S, biz);
  if (biz.dead || biz.closedYear) {
    const pl=biz.lastPL||null;
    const closedWhen=biz.closedYear?`${biz.closedMonth||''}/${biz.closedYear}`:'';
    return `<div class="bd"><div class="bd-head"><button class="bd-back" data-action="biz-back" aria-label="All businesses">‹ Businesses</button><h2>${esc(businessLineLabel(biz))}</h2><p class="bd-meta">Closed${closedWhen?` ${esc(closedWhen)}`:''}${biz.closeCause?` · ${esc(biz.closeCause)}`:''}</p></div><div class="bd-note"><strong>This business is closed.</strong> No staff, stock, orders or growth actions remain.${pl?` Last settled month ${esc(monthName(pl.year,pl.month))}: revenue ${esc(money(S,pl.revenue||0))}, wages ${esc(money(S,pl.wages||0))}, tax ${esc(money(S,pl.tax||0))}, net ${esc(money(S,pl.net||0))}.`:''}${biz.debtLocal>0?` Exit debt still owed: ${esc(money(S,biz.debtLocal))}.`:''}</div></div>`;
  }
  const { net, pl, hasPL } = monthOf(S, biz);
  const rw = businessRunway(S, biz);
  const managed = businessIsManaged(S, biz);
  const cap = businessLevelCap(biz);
  const country = biz.country || S.country;
  const place = biz.premises?.unitId ? (biz.premises.district || biz.premises.label || '') : (biz.premises?.district || '');
  const meta = [getCountry(country).name, biz.city || '', place, biz.isBranch ? 'Branch' : `Size ${biz.level}${Number.isFinite(cap) ? ` of ${cap}` : ''}`].filter(Boolean).join(' · ');
  /* v889 - A SHOP THAT IS DYING SAYS SO, IN WORDS, BEFORE IT DIES (parent ruling, 7 Dec 2026). The stage warnings existed only
     as journal lines and a shop that fell through zero in one month got none of them; nothing on any card read the stage at
     all. The three figures are the ones the rule is built on, the same three for every business in every country: the stage,
     the months of cover the household has at this month's burn, and what it takes each month to clear it. Nothing here is a
     new figure - checkDistressAndDeath writes all three on the business - and nothing prints for a shop that is making money
     or is not in trouble. */
  /* v889 - ONE ANSWER TO "HOW LONG HAVE I GOT". The tile read businessRunway, which is the SHOP'S OWN CAPITAL over the shop's
     loss (businessGrowth.js:676), while the note above it reads the household's cover - the figure the death rule acts on. On
     the measured Cairo 250 they read 3 months and 0.8 months on the same card, and the tile did not move when the household's
     cash moved from 400,000 to 120,000 because it was never reading his cash at all. The cover owns the question; the tile
     reads it, under a name that says what it is. businessRunway still answers its own question elsewhere (the runway text and
     the stake panel), and it is no longer printed beside the cover as a second opinion about the same thing. */
  const distressNote = (() => {
    if (biz.dead) return '';
    const stage = Number(biz.distressStage) || 0;
    const cover = biz.distressCoverMonths;
    const cost = Math.round(Number(biz.distressCoverCost) || 0);
    if (stage < 1 && !(typeof cover === 'number' && cover < 3)) return '';
    /* Stored distress from an old losing month does not print over a
       profitable settled month. */
    if (hasPL && net.net >= 0) return '';
    const book = biz.figuresCurrency || biz.country || country;
    const coverWords = typeof cover === 'number' ? coverMonthsWords(cover) : 'none';
    const what = stage >= 2 ? 'This business is close to closing' : 'This business is losing money faster than you can carry it';
    return `<div class="bd-note"><strong>${esc(what)}.</strong> It loses ${money(S, cost, book)} a month, your money covers ${esc(coverWords)} of it, and clearing it takes ${money(S, cost, book)} a month. If nothing changes it closes when your money cannot cover a month.</div>`;
  })();
  /* A MONTH CARD NAMES ITS MONTH. "70 months of money" beside a losing month is a countdown nobody asked for and it was
     printed on branches whose loss the parent covers; the card says what the month did and the Money desk keeps the
     countdown under its own label. Sign and colour come from the same field, net.net. */
  const settledMonth = hasPL && pl ? monthName(pl.year, pl.month) : null;
  /* v676bc - THE HERO NAMES THE MONTH IT READ, AND THE TENSE FOLLOWS THE MONTH. It printed "Last month, July 1997 ... losing
     money this month" on a business his save marks Closed: two tenses and a closed shop in one line. The month is last month
     only when it is the month before the calendar; otherwise it is named and the sentence is about that month. A closed
     business says so and keeps the figure, because its last month is still worth knowing. */
  const prevIdx = (Number(S.year) || 0) * 12 + (Number(S.month) || 1) - 1;
  const plIdx = pl ? (Number(pl.year) || 0) * 12 + (Number(pl.month) || 1) : null;
  const isLastMonth = hasPL && plIdx === prevIdx;
  const isThisMonth = hasPL && plIdx === (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
  const monthPhrase = !hasPL ? '' : isThisMonth ? 'this month' : isLastMonth ? 'last month' : `in ${settledMonth}`;
  const heroLabel = !hasPL ? 'No month settled yet' : isThisMonth ? `This month, ${settledMonth}` : isLastMonth ? `Last month, ${settledMonth}` : `Last settled month, ${settledMonth}`;
  const leftNote = !hasPL
    ? 'the first result lands when this month ends'
    : biz.dead
      ? 'closed; nothing has settled since'
      : (net.net < 0 ? `lost money ${monthPhrase}` : `profit ${monthPhrase}`);
  const alerts = [];
  if (!managed) alerts.push(['Nobody runs it', 'team']);
  if (!canLegallyEarn(S)) alerts.push(['No valid work status', '']);
  if (biz.dead) alerts.push(['Closed', '']);
  /* A MONTH THAT TOOK NOTHING SAYS WHY, ON THE CARD. The engine refuses the month outright, so the hero above reads zero and
     the reason is one press from the roster that fixes it. */
  if (!biz.dead && blockedRoleParts(biz).length) alerts.push([capFirst(blockedRoleParts(biz).join(', and ')), 'team']);
  /* v576 - the funding warning sits at the top of the business's own screen, not only inside the Money tab: it is the one
     thing on the business that needs him to decide something. */
  if (!biz.dead && (biz.fundingStage || 0) > 0 && hasPL && net.net < 0 && (isLastMonth || isThisMonth)) {
    const burn = Math.max(0, Math.round(-(Number(biz.lastPL && biz.lastPL.net) || 0)));
    alerts.push([`No runway: it loses ${money(S, burn)} a month and its ${biz.tech ? 'reserve' : 'account'} does not cover it. Fund it or shut it down`, 'money']);
  }
  if (biz.debtLocal > 0) alerts.push([`Owes ${money(S, biz.debtLocal)}`, 'money']);
  const areaHtml = biz.isBranch
    ? renderBranchArea(S, biz, area)
    : (area === 'overview' ? overviewHtml(S, biz, net, pl, hasPL, rw, managed)
      : area === 'money' ? moneyHtml(S, biz, net, pl, hasPL)
      : area === 'team' ? teamHtml(S, biz, pl)
      : area === 'products' ? productsHtml(S, biz, pl)
      : area === 'places' ? placesHtml(S, biz, pl)
      : area === 'growth' ? growthHtml(S, biz, net, cap)
      : area.startsWith('more') ? moreHtml(S, biz, area)
      : overviewHtml(S, biz, net, pl, hasPL, rw, managed));
  return `<div class="bd">
    ${distressNote}
    <div class="bd-head">
      <button class="bd-back" data-action="biz-back" aria-label="All businesses">‹ Businesses</button>
      <h2>${esc(businessLineLabel(biz))}</h2>
      <p class="bd-meta">${esc(meta)}</p>
    </div>
    <div class="bd-hero ${hasPL ? (net.net < 0 ? 'is-bad' : 'is-good') : ''}">
      <div><span>${esc(heroLabel)}</span><strong>${hasPL ? signed(S, net.net, net.book || biz.country || S.country) : '—'}</strong></div>
      <em>${esc(leftNote)}</em>
    </div>
    ${alerts.map(([label, target]) => target
      ? `<button class="bd-alert" data-action="biz-tab" data-area="${target}">${esc(label)}</button>`
      : `<div class="bd-alert">${esc(label)}</div>`).join('')}
    ${unmanagedNote(biz, managed)}
    ${area === 'places' ? '' : movePreviewHtml(S, biz)}
    ${tabsHtml(biz, area)}
    <section class="bd-screen">${areaHtml}</section>
  </div>`;
}

/* WHY NOBODY RUNS IT. The engine already records the last quit (who, when, why) and writes it to the journal; the screen
   said only "Nobody runs it", so a manager leaving looked like a person vanishing. This prints that record and nothing
   else: no name and no date when the company never hired a manager, and the recorded reason, never a warning of its own. */
/* v812 - THE STATE IS SAID ONCE, BY THE CHIP. Parent ruling, 6 Dec 2026: "Keep the chip 'Nobody runs it' and keep the note.
   Cut 'Nobody has been hired as manager', because the chip already says the state and the note is the only one of the three
   that says why and what to do about it." So an unmanaged shop with no manager ever hired now prints nothing here: the
   card's own alert already says nobody runs it, and the story note says why and what to do. The recorded quit stays - who
   left, when and why is a fact the chip does not carry. */
function unmanagedNote(biz, managed) {
  if (managed) return '';
  const quit = biz.lastManagerQuit;
  const box = 'font-size:12px;margin:-4px 2px 8px;';
  if (!quit || !quit.name) return '';
  const when = `${monthShort(Number(quit.month) || 1)} ${Number(quit.year) || ''}`.trim();
  const why = String(quit.reason || '').trim();
  return `<div style="${box}">${esc(String(quit.name))} quit ${esc(when)}${why ? `: ${esc(why)}` : ''}</div>`;
}

/* v811 - THE UNMANAGED SHOP'S SENTENCE REACHES THE CARD THE PLAYER OPENS. v808 built it in businessCapacity.js
   (unmanagedCardLine) and wired it to one screen only, the manager section behind the Team tab's "Manager & work schedule"
   disclosure - and a branch has no manager section, so Manchester's card, the shop that is both unmanaged and short of
   stock, said nothing anywhere about being unmanaged. It now prints in the story block, under the month's numbers, beside
   the shelf and payroll stories, which are the same bd-note and the same place. The string is the builder's, rendered as
   returned: nothing here edits, shortens or rewraps it. A managed shop returns speaks:false and this prints nothing, so the
   card cannot call a shop unmanaged when it is not. */
function unmanagedStoryHtml(S, biz) {
  const line = unmanagedCardLine(S, biz);
  if (!line.speaks) return '';
  return `<div class="bd-note">${esc(line.sentence)}</div>`;
}

const canLegallyEarn = S => { try { return canLegallyEarnSalary(S); } catch (_) { return true; } };

/* ---- overview */
/* v612 - WHY THE MONTH WAS GOOD OR BAD, IN THE CAUSE'S OWN NAME AND ONE FIGURE. The engine measures each cause's difference in
   takings and writes them to the month (varianceLines), with material already decided there: a line under half a per cent of
   the month's takings is not material and is left out here rather than given a threshold of the screen's own. A month with
   nothing material prints nothing at all, which is the honest answer for most months. One line, one cause, one figure, and
   the same sentence on Overview and on Money so the two screens cannot disagree.
   v615 - A CAUSE THAT COST NOTHING IS STILL A THING THAT HAPPENED. In January 1998 a counter hand was off sick for a week
   and the month recorded it, but it moved no money because the street, not the team, was the limit that month, so it was
   dropped before it reached him and he never learned about it. A line with no amount is an event, not a figure: the builder
   supplies a full sentence as its label and it prints alone, with no amount and no currency. Money lines come first, biggest
   first, and one event line takes the last place if there is room. An event is never printed with a zero beside it. */
/* v786 - THE SETTLED MONTH'S SHELF STORY OUTRANKS THE LIVE SHELF WARNING (parent ruling, 6 Dec 2026). A shop that sold a fraction
   of its door because the shelf was short at the start of the month has already restocked itself out of its own money, and the
   Takings tile has to say so, or he reads three quarters of the trade as lost and goes to buy stock by hand with household cash.
   The words branch on restockOutcome, never on the fill: only restocked_in_full earns the reassuring sentence. Not affordable,
   restocked in part and no order placed say the shop could not cover its own order, because those are real. Every figure is the
   model's (month.shelfMonth); nothing here computes a takings figure. A month the shelf did not touch, and a month with no
   shelf record, say nothing here, so the live-shelf alert keeps its own job for a month that has not settled. */
const SHELF_PROBLEM = new Set(['restocked_in_part', 'not_affordable', 'no_order_placed']);
function shelfMonthStory(S, biz, pl, country) {
  const f = pl && pl.shelfMonth;
  if (!f || f.unit !== 'items') return { html: '', speaks: false };
  const problem = SHELF_PROBLEM.has(f.restockOutcome);
  const reassure = f.restockOutcome === 'restocked_in_full' && f.shelfShortAtStart;
  if (!problem && !reassure) return { html: '', speaks: false };
  const ch = pl.chain || {};
  const sold = Math.max(0, Math.round(Number(ch.unitsMonth) || 0));
  const lost = Math.max(0, Math.round(Number(f.unitsLostToShelf) || 0));
  const fill = f.nextMonthShelfFill;
  const cover = fill === null || fill === undefined ? '' : fill >= 1 ? 'the whole of its trade' : `${Math.round(fill * 100)} per cent of its trade`;
  const opened = f.shelfShortAtStart && lost > 0
    ? `The shelf was short when the month opened, so the shop sold ${num(sold)} of the ${num(sold + lost)} items its street wanted.`
    : 'The shelf was short when the month opened.';
  let text;
  if (f.restockOutcome === 'restocked_in_full') {
    text = `${opened} The shop bought ${num(f.restockUnits)} items for ${money(S, f.restockCost, country)} out of its own money, so next month the shelf covers ${cover || 'its trade'}.`;
  } else if (f.restockOutcome === 'restocked_in_part') {
    text = `${opened} The shop could only pay for part of its restock out of its own money: ${num(f.restockUnits)} items for ${money(S, f.restockCost, country)}${f.restockNeedCost ? ` of the ${money(S, f.restockNeedCost, country)} the order needed` : ''}. ${cover ? `Next month the shelf covers ${cover}.` : ''}`;
  } else if (f.restockOutcome === 'not_affordable') {
    text = `${opened} The shop's own money, ${money(S, f.shopOwnMoney, country)}, could not pay for the restock${f.restockNeedCost ? `, which would have cost ${money(S, f.restockNeedCost, country)}` : ''}. ${cover ? `Next month the shelf covers ${cover}.` : ''}`;
  } else {
    text = `The shelf ran short and the shop has no restock order placed.${cover ? ` The shelf now covers ${cover}.` : ''}`;
  }
  return { html: `<div class="bd-note">${esc(text.replace(/\s+/g, ' ').trim())}</div>`, speaks: true };
}

function varianceLinesHtml(S, biz, pl, country, limit) {
  const all = pl && Array.isArray(pl.varianceLines) ? pl.varianceLines : [];
  const amountOf = l => Math.round(Math.abs(Number(l.amountLocal) || 0));
  const moneyLines = all
    .filter(l => l && l.material !== false && amountOf(l) > 0)
    .sort((a, b) => amountOf(b) - amountOf(a));
  /* an event carries no money, so the material test, which is a test on a figure, does not apply to it */
  const events = all.filter(l => l && amountOf(l) === 0 && String(l.label || '').trim());
  const lines = moneyLines.slice(0, limit).map(l => {
    const amount = amountOf(l);
    return `<div class="bd-note">${esc(l.label || 'The weather')}: takings ${money(S, amount, country)} ${Number(l.amountLocal) < 0 ? 'under' : 'over'}.</div>`;
  });
  if (lines.length < limit && events.length) lines.push(`<div class="bd-note">${esc(String(events[0].label).trim())}</div>`);
  return lines.join('');
}

/* v792 - THE MONTH CARD SAYS WHY IT LOST MONEY, IN THE SAME VOICE AS THE SHELF NOTE (parent ruling, 6 Dec 2026).
   A losing month printed "Nobody runs it" and, where there was a roster, three payroll rows; neither said why the month
   lost. The reason is the month's own arithmetic, costs against takings, and the payroll is the line that matters most
   often enough that the card has to name it: the fixture shop that took 7,140 against 25,124 of costs was dying of a
   21,739 payroll, not of its shelf. So the note reads the month's own figures - takings, costs, the payroll charge, rent -
   and says them in one place, beside the shelf note that explains the takings.
   It speaks only on a settled month that lost money: a month that made money needs no explanation, and a month that has
   not settled has nothing to read. Where the card has already printed the payroll charge (the parent overview's payroll
   rows), the note does not print the figure a second time; it says which cost is the biggest instead.
   A month settled before the roster was kept carries a wage bill that belongs to no one on the Team tab, and the note says
   so rather than letting a player hunt for people who are not there. */
function payrollMonthStory(S, biz, pl, country, opts = {}) {
  if (!pl) return { html: '', speaks: false };
  const net = Math.round(Number(pl.net) || 0);
  if (!(net < 0)) return { html: '', speaks: false };
  const revenue = Math.round(Number(pl.revenue) || 0);
  const costs = Math.round(Number(pl.costs) || 0);
  if (!(costs > 0)) return { html: '', speaks: false };
  const rent = Math.round(Number(pl.rent) || 0);
  const other = Math.round(Number(pl.other) || 0);
  const managerWage = Math.round(Number(pl.manager) || 0);
  const payroll = monthPayroll(pl);
  const roster = Array.isArray(biz.staff) ? biz.staff : [];
  const people = roster.filter(e => String(e.role || '').toLowerCase() !== 'manager').length;
  /* the month was settled before the roster record: its wage bill is real money and no team on the card owns it */
  const legacy = pl.staffWages == null && Number(pl.wages) > 0;
  const took = revenue > 0 ? `The month took ${money(S, revenue, country)} and cost ${money(S, costs, country)}.` : `The month took nothing and cost ${money(S, costs, country)}.`;
  const parts = [took];
  if (legacy) {
    parts.push(`It was settled before the roster was kept, so its ${money(S, Number(pl.wages), country)} of wages is not a team on the Team tab.`);
  } else if (!(payroll > 0)) {
    parts.push('Nobody is on the payroll, so the rent and the bills are what it cost.');
  } else if (opts.payrollPrinted) {
    /* the payroll figure is already on this card; say which cost is the biggest without printing it twice */
    const biggest = [{ name: 'payroll', amount: payroll }, { name: 'rent', amount: rent }, { name: 'goods and bills', amount: other }]
      .sort((a, b) => b.amount - a.amount)[0];
    parts.push(biggest.name === 'payroll'
      ? 'The payroll was the biggest of those costs.'
      : `The biggest cost was ${biggest.name === 'rent' ? 'the rent' : 'the goods and bills'} at ${money(S, biggest.amount, country)}.`);
  } else {
    const who = people > 0 ? ` for ${num(people)} ${people === 1 ? 'person' : 'people'}` : (managerWage > 0 ? ", all of it the manager's wage" : '');
    const over = payroll > revenue ? ', more than the shop took' : '';
    parts.push(`The wage bill was ${money(S, payroll, country)}${who}${over}.`);
    /* the payroll is not the reason on a shop that loses on its goods: name the biggest line so the card does not blame the team */
    const biggest = [{ name: 'the goods and bills', amount: other }, { name: 'the rent', amount: rent }].sort((a, b) => b.amount - a.amount)[0];
    if (biggest && biggest.amount > payroll) parts.push(`The biggest cost was ${biggest.name} at ${money(S, biggest.amount, country)}.`);
  }
  const text = parts.join(' ').replace(/\s+/g, ' ').trim();
  return { html: `<div class="bd-note">${esc(text)}</div>`, speaks: true };
}

function overviewHtml(S, biz, net, pl, hasPL, rw, managed) {
  const country = biz.country || S.country;
  const branches = biz.isBranch ? [] : listBranches(S, biz);
  const staff = (biz.staff || []).length;
  /* v567 - A HOME KITCHEN IS NOT A STREET SHOP, AND HE SHOULD SEE IT HERE. A home door passes three tenths of what a shop
     on a street does, so a payroll sized for a street cannot be paid by it. Nothing is removed from his shop: the screen
     says the payroll and the door do not match, with both numbers, so moving it becomes his decision. */
  const homePayrollNote = (() => {
    if (!biz || !biz.premises || String(biz.premises.kind || '') !== 'home' || staff <= HOME_STAFF_CAP) return '';
    const ch = pl && pl.chain ? pl.chain : null;
    const visits = ch ? Math.round(Number(ch.visitsDay) || 0) : null;
    const passed = ch ? Math.round(Number(ch.footfallDay) || 0) : null;
    const cash = v => esc(`${Math.round(Number(v) || 0).toLocaleString('en-US')} ${code(biz.figuresCurrency || S.country)}`);
    /* v569 - THE DOOR LINE HAS TO MULTIPLY TO THE TAKINGS ABOVE IT. "103 in a day out of 342 who pass" is true, but on its
       own it cannot be checked against 18,583 of takings: a visit is not a ticket, and what a visit spends was never printed.
       The line now carries what a visit takes, computed from the month's own takings and its own visits, so the three
       numbers on the screen agree. */
    const took = Math.round(Number(pl && pl.revenue) || 0);
    const perVisit = visits !== null && visits > 0 && took > 0 ? took / (visits * 30.4) : 0;
    /* NO HOME IN THE HIRE NOTE. It said "This shop runs from home with N on the payroll. A home carries 2", which named
       the house as the reason for the cap. The cap is real and stays; the house does not get a name on the screen. */
    const rows = [`This shop runs with ${num(staff)} on the wage bill. A home carries ${HOME_STAFF_CAP}.`];
    if (visits !== null) rows.push(perVisit > 0
      ? `${num(visits)} customers a day out of ${num(passed)} who pass, ${perVisit.toFixed(2)} ${code(biz.figuresCurrency || S.country)} a visit: ${cash(took)} last month.`
      : `${num(visits)} customers a day out of ${num(passed)} who pass.`);
    rows.push('Sign a lease on Places to trade from a street.');
    return rows.map(x => `<div class="bd-note">${esc(x)}</div>`).join('');
  })();
  /* v568 - THE PAYROLL AND WHAT THE MONTH TOOK, on the screen he opens. Three rows, then the comparison. A month from before
     the item record carries no wage bill of its own, so it says that instead of printing 2,681 of wages the roster no longer
     produces beside 33,751 of takings. */
  const payrollNote = (() => {
    const team = Array.isArray(biz.staff) ? biz.staff : [];
    if (!team.length) return '';
    const cash = v => esc(`${Math.round(Number(v) || 0).toLocaleString('en-US')} ${code(biz.figuresCurrency || S.country)}`);
    const settled = !!(pl && pl.staffWages != null);
    const mgr = rosterManager(biz);
    const rosterSum = team.filter(e => e !== mgr).reduce((n, e) => n + (Number(e.wageLocal) || 0), 0);
    const w = settled ? Math.round(Number(pl.staffWages) || 0) : rosterSum;
    const b = settled ? Math.round(Number(pl.benefits) || 0) : Math.round(benefitsCost(biz) || 0);
    /* ONE MANAGER WAGE, THE ONE THE TEAM TAB PRINTS. Overview read the stored pl.manager (0 on Tech) while Team printed the
       roster's MANAGER 375 and a payroll of 4,441, so the pair disagreed on the same person. The roster row wins wherever
       there is one; the stored figure is what a month without a roster row charged. */
    /* The manager is either a roster row or the manager record the Team tab prints; whichever exists, it is the one wage. */
    const mgrWage = managerWageNow(biz);
    const m = mgrWage != null ? mgrWage : (settled ? Math.round(Number(pl.manager) || 0) : 0);
    const payrollPlan = rosterSum + Math.round(benefitsCost(biz) || 0) + (mgr ? Math.round(Number(mgr.wageLocal) || 0) : 0);
    const took = Math.round(Number(pl && pl.revenue) || 0);
    /* THE SENTENCE ONLY WHERE THE RECORD EXISTS. A tech company and a construction company never write item lines, so this
       note printed on every one of their months, the month that just settled included. The era is real only where some
       month of the business carries items and this one does not. */
    const era = !!(pl && Array.isArray(pl.items)) || (Array.isArray(biz.history) ? biz.history : []).some(h => h && Array.isArray(h.items));
    const legacy = !!(pl && !Array.isArray(pl.items)) && era;
    /* v570 - ONE BLOCK, TWO LINES, NO FIGURE TWICE. "Wages" meant the roster's 4,486 in one line and the 5,656 the month
       charged in the next; the second was the payroll, so it says payroll. And the payroll was printed once as a total and
       again as the charge, so the charge is now the comparison against the takings instead of a repeat of the same figure. */
    const chargeMonth = monthPayroll(pl);
    const charge = chargeMonth != null ? chargeMonth : (w + b + m);
    const rows = [`Wage bill a month: team wages ${cash(w)}, benefits ${cash(b)}, manager ${cash(m)}.`];
    /* A month with no charge on record prints only the plan line above: a second "Payroll a month" line repeated it. */
    if (legacy) rows.push(`Last month predates the item record, so it carries no wage bill of its own. Takings were ${cash(took)}.`);
    else if (chargeMonth != null) rows.push(`Wage bill charged last month ${cash(chargeMonth)} against takings ${cash(took)}.`);
    return rows.map(x => `<div class="bd-note">${esc(x)}</div>`).join('');
  })();
  const next = !hasPL
    ? { label: 'Check the team', area: 'team' }
    : net.net < 0
      ? { label: 'Open the costs', area: 'money' }
      : { label: 'Open the price list', area: 'products' };
  const money2 = hasPL ? `
    <div class="bd-tiles">
      ${tile('Takings', money(S, net.revenue, country))}
      ${tile('Costs', cost(S, net.costs, country))}
      ${tile('Tax', cost(S, net.tax, country))}
      ${tile(rw.losing ? 'Cover at this loss' : 'Kept', rw.losing ? (coverMonthsWords(biz.distressCoverMonths)) : money(S, net.net, country), rw.losing ? ((typeof biz.distressCoverMonths === 'number' && biz.distressCoverMonths <= 6) ? 'neg' : '') : 'pos')}
    </div>` : `<div class="bd-empty">The first month settles when this month ends</div>`;
  const stockOut = pl && Array.isArray(pl.items) && pl.items.length && (Number(pl.revenue) || 0) === 0;
  /* v572 - AN EMPTY SHELF IS A MONTH OF NOTHING, SAID BEFORE THE MONTH RUNS. The warning used to arrive as "nothing sold
     last month", which is the month already gone. An empty shelf now says what it will cost him if he lets the month run:
     the takings a month of his trade is worth, taken from the last settled month, or the venture's own expectation when
     there is no month yet. */
  const emptyShelf = emptyShelfMonth(S, biz);
  const shelfEmpty = settlesFromCatalog(biz.typeId) && emptyShelf.empty;
  const shelfMonthWorth = emptyShelf.worth;
  const shelfStory = shelfMonthStory(S, biz, pl, country);
  /* the payroll rows above already print the charge on this card, so the story does not print the same figure again */
  const payrollStory = payrollMonthStory(S, biz, pl, country, { payrollPrinted: payrollNote !== '' });
  /* v565 - THE SHELF WARNS BEFORE IT BITES. A line about to run out is named here, on the screen he opens, with what is
     left and the cover it gives; the month it runs dry says which line did it, instead of only "no stock" after the fact. */
  const shelfRows = pl && Array.isArray(pl.items) ? pl.items.map(it => {
    /* the settled row's stock is what the settle consumed; the shelf he owns is the live one */
    const live = biz.shelf && biz.shelf[it.id] != null ? Number(biz.shelf[it.id]) : null;
    const left = Math.max(0, Number(live != null ? live : (Number(it.stock) || 0)) || 0);
    const units = Number(it.units) || 0;
    return { name: it.name || it.label || it.id, left, cover: units > 0 ? left / units : null, expired: Number(it.expired) || 0 };
  }) : [];
  /* a line already at zero is out, not about to be: saying "runs out next month" beside 0 left reads as a warning he can
     still act on when the month has already gone */
  const shelfSoon = shelfRows.filter(x => x.cover !== null && x.cover < 1 && x.left > 0);
  const shelfOut = shelfRows.filter(x => x.left === 0 && x.cover !== null);
  const shelfLine = shelfSoon.length
    ? `<button class="bd-alert" data-action="biz-tab" data-area="products">Runs out next month: ${esc(shelfSoon.slice(0, 3).map(x => `${x.name}, ${x.left} left`).join(' · '))}</button>`
    : shelfOut.length
      ? `<button class="bd-alert" data-action="biz-tab" data-area="products">Out of stock: ${esc(shelfOut.slice(0, 3).map(x => x.name).join(' · '))}. Order it on the Products tab.</button>`
      : '';
  const expiredLine = pl && Array.isArray(pl.items) && pl.items.some(x => Number(x.expired) > 0)
    ? `<div class="bd-note">${esc(pl.items.filter(x => Number(x.expired) > 0).map(x => `${x.expired} × ${x.name || x.label || x.id} expired last month`).join(' · '))}</div>`
    : '';
  const capacity = pl && Array.isArray(pl.capacity) ? pl.capacity : [];
  return `
    ${money2}
    ${rampNoteHtml(biz, rw)}
    ${varianceLinesHtml(S, biz, pl, country, 2)}
    ${shelfStory.html}
    ${payrollStory.html}
    ${unmanagedStoryHtml(S, biz)}
    ${barsHtml(S, biz)}
    ${onSiteHtml(S, biz)}
    ${sectionHead('The business')}
    ${row('People', `${num(staff)}${biz.manager && !rosterManager(biz) ? ' + manager' : ''}`)}
    ${shelfMonthRow(S, pl, country)}
    ${homePayrollNote}
    ${(() => { const c = biz.lastPL ? expandBlocker(S, biz) : null; /* a business that has not settled a month is told what to do by its open note */ return c ? `<div class="bd-note">${esc(c.msg)}</div>` : ''; })()}
    ${payrollNote}
    ${row('Branches', num(branches.length))}
    ${row('Run by', (() => { const m = rosterManager(biz); return m ? esc(m.name) : (biz.manager ? esc(biz.manager.name) : (managed ? 'You' : 'Nobody')); })())}
    ${runFromNoteHtml(S, biz)}
    ${rosterManager(biz) || biz.manager ? '' : row('Hours a week', biz.mode === 'full_time' ? String(BUSINESS_FULL_TIME_HOURS) : String(BUSINESS_PART_TIME_HOURS))}
    ${rosterManager(biz) || biz.manager || biz.isBranch ? '' : `<div class="bd-person"><span>${biz.mode === 'full_time' ? 'Part-time is 18 hours a week and money taken in ×0.6.' : 'Full-time is about 40 hours a week and full money taken in.'}</span><span></span><button class="bd-mini" data-action="biz-mode" data-biz="${esc(biz.id)}" data-mode="${biz.mode === 'full_time' ? 'part_time' : 'full_time'}">${biz.mode === 'full_time' ? 'Run it part-time' : 'Run it full-time'}</button></div>`}
    ${capacity.length ? sectionHead('What stopped a sale') + capacity.map(c => row(c.role, `needs ${num(c.neededHours)} h · has ${num(c.availableHours)} h`, 'warn')).join('') : ''}
    ${shelfStory.speaks ? '' : shelfEmpty ? `<button class="bd-alert" data-action="biz-tab" data-area="products">The shelf is empty: this month sells nothing and costs you about ${aboutMoney(shelfMonthWorth, country || getBookCurrency() || S.country)} of takings. Order stock on Products before the month ends.</button>` : stockOut ? `<button class="bd-alert" data-action="biz-tab" data-area="products">Nothing sold last month: no stock</button>` : shelfLine}
    ${expiredLine}
    ${companyStateHtml(biz)}
    <button class="bd-cta" data-action="biz-tab" data-area="${next.area}">${esc(next.label)}</button>`;
}

/* A builder's month is a job: it starts, it runs for its cycle, and only the delivery month books takings. A month with
   nothing on site is not a broken month, so it says what is true instead of leaving the costs unexplained. */
function onSiteHtml(S, biz) {
  if (!isConstructionCompany(biz)) return '';
  /* The job, the bid book and the pipeline are the enterprise record's own fields, not the site log's. */
  const c = biz.enterprise || {};
  const country = biz.country || S.country;
  const j = c.jobRecord;
  if (j) {
    const left = Math.max(0, (Number(j.cycleMonths) || 0) - (Number(j.monthOf) || 1) + 1);
    /* The crew count on the job against the crews the company can field: an idle crew is a fact, not a gap in the card. */
    const lots = (biz.equipment?.lots || []).filter(l => l && !l.failed && !l.repairDue);
    const gearCrews = Math.min(lots.filter(l => l.type === 'tools').reduce((n, l) => n + (Number(l.quantity) || 0), 0), lots.filter(l => l.type === 'machine').reduce((n, l) => n + (Number(l.quantity) || 0), 0));
    const st = Array.isArray(biz.staff) ? biz.staff : [];
    const peopleCrews = Math.min(st.filter(e => e.role === 'technician').length, Math.floor(st.filter(e => e.role === 'worker').length / 3));
    const premisesCrews = ({ 0: 0, 1: 1, 2: 2, 3: 4 })[Math.max(0, Math.min(3, Number(biz.enterprise?.office) || 0))] || 0;
    const canField = Math.max(0, Math.min(gearCrews, peopleCrews, premisesCrews));
    const onJob = Number(j.crews) || 1;
    const idle = Math.max(0, canField - onJob);
    return `${sectionHead('On site')}
      ${row('Job', `${esc(String(j.label || 'Job'))}, ${num(Number(j.m2) || 0)} m²`)}
      ${row('Month', `${num(Number(j.monthOf) || 1)} of ${num(Number(j.cycleMonths) || 1)}`)}
      ${row('It will pay', money(S, Number(j.price) || 0, country))}
      ${row('Costs still to come', `${num(left)} month${left === 1 ? '' : 's'}`)}
      ${row('Crews on this job', `${num(onJob)} of ${num(canField)}`)}
      ${idle ? row('Crews idle', `${num(idle)}, no job in the book`, 'warn') : ''}`;
  }
  const b = c.lastBids || {};
  const won = Number(b.won) || 0;
  const inBids = Number(b.in) || 0;
  const book = b.pipeline != null ? Number(b.pipeline) || 0 : Number(c.pipeline) || 0;
  const last = (Array.isArray(c.jobHistory) ? c.jobHistory : []).slice(-1)[0];
  const handedOver = !!last && Number(last.deliveredYear) === Number(S.year) && Number(last.deliveredMonth) === Number(S.month);
  return `${sectionHead('On site')}
    ${handedOver ? row('Delivered this month', `${esc(String(last.label || 'Job'))}, ${num(Number(last.m2) || 0)} m²`) : (last ? row('Last delivered', `${esc(String(last.label || 'Job'))}, ${num(Number(last.m2) || 0)} m²`) : '')}
    ${last ? row('It paid', money(S, Number(last.booked) || 0, country)) : ''}
    ${row('Contract job', won ? 'a tender won, not started yet' : 'no tender won yet', 'warn')}
    ${row('Bids last month', `${num(inBids)}, ${num(won)} won`)}
    ${row('Jobs in the book', num(book))}`;
}

/* ---- money */
/* v612 - THE MONEY THAT CAME FROM THE NEW YEAR. Once a year the shop's capital invested is carried into the year being
   played at that year's prices, and cash moves by the difference with no row anywhere saying where it came from. The month
   record carries the movement (capitalRestated); this prints it under the shop's money, in the one month it happens, and
   nothing at all in the other eleven. The engine does not write the field yet, so a build without it draws nothing. */
function capitalRestatedHtml(S, biz, pl, country) {
  const r = pl && pl.capitalRestated;
  const delta = Number(r && r.deltaLocal);
  if (!r || !delta) return '';
  const year = Number(r.toYear) || S.year;
  return row(`Restated for ${year}`, signed(S, delta, country), delta < 0 ? 'neg' : '',
    `the shop's money, at ${year}'s prices`);
}

function moneyHtml(S, biz, net, pl, hasPL) {
  const country = biz.country || S.country;
  /* v606 - A MONTH THAT LOST MONEY KEPT NOTHING. This tab's fourth tile said "Kept -1,984 EGP" on the month the card above it
     calls losing and prices at 70 months of runway. It is the card's tile, read off the same businessRunway, and when the
     month made money but the shop paid for its shelf out of it, the tile says where the money went instead of a minus. */
  const rw = businessRunway(S, biz);
  /* v576 - FUNDING A STARTUP IS A DECISION ON ITS MONEY TAB. The money leaves his own cash and lands in the reserve the
     startup's losses are paid from; the amount is three months at last month's loss, and the line under the button says
     what it does to the reserve. The same action exists on the tech screen. */
  let fundHtml = '';
  if (biz.tech) {
    const t = biz.tech;
    const burn = Math.max(0, Math.round(-(Number(pl && pl.net) || 0)));
    const reserve = Math.max(0, Math.round(Number(t.reserve) || 0));
    /* the bills the month could not pay: the recorded arrears, and at least the part of last month's loss the reserve could
       not cover, so an old save with no arrears field still offers to clear the hole it is standing in */
    const owed = Math.max(Math.max(0, Math.round(Number(t.arrears) || 0)), Math.max(0, burn - reserve));
    if (burn > 0 && (reserve < burn || (biz.fundingStage || 0) > 0)) {
      /* v589 — THE OFFER HAS TO CLEAR THE HOLE. The button asked for three months at last month's loss while the same card
         said the startup had bills it could not pay, so funding 36,336 left the 12,112 of unpaid bills exactly where it was.
         The ask now covers the unpaid bills and then three months at last month's loss, and the button says so. */
      const ask = Math.max(1, owed + burn * 3);
      fundHtml = `<div class="bd-fund ui-panel">
        <strong>${(biz.fundingStage || 0) > 0 ? 'No runway left' : 'The reserve does not cover a month'}</strong>
        <p>This startup loses ${money(S, burn)} a month. Its reserve holds ${money(S, reserve)}.${owed > 0 ? ` ${money(S, owed)} of its bills are unpaid so far.` : ''} Put your own money in, or shut it down: if nothing is put in, it closes on its own.</p>
        <button class="btn btn-primary" data-action="tech-action" data-biz="${esc(biz.id)}" data-kind="fund-runway" data-value="${ask}">Fund it: ${money(S, ask)} (${owed > 0 ? `${money(S, owed)} of unpaid bills, then ` : ''}three months at ${money(S, burn)} a month)</button>
        <p class="muted">That comes out of your cash (${money(S, Math.round(Number(S.money.cash) || 0))}) and into the reserve, and any unpaid bills are paid from it first.</p>
      </div>`;
    } else if (Math.max(0, Math.round(Number(t.arrears) || 0)) > 0) {
      /* THE DEBT IS DRAWN WHENEVER IT EXISTS. The sentence lived only inside the warning above, so one good month (burn 0)
         or a reserve that covers a month took it off the screen while the arrears were still owed. */
      fundHtml = `<p class="muted ui-my-2">${money(S, Math.round(Number(t.arrears)))} of its bills are unpaid so far.</p>`;
    }
  }
  if (!hasPL) return `${fundHtml}<div class="bd-empty">No month settled yet</div>
    <button class="bd-cta" data-action="biz-tab" data-area="team">Check the team</button>`;
  /* v568 - A MONTH FROM BEFORE THE ITEM RECORD SAYS SO. It was settled by the old model, so its wage bill is not the roster's
     and its goods line does not exist; printing 2,681 of wages as "wages charged last month" beside a 5,426 payroll reads as
     the payroll changing its mind. The month keeps its takings, costs, tax and what it kept, and says what it is. */
  /* A MONTH ONLY PREDATES THE ITEM RECORD IF THE RECORD EXISTS. A tech company and a construction company never write
     item lines at all, so every one of their months read "This month predates the item record", the month that just
     settled included. The era is real only where some month of this business carries items; elsewhere the month simply
     is not itemised and the cost rows are read from the month's own fields. */
  const era = Array.isArray(pl.items) || (Array.isArray(biz.history) ? biz.history : []).some(h => Array.isArray(h.items));
  const legacy = era && !Array.isArray(pl.items);
  /* THE ROWS STILL ADD UP TO THE HEADER. A month from before the item record printed its note and then dropped every cost
     line with it, so the ledger read Takings 33,751, Profit -1,984 and nothing between, while the tile above named 35,735
     of costs that appeared nowhere on the screen. The note explains the wage bill; it is not a reason to hide the money.
     The cost rows are read from the month's own fields, which a legacy month still carries. */
  /* THE MONTH'S OWN REASON. A refused month prints takings of nothing beside a rent and a wage bill that still ran, so it
     says why in one line, above the rows that add up to the loss. */
  const blockedNote = blockedRoleParts(pl).length
    ? `<div class="bd-note warn">${capFirst(blockedRoleParts(pl).join(', and '))}.</div>`
    : '';
  /* WHAT SET THE MONTH, AND THE FIGURE THAT PROVES IT. The month record names the limit (chain.limit) and carries the
     figures that decide it: what sold, what the team could hand over, and the shelf each line opened the month with
     (items[].shelfBefore). This line read items[].stock, which the engine does not write on a month row, so the shelf it
     printed was sold plus spoiled and the shop said "sold 12,601 items off a shelf of 14,828 ... the shelf ran out" with
     2,227 of that shelf not sold. The shelf now comes from the month's own shelfBefore, the units left are the settle's
     own arithmetic (what came in, less what sold, less what spoiled), and every figure printed reconciles with the
     others on the line. "Ran out" prints only when nothing is left on the shelf. */
  const chainNote = (() => {
    const c = pl && pl.chain ? pl.chain : null;
    if (!c) return '';
    const sold = Math.round(Number(c.unitsMonth) || 0);
    const team = Math.round(Number(c.serviceUnits) || 0);
    if (sold <= 0) return '';
    const items = Array.isArray(pl.items) ? pl.items : [];
    /* the shelf the month opened with, line by line, as the settle recorded it; a month settled before the shelf carries none */
    const shelfHad = items.reduce((n, i) => n + (Number(i.shelfBefore) || 0), 0);
    const spoiled = items.reduce((n, i) => n + (Number(i.expired) || 0), 0);
    /* what the month leaves on the shelf, by the settle's own arithmetic: what came in, less what sold, less what spoiled */
    const leftOnShelf = Math.max(0, shelfHad - sold - spoiled);
    const limit = String(c.limit || '');
    const shelfOff = shelfHad > 0 ? ` off a shelf of ${num(shelfHad)}` : '';
    const spoiledWords = spoiled > 0 ? `, ${num(spoiled)} spoiled` : '';
    const leftWords = shelfHad > 0 && leftOnShelf > 0 ? `, ${num(leftOnShelf)} left on the shelf` : '';
    /* the limit is named only where the printed figures prove it: a shelf is called empty only when nothing is left on it */
    const verdict = (limit === 'service' || limit === 'staff') ? ': the team set the month'
      : limit === 'people' ? ': the street set the month'
        : limit === 'stock' && shelfHad > 0 ? (leftOnShelf === 0 ? (spoiled > 0 ? ': nothing left on the shelf' : ': the shelf ran out') : '')
          : '';
    const line = `Sold ${num(sold)} items${shelfOff}${spoiledWords}, and the team could hand over ${num(team)}${leftWords}${verdict}.`;
    const rampShare = Number(c.rampShare);
    const ramp = rampShare > 0 && rampShare < 1
      ? ` The street does not know it yet: customers are at ${Math.round(rampShare * 100)}% of the trade it settles at, and a shop finds its regulars over ${OPENING_RAMP.monthsToFull} months.`
      : '';
    return `<div class="bd-note">${line}${ramp}</div>`;
  })();
  /* WHAT THE MONTH BOUGHT, IN THE ENGINE'S OWN WORDS. The settle records the line for the month it bought on
     (pl.supplierLine): which house the input came from and what that house does to the cost. The statement printed the
     goods figure with no word on where the goods came from. It prints above the cost rows with the month's other lines, and
     a month that carries no line prints nothing. */
  /* v830 - THREE LINES THE RELEASE EXISTS FOR: why the street stopped the shop, what the surplus staff cost, and
     whether the shop's street was ever placed. Each prints only when it is true of this month, and each names figures
     the player can check against his own books. None of them tells him what to do. */
  const streetNote = (() => {
    const c = pl && pl.chain ? pl.chain : null;
    if (!c) return '';
    const ceiling = Math.round(Number(c.streetCeilingUnits) || 0);
    const people = Math.round(Number(c.footfallDay) || 0);
    const sold = Math.round(Number(c.unitsMonth) || 0);
    if (!ceiling || !people || String(c.limit || '') !== 'people' || sold < ceiling - 1) return '';
    return `<div class="bd-note">The street brings about ${num(people)} people past this door a day. That is enough for about ${num(ceiling)} items a month, and better quality, a better season or more marketing will not sell one more.</div>`;
  })();
  const staffNote = (() => {
    const c = pl && pl.chain ? pl.chain : null;
    if (!c) return '';
    const rota = Math.max(0, Math.round(Number(c.rotaNeeded) || 0));
    const roster = Array.isArray(biz.staff) ? biz.staff : [];
    const heads = roster.length;
    if (!rota || heads <= rota) return '';
    const wages = roster.reduce((n, e) => n + (Number(e.wageLocal) || 0), 0);
    const surplus = heads - rota;
    const restore = Math.round((wages / Math.max(1, heads)) * surplus);
    if (!wages || !restore) return '';
    return `<div class="bd-note">You are paying ${heads} people where the door supports ${rota}. Your wage bill is ${money(S, wages, country)} a month, and letting ${surplus} go would put about ${aboutMoney(restore, country || getBookCurrency() || S.country)} a month back on the shop.</div>`;
  })();
  /* THE SHARE THE SHOP CANNOT PASS, SAID OUT LOUD. A trade whose reference implies more people coming in than a shopfront can
     take is capped, and the month falls without a word. This says which share it stopped at and what the fix is. */
  const capNote = (() => {
    const c = pl && pl.chain ? pl.chain : null;
    if (!c || !c.conversionCapped) return '';
    const pct = Math.round((Number(c.conversionMax) || 0) * 100);
    return `<div class="bd-note">This shop cannot serve more than about ${pct} in every 100 people who pass, and it is already at that share, so the month is smaller than its trade would otherwise bring. A bigger format or a different trade is the fix.</div>`;
  })();
  const districtNote = (() => {
    if (!biz || !biz.premises || String(biz.premises.kind || '') === 'home') return '';
    if (biz.premises.district) return '';
    const list = districtsForCity(biz.city || S.city, biz.country || S.country);
    const pick = list.length
      ? `<div style="display:flex;gap:6px;align-items:center;margin:6px 0"><label class="muted" for="biz-district-${esc(biz.id)}">District</label><select id="biz-district-${esc(biz.id)}" data-district="${esc(biz.id)}" data-stored=""><option value="" selected disabled>Where does it stand?</option>${list.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select><button class="btn btn-sm" data-action="biz-set-district" data-biz="${esc(biz.id)}">Place the shop here</button></div>`
      : '';
    return `<div class="bd-note">This shop was opened before districts were recorded. Which district is it in?${pick}</div>`;
  })();
  /* v9xx - THE MONTH'S OWN SWING, IN THE SAME VOICE AS THE STREET AND THE CAP LINES (parent ruling, 10 Dec 2026, wording his
     and quoted here exactly). The month already swings on the wave in businessEngine (about a fifth either way on a shop with
     nothing changed), and a low month printed as a bare figure reads as a fault in the shop. This says which it is.
     IT PRINTS ONLY WHEN THE MONTH CAME IN UNDER THE SHOP'S RECENT AVERAGE: an explanation for a low month, not an excuse for
     every month. The average is the shop's own settled months, the last six, with the month being shown left out of it so the
     month is never compared with itself. "Here" rather than "on this street" is deliberate: the swing is the month's demand,
     not the pavement, and a screen that blames the street for a ceiling as well would teach him to read the wrong thing. */
  const swingNote = (() => {
    const thisMonth = Number(pl && pl.revenue) || 0;
    if (!thisMonth) return '';
    const prior = (Array.isArray(biz.history) ? biz.history : [])
      .filter(h => h && Number(h.revenue) > 0 && !(Number(h.year) === Number(pl.year) && Number(h.month) === Number(pl.month)))
      .slice(-6);
    if (prior.length < 2) return '';
    const average = prior.reduce((n, h) => n + Number(h.revenue || 0), 0) / prior.length;
    if (!(thisMonth < average - 1)) return ''; /* rounding to the average is at the average */
    return `<div class="bd-note">Takings here swing by about a fifth either way from month to month with nothing having changed. A low month is just the month, not a fault in the shop.</div>`;
  })();
  const supplierNote = pl && pl.supplierLine ? `<div class="bd-note">${esc(String(pl.supplierLine))}</div>` : '';
  /* Six-lives: profit on the tile while the cash behind it is negative
     read as a lie. Name the difference: profit is the month's trading,
     cash is what is actually held after bills, tax and stock. */
  const profitCashNote = ((Number(pl.profit != null ? pl.profit : net.net) || 0) > 0 && ((Number(biz.retainedCash) || 0) < 0 || (Number(S.money?.cash) || 0) < 0))
    ? `<div class="bd-note">This month traded at a profit, but the cash behind it is still negative: earlier bills, tax and stock took more than this month made. Profit is the month; cash is what is held.</div>` : '';
  const lines = blockedNote + profitCashNote + (legacy
    ? `<div class="bd-note">This month predates the item record: it has no goods line and its wage bill is not the wage bill on the Team tab.</div>`
    : '') + businessCostLines(pl).map(l => row(l.label, cost(S, l.amount, country), '', l.detail || '')).join('');
  const profit = Number(pl.profit != null ? pl.profit : net.net) || 0;
  /* v578 - THE MONTH HE ACTUALLY KEPT. A shop fills its shelf out of the month before the household is paid, so the tile reads
     what reached him and the row below names the part the shop kept. */
  const shopKeptForStock = Math.max(0, Math.round(Number(pl.shelfPaidFromMonth) || 0));
  const keep = (Number(net.net) || 0) - shopKeptForStock;
  /* v607 - THE KEPT ROW PRINTS ONLY WHEN IT DIFFERS FROM PROFIT. On a month with no tax the two rows carried the same figure
     twice in one column; the builder's rule is one answer per month, so a no-tax month shows Profit alone. */
  const history = (Array.isArray(biz.history) ? biz.history : []).slice(-6).reverse();
  /* v609 - THE KEPT TILE PRINTS ONLY WHEN IT DIFFERS FROM PROFIT, the rule the row below already follows: a no-tax month
     with nothing kept for stock carried the same figure twice in one row of tiles. The runway and the stock tile stay as
     they are; with three tiles the last one takes the full width, so nothing is left where a figure used to be. */
  const keptTile = rw.losing
    ? tile('Cover at this loss', coverMonthsWords(biz.distressCoverMonths), (typeof biz.distressCoverMonths === 'number' && biz.distressCoverMonths <= 6) ? 'neg' : '')
    : (Math.round(keep) !== Math.round(profit) ? tile(keep < 0 ? 'Kept for stock' : 'Kept', signed(S, keep, country), keep < 0 ? 'neg' : 'pos') : '');
  return `${fundHtml}
    <div class="bd-tiles${keptTile ? '' : ' bd-tiles-3'}">
      ${tile('Takings', money(S, net.revenue, country))}
      ${tile('Costs', cost(S, net.costs, country))}
      ${tile('Profit', signed(S, profit, country), profit < 0 ? 'neg' : 'pos')}
      ${keptTile}
    </div>
    ${sectionHead(settledTense(S, pl, hasPL).word)}
    ${chainNote}
    ${streetNote}
    ${capNote}
    ${swingNote}
    ${staffNote}
    ${districtNote}
    ${supplierNote}
    ${row('Takings', money(S, net.revenue, country), 'strong')}
    ${varianceLinesHtml(S, biz, pl, country, 2)}
    ${lines}
    ${row('Profit', signed(S, profit, country), 'total')}
    ${Number(net.tax) ? row(pl.taxLabel || 'Tax', cost(S, net.tax, country)) : ''}
    ${Math.round(keep) !== Math.round(profit) ? row('Kept', signed(S, keep, country), 'total') : ''}
    ${(() => {
      /* v591 — CONTRACT WORK IS NOT A TAKING UNTIL THE CLIENT PAYS. A construction company on a 58,800 job read TAKINGS 0,
         because a claim is raised for the month's work and the client then has 60 days to pay it (5% is held until
         handover). The money is real and owed; the screen just never said where it was, so the job looked like it paid
         nothing. This row is the claim: what is claimed, what is held, and when the first payment is due. */
      const c = biz.construction;
      if (!c || !Array.isArray(c.jobs)) return '';
      const active = c.jobs.filter(j => !j.done);
      if (!active.length) return '';
      const nowKey = (Number(S.year) || 0) * 12 + (Number(S.month) || 0);
      const when = k => `${monthShort(((k % 12) + 12) % 12)} ${Math.floor(k / 12)}`;
      const onSite = active.map(j => `${j.label}, ${money(S, j.price, country)} over ${j.months} month${Number(j.months) === 1 ? '' : 's'}`).join('; ');
      let claimed = 0, held = 0, dueSoon = null;
      for (const j of active) for (const cl of (j.claims || [])) {
        if (cl.paidMonth != null) continue;
        claimed += Math.round(Number(cl.net) || 0);
        held += Math.round(Number(cl.retention) || 0);
        if (dueSoon === null || Number(cl.dueMonth) < dueSoon) dueSoon = Number(cl.dueMonth);
      }
      if (claimed > 0) return row('Claimed on the jobs, not paid yet', money(S, claimed, country), 'total',
        `on ${onSite}. First payment ${when(dueSoon)}${dueSoon > nowKey ? `, ${dueSoon - nowKey} month${dueSoon - nowKey === 1 ? '' : 's'} away` : ''}; ${money(S, held, country)} held until handover`);
      return row('On site, nothing claimed yet', money(S, 0, country), '',
        `on ${onSite}. First claim at the end of ${when(nowKey)}, paid 60 days later`);
    })()}
    ${pl.stockOrder ? row('Stock ordered', cost(S, pl.stockOrder.cost, country), '', `${num(pl.stockOrder.units)} units, moved out of the shop's cash into stock`) : ''}
    ${shopKeptForStock > 0 ? row('Kept in the shop for stock', cost(S, shopKeptForStock, country), '', 'paid for the shelf out of this month, before it reached you') : ''}
    ${(() => {
      /* v589 — ONE TRUTH FOR THE MONEY, AND THE ROW SAYS WHICH POT IT IS. The row read capitalInvested + retainedEarnings and
         called it "the shop's money in cash", so a software company with a 0 reserve printed -343,247 in cash: a figure the
         month never pays, because a startup's losses come out of its reserve and whatever the reserve cannot cover becomes
         unpaid bills. A construction company's money is its account, not that bookkeeping figure either (-195,807 beside an
         account that holds money). Each kind of business now prints the money it actually has, and the row is named for it. */
      if (biz.tech) {
        const reserve = Math.max(0, Math.round(Number(biz.tech.reserve) || 0));
        const owed = Math.max(0, Math.round(Number(biz.tech.arrears) || 0));
        return row('The money it has', money(S, reserve, country), reserve > 0 ? 'total' : 'neg',
          `its funding reserve${owed > 0 ? `, and ${money(S, owed, country)} of bills it could not pay` : ''}. Losses are paid from the reserve, and when it is empty the bills go unpaid, so this figure never goes below zero`);
      }
      /* A ZERO ON A SHOP. A business with no site still carried an empty construction treasury, so a shop printed "The
         company account, 0 EGP" as if it had one. The row is for a company that really runs a site, or for money that is
         actually in it. */
      const siteAccount = !!biz.construction && (biz.construction.sector === 'construction' || biz.typeId === 'enterprise_construction');
      if (biz.construction && biz.construction.treasury && (siteAccount || Math.round(Number(biz.construction.treasury.balance) || 0) !== 0)) {
        const acct = Math.round(Number(biz.construction.treasury.balance) || 0);
        const owed = Math.max(0, Math.round(Number(biz.construction.treasury.arrears) || 0));
        return row('The company account', money(S, acct, country), acct >= 0 ? 'total' : 'neg',
          `the company's own account${owed > 0 ? `, and ${money(S, owed, country)} of wages and bills it could not cover` : ''}`);
      }
      /* v575 - THE SHOP'S MONEY IS ITS CASH PLUS ITS STOCK, and the two parts are named. v578 - THE CLAIM THAT IT MOVED BY
         THE MONTH'S KEPT IS GONE: with the shelf bought out of the shop's own cash and the month's kept going to the
         household, the figure does not move by the month's kept, and a row that said it did was a number the month never
         paid. The parts are printed, and the one movement that does belong to the shop is named when it happens. */
      const shelf = Number(biz.shelfValueLocal) || 0;
      const cash = Math.round((Number(biz.capitalInvested) || 0) + (Number(biz.retainedEarnings) || 0));
      const total = cash + shelf;
      return row("The shop's money", money(S, total, country), total < 0 ? 'neg' : 'total', `${shelf > 0 ? `${money(S, cash, country)} in cash and ${money(S, shelf, country)} on the shelf` : 'all of it in cash'}${shopKeptForStock > 0 ? `, ${money(S, shopKeptForStock, country)} of this month kept for stock` : ''}`);
    })()}
    ${capitalRestatedHtml(S, biz, pl, country)}
    ${biz.debtLocal > 0 ? `<div class="bd-debt"><span>Owed</span><strong class="neg">${money(S, biz.debtLocal, country)}</strong><button class="bd-mini" data-action="biz-repay-debt" data-biz="${esc(biz.id)}">Pay it</button></div>` : ''}
    ${(() => { const need = shopFundNeed(biz); return need > 0 ? `<div class="bd-debt"><span>Shelf money short</span><strong class="neg">${money(S, need, country)}</strong><button class="bd-mini" data-action="biz-fund" data-biz="${esc(biz.id)}" data-value="${need}">Put it in</button></div>` : ''; })()}
    ${monthsListHtml(S, biz, country)}
    <button class="bd-link" data-action="biz-tab" data-area="more-loans">Loans and exits</button>`;
}

/* WHO RUNS IT IS THE MAN ON THE ROSTER. If a roster row holds the manager role, that person is the manager: the roster is
   what he employs and pays today. biz.manager is the record the engine reads and the figure April really charged, but it is
   history, so the screen only falls back to it when nobody on the roster holds the role. */
function rosterManager(biz) {
  const staff = Array.isArray(biz?.staff) ? biz.staff : [];
  return staff.find(e => String(e.role || '').toLowerCase() === 'manager')
    || (biz?.manager && biz.manager.personId ? staff.find(e => e.personId && e.personId === biz.manager.personId) : null)
    || null;
}

/* THE MANAGER'S WAGE, ONE SOURCE. What he is paid now is the roster row's own wage; where nobody holds the manager role on
   the roster it is the stored manager record. The month's own charge (pl.manager) is a different fact, what that month
   took, and it is printed as the month's. Overview read one and the Money tab the other, so the same manager stood at 940
   on one screen and 1,737 on the next, with the payroll totals 1,238 apart. */
function managerWageNow(biz) {
  const row = rosterManager(biz);
  if (row) return Math.max(0, Math.round(Number(row.wageLocal) || 0));
  const rec = biz && biz.manager;
  if (rec && (Number(rec.wage) || Number(rec.wageLocal))) return Math.max(0, Math.round(Number(rec.wage) || Number(rec.wageLocal) || 0));
  return null;
}

/* WHAT THE MONTH CHARGED IN PAYROLL, ONE SOURCE. The engine writes the month's wage bill as `wages` (the roster at what it
   is paid, benefits already inside it) on every month, and as `staffWages` plus `benefits` on the newer ones. Overview
   tested only staffWages, found null on April, and printed the roster's 5,656 plan under the words "payroll charged last
   month" while the Money statement charged 2,681 of wages and 1,737 of manager. The charge is read here once, the same way
   the statement reads it, and a month with no wage bill at all returns null so the screen says nothing. */
function monthPayroll(pl) {
  if (!pl) return null;
  if (pl.wages != null) return Math.round((Number(pl.wages) || 0) + (Number(pl.manager) || 0));
  if (pl.staffWages != null) return Math.round((Number(pl.staffWages) || 0) + (Number(pl.benefits) || 0) + (Number(pl.manager) || 0));
  return null;
}

/* ---- team */
function teamHtml(S, biz, pl) {
  const country = biz.country || S.country;
  const staff = Array.isArray(biz.staff) ? biz.staff : [];
  /* THE TILE IS THE ROWS UNDER IT. The roster already carries the manager as a staff row, so adding pl.manager counted him
     twice: 5,426 of posted wages plus a 1,737 manager figure carried from an old record printed 7,163 over a roster that
     adds up to 5,426. This is the roster at posted wages, a plan; the settled charge is "Wages charged last month" on the
     Money tab. */
  const mgrRow0 = rosterManager(biz);
  /* v568 - THE TILE IS THE PAYROLL HE ACTUALLY PAYS, three rows under it: the roster's wages, the benefits on them, and the
     manager, each charged once. The settled month's own figures print when there is one; before that it is the roster at
     posted wages plus the manager standing on it. */
  const rosterPay = staff.filter(e => e !== mgrRow0).reduce((n, e) => n + (Number(e.wageLocal) || 0), 0);
  const settledPay = !!(pl && pl.staffWages != null);
  const payWages = settledPay ? Math.round(Number(pl.staffWages) || 0) : rosterPay;
  const payBenefits = settledPay ? Math.round(Number(pl.benefits) || 0) : Math.round(benefitsCost(biz) || 0);
  /* v590 - THE MANAGER IS PAID WHETHER OR NOT HE IS ON THE ROSTER. Amina Mansour is biz.manager, not a staff row, so this
     line printed 0 while the settled month charged his 375: the payroll tile said 4,066 over a payroll that was 4,441. The
     fallback is his contracted wage, the same figure the month charges. */
  const mgrNow = managerWageNow(biz);
  const payManager = settledPay ? Math.round(Number(pl.manager) || 0) : (mgrNow || 0);
  const wages = payWages + payBenefits + payManager;
  const avgSkill = staff.length ? Math.round(staff.reduce((n, e) => n + (Number(e.skill) || 0), 0) / staff.length) : 0;
  const roles = staffRolesForType(biz) || [];
  /* v617 - THE ROW IS THE WAY IN. Only the Open button opened the person, so tapping the name did nothing. The row itself
     carries the action and the chevron is the affordance. */
  const roster = staff.map(e => `<div class="bd-person" data-action="biz-employee" data-biz="${esc(biz.id)}" data-staff="${esc(e.id)}" data-open="1">
      <span><strong>${esc(e.name)}</strong><small>${esc(e.role || 'staff')} · skill ${num(e.skill)} · ${num(e.hoursPerWeek || 40)} h</small></span>
      <span class="bd-person-pay">${money(S, e.wageLocal, country)}</span>
      ${e.fromTenancyPropId ? `<button class="btn btn-sm" data-action="tenant-leave-shop" data-biz="${esc(biz.id)}" data-prop="${esc(e.fromTenancyPropId)}">Let them go</button>` : ''}
      <i class="bd-chev">›</i>
    </div>`).join('');
  /* The tier buttons only exist where the engine takes one: an item-catalogue company with a ledger hires at a named
     experience tier, every other business hires at its role's own rate and refuses a tier. Sending a tier the engine will
     not take is a button that answers "choose a listed tier", which is the kind of dead end this desk exists to remove. */
  /* v583 - WHAT THE ROTA CAN SERVE AGAINST WHAT THE DOOR BRINGS. Hiring was a guess: the roster's cost was on this screen and
     its capacity was nowhere, so the only way to learn whether one more person paid was to hire one and wait a month. The
     figures are the settled month's own: what the team could serve, what the door brought buyers for, and which of the two
     stopped it. Before the first month there is nothing to print and the block stays off. */
  const chainLast = pl && pl.chain ? pl.chain : null;
  const serveItems = chainLast ? Math.round(Number(chainLast.serviceUnits) || 0) : 0;
  const wantItems = chainLast ? Math.round(Number(chainLast.wantedUnits) || Number(chainLast.unitsMonth) || 0) : 0;
  /* v611 - THE VISITS ARE THE MONTH'S OWN. The rows divided items by the base basket (1.4 a visit) while his month runs at 2.0,
     so a month that asked for 18,240 items printed 13,029 visits: a figure no month produced. The divisor is the basket the
     month itself settled at. */
  const monthBasket = Number(chainLast && chainLast.ticket) > 0 ? Number(chainLast.ticket) : TICKET.unitsPerVisit;
  /* v617 - THE LIMIT IS NAMED AS WHAT IT LIMITED. The row printed a bare word, and every limit the engine records that is
     neither service nor stock fell through to the street: his April month was capped by the posts he had not filled and the
     screen said "The street". The words are the engine's own (businessCatalog's limitWords) and an unknown limit prints
     nothing rather than a label with no value beside it. */
  const LIMIT_NAMES = {
    staff: { name: 'The team', of: 'the roles you have not filled' },
    service: { name: 'The team', of: 'what the staff can serve' },
    stock: { name: 'The shelf', of: 'what was on the shelf' },
    people: { name: 'The street', of: 'how many people came in' }
  };
  const limitNow = chainLast ? LIMIT_NAMES[String(chainLast.limit || '').toLowerCase()] || null : null;
  /* WHAT ONE PAIR OF HANDS CAN SERVE IS THE ROTA'S OWN FIGURE. This divided the month's served items by everyone on the
     payroll, so it counted the cleaner, the driver and the manager as hands at the counter: 1,887 on a coffee shop whose
     hire row quotes 3,460 for one more person. The chain records what one person serves a month, and the row reads it. */
  const perHeadItems = chainLast ? Math.round(Number(chainLast.itemsPerPersonMonth) || 0) : 0;
  /* WHAT THE SHOP NEEDS, BY POST. A supermarket floor has a rota with departments; a shop has posts, and the Team screen
     used to print only the people he holds, so firing the last person on a post left nothing on the screen saying the post
     was empty. One row per post this trade hires, with how many he has on it, and the licensed role the trade cannot run a
     month without marked as the one the month needs (staffingRequirement, the same function the settle refuses on). What
     the team can serve against what the door brings is the block below this one; this block never prints a need the engine
     does not read. */
  const licensedRole = staffingRequirement(biz);
  const postRoles = Array.from(new Set((roles || []).map(r => String(r)).filter(r => r && r !== 'manager')));
  const postsHtml = postRoles.length
    ? `${sectionHead('Posts')}
    ${postRoles.map(r => {
      const have = staff.filter(e => String(e.role || '') === r).length;
      const need = licensedRole === r;
      return row(roleLabel(r), have ? `${num(have)} on the wage bill` : 'None on the wage bill', need ? 'warn' : '', need ? 'the trade needs one' : '');
    }).join('')}`
    : '';
  const capacityHtml = serveItems > 0 ? `${sectionHead('What the work schedule can serve')}
    ${row('The team can serve', `${num(serveItems)} items a month`, '', `about ${num(Math.round(serveItems / monthBasket))} visits`)}
    ${wantItems > 0 ? row('Customers asked for', `${num(wantItems)} items a month`, '', `about ${num(Math.round(wantItems / monthBasket))} visits at ${Number(monthBasket.toFixed(2))} item${monthBasket === 1 ? '' : 's'} each`) : ''}
    ${limitNow ? row('Last month the limit was', limitNow.name, '', limitNow.of) : ''}
    ${perHeadItems > 0 ? row('Each person serves', `${num(perHeadItems)} items a month`, '', `about ${num(Math.round(perHeadItems / monthBasket))} visits`) : ''}` : '';
  const takesTier = !!(biz.catalog && Array.isArray(biz.catalog.items));
  /* A WHY LINE THAT SAYS THE SAME THING ON EVERY ROW IS A SHOP FACT, NOT A POST FACT. It printed under every hire card. */
  const seenWhy = new Set();
  const hireWages = [];
  const hireRowList = roles.map(role => {
    const base = roleWageLocal(S, role, country, biz);
    const tierBtns = takesTier
      ? ['junior', 'experienced', 'senior'].map(t => `<button class="bd-mini" data-action="biz-hire" data-biz="${esc(biz.id)}" data-role="${esc(role)}" data-tier="${t}">${t === 'junior' ? 'Jr' : t === 'senior' ? 'Sr' : 'Mid'}</button>`).join('')
      : `<button class="bd-mini" data-action="biz-hire" data-biz="${esc(biz.id)}" data-role="${esc(role)}">Hire</button>`;
    /* v560 - WHAT THE WAGE BUYS. The row said what a person costs and nothing about what they serve, so a chef who cannot
       pay for himself read the same as one who can. Two figures from the month's own chain: the items one more head serves
       in the rush, and the month the two leave behind. Zero and a minus is the honest answer for a shop whose door is
       already the limit. */
    const hf = hireFigures(biz, role, base);
    /* v600 - a hire that adds nothing because the shelf is full says so, in the month's own figures; the row is a cost
       otherwise and the player cannot see why. */
    /* v617 - A HIRE THAT ADDS NOTHING PRINTS NO FIGURES. Four of eight cards printed "Adds 0 items a month · Month -940
       EGP", which is the wage the row already carries, framed as a month. The row's own wage is the cost; the why line
       says what stops it. */
    const figs = hf && hf.adds > 0 ? `<span class="bd-hire-fig">Adds <strong>+${num(hf.adds)}</strong> items a month · Month <strong>${signed(S, hf.month, country)}</strong></span>` : '';
    /* v601 - THE WHY LINE SITS UNDER THE ROW, NOT IN IT. It was a third span inside the row's grid, which put it in one of
       the auto columns beside the Hire buttons: four rows of one word per line down the screen. It is a plain line under
       the row now, the way the district's unserved line sits under its own row, so the wage, the figure and the Hire
       buttons keep the width of the row above it. */
    const whyText = hf && hf.why ? String(hf.why).trim() : '';
    const why = whyText && !seenWhy.has(whyText) ? (seenWhy.add(whyText), `<div class="bd-row-note">${esc(whyText)}</div>`) : '';
    hireWages.push(base);
    return `<div class="bd-hire${takesTier ? '' : ' is-plain'}"><span>${esc(roleLabel(role))}</span><span class="bd-hire-wage">${money(S, base, country)}</span>${figs}<span class="bd-hire-btns">${tierBtns}</span></div>${why}`;
  });
  /* Batch56 audit: every post to hire printed flat — eight rows with
     their notes on a settled restaurant. The first five stay in sight;
     the rest fold under one tap card whose head carries the count and
     the cheapest folded wage, every row, note and Hire button inside.
     One row alone is not folded: its head would read longer than the
     row it hides. Post names now read as the Posts list above reads
     them (Chef, not chef). */
  const hireMore = hireRowList.slice(5);
  const hireRows = hireMore.length > 1
    ? hireRowList.slice(0, 5).join('')
      + foldSection('hire-more', `More posts to hire (${hireMore.length})`,
        `from ${esc(money(S, Math.min(...hireWages.slice(5)), country))} · tap to open`, hireMore.join(''))
    : hireRowList.join('');
  /* THE MANAGER TILE IS THE MAN ON THE ROSTER. biz.manager.wage is a figure stored when he was hired and no month re-writes
     it, so it drifts from what he is paid today: 1,737 on the record against 940 on the roster row. Same rule as the payroll
     tile, the number the roster prints is the one that prints here; biz.manager is only read when nobody on the roster
     holds the manager's role. */
  const mgrRow = rosterManager(biz);
  /* v589 — THE TILE AND THE LINE ARE ONE FIGURE. The header printed the roster's manager wage (375) while the payroll block
     under it printed the month's manager charge (0), so one screen carried two manager figures. Both now read payManager:
     the settled charge when there is a month, the roster wage before the first month settles. */
  const mgrWage = mgrNow != null ? mgrNow : payManager;
  const selected = S.career?.businesses?.length ? null : null;
  return `
    <div class="bd-tiles${staff.length ? ' bd-tiles-3' : ''}">
      ${tile('People', num(staff.length))}
      ${staff.length ? '' : tile(settledPay ? 'Wage bill, last month' : 'Wage bill a month', money(S, wages, country))}
      ${tile('Manager', mgrWage === null ? '—' : money(S, mgrWage, country))}
      ${tile('Team skill', num(avgSkill))}
    </div>
    ${isConstructionCompany(biz) && crewRosterHtml(S, biz) ? sectionHead('Crews') + crewRosterHtml(S, biz) : ''}
    ${sectionHead('On the wage bill')}
    ${staff.length ? `${row('Wages to the team', money(S, payWages, country))}
    ${row('Benefits on the wages', money(S, payBenefits, country))}
    ${row('Manager', money(S, payManager, country), '', settledPay && payManager !== mgrWage ? `what the month charged, not his wage: he is on ${money(S, mgrWage, country)} now` : '')}
    ${row('Wage bill a month', money(S, wages, country), 'total')}` : ''}
    ${(() => { const pt = partTimeOwnerHoursLine(S, biz); return pt ? `<div class="bd-note">${esc(pt)}</div>` : ''; })()}
    ${roster || '<div class="bd-empty">Nobody hired yet</div>'}
    ${postsHtml}
    ${capacityHtml}
    ${sectionHead('Hire', hireRows ? "today's rate for a new hire" : '')}
    ${hireRows || '<div class="bd-empty">This business has no staff roles</div>'}
    ${sectionHead('Manager')}
    ${row('Runs it', (mgrRow || biz.manager) ? `<button class="bd-link" data-action="biz-tab" data-area="more-manager">${esc(mgrRow ? mgrRow.name : biz.manager.name)}</button>` : 'Nobody', (mgrRow || biz.manager) ? '' : 'warn', (mgrRow || biz.manager) ? `${money(S, mgrWage, country)} a month, what he was hired at` : '')}`;
}

/* ---- products */
/* THE PRICE LIST. The venture's own catalogue is the list of what it sells: every item, its price, what one unit
   costs it, what sold last month and what is on the shelf. Prices come from the settled month's own rows (the same
   numbers the settlement charged) and the price tap moves the item's own multiplier, which is what the next month
   reads. An item with no settled month prints no figures rather than a guess. */
/* READ-ONLY UNTIL THE PRICE MOVES THE MONTH. The catalogue card carries a price box and a Set button, and on a business
   whose month comes from the door chain the price moves nothing: his takings are the same at the saved prices, at ten
   times them and at a flat 61. A control that changes a number without changing the month is a lie on a player screen,
   so the card prints what each item costs, what it earns and what sold, and the wiring goes in when it bites. */
function readOnlyCard(html) {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return String(html);
  const doc = new DOMParser().parseFromString(`<div id="bd-card-root">${html}</div>`, 'text/html');
  const root = doc.getElementById('bd-card-root');
  if (!root) return String(html);
  for (const el of Array.from(root.querySelectorAll('.prod-price, [data-catalog-price], [data-action="biz-catalog-price"]'))) {
    const box = el.closest('.prod-price') || el;
    if (box.isConnected) box.remove();
  }
  return root.innerHTML;
}

/* THE NOTES THE CARD KEEPS, KEPT. The catalogue card prints two note blocks - what this month's decisions did, and why
   the month went the way it did - as muted paragraphs. The filter that drops prose was dropping them, so the heading
   printed over an empty box. Each note is a line the model wrote and the player must read, so it is lifted into a line the
   filter keeps; a block with nothing in it does not print at all. The decision notes come from the settled month when it
   has them and from the business's own active levers when it does not, because a save can carry fourteen levers and a
   month written before the notes were recorded. */
function decisionModelLines(S, biz) {
  return (Array.isArray(biz.decisionEffects) ? biz.decisionEffects : [])
    .filter(e => e && (Number(e.monthsLeft) > 0 || e.kind === 'oneshot'))
    .map(e => {
      const spec = leverSpec(e.decisionId);
      const what = spec ? leverPhrase(S, biz, e.decisionId) : '';
      const months = Number(e.monthsLeft) || 0;
      const when = e.kind === 'oneshot' ? 'lands once' : (months > 0 ? `${months} month${months === 1 ? '' : 's'} left` : '');
      return [String(e.label || e.decisionId || '').trim(), what, when].filter(Boolean).join(' · ');
    })
    .filter(Boolean);
}

function cardNoteBlocks(S, biz, html) {
  if (!html || typeof DOMParser === 'undefined') return html;
  const doc = new DOMParser().parseFromString(`<div id="bd-note-root">${html}</div>`, 'text/html');
  const root = doc.getElementById('bd-note-root');
  if (!root) return html;
  let sawDecisions = false;
  for (const box of Array.from(root.querySelectorAll('div.company-chain'))) {
    const strong = box.querySelector('p strong');
    const heading = (strong && strong.textContent || '').trim();
    if (!heading) continue;
    let notes = Array.from(box.querySelectorAll('p.muted')).map(n => (n.textContent || '').trim()).filter(Boolean);
    const isDecisions = /decisions did/i.test(heading);
    if (isDecisions) { sawDecisions = true; if (!notes.length) notes = decisionModelLines(S, biz); }
    const out = doc.createElement('div');
    out.className = 'bd-note-block';
    if (notes.length) {
      out.innerHTML = `<div class="bd-section-head"><h4>${esc(heading)}</h4></div>` + notes.map(n => `<div class="bd-lever">${esc(n)}</div>`).join('');
    }
    if (box.isConnected) box.replaceWith(out);
  }
  /* The card only prints that block when the settled month recorded notes. A save can carry the levers and a month written
     before they were recorded, so the block is built from the levers themselves when the month has nothing to say. */
  if (!sawDecisions) {
    const lines = decisionModelLines(S, biz);
    if (lines.length) {
      const out = doc.createElement('div');
      out.className = 'bd-note-block';
      out.innerHTML = `<div class="bd-section-head"><h4>What this month's decisions did</h4></div>` + lines.map(n => `<div class="bd-lever">${esc(n)}</div>`).join('');
      root.insertBefore(out, root.firstChild);
    }
  }
  return root.innerHTML;
}

/* A line the model wrote and the player must read is content, not prose, so the filter that drops sentences keeps it. */
function markContent(html, isContent) {
  if (!html || typeof DOMParser === 'undefined') return html;
  const doc = new DOMParser().parseFromString(`<div id="bd-mark-root">${html}</div>`, 'text/html');
  const root = doc.getElementById('bd-mark-root');
  if (!root) return html;
  for (const el of Array.from(root.querySelectorAll('div, p, span'))) {
    if (el.querySelector('div, p, span')) continue;
    const text = (el.textContent || '').trim();
    if (!text || !isContent(el, text)) continue;
    const line = doc.createElement('div');
    line.className = 'bd-lever';
    line.textContent = text;
    el.replaceWith(line);
  }
  return root.innerHTML;
}

/* A DOOR THAT CANNOT OPEN IS NOT A DOOR. The item catalog button is drawn disabled until the company is trading with no
   old stock, so on a staged company it sat under More -> Operating and did nothing at all: no screen, no message, cash
   unchanged. The section keeps the model's own sentence for why and comes back as a button the moment the model would take
   the press. The two sentences are companyCatalog.js's own refusals, word for word. */
function catalogDoorWhy(biz) {
  const t = biz.enterprise || biz.tech || {};
  if (!['trading', 'live'].includes(t.stage)) return 'Open or release the company first.';
  return 'Clear the old range stock, pending orders and current production cycle first. Nothing is discarded.';
}
function catalogDoorHtml(S, biz) {
  const html = renderCatalog(S, biz, 'products');
  if (!html) return '';
  return html.replace(/<button[^>]*data-kind="enable"[^>]*disabled[^>]*>[\s\S]*?<\/button>/i, `<div class="bd-note">${esc(catalogDoorWhy(biz))}</div>`);
}

/* v611 - A DECISION THAT IS ABOUT TO END SAYS SO WHERE HE ALREADY LOOKS. His basket decision lapsed in November 1997 and
   items a visit fell from 2.0 to 1.4 the month it did, taking a third of the takings with no line on any screen. The month
   before a decision runs out, Products prints the decision, the month it ends with, and what to do about it. The months
   each running decision has left are already printed in the month's own decision list; this is the warning that list does
   not give. */
function decisionsEndingHtml(S, biz) {
  const effs = (biz.decisionEffects || []).filter(e => e && e.kind !== 'oneshot' && Number(e.monthsLeft) > 0);
  const ending = effs.filter(e => Number(e.monthsLeft) <= 2).sort((a, b) => Number(a.monthsLeft) - Number(b.monthsLeft));
  if (!ending.length) return '';
  const monthAt = k => {
    const idx = (Number(S.year) * 12 + (Number(S.month) || 1) - 1) + k;
    return `${MONTH_NAMES[((idx % 12) + 12) % 12]} ${Math.floor(idx / 12)}`;
  };
  return ending.map(e => {
    const left = Number(e.monthsLeft);
    const ends = monthAt(left);
    const after = monthAt(left + 1);
    const what = esc(e.label || 'A decision');
    return `<div class="biz-alert">${what} ends with ${ends}. Take it again in ${after} to keep what it adds.</div>`;
  }).join('');
}

function productsHtml(S, biz, pl) {
  const country = biz.country || S.country;
  /* A VENTURE THAT SETTLES FROM ITS CATALOGUE, OR SHOWS ANOTHER'S LIST, SHOWS THE CARD. A roastery is a cafe that roasts:
     it shows the cafe's items while its month still comes from the door chain, so the catalogue module makes its card
     read-only from the type itself. Asking hasCatalog for the raw type id was the bug: a roastery has no catalogue of
     its own, so the screen said "This business sells no listed items" over a business that sells seven. The prose around
     the card goes the way of every other player screen. */
  if (settlesFromCatalog(biz.typeId) || displayCatalogFor(biz.typeId)) return `${decisionsEndingHtml(S, biz)}${stripProse(cardNoteBlocks(S, biz, catalogCardHtml(S, biz, { display: true })))}`;
  const roles = staffRolesForType(biz.typeId) || [];
  /* A COMPANY WITH AN ITEM CATALOGUE AND NO LINES OPEN YET SAYS SO, IN THE SAME WORDS THE DOOR UNDER MORE USES. It used to
     read "This business sells no listed items" while More -> Operating offered an Open item catalog button, so the two
     screens disagreed about whether there was a catalogue at all. */
  const staged = !!(biz.enterprise || biz.tech) && !biz.catalog;
  return `${decisionsEndingHtml(S, biz)}${isConstructionCompany(biz) ? '' : `<div class="bd-empty">${staged ? 'No item lines are open yet' : 'This business sells no listed items'}</div>`}
    ${staged ? `<div class="bd-note">${esc(catalogDoorWhy(biz))}</div>` : ''}
    ${roles.length ? sectionHead('Roles it needs') + roles.map(r => row(r, money(S, roleWageLocal(S, r, country, biz), country))).join('') : ''}
    <button class="bd-link" data-action="biz-tab" data-area="more-operating">Suppliers and stock</button>`;
}

/* ---- places */
/* A MOVE THAT RE-PRICES A SHOP IS NEVER ONE TAP. The engine stores the preview on the save and refuses to apply the move
   until it is confirmed, so the screen that offers the move owes the player the two numbers side by side: what the shop
   sells now and what it would sell there, and what it makes now and what it would make there. Nothing else. */
function movePreviewHtml(S, biz) {
  const mv = S.career && S.career._movePreview;
  if (!mv || mv.bizId !== biz.id) return '';
  /* a unit move is confirmed on the premises desk, which prices the district and the unit together: this panel would
     print an empty destination and a button that agrees to nothing */
  /* v617 - A UNIT MOVE IS CONFIRMED WHERE IT WAS OFFERED. This returned nothing for a unit move, so "Sign this one" on Places
     set the preview, showed nothing, and the confirm lived on a desk he was never sent to: a tap that did nothing. The panel
     renders the preview the engine returned and confirms the same move the premises desk would. */
  /* a unit move is confirmed on its own row in the size ladder; the panel would print the same move twice */
  if (mv.unitId) return '';
  const pv = mv.preview || {};
  const country = biz.country || S.country;
  /* A BUSINESS MOVES BETWEEN UNITS, NOT HOME: the home branch is gone with the premises kind. */
  const where = pv.to || mv.city || 'that place';
  const head = mv.kind === 'city' ? `Move to ${mv.city || pv.to || 'another city'}`
    : mv.kind === 'unit' ? `Move to the ${pv.unit && pv.unit.label ? String(pv.unit.label).toLowerCase() : 'unit'}`
    : `Place in ${where}`;
  const rows = [];
  if (pv.cost) rows.push(row('Cost now', money(S, pv.cost, country)));
  if (pv.rentSaved) rows.push(row('Rent saved a month', money(S, pv.rentSaved, country)));
  /* a unit move has no saving: it has the rent he pays and the rent he would pay */
  if (pv.curRent !== undefined && pv.newRent !== undefined) {
    rows.push(row('Rent now', money(S, pv.curRent, country)));
    rows.push(row('Rent there', money(S, pv.newRent, country)));
  }
  /* v572 - the same three figures as the lease card: takings now, takings there (an estimate), and the month after the rent
     and the payroll he already pays */
  /* v617 - A MONTH THAT NEVER SETTLED PRICES NO TAKINGS. The preview carries 0 for both sides when there is no settled month
     to move, and the panel printed "Takings now 0 EGP" beside a shop that took 33,751: the rent is what the move changes
     there, and only the rent and the payroll he already pays print. */
  const priced = pv.curAfter !== null && pv.curAfter !== undefined;
  if (priced && pv.takingsNow !== undefined) rows.push(row('Takings now', money(S, pv.takingsNow, country), '', 'last month'));
  if (priced && pv.takingsThere !== undefined) rows.push(row('Takings there', 'about ' + aboutMoney(pv.takingsThere, country || getBookCurrency() || S.country), '', 'an estimate'));
  else if (pv.revThen !== undefined) rows.push(row('Takings there', 'about ' + aboutMoney(pv.revThen, country || getBookCurrency() || S.country), '', 'an estimate'));
  if (pv.payroll !== undefined) rows.push(row('Wage bill he already pays', money(S, pv.payroll, country)));
  if (priced && pv.newAfter !== undefined && pv.newAfter !== null) rows.push(row('A month after rent and wage bill', 'about ' + aboutMoney(pv.newAfter, country || getBookCurrency() || S.country), pv.newAfter < 0 ? 'neg' : 'total', 'an estimate'));
  /* v844 - WHAT THE MOVE COSTS HIM IN THE MONTH HE DOES IT, IN DAYS AND IN MONEY, AND WHAT THE NEW FLOOR'S SHELF COSTS.
     A move used to shut the shop for the whole month and the panel said "the fitted-out month costs" with no day count; the
     shop now trades the days it is open (ten shut on the same street, twenty on a different one), so the row names the days,
     the trade those days would have taken, and the stock the bigger floor needs against the stock he already carries. All of
     it sits above the button, so the decision is his before he presses. */
  if (pv.fittedOut) {
    const shutDays = Math.max(0, Number(pv.fittedOutDays) || 0);
    rows.push(row(shutDays > 0 ? `Shut ${shutDays} days while it is fitted out` : 'Fitted out this month', 'about ' + aboutMoney(pv.fittedOutCost, country || getBookCurrency() || S.country), '',
      shutDays > 0 ? `the trade those ${shutDays} days would have taken; rent and wages still run` : 'rent and wages still run'));
  }
  if (pv.shelfResize && Number(pv.shelfResize.extra) > 0) {
    rows.push(row('Stock for the new floor', money(S, pv.shelfResize.extra, country), '',
      `${Number(pv.shelfResize.served) || 0} units a month at this floor, against ${money(S, pv.shelfResize.held, country)} already on the shelf`));
  }
  if (priced && pv.net !== undefined && pv.net !== null) rows.push(row('Profit now', signed(S, pv.net, country), pv.net < 0 ? 'neg' : ''));
  if (priced && pv.netThen !== undefined && pv.netThen !== null) rows.push(row('Profit there', 'about ' + aboutMoney(pv.netThen, country || getBookCurrency() || S.country), pv.netThen < 0 ? 'neg' : 'total', 'an estimate'));
  if (pv.ceilNow !== undefined) rows.push(row('Ceiling now', 'about ' + aboutMoney(pv.ceilNow, country || getBookCurrency() || S.country), '', 'an estimate'));
  if (pv.ceilThen !== undefined) rows.push(row('Ceiling there', 'about ' + aboutMoney(pv.ceilThen, country || getBookCurrency() || S.country), '', 'an estimate'));
  return `<div class="bd-confirm">
    <div class="bd-confirm-head">${esc(head)}?</div>
    ${rows.join('')}
    <div class="bd-confirm-acts">
      <button class="bd-cta" data-action="biz-move-confirm" data-biz="${esc(biz.id)}">${esc(mv.kind === 'city' ? 'Move it' : 'Place it')}</button>
      <button class="bd-cta is-ghost" data-action="biz-move-cancel">Keep it where it is</button>
    </div>
  </div>`;
}

/* v570 - WHAT EACH DISTRICT WOULD TAKE, AND WHAT THE LEASE COSTS HIM. He is deciding where to sign, so the row carries the
   three numbers in the order he needs them: the rent, what a shop of his size would take there in a month, and whether that
   covers the payroll he already pays. Rent is the unit's, not the district's - the game's rents are priced per unit and the
   market sheet has no shop rent per district - so the rent line says that once and every row carries it, which is the truth
   rather than a figure invented per district. Takings are an estimate from the district's own passing trade at his own
   ticket, and they say so. A district whose rent makes the row a loss keeps its row and shows the loss. */
function leaseCardHtml(S, biz, pl) {
  if (!settlesFromCatalog(biz.typeId)) return '';
  const country = biz.country || S.country;
  const city = biz.city || S.city;
  const ticket = shopTicketLocal(S, biz);
  if (!(ticket > 0)) return '';
  const units = listCommercialPremises(S, city, country, biz.figuresCurrency || country, biz, biz.premises?.district || null).filter(u => u.kind === 'rented');
  if (!units.length) return '';
  /* the unit a shop his size takes is the smallest of HIS OWN trade's units: the list prices his trade's family first, and
     sorting by area alone picked the storage unit beside it */
  const unit = units[0];
  /* THE UNIT HE ALREADY HOLDS IS PRICED AT THE RENT HE PAYS. The list re-prices every unit at today's market, so the card
     for the small shop printed 2,110 while the Places tab printed the 3,195 his lease charges: one unit, two rents. A unit
     this business occupies reads its own stored rent. */
  const held = String(biz.premises?.unitId || '');
  const rentOf = u => (held && String(u.unitId || '') === held && Number(biz.premises?.monthlyRentLocal) > 0)
    ? Math.round(Number(biz.premises.monthlyRentLocal) || 0) : Math.round(Number(u.monthlyRentLocal) || 0);
  const rent = rentOf(unit);
  /* v579 - THE PAYROLL IS THE ONE THE MONTH CHARGED. The desk read pl.staffWages, a field the settlement never writes, so it
     always fell back to the roster's contract wages and printed a payroll the month does not pay: his shop's staff are
     charged 2,681 on the formula while their contracts read 8,131. It reads the month's own wages and manager now. */
  const settled = !!(pl && (pl.wages != null || pl.staffWages != null));
  const mgr = rosterManager(biz);
  const payroll = settled
    ? Math.round((Number(pl.wages != null ? pl.wages : pl.staffWages) || 0)) + Math.round(Number(pl.benefits) || 0) + Math.round(Number(pl.manager) || 0)
    : (biz.staff || []).reduce((n, e) => n + (Number(e.wageLocal) || 0), 0) + Math.round(benefitsCost(biz) || 0) + (mgr ? Math.round(Number(mgr.wageLocal) || 0) : 0);
  /* Downtown Cairo is not on the card: its population is a daytime figure the model does not use, so its door is not one
     this shop can reach. Everything else in the city is shown, loss rows included. */
  const OFF = DISTRICTS_NOT_ON_CARD;
  /* his own shop's spend per visit, from the same month the door line reads: takings over visits, so the card and the door
     line cannot disagree about what a visit is worth */
  const last = pl && Array.isArray(pl.items) && pl.chain && Number(pl.chain.visitsDay) > 0 && Number(pl.revenue) > 0 ? pl : null;
  /* the door line rounds the visits it prints, so this does too: two screens must not print 5.93 and 5.95 for one month */
  const perVisit = last ? Number(pl.revenue) / (Math.round(Number(pl.chain.visitsDay)) * 30.4) : 0;
  const itemsPerVisit = last ? (Array.isArray(pl.items) ? pl.items.reduce((n, i) => n + (Number(i.units) || 0), 0) : 0) / (Number(pl.chain.visitsDay) * 30.4) : 0;
  /* v579 - EVERY ROW IS A SETTLED MONTH ON A COPY OF THE WORLD. Takings, rent, payroll and net all come from the month
     engine run with this shop at that address, so the number he chooses on is the number a month would pay. */
  const rows = (districtsForCity(city, country) || [])
    .filter(d => !OFF.includes(d))
    .map(d => ({ district: d, quote: districtMonthQuote(S, biz, { unitId: unit.unitId, district: d }) }))
    .filter(r => r.quote && (r.quote.revenue > 0 || r.quote.rent > 0))
    .sort((a, b2) => b2.quote.net - a.quote.net);
  if (!rows.length) return '';
  /* v579 - THE ROW CARRIES ITS OWN STREET'S RENT. Rent was one figure for every district, so the last column was the same
     rent taken off four different takings and the best street was a free lunch. Each row is now priced at the rent that
     street charges for this unit, printed beside the gain, so the trade he is making is visible on one line. */
  /* v579 - THE LAST NUMBER IS THE MONTH'S NET, NOT A MARGIN. A row used to print takings less rent and payroll, which is not
     what a settled month pays: the goods it sold and the bills it ran are missing, and his own shop's month pays 33,751 of
     costs on 33,751 of takings. Each row is now his own settled month moved to that street: the takings change, the rent
     changes, and the goods move with the takings at his own goods share, everything else held as his month had it. */
  const revNow = settled ? Math.round(Number(pl.revenue) || 0) : 0;
  const goodsShare = settled && revNow > 0 ? Math.max(0, Math.min(0.95, (Number(pl.goods) || 0) / revNow)) : 0;
  const rentNow = settled ? Math.round(Number(pl.rent) || 0) : 0;
  const netNow = settled ? Math.round(Number(pl.net) || 0) : 0;
  /* v580 - THE DESK ANSWERS THE QUESTION. The rows are sorted by the net they pay and the best one says so, because a list he
     has to compare four figures on is a trap: the best net is the first row he reads. */
  /* v617 - A BEST STREET MUST BEAT DOING NOTHING. The first row was labelled best net whatever it paid, so Heliopolis read
     "best net +13,317" on a month that kept +13,350 where it is. The label is only true when the street beats the month he
     already had, and the month he already had prints above the streets so he can see what he is comparing to. */
  const bestBeatsNow = !settled || Math.round(rows[0].quote.net) > netNow;
  const nowRow = settled ? `<div class="bd-person"><span><strong>Where it is now</strong><small>${esc(monthName(pl.year, pl.month))}, rent ${money(S, rentNow, country)}</small></span><span class="bd-person-pay ${netNow < 0 ? 'neg' : 'pos'}">${netNow < 0 ? '−' : '+'}${money(S, Math.abs(netNow), country)}</span></div>` : '';
  const line = rows.map((r, i) => {
    const q = r.quote;
    const takes = Math.round(q.revenue);
    const rowRent = Math.round(q.rent);
    const pay = Math.round(q.payroll);
    const after = Math.round(q.net);
    /* v598 - a street that brings more people than the team can serve carries one plain line under its row, built from the
       month's own figures in the quote. Nothing is printed where the team already serves the street. */
    return `<div class="bd-person"><span><strong>${esc(r.district)}${i === 0 && bestBeatsNow ? ' · best net' : ''}</strong><small>going rate about ${aboutMoney(rowRent, country || getBookCurrency() || S.country)} a month</small></span><span class="bd-person-pay ${after < 0 ? 'neg' : 'pos'}">${after < 0 ? '−' : '+'}about ${aboutMoney(Math.abs(after), country || getBookCurrency() || S.country)}</span></div>`;
  }).join('');
  /* v580 - WHY THE STREETS PAY THE SAME: THE TEAM IS THE LIMIT. Two districts with the same takings are not a bug, the rota is
     the cap, and a player reading four rows of takings cannot know that unless the desk says it. */
  const staffNow = (biz.staff || []).length;
  const visitsPerStaff = Math.round((SERVICE.minutesPerMonth / SERVICE.minutesPerPoint) / TICKET.unitsPerVisit);
  const rotaVisits = staffNow * visitsPerStaff;
  /* v588 — A NOTE THAT GENERALISES MUST BE TRUE OF EVERY ROW IT SITS UNDER. sameTop was true when any one street tied the
     top street, so four rows reading 65,841 / 65,841 / 54,114 / 48,745 printed "every street pays the same this month".
     Two of the four tied and the sentence was false against the rows directly above it. The same-everywhere note now needs
     every row to pay the same, and it names the cap the month can actually show: the rota, the shelf, or the premises
     level. When none of them binds, nothing is printed and the rows speak for themselves. */
  const revenues = rows.map(r => Math.round(r.quote.revenue));
  const sameEverywhere = rows.length > 1 && revenues.every(v => v === revenues[0]);
  const rotaTakings = perVisit > 0 ? Math.round(rotaVisits * perVisit) : 0;
  const rotaBinds = sameEverywhere && rotaTakings > 0 && revenues[0] >= Math.round(rotaTakings * 0.95);
  const shelfNote = (rows[0].quote.notes || []).find(n => /stock|shelf/i.test(String(n))) || null;
  const levelCap = Number(unit.levelCap) || null;
  const levelBinds = sameEverywhere && levelCap != null && Number(biz.level) >= levelCap;
  const rotaNote = !sameEverywhere
    ? ''
    : rotaBinds
      ? `<div class="bd-note">${num(staffNow)} staff can serve about ${num(rotaVisits)} visits a month. One more hire serves about ${num(visitsPerStaff)} more visits a month, ${money(S, Math.round(visitsPerStaff * perVisit), country)} of takings at what your shop takes a visit.</div>`
      : shelfNote
        ? `<div class="bd-note">Every street pays the same this month because the shop sells only what it has on the shelf. The street is not the limit yet: stock is. ${esc(shelfNote)}</div>`
        : levelBinds
          ? `<div class="bd-note">Every street pays the same this month because the ${esc(String(unit.label || 'unit').toLowerCase())} is full: what the unit can hold caps the trade, not the address. A bigger unit lifts the ceiling.</div>`
          : '';
  /* v578 - THE SIZE LADDER IS A CHOICE, NOT A FOOTNOTE. The units table has three sizes for his trade and the card only ever
     offered the smallest, so 90 and 180 were real numbers with no control. One row per size: area, the level it lifts the
     business to, its rent, and a button that signs it. */
  const sizes = units.filter(u => u.family === unit.family);
  /* Batch55 audit: the v852 signing sentence printed in full on
     every size row, the held size included, though only the rent
     figure changed and it already stands on the row and its
     button. It is stated once above the ladder, same settled-books
     branch and fit-out days as the Premises list; the held size
     reads In use and offers no signing at all. */
  const signableSizes = sizes.filter(u => !(held && String(u.unitId || '') === held));
  const sizeSignNote = (() => {
    if (!signableSizes.length) return '';
    const settled = !!biz.lastPL && Number(biz.lastPL.year) === S.year && Number(biz.lastPL.month) === S.month;
    const tradedNow = (biz.history || []).length > 0;
    const oldStreet = biz.premises && biz.premises.district ? String(biz.premises.district) : null;
    const shutSet = [...new Set(signableSizes.map(u => {
      const newStreet = unitStreet(u);
      return oldStreet && newStreet && oldStreet === String(newStreet) ? MOVE_FITOUT_DAYS_SAME_STREET : MOVE_FITOUT_DAYS_OTHER_STREET;
    }))];
    const shutWords = shutSet.length > 1
      ? `${MOVE_FITOUT_DAYS_SAME_STREET} days on this street, ${MOVE_FITOUT_DAYS_OTHER_STREET} days on a different street,`
      : `${shutSet[0]} days`;
    return `<div class="bd-note">Signing a size below: its first month's rent, the figure on its button, is charged ${settled ? "now, because this month's books have already settled" : "in this month's books, which have not settled yet"}.${tradedNow ? ` Moving there shuts the shop ${shutWords} for the fit-out: the trade those days would have taken is lost, and the rent and the wages still run.` : ''}</div>`;
  })();
  const sizeRows = sizes.length > 1 ? `${sectionHead('Pick a size')}
    <div class="bd-note">The bigger the unit, the more trade it can hold. Rent is monthly: the unit you hold reads the rent you pay, and the other sizes are priced on ${esc(biz.premises?.district ? `${biz.premises.district}'s street` : `an average ${biz.city || S.city} street`)}.</div>
    ${sizeSignNote}
    ${sizes.map(u => {
      /* THE CONFIRM SITS ON THE ROW HE TAPPED. The engine answers "Sign this one" with a priced preview and stores it;
         the panel that confirms it was drawn at the top of this section, so the row under his finger did not change
         and the tap read as dead. The confirm now renders in the row itself, with the rent now and the rent there. */
      const mv = S.career && S.career._movePreview;
      const mine = mv && mv.unitId === u.unitId ? mv : null;
      const pv = mine && mine.preview ? mine.preview : null;
      const confirmRows = pv ? [
        pv.curRent !== undefined ? `<div class="bd-note">Rent now ${money(S, pv.curRent, country)}</div>` : '',
        pv.newRent !== undefined ? `<div class="bd-note">Rent there ${money(S, pv.newRent, country)}</div>` : '',
        pv.cost ? `<div class="bd-note">Cost now ${money(S, pv.cost, country)}</div>` : ''
      ].join('') : '';
      const confirm = (held && String(u.unitId || '') === held)
        ? `<button class="bd-mini" disabled>✓ In use</button>`
        : pv
        ? `<div class="bd-confirm">${confirmRows}<button class="bd-cta" data-action="biz-move-confirm" data-biz="${esc(biz.id)}">Sign it</button><button class="bd-cta is-ghost" data-action="biz-move-cancel">Keep it where it is</button></div>`
        : `<button class="bd-mini" data-action="biz-premises-rent" data-biz="${esc(biz.id)}" data-unit="${esc(u.unitId)}">Sign this one · ${money(S, Math.round(Number(u.monthlyRentLocal) || 0), businessBookCurrency(S, biz))}</button>`;
      /* v809 - THE STREET RATE BESIDE THE LEASE, ON THE ONE ROW THAT HIDES IT. The ladder prices every size at today's market
         except the unit he holds, which reads the rent his lease charges: so the one size he is actually paying for is the one
         size whose going rate he cannot see, and he cannot tell whether his lease is above the street or under it. Where the
         two differ the row names both, and says which is his. */
      const isHeld = held && String(u.unitId || '') === held && Number(biz.premises?.monthlyRentLocal) > 0;
      const streetRent = Math.round(Number(u.monthlyRentLocal) || 0);
      const rentLine = isHeld && streetRent > 0 && streetRent !== rentOf(u)
        ? `rent ${money(S, rentOf(u), country)} a month, the rent you pay · an average ${esc(String(city || ''))} street asks ${money(S, streetRent, country)}`
        : `rent ${money(S, rentOf(u), country)} a month`;
      return `<div class="bd-person"><span><strong>${esc(u.label)}</strong><small>${num(u.areaM2)} m² · holds up to size ${u.levelCap} · ${rentLine}</small></span>${confirm}</div>`;
    }).join('')}` : '';
  const bestNet = Math.round(rows[0].quote.net);
  return `${sizeRows}${foldSection('places-districts', 'What each district would take',
    `${rows.length} district${rows.length === 1 ? '' : 's'} · best ${esc(rows[0].district)} ${bestNet < 0 ? '−' : '+'}about ${esc(aboutMoney(Math.abs(bestNet), country || getBookCurrency() || S.country))} · tap to open`,
    `<div class="bd-note">An estimate: the district's own passing trade at ${perVisit > 0 ? `${perVisit.toFixed(2)} ${esc(code(country))} a visit, what your shop takes now` : `your ${money(S, ticket, country)} ticket`}. Rent moves with the street: a district's share of the city's passing trade is its share of the going rate, and each row prints the rate that street asks a month. Your own lease is the rent you signed, which is the rent the month charges.</div>
    ${nowRow}${line}
    ${rotaNote}
    <div class="bd-note">Each row is a month played out on a copy: takings, rent, wages, goods and bills, with this shop and this staff at that address. The last column is what that month pays him.</div>`)}`;
}

/* v608 - A BRANCH'S RENT IS THE LEASE THE MONTH CHARGES. Both branch reads took the settled month's rent first, so the
   Manchester branch printed 614 GBP a month on its Places row and its card while its lease, the Premises desk and the month
   it settles all say 315: one rent, two figures, on one shop. The facts come from the one owner the builder's v608 gave
   them (premisesFactsFor), and the month's own line is only the fallback when no lease rent is on record. */
function branchRentNow(branch, pl) {
  const pf = premisesFactsFor(branch);
  return pf.rentNow || pf.rentHeld || Math.round(Number(pl && pl.rent) || 0);
}

function placesHtml(S, biz, pl) {
  const country = biz.country || S.country;
  /* v560 - THE FLOOR HE IS PAYING FOR. The door moves with the frontage a shop occupies and the rent moves with the
     floor area, so both are figures on the screen that offers the move. */
  const areaM2 = premisesAreaM2(biz);
  const frontM = premisesFrontageM(biz);
  /* NO HOME ON A SCREEN: a business run from a house has no unit to name, so the Where row is not printed. */
  /* v607 (company builder) - a signed lease held for next month is still the unit he is in: the tiles read the same record the
     premises card does, so Rent a month and Where are not blank over a save that holds the lease. */
  const pf = premisesFactsFor(biz);
  const place = pf.place;
  /* THE DOOR, THIS MONTH, NOT LAST MONTH'S. The demand model was only ever printed off a settled month's chain, and his
     settled months predate that block, so the whole door was invisible to him: the screen showed a shop with no trade
     model at all. It is computed here from the premises and the district the shop stands in, with the same function the
     settled month uses, so the figure is the shop's own door and not an estimate of its own. */
  /* v611 - ONE DOOR, AND IT IS THE MONTH'S. Places asked the chain with no month attached, so it printed the street without
     his decisions (1,524 a day on his shop) while Products printed the month (6,360 a day): the same shop, the same month,
     two figures. Places now reads the same chain Products reads, the settled month's own or the throwaway run Products
     makes when the month predates the chain, so the two screens cannot disagree about how many people pass the shop. */
  const doorChain = (pl && pl.chain) || currentChainFor(S, biz, { year: S.year });
  const door = biz.premises && doorChain
    ? {
        footfallDay: Math.round(Number(doorChain.footfallDay) || 0),
        visitsDay: Math.round(Number(doorChain.visitsDay) || 0),
        itemsMonth: Math.round(Number(doorChain.wantedUnits) || Number(doorChain.unitsMonth) || 0)
      }
    : null;
  const branches = biz.isBranch ? [] : listBranches(S, biz);
  const districts = districtsForCity(biz.city || S.city, country) || [];
  /* v607 - THE DROPDOWN SHOWS THE DISTRICT THE LEASE CARRIES, OR NOTHING. Nothing was ever marked selected, so a shop whose
     lease carries no district opened with the first street in the list showing as if he had chosen it, and the sentence
     under it then named a street the shop does not have. */
  const storedDistrict = String((biz.premises && biz.premises.district) || '');
  const districtName = d => String(typeof d === 'string' ? d : (d && (d.name || d.district)) || '');
  /* v764 - A FIRST PLACEMENT SAYS WHAT IT DOES BEFORE IT DOES IT. The street sets the rent, so a shop with no street on
     record reads each street's own rent beside it, priced the same way the placement prices it, and the note under the list
     says the months already traded are not affected. A shop that already stands somewhere is moving, and its list stays
     names only. */
  const firstPlacement = !storedDistrict;
  const streetRent = d => {
    if (!(biz.premises && biz.premises.kind === 'rented' && biz.premises.unitId)) return null;
    const u = listCommercialPremises(S, biz.city, biz.country || S.country, businessBookCurrency(S, biz), biz, districtName(d)).find(x => x.unitId === biz.premises.unitId);
    const v = u ? Math.round(Number(u.monthlyRentLocal) || 0) : 0;
    return v > 0 ? v : null;
  };
  const options = districts.map(d => {
    const rent = firstPlacement ? streetRent(d) : null;
    const label = rent ? `${districtName(d)} · ${money(S, rent, country)} a month` : districtName(d);
    return `<option value="${esc(districtName(d))}"${districtName(d) === storedDistrict ? ' selected' : ''}>${esc(label)}</option>`;
  }).join('');
  const districtPlaceholder = storedDistrict || !districts.length ? '' : '<option value="" selected>Pick a district</option>';
  /* v764 - A DISTRICT CONTROL IS ONLY DRAWN WHERE A DISTRICT CAN BE SET. The card offered the picker to a shop with no
     premises on record, to one run from home and to one standing in a unit of his own building: three shops whose only
     possible answer to Place it was a refusal in a toast, so the one control on the section read as dead. Where no district
     can be set, the card says where the shop trades and why there is nothing to pick, and draws no control at all. */
  const districtNoPick = !biz.premises || biz.premises.kind === 'unhoused'
    ? `No place yet are on record for ${biz.name}, so there is no district to pick.`
    : biz.premises.kind === 'home'
      ? `${biz.name} runs from home, so there is no district to pick.`
      : biz.premises.districtFromUnit
        ? `${biz.name} stands in ${biz.premises.district || 'its building'}: it trades from a unit in your own building there.`
        : '';
  return `
    <div class="bd-tiles${isConstructionCompany(biz) && !branches.length && place ? ' bd-tiles-3' : ''}">
      ${place ? tile('Where', esc(place)) : ''}
      ${tile('Rent a month', pf.held && !(Number(pl?.rent) > 0)
        ? `${money(S, pf.rentHeld, country)} from next month`
        : (Number(biz.premises?.monthlyRentLocal) > 0
          ? money(S, biz.premises.monthlyRentLocal, country)
          : (Number(pl?.rent) > 0 ? money(S, pl.rent, getBookCurrency() || country) : money(S, 0, country))))}
      ${tile('City', esc(biz.city || S.city || '—'))}
      ${isConstructionCompany(biz) && !branches.length ? '' : tile('Branches', num(branches.length))}
    </div>

    ${leaseCardHtml(S, biz, pl)}
    ${/* Batch57 audit: the head read "Floor" over a "Floor area" row,
          and stood alone with no row under it when neither figure
          was on record. The head is Size, and only with a row. */
      areaM2 || frontM ? sectionHead('Size') : ''}
    ${areaM2 ? row('Floor area', `${num(areaM2)} m²`) : ''}
    ${frontM ? row('Width on the street', `${frontM} m`) : ''}
    ${door
      ? `${sectionHead('Customers')}${row('Passers-by', `${num(door.footfallDay)} a day`)}${row('Buyers', `${num(door.visitsDay)} a day`)}${row('Items they buy', `${num(door.itemsMonth)} items a month`)}`
      : (biz.premises ? '' : `${sectionHead('Customers')}<div class="bd-note">No place yet on record for this business.</div>`)}
    ${blockSectionHtml(S, biz)}
    ${regularsSectionHtml(S, biz)}
    ${movePreviewHtml(S, biz)}
    ${sectionHead('District')}
    ${districtNoPick
      ? `<div class="bd-note">${esc(districtNoPick)}</div>`
      : districts.length
      ? `<div class="bd-picker">
      <select id="biz-district-${esc(biz.id)}" data-district="${esc(biz.id)}" data-stored="${esc(storedDistrict)}" aria-label="District">${districtPlaceholder}${options}</select>
      <button class="bd-mini" data-action="biz-set-district" data-biz="${esc(biz.id)}" disabled>${storedDistrict ? 'Move it' : 'Place it'}</button>
    </div>
    ${storedDistrict ? '' : (firstPlacement ? '<div class="bd-note">Pick the street it stands on, then press Place it. Placing it sets that street and the rent beside it from next month; nothing is charged for a fit-out and the months already traded are not affected.</div>' : '<div class="bd-note">Pick the street it stands on, then press Place it.</div>')}`      /* v730 - A CITY WITH NO CENSUS ROWS IS NOT A DEAD END. Fifteen districts are on record, all of them Egyptian, so a shop
         in Manchester or Edinburgh had a select that said "No districts" and one control that answered "pick from the list"
         with nothing to pick. Nothing is invented for those cities: the card says so plainly, and Place it puts the shop in
         the city itself. The floor and where it trades stay a decision for the shop work, not this card. */
      : biz.premises && biz.premises.districtCityOnly
        ? `<div class="bd-note">No districts are on record for ${esc(biz.city || S.city || 'this city')}, so ${esc(biz.name)} trades from the city itself.</div>`
        : `<div class="bd-note">No districts are on record for ${esc(biz.city || S.city || 'this city')}.</div>
    <div class="bd-picker"><button class="bd-mini" data-action="biz-set-district" data-biz="${esc(biz.id)}">Place it</button></div>`}
    ${branches.length ? sectionHead('Branches') + branches.map(br => {
      const bm = monthOf(S, br).net;
      /* v607 - A BRANCH ROW IS THE BRANCH'S OWN MONEY, AND ITS SECOND LINE NAMES THE BRANCH. This row printed the parent's
         currency and the unit's label, so a UK branch read "Manchester · Small Shop -304 EGP" while its own card and the
         Premises desk read -340 GBP and called it a second shop. The figure is the branch's own book with the home figure
         under it, exactly as the portfolio row prints it, and the second line is the kind of branch it is. */
      const book = businessBookCurrency(S, br);
      const own = br.country || br.figuresCurrency || S.country;
      const inOwn = v => book === own ? (Number(v) || 0) : convertCurrency(Number(v) || 0, book, own, S.year);
      const inHome = v => own === S.country ? (Number(v) || 0) : convertCurrency(Number(v) || 0, own, S.country, S.year);
      const kind = branchTypeLabel(br.branchType);
      return `<button class="bd-biz is-branch" data-action="biz-branch" data-biz="${esc(biz.id)}" data-branch="${esc(br.id)}"><span class="bd-biz-name">${esc(businessLineLabel(br))}<small>${esc([br.city || '', kind].filter(Boolean).join(' · '))}</small></span><span class="bd-biz-fig"><strong class="${bm.hasPL ? (inOwn(bm.net) < 0 ? 'neg' : 'pos') : ''}">${bm.hasPL ? signed(S, inOwn(bm.net), own) : '—'}</strong>${bm.hasPL && own !== S.country ? `<small class="bd-biz-home">${bracketMoney(S, inHome(bm.net), S.country)}</small>` : ''}</span></button>`;
    }).join('') : ''}
    <button class="bd-link" data-action="biz-tab" data-area="more-premises">Rent, move, repair</button>`;
}

/* ONE CAPITAL FIGURE. A construction company keeps its own record of what he moved in and took back out, in its treasury;
   capitalInvested is the launch record that those moves never touched. Growth and Ownership read "Capital in 14,043 EGP"
   while the company's own screen read "Your capital in it 2,000,000 EGP" for the same money. Where a company keeps its own
   ledger, that ledger is the capital; the launch figure is what a shop without one falls back to. */
/* THE BLOCK, AS ONE SECTION FOR EVERY SHOP THAT HAS A DOOR (defect two, 12 Dec 2026): the street he stands on, the shop
   he trades against, and the share of his contested trade that shop takes. It was written inline for the parent shop, so
   the branch that actually loses to a rival - a branch prints its own month and its own repeat rate - printed nothing.
   Muse's binding was that the share is printed on the row and not only felt in the month, and a branch is a shop. */
function blockSectionHtml(S, biz) {
    /* THE BLOCK (Muse's agenda item 1, slice one, parent approved 11 Dec 2026). The street he is standing on, as a cast:
       the shops either side, what they are and how long they have been there. Nothing here is read by a month, a price or a
       door - slice two makes the competitor one of these - so the note says so rather than letting a player assume it. */
    const block = streetNeighbours(S, biz);
    if (!block.length) return '';
    /* slice two: one of these shops is the one he trades against, and the row says which. The share of the
       door is not printed yet because nothing has modelled one - the note says what is and is not priced in. */
    const rival = blockCompetitor(S, biz);
    /* THE SHARE IS PRINTED, NOT ONLY FELT (Muse's ruling, 11 Dec 2026). What the rival takes is the contested part of his
       trade - 1 minus the repeat rate - split by the two shops' relative pull, and the row says both halves: the repeat
       rate he already has, and the per cent of the contested trade the rival gets. A shop that keeps every customer reads
       0 per cent and nothing on the card pretends otherwise. */
    const share = contestedShareFor(S, biz);
    /* MUSE'S LABEL (relayed 12 Dec 2026): where the block has no census and the rival comes off the rent record instead,
       the row says so beside the rival, so a derived neighbour never reads as a counted one. */
    let offCensus = false;
    try { offCensus = districtDensity(S, biz).basis === 'premises'; } catch (_e) { offCensus = false; }
    const censusNote = offCensus ? 'street not on the census' : '';
    /* THE SENTENCE AND THE FIGURE ANSWER THE SAME QUESTION (defect one, 12 Dec 2026): the words say "of your contested
       trade", so the number is the rival's SPLIT of that contested trade, and the month carries the effect on the door. A
       shop that keeps every customer has no contested trade at all, and 38 per cent of nothing is not a fact about his
       door, so that row says what is true instead of dividing by a zero-sized pie. */
    const noContested = !!share && share.rival && share.contested < 0.005;
    /* A SHOP AT 99.6 PER CENT IS NOT AT 100 (main's nit, 12 Dec 2026). The near-zero case used to say "nothing of yours
       for it to take", which claims a clean 100 the rate does not support: at 99.6 the shop opposite still takes a
       sliver. It now prints the real figure on the same base the sentence names, to one decimal, so a player who
       reaches that band is told the truth rather than a round claim. */
    const rivalLine = share && share.rival
      ? (noContested
        ? ` · takes ${(share.lost * 100).toFixed(1)}% of your trade`
        : ` · takes ${Math.round(share.split * 100)}% of your contested trade`)
      : '';
    /* THE LONG HALF GOES UNDER THE NAME, NOT IN THE FIGURE COLUMN. With the share on the value line the row ran off the
       card at 390 px ("takes 25% of y..." clipped at the edge); row() carries a note under the label, where it wraps. */
    return foldSection('places-block', 'The block',
      `${block.length} shop${block.length === 1 ? '' : 's'}${share && share.rival ? ` · ${esc(share.rival.name)} trades against you` : ''} · tap to open`,
      `${block.map(n => row(n.name, `${num(n.years)} ${n.years === 1 ? 'year' : 'years'}`, '', share && share.rival && share.rival.name === n.name ? `trades against you${censusNote ? ` · ${censusNote}` : ''}${rivalLine}` : '')).join('')}<div class="bd-note">${noContested
      ? `The shops either side of ${esc(biz.name)}. Your regulars are ${(Math.max(0, Math.min(1, Number(biz.repeatRate ?? 0.5))) * 100).toFixed(1)} per cent of your trade, so the shop opposite has almost nothing to take. The row above shows what is left.`
      : `The shops either side of ${esc(biz.name)}. Your regulars below are the ${Math.round(Math.max(0, Math.min(1, Number(biz.repeatRate ?? 0.5))) * 100)} per cent who come back. The other ${Math.round((1 - Math.max(0, Math.min(1, Number(biz.repeatRate ?? 0.5)))) * 100)} per cent is contested trade, and the row above says how much of it the shop opposite takes.`}</div>`);
}

/* THE REGULARS, AS ONE SECTION FOR EVERY SHOP THAT HAS A DOOR (defect five, 12 Dec 2026): the repeat rate as the people
   behind it. Read from biz.repeatRate, the same figure businessCatalog hands the demand chain as the shop's quality, so
   the list moves when the model moves and nothing here is priced separately. It was inline for the parent shop only, and
   the block note above says "your regulars below" on every desk, so a branch card ended on a sentence pointing at a list
   that was not on it. A branch has its own repeat rate, so it gets its own list. */
function regularsSectionHtml(S, biz) {
  const regulars = regularsFor(S, biz);
  if (!regulars.length) return '';
  /* THE LAPSED NOTE GOES UNDER THE NAME, NOT IN THE FIGURE COLUMN (main's review, 12 Dec 2026). With "· not been in for
     a month" appended to the value, a lapsed regular's row ran off the card at 390 px and was clipped mid-word at the
     viewport edge. row() carries a note under the label, where it wraps, so the row reads whole at phone width. */
  return foldSection('places-regulars', 'The regulars',
    `${regulars.length} ${regulars.length === 1 ? 'person' : 'people'} · tap to open`,
    `${regulars.map(r => row(r.name, `${num(r.years)} ${r.years === 1 ? 'year' : 'years'} · ${esc(r.frequency)}`, '', r.lapsed ? 'not been in for a month' : '')).join('')}<div class="bd-note">${esc(regularsNote(biz.repeatRate ?? 0.5))}</div>`);
}

function capitalIn(S, biz) {
  try {
    const st = ownerStake(S, biz);
    const paidIn = Math.round(Number(st && st.paidIn) || 0);
    const takenOut = Math.round(Number(st && st.takenOut) || 0);
    if (paidIn || takenOut) return Math.round(Number(st.inside) || 0);
  } catch (e) { /* no ledger of his own money: the launch record is the capital */ }
  return Math.round(Number(biz.capitalInvested) || 0);
}

/* ---- growth */
/* A BRANCH GROWS FROM ITS UNIT, NOT FROM A LEVEL OF ITS OWN. expandBusiness refuses a branch by name ("A branch cannot
   expand on its own, expand the parent business instead, or open a new branch"), so this desk carries no grow button: a
   press that cannot succeed is not rendered. It prints where the branch stands and the ceiling its unit sets, and the
   three paths a branch really has, each of which is a desk that renders for a branch. The tab was taken off rather than
   left printing the parent's cards; it comes back with the desk behind it. */
function branchGrowthHtml(S, branch) {
  const country = branch.country || S.country;
  const { net, hasPL, pl } = monthOf(S, branch);
  const cap = businessLevelCap(branch);
  const atCap = Number.isFinite(cap) && branch.level >= cap;
  return `
    <div class="bd-tiles">
      ${tile('Size', Number.isFinite(cap) ? `${branch.level}/${cap}` : String(branch.level))}
      ${tile('Repeat customers', `${Math.round((Number(branch.repeatRate) || 0) * 100)}%`)}
      ${tile(settledTense(S, pl, hasPL).word, hasPL ? signed(S, net.net, country) : '—', hasPL ? (net.net < 0 ? 'neg' : 'pos') : '')}
      ${tile('Capital in', money(S, capitalIn(S, branch), country))}
    </div>
    ${atCap ? `<div class="bd-note">This unit is full. A bigger one holds more trade.</div>` : ''}
    ${sectionHead('Grow it')}
    <button class="bd-link" data-action="biz-tab" data-area="places">Sign a bigger unit</button>
    <button class="bd-link" data-action="biz-tab" data-area="more-brand">Brand and marketing</button>
    <button class="bd-link" data-action="biz-tab" data-area="more-decisions">Company decisions</button>`;
}

function growthHtml(S, biz, net, cap) {
  const country = biz.country || S.country;
  const branches = biz.isBranch ? [] : listBranches(S, biz);
  const atCap = Number.isFinite(cap) && biz.level >= cap;
  return `
    <div class="bd-tiles">
      ${tile('Size', Number.isFinite(cap) ? `${biz.level}/${cap}` : String(biz.level))}
      ${tile('Repeat customers', `${Math.round((Number(biz.repeatRate) || 0) * 100)}%`)}
      ${tile('Branches', num(branches.length))}
      ${tile('Capital in', money(S, capitalIn(S, biz), country))}
    </div>
    ${atCap ? `<div class="bd-note">This unit is full. A bigger one holds more trade.</div>` : ''}
    ${sectionHead('Grow it')}
    <button class="bd-link" data-action="biz-tab" data-area="more-premises">Add a branch: rent another unit</button>
    <button class="bd-link" data-action="biz-tab" data-area="more-brand">Brand and marketing</button>
    <button class="bd-link" data-action="biz-tab" data-area="more-decisions">Company decisions</button>`;
}

/* NO PROSE ON A PLAYER SCREEN. A sentence is not a figure and not a control, so the deep screens drop it, whichever
   section wrote it: the brand paragraph, the loans note, the premises sentence, the decisions line, the equipment
   explanation, the bullet conditions. A line that leads with a label and a figure keeps just that ("Brand value: 1,000
   EGP"), and anything holding a button, a select, a field or a details block stays whole. This runs on the markup the
   sections return, so it holds for every desk without editing the systems that write them. */
function stripProse(html) {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return String(html);
  const doc = new DOMParser().parseFromString(`<div id="bd-prose-root">${html}</div>`, 'text/html');
  const root = doc.getElementById('bd-prose-root');
  if (!root) return String(html);
  const words = t => String(t || '').trim().split(/\s+/).filter(Boolean).length;
  const sentence = t => /[.;:]\s/.test(`${String(t || '').trim()} `);
  /* "Brand value: 1,000 EGP" is a figure with a label. Keep the label and the figure, drop what follows it. */
  const labelFigure = t => {
    const m = String(t || '').trim().match(/^([^:]{1,40}:)\s*([−+-]?[\d,]+\s*[A-Z]{2,3})\b/);
    return m ? `${m[1]} ${m[2]}` : null;
  };
  const blocks = Array.from(root.querySelectorAll('p, div, li, span, small'));
  for (const el of blocks) {
    if (!el.isConnected) continue;
    /* A row this file drew is already a label and a figure, even when its label opens with a tick. */
    if (el.closest && el.closest('.bd-row, .bd-section-head, .bd-flat-head, .bd-note, .bd-link, .bd-cta, .bd-back, .bd-lever, .prod-legacy, .bd-keep')) continue;
    if (el.querySelector('button, select, input, textarea, details, progress, a')) continue;
    if (el.querySelector('div, p, li, ul, ol, section, table, h4, h5, details')) continue;
    const text = (el.textContent || '').trim();
    if (!words(text)) continue;
    const cut = labelFigure(text);
    if (cut && sentence(text)) { el.textContent = cut; continue; }
    const muted = /(^|\s)muted(\s|$)/.test(el.className || '');
    if (!((muted && words(text) >= 6) || (words(text) >= 8 && sentence(text)) || /^[·✓•]/.test(text))) continue;
    /* v560 - A LINE THAT CARRIES A FIGURE IS NOT PROSE. The filter was deleting the payroll figure with the team's state,
       the staff's added revenue and saving, the training effects, a branch's own monthly P&L, the loan range and the
       manager's skill and wage, because each of those is a sentence and most of them were drawn muted. A player cannot
       weigh a decision on a number he never sees, so a sentence with a figure in it stays, and so does a rule that has
       money behind it (pay cuts, severance) even without one. Sentences with no figure and no money in them are still
       filler and still go. */
    if (/\d/.test(text) || /pay cut|severance|fee|collections|penalt|already have a branch/i.test(text)) continue;
    el.remove();
  }
  /* A lead-in left with nothing under it ("Breaking out, what it takes:") goes with the list it introduced. */
  for (const el of Array.from(root.querySelectorAll('div, p'))) {
    const t = (el.textContent || '').trim();
    if (!t.endsWith(':') || words(t) > 8) continue;
    let sib = el.nextElementSibling;
    let any = false;
    while (sib) {
      if ((sib.textContent || '').trim() || sib.querySelector('button, input, select')) { any = true; break; }
      sib = sib.nextElementSibling;
    }
    if (!any) el.remove();
  }
  /* A sentence typed straight into a box beside a button is still a sentence. */
  const walker = doc.createTreeWalker(root, 4 /* SHOW_TEXT */);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    if (!node.isConnected) continue;
    const text = node.nodeValue || '';
    if (words(text) >= 12 && !/\d/.test(text) && sentence(text)) node.nodeValue = '';
  }
  return root.innerHTML;
}

/* ---------------------------------------------------------------- site gear
   A BUILDER'S GEAR IS WHAT FIELDS A CREW. The equipment panel lists desks, computers, tools, machines and fit-out against
   the staff on the books, which is not the question a builder asks: a crew goes out with one tools lot and one machine, so
   the crews his premises allow and the crews his gear can actually field are two different numbers, and the gap between
   them is what he has to buy. The panel below is the till; this is the count. */
function siteGearHtml(S, biz, base) {
  if (!isConstructionCompany(biz)) return '';
  const country = biz.country || S.country;
  const site = siteBase(biz);
  const gear = gearCoverage(biz);
  const crews = Math.max(0, Number(site.crews) || 0);
  const plan = equipmentPlan(biz);
  const shortOf = (t, have) => Math.max(0, crews - (Number(have) || 0));
  const costOf = (t, n) => { if (!(n > 0)) return 0; const q = equipmentQuote(base, t, 'standard', n); return q ? Math.max(0, Number(q.cost) || 0) : 0; };
  const crewGearCost = costOf('tools', shortOf('tools', gear.tools)) + costOf('machine', shortOf('machine', gear.machines));
  /* What filling every line of the panel would cost, at the standard tier: the figure the builder measures. */
  const allShort = (plan.rows || []).reduce((n, r) => n + costOf(r.type, Math.max(0, Number(r.short) || 0)), 0);
  return `${sectionHead('Crews and gear')}
    ${row('Crews the place allow', num(crews))}
    ${row('Crews your gear can field', num(gear.crews), gear.crews < crews ? 'warn' : '')}
    ${row('Tools, one per crew', `${num(gear.tools)} of ${num(crews)}`)}
    ${row('Machines, one per crew', `${num(gear.machines)} of ${num(crews)}`)}
    ${row('Gear to field every crew', crewGearCost ? money(S, crewGearCost, country) : 'enough', crewGearCost ? 'warn' : '')}

    ${(() => {
      /* ONE UNIT FOR THE WHOLE BLOCK: CREWS. A crew goes out with one working tools lot and one machine
         (companyConstruction.js crewFormBlocker), so the gear's own count of crews is min(tools, machines) and the only
         thing worth printing beside it is what stands between him and the next crew, counted the same way. The staff-line
         totals this row used to print measured 15 staff against 2 tools and read as 13 short while two crews could
         already go out; that was a different denominator in the same block, so it is gone. Fit-out kit does not gate a
         crew and is not counted here. */
      const canField = Number(gear.crews) || 0;
      const haveTools = Number(gear.tools) || 0;
      const haveMachines = Number(gear.machines) || 0;
      const toolsShort = Math.max(0, canField + 1 - haveTools);
      const machinesShort = Math.max(0, canField + 1 - haveMachines);
      if (!toolsShort && !machinesShort) return row('Gear for one more crew', 'enough');
      const cost = costOf('tools', toolsShort) + costOf('machine', machinesShort);
      const parts = [toolsShort ? `${num(toolsShort)} tools lot${toolsShort === 1 ? '' : 's'}` : '', machinesShort ? `${num(machinesShort)} machine${machinesShort === 1 ? '' : 's'}` : ''].filter(Boolean).join(' + ');
      return row(`Gear to field crew ${num(canField + 1)}`, `${parts}${cost ? `, ${money(S, cost, country)}` : ''}`, 'warn');
    })()}
    ${(() => {
      /* THE OTHER LIMIT, IN THE SAME UNIT. A crew is one site engineer and three workers (CREW_SPEC), and a person already
         in a crew is not free for the next one, so the people's own crew count is min(free engineers, free workers / 3).
         Gear and people are printed together and the lower one is named, so he can see which is holding him. */
      const freeWorkers = freeStaff(biz, 'worker').length;
      const freeTechs = freeStaff(biz, 'technician').length;
      const formed = (biz.construction?.crews || []).length;
      const peopleCrews = formed + Math.min(freeTechs, Math.floor(freeWorkers / CREW_SPEC.worker));
      const gearCrews = Number(gear.crews) || 0;
      const workersShort = Math.max(0, CREW_SPEC.worker - freeWorkers);
      const techsShort = Math.max(0, CREW_SPEC.technician - freeTechs);
      const hireCost = workersShort * Math.round(roleWageLocal(S, 'worker', country, biz)) + techsShort * Math.round(roleWageLocal(S, 'technician', country, biz));
      const hireParts = [workersShort ? `${num(workersShort)} worker${workersShort === 1 ? '' : 's'}` : '', techsShort ? `${num(techsShort)} site engineer${techsShort === 1 ? '' : 's'}` : ''].filter(Boolean).join(' + ');
      return `${row('A crew takes', `${num(CREW_SPEC.technician)} site engineer and ${num(CREW_SPEC.worker)} workers`)}
        ${row('Free to crew up', `${num(freeWorkers)} workers, ${num(freeTechs)} site engineers`)}
        ${row('Crews on site now', num(formed))}
        ${row('Crews the people allow', num(peopleCrews), peopleCrews < gearCrews ? 'warn' : '')}
        ${row('Held by', !businessIsManaged(S, biz) ? 'no manager' : (peopleCrews < gearCrews ? 'people' : (gearCrews < peopleCrews ? 'gear' : 'neither')))}
        ${hireParts ? row(`Hire for crew ${num(peopleCrews + 1)}`, `${hireParts}, ${money(S, hireCost, country)} a month`, 'warn') : ''}`;
    })()}`;
}

/* A construction company that carries its sector only on customProfile has no enterprise object, and the equipment panel
   refuses a business with neither tech nor enterprise: it returned nothing, so the desk rendered empty and the More menu
   dropped the row. The panel is handed the sector the business does carry. */
function gearBusiness(biz) {
  if (!biz || biz.enterprise || biz.tech) return biz;
  if (!isConstructionCompany(biz)) return biz;
  return { ...biz, enterprise: { ...(biz.enterprise || {}), sector: 'construction', office: siteBase(biz).level } };
}

/* ---- more: the deep desks, one screen each */

/* A company that is ready says what stops it opening, or opens it; a trading company with no stock says so and orders. The words are the engine's own
   (companyOpenBlocker), not a second copy. */
function companyStateHtml(biz) {
  const t = biz && biz.enterprise;
  if (!t || biz.catalog) return '';
  const blocker = companyOpenBlocker(biz);
  if (blocker) return `<div class="bd-alert">Cannot open yet: ${esc(blocker)}</div>`;
  if (t.stage === 'ready') return `<button class="bd-cta" data-action="company-action" data-biz="${esc(biz.id)}" data-kind="open" data-value="">Open for business</button>`;
  if (companyOutOfStock(biz)) return `<div class="bd-alert">Out of stock</div><button class="bd-cta" data-action="company-action" data-biz="${esc(biz.id)}" data-kind="order" data-value="full">Order stock</button>`;
  return '';
}
/* A marketing screen is the marketing. The actions live in the operations marketing section (radio, local paper, flyers),
   each already carrying its price and the revenue it brings next month; the brand number is one row, not a paragraph.
   The breakout conditions the growth section writes as bullets become rows, one per condition, so the screen is figures
   and controls with nothing to read. */
function unwrapDetails(html) {
  return String(html || '')
    .replace(/<details\b[^>]*>/g, '<section class="bd-flat">')
    /* A summary reads "Marketing, spend on a channel now": the title survives, the muted explanation and the comma
       that joined it do not, so no heading ends in a dangling comma. */
    .replace(/<summary>([\s\S]*?)<\/summary>/g, (m, inner) => `<div class="bd-flat-head">${String(inner).replace(/<span class="muted">[\s\S]*?<\/span>/g, '').replace(/[\s,·]+$/, '')}</div>`)
    .replace(/<\/details>/g, '</section>');
}
function brandConditionsHtml(html) {
  if (!html || typeof DOMParser === 'undefined') return '';
  const doc = new DOMParser().parseFromString(`<div id="bd-brand-root">${html}</div>`, 'text/html');
  const root = doc.getElementById('bd-brand-root');
  if (!root) return '';
  const out = [];
  for (const el of Array.from(root.querySelectorAll('div, li'))) {
    if (el.querySelector('div, li, button, input, select, details')) continue;
    const t = (el.textContent || '').trim();
    if (!/^[·✓•]\s/.test(t)) continue;
    const met = t.startsWith('✓');
    const body = t.replace(/^[·✓•]\s*/, '');
    const m = body.match(/^(.*?)\s*\(needs\s*(.+?)\)\s*$/);
    /* "1 profitable months in a row" is wrong at one: the count is one, the noun is singular. */
    const label = (m ? m[1] : body).replace(/\s+$/, '').replace(/\b1\s+((?:[A-Za-z]+\s+)*?)([A-Za-z]+?)s\b/g, (mm, pre, w) => `1 ${pre}${w}`);
    /* A CONDITION HE CLEARS IS NOT A NEED. The source marks a cleared line with a tick and still writes its threshold in
       brackets, so "✓ Team skill 70" printed "needs 60" beside it and "62% repeat customers" printed "needs 65%". A met
       line says met; only a line he has not met prints what it still needs. */
    out.push(row(`${met ? '✓ ' : ''}${label}`, met ? 'met' : (m ? `needs ${esc(m[2])}` : 'not yet')));
  }
  return out.join('');
}
function brandDeskHtml(S, biz) {
  const country = biz.country || S.country;
  const brand = Number(biz.brandValue);
  const value = Number.isFinite(brand) ? brand : 1000;
  const growth = renderBrandHtml(S, biz);
  return [
    row('Brand value', 'about ' + aboutMoney(value, country)),
    unwrapDetails(renderMarketingSectionHtml(S, biz)),
    brandConditionsHtml(growth) ? sectionHead('Breaking out') + brandConditionsHtml(growth) : ''
  ].join('');
}
/* THE HIRING DESK'S NAME, in one place: the More menu prints it, and an empty branch roster's way out prints it. */
const HIRING_DESK_LABEL = 'Hiring and shifts';

function moreHtml(S, biz, area) {
  const back = `<button class="bd-back" data-action="biz-tab" data-area="more">‹ More</button>`;
  const wrap = (title, html) => `<div class="bd-deep">${back}${sectionHead(title)}<div class="bd-legacy">${stripProse(html) || '<div class="bd-empty">Nothing here for this business</div>'}</div></div>`;
  const base = biz;
  const deskHtml = (id) => {
    /* v560 - ONLY A BUILDER GETS THE SITE DESK. renderSiteTabHtml creates the construction records it needs, so handing
       it a shop would both mount a builder's screen on a roastery and write records a roastery should not have. The
       sector test is the same one the Real Estate tab uses to find his companies. */
    if (id === 'more-site') return isConstructionCompany(base) ? renderSiteTabHtml(S, base) : '';
    if (id === 'more-operating') return [renderOperating(S, base, 'operations'), catalogDoorHtml(S, base), renderInputs(S, base, 'operations'), renderLots(S, base, 'operations')].join('');
    if (id === 'more-team') return renderStaffListHtml(S, base, S.uiState?.bizEmployee);
    if (id === 'more-manager') return renderManagerSectionHtml(S, base);
    if (id === 'more-premises') return renderBusinessPremisesSection(S, base) + renderBranchesHtml(S, base);
    if (id === 'more-brand') return brandDeskHtml(S, base) + renderCustomers(S, base, 'growth');
    if (id === 'more-loans') return renderBusinessLoanSection(S, base) + renderExitsHtml(S, base);
    /* Each row is a name, a price and what it does for how long. The effect and the lock reason are the model's own words
       at 12px, which the prose filter was deleting: a decision with a price and no effect is half a card. */
    if (id === 'more-decisions') return markContent(renderDecisionsHtml(S, base), el => /font-size:\s*12px/.test(String(el.getAttribute('style') || '')));
    if (id === 'more-contracts') return renderContracts(S, base, 'products');
    if (id === 'more-lots') return renderLots(S, base, 'operations');
    if (id === 'more-risk') return renderCompliance(S, base, 'money');
    if (id === 'more-rivals') return renderCompetition(S, base, 'growth');
    if (id === 'more-customers') return renderCustomers(S, base, 'growth');
    /* The panel prices every buy and lease off the company's own operating base (a month's wage for its country), which
       is the fourth argument. Without it the quote multiplies an undefined base and every tier prints 0 EGP. */
    if (id === 'more-equipment') {
      const b0 = operatingBase(S, base);
      /* The panel's headline measures the gear the staff lines need and calls it what the crews need, which on his builder
         reads 12% while two of his four crew slots can already go out. The figure stays, the label says what it counts. */
      const panel = String(renderEquipment(S, gearBusiness(base), 'money', b0) || '').replace(/Gear covers (\d+)% of what the crews need/g, 'Gear covers $1% of what the staff lines need');
      return siteGearHtml(S, base, b0) + panel;
    }
    if (id === 'more-succession') return renderOwnership(S, biz);
    return '';
  };
  const isConstructionCompany = (b) => !!b && (b.enterprise?.sector === 'construction' || /construction|real_estate|realestate/i.test(String(b.typeId || '')));
  const DESKS = [
    /* v560 - THE SITE DESK. renderSiteTabHtml was written and never mounted anywhere, so a builder's own sites, the
       money on them, the tenders, the crews and the gear had no screen at all: a suspended build stopped in silence.
       It is the first desk on a construction company and it renders nothing for every other business, so the menu
       drops it there. */
    ['more-site', 'Site', 'plots, sites, crews, tenders'],
    ['more-operating', 'Operating', 'suppliers, stock, quality, production'],
    ['more-team', HIRING_DESK_LABEL, 'search, interview, train, promote'],
    ['more-manager', 'Manager', 'who runs it, on what wage'],
    ['more-premises', 'Premises', 'rent, move, repair'],
    ['more-brand', 'Brand and marketing', 'spend, reach, customers'],
    ['more-loans', 'Loans and exits', 'borrow, sell, close'],
    ['more-decisions', 'Company decisions', 'the calls only you can make'],
    ['more-contracts', 'Contracts', 'customer orders waiting'],
    /* Weak24-B: the cut competition/compliance desks had exit renders
       (Weak19-A) but no menu row ever reached them: more-risk and
       more-rivals were deskHtml branches DESKS never listed, so a save
       with a live policy kept paying its modelled premium with the
       close button on no screen. Each row renders only while that
       state is live (the renders return '' otherwise), so the desks
       stay cut for everyone else and the exit is reachable. */
    ['more-risk', 'Risk record book', 'modelled policy, close it here'],
    ['more-rivals', 'Rivals tracked', 'modelled pressure, stop it here'],
    ['more-succession', 'Ownership', 'will, heir, registered owner']
  ];
  if (area === 'more') {
    /* One row per desk this business actually has. A desk that renders nothing is not offered, so no row opens onto
       "Nothing here for this business": a plain shop has no operating log, lots, contracts, insurance, rivals or gear,
       and a company does. */
    const rows = DESKS.filter(([id]) => String(deskHtml(id) || '').trim().length > 0);
    return `<div class="bd-menu">${rows.map(([id, label, sub]) => `<button class="bd-menu-row" data-action="biz-tab" data-area="${id}"><span>${esc(label)}<small>${esc(sub)}</small></span><i>›</i></button>`).join('')}</div>`;
  }
  const found = DESKS.find(([id]) => id === area);
  if (!found) return moreHtml(S, biz, 'more');
  /* v560 - ONE HEADING PER DESK. The Manager panel draws its own "Manager" heading, so the desk wrapper was printing a
     second one above it: two MANAGER lines stacked on the same screen. */
  return wrap(area === 'more-manager' ? '' : found[1], deskHtml(area));
}

function renderOwnership(S, biz) {
  const owner = biz.registeredOwnerId ? S.people?.[biz.registeredOwnerId]?.fullName : null;
  /* v223 T8 - THE MENU PROMISED "will, heir" AND THE SCREEN HAD NEITHER. One row, read from the function the death settlement
     uses (resolveBusinessHeir): the named heir, a company trust, or "Not named" (the business is then sold into the estate). */
  const { heir } = resolveBusinessHeir(S, biz);
  const heirValue = biz.trustPlan ? 'Company trust' : heir ? esc(heir.fullName || heir.firstName) : 'Not named';
  /* THE NAME IS HIS TO SET. The launch named the business from his surname and nothing could change it afterwards, so a
     name he did not want stayed on the portfolio, the branch list, the journal and every screen that reads biz.name. The
     field writes biz.name and nothing else: his papers keep the surname the launch gave them. */
  /* v617 - THE ROW READS THE NAME. Its value was the input itself, so the row printed no name at all and the only thing in
     it was a Rename button. The name prints, and the field under it is the control. */
  const nameRow = row('Name', esc(biz.name || '')) +
    `<div class="bd-person"><span><input type="text" id="biz-name-${esc(biz.id)}" value="${esc(biz.name || '')}" maxlength="48" aria-label="Business name" class="bd-name-input"></span><span></span><button class="bd-mini" data-action="biz-rename" data-biz="${esc(biz.id)}">Rename</button></div>`;
  return `${nameRow}
    ${row('Registered owner', owner ? esc(owner) : 'You')}
    ${owner ? `<div class="bd-person"><span>Registered in ${esc(owner)}'s name while your status did not allow you to hold it. Once your residency is valid, it can move into your name.</span><span></span><button class="bd-mini" data-action="biz-regularise" data-biz="${esc(biz.id)}">Move registration to me</button></div>` : ''}
    ${row('Heir', heirValue)}
    ${row('Founded', `${monthShort(biz.foundedMonth || 1)} ${biz.foundedYear || S.year}`)}
    ${row('Capital in', money(S, capitalIn(S, biz), biz.country || S.country))}`;
}

/* ---------------------------------------------------------------- 3. a branch */
function renderBranchArea(S, branch, area) {
  const { net, hasPL } = monthOf(S, branch);
  const country = branch.country || S.country;
  const staff = (branch.staff || []).length;
  const pl = branch.lastPL || null;
  if (area === 'money' && hasPL) {
    /* THE ROWS ADD UP TO THE HEADER. A branch's month carries tax the same way its parent's does; leaving it out made the
       ledger stop short of the figure on the card (Manchester: profit +49,522, tax 13,403, kept +36,119). */
    /* v607 - THE KEPT ROW PRINTS ONLY WHEN IT DIFFERS FROM PROFIT, the rule the parent's money tab now follows: a branch's
       month with no tax had Profit and Kept as the same figure twice in one column. */
    const bProfit = Number(pl.profit != null ? pl.profit : net.net) || 0;
    const bKept = Number(net.net) || 0;
    return `${row('Takings', money(S, net.revenue, country), 'strong')}${businessCostLines(pl).map(l => row(l.label, cost(S, l.amount, country))).join('')}${row('Profit', signed(S, bProfit, country), 'total')}${Number(net.tax) ? row('Tax', cost(S, net.tax, country)) : ''}${Math.round(bKept) !== Math.round(bProfit) ? row('Kept', signed(S, bKept, country), 'total') : ''}${monthsListHtml(S, branch, country)}`;
  }
  /* TWO FIGURES, EACH IN ITS OWN WORDS. The payroll desk printed "Payroll + benefits 1,251 EGP/mo" and this tab printed
     "Wages, last month 1,880 EGP", which read as one number changing its mind. They are two different months: 1,251 is the
     roster standing today, 1,880 is what the month charged when someone who has since left was still on it. Both print,
     and each says which it is. */
  /* THE BRANCH SELLS ITS OWN GOODS. Its Products tab printed the overview; the branch carries its own lastPL, so the
     products desk renders from that month, the same desk the parent shop gets. */
  if (area === 'products') return productsHtml(S, branch, pl);
  /* v674 - THE TWO BILLS ON A BRANCH SAY WHY THEY DIFFER. This tab prints the roster's full-time bill beside what the month
     charged, and a part-time branch charges the 18/40 share, so the pair reads as a disagreement with nothing joining them.
     The sentence is payrollHoursNote, the same function the parent shop's overview prints, and it prints only where the
     factor is below 1. */
  if (area === 'team') return `${(() => { const pt = partTimeOwnerHoursLine(S, branch); return pt ? `<div class="bd-note">${esc(pt)}</div>` : ''; })()}${row('People', num(staff))}${row('Wage bill a month', money(S, (branch.staff || []).reduce((n, e) => n + (Number(e.wageLocal) || 0), 0) + Math.round(benefitsCost(branch) || 0), country))}${row('Wages charged last month', money(S, (Number(pl?.wages) || 0) + (Number(pl?.manager) || 0), country))}${(() => {
    const n = payrollHoursNote(S, branch);
    const rosterWages = (branch.staff || []).reduce((x, e) => x + (Number(e.wageLocal) || 0), 0);
    const chargedWages = pl && pl.staffWages != null ? Math.round(Number(pl.staffWages) || 0) : null;
    return n && chargedWages != null && Math.round(rosterWages) !== chargedWages ? `<div class="bd-note">${esc(n)}</div>` : '';
  })()}${(branch.staff || []).length
      ? (branch.staff || []).map(e => branchStaffRowHtml(S, branch, e, country)).join('')
      /* v715 - AN EMPTY BRANCH ROSTER SAYS SO AND OFFERS THE WAY OUT. Three zeros and then the tab ended, which reads as finished
         rather than empty. The sentence is the hiring desk's own (NO_STAFF_LINE, one owner for both screens) and the control
         opens that desk, so the player does not have to go and find More. */
      : `<div class="bd-empty">${esc(NO_STAFF_LINE)}</div><button class="bd-link" data-action="biz-tab" data-area="more-team">${esc(HIRING_DESK_LABEL)}</button>`}`;
  if (area === 'places') {
    /* v611 - THE BRANCH'S DOOR IS ITS OWN MONTH'S TOO, read the same way the parent shop's is. */
    const branchChain = (pl && pl.chain) || currentChainFor(S, branch, { year: S.year });
    const door = branch.premises && branchChain
      ? { footfallDay: Math.round(Number(branchChain.footfallDay) || 0), visitsDay: Math.round(Number(branchChain.visitsDay) || 0), itemsMonth: Math.round(Number(branchChain.wantedUnits) || Number(branchChain.unitsMonth) || 0) }
      : null;
    return `${row('Where', `${esc(branch.city || '')}${branch.premises?.district ? ` · ${esc(branch.premises.district)}` : ''}`)}${row('Rent a month', money(S, branchRentNow(branch, pl), country))}${premisesAreaM2(branch) ? row('Floor area', `${num(premisesAreaM2(branch))} m²`) : ''}${premisesFrontageM(branch) ? row('Width on the street', `${premisesFrontageM(branch)} m`) : ''}${door ? row('Passers-by', `${num(door.footfallDay)} a day`) + row('Buyers', `${num(door.visitsDay)} a day`) + row('Items they buy', `${num(door.itemsMonth)} items a month`) : `<div class="bd-note">No place yet on record for this business.</div>`}${blockSectionHtml(S, branch)}${regularsSectionHtml(S, branch)}`;
  }
  if (area === 'growth') return branchGrowthHtml(S, branch);
  /* v618 - A BRANCH CAN BE CLOSED. The desk offered the loan, a trade-sale offer and the franchise check and no way to shut
     the branch at all, so a branch he no longer wanted could only be sold. The engine has closed a business since v2.17
     (closeBusiness, wrapped by closeBranch): it sells the fittings for salvage, pays the branch's unpaid bills out of it and
     lets the roster go with severance, and the parent business is untouched. The control is two taps and names what it does
     before it does it; the money it returns is the settlement's own message, not a figure this screen invents. */
  if (area === 'more-loans') return `${moreHtml(S, branch, area)}${closeBranchControlHtml(S, branch)}`;
  if (area.startsWith('more')) return moreHtml(S, branch, area);
  const units = Array.isArray(pl?.items) ? pl.items.reduce((n, i) => n + (Number(i.units) || 0), 0) : 0;
  return `<div class="bd-tiles">
      ${tile(settledTense(S, pl, hasPL).word, hasPL ? signed(S, net.net, country) : '—', hasPL ? (net.net < 0 ? 'neg' : 'pos') : '')}
      ${tile('Takings', hasPL ? money(S, net.revenue, country) : '—')}
      ${tile('People', num(staff))}
      ${tile('Rent', money(S, branchRentNow(branch, pl), country))}
    </div>
    ${shelfMonthStory(S, branch, pl, country).html}
    ${payrollMonthStory(S, branch, pl, country).html}
    ${unmanagedStoryHtml(S, branch)}
    ${units ? row(`Sold ${settledTense(S, pl, hasPL).word.toLowerCase()}`, num(units)) : ''}
    ${shelfMonthRow(S, pl, country)}
    ${String(pl?.chain?.limit || '') === 'staff' ? `<div class="bd-note">The team set the month: the roles this shop sells with are not all filled.</div>` : ''}
    ${barsHtml(S, branch)}
    ${branch.parentBusinessId ? `<button class="bd-cta" data-action="biz-open" data-biz="${esc(branch.parentBusinessId)}">Open the parent business</button>` : ''}`;
}

/* v714 - A BRANCH'S PEOPLE CAN BE ANSWERED. The branch Team tab printed a name, a role and a wage and nothing else, so a
   person on a branch roster who asked for a pay review, time off or a course had no answer anywhere on the screen that
   shows him, while the parent shop's row carried all of it. The same controls, wired to the same handlers
   (biz-staff-request, biz-ops-dayoff, biz-train), so an ask on a branch is answered where it is read. The request answers
   print only for a request that exists: a "Decline request" button on a person who has asked for nothing is a control that
   lies about the state it names. The day off and the course are the row's own standing controls and always print. */
function branchStaffRowHtml(S, branch, emp, country) {
  const bizId = esc(String(branch && branch.id || ''));
  const staffId = esc(String(emp && emp.id || ''));
  const kind = emp && emp.request ? String(emp.request.kind || '') : '';
  const wants = kind === 'raise' ? ' · wants a pay review' : kind === 'rest' ? ' · wants time off' : kind === 'training' ? ' · wants training' : '';
  /* v794 - THE SHOP PAYS FOR ITS OWN TRAINING, IN ITS OWN MONEY. The course is priced in the shop's currency and taken from the
     shop's own money, so the button quotes the shop's currency on a card that is in the shop's currency, and a shop that cannot
     afford it says so on the button instead of reaching into the player's wallet. */
  const bookCur = businessBookCurrency(S, branch);
  const trainCost = Math.max(0, Math.round(trainingCostFor(emp)));
  const trainAfford = shopOwnMoney(branch) >= trainCost;
  const skillNow = Math.round(Number(emp && emp.skill) || 0);
  const skillNext = Math.min(95, skillNow + TRAIN_SKILL_GAIN);
  const acts = [
    kind === 'raise' ? `<button class="btn btn-sm" data-action="biz-staff-request" data-biz="${bizId}" data-staff="${staffId}" data-accept="yes">Raise 10%</button>` : '',
    `<button class="btn btn-sm" data-action="biz-ops-dayoff" data-biz="${bizId}" data-staff="${staffId}">Give the day off · morale +8</button>`,
    `<button class="btn btn-sm" data-action="biz-train" data-biz="${bizId}" data-staff="${staffId}" ${trainAfford ? '' : 'disabled'} title="Training course: +${TRAIN_SKILL_GAIN} skill, costs ${money(S, trainCost, bookCur)}${trainAfford ? " from the shop's own money" : ', which the shop cannot pay'}">Train · ${money(S, trainCost, bookCur)}${trainAfford ? '' : ' · the shop cannot pay'}</button>`,
    kind ? `<button class="btn btn-sm" data-action="biz-staff-request" data-biz="${bizId}" data-staff="${staffId}" data-accept="no">Decline request</button>` : ''
  ].filter(Boolean).join('');
  /* v794 - THE NOTE STATES THE CONSEQUENCE, NOT THE BUTTON TO PRESS. What the course costs, who pays it, and what the person gets. */
  const trainNote = kind === 'training' ? `<div class="bd-note">The course costs ${money(S, trainCost, bookCur)} from the shop's own money and takes ${esc(emp.name)} from skill ${skillNow} to ${skillNext}.</div>` : '';
  return `<div class="bd-person"><span><strong>${esc(emp.name)}</strong><small>${esc(emp.role || 'staff')}${esc(wants)}</small></span><span class="bd-person-pay">${money(S, emp.wageLocal, country)}</span><div class="bd-person-acts">${acts}${trainNote}</div></div>`;
}

function closeBranchControlHtml(S, branch) {
  const pending = !!(S.career && S.career._closeBranchConfirm === branch.id);
  const staff = (branch.staff || []).length;
  if (!pending) {
    return `${sectionHead('Close this branch')}
      <div class="bd-note">Closing sells the fittings and pays the branch's unpaid bills from that. Everyone on its team is let go with leaving pay. The main business is untouched.</div>
      ${row('People on the team', num(staff))}
      <button class="bd-cta is-ghost" data-action="biz-branch-close" data-biz="${esc(branch.id)}">Close ${esc(businessLineLabel(branch))}</button>`;
  }
  return `${sectionHead('Close this branch')}
    <div class="bd-confirm">
      <div class="bd-confirm-head">Close ${esc(businessLineLabel(branch))}?</div>
      ${row('People on the team', num(staff), '', 'each paid leaving pay under the country\'s law')}
      <div class="bd-confirm-acts">
        <button class="bd-cta" data-action="biz-branch-close-confirm" data-biz="${esc(branch.id)}">Close it</button>
        <button class="bd-cta is-ghost" data-action="biz-branch-close-cancel">Keep it open</button>
      </div>
    </div>`;
}

/* v676: a business in another country with nobody running it says so. It is run from where he lives. */
/* v676: the demand-ramp note the old losing banner carried (v221 decision, dropped when the desk was rebuilt in v554): a young trading
   company that is losing money is told that early losses are normal, and that payroll and rent still come out of its cash. */
export function rampNoteHtml(biz, rw) {
  if (!(rw && rw.losing) || !(biz && biz.enterprise && biz.enterprise.stage==='trading' && (Number(biz.enterprise.reach)||0)<1.2)) return '';
  return '<div class="bd-note">Still building customers. A new business takes a year or two to fill up, so early losses are normal; wages and rent still come out of company cash.</div>';
}

function runFromNoteHtml(S, biz) {
  if (!biz || !biz.country || biz.country === S.country || biz.manager || rosterManager(biz)) return '';
  const crew = Array.isArray(biz.staff) ? biz.staff.length : 0;
  return `<div class="bd-note">You run this business from ${esc(S.city || 'home')}. It is in ${esc(countryNameInSentence(biz.country) || biz.country)} and has ${crew > 0 ? 'nobody managing it' : 'nobody in it'}.</div>`;
}

export function renderBranchScreen(S, parent, branch, area = 'overview') {
  const { net, hasPL } = monthOf(S, branch);
  const country = branch.country || S.country;
  const pl = branch.lastPL || null;
  /* A branch whose parent record is gone (sold, or an old save's leftover id) still opens: the back button goes to the
     portfolio instead of naming a business that is not there. */
  const backTo = parent && parent.id
    ? `<button class="bd-back" data-action="biz-open" data-biz="${esc(parent.id)}">‹ ${esc(parent.name)}</button>`
    : `<button class="bd-back" data-action="biz-desk" data-desk="owned">‹ Businesses</button>`;
  return `<div class="bd">
    <div class="bd-head">
      ${backTo}
      <h2>${esc(businessLineLabel(branch))}</h2>
      <p class="bd-meta">${esc([branch.city || '', branchKindWord(branch), 'Branch'].filter(Boolean).join(' · '))}</p>
    </div>
    <div class="bd-hero ${hasPL ? (net.net < 0 ? 'is-bad' : 'is-good') : ''}"><div><span>${hasPL && pl ? `${settledTense(S, pl, hasPL).word}, ${esc(monthName(pl.year, pl.month))}` : 'No month settled yet'}</span><strong>${hasPL ? signed(S, net.net, country) : '—'}</strong></div></div>
    ${blockedRoleParts(branch).length ? `<button class="bd-alert" data-action="biz-tab" data-area="team">${esc(capFirst(blockedRoleParts(branch).join(', and ')))}</button>` : ''}
    ${runFromNoteHtml(S, branch)}
    ${tabsHtml(branch, area)}
    <section class="bd-screen">${renderBranchArea(S, branch, area)}</section>
  </div>`;
}

/* ---------------------------------------------------------------- 4. start: two doors */
/* BOTH DOORS, EVERY SECTOR. A shop you run is a venture with a menu, stock and item prices that trades from its first
   month. A company you build is a staged company: it costs more, prepares for months and sells nothing until it opens.
   They are different things to buy, so they are two lists with two names, never two rows that both read "Cafe".
   The measured difference is the reason the plain door matters: over a year they earn about the same (41,067 against
   40,748) but the plain one trades from month one while the staged one spends 10,800 and four months before it sells. */
const isCompanyVenture = bp => String(bp && bp.id || '').startsWith('enterprise_') || (bp && bp.id) === 'tech_founder';

/* ONE OPENING COST. What he is charged is what the launch spends, so the figure is read off the launch itself: the same
   launchSmallBusiness the Open button calls, run on a copy of the save, and the new business's capitalInvested read back.
   The venture row's capital is only the cash check behind a lock and it leaves the fitting-out money out, which is how the
   same business came to print 119,490 on Start and 174,353 on its own screen. One function, one figure, everywhere. */
/* v676cq - THE PROJECTION IS READ, NOT JUST ITS TOTAL. A company is charged its first month's rent the moment it is created,
   and this projection already makes one, so the rent and the unit it is for are read off the same business the total comes from
   instead of being asked of a district quote a company never has. The screen can then say what the month of rent is and put it
   in what opening costs, which is what the engine charges. */
/* v836 - ONE DRY RUN, THE PRESS'S OWN. The card used to price the bill on one dry run (the launch, on a copy of the save) and
   the month on another (launchPreviewMonth's own build of the same shop), so the two agreed only while the engine happened to
   build both the same way. The moment the launch's opening shelf changed, the card's month and the shop's first month were two
   different shops. There is one dry run now: the button's own call, with the button's own options, settled once. The bill, the
   first month and the stock all come off that one shop, so the number he is charged is the number he was shown. */
const _launchDryRunCache = new Map();
function launchDryRun(S, bp, extra = {}) {
  /* The same dry run is asked by the Start row, the card headline, the district row for the street
     already picked, waysFor and the way row - up to five identical presses for one shop on one screen.
     Keyed on the whole state plus every option the press reads (see memoisedPricing), so a changed
     month, district, unit, mode, manager or seed is a different question and prices again. */
  if (!isStablePricingState(S)) ensureExtendedState(S);
  const asked = {
    mode: extra.mode || null, runBy: extra.runBy || null, district: extra.district || null,
    unitId: extra.unitId || null, unitLabel: extra.unitLabel || null,
    unitRent: extra.unitRent ?? null, unitCondition: extra.unitCondition ?? null,
    manager: extra.manager || null, stockMonthUnits: extra.stockMonthUnits ?? null,
    steady: extra.steady !== false
  };
  return memoisedPricing(_launchDryRunCache, [S, bp, asked], () => launchDryRunUncached(S, bp, extra));
}
function launchDryRunUncached(S, bp, extra = {}) {
  /* a quote is a price, not a wallet test: whether he can pay it is the launch lock, printed beside the figure */
  /* the transform the 'drycopy-v1' pricing label names: change one, change the other */
  const freshCopy = () => {
    const c = cloneForPreview(S) || JSON.parse(JSON.stringify(S));
    c.career = c.career || {};
    c.career.businesses = [];
    c.career.business = null;
    c.career.employed = false;
    c.career.job = null;
    c.money = c.money || {};
    c.money.cash = 1e12;
    /* v860 - A QUOTE IS NOT A MONTH THAT HAPPENED. The dry run settles a real month on this copy, and the settle draws the
       month's random events: a robbery lands in the quote at 4 per cent and charges 5 per cent of the takings, so the same
       shop priced from two different streets could print "Robbery loss" on one card and not the other, with a different total
       and a different set of lines. The copy is marked a quote, and a quote settles with the random events held out. */
    c.quoteMode = true;
    return c;
  };
  let pressPlan = null;
  const pressOpts = (stockMonthUnits) => {
    const o = { mode: extra.mode || 'full_time', runBy: extra.runBy === 'manager' ? 'manager' : 'self' };
    if (extra.district) o.district = extra.district;
    if (extra.unitId) o.unitId = extra.unitId;
    if (extra.unitLabel) o.unitLabel = extra.unitLabel;
    if (Number(extra.unitRent) > 0) { o.unitRent = Number(extra.unitRent); o.rentUpfrontLocal = Number(extra.unitRent); }
    if (Number(extra.unitCondition) > 0) o.unitCondition = Number(extra.unitCondition);
    if (extra.manager) o.manager = extra.manager;
    if (Number(stockMonthUnits) > 0) o.stockMonthUnits = Math.round(Number(stockMonthUnits));
    if (pressPlan) o.__stockPlan = pressPlan;
    return o;
  };
  const stepMonth = (st) => { if (st.month === 12) { st.month = 1; st.year = (st.year || 2000) + 1; } else st.month = (st.month || 1) + 1; };
  /* Weak8-C: the shelf plan the last press actually bought, read off
     its own return (v857) instead of re-asking for it beside the press. */
  let boughtPlan = null;
  const press = (copy, stockMonthUnits) => withDerivedPricingState(S, copy, 'drycopy-v1', () => {
    const made = launchSmallBusiness(copy, bp.id, 'Preview', pressOpts(stockMonthUnits)) || createBusiness(copy, bp.id, 'Preview', pressOpts(stockMonthUnits));
    if (!made || made.ok === false) return null;
    boughtPlan = (made.__stockPlan && made.__stockPlan.ok) ? made.__stockPlan : null;
    return (copy.career.businesses || []).slice(-1)[0] || null;
  });
  /* Weak8-C: THE PROBE AND THE PLAN PRESS, ONLY WHERE THEY CAN MOVE
     THE SHELF. This dry run used to press three times before the
     press itself for every one of the 65 Start rows: a serve probe
     (a press plus a settled month) to measure monthUnits, then a
     __dryRun press to turn that into pressPlan, then the press
     carrying the plan. Two of the three presses cannot change the
     shelf the final press buys:
     - a trade with no catalogue items has no stock plan at any
       unitsPerMonth (openingStockPlan answers not-ok from the
       catalogue alone), so pressPlan was always null and
       monthUnits reached only that same not-ok fallback;
     - a footfall catalogue trade's press measures its own shelf
       inside createBusiness (needsServeSizedStock: the same
       __dryRun build, the same runner month, the same chain serve
       figure, the same openingStockPlan cover) whenever no plan is
       handed to it - which is also exactly what the real button's
       press does, since the button carries stockMonthUnits but
       never a plan. Handing the quote press a plan measured beside
       it and letting the button's press measure its own were two
       builds of one shelf that agreed; now the quote press is the
       button's press, same options, and the plan it reports is
       the plan that press bought (boughtPlan above).
     The probe and plan press stay for the catalogue trades that
     are not footfall trades (gym, software studio), whose press
     does not measure and whose fallback shelf the measured
     monthUnits genuinely sizes. What changes, named: monthUnits
     is 0 (not a serve-probe figure) where the probe no longer
     runs and the caller named none, so the card button's
     data-stock-month carries 0 there; the button's press
     measures or falls back exactly as the quote press did, so
     quote = charge is unchanged. Measured Egypt 2026 fixture:
     probe+plan were ~230 ms of the ~0.9 s first Start render. */
  const planPossible = (() => { try { return !!(openingStockPlan(S, bp.id, { unitsPerMonth: 0 }) || {}).ok; } catch (_) { return true; } })();
  const pressMeasuresOwnShelf = planPossible && FOOTFALL_TRADES.has(String(bp.id)) && settlesFromCatalog(bp.id)
    && typeof globalThis.__wlMonthRunner === 'function';
  const probeSizesShelf = planPossible && !pressMeasuresOwnShelf;
  /* WHAT THE SHOP CAN SERVE, with nothing in the way. The shelf is taken out of the question on a throwaway copy and the month
     is settled, so the figure is the door or the counter, whichever binds. The press sizes its opening shelf from this figure
     and the button carries it, so the stock on the card is the stock the shop opens with. */
  let monthUnits = Number(extra.stockMonthUnits) > 0 ? Math.round(Number(extra.stockMonthUnits)) : 0;
  if (!(monthUnits > 0) && probeSizesShelf) {
    const probeCopy = freshCopy();
    const pb = press(probeCopy, 0);
    if (pb) {
      pb.rngLock = 1;
      const probe = JSON.parse(JSON.stringify(pb));
      probe.shelf = {}; for (const id of Object.keys(pb.shelf || {})) probe.shelf[id] = 1000000;
      probe.shelfSeeded = true; probe.rngLock = 1;
      const sampleState = JSON.parse(JSON.stringify(probeCopy));
      sampleState.career.businesses = [pb];
      stepMonth(sampleState);
      const open = computeBusinessMonthFull(sampleState, probe, { skipVarianceLines: true });
      monthUnits = (open && Array.isArray(open.items) ? open.items : []).reduce((a, x) => a + (Number(x.units) || 0), 0);
    }
  }
  /* ONE LAUNCH, ONE SHELF, AND IT IS THE ONE THE BUTTON BUYS. This dry run settled the shop three times - a serve probe, a
     steady-month projection and the first month - and sized stock in four places, each from its own input: measured 2026 Cairo,
     bakery on Nasr City, 4,454 units (the serve probe's press), 5,674 (the steady projection), 5,218 (the card's own figure
     below) and 4,996 (the shelf a real launch measures on the shop it builds). Only the last is the shelf the shop opens with,
     and the first and third were sized and never used. The plan is asked of the press's own path once now - non-preview, so on
     the unit, the crew and the trade cost the press builds, on a throwaway copy - and handed to every press in this dry run, so
     the figure the card reports and the shelf the button buys are one object. The steady month keeps its own projection plan and
     is still labelled as a projection. */
  if (monthUnits > 0 && probeSizesShelf) {
    try {
      const pCopy = freshCopy();
      const dry = withDerivedPricingState(S, pCopy, 'drycopy-v1', () => createBusiness(pCopy, bp.id, '', { ...pressOpts(monthUnits), __dryRun: true }));
      pressPlan = (dry && dry.__stockPlan && dry.__stockPlan.ok) ? dry.__stockPlan : null;
    } catch (_) {
      /* v879 - A FAILED STOCK PLAN REFUSES THE QUOTE. This left pressPlan null and let the press size its own shelf, so the card
         printed a month built on a shelf the button would not buy - two shelves again, one of them invented. A quote that cannot
         carry the plan it says it carries prints no month instead. */
      return null;
    }
  }
  /* THE PRESS ITSELF, on a fresh copy, carrying that same shelf */
  const copy = freshCopy();
  const ledMark = ledgerMarker(copy);
  const biz = press(copy, monthUnits);
  if (!biz) return null;
  const prem = biz.premises || {};
  const staff = biz.staff || [];
  /* THE BILL IS THE LEDGER'S OWN ENTRIES, newest first from the marker, so nothing on the card is added up a second time */
  const parts = ledgerSince(copy, ledMark)
    .map(e => ({ label: String((e && (e.label || e.reason)) || ''), amount: Math.abs(Math.round(Number(e && e.delta) || 0)) }))
    .filter(x => x.amount > 0 && x.label);
  const ledgerCost = parts.reduce((n, x) => n + x.amount, 0);
  const stockPart = parts.filter(x => /opening stock/i.test(x.label)).reduce((n, x) => n + x.amount, 0);
  /* THE MONTH IT SETTLES INTO, on the shelf a trading shop would have, not the stock it opened with. The opening shelf is 1.5
     months of what the shop can serve at the OPENING repeat rate, so settling the steady month on it leaves the month shelf-bound
     and a big shop reads worse for ever after than in month one, which is not a projection of anything. The shop is restocked
     here the way its own standing order restocks it: to a normal month of what it can serve once it has settled. This is a
     projection and the card labels it as one; it is never the figure the press charges. */
  let steady = null;
  if (extra.steady !== false) {
    /* v870 - THE CARD'S STEADY MONTH IS THE QUOTE'S STEADY MONTH. This block was the only build of the projection: two month
       steps, the standing-order shelf, then forecastSteadyMonth. The district rows and the forecast quote built their own on the
       shop as created and landed on a different number for the same shop (42,508 against 52,214 in Egypt on the v668 fixture).
       The recipe is steadyMonthForLaunch now, and both readers call it, so there is nothing left to disagree. */
    /* Two builds by ruling, written here so it is not rediscovered as a fault: the first month above is
       measured with the real shelf, this steady month leaves the shelf out and is built on a press copy
       with no measured shelf, so it stays the forecast v668 pins.
       Weak7-B: the second press was the same press. It ran on a fresh
       copy with pressOpts(0) - which by then carries the same
       __stockPlan the press above carried, the plan being set before
       either - so the only difference in its options was the missing
       stockMonthUnits, and that figure reaches only the stock plan
       choice the carried plan already overrides. The shop it built,
       its shelf, its crew and the copy's dice were the press's own,
       rebuilt to be read by steadyMonthForLaunch, which clones the
       state before it touches anything. The steady month is read off
       the press itself now - the fallback this line always had - and
       the forecast is the same figure. */
    steady = steadyMonthForLaunch(copy, biz);
  }
  /* THE FIRST MONTH, settled the way the game settles it: the next month, on the shop the press just built, with the world's
     own revenue multiplier. This is the figure the card prints as the first month and the figure the press charges for. */
  stepMonth(copy);
  /* v843 - ONE SHOP PRICES THE SAME TWICE. The priced month ran on the clone's own rngState, which is the save's live dice: every
     render of the card drew again, so the same shop at the same turn and the same district quoted takings 943,594, then
     1,435,972, then 1,178,267, and a shelf shortfall to match, while the bill stayed put because the bill is the ledger's own
     entries. The serve probe above and businessEngine.js:2208 already settle their months on a locked rng with the variance off;
     the figure the player reads did not. The state is now seeded from what the shop is (his seed, the trade, the district, the
     unit and the way he will run it), so it is the same number every time he opens the card, and it is not the save's dice. */
  copy.rngState = hashSeed(`${copy.seed}|launch-preview|${bp.id}|${extra.district || ''}|${extra.unitId || ''}|${extra.mode || 'full_time'}|${extra.runBy || 'self'}`);
  biz.rngLock = 1;
  const pl = computeBusinessMonthFull(copy, biz, { worldRevenueMult: worldEventEffects(copy, copy.country).businessRevenue, varianceOff: true });
  return {
    pl, steady, monthUnits, biz, stockPlan: pressPlan || boughtPlan || openingStockPlan(S, bp.id, { unitsPerMonth: monthUnits }),
    /* cost keeps the meaning the Start row reads: the business's own capital plus the first stock it buys */
    cost: Math.round(Number(biz.capitalInvested) || 0) + stockPart,
    ledgerCost, parts,
    rent: Math.round(Number(prem.monthlyRentLocal) || 0),
    unitLabel: String(prem.label || ''),
    staff: staff.length,
    wages: staff.reduce((a, e) => a + Math.round(Number(e.wageLocal) || 0), 0)
  };
}

/* ONE BILL, ONE MONTH, ONE DRY RUN PER WAY. Every way he can run it is quoted by the press's own call with that way's own
   options, so each row's price is what its button takes and each row's figure is the month that button settles. The first
   way that prices is still the one the headline speaks for; every way keeps its own figure. */
function openingProjection(S, bp, unitsPerMonth = 0, extra = {}) {
  const attempts = (extra.mode && extra.runBy)
    ? [{ mode: extra.mode, runBy: extra.runBy }]
    : [{ mode: 'full_time', runBy: 'self' }, { mode: 'part_time', runBy: 'self' }, { mode: 'full_time', runBy: 'manager' }];
  const byWay = {};
  let first = null;
  for (const a of attempts) {
    const ex = { ...extra, mode: a.mode, runBy: a.runBy, stockMonthUnits: Number(unitsPerMonth) > 0 ? Number(unitsPerMonth) : 0 };
    if (a.runBy === 'manager' && !ex.manager) {
      /* The shortlist is drawn off a copy: managerShortlist takes rng draws from the state it is handed, and drawing them
         from his own save made every screen render move the game's own dice. */
      const ev = evaluateBusinessLaunchLight(S, bp);
      const clone = cloneForPreview(S);
      if (!clone) continue;
      const list = managerShortlist(clone, { country: S.country, monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, staff: [], mode: 'full_time', manager: null, typeId: bp.id });
      const pick = list && list[0];
      if (!pick) continue;
      ex.manager = { name: pick.name, skill: pick.skill, wage: pick.wage, loyalty: pick.loyalty, personId: pick.personId || null };
    }
    const d = launchDryRun(S, bp, ex);
    if (!d) continue;
    byWay[a.mode + ':' + a.runBy] = d;
    if (!first) first = d;
  }
  if (first) return { ...first, byWay };
  return { cost: Math.round(Number(evaluateBusinessLaunchLight(S, bp).capitalLocal) || 0), ledgerCost: 0, parts: [], byWay, rent: 0, unitLabel: '', staff: 0, wages: 0, pl: null, steady: null, monthUnits: 0, biz: null };
}
function openingCost(S, bp, unitsPerMonth = 0) { return openingProjection(S, bp, unitsPerMonth).cost; }

/* ONE BILL, ONE MONTH, ONE FUNCTION, BOTH SURFACES. v841 - the claim this comment has always made was false in two ways on the
   start list, and it is true now. The row priced the bill with openingProjection's .cost, which is the capital plus the opening
   stock and leaves out the first month's rent and the onboarding the press charges, so eight of nine rows quoted less than the
   press takes (the cafe read 620,938 and took 697,188); and it priced the month with projectMonth's THIRD month under the words
   "a month" (the cafe read 37,526 where the first month is 9,917). Both surfaces now read one dry run per row: the same
   launchWayFor the card's headline uses, the projection's ledger total (the card's "To open") and its first month (the card's
   "First month"). Nothing on a row is a second estimate.
   The row carries one month, not two. The settled month the row could have printed came from the dry run's own .steady, while
   the card's "Steady month" is launchPreviewMonth's preview.steady - two calls, and on the retail shop the dry run had no
   steady month at all where the card printed one. A row that quotes a month the card does not have is the same fault in
   miniature, so the settled month stays on the card, where it is explained, and the row prints the month he pays. */
const RUN_WAYS = [['full_time', 'self'], ['part_time', 'self'], ['full_time', 'manager']];

export function waysFor(S, bp, extra = {}) {
  return RUN_WAYS.map(([mode, runBy]) => {
    const proj = openingProjection(S, bp, 0, { ...extra, mode, runBy, steady: false });
    const pl = proj && proj.pl;
    return { mode, runBy, m: pl ? {
      revenue: Math.round(Number(pl.revenue) || 0), costs: Math.round(Number(pl.costs) || 0),
      tax: Math.round(Number(pl.tax) || 0), net: Math.round(Number(pl.net) || 0),
      wages: Math.round(Number(pl.wages) || 0), rent: Math.round(Number(pl.rent) || 0),
      manager: Math.round(Number(pl.manager) || 0), staff: proj.biz && Array.isArray(proj.biz.staff) ? proj.biz.staff.length : 0
    } : null };
  });
}

/* THE WAY THE CARD OPENS A LAUNCH, in one place: his own hours if his week has them, then part-time, then a manager he has
   picked. The card's headline and the start row both read it, so the figure on the list is the figure on the card it opens. */
function launchWayFor(ev, mgrFirst) {
  if (ev.selfRunFullTimeOk) return { mode: 'full_time', runBy: 'self' };
  if (ev.selfRunPartTimeOk) return { mode: 'part_time', runBy: 'self' };
  return mgrFirst
    ? { mode: 'full_time', runBy: 'manager', manager: { name: mgrFirst.name, skill: mgrFirst.skill, wage: mgrFirst.wage, loyalty: mgrFirst.loyalty, personId: mgrFirst.personId } }
    : { mode: 'part_time', runBy: 'self' };
}

/* THE ROW'S OWN DRY RUN. One press, on a throwaway copy, with the way the card would open it: the bill is the ledger's total,
   which is what the press takes, and the months are the ones that press settles. A company is priced the same way but prints
   no month, because a staged company sells nothing until it is fitted out and opened. */
/* THE DOOR THE CARD WILL PRICE, resolved once so the row and the card price the same one. The card has always chosen a
   default district (the first rented unit's district in this city, businessEngine.js v581) and priced that street; the row
   priced the venture with no district at all. The figures agreed while both months ran on the save's live dice; v843 seeds
   the priced month from the district and the unit, so the two stopped agreeing (E-commerce store: row -84,883 against the
   card's -86,916). One resolver, both surfaces. */
/* v864 - NO STREET PICKED IS A STREET, AND IT IS ONE THE CARD LISTS. The default used to be the district of the first rented
   unit the catalogue hands back, and those units carry no district on the launch list, so the default came back empty: the
   quote then priced the catalogue's own default unit (45,765 for the cafe's 45 m2 shop, 321,500 for the retail floor, both
   dearer than every street the card lists) while the month settled on the street that unit stands in. Measured Cairo cafe:
   the unplaced card printed Takings 191,640 and Rent 45,765, and no street it lists charges 45,765. The default is now the
   first street the card itself lists, read off the same table the rows come from, so the unplaced card is one street's rent,
   one street's trade and one street's visits, and the card names the street. */
function defaultLaunchDistrict(S, typeId) {
  /* v868 - one resolver, in the systems layer: the quote, the unit and the card all read defaultLaunchStreet, so this is a
     thin alias and no surface can resolve a different default street from another. */
  try { const st = defaultLaunchStreet(S, typeId, S.city); if (st) return String(st); } catch (_e) { /* fall through */ }
  try {
    const units = (listCommercialPremises(S, S.city, S.country, S.country, { typeId, city: S.city, country: S.country }) || [])
      .filter(u => u.kind === 'rented' && u.district);
    if (units[0]) return String(units[0].district);
  } catch (_e) { /* no district on record: the card falls back to the unit it opens in */ }
  return null;
}
function launchDoorFor(S, bp, pickedDistrict, pickedUnitId = null) {
  const company = isCompanyVenture(bp);
  const defaultDistrict = (!pickedDistrict && !company) ? defaultLaunchDistrict(S, bp.id) : null;
  const district = pickedDistrict || defaultDistrict;
  /* v883 - NO UNIT, NO MONTH ON THE CARD TOO: a trade no rung of its own ladder can hold has no quote (launchDistrictQuote
     answers null), and the card must say so rather than read a quote that is not there. */
  /* v888 - THE UNIT HE PICKED PRICES THE CARD. The pick is a unit id on the picked street; launchDistrictQuote resolves it
     there and falls back to launchUnitFor's own choice when nothing is picked, so this line is the same card it was. */
  const quote = company ? { ok: false, rows: [] } : (launchDistrictQuote(S, bp.id, district, S.city, null, pickedUnitId) || { ok: false, rows: [] });
  const usable = !company && (quote.ok || quote.usable);
  return { district, quote, usable };
}
/* Weak7-B: THE ROW'S DOOR IS THE CARD'S DOOR, WITHOUT THE STREET
   LIST. The row prices its dry run on the door the card opens, but it
   prints no street list, so it resolves that door through
   launchDoorUnitFor - the same street, unit and rent the full quote
   resolves - instead of pricing every street's first month to throw
   the list away. The card keeps launchDoorFor and the full quote. */
function launchDoorForRow(S, bp, pickedDistrict, pickedUnitId = null) {
  const company = isCompanyVenture(bp);
  const defaultDistrict = (!pickedDistrict && !company) ? defaultLaunchDistrict(S, bp.id) : null;
  const district = pickedDistrict || defaultDistrict;
  const quote = company ? { usable: false } : (launchDoorUnitFor(S, bp.id, district, S.city, pickedUnitId) || { usable: false });
  const usable = !company && !!quote.usable;
  return { district, quote, usable };
}

/* Weak6-E UI sweep, measured on an employed married owner in Egypt
   2025: the Start list's first render took ~52 s pricing all 65 rows,
   and the second still took ~11 s, because the launch caches under
   each row are bounded and evict one another across 65 ventures, so
   every re-render (a search keystroke, a sector chip) re-priced most
   rows. The row's own answer is small and a pure function of the
   state, the venture, the launch evaluation and the three picks the
   row reads, so it is memoised whole, keyed the same way every other
   pricing question here is (see memoisedPricing): a changed month,
   district, unit or manager is a different key and prices again, and
   the figures returned are the dry run's own, cloned in and out. */
const _startRowFactsCache = new Map();
export function startRowFacts(S, bp, ev, uiState = null) {
  const picks = {
    district: (uiState && uiState[`bizLaunchDistrict_${bp.id}`]) || null,
    unit: (uiState && uiState[`bizLaunchUnit_${bp.id}`]) || null,
    mgr: (uiState && uiState[`bizLaunchMgr_${bp.id}`]) || null
  };
  return memoisedPricing(_startRowFactsCache, [S, bp, ev, picks], () => startRowFactsUncached(S, bp, ev, uiState));
}
function startRowFactsUncached(S, bp, ev, uiState = null) {
  const door = launchDoorForRow(S, bp, uiState && uiState[`bizLaunchDistrict_${bp.id}`], uiState && uiState[`bizLaunchUnit_${bp.id}`]);
  /* Integration playtest: when his week has room for neither self-run way, the card opens manager-run
     with the first manager it would pick. The row must price that same way, not fall back to part-time. */
  const mgrFirst = (!ev.selfRunFullTimeOk && !ev.selfRunPartTimeOk && !isCompanyVenture(bp))
    ? ((uiState && uiState[`bizLaunchMgr_${bp.id}`]) || launchManagers(S, ev, bp)[0] || null) : null;
  const way = launchWayFor(ev, mgrFirst);
  /* Weak8-C: THE ROW SETTLES THE STEADY MONTH ONLY WHERE IT PRINTS
     IT. The list reads steady for one thing - the "loses money as
     it opens" note - and prints that note only on an unlocked shop
     row (renderStartScreenStable). A locked row prints its lock
     reason instead of a month and a company row prints no month
     at all, yet every row was paying steadyMonthForLaunch (a
     state clone, a serve-probe month and a forecast month) for a
     figure thrown away: ~230 ms of the Egypt first render across
     65 rows, of which the note can appear on ~20. The card still
     asks for the steady month in full when he opens it, through
     its own dry run; a locked or company row's facts.steady is
     null now, which is the only change and nothing printed
     moves. */
  const rowPrintsSteady = !isCompanyVenture(bp) && !!ev.ok;
  const proj = openingProjection(S, bp, 0, door.usable
    ? { district: door.district, unitId: door.quote.unitId, unitLabel: door.quote.unit && door.quote.unit.label, unitRent: door.quote.rent, unitCondition: 90, ...way, steady: rowPrintsSteady }
    : { ...way, steady: rowPrintsSteady });
  const cost = Number(proj && proj.ledgerCost) > 0 ? Math.round(Number(proj.ledgerCost)) : Math.round(Number(proj && proj.cost) || 0);
  return { cost, first: (proj && proj.pl) || null, steady: (proj && proj.steady) || null, way };
}

/* The row's whole answer, evaluation and facts together, memoised as
   one question: caching the facts alone still left the second render
   at ~9 s, because evaluateBusinessLaunch's own bounded cache had
   evicted most ventures by the time the list was drawn again. */
const _startRowAnswerCache = new Map();
function startRowAnswer(S, bp, uiState) {
  const picks = {
    district: (uiState && uiState[`bizLaunchDistrict_${bp.id}`]) || null,
    unit: (uiState && uiState[`bizLaunchUnit_${bp.id}`]) || null,
    mgr: (uiState && uiState[`bizLaunchMgr_${bp.id}`]) || null
  };
  return memoisedPricing(_startRowAnswerCache, [S, bp, picks], () => {
    /* Weak7-B: the row reads the locks, the hours verdict and
       rev/capital off the evaluation - none of which the card's month
       quotes move - so the list asks the light evaluation and leaves
       the two press-built months to the card he opens. */
    const ev = evaluateBusinessLaunchLight(S, bp);
    return { ev, facts: startRowFacts(S, bp, ev, uiState) };
  });
}

export function renderStartScreen(S, ventures, uiState) {
  /* Weak7-B: the list prices 65 rows against one save it does not
     write to; declare it stable so the pricing memo fingerprints it
     once for the render instead of once per question. */
  return withStablePricingState(S, () => renderStartScreenStable(S, ventures, uiState));
}
function renderStartScreenStable(S, ventures, uiState) {
  const country = S.country;
  const answerOf = new Map();
  const answer = (bp) => {
    if (!answerOf.has(bp.id)) answerOf.set(bp.id, startRowAnswer(S, bp, uiState));
    return answerOf.get(bp.id);
  };
  const row = (bp) => {
    const { ev, facts } = answer(bp);
    const company = isCompanyVenture(bp);
    const { cost, first, steady, way } = facts;
    /* v841 - THE ROW SAYS WHEN IT IS NOT PRICED THE WAY HE WOULD ASSUME. A shop he runs himself full time is the ordinary case
       and needs no word. When his own week has no room for it the same shop is priced part-time or under a manager, which is a
       different bill and a different crew, so the row says which in one word rather than letting two saves disagree in silence. */
    const wayWord = way && way.runBy === 'manager' ? 'manager-run' : (way && way.mode === 'part_time' ? 'part-time' : '');
    const locked = !ev.ok;
    /* THE ROW SAYS WHICH MONTH IT IS. It used to print projectMonth's third month under the words "a month", so one number stood
       in for the month he pays and the month it settles into. It prints the first month, which is the card's "First month" row
       and the month the press charges, and the month it settles into beside it when the two differ. */
    /* A ROW HE CANNOT OPEN SAYS WHY, NOT WHAT IT WOULD HAVE MADE. The lock is the fact that stops him, and a month figure on a
       shop he cannot afford is a hypothetical dressed as a plan. The row prices the lock first; the month prints only where the
       press would really run.
       v841 - THE REASON GETS ITS OWN LINE. The lock is the engine's sentence and it is long, and it sat in the money column
       with white-space:nowrap, so on every shop he could not afford it ran backwards across the shop's own name. The row now
       wraps: the figure stays in the money column, the reason prints under both, full width. The words are the engine's. */
    const why = (locked && ev.locks && ev.locks.length) ? esc(String(ev.locks[0])) : '';
    const monthLine = first ? `${signed(S, first.net, country)} first month` : 'no month priced';
    return `<button class="bd-start${locked ? ' is-locked' : ''}" data-action="biz-plan" data-type="${esc(bp.id)}">
      <span class="bd-start-name">${esc(bp.label)}<small>${esc(`${sectorLabel(bp)}${company ? ' · company' : ''}`)}</small>${company ? '<small class="bd-start-note">Sells nothing until it is fitted out and opened</small>' : ''}${(!company && !locked && steady && Number(steady.net) < 0) ? '<small class="bd-start-note">Loses money as it opens. Its month stays negative at this size.</small>' : ''}</span>
      <span class="bd-start-fig">
        <strong>${money(S, cost, country)}</strong>
        ${(company || locked) ? '' : `<small>${monthLine}${wayWord ? ` · ${wayWord}` : ''}</small>`}
      </span>
      ${why ? `<span class="bd-start-why">${why}</span>` : ''}
    </button>`;
  };
  const shops = (ventures || []).filter(b => !isCompanyVenture(b));
  const companies = (ventures || []).filter(isCompanyVenture);
  /* Batch19: the start list is a menu first — two closed sections, tap
     opens the rows. A search or a sector pick opens them, so what he
     asked for is never hidden inside a closed section. */
  const searching = !!(uiState && (String(uiState.bizQuery || '').trim() || (uiState.bizSector && uiState.bizSector !== 'all')));
  /* Batch39 audit: the fold head carries the cheapest way in, priced
     the same way its row prices it, instead of Tap to open. */
  const fold = (panel, title, rows) => {
    if (!rows.length) return '';
    const costs = rows.map(bp => answer(bp).facts.cost);
    const priced = costs.filter(c => c > 0);
    const from = priced.length ? `from ${money(S, Math.min(...priced), country)}` : 'tap to open';
    /* Batch49 audit: a sector pick or a search opened the section and
       printed every row flat — Services 27 shops and 7 companies
       (479 visible words), a search for "a" 753. Ten rows stay in
       sight; the rest fold under one More head with their count and
       cheapest cost, every row and price still on the page. */
    const more = rows.length >= 12 ? rows.slice(10) : [];
    const moreCosts = costs.slice(10).filter(c => c > 0);
    const moreFrom = moreCosts.length ? `from ${money(S, Math.min(...moreCosts), country)} · tap to open` : 'tap to open';
    const moreWord = panel.includes('companies') ? 'More companies' : 'More shops';
    const list = more.length
      ? rows.slice(0, 10).map(row).join('')
        + `<details class="tap-section" data-panel="${panel}-more"><summary><span>${moreWord} (${more.length})</span><span class="muted">${esc(moreFrom)}</span></summary><div class="bd-start-list">${more.map(row).join('')}</div></details>`
      : rows.map(row).join('');
    return `<details class="tap-section" data-panel="${panel}"${searching ? ' open' : ''}><summary><span>${esc(title)} · ${rows.length}</span><span class="muted">${esc(from)}</span></summary><div class="bd-start-list">${list}</div></details>`;
  };
  return `<div class="bd">
    ${fold('biz-start-shops', 'A shop you run', shops)}
    ${fold('biz-start-companies', 'A company you build', companies)}
    ${(!shops.length && !companies.length) ? '<div class="bd-empty">No businesses match. Clear the search to see every business.</div>' : ''}
  </div>`;
}

function sectorLabel(bp) {
  /* THE TRADE THE CARD IS OFFERING, IN ITS OWN WORD. The illustration map's sector read Health for a clothing label and
     Services for a car rental, a produce exporter, a haulage firm and a logistics company. These five read the
     blueprint's own trade instead; every other card keeps the map's word. */
  const words = { fashion_atelier: 'Fashion', car_rental_fleet: 'Transport', cold_logistics: 'Transport', agro_export: 'Produce', logistics: 'Logistics' };
  const own = words[String(bp?.typeId || bp?.id || '')];
  if (own) return own;
  const s = String(businessSector(bp) || '').toLowerCase();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Business';
}
function businessKindLabel(bp) {
  if (String(bp?.id || '') === 'tech_founder') return 'Software studio';
  if (businessKindOf(bp) === BUSINESS_VOCABULARY.company) return 'Company';
  return 'Small business';
}

/* A BRANCH IS ITS BRANCH KIND, NOT THE SIZE OF THE UNIT IT RENTS. The header printed the premises label, so the roastery's
   Alexandria branch read SMALL SHOP: the size of the shop it rents, not the thing it is. */
function branchKindWord(biz) {
  const words = { shop: 'Second shop', kiosk: 'Kiosk', franchise_outlet: 'Franchise outlet', warehouse: 'Warehouse' };
  return words[String(biz?.branchType || '')] || 'Branch';
}

/* ---------------------------------------------------------------- 6. the launch screen */
/* THE MANAGER WAY NEEDS A MANAGER, AND THE SHORTLIST IS DRAWN ON A COPY. managerShortlist takes rng draws from the state it
   is handed, so asking it about his own save would move the game's dice every time the screen was drawn. */
/* v808 - WHAT THE CARD SAYS WHEN NOTHING CAN BE OPENED. No figure, because there is no launch to read one from, and a number
   nobody can press is the same class as a button that refuses silently. The sentence names the facts that are true, so the
   player knows what would change the answer. */
export function launchBlockerSentence({ hoursFree = 0, selfFullTimeOk = true, selfPartTimeOk = true, hasManager = true, hardText = '', shortText = '' } = {}) {
  /* v871 - THE REASON PLAYING LONGER CANNOT FIX GOES FIRST, AND STANDS ALONE. A fresh Egypt life was told "No way to open this
     today: 26,448 EGP more than he has" when the fact that stopped him was being 18: no amount of trading opens a company he is
     too young to register, so the card sent him to earn money for the wrong reason. Money is named only when money is the only
     thing in the way. */
  if (hardText) return `No way to open this today: ${hardText}`;
  const why = [];
  if (!selfFullTimeOk && !selfPartTimeOk) why.push(`${hoursFree} h free a week`);
  if (!hasManager) why.push('no manager to run it');
  if (shortText) why.push(`${shortText} more than he has`);
  return why.length ? `No way to open this today: ${why.join(', ')}.` : 'No way to open this today.';
}
function launchManagers(S, ev, bp) {
  try {
    const clone = cloneForPreview(S);
    if (!clone) return [];
    return (managerShortlist(clone, { country: clone.country, monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, staff: [], mode: 'full_time', manager: null, typeId: bp?.id }) || []).slice(0, 3);
  } catch (_) { return []; }
}

export function renderLaunchScreen(S, bp, uiState) {
  /* Weak7-B: the card prices one launch against the same unchanging
     save - evaluation, street list, dry runs - so it declares the
     save stable for the render, as the Start list does. */
  return withStablePricingState(S, () => renderLaunchScreenStable(S, bp, uiState));
}
function renderLaunchScreenStable(S, bp, uiState) {
  const country = S.country;
  const ev = evaluateBusinessLaunch(S, bp);
  const company = isCompanyVenture(bp);
  /* v572 - THE FIRST STOCK IS ON THE BILL BEFORE HE COMMITS. A shop opens with a shelf bought out of the launch money; the
     card says how much and how many units, and "To open" is the capital plus the stock, so the figure he agrees to is the
     figure he pays. */
  /* v572 - WHERE IT TRADES IS PART OF WHAT HE IS AGREEING TO. A shop launched with no district has no door, so the card
     projected a loss until he paid to move it. The district he picks here prices the door from the same table the lease card
     and the move preview read, the unit he would take sets the rent, and the roles the venture needs set the payroll. */
  /* NO DISTRICT PICKED IS STILL A DISTRICT. Open with none picked makes the engine rent its default unit (the first rented
     unit of the venture in this city, businessEngine.js v581) and the shop trades in that unit's district. The card prices
     that district, so the card and the shop it opens are one shop. */
  const pickedDistrict = (uiState && uiState[`bizLaunchDistrict_${bp.id}`]) || null;
  /* v888 - THE SIZE HE PICKED. Stored by main.js on the same uiState the street pick lives on, and cleared there when he
     changes street, so a unit from one street can never be priced on another. */
  const pickedUnit = (uiState && uiState[`bizLaunchUnit_${bp.id}`]) || null;
  const door = launchDoorFor(S, bp, pickedDistrict, pickedUnit);
  const launchDistrict = door.district;
  const districtQuote = door.quote;
  /* v573 - THE CARD ASKS THE SETTLE, TWICE. The month at the top is the month the engine settles for the shop as he opens
     it; each district row is the same settle with the counter hired to serve that district's own door, and it says how many
     people that takes. No arithmetic is copied onto this screen. */
  /* THE HEADLINE IS A WAY HE CAN ACTUALLY RUN IT. A figure at the top for a way the engine will refuse is a lie with a
     button next to it: with 16 free hours the self-run ways are not open to him, so the top of the card is the manager way
     and the rows below say why the others are not available instead of quoting a month he cannot have. */
  const mgrPicked = (uiState && uiState[`bizLaunchMgr_${bp.id}`]) || null;
  const mgrFirst = !company ? (mgrPicked || (launchManagers(S, ev, bp)[0] || null)) : null;
  const headlineWay = launchWayFor(ev, mgrFirst);
  /* v866 - THE MONTH SAYS WHICH WAY IT IS PRICED. The table is priced for whichever way prices first - full-time with him
     running it whenever his week has room, part-time when it does not, a manager's month when neither - and the way was
     printed only in the row labels below the table. A reader who stopped at the table could not tell which way he was looking
     at, and comparing two modes by accident is the mistake this card exists to prevent. The heading carries the way in the
     same words the rows use, and the note above the rows opens with it. */
  const monthWayWords = headlineWay.runBy === 'manager' ? 'manager-run' : (headlineWay.mode === 'part_time' ? 'part-time' : 'full-time');
  const monthWayPhrase = headlineWay.runBy === 'manager' ? 'manager-run' : `${monthWayWords} with you running it`;
  /* the heading carries the way in the words the rows use, and says who runs it where a person does */
  const monthHeadingWay = headlineWay.runBy === 'manager' ? 'manager-run' : `${monthWayWords}, you run it`;
  /* A COUNTRY WITH NO DISTRICT TABLE STILL OPENS IN A UNIT: the quote has the unit, its rent and the payroll (ok is false only because there are no district rows), so the card prices the shop the press opens instead of falling back to a second estimate. */
  const quoteUsable = door.usable;
  /* v836 - ONE DRY RUN FOR THE BILL AND THE MONTH. The press's own call, with the button's own options, settled once: the bill,
     the first month and the stock all come off the same shop, so the card cannot quote a month the press does not charge. */
  const openProj = openingProjection(S, bp, 0, quoteUsable
    ? { district: launchDistrict, unitId: districtQuote.unitId, unitLabel: districtQuote.unit && districtQuote.unit.label, unitRent: districtQuote.rent, unitCondition: 90, ...headlineWay }
    : { ...headlineWay });
  const preview = openProj && openProj.pl ? openProj : null;
  /* v799 - THE HEADLINE IS THE LAUNCH'S OWN TOTAL. It used to be capital plus openingStockPlan's default quantity plus the
     district quote's rent and payroll, three calculations of a bill the launch already writes, and the stock line behind it
     was the default shelf rather than the shelf that launch buys. The projection's dry run writes the charges to its own
     ledger, so the total and its parts come from there and nothing is added up a second time on the card. */
  const openCost = Number(openProj.ledgerCost) > 0 ? openProj.ledgerCost : openProj.cost;
  /* v857 - the card's figure is the plan the dry run bought, not a second one sized from the same number beside it */
  const stockPlan = (preview && preview.plan && preview.plan.ok)
    ? preview.plan
    : openingStockPlan(S, bp.id, { unitsPerMonth: (preview && preview.monthUnits) || (districtQuote.ok && districtQuote.rota ? districtQuote.rota.unitsMonth : 0) });
  const stockCostUi = stockPlan.ok ? Math.round(Number(stockPlan.cost) || 0) : 0;
  /* openingCost already carries the stock (it reads the same plan), so this is the one figure he pays */
  /* v676cq - A COMPANY PAYS A MONTH OF RENT WHEN IT IS CREATED, and this screen used to leave it out of what opening costs
     because the rent only came from a district quote a company never has. It is the projection's own premises rent now, the
     figure the engine charges, so "To open" is what the press costs. A company's wages are charged in the month it trades, not
     at the press, so they are named and not added. */
  const firstRent = quoteUsable ? Math.round(Number(districtQuote.rent) || 0) : (company ? openProj.rent : 0);
  const firstStaff = quoteUsable ? Math.round(Number(districtQuote.payroll) || 0) : 0;
  /* the ledger total already carries the first month's rent and the onboarding wages, so they are named and not added again */
  const openTotal = openCost;
  /* v808 - the facts that stop every way, in the order they stop him: his own hours, a manager, then the money. */
  const openKnown = Number(openProj.ledgerCost) > 0 && Array.isArray(openProj.parts) && openProj.parts.length > 0;
  const openShort = Math.max(0, Math.round((Number(ev.capitalLocal) || 0) - (Number(S.money.cash) || 0)));
  /* v871 - WHAT STOPS HIM, ONCE, IN THE ORDER IT STOPS HIM. The card said the money twice, in the banner and again in the
     footer, and it led with the money even where the money was not the thing in the way. A lock that playing longer cannot fix
     (his age, his residency, a licence) leads; the money is named only when it is the only thing in the way; and the footer
     prints only the locks the banner has not already spoken for. */
  const moneyLockRe = /^Needs [\s\S]*startup capital/i;
  const cardLocks = (ev.locks || []).filter(l => !/ degree\.$/.test(String(l)));
  const hardLock = cardLocks.find(l => !moneyLockRe.test(String(l))) || '';
  const moneyLock = cardLocks.find(l => moneyLockRe.test(String(l))) || '';
  const openBlocker = launchBlockerSentence({
    hoursFree: ev.ownerHoursFree, selfFullTimeOk: ev.selfRunFullTimeOk, selfPartTimeOk: ev.selfRunPartTimeOk,
    hasManager: !!mgrFirst, hardText: hardLock,
    shortText: (!hardLock && openShort > 0) ? money(S, openShort, country) : ''
  });
  /* v572 - the districts this venture can open in, each priced at the door it would rent, so he picks the place and the
     month he is agreeing to on the same card. */
  const staffed = !company && districtQuote.ok
    ? districtQuote.rows.map(r => ({ district: r.district, visits: r.visits, takings: r.takings, run: launchStaffedMonth(S, bp.id, r.district, { mode: headlineWay.mode, unitId: pickedUnit || undefined }), open: launchPreviewMonth(S, bp.id, r.district, { ...headlineWay, steady: false, unitId: pickedUnit || undefined }) }))
    : [];
  /* EVERY ROW IS THE MONTH PRESSING OPEN THERE GIVES: the same settle as the headline after picking that district. The
     counter hired for the whole door is a second, labelled figure, because it is a different shop (more people, more wages). */
  const districtRows = staffed.map(r => {
    const op = r.open && r.open.pl;
    const net = op ? Math.round(op.net) : null;
    const openHeads = r.open && r.open.biz ? (r.open.biz.staff || []).length : 0;
    const pl = r.run && r.run.pl;
    /* v848 - THE ROW QUOTES THE CREW THE PRESS HIRES, AND THE BIGGER ROTA ONLY WHEN IT EARNS MORE. The row printed a second
       figure, "full rota of N", on every street where the door's counter took more people than the launch hires, without
       asking whether that rota earned anything for its wages. Measured on the launch card, Egypt Cairo 2026, full-time, all
       four streets and all five shop trades: the full rota nets LESS than the crew the press actually hires in every one of the
       twenty cells - cafe Nasr City 57,173 as it opens against -122,556 with the full rota of ten, restaurant 108,521 against
       62,297 with twelve, retail 28,138 against 24,443 with three, bakery -12,716 against -123,115 with twelve, salon -2,685
       against -120,415 with twelve. The bigger rota is also a shop he cannot open: the launch hires its own opening rota, so the
       line offered a worse month under the words "full rota", and on a bakery or a salon it turned a small loss into a large
       one beside a figure he could have had. The line now prints only when the bigger rota's own month beats the one the press
       gives him, which is the only case where it is a choice he can make and the only case where it is worth reading. */
    const fullNet = pl ? Math.round(pl.net) : null;
    const full = fullNet !== null && r.run && r.run.staffed > openHeads && (net === null || fullNet > net)
      ? `<small>full work schedule of ${r.run.staffed}: ${signed(S, fullNet, country)}, wage bill ${money(S, Math.round(pl.wages), country)}</small>` : '';
    /* v848 - THE ROW NAMES THE CREW ITS FIGURE IS. The headline is the month the press settles on that street, and the press
       hires its opening rota there; the row said the figure but never who it pays. The month table names the payroll, and a
       player comparing four streets had four nets and no way to see that two of them are the same two people. It is read off
       the same dry run the figure comes from (r.open.biz.staff), so the headcount and the wages are the ones the button hires. */
    const openStaff = (r.open && r.open.biz && Array.isArray(r.open.biz.staff)) ? r.open.biz.staff : [];
    const openWages = openStaff.reduce((a, e) => a + Math.round(Number(e.wageLocal) || 0), 0);
    const crew = openStaff.length > 0
      ? `<small>${openStaff.length} on the wage bill, ${money(S, openWages, country)} in wages</small>` : '';
    /* v859 - ONE ROW FORMAT ON EVERY CARD, AND IT PRINTS THE RENT. v858 stacked the row only where both right-hand lines were
       present, which fixed the retail card's clipped visits but left every other card on the old two-column squeeze. Every
       street row now reads the same way: street and figure on the first line, the rent that street's month is charged on the
       second, the visits on the third, the crew and the full-rota line under them at full width. The rent is read off the same
       dry run as the net (op.rent, that month's own rent line), so the figure beside the net is the rent the net is priced
       with, and never the one rent the city-wide quote repeats on every row. */
    const streetRent = op ? Math.round(Number(op.rent) || 0) : Math.round(Number(r.open && r.open.quote && r.open.quote.rent) || 0);
    return `<button class="bd-biz is-street${r.district === launchDistrict ? ' is-picked' : ''}" data-action="biz-launch-district" data-type="${esc(bp.id)}" data-district="${esc(r.district)}">
      <span class="bd-biz-name">${esc(r.district)}</span>
      <span class="bd-biz-fig"><strong class="${net === null ? '' : (net < 0 ? 'neg' : 'pos')}">${net === null ? '—' : signed(S, net, country)}</strong><small>first month</small></span>
      ${streetRent > 0 ? `<span class="bd-biz-rent"><span class="bd-biz-rent-k">Rent</span> <strong class="bd-biz-rent-amt">${num(streetRent)}</strong> <small class="bd-biz-rent-tail">${code(country)} a month</small></span>` : ''}
      <span class="bd-biz-meta">${num(r.visits)} visits a day</span>
      ${(crew || full) ? `<span class="bd-biz-extra">${crew}${full}</span>` : ''}
    </button>`;
  }).join('');
  /* v799 - THE PARTS UNDER THE HEADLINE COME FROM THE SAME LEDGER AS THE HEADLINE. These notes used to price the bill again
     from the district quote and the default stock plan, so the card could print a shelf the launch does not buy and a hiring
     line that was not the onboarding it pays. The projection's dry run writes one entry per charge, so the parts are grouped
     from those entries and nothing under the headline is computed a second time. */
  const openPartsNote = (() => {
    const parts = (openProj && Array.isArray(openProj.parts)) ? openProj.parts : [];
    if (!parts.length) return '';
    const sum = re => parts.filter(x => re.test(x.label)).reduce((n, x) => n + x.amount, 0);
    const stock = sum(/opening stock/i);
    const rent = sum(/rent/i);
    const capital = sum(/startup capital/i);
    const hireRows = parts.filter(x => /onboarding|starting cost/i.test(x.label));
    const hires = hireRows.reduce((n, x) => n + x.amount, 0);
    const who = hireRows.length;
    const lines = [
      stock ? `First stock: ${money(S, stock, country)}` : '',
      hires ? `Hiring the team: ${money(S, hires, country)} for ${who} ${who === 1 ? 'person' : 'people'}. The month's Payroll below is all ${who}.` : '',
      rent ? `First month's rent: ${money(S, rent, country)} for ${esc(openProj.unitLabel || (openProj.biz && openProj.biz.premises && openProj.biz.premises.label) || 'the unit')}${Number(openProj.biz && openProj.biz.premises && openProj.biz.premises.areaM2) > 0 ? `, ${num(openProj.biz.premises.areaM2)} m2` : ''}` : '',
      capital ? `The capital it holds: ${money(S, capital, country)}` : ''
    ].filter(Boolean);
    if (!lines.length) return '';
    return `<div class="bd-note">What the press takes, the same charges the launch writes. ${lines.join(' · ')}</div>`;
  })();
  /* A staged company has no month to print: it sells nothing until it is fitted out and opened. Its screen prints what
     opening costs and says so, instead of a month of standing costs dressed as a result. */
  const priced = company ? [] : waysFor(S, bp, quoteUsable ? { district: launchDistrict, unitId: districtQuote.unitId, unitLabel: districtQuote.unit && districtQuote.unit.label, unitRent: districtQuote.rent, unitCondition: 90 } : {});
  const head = priced.find(w => w.m);
  const headMonth = head ? head.m : null;
  const ways = [
    ['full_time', 'self', `Myself, full-time · ${BUSINESS_FULL_TIME_HOURS} h/week`],
    /* v799e - THE HOURS ARE THE POINT OF THE PART-TIME ROW. His week is capped and the hours are handed to shops oldest first,
       so 18 hours is not a smaller version of 40: it is the only way he runs a second shop himself, and the 22 it leaves him
       are the benefit. The manager row costs him none of his week, which is the other half of the same fact. */
    ['part_time', 'self', `Myself, part-time · ${BUSINESS_PART_TIME_HOURS} h of your ${BUSINESS_FULL_TIME_HOURS}, ${BUSINESS_FULL_TIME_HOURS - BUSINESS_PART_TIME_HOURS} left · ${launchRowWords('part_time').partTime}`],
    ['full_time', 'manager', 'A manager runs it · uses none of your hours']
  ];
  const monthOfWay = (mode, runBy) => { const w = priced.find(x => x.mode === mode && x.runBy === runBy); return w ? w.m : null; };
  /* v573 - ONE FIGURE PER WAY, AND IT COMES FROM THE SAME ENGINE AS THE CARD. Three estimates for one shop on one screen is
     how the payroll mess started. Each way of running it is settled on its own throwaway copy, exactly as the month above. */
  const wayPreview = (mode, runBy) => {
    if (!quoteUsable || (districtQuote.ok && !launchDistrict)) return null;
    const mgr = runBy === 'manager' ? (mgrPick || (launchManagers(S, ev, bp)[0] || null)) : null;
    if (runBy === 'manager' && !mgr) return null;
    const r = launchPreviewMonth(S, bp.id, launchDistrict, {
      mode, runBy,
      manager: mgr ? { name: mgr.name, skill: mgr.skill, wage: mgr.wage, loyalty: mgr.loyalty, personId: mgr.personId } : null,
      stockMonthUnits: preview && preview.monthUnits,
      unitId: pickedUnit || undefined
    });
    return r && r.pl ? Math.round(r.pl.net) : null;
  };
  /* v8xx - WHERE THE TWO WAYS SETTLE THE SAME, THERE IS NOTHING TO CHOOSE. Part-time and full-time are two ways of spending
     his week, and on some layouts the owner's shorter week changes no figure at all: the door is not what binds, so both ways
     settle the same net. Offering that row as a button asks the player to make a choice that cannot change the outcome, which
     is a fake choice dressed as a decision. The two months are settled here through the same dry run the rows quote
     (wayPreview), and where the nets are equal the part-time row prints one plain sentence and offers no way to open it.
     Parent ruling, 11 Dec 2026. */
  const partTimeSettlesTheSame = (() => {
    if (company || !quoteUsable) return false;
    if (!(ev.selfRunFullTimeOk && ev.selfRunPartTimeOk)) return false;
    const ft = wayPreview('full_time', 'self');
    const pt = wayPreview('part_time', 'self');
    return ft !== null && pt !== null && ft === pt;
  })();
  /* WHAT HE ALREADY RUNS, ON THE SCREEN HE OPENS IT FROM. Pressing Open used to leave this screen exactly as it was, so the
     same three buttons offered a second press for a business that already existed. Every business he runs of this venture is
     listed here with its own figure and its own way in, so the press has a visible result and a second one is not blind. */
  const owned = (S.career?.businesses || []).filter(b => b && !b.dead && b.typeId === bp.id);
  /* The manager way: the picked candidate lives on uiState (main.js sets it), and the shortlist is drawn only when the
     player asks for it. */
  const mgrPick = (uiState && uiState[`bizLaunchMgr_${bp.id}`]) || null;
  const showMgr = !!(uiState && uiState[`bizRunBy_${bp.id}`] === 'manager') && !mgrPick;
  /* Every cost on this screen is a positive figure and the profit is the subtraction: the player is reading a bill, and a
     bill with minus signs in front of every line is not how he would write it. */
  /* the district's own door, priced exactly as the move preview prices it: takings less the rent and the payroll */
  /* v573 - THE MONTH, AS THE ENGINE WILL SETTLE IT, AND EVERY ROW ABOVE THE BOTTOM LINE IS IN THE BOTTOM LINE. The first
     month is the street's opening share of the door, and never more than the rota he opens with can serve; the door's own
     trade is named separately, with the month it is reached. */
  const launchNet = districtQuote.ok && districtQuote.district
    ? districtQuote.firstMonth - districtQuote.firstGoods - districtQuote.payroll - districtQuote.rent - (districtQuote.running ? districtQuote.running.total : 0)
    : 0;
  /* v676cp - WHICH MONTH IS "A MONTH". A business that has traded carries a settled month on its card, and this screen priced a
     fresh launch of the same trade beside it, so two different months both read "A month" and neither said which it was. Where a
     month has settled, this screen prints that month - the card's own record, through the same writer - and says which month it
     was; where none has, it says the figure is the month as it opens. */
  /* v676cr - THE FRAME TELLS THE TRUTH ABOUT THE STATE. This screen is opened for a business he already runs as well as for one he
     has not opened yet, and on the first it still said "To open ... paid when it opens" over a choice of districts: the plan for a
     shop that is already trading. A record that has settled a month is his running business, so the top of its screen says what it
     did last month and where it trades, and the district choices - which price a door he has not taken - are not printed. */
  const settledPL = (() => {
    const pl = bp && bp.lastPL;
    return pl && ['revenue', 'costs', 'tax', 'net'].every(k => typeof pl[k] === 'number' && Number.isFinite(pl[k])) ? pl : null;
  })();
  const pmSettled = !!settledPL;
  const runsNow = pmSettled;
  /* v888 - THE SIZE IS A CHOICE, NOT THE ENGINE'S. Until now the only thing this card let him pick was the street; the unit
     came from launchUnitFor, which for a footfall trade answers the smallest shop rung that holds the crew, and because the
     crew is area-blind that was the 250 m2 at every trade and every country. The 500 and the 750 the street rents existed in
     the data and nowhere in the game: a bigger shop was reachable only by opening a 250 and then moving into one. This is the
     picker. It lists the units THIS street rents, each with its floor, the rent it charges and the ceiling the floor could
     take, and the one in force is marked - which is launchUnitFor's own choice until he picks another, so a player who does
     not care gets exactly the shop he got before. The rent is flat per square metre (USA 22.0, Egypt 610.0 on the retail
     ladder), so the trade-off the card is showing him is real: more floor, more rent, more ceiling, the same crew unless he
     hires. */
  const unitRows = (!company && !runsNow) ? (() => {
    let list = [];
    try {
      list = (listCommercialPremises(S, S.city, S.country, S.country, { typeId: bp.id, city: S.city, country: S.country }, launchDistrict) || [])
        .filter(u => u.kind === 'rented' && Number(u.areaM2) > 0);
    } catch (_e) { list = []; }
    if (list.length < 2) return '';
    const held = String(pickedUnit || (districtQuote && districtQuote.unit && districtQuote.unit.unitId) || '');
    const rowsHtml = list.map(u => {
      let ceil = 0;
      try { ceil = Math.round(Number(shopCeilingForAreaV783(S.country, u.areaM2, bp.id)) || 0); } catch (_e) { ceil = 0; }
      const on = String(u.unitId) === held;
      return `<button class="bd-biz is-street${on ? ' is-picked' : ''}" data-action="biz-launch-unit" data-type="${esc(bp.id)}" data-unit="${esc(u.unitId)}">
      <span class="bd-biz-name">${esc(u.label || 'Unit')} \u00b7 ${num(u.areaM2)} m2</span>
      <span class="bd-biz-fig"><strong>${money(S, Math.round(Number(u.monthlyRentLocal) || 0), country)}</strong><small>rent a month</small></span>
      ${ceil > 0 ? `<span class="bd-biz-meta">this rent needs ${money(S, ceil, country)} of sales a month to be 8 per cent of sales${on ? ' \u00b7 picked' : ''}</span>` : (on ? `<span class="bd-biz-meta">picked</span>` : '')}
    </button>`;
    }).join('');
    return `${sectionHead('Which unit')}${rowsHtml}<div class="bd-note">A bigger unit means bigger rent at the same rate a square metre. The figure by each unit is the sales its rent needs to be 8 per cent of sales. That is what the lease asks, not a promise, and not what your opening crew can serve. The month below is priced on the crew you hire.</div>`;
  })() : '';
  /* v841 - DOING NOTHING IS NOT THE CHEAP CHOICE, AND THE CARD SAYS WHICH DOOR IT IS.
     With no street picked the card prices the engine's default door. On the shop catalogue that is the city's base rent,
     which is dearer than every street the card lists; on the household-goods floor it is the dearest street outright
     (321,500 for the 250 m2 neighbourhood shop, where Nasr City is 152,500). A player who picks nothing was being charged
     the dearest door in silence, and nothing on the card said which unit he was getting. The note now reads the rent the
     press actually charges (the dry run's own premises rent), prices every street the city has through launchUnitFor, the
     same writer that charges the picked street, and names the unit and its floor. */
  const districtDefaultNote = (() => {
    /* v856 - THE NOTE KEEPS SPEAKING ON A CARD THAT HAS STREETS, AND SAYS WHICH STREET IT IS MEASURED AGAINST. The sentence
       about doing nothing is the one place the card tells him the price of not choosing, and the state it describes - rows
       offered, nothing picked - is the state almost every card is in when it opens. What read wrong was the words: on a card
       carrying four streets it called the default door "the dearest street in the city" with nothing to compare against, so
       it now names the cheapest of the streets it is listing and says the default door is dearer than all of them. */
    if (company || runsNow || !launchDistrict || pickedDistrict) return '';
    /* v864 - THE UNPLACED CARD NAMES ITS STREET. The default is a real street now (defaultLaunchDistrict), so the note says
       which one and what it charges, and says the month below is that street's month. No cheapest, no dearest, no average. */
    /* v869 - THE NOTE NAMES THE UNIT ON EVERY CARD, AND ONLY PROMISES A MONTH WHEN ONE IS BELOW. It read the unit off the dry
       run's built premises, which exist only once the card has priced a month, so on a save where the shop cannot be opened
       yet it fell back to "the unit it opens in" while the quote it was already quoting knew the unit and its floor (Small
       shop, 45 m2 on a fresh Egypt save). The unit now comes from the same quote as the rent, so the sentence names it
       whether or not a month prints. The second sentence points at the month below, so it is printed only when a month is
       below it: on a card that refuses, "The month below is that street's month" pointed at nothing. */
    const prem = (openProj && openProj.biz && openProj.biz.premises) || null;
    const quoteUnit = (districtQuote && districtQuote.unit) || null;
    const rent = Math.round(Number((districtQuote && districtQuote.rent) || (openProj && openProj.rent) || (prem && prem.monthlyRentLocal) || 0));
    const unitLabel = (quoteUnit && quoteUnit.label) || (prem && prem.label) || '';
    const unitArea = Number((quoteUnit && quoteUnit.areaM2) || (prem && prem.areaM2) || 0);
    const unitWords = unitLabel ? `the ${esc(unitLabel)}${unitArea > 0 ? `, ${num(unitArea)} m2` : ''}` : '';
    if (!(rent > 0)) return `<div class="bd-note">No street picked: this shop opens on ${esc(launchDistrict)}.</div>`;
    const monthBelow = (preview && preview.pl) ? ` The month below is that street's month.` : '';
    return `<div class="bd-note">No street picked: this shop opens on ${esc(launchDistrict)}${unitWords ? `, in ${unitWords}` : ''} at ${money(S, rent, country)} a month in rent.${monthBelow}</div>`;
  })();
  const pm = settledPL || (preview && preview.pl ? preview.pl : null);
  /* v836 - THE STEADY MONTH IS A PROJECTION AND SAYS SO. It is the month the shop settles into (forecastSteadyMonth, the same
     function the district cards use), read on the shop the press just built and labelled beside the first month so neither is
     mistaken for the other. The first month is what he is charged; this is what it becomes. */
  const steadyMonth = (!pmSettled && preview && preview.steady) ? preview.steady : null;
  /* the rows are the settle's own lines, and the bottom line is their sum: whatever the month charges beyond goods, wages,
     the manager and rent goes in one named line, so the card can never print a total that is not its parts */
  /* v676bl - EVERY COST ROW IS A FIELD THE ENGINE SET, NOT A REMAINDER. The old single row was "whatever is left", so it
     printed the power, repairs, insurance, card and waste bill WITH the month's tax inside it and net of staff savings: on the
     fruit stall it read 6,521 where the bill is 4,653 and the tax 3,005. The rows are now the named overhead lines, the trade's
     own cost (what it buys and the services it runs on), its tax, its staff savings as a credit, and - only when the engine
     charged something with no name - a named remainder, computed last so the rows still add to the bottom line. */
  /* v676cp - ONE ROW SET, ONE WRITER. The plan used to build its own rows and then compute an "Other charges" remainder against
     pm.net, which forced the column to agree with the total whatever the total was: a plug that hides a wrong total instead of
     showing it, and a second writer of a figure the business card already prints. The plan now prints the month's own cost
     lines from businessCostLines - the single writer the card reads - and its bottom line is the takings less those lines less
     the tax. Nothing on this screen is computed against the total, so the column and the total agree because there is one of
     each, not because a plug was fitted. */
  const planCostRows = pm ? businessCostLines(pm) : [];
  /* v676cw - THE PAYROLL ROW SAYS HOW MANY PEOPLE THAT MONEY PAYS. Reading the month's own lines gave the row the model's note
     ("what the month charged the roster"), which carries no verb and drops the headcount the row used to print, so the player lost
     how many people the figure covers. The count is the roster the month was priced with. */
  const payrollHeads = (preview && preview.biz && Array.isArray(preview.biz.staff) ? preview.biz.staff.length : 0)
    || (bp && Array.isArray(bp.staff) ? bp.staff.length : 0);
  const pmTax = pm ? Math.round(Number(pm.tax) || 0) : 0;
  const sellsStock = !!(stockPlan && stockPlan.ok);
  const hasGoodsRow = planCostRows.some(l => l.id === 'goods');
  const districtMonth = pm ? `
      ${row('Takings', money(S, pm.revenue, country), 'strong', (!pmSettled && districtQuote.district) ? `the street trades about ${aboutMoney(districtQuote.door, country || getBookCurrency() || S.country)} a month once it knows the shop, and this shop takes ${money(S, pm.revenue, country)}` : '')}
      ${planCostRows.filter(l => l.id !== 'goods').map(l => row(l.id === 'wages' ? 'Payroll' : l.label, l.amount < 0 ? `+${money(S, -l.amount, country)}` : money(S, l.amount, country), '', l.id === 'wages' ? (payrollHeads > 0 ? `${payrollHeads} on the payroll` : (l.detail || '')) : (l.detail || ''))).join('')}
      ${planCostRows.filter(l => l.id === 'goods').map(l => row('Goods for what it sells', money(S, l.amount, country), '', l.detail || '')).join('')}
      ${(!hasGoodsRow && sellsStock) ? row('Goods for what it sells', 'not priced yet', '', 'this trade sells stock and the month charges nothing for it, so the figures below are its costs alone') : ''}
      ${row('Tax', pmTax > 0 ? money(S, pmTax, country) : 'none', '', pmTax > 0 ? '' : 'this month makes no profit, so it pays none')}
      ${row(pmSettled ? 'A month' : 'First month', signed(S, Math.round(pm.net), country), pm.net < 0 ? 'neg' : 'total')}
      ${steadyMonth ? row('Steady month', signed(S, Math.round(steadyMonth.net), country), steadyMonth.net < 0 ? 'neg' : '', 'a projection: the month it settles into, not the month it opens') : ''}
      ${pm && pm.stockOrder ? row('Stock ordered', money(S, pm.stockOrder.cost, country), '', `${num(pm.stockOrder.units)} units for the shelf, moved out of the shop's cash into stock`) : ''}
      ${pm && Number(pm.shelfPaidFromMonth) > 0 ? row('Kept in the shop for stock', money(S, pm.shelfPaidFromMonth, country), '', 'paid for the shelf out of the first month, before it reached you') : ''}
      ${(!pmSettled && !company) ? shelfFundNote(S, country, pm, openProj) : ''}
      ${(!pmSettled && districtQuote.district) ? `<div class="bd-note">The street trades about ${aboutMoney(districtQuote.door, country || getBookCurrency() || S.country)} a month once it knows the shop, by month ${districtQuote.monthsToFull}.${(districtQuote.rota && Number(districtQuote.rota.unitsMonth) > 0) ? ` The work schedule you open with serves ${num(districtQuote.rota.unitsMonth)} items a month.` : ''}</div>` : ''}` : '';
  /* v676cp - the company plan reads the same writer, and "Other costs" stops being a remainder floored at zero: a month whose
     named parts overshot its costs used to print a column that added up to something else. The lines are the month's own now,
     and when they do not add up to the month's costs the screen prints the cost as one honest figure rather than bending a row
     to fit it. */
  const modelRowSet = (m) => {
    const lines = businessCostLines(m || {});
    const sum = Math.round(lines.reduce((a, l) => a + l.amount, 0));
    if (!lines.length || Math.abs(sum - Math.round(Number((m || {}).costs) || 0)) > 1) return null;
    const heads = Math.round(Number((m || {}).staff) || 0);
    return lines.map(l => row(l.id === 'wages' ? 'Payroll' : l.label, l.amount < 0 ? `+${money(S, -l.amount, country)}` : money(S, l.amount, country), '', l.id === 'wages' ? (heads > 0 ? `${heads} on the payroll` : (l.detail || '')) : (l.detail || ''))).join('');
  };
  const opens = (m) => m ? `
      ${row('Takings', money(S, m.revenue, country), 'strong')}
      ${modelRowSet(m) || row('Running costs', money(S, m.costs || 0, country), '', 'priced as one figure here; its parts are not held for this one')}
      ${(m.tax || 0) > 0 ? row('Tax', money(S, m.tax, country)) : ''}
      ${row('Profit', signed(S, m.net, country), 'total')}` : '<div class="bd-empty">No month priced for this one</div>';
  /* THE DEGREE HE IS MISSING SITS AT THE TOP OF THE CARD. On a contracting company the only thing the card could say was
     "A month —" and "No month priced for this one"; the reason was three sections further down. It is the first thing under
     the name now, and it prints there instead of at the bottom, so it is not said twice. */
  /* v871 - THE GAPS ARE EXPLAINED BEFORE THEY ARE READ. With no month priced, every street row printed a bare dash and the
     reason for the dashes sat under them, in a month section that had no month in it. The sentence moves above the rows and
     the empty month section goes, so the player reads why the figures are missing before he reads four gaps. */
  const noMonthPriced = !pm && !headMonth;
  const gapsNoteAbove = (noMonthPriced && districtRows && !runsNow) ? '<div class="bd-empty">No month priced for this one.</div>' : '';
  const licenceLock = (ev.locks || []).find(l => / degree\.$/.test(String(l))) || '';
  const otherLocks = (ev.locks || []).filter(l => l !== licenceLock);
  /* v871 - nothing is said twice: the banner owns the lock that stops him, and money is not named at all where it is not the
     reason he cannot open the shop */
  const footerLocks = otherLocks.filter(l => l !== hardLock && !moneyLockRe.test(String(l)));
  const licenceNote = licenceLock ? `<div class="bd-note warn">${esc(licenceLock)}</div>` : '';
  return `<div class="bd">
    <div class="bd-head">
      <button class="bd-back" data-action="biz-desk" data-desk="start">‹ Start</button>
      <h2>${esc(bp.label || bp.id)}</h2>
      <p class="bd-meta">${esc([getCountry(country).name, S.city || ''].filter(Boolean).join(' · '))}</p>
    </div>
    ${licenceNote}
    ${company ? `<div class="bd-hero"><div><span>To open</span><strong>${money(S, openTotal, country)}</strong></div><em>Sells nothing until it is fitted out and opened</em></div>`
    : runsNow ? `<div class="bd-hero ${Math.round(pm.net) < 0 ? 'is-bad' : 'is-good'}">
      <div><span>${settledTense(S, pm, true).word}, ${esc(monthName(pm.year, pm.month))}</span><strong>${signed(S, Math.round(pm.net), country)}</strong></div>
      <em>${esc(['Trading', bp.city || S.city || ''].filter(Boolean).join(' · '))}</em>
    </div>`
    : (() => {
      /* v672b: the month's figure prints once on this screen, in the table's bottom line and in the way rows that compare it. The
         hero says what opening costs, which nothing else on the screen totals. Its tone stays the quick signal of whether the month
         makes or loses money, so a short word says which beside the cost, never the figure again. */
      /* No district picked: there is no month for the hero to speak for (the district cards below each carry their own), so it
         stays neutral, no tone and no money word. Once one is picked, the tone and the word follow that district's month. */
      const where = districtQuote.ok && districtQuote.district ? districtQuote.district : '';
      const shown = where ? (pm ? Math.round(pm.net) : (headMonth ? headMonth.net : null)) : null;
      const verdict = shown === null ? '' : (shown < 0 ? 'Loses money' : 'Makes money');
      /* v808 - A FIGURE NOBODY CAN PRESS IS NOT A PRICE. When none of the three ways can be launched there is no ledger to read,
         so the hero has no number to carry and the old fallback printed one it had computed beside the launch instead: the only
         figure on the card, at the one moment the shop is furthest from openable, and the one figure nothing else on the screen
         could check. The hero says what is true instead, and names the facts that make it true. */
      if (!openKnown) {
        /* v872 - A SENTENCE THAT WRAPS SETS LEFT. Right-aligned, "No way to open this today: You must be 19 or older to register
           a company." broke over two lines with both of them flush right, which leaves a ragged left edge on the sentence doing
           the most important job on the card. A short aside stays where it was; only one long enough to wrap moves. */
        const blockerText = String(openBlocker || '');
        return `<div class="bd-hero">
      <div><span>Not openable yet</span></div>
      <em${blockerText.length > 60 ? ' class="is-long"' : ''}>${esc(openBlocker)}</em>
    </div>`;
      }
      return `<div class="bd-hero ${shown === null ? '' : (shown < 0 ? 'is-bad' : 'is-good')}">
      <div><span>To open</span><strong>${money(S, openTotal, country)}</strong></div>
      <em>${esc([verdict, where].filter(Boolean).join(' · '))}</em>
    </div>`;
    })()}
    ${runsNow || !openKnown ? '' : openPartsNote}
    ${(!company && districtDefaultNote) ? districtDefaultNote : ''}
    ${(() => {
      /* WHICH BLOCK IS HE WALKING INTO, BEFORE HE SIGNS (Muse's ruling, relayed 11 Dec 2026). The answer comes from the
         district the card will actually open the shop on - the picked street, or the engine's default when none is picked -
         so the line is true of the block the press makes, not of the city in general. */
      /* THE STREET THE PRESS WILL ACTUALLY OPEN ON, NOT THE ONE HE TAPPED. A district with no usable unit falls back to
         the engine's default, and the button carries no data-district there - measured: picking Downtown Cairo on the cafe
         card opens on Nasr City. Reading launchDistrict here said "no direct competitor" for a block the press would never
         make. The quote's own district is the effective one; with none, the block has no district and is read at the city
         median, which is what the door does too. */
      const effectiveDistrict = (districtQuote && districtQuote.district) || null;
      const probe = {
        typeId: bp.id, city: S.city, country: S.country,
        premises: { kind: 'rented', district: effectiveDistrict, rentDistrict: effectiveDistrict, unitId: districtQuote && districtQuote.unitId ? districtQuote.unitId : null },
      };
      const carries = blockHasSameTradeNeighbour(S, probe);
      const dens = districtDensity(S, probe);
      /* NAME THE STREET, even when the press opens on the engine's default: the card's own Where-it-trades row names it,
         so a line that said "the default street" made the player match two sentences to find out which one. */
      let fallbackStreet = null;
      try { fallbackStreet = defaultLaunchStreet(S, bp.id, S.city); } catch (_e) { fallbackStreet = null; }
      const where = effectiveDistrict || fallbackStreet || 'the default street';
      const line = carries
        ? `Same-trade neighbour on this block: a shop in your line already stands on ${where}, and it takes its share of the trade that is not already yours.`
        : `No direct competitor on this street: ${dens.why === 'no census row for this city' ? `no census is on record for ${S.city}, so no same-trade neighbour is claimed` : `${where} is at or below the city's median district population, so a shop in your line does not stand on this block`}.`;
      return `<div class="bd-note">${esc(line)}</div>`;
    })()}
    ${company ? '' : `${(districtRows && !runsNow) ? `${sectionHead('Where it trades')}
    ${gapsNoteAbove}${districtRows}` : ''}${runsNow ? '' : unitRows}
    ${gapsNoteAbove ? '' : `${sectionHead(pmSettled ? 'The month that settled' : `The month · ${monthHeadingWay}`)}
    ${pmSettled ? `<div class="bd-note">The same month its card carries, line for line.</div>`
      : (pm ? `<div class="bd-note">${launchMonthNoteText({ mode: headlineWay.mode, runBy: headlineWay.runBy })}</div>` : '')}
    ${pm ? districtMonth : opens(headMonth)}`}`}
    ${owned.length ? `${sectionHead(owned.length === 1 ? 'You run this one already' : 'You run these already')}
    ${owned.map(b => { const bm = monthOf(S, b).net; return `<button class="bd-biz" data-action="biz-open" data-biz="${esc(b.id)}">
      <span class="bd-biz-name">${esc(businessLineLabel(b))}<small>${esc([b.city || '', b.isBranch ? 'Branch' : ''].filter(Boolean).join(' · '))}</small></span>
      <span class="bd-biz-fig"><strong class="${bm.hasPL ? (bm.net < 0 ? 'neg' : 'pos') : ''}">${bm.hasPL ? signed(S, bm.net, country) : '—'}</strong><small>${bm.hasPL ? settledTense(S, bm, true).word.toLowerCase() : 'no month yet'}</small></span>
    </button>`; }).join('')}` : ''}
    ${company ? ventureViabilityWarningHtml(S, bp, ev) : ''}
    ${sectionHead('How you run it')}
    ${ways.map(([mode, runBy, label]) => {
      const hrs = mode === 'full_time' ? BUSINESS_FULL_TIME_HOURS : BUSINESS_PART_TIME_HOURS;
      /* v806 - THE MANAGER ROW SPEAKS FOR A MANAGER HE HAS PICKED AND NOBODY ELSE. It used to name the first name on the
         shortlist, which put a wage and a press in front of him as if he had chosen that person; the row now says to choose
         one and carries neither a name nor a price until he does. */
      const mgrForRow = runBy === 'manager' ? mgrPicked : null;
      const canRun = runBy === 'manager' ? !!mgrForRow : (mode === 'full_time' ? ev.selfRunFullTimeOk : ev.selfRunPartTimeOk);
      /* v8xx - the part-time row on a layout where the two settle the same: no figure, no button, one sentence. */
      /* THE ROW THAT GOES IS THE LONGER WEEK, NOT THE SHORTER ONE. Where the two ways settle the same month, part-time buys the
         same money for 18 of his hours instead of 40, so the row with nothing to gain is full-time. Suppressing part-time
         instead would push a player who could work 18 hours onto 40, or onto a manager, for a month he already had. */
      const identicalToFull = mode === 'full_time' && runBy === 'self' && partTimeSettlesTheSame;
      const sameAsHeadline = headlineWay.mode === mode && headlineWay.runBy === runBy;
      /* the row's own dry run: the press's call with that way's own options, which is also the stock its own counter needs, so
         the button buys the stock this row measured and the figure is the month that button settles */
      const rowPrev = !canRun ? null
        : sameAsHeadline && preview && preview.pl ? preview
          : openingProjection(S, bp, 0, {
            mode, runBy, steady: false,
            ...(mgrForRow ? { manager: { name: mgrForRow.name, skill: mgrForRow.skill, wage: mgrForRow.wage, loyalty: mgrForRow.loyalty, personId: mgrForRow.personId } } : {}),
            ...(quoteUsable ? { district: launchDistrict, unitId: districtQuote.unitId, unitLabel: districtQuote.unit && districtQuote.unit.label, unitRent: districtQuote.rent, unitCondition: 90 } : {})
          });
      const wp = rowPrev && rowPrev.pl ? Math.round(rowPrev.pl.net) : null;
      const rowStockUnits = rowPrev && rowPrev.monthUnits ? Math.round(rowPrev.monthUnits) : 0;
      /* v836 - THE ROW'S BILL IS THE ROW'S OWN DRY RUN. rowPrev IS the press's call with the stock this row's button carries,
         so its ledger is the bill that button takes: one dry run per way, and the price and the figure cannot part company. */
      const wayQ = !canRun ? null
        : (sameAsHeadline && Number(openProj.ledgerCost) > 0 ? openProj : rowPrev);
      /* v799e - A PRICE THAT BELONGS TO A PERSON HE HAS NOT CHOSEN IS NOT A PRICE. The manager row was quoted with the first
         name on the shortlist, so the figure read as a promise about a manager he never picked. The row says to choose one
         and carries no price until he does. */
      const wayOpen = (runBy === 'manager' && !mgrPicked) ? null
        : (wayQ && Number(wayQ.ledgerCost) > 0 ? Number(wayQ.ledgerCost) : null);
      const m = wp !== null && wp !== undefined ? { net: Math.round(wp), hasPL: true } : monthOfWay(mode, runBy);
      /* OPTION B, PARENT RULING 11 DEC 2026: the part-time row says what part-time actually costs on THIS shop - owner hours
         only where the launch puts a crew behind the counter, the door cut where it leaves the counter to him. */
      const ptLine = mode === 'part_time' && runBy === 'self' && rowPrev && rowPrev.biz ? partTimeOwnerHoursLine(S, rowPrev.biz) : '';
      /* A PRESS THAT CANNOT SUCCEED IS NOT RENDERED. The engine refuses a self-run launch without the free hours, and a
         manager launch with no manager picked, with a toast at the top of the page: on a phone the player pressed Open and
         saw nothing move, no message and no new business. The row now says which way can actually run and what it needs,
         and the manager way opens the shortlist instead of a button the engine will refuse. */
      const act = identicalToFull
        ? ''
        : canRun
        ? `<button class="bd-mini" data-action="launch-business" data-type="${esc(bp.id)}" data-mode="${mode}" data-runby="${runBy}"${runBy === 'manager' && mgrForRow ? ` data-mgr-name="${esc(mgrForRow.name)}" data-mgr-skill="${Number(mgrForRow.skill) || 50}" data-mgr-wage="${Number(mgrForRow.wage) || 0}" data-mgr-loyalty="${Number(mgrForRow.loyalty) || 60}" data-mgr-person="${esc(mgrForRow.personId || '')}"` : ''}${owned.length ? ' data-allow-dup="1"' : ''}${quoteUsable && districtQuote.unitId ? `${districtQuote.district ? ` data-district="${esc(districtQuote.district)}"` : ''} data-unit="${esc(districtQuote.unitId || '')}" data-unit-label="${esc(districtQuote.unit ? districtQuote.unit.label : '')}" data-unit-rent="${firstRent}" data-unit-cond="${Number(districtQuote.unit && districtQuote.unit.conditionPct) || 90}" data-stock-month="${rowStockUnits}"` : ''} ${ev.ok ? '' : 'disabled'}>${owned.length ? 'Open another' : 'Open'}</button>`
        : runBy === 'manager'
          ? `<button class="bd-mini" data-action="biz-launch-runby" data-type="${esc(bp.id)}" data-runby="manager">Choose a manager</button>`
          /* The reason prints once. For a shop the price column already says "16 h free, not enough for it"; for a company
             that column is not drawn, so the reason lands here instead of printing twice in the same row. */
          : company ? `<em class="bd-why">${num(ev.ownerHoursFree)} h free, not enough for it</em>` : '';
      /* THE SENTENCE GOES UNDER THE ROW, NOT INSIDE ITS FIGURE CELL. .bd-way is a 1fr auto auto grid and .bd-fig is an
         auto-sized column, so a long sentence inside it takes its max-content width and squeezes the label to one word a line
         at phone width: measured on the live card at 390 px on 11 Dec 2026, both this sentence and the identical-settlement one
         broke the row that way, with the label stacked vertically and the sentences overlapping it. Both now print as a note
         under the row, where they wrap to the card, and the row keeps its three columns. */
      /* OLD SENTENCE, EDITED (11 Dec 2026, parent): "Part-time settles the same month here, for 18 of your hours instead of 40,
         so the longer week buys nothing." It sat under the full-time row, which carried no figure at all while every other row
         on the card carried one, so the row read as something that had failed to render. The row now prints the same figure as
         the part-time row - because the two really do settle the same month - and the note says why the figure is the same for
         a longer week. */
      const rowNote = identicalToFull
        ? 'The same month as part-time, for 40 of your hours instead of 18: the longer week buys nothing.'
        : (mode === 'part_time' && runBy === 'self' ? ptLine : '');
      return `<div class="bd-waywrap"><div class="bd-way">
        <span>${esc(runBy === 'manager' && mgrForRow ? `A manager runs it · ${mgrForRow.name} · ${money(S, Number(mgrForRow.wage) || 0, country)}/mo · none of your hours` : label)}${wayOpen !== null ? `<small class="bd-open-cost" style="display:block;opacity:.8">${money(S, wayOpen, country)} to open</small>` : ''}</span>
        ${company ? '' : (canRun || identicalToFull
          ? `<span class="bd-fig"><strong class="${m ? (m.net < 0 ? 'neg' : 'pos') : ''}">${m ? signed(S, m.net, country) : '—'}</strong>${m ? `<small class="bd-first">${esc(launchRowWords(mode).figure)}</small>` : ''}</span>`
          /* v806 - the manager row's own button says "Choose a manager", so it does not say the same thing twice; the hours
             reason is the only one that needs a sentence, because the button beside it cannot carry it. */
          : (runBy === 'manager' ? '' : `<em class="bd-why">${num(ev.ownerHoursFree)} h free, not enough for it</em>`))}
        ${act}
      </div>${rowNote ? `<div class="bd-note">${esc(rowNote)}</div>` : ''}</div>`;
    }).join('')}
    ${showMgr ? (() => {
      const list = launchManagers(S, ev, bp);
      if (!list.length) return '<div class="bd-empty">No manager available for it</div>';
      return sectionHead('A manager for it') + list.map(p => `<button class="bd-biz" data-action="biz-launch-pick-manager" data-type="${esc(bp.id)}" data-name="${esc(p.name)}" data-skill="${Number(p.skill) || 50}" data-wage="${Number(p.wage) || 0}" data-loyalty="${Number(p.loyalty) || 60}" data-person="${esc(p.personId || '')}">
        <span class="bd-biz-name">${esc(p.name)}<small>${esc(`skill ${num(p.skill)}`)}</small></span>
        <span class="bd-biz-fig"><strong>${money(S, p.wage, country)}</strong><small>a month</small></span>
      </button>`).join('');
    })() : ''}
    ${mgrPick ? `<button class="bd-link" data-action="biz-launch-clear-manager" data-type="${esc(bp.id)}">Change the manager</button>` : ''}
    ${footerLocks.length ? `<div class="bd-note warn">${footerLocks.map(esc).join(' · ')}</div>` : ''}
    <button class="bd-link" data-action="biz-back">‹ All businesses</button>
  </div>`;
}

/* v573 - THE CARD ASKS THE SETTLE. A launch card that does its own arithmetic can disagree with the month the player
   then gets, and a card that disagrees is wrong by definition. This opens the shop on a throwaway copy of the state,
   settles the next month on it with the same engine the game uses, and hands the card that month's own lines. Nothing is
   written back: the copy is thrown away, and the copy's own cash and job are set so the gates of a launch do not fire. */
/* v836 - THE CARD'S PREVIEW IS THE PRESS'S DRY RUN, NOT A SECOND BUILD. This used to create its own shop, size its own shelf
   and settle its own month, so it was a different shop from the one the button opens the moment the launch's stock rule moved:
   the card could quote one first month and the press settle another. It now asks launchDryRun for exactly the call the button
   makes in that district, with the stock that call measured, and hands back the month that call settles. */
/* v867 - THE NOTE ABOVE THE MONTH ROWS HAS ONE WRITER. The screen prints this and a test that checks the wording reads it
   here, so the words cannot drift into two copies: the test carried its own copy of the sentence and tripped the moment the
   note learned to say which way the month is priced. */
export function launchMonthNoteText({ mode = 'full_time', runBy = 'self' } = {}) {
  const words = runBy === 'manager' ? 'manager-run' : (mode === 'part_time' ? 'part-time' : 'full-time');
  const phrase = runBy === 'manager' ? 'manager-run' : `${words} with you running it`;
  return `As it opens, ${phrase}: the first month's takings and costs, before any month of this one has settled. Its card reads a month once one has.`;
}
export function launchPreviewMonth(S, typeId, district, opts = {}) {
  try {
    /* v867 - THE PLAN PRICES THE STREET THE CARD NAMES. This priced the catalogue's default unit whenever no district was
       passed, so the plan's Rent row printed 2,655 while the card, which resolves a default street, printed 1,575 for the same
       shop on the same save. The default street is resolved here the same way the card resolves it (defaultLaunchDistrict,
       the first street the card lists), so the plan's month and the card's month are one month and the test that compares them
       has nothing to compare but agreement. */
    const street = district || defaultLaunchDistrict(S, typeId);
    /* v888 - THE QUOTE IS THE PICKED UNIT'S QUOTE. This resolved the street's default unit and then priced the month at
       quote.rent, so a picked 750 m2 was built at 750 m2 with a 250 m2 rent in the row above it: measured Egypt Cairo, the
       picked unit's month read rent 152,500 for a 750 m2 shop whose lease is 457,500. The pick is passed to the quote here,
       so the rent, the unit label and the month are one unit. */
    const quote = launchDistrictQuote(S, typeId, street, S.city, null, opts.unitId || null);
    /* the unit the card quotes, or the one the caller names: the launch screen quotes the cheapest legal unit in the district,
       and a caller that has already picked a bigger one (a test, or a future size row) prices that one through this same path */
    const unitId = opts.unitId || quote.unitId;
    if (!unitId) return null;
    const bp = findVentureRow(S, typeId) || { id: typeId };
    const dry = launchDryRun(S, bp, {
      ...opts,
      district: street || null,
      unitId,
      unitLabel: opts.unitLabel || (quote.unit && quote.unit.label) || '',
      unitRent: Number(opts.unitRent) > 0 ? Number(opts.unitRent) : quote.rent,
      unitCondition: 90
    });
    if (!dry) return null;
    return { pl: dry.pl, steady: dry.steady, quote, biz: dry.biz, monthUnits: dry.monthUnits, plan: dry.stockPlan || openingStockPlan(S, typeId, { unitsPerMonth: dry.monthUnits }) };
  } catch (e) {
    /* v879 - A MONTH THAT CANNOT BE BUILT IS A REFUSAL, NOT A NULL. This returned null for any throw, and every caller read null
       as "no month to show" - which is the same thing the card says when a trade cannot be opened at all. It still returns null
       so no caller changes shape, but the reason travels with it: the card prints its own "No month priced for this one." and
       the reason is there for anything that wants to be specific, rather than the failure being invisible. */
    return { pl: null, refused: true, reason: String((e && e.message) || '') };
  }
}

/* v573 - THE DISTRICT ROW, STAFFED FOR ITS DOOR. The same throwaway copy again: the shop opens there, the counter is
   hired until it can serve that district's own door, and the engine settles the month. So the row is not a second
   estimate, it is the same settle with a bigger rota, and the row also says how many people that door takes. */
export function launchStaffedMonth(S, typeId, district, opts = {}) {
  try {
    const copy = JSON.parse(JSON.stringify(S));
    /* v860 - the staffed row is a quote too, so it settles without the month's random events */
    copy.quoteMode = true;
    copy.career = copy.career || {};
    copy.career.businesses = [];
    copy.career.employed = false;
    copy.career.job = null;
    copy.money = copy.money || {};
    copy.money.cash = 1e12;
    /* v888 - THE STREET ROW PRICES THE UNIT HE PICKED. The row resolved its own unit (launchUnitFor's choice) while the hero
       above it priced the picked one, so a card with a 750 m2 hero listed four streets at 250 m2 rents and first months. One
       unit across the whole card: the pick is passed here and the row is that unit's month on that street. */
    const quote = launchDistrictQuote(copy, typeId, district, copy.city, null, opts.unitId || null);
    if (!quote.ok || !quote.unitId) return null;
    const res = createBusiness(copy, typeId, 'Preview', {
      district, unitId: quote.unitId, unitLabel: quote.unit && quote.unit.label, unitRent: quote.rent, unitCondition: 90,
      mode: opts.mode || 'part_time', runBy: 'self'
    });
    if (!res || !res.ok) return null;
    const biz = res.biz || copy.career.businesses[copy.career.businesses.length - 1];
    if (!biz) return null;
    biz.rngLock = 1;
    const door = quote.door;
    const roles = quote.roles || [];
    /* how many people that district's door actually takes, at the counter's own rate: the bottleneck role plus one of
       each of the others. Said on the row even when the rota cap stops him hiring that many. */
    const baseCap = launchRotaCapacity(copy, typeId, roles);
    const doorUnitsMonth = quote.rota && quote.rota.price > 0 ? door / quote.rota.price : 0;
    const needed = baseCap && baseCap.perHead > 0 ? Math.ceil(doorUnitsMonth / baseCap.perHead) + Math.max(0, baseCap.roles - 1) : 0;
    let heads = (biz.staff || []).length;
    /* hire the counter until the shop can serve its own door, and no further */
    for (let i = 0; i < 40; i++) {
      const cap = launchRotaCapacity(copy, typeId, [...(biz.staff || []).map(w => w.role)]);
      const price = cap ? cap.price : 1;
      const canSell = cap ? cap.unitsMonth * price : 0;
      if (canSell >= door) break;
      const role = roles[0] || 'barista';
      const hired = hireBusinessEmployee(copy, biz, role, null);
      if (!hired || !hired.ok) break;
      heads = (biz.staff || []).length;
    }
    /* the shelf a player would buy for that bigger counter, so the row shows the door's trade and not the opening shelf */
    const cap = launchRotaCapacity(copy, typeId, [...(biz.staff || []).map(w => w.role)]);
    if (cap && cap.unitsMonth > 0) {
      const plan = openingStockPlan(copy, typeId, { unitsPerMonth: cap.unitsMonth });
      if (plan.ok) { biz.shelf = Object.assign({}, plan.lines); biz.shelfSeeded = true; }
    }
    if (copy.month === 12) { copy.month = 1; copy.year += 1; } else copy.month += 1;
    const pl = computeBusinessMonthFull(copy, biz);
    return { pl, quote, biz, heads, staffed: (biz.staff || []).length, needed };
  } catch (e) { return null; }
}

/* Kept for the old call sites in views.js: the plan screen is the launch screen. */
export function renderBusinessPlanScreen(S, bp) { return renderLaunchScreen(S, bp, null); }
export function renderBusinessHomeScreen(S, biz) { return renderBusinessWorkspace(S, biz, 'overview'); }
