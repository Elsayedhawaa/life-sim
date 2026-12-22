/* ============================================================================
   World Life 2.0 — Business Exits & Cash (v2.14 W5: §6 exits + §7 cash)
   Trade sale / management buyout / IPO / franchise, and the retained-cash
   decision (withdraw vs reinvest). Selling and closing stay exactly as
   they are — this file NEVER re-implements sellBusiness/closeBusiness;
   it only adds exits on top of them.

   RETAINED CASH — READ THIS FIRST (§7, the double-count trap):
   The v2.11 monthly P&L ALREADY lands in the household ledger, net of
   tax (economyEngine settleHouseholdMonth: revenue in, costs out, tax
   out, every month). biz.retainedCash is a SEPARATE pool that starts at
   0 and grows ONLY from money the player explicitly moves INTO the
   business (reinvestBusinessCash) or from franchise upfront fees held
   in the business — NEVER from the monthly P&L. Withdrawing moves
   retained cash to personal cash with tax under the country's own
   brackets (computeBusinessTax, imported — never re-derived). Every
   message below states plainly that this is retained cash, NOT the
   monthly P&L (which already landed). Old-save businesses without
   retainedCash are treated as 0, never crash.

   WIRING NOTE FOR THE COORDINATOR (this file cannot edit businessEngine):
   - franchiseIncome(S, biz) is the monthly franchise royalty. Wire it
     into computeBusinessMonth as extra revenue (a real P&L line) — the
     money then lands through the settlement like all other revenue.
   - reinvestBoost(S, biz) returns the multiplier the next month's P&L
     should apply to revenue (1 when nothing was reinvested). Wire it
     into computeBusinessMonth, then call consumeReinvestBoost(S, biz)
     so the boost applies to ONE month only.
   - Until wired, both are pure functions the verify script measures
     directly (see tests/v214-w5-verify.mjs).
   ========================================================================== */

import { rand, clamp } from '../core/rng.js';
import { nextId, recordJournal, walletMove, recordLedgerEntry, ensureExtendedState, companyStakeWorth } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney, aboutMoney } from '../data/countries.js';
import { settleBusinessExitDebt, businessValuation, computeBusinessTax, normalizeBusiness, resolveBusiness, syncBusinessMirror, monthsInBusiness, consecutiveProfitableMonths } from './businessEngine.js';

/* ------------------------------------------------------------------ *
   Thresholds — stated on screen (renderExitsHtml) and in every refusal.
   ------------------------------------------------------------------ */
export const IPO_MIN_ANNUAL_REVENUE_LOCAL = 5000000; /* local currency */
export const IPO_MIN_YEARS = 5;
export const IPO_FLOAT_PCT = 25;          /* % of the business sold at IPO */
export const IPO_COST_RATE = 0.05;        /* underwriting + legal, % of valuation */
export const IPO_SUCCESS_BASE = 0.55;     /* base chance, moved by repeat rate/profit */
export const FRANCHISE_MIN_LEVEL = 3;
export const FRANCHISE_MIN_MONTHS = 12;        /* months trading */
export const FRANCHISE_MIN_PROFITABLE_MONTHS = 6; /* profitable months in a row */
/* A franchisee buys a name people already know. Brand value starts at 1,000 on a new business and only a business
   that has been trading and advertising lifts it; 4,000 is four times the start, the first point at which the name is
   worth something to a stranger. One measure, one place. */
export const FRANCHISE_MIN_BRAND = 4000;
export const FRANCHISE_MIN_REPEAT_RATE = 0.60; /* share of customers who come back */
export const FRANCHISE_MAX = 3;           /* franchisees per business */
export const FRANCHISE_ROYALTY_RATE = 0.05; /* 5% of monthly revenue per franchisee */
export const MBO_DISCOUNT = 0.85;         /* manager pays 85% of valuation */
export const MBO_LOAN_ANNUAL_RATE = 0.07;
export const MBO_LOAN_MONTHS = 60;
export const MBO_LOAN_MAX_MULT = 60;      /* bank lends up to 60x monthly wage */
export const FRANCHISE_BAD_REPEAT_COST = 0.06;      /* repeat rate lost at once when a franchisee goes bad */
export const FRANCHISE_REVOKE_REPEAT_RECOVERY = 0.03; /* repeat rate won back at once when revoked */

/* v2.44 — trade buyers and franchisees are country-flavored now: a Swedish
   cafe is bought by a Swedish holding and franchised to a Swede, not by a
   Cairo fund. The egy pools keep the original list verbatim (real Egyptian
   market names are authentic there). Every other country's names are
   INVENTED-but-plausible (GAME DESIGN, not real firms or people). Unknown
   countries fall back to neutral invented names. */
const TRADE_BUYERS_BY_COUNTRY = {
  egy: ['Al Mansour Holdings', 'Orascom Development', 'EFG Hermes Ventures',
    'Sawiris Family Office', 'Cairo Capital Partners', 'Nile Growth Fund',
    'Alexandria Trading Group', 'Delta Investment Company', 'Gulf Meridian Capital',
    'Heliopolis Business Group'],
  sau: ['Al Rashed Holdings', 'Desert Gate Capital', 'Wadi Investments', 'Jeddah United Trading', 'Rub al Khali Partners'],
  uae: ['Emirates Pearl Holdings', 'Marina Gate Capital', 'Falcon Dunes Investments', 'Creek Side Partners', 'Palm Crescent Group'],
  gbr: ['Thamesbridge Capital', 'Whitfield & Sons Holdings', 'Northern Counties Ventures', 'Albion Trade Partners', 'Cotswold Family Office'],
  usa: ['Heartland Capital Group', 'Blue Ridge Partners', 'Great Lakes Holdings', 'Maple Street Ventures', 'Summit Trail Investments'],
  deu: ['Rheinufer Beteiligungen', 'Lindenberg Familienholding', 'Nordwerk Kapital', 'Spreebogen Invest', 'Alster Handelsgruppe'],
  can: ['Northwood Capital', 'St. Lawrence Holdings', 'Prairie Sky Ventures', 'Granville Street Partners', 'Maple Harbour Group'],
  aus: ['Southern Cross Holdings', 'Harbourlight Capital', 'Outback Ridge Ventures', 'Coral Bay Partners', 'Wattle Grove Investments'],
  nld: ['Grachtenpunt Participaties', 'Noordzee Handelsmaatschappij', 'Polderzicht Investeringen', 'Oranje Dijk Capital', 'Merwede Groep'],
  fra: ['Rive Gauche Participations', 'Maison Verneuil Capital', 'Lavande & Cie', 'Quartier Latin Holdings', 'Soleil Levant Investissements'],
  jpn: ['Sakura Ridge Holdings', 'Hikari Capital Partners', 'Kitsune Trading Group', 'Aoyama Family Investments', 'Fujimi Ventures'],
  ita: ['Colline Toscane Investimenti', 'Gruppo Bellavista', 'Famiglia Moretti Holding', 'Riviera Chiara Capital', 'Ponte Vecchio Partners'],
  sgp: ['Merlion Gate Capital', 'Orchard Rise Holdings', 'Harbourfront Ventures', 'Katong Trading House', 'Bukit Timah Investments'],
  bra: ['Serra Verde Participações', 'Atlântico Sul Capital', 'Família Costa Holding', 'Ipê Amarelo Investimentos', 'Pedra Bonita Empreendimentos'],
  ind: ['Ganga Crest Holdings', 'Deccan Plateau Ventures', 'Mehra Family Investments', 'Lotus Bazaar Capital', 'Western Ghats Partners'],
  che: ['Alpenlicht Beteiligungen', 'Vierwaldstätter Kapital', 'Zürichsee Anlagen', 'Rothorn Familienholding', 'Silberhorn Invest AG'],
  swe: ['Björklund Holding', 'Norrström Kapitalförvaltning', 'Vänern Invest', 'Åre Fjäll Kapital', 'Dalahäst Ventures'],
  tur: ['Boğaziçi Yatırım Holding', 'Anadolu Kapital Grubu', 'Yıldız Family Office', 'Ege Kıyı Girişim', 'Toros Ticaret Grubu']
};
const TRADE_BUYERS_FALLBACK = ['Meridian Trade Partners', 'Harbourline Holdings', 'Stonebridge Capital Group', 'Cornerstone Family Office', 'Clearwater Ventures'];
const FRANCHISEE_NAMES_BY_COUNTRY = {
  egy: ['Karim Haddad', 'Mona El Sherif', 'Omar Fathy', 'Layla Nasser',
    'Hassan Mahmoud', 'Sara Abdel Aziz', 'Tarek Ibrahim', 'Nadia Kamal'],
  sau: ['Fahad Al-Otaibi', 'Noura Al-Qahtani', 'Sultan Al-Harbi', 'Reem Al-Dossary', 'Khalid Al-Mutairi', 'Hessa Al-Shammari'],
  uae: ['Mariam Al Blooshi', 'Hamdan Al Mansoori', 'Latifa Al Suwaidi', 'Rashid Al Falasi', 'Shaikha Al Nuaimi', 'Saeed Al Kaabi'],
  gbr: ['Oliver Ashworth', 'Poppy Whitfield', 'George Pemberton', 'Imogen Hartley', 'Alfie Thornton', 'Florence Calloway'],
  usa: ['Chad Miller', 'Ashley Brooks', 'Brandon Hayes', 'Kayla Sullivan', 'Tyler Bennett', 'Megan Doyle'],
  deu: ['Jonas Berger', 'Lena Hoffmann', 'Felix Wagner', 'Miriam Schäfer', 'Tobias Krüger', 'Hanna Vogel'],
  can: ['Liam Tremblay', 'Sophie MacDonald', 'Noah Gagnon', 'Emma Roy', 'Ethan Bouchard', 'Ava Lachance'],
  aus: ['Jack Callaghan', 'Ruby Donovan', 'Cooper Reid', 'Isla Murphy', 'Lachlan Byrne', 'Matilda Fraser'],
  nld: ['Daan van der Berg', 'Fleur Janssen', 'Sem de Vries', 'Lotte Bakker', 'Luuk Visser', 'Sanne Mulder'],
  fra: ['Hugo Moreau', 'Camille Lefebvre', 'Louis Girard', 'Chloé Rousseau', 'Jules Fontaine', 'Manon Petit'],
  jpn: ['Haruto Sato', 'Yui Nakamura', 'Ren Kobayashi', 'Aoi Takahashi', 'Sota Watanabe', 'Hina Ito'],
  ita: ['Lorenzo Ricci', 'Giulia Marchetti', 'Matteo Ferraro', 'Aurora Greco', 'Leonardo Bruno', 'Alice Conti'],
  sgp: ['Wei Ming Tan', 'Xin Yi Lim', 'Arjun Rajan', 'Nurul Aisyah', 'Jun Hao Ng', 'Priya Menon'],
  bra: ['Thiago Almeida', 'Larissa Souza', 'Gabriel Ferreira', 'Beatriz Cardoso', 'Rafael Nogueira', 'Camila Duarte'],
  ind: ['Arjun Mehta', 'Ananya Iyer', 'Rohan Deshmukh', 'Priya Nair', 'Vikram Chauhan', 'Sneha Kulkarni'],
  che: ['Noah Frei', 'Léa Brunner', 'Matteo Weber', 'Emma Keller', 'Luca Steiner', 'Mia Roth'],
  swe: ['Oscar Lindqvist', 'Ebba Nilsson', 'William Bergström', 'Alma Johansson', 'Gustav Sjöberg', 'Elin Andersson'],
  tur: ['Emir Yılmaz', 'Zeynep Kaya', 'Yusuf Demir', 'Elif Şahin', 'Kerem Çelik', 'Defne Arslan']
};
const FRANCHISEE_NAMES_FALLBACK = ['Jordan Ellis', 'Alex Morgan', 'Sam Reyes', 'Robin Vance', 'Casey Liu', 'Jamie Ortiz'];
function tradeBuyersFor(country) { return TRADE_BUYERS_BY_COUNTRY[country] || TRADE_BUYERS_FALLBACK; }
function franchiseeNamesFor(country) { return FRANCHISEE_NAMES_BY_COUNTRY[country] || FRANCHISEE_NAMES_FALLBACK; }

function esc(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function money(S, v) { return formatMoney(Math.round(v || 0), S.country); }
function yearsInBusiness(S, biz) {
  const start = (Number(biz.foundedYear) || S.year) * 12 + (Number(biz.foundedMonth) || S.month);
  const now = S.year * 12 + S.month;
  return Math.max(0, (now - start) / 12);
}
function annualRevenue(biz) { if(biz.tech||biz.enterprise)return Math.round((biz.history||[]).slice(-12).reduce((sum,p)=>sum+(p.revenue||0),0));return Math.round((Number(biz.monthlyRev) || 0) * 12); }

/* Defensive migration for old-save businesses: retainedCash starts at 0,
   never crashes, never invents money. */
export function ensureExitState(S, biz) {
  if (!biz || typeof biz !== 'object' || biz.dead || !(S.career.businesses || []).includes(biz)) return null;
  normalizeBusiness(S, biz);
  if (typeof biz.retainedCash !== 'number' || Number.isNaN(biz.retainedCash)) biz.retainedCash = 0;
  if (typeof biz.reinvestBoost !== 'number' || biz.reinvestBoost < 1) biz.reinvestBoost = 1;
  if (!Array.isArray(biz.franchisees)) biz.franchisees = [];
  if (typeof biz.publicFloat !== 'number') biz.publicFloat = 0;
  if (!Array.isArray(S.career.formerBusinesses)) S.career.formerBusinesses = [];
  return biz;
}

function removeFromPortfolio(S, biz) {
  S.career.businesses = (S.career.businesses || []).filter(b => b && b.id !== biz.id);
  syncBusinessMirror(S);
}
function recordExit(S, biz, exitKind, extra) {
  const rec = {
    id: biz.id, name: biz.name, typeId: biz.typeId, exit: exitKind,
    year: S.year, month: S.month, staffTransferred: (biz.staff || []).length,
    staff: (biz.staff || []).map(m => ({ ...m })), ...extra
  };
  biz.boughtBy = extra?.boughtBy || null;
  S.career.formerBusinesses.push(rec);
  return rec;
}

/* ============================================================================
   §6 — TRADE SALE
   ========================================================================== */
export function tradeSaleOffer(S, bizRef, opts = {}) {
  ensureExtendedState(S);
  const biz = ensureExitState(S, resolveBusiness(S, bizRef));
  if (!biz) return { ok: false, msg: 'No business found.' };
  const valuation = businessValuation(biz,S);
  const repeatRate = Number(biz.repeatRate ?? 0.5);
  const profitable = biz.lastPL ? biz.lastPL.net > 0 : (biz.monthlyRev > biz.monthlyCost);
  const trend = biz.history && biz.history.length >= 2
    ? biz.history[biz.history.length - 1].net - biz.history[0].net : 0;
  let factor = 1;
  const reasons = [];
  if (repeatRate >= 0.75) { factor += 0.08; reasons.push(`customers keep coming back (${Math.round(repeatRate * 100)}% repeat customers), buyers pay up for a business customers return to`); }
  else if (repeatRate < 0.5) { factor -= 0.10; reasons.push(`customers rarely come back (${Math.round(repeatRate * 100)}% repeat customers), buyers discount a business customers do not return to`); }
  else { reasons.push(`a middling repeat-customer rate (${Math.round(repeatRate * 100)}%)`); }
  if (profitable) { factor += 0.05; reasons.push('it is profitable right now'); }
  else { factor -= 0.10; reasons.push('it is losing money right now. Buyers pay less for a business that bleeds'); }
  if (trend > 0) { factor += 0.03; reasons.push('profits have been rising'); }
  else if (trend < 0) { factor -= 0.05; reasons.push('profits have been falling'); }
  const marketSwing = (rand(S) - 0.5) * 0.16;
  factor += marketSwing;
  if (marketSwing >= 0.04) reasons.push('the market for small businesses is hot this year');
  else if (marketSwing <= -0.04) reasons.push('the market for small businesses is cold this year');
  factor = clamp(factor, 0.7, 1.25);
  const buyers = tradeBuyersFor(S.country);
  const buyer = opts.buyer || buyers[Math.floor(rand(S) * buyers.length)];
  const offer = Math.max(1, Math.round(valuation * factor));
  const above = offer >= valuation;
  const offerRec = {
    kind: 'trade', buyer, offer, valuation, factor: Number(factor.toFixed(3)),
    above, counter: null, negotiated: false,
    reason: `${buyer} offers about ${aboutMoney(offer, S.country)}, ${above ? 'above' : 'below'} the value of about ${aboutMoney(valuation, S.country)}, because ${reasons.join(', ')}.`
  };
  biz.exitOffer = offerRec;
  return {
    ok: true, ...offerRec,
    msg: `${offerRec.reason} You can take it, negotiate once, or walk away and keep the business.`
  };
}

/* ONE round of negotiation. The counter is the standing offer or higher; walking away keeps the business. A second
   round is refused. */
/* v618 - ONE ROUND NEVER LOWERS THE PRICE. The counter was drawn as a swing either side of the standing offer and clamped
   to 85% of it, so the one negotiating action in the business took 29,918 off a player who used it (offer 597,585,
   counter 567,667). A buyer who is still interested raises the price; a buyer who would pay less does not make a second
   offer at all, so the round holds at the standing figure and the screen says it held. */
export function negotiateTradeSale(S, bizRef, opts = {}) {
  ensureExtendedState(S);
  const biz = ensureExitState(S, resolveBusiness(S, bizRef));
  if (!biz) return { ok: false, msg: 'No business found.' };
  if (!biz.exitOffer || biz.exitOffer.kind !== 'trade') tradeSaleOffer(S, biz, opts);
  const offerRec = biz.exitOffer;
  if (offerRec.negotiated) {
    return { ok: false, msg: `${offerRec.buyer} already countered once. That was the one round of negotiation. Take the counter, take the original offer, or walk away and keep ${biz.name}.`, ...offerRec };
  }
  let counter = Math.round(offerRec.offer * (1 + (rand(S) - 0.5) * 0.24));
  counter = Math.min(Math.round(offerRec.offer * 1.15), Math.max(offerRec.offer, counter));
  offerRec.counter = counter;
  offerRec.negotiated = true;
  const better = counter > offerRec.offer;
  return {
    ok: true, ...offerRec,
    msg: better
      ? `${offerRec.buyer} counters at ${money(S, counter)}, higher than their ${money(S, offerRec.offer)} offer. Accept the counter, or walk away and keep ${biz.name}.`
      : `${offerRec.buyer} holds at their ${money(S, offerRec.offer)} offer. That was the one round of negotiation: take it, or walk away and keep ${biz.name}.`
  };
}

/* Accept the trade sale: the business leaves the portfolio, the money
   lands with a ledger line, staff are TRANSFERRED to the buyer — they
   keep their jobs under the new owner (morale +5, relief, recorded). */
export function acceptTradeSale(S, bizRef, offerArg) {
  ensureExtendedState(S);
  const biz = ensureExitState(S, resolveBusiness(S, bizRef));
  if (!biz) return { ok: false, msg: 'No business found.' };
  const stored = biz.exitOffer && biz.exitOffer.kind === 'trade' ? biz.exitOffer : null;
  let amount = null;
  let buyer = stored?.buyer || 'A buyer';
  if (typeof offerArg === 'number') amount = Math.round(offerArg);
  else if (offerArg && typeof offerArg === 'object') {
    amount = Math.round(offerArg.counter ?? offerArg.offer ?? offerArg.amount ?? 0);
    buyer = offerArg.buyer || buyer;
  }
  if (!amount || amount <= 0) {
    if (stored?.counter) amount = stored.counter;
    else if (stored?.offer) amount = stored.offer;
  }
  if (!amount || amount <= 0) {
    return { ok: false, msg: `No offer on the table for ${biz.name}, get a trade-sale offer first, then accept it.` };
  }
  if((biz.growth?.locations||[]).some(l=>l.site))return{ok:false,msg:'Merge separate site records before this exit.'};if((biz.familyCoOwners||[]).some(c=>c.equityPercent>0))return{ok:false,msg:'Resolve family stakes before this exit. Buy back their shares in Money.'};
  const staffCount = (biz.staff || []).length;
  for (const m of (biz.staff || [])) m.morale = clamp((Number(m.morale) || 0) + 5, 0, 100);
  const valuation = businessValuation(biz,S);
  const exit = settleBusinessExitDebt(S, biz, amount);
  removeFromPortfolio(S, biz);
  walletMove(S, exit.proceeds, `Trade sale, ${biz.name} sold to ${buyer}`, 'business');
  recordExit(S, biz, 'trade_sale', { buyer, amount, valuation, boughtBy: { type: 'trade', name: buyer } });
  recordJournal(S, `Sold ${biz.name} to ${buyer} for ${money(S, amount)} (value about ${aboutMoney(valuation, S.country)}). ${exit.debtPaid > 0 ? `${money(S, exit.debtPaid)} went to its unpaid bills and ` : ''}${money(S, exit.proceeds)} reached you.${staffCount === 0 ? '' : staffCount === 1 ? ' Your one employee kept their job under the new owner. Morale up 5, they were relieved not to be let go.' : ` All ${staffCount} employees kept their jobs under the new owner. Morale up 5, they were relieved not to be let go.`}`, 'milestone');
  return {
    ok: true, amount: exit.proceeds, grossAmount: amount, debtPaid: exit.debtPaid, shortfall: exit.shortfall, buyer, valuation, staffTransferred: staffCount,
    msg: `Sold ${biz.name} to ${buyer}: ${money(S, exit.proceeds)} after unpaid bills, ${money(S, exit.shortfall)} still owed. Your ${staffCount} employee${staffCount === 1 ? '' : 's'} keep their jobs under the new owner.`
  };
}

/* ============================================================================
   §6 — MANAGEMENT BUYOUT
   The manager buys the business at 85% of valuation — cheaper than a
   trade sale. The manager's savings are modelled honestly: 35% of their
   wage saved for each year they have managed the business. A bank will
   lend up to 60 months of their wage at 7% over 5 years. If even
   savings + loan cannot cover the price, refuse plainly with the
   shortfall named. The manager STAYS in the game as an owner: the
   record is kept (biz.boughtBy + formerBusinesses) and their Person
   record, if one exists, is marked as a business owner.
   ========================================================================== */
export function managerAffordability(S, biz, price) {
  const mgr = biz.manager;
  if (!mgr) return { canAfford: false, reason: 'no-manager' };
  const wage = Math.max(1, Number(mgr.wage) || 0);
  const yearsManaged = Math.max(0, (S.year - (Number(mgr.hiredYear) || S.year)) + ((S.month - (Number(mgr.hiredMonth) || S.month)) / 12));
  const savings = Math.round(wage * 12 * yearsManaged * 0.35);
  const maxLoan = Math.round(wage * MBO_LOAN_MAX_MULT);
  const affordable = savings + maxLoan;
  return { canAfford: price <= affordable, savings, maxLoan, affordable, yearsManaged, wage };
}

export function managementBuyout(S, bizRef, opts = {}) {
  ensureExtendedState(S);
  const biz = ensureExitState(S, resolveBusiness(S, bizRef));
  if (!biz) return { ok: false, msg: 'No business found.' };
  const mgr = biz.manager;
  if (!mgr || !mgr.name) {
    return { ok: false, msg: `${biz.name} has no manager. A management buyout needs a manager to buy it. Hire a manager first.` };
  }
  if((biz.growth?.locations||[]).some(l=>l.site))return{ok:false,msg:'Merge separate site records before this exit.'};if((biz.familyCoOwners||[]).some(c=>c.equityPercent>0))return{ok:false,msg:'Resolve family stakes before this exit. Buy back their shares in Money.'};
  const valuation = businessValuation(biz,S);
  const price = Math.round(valuation * MBO_DISCOUNT);
  const aff = managerAffordability(S, biz, price);
  if (!aff.canAfford) {
    const shortfall = price - aff.affordable;
    return {
      ok: false, price, valuation, savings: aff.savings, maxLoan: aff.maxLoan, shortfall,
      msg: `${mgr.name} cannot afford ${biz.name}: the buyout price is ${money(S, price)} (85% of the value of about ${aboutMoney(valuation, S.country)}), but ${mgr.name} has only ${money(S, aff.savings)} saved after ${aff.yearsManaged.toFixed(1)} years managing it and the bank will lend at most ${money(S, aff.maxLoan)}, short by ${money(S, shortfall)}.`
    };
  }
  let loan = null;
  let method;
  if (price <= aff.savings) {
    method = 'outright';
  } else {
    const loanAmount = price - aff.savings;
    const r = MBO_LOAN_ANNUAL_RATE / 12;
    const monthlyPayment = Math.round(loanAmount * r / (1 - Math.pow(1 + r, -MBO_LOAN_MONTHS)));
    loan = { amount: loanAmount, annualRate: MBO_LOAN_ANNUAL_RATE, months: MBO_LOAN_MONTHS, monthlyPayment, lender: 'Business buyout loan' };
    method = 'loan';
  }
  const staffCount = (biz.staff || []).length;
  for (const m of (biz.staff || [])) m.morale = clamp((Number(m.morale) || 0) + 3, 0, 100);
  const exit = settleBusinessExitDebt(S, biz, price);
  removeFromPortfolio(S, biz);
  walletMove(S, exit.proceeds, `Management buyout, ${mgr.name} bought ${biz.name}`, 'business');
  const boughtBy = { type: 'mbo', name: mgr.name, personId: mgr.personId || null, price, method, loan };
  recordExit(S, biz, 'management_buyout', { buyer: mgr.name, amount: price, valuation, boughtBy });
  /* The manager stays in the game as an owner: their Person record, if
     one exists, now says so — the player can still see them in People. */
  if (mgr.personId && S.people && S.people[mgr.personId]) {
    const p = S.people[mgr.personId];
    p.businessOwner = true;
    p.ownsBusiness = biz.name;
    p.businessOwnerSince = S.year;
  }
  const termsText = method === 'outright'
    ? `${mgr.name} paid ${money(S, price)} outright from ${money(S, aff.savings)} of savings`
    : `${mgr.name} paid ${money(S, price)} with ${money(S, aff.savings)} of savings plus a ${money(S, loan.amount)} bank loan at ${(MBO_LOAN_ANNUAL_RATE * 100).toFixed(0)}% over ${MBO_LOAN_MONTHS} months (${money(S, loan.monthlyPayment)}/month)`;
  recordJournal(S, `${mgr.name} bought ${biz.name} from you for ${money(S, price)}, 85% of the value of about ${aboutMoney(valuation, S.country)}. ${money(S, exit.proceeds)} reached you after unpaid bills. ${termsText}. ${mgr.name} now owns the business outright and stays in your world as its owner; the ${staffCount} employee${staffCount === 1 ? '' : 's'} keep their jobs under them.`, 'milestone');
  return {
    ok: true, price, proceeds: exit.proceeds, debtPaid: exit.debtPaid, shortfall: exit.shortfall, valuation, method, loan, savingsUsed: Math.min(aff.savings, price),
    manager: mgr.name, personId: mgr.personId || null, staffTransferred: staffCount,
    msg: `${mgr.name} bought ${biz.name} for ${money(S, price)}; you receive ${money(S, exit.proceeds)} after bills, ${money(S, exit.shortfall)} still owed. ${termsText}. ${mgr.name} now owns it.`
  };
}

/* ============================================================================
   §6 — IPO
   Threshold (stated on screen and in every refusal): annual revenue of
   at least 5,000,000 in local currency AND at least 5 years in business.
   Cost: 5% of valuation (underwriting + legal), charged in two stages —
   half at filing, half on a successful listing. It CAN FAIL: the chance
   is 55% at a 50% repeat rate, +0.4% per repeat-rate point above 50%,
   +5% if the last month was profitable, clamped 30–90%. A failed IPO
   costs only the money spent — the listing is pulled and the fees are
   gone. A successful IPO sells a 25% float: the player is paid 25% of
   the valuation and the business continues under the player with
   biz.publicFloat = 25.
   ========================================================================== */
export function ipoThreshold(S, biz) {
  const rev = annualRevenue(biz);
  const yrs = yearsInBusiness(S, biz);
  return {
    annualRevenue: rev, years: yrs,
    minAnnualRevenue: IPO_MIN_ANNUAL_REVENUE_LOCAL, minYears: IPO_MIN_YEARS,
    revenueOk: rev >= IPO_MIN_ANNUAL_REVENUE_LOCAL, yearsOk: yrs >= IPO_MIN_YEARS,
    ok: rev >= IPO_MIN_ANNUAL_REVENUE_LOCAL && yrs >= IPO_MIN_YEARS,
    text: `needs ${money(S, IPO_MIN_ANNUAL_REVENUE_LOCAL)} annual money taken in and ${IPO_MIN_YEARS} years in business`
  };
}
export function ipoSuccessChance(S, biz) {
  const repeatRate = Number(biz.repeatRate ?? 0.5);
  let chance = IPO_SUCCESS_BASE + (repeatRate - 0.5) * 0.4;
  if (biz.lastPL && biz.lastPL.net > 0) chance += 0.05;
  return clamp(chance, 0.30, 0.90);
}

export function ipoBusiness(S, bizRef, opts = {}) {
  ensureExtendedState(S);
  const biz = ensureExitState(S, resolveBusiness(S, bizRef));
  if (!biz) return { ok: false, msg: 'No business found.' };
  if((biz.growth?.locations||[]).some(l=>l.site))return{ok:false,msg:'Merge separate site records before this exit.'};if((biz.familyCoOwners||[]).some(c=>c.equityPercent>0))return{ok:false,msg:'Resolve family stakes before this exit. Buy back their shares in Money.'};
  if (biz.publicFloat > 0 || biz.ipo?.stage === 'listed') return { ok: false, msg: 'This business is already listed. You cannot repeat its initial public offering.' };
  if ((biz.equityOwned ?? 100) < IPO_FLOAT_PCT) return { ok: false, msg: 'You do not own enough shares for this IPO.' };
  const th = ipoThreshold(S, biz);
  if (!th.ok) {
    const missing = [];
    if (!th.revenueOk) missing.push(`annual money taken in is ${money(S, th.annualRevenue)}, needs ${money(S, IPO_MIN_ANNUAL_REVENUE_LOCAL)}`);
    if (!th.yearsOk) missing.push(`only ${th.years.toFixed(1)} years in business, needs ${IPO_MIN_YEARS}`);
    return {
      ok: false, threshold: th,
      msg: `${biz.name} is too small to list: an IPO ${th.text}. Yours: ${missing.join('; ')}. Grow the business first.`
    };
  }
  const valuation = businessValuation(biz,S);
  const totalCost = Math.max(1000, Math.round(valuation * IPO_COST_RATE));
  const stage1 = Math.round(totalCost / 2);
  const stage2 = totalCost - stage1;
  if ((Number(S.money.cash) || 0) < totalCost) {
    return { ok: false, threshold: th, msg: `An IPO costs ${money(S, totalCost)} in checking and legal fees (5% of the value of about ${aboutMoney(valuation, S.country)}), starting with ${money(S, stage1)} at filing. Keep the full fee available before starting; you do not have the total in cash.` };
  }
  const chance = ipoSuccessChance(S, biz);
  walletMove(S, -stage1, `IPO filing, ${biz.name} (legal fees, stage 1 of 2)`, 'business');
  let success;
  if (opts.force === 'success') success = true;
  else if (opts.force === 'fail') success = false;
  else success = rand(S) < chance;
  if (!success) {
    biz.ipo = { stage: 'failed', year: S.year, month: S.month, costsPaid: stage1, totalCost, chance: Number(chance.toFixed(2)) };
    recordJournal(S, `The IPO of ${biz.name} FAILED. The listing was pulled after ${money(S, stage1)} in legal fees, and that money is gone. A failed listing makes the market doubt the business.`, 'money');
    return {
      ok: true, outcome: 'failed', success: false, chance: Number(chance.toFixed(2)),
      costsPaid: stage1, totalCost,
      msg: `The IPO of ${biz.name} failed (chance was ${Math.round(chance * 100)}%). The ${money(S, stage1)} spent on legal fees is gone.`
    };
  }
  walletMove(S, -stage2, `IPO checking the risk, ${biz.name} (stage 2 of 2)`, 'business');
  const payout = Math.round(valuation * IPO_FLOAT_PCT / (biz.equityOwned ?? 100));
  walletMove(S, payout, `IPO, sold ${IPO_FLOAT_PCT}% of ${biz.name} to the public`, 'business');
  biz.equityOwned = Math.max(0, (biz.equityOwned ?? 100) - IPO_FLOAT_PCT);
  biz.publicFloat = IPO_FLOAT_PCT;
  biz.ipo = { stage: 'listed', year: S.year, month: S.month, costsPaid: totalCost, totalCost, payout, chance: Number(chance.toFixed(2)) };
  recordJournal(S, `${biz.name} listed on the stock market, ${IPO_FLOAT_PCT}% sold to the public for ${money(S, payout)} (costs ${money(S, totalCost)} in checking and legal fees). You still run the business, now with ${IPO_FLOAT_PCT}% of it owned by public part-owners. Your stake is ${Math.round(biz.equityOwned)}%, worth about ${aboutMoney(Math.round(companyStakeWorth(S, biz)), S.country)}.`, 'milestone');
  return {
    ok: true, outcome: 'listed', success: true, chance: Number(chance.toFixed(2)),
    costsPaid: totalCost, totalCost, payout, publicFloat: IPO_FLOAT_PCT,
    msg: `${biz.name} is now listed. You sold ${IPO_FLOAT_PCT}% for ${money(S, payout)} (fees ${money(S, totalCost)}). You still run the business.`
  };
}

/* ============================================================================
   §6 — FRANCHISE
   Threshold (stated on screen and in every refusal): level 3+ AND
   12 months trading AND 6 profitable months in a row AND 60% repeat
   customers. Each franchisee pays an upfront fee (3x monthly
   revenue, held in the business's retained cash — NOT personal cash)
   and a monthly royalty of 5% of monthly revenue. The royalty is a real
   P&L line: franchiseIncome(S, biz) is what the coordinator wires into
   computeBusinessMonth. A bad franchisee damages the brand (repeat
   customers −6%); revoking the franchise stops the income from that
   franchisee and wins back +3% repeat customers at once, the rest
   recovering over time.
   ========================================================================== */
export function franchiseThreshold(S, biz) {
  const level = Number(biz.level) || 1;
  const months = monthsInBusiness(S, biz);
  const profitable = consecutiveProfitableMonths(biz);
  const repeatRate = Number(biz.repeatRate ?? 0.5);
  /* The name is the thing a franchisee buys, so it is the gate: brand value has to be four times where every business
     starts before anyone else may trade under it. */
  const brand = Number(biz.brandValue ?? 1000) || 1000;
  return {
    level, monthsInBusiness: months, profitableMonths: profitable, repeatRate, brand,
    minLevel: FRANCHISE_MIN_LEVEL, minMonths: FRANCHISE_MIN_MONTHS,
    minProfitableMonths: FRANCHISE_MIN_PROFITABLE_MONTHS, minRepeatRate: FRANCHISE_MIN_REPEAT_RATE,
    minBrand: FRANCHISE_MIN_BRAND,
    levelOk: level >= FRANCHISE_MIN_LEVEL, monthsOk: months >= FRANCHISE_MIN_MONTHS,
    profitableOk: profitable >= FRANCHISE_MIN_PROFITABLE_MONTHS, repeatRateOk: repeatRate >= FRANCHISE_MIN_REPEAT_RATE,
    brandOk: brand >= FRANCHISE_MIN_BRAND,
    ok: level >= FRANCHISE_MIN_LEVEL && months >= FRANCHISE_MIN_MONTHS
      && profitable >= FRANCHISE_MIN_PROFITABLE_MONTHS && repeatRate >= FRANCHISE_MIN_REPEAT_RATE
      && brand >= FRANCHISE_MIN_BRAND,
    text: `needs level ${FRANCHISE_MIN_LEVEL}, ${FRANCHISE_MIN_MONTHS} months trading, ${FRANCHISE_MIN_PROFITABLE_MONTHS} profitable months in a row, ${Math.round(FRANCHISE_MIN_REPEAT_RATE * 100)}% repeat customers and a name people know (brand ${FRANCHISE_MIN_BRAND})`
  };
}
export function franchiseIncome(S, biz) {
  if (!biz) return 0;
  const list = Array.isArray(biz.franchisees) ? biz.franchisees : [];
  return list.filter(f => f.status !== 'revoked').reduce((sum, f) => sum + (Number(f.monthlyRoyalty) || 0), 0);
}

export function franchiseBusiness(S, bizRef, opts = {}) {
  ensureExtendedState(S);
  const biz = ensureExitState(S, resolveBusiness(S, bizRef));
  if (!biz) return { ok: false, msg: 'No business found.' };
  const th = franchiseThreshold(S, biz);
  if (!th.ok) {
    const missing = [];
    if (!th.levelOk) missing.push(`level ${th.level}, needs level ${FRANCHISE_MIN_LEVEL}`);
    if (!th.monthsOk) missing.push(`only ${th.monthsInBusiness} months trading, needs ${FRANCHISE_MIN_MONTHS}`);
    if (!th.profitableOk) missing.push(`only ${th.profitableMonths} profitable months in a row, needs ${FRANCHISE_MIN_PROFITABLE_MONTHS}`);
    if (!th.repeatRateOk) missing.push(`only ${Math.round(th.repeatRate * 100)}% repeat customers, needs ${Math.round(FRANCHISE_MIN_REPEAT_RATE * 100)}%`);
    if (!th.brandOk) missing.push(`a brand of ${money(S, th.brand)}, needs ${money(S, FRANCHISE_MIN_BRAND)}`);
    return {
      ok: false, threshold: th,
      msg: `${biz.name} is not proven enough to brand licence: franchising ${th.text}. Yours: ${missing.join('; ')}.`
    };
  }
  if (biz.franchisees.length >= FRANCHISE_MAX) {
    return { ok: false, threshold: th, msg: `${biz.name} already has ${FRANCHISE_MAX} franchisees. The most the brand can support right now.` };
  }
  const fee = Math.max(10000, Math.round((Number(biz.monthlyRev) || 0) * 3));
  const monthlyRoyalty = Math.max(100, Math.round((Number(biz.monthlyRev) || 0) * FRANCHISE_ROYALTY_RATE));
  const names = franchiseeNamesFor(S.country);
  const name = opts.name || names[Math.floor(rand(S) * names.length)];
  const franchisee = {
    id: nextId(S, 'fran'), name, status: 'good',
    fee, monthlyRoyalty, sinceYear: S.year, sinceMonth: S.month
  };
  biz.franchisees.push(franchisee);
  biz.retainedCash = Math.round((biz.retainedCash || 0) + fee);
  recordLedgerEntry(S, 0, `Franchise fee, ${name} paid ${money(S, fee)} to ${biz.name}, held in retained cash (not personal cash)`, 'business', 'business');
  recordJournal(S, `${name} opened a brand licence of ${biz.name}, ${money(S, fee)} brand licence fee held in the business's retained cash, plus ${money(S, monthlyRoyalty)} a month in royalties (5% of monthly money taken in, a real P&L line).`, 'money');
  return {
    ok: true, franchisee, fee, monthlyRoyalty, monthlyIncome: franchiseIncome(S, biz),
    retainedCash: biz.retainedCash,
    msg: `${name} franchised ${biz.name}: ${money(S, fee)} fee held in retained cash, and ${money(S, monthlyRoyalty)} a month in royalties.`
  };
}

/* A franchisee goes bad: repeat customers fall at once. Call this when
   the coordinator's monthly tick decides a franchisee has damaged the
   brand (or directly, as the verify script does). The damage stops only
   when the franchise is revoked. */
export function franchiseeGoesBad(S, bizRef, franchiseeId) {
  ensureExtendedState(S);
  const biz = ensureExitState(S, resolveBusiness(S, bizRef));
  if (!biz) return { ok: false, msg: 'No business found.' };
  const f = (biz.franchisees || []).find(x => x.id === (franchiseeId || (biz.franchisees[0] && biz.franchisees[0].id)));
  if (!f) return { ok: false, msg: `${biz.name} has no person who bought the brand shop to go bad.` };
  if (f.status === 'bad') return { ok: false, msg: `${f.name} is already damaging the brand, revoke the brand licence to stop it.` };
  const repeatBefore = Number(biz.repeatRate ?? 0.5);
  f.status = 'bad';
  biz.repeatRate = clamp(repeatBefore - FRANCHISE_BAD_REPEAT_COST, 0, 1);
  recordJournal(S, `${f.name}'s brand licence of ${biz.name} is damaging the brand, dirty place, rude staff, customers complaining online. Repeat customers fell ${Math.round(repeatBefore * 100)}% → ${Math.round(biz.repeatRate * 100)}% (−${Math.round(FRANCHISE_BAD_REPEAT_COST * 100)}%). Revoke the brand licence to stop the damage.`, 'money');
  return {
    ok: true, franchisee: f, repeatRateBefore: repeatBefore, repeatRateAfter: biz.repeatRate,
    msg: `${f.name} is damaging the ${biz.name} brand, repeat customers ${Math.round(repeatBefore * 100)}% → ${Math.round(biz.repeatRate * 100)}%. Revoke the brand licence to stop it.`
  };
}

export function revokeFranchise(S, bizRef, franchiseeId) {
  ensureExtendedState(S);
  const biz = ensureExitState(S, resolveBusiness(S, bizRef));
  if (!biz) return { ok: false, msg: 'No business found.' };
  const idx = (biz.franchisees || []).findIndex(x => x.id === franchiseeId);
  if (idx < 0) return { ok: false, msg: 'That person who bought the brand shop is not franchising this business.' };
  const f = biz.franchisees[idx];
  const repeatBefore = Number(biz.repeatRate ?? 0.5);
  const incomeBefore = franchiseIncome(S, biz);
  f.status = 'revoked';
  biz.franchisees.splice(idx, 1);
  biz.repeatRate = clamp(repeatBefore + FRANCHISE_REVOKE_REPEAT_RECOVERY, 0, 1);
  biz.brandRecoveryNote = `Franchise revoked ${S.month}/${S.year}, repeat customers recovering over the following months.`;
  const incomeAfter = franchiseIncome(S, biz);
  recordJournal(S, `Revoked ${f.name}'s brand licence of ${biz.name}. The ${money(S, f.monthlyRoyalty)} a month in royalties from them stops, and repeat customers recover ${Math.round(repeatBefore * 100)}% → ${Math.round(biz.repeatRate * 100)}% (+${Math.round(FRANCHISE_REVOKE_REPEAT_RECOVERY * 100)}%) at once, the rest over the following months.`, 'money');
  return {
    ok: true, franchisee: f, incomeBefore, incomeAfter,
    repeatRateBefore: repeatBefore, repeatRateAfter: biz.repeatRate,
    msg: `Revoked ${f.name}'s brand licence, their ${money(S, f.monthlyRoyalty)}/month in royalties stops, repeat customers ${Math.round(repeatBefore * 100)}% → ${Math.round(biz.repeatRate * 100)}% and recovering.`
  };
}

/* ============================================================================
   §7 — CASH: withdraw vs reinvest (retained cash ONLY — see header).
   ========================================================================== */
export function withdrawBusinessCash(S, bizRef, amount) {
  ensureExtendedState(S);
  const biz = ensureExitState(S, resolveBusiness(S, bizRef));
  if (!biz) return { ok: false, msg: 'No business found.' };
  const amt = Math.round(Number(amount) || 0);
  const retained = Math.round(biz.retainedCash || 0);
  if (amt <= 0) return { ok: false, msg: `Withdraw how much? Retained cash in ${biz.name} is ${money(S, retained)}. This is retained cash, NOT the monthly P&L (which already landed in your household).` };
  if (amt > retained) {
    return { ok: false, msg: `Cannot withdraw ${money(S, amt)}, ${biz.name} holds only ${money(S, retained)} in retained cash. This is retained cash, NOT the monthly P&L (which already landed in your household).` };
  }
  if((biz.familyCoOwners||[]).length)return{ok:false,msg:'Retained cash belongs to all part-owners. Use a council distribution, not a personal withdrawal.'};
  /* Weak9-B: splitting one withdrawal into a hundred small ones used
     to restart the personal bands every time and shave the tax. The
     month's withdrawals stack: this one is taxed as the top slice of
     everything withdrawn this month. */
  const wIdx = S.year * 12 + S.month;
  const prior = biz.withdrawalTaxMonth && biz.withdrawalTaxMonth.idx === wIdx ? Math.max(0, Number(biz.withdrawalTaxMonth.total) || 0) : 0;
  const taxOn = x => Math.round(computeBusinessTax(S, x, biz.country || S.country, biz.figuresCurrency || biz.country || S.country).tax || 0);
  const taxInfo = computeBusinessTax(S, prior + amt, biz.country || S.country, biz.figuresCurrency || biz.country || S.country);
  const tax = Math.max(0, taxOn(prior + amt) - taxOn(prior));
  biz.withdrawalTaxMonth = { idx: wIdx, total: prior + amt };
  const net = amt - tax;
  biz.retainedCash = retained - amt;
  walletMove(S, amt, `Withdrew ${money(S, amt)} retained cash from ${biz.name}`, 'business');
  if (tax > 0) walletMove(S, -tax, `${taxInfo.label}, withdrawal from ${biz.name}`, 'business');
  recordJournal(S, `Withdrew ${money(S, amt)} of retained cash from ${biz.name}: tax ${money(S, tax)} under ${countryNameInSentence(S.country)} brackets, ${money(S, net)} landed in your cash. This was retained cash: NOT the monthly P&L, which already landed in your household. ${money(S, biz.retainedCash)} stays in the business.`, 'money');
  return {
    ok: true, gross: amt, tax, net, retainedCashAfter: biz.retainedCash,
    taxLabel: taxInfo.label,
    msg: `Withdrew ${money(S, amt)} retained cash from ${biz.name}, tax ${money(S, tax)} (${getCountry(S.country).name} brackets), ${money(S, net)} in your cash. This is retained cash, NOT the monthly P&L (which already landed).`
  };
}

export function reinvestBusinessCash(S, bizRef, amount) {
  ensureExtendedState(S);
  const biz = ensureExitState(S, resolveBusiness(S, bizRef));
  if (!biz) return { ok: false, msg: 'No business found.' };
  const amt = Math.round(Number(amount) || 0);
  if (amt <= 0) return { ok: false, msg: 'Reinvest how much? Name an amount of your own cash to put into the business.' };
  if ((Number(S.money.cash) || 0) < amt) {
    return { ok: false, msg: `Cannot reinvest ${money(S, amt)}, you have ${money(S, S.money.cash)} in cash.` };
  }
  const base = Math.max(1000, Number(biz.monthlyRev) || 0);
  const lift = Math.min(0.25, amt / (base * 4));
  const boost = 1 + lift;
  /* Weak9-B: reinvested cash used to sit in retained cash, withdrawable
     and counted in the sale price at face value, AND buy a month of
     +25% takings — the same money earning and staying whole, every
     month. Reinvesting spends it: half becomes stock and equipment
     the business carries as capital, half is spent getting trade
     (ads, fit-out, training) and is gone. The boost is what it buys. */
  const toCapital = Math.round(amt / 2);
  const spentOnGrowth = amt - toCapital;
  walletMove(S, -amt, `Reinvested ${money(S, amt)} of personal cash into ${biz.name}`, 'business');
  biz.capitalInvested = Math.round((Number(biz.capitalInvested) || 0) + toCapital);
  biz.reinvestBoost = boost;
  recordJournal(S, `Reinvested ${money(S, amt)} of your own cash into ${biz.name}: ${money(S, toCapital)} went into stock and equipment the business now carries, ${money(S, spentOnGrowth)} was spent getting trade, and next month's money taken in grows ×${boost.toFixed(2)} (the boost is used once, next month only). The money is spent, not parked — it does not sit in retained cash to withdraw.`, 'money');
  return {
    ok: true, amount: amt, retainedCash: Math.round(biz.retainedCash || 0), capitalInvested: biz.capitalInvested, toCapital, spentOnGrowth, boost,
    msg: `Reinvested ${money(S, amt)} into ${biz.name}: ${money(S, toCapital)} into stock and equipment, ${money(S, spentOnGrowth)} spent getting trade, next month's money taken in ×${boost.toFixed(2)}. The money is spent, not parked in retained cash.`
  };
}

/* The multiplier the coordinator wires into next month's P&L revenue.
   1 when nothing was reinvested. */
export function reinvestBoost(S, bizRef) {
  const biz = resolveBusiness(S, bizRef);
  if (!biz) return 1;
  const b = Number(biz.reinvestBoost);
  return (Number.isFinite(b) && b >= 1) ? b : 1;
}
/* Consume the boost after the month it applied to — one month only. */
export function consumeReinvestBoost(S, bizRef) {
  const biz = resolveBusiness(S, bizRef);
  if (!biz) return 1;
  const b = reinvestBoost(S, biz);
  biz.reinvestBoost = 1;
  return b;
}

/* ============================================================================
   Render helpers (HTML strings — the coordinator wires them into views.js;
   this file never touches views.js). Buttons carry data-action names the
   coordinator's main.js handler maps to the functions above.
   ========================================================================== */
export function renderExitsHtml(S, biz) {
  if (!biz) return '';
  const b = ensureExitState(S, biz);
  if (!b) return '';
  const valuation = businessValuation(b,S);
  const th = ipoThreshold(S, b);
  const fth = franchiseThreshold(S, b);
  const mgr = b.manager;
  const offer = b.exitOffer && b.exitOffer.kind === 'trade' ? b.exitOffer : null;
  const ipoLine = th.ok
    ? `Big enough to list. An IPO ${th.text}. Yours: annual money taken in ${money(S, th.annualRevenue)}, ${th.years.toFixed(1)} years in business. Listing costs 5% of value, with a 1,000 local-currency minimum (${money(S, Math.max(1000, Math.round(valuation * IPO_COST_RATE)))}), sells ${IPO_FLOAT_PCT}% of the business, and can fail.`
    : `Too small to list. An IPO ${th.text}. Yours: ${money(S, th.annualRevenue)} a year, ${th.years.toFixed(1)} years.`;
  /* EACH REQUIREMENT WITH HIS OWN FIGURE BESIDE IT. The line listed a "Yours" tail that left out the brand (his 1,160
     against a 4,000 need) and printed "60% repeat customers" as a need while he already had 62%. Every requirement now
     carries what he has, and the ones he already clears are ticked, so a cleared need cannot read as a missing one. */
  const franReqs = [
    [`level ${fth.minLevel}`, `level ${fth.level}`, fth.levelOk],
    [`${fth.minMonths} months trading`, `${fth.monthsInBusiness} months`, fth.monthsOk],
    [`${fth.minProfitableMonths} profitable months in a row`, `${fth.profitableMonths}`, fth.profitableOk],
    [`${Math.round(fth.minRepeatRate * 100)}% repeat customers`, `${Math.round(fth.repeatRate * 100)}%`, fth.repeatRateOk],
    [`a brand of ${money(S, fth.minBrand)}`, money(S, fth.brand), fth.brandOk]
  ].map(([need, yours, ok]) => `${ok ? '✓ ' : ''}${need} (yours ${yours})`).join(', ');
  const franLine = fth.ok
    ? `Proven enough to brand licence: ${franReqs}. Each person who bought the brand shop pays ${money(S, Math.max(10000, Math.round(b.monthlyRev * 3)))} up front plus 5% of monthly money taken in (${money(S, Math.round(b.monthlyRev * FRANCHISE_ROYALTY_RATE))}/month).`
    : `Not proven enough to brand licence: ${franReqs}.`;
  const franRows = (b.franchisees || []).map(f => `
      <div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;">
        <span>${esc(f.name)}, ${f.status === 'bad' ? '<strong>damaging the brand</strong>' : 'in good standing'} · ${money(S, f.monthlyRoyalty)}/mo royalties</span>
        <span>${f.status === 'bad' ? `<button class="btn btn-sm" data-action="biz-revoke-franchise" data-biz="${esc(b.id)}" data-franchisee="${esc(f.id)}">Take back the brand licence</button>` : ''}</span>
      </div>`).join('');
  return `
  <div class="biz-exits-section" style="margin-top:10px;">
    <h4>Exits, sell the business, list it, or sell the right to use the brand</h4>
    <div class="muted" style="margin-bottom:6px;">Value: about <strong>${aboutMoney(valuation, S.country)}</strong> (your ownership share of the greater of half the capital invested or 2.4× annual net profit, plus retained cash; unpaid bills settle on exit).</div>
    <div style="margin-bottom:8px;">
      <strong>Trade sale.</strong> ${offer ? esc(offer.reason) + (offer.negotiated ? ` Counter: about <strong>${aboutMoney(offer.counter, S.country)}</strong>.` : '') : 'A buyer will offer above or below the value, depending on the business\'s health and the market.'}
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">
        <button class="btn btn-sm" data-action="biz-trade-offer" data-biz="${esc(b.id)}">Get a trade-sale offer</button>
        ${offer && !offer.negotiated ? `<button class="btn btn-sm" data-action="biz-trade-negotiate" data-biz="${esc(b.id)}">Negotiate (one round)</button>` : ''}
        ${offer ? `<button class="btn btn-sm" data-action="biz-trade-accept" data-biz="${esc(b.id)}">Accept ${money(S, offer.counter ?? offer.offer)}</button>` : ''}
      </div>
    </div>
    <div>
      <strong>Franchise.</strong> ${esc(franLine)}
      ${franRows ? `<div style="margin-top:4px;">${franRows}</div>` : ''}
      ${fth.ok && b.franchisees.length < FRANCHISE_MAX ? `<div style="margin-top:4px;"><button class="btn btn-sm" data-action="biz-franchise" data-biz="${esc(b.id)}">Add a shop under your brand</button></div>` : ''}
      ${b.franchisees.length > 0 ? `<div class="muted">Franchise income: ${money(S, franchiseIncome(S, b))}/month (a real P&amp;L line).</div>` : ''}
    </div>
  </div>`;
}

export function renderCashHtml(S, biz) {
  if (!biz) return '';
  const b = ensureExitState(S, biz);
  const retained = Math.round(b.retainedCash || 0);
  const boost = reinvestBoost(S, b);
  const taxOnFull = retained > 0 ? computeBusinessTax(S, retained, biz.country || S.country, biz.figuresCurrency || biz.country || S.country).tax : 0;
  return `
  <div class="biz-cash-section" style="margin-top:10px;">
    <h4>Business cash, withdraw or reinvest</h4>
    <div class="muted" style="margin-bottom:6px;">Retained cash in ${esc(b.name)}: <strong>${money(S, retained)}</strong>. This is retained cash, money you put in, or brand licence fees held in the business. It is <strong>NOT</strong> the monthly profit &amp; loss, which already landed in your household money record, net of tax. Withdrawing it is taxed again, under ${esc(countryNameInSentence(S.country))}} brackets.</div>
    <div class="muted" style="margin-bottom:6px;">${retained > 0 ? `Withdrawing all ${money(S, retained)} would cost ${money(S, taxOnFull)} in tax, leaving ${money(S, retained - taxOnFull)}.` : 'Nothing retained yet, reinvest some of your own cash, or take a brand licence fee, to build retained cash.'} ${boost > 1 ? `Next month's money taken in is boosted ×${boost.toFixed(2)} from your last reinvestment.` : ''}</div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px;">
      <label class="muted">Withdraw <input type="number" data-cash-amount="withdraw" value="${retained}" min="0" max="${retained}" style="width:130px"> (taxed)</label>
      <button class="btn btn-sm" data-action="biz-withdraw-cash" data-biz="${esc(b.id)}">Withdraw</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px;">
      <label class="muted">Reinvest <input type="number" data-cash-amount="reinvest" value="${Math.round((Number(b.monthlyRev) || 0) * 0.25)}" min="0" style="width:130px"> of your own cash (lifts next month's money taken in)</label>
      <button class="btn btn-sm" data-action="biz-reinvest-cash" data-biz="${esc(b.id)}">Reinvest</button>
    </div>
  </div>`;
}
