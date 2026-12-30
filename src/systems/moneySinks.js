/* Money sinks — the costs of having money, settled monthly.
   Balance probes (scripts/bug-hunt-lib.mjs runBalanceProbes,
   docs/BALANCE-MONEY-SINKS.md) measured the hole this fills: an idle
   rich household in Egypt GREW its liquid wealth about 2.7%/yr doing
   nothing (savings interest outran the living basket), and a cafe
   returned 50-193% of its launch capital in its first year in 2025
   across eight countries. Wealth had almost no carrying cost.

   Six sinks, each tied to a record the game already keeps, none of
   them a second charge for something already billed:
   - maintenance: repairs/upkeep reserve on owned homes (0.8%/yr of
     value, the usual 1%-rule neighbourhood) and storage/insurance on
     appreciating collectibles (0.5%/yr). Building service charges,
     property tax, home insurance and car upkeep/fuel/insurance are
     already settled elsewhere and are NOT in here. Unpaid
     maintenance is not forgiven and does not become bank debt: it
     becomes a backlog that next month's quote carries, and the
     home's condition falls while it stands.
   - lifestyle creep: spending that grows with income/wealth beyond
     the chosen lifestyle standard (the basket already prices the
     standard itself). Frugal households creep least; lavish ones
     already pay through the basket, so they creep less again.
   - taxes/fees: accountancy, bank and filing costs on liquid wealth
     above five years of the living basket (0.25%/yr of the excess).
     Income tax, business tax and property tax keep their own lines;
     this is the cost of administering wealth, labelled as such.
   - family obligations: a wealthy adult with living parents, adult
     children or siblings is expected to help, beyond any remittance
     already set. The money lands in the recipients' own savings,
     split evenly — it moves, it does not vanish or print.
   - charitable/legacy: only for a player who put charity in their
     will. Giving follows that choice monthly instead of only at
     death; no will percentage, no forced giving.
   - business reinvestment reserve: 10% of a profitable month's net
     (less any growth reinvestment already charged in the shop's
     costs) is kept in the business as equipment capital. It raises
     capitalInvested, whose salvage value is half — so it can never
     be withdrawn whole, and it buys no revenue boost. Only a month
     whose profit actually reached the household can fund it: a
     startup's or construction company's profit already stays on the
     company's own books (its reserve/account), so billing the
     household again would retain the same profit twice, and taking
     it from the company would drain company cash into arrears. The
     reserve also never exceeds what the owner kept from the month.

   Every line is capped by the money actually available after the
   month's essentials, in priority order (maintenance and fees
   before giving and creep), so a sink can never push a household
   into debt or below zero. A poor household with no property, no
   business and no surplus income quotes zero on every line. */
import { convertCurrency } from '../data/economy.js';

const num = v => Math.max(0, Number(v) || 0);
const round = v => Math.round(Number(v) || 0);

/* Liquid wealth in the player's money: cash, savings, certificates.
   Property, cars and business equity are illiquid and carry their
   own lines below; gold is left out (its price moves are its cost). */
export function liquidWealthLocal(S) {
  const m = S.money || {};
  return round(num(m.cash) + num(m.savings)
    + (m.certificates || []).reduce((n, c) => n + num(c.principal), 0));
}

function propertyValueLocal(S, p) {
  if (num(p.valueInPlayerMoney) > 0) return num(p.valueInPlayerMoney);
  if (Array.isArray(p.units) && p.units.length)
    return p.units.reduce((n, u) => n + num(u.valueInPlayerMoney)
      + (num(u.valueInPlayerMoney) ? 0 : convertCurrency(num(u.nativeValue), u.country || p.country || S.country, S.country, S.year)), 0);
  return convertCurrency(num(p.nativeValue), p.country || S.country, S.country, S.year);
}

function familyRecipients(S) {
  const rel = S.relations || {}, people = S.people || {};
  const ids = [rel.fatherId, rel.motherId,
    ...(rel.childIds || []).filter(id => (people[id]?.age ?? 0) >= 18),
    ...(rel.siblingIds || [])];
  return [...new Set(ids)].map(id => people[id]).filter(p => p && p.alive);
}

/* Pure quote: reads state, writes nothing. opts: incomeMonthly (this
   month's settled income), basketMonthly (the household living
   basket at the chosen standard), available (cash the sinks may
   touch after essentials; lines are paid in priority order up to it),
   liquidLocal (liquid wealth at the START of the month — the wealth
   carried through it; measuring after the month's bills would let
   paying a loan or taking a distribution shrink this same month's
   fees, family help and creep), reserveBizIds / reserveCapByBizId
   (the businesses whose profit reached the household this month,
   and what the owner kept from each, in household money). */
export function moneySinkQuote(S, opts = {}) {
  const income = num(opts.incomeMonthly);
  const basket = Math.max(1, num(opts.basketMonthly));
  const annualBasket = basket * 12;
  const liquid = opts.liquidLocal == null ? liquidWealthLocal(S) : round(Math.max(0, Number(opts.liquidLocal) || 0));
  const wealthYears = liquid / annualBasket;
  const lines = [];
  const add = (id, label, amount, detail, extra = {}) => {
    const a = round(amount);
    if (a > 0) lines.push({ id, label, amount: a, due: a, detail, ...extra });
  };

  /* 1. Maintenance reserve on owned homes + collectibles, plus any
     backlog carried from months it could not be paid. */
  const homes = (S.housing?.properties || []).filter(p => p && !p.sold);
  const homeValue = homes.reduce((n, p) => n + propertyValueLocal(S, p), 0);
  const collectibles = (S.inventory || []).filter(i => i && i.appreciates)
    .reduce((n, i) => n + num(i.valueLocal), 0);
  const backlog = num(S.money?.maintenanceBacklogLocal);
  add('maintenance', 'Home repairs and upkeep reserve',
    homeValue * 0.008 / 12 + collectibles * 0.005 / 12 + backlog,
    backlog > 0 ? 'includes repairs put off in earlier months' : 'about 0.8% of home value a year');

  /* 2. Wealth administration fees above five years of basket. */
  add('wealth_fees', 'Accountancy, bank and filing fees',
    Math.max(0, liquid - annualBasket * 5) * 0.0025 / 12,
    'on liquid wealth above five years of living costs');

  /* 3. Business equipment reserve from profitable months only, and
     only where the profit reached the household. A startup (biz.tech)
     or construction company settles on its own books: its profit is
     already retained in the company reserve/account, so a household
     charge would retain it twice and a company charge would drain
     company cash. When the settlement names the businesses that
     paid the household this month (reserveBizIds), a stale lastPL
     from an earlier month reserves nothing either. */
  const reserveIds = opts.reserveBizIds == null ? null : new Set(opts.reserveBizIds);
  for (const biz of (S.career?.businesses || [])) {
    if (!biz || biz.dead) continue;
    if (biz.tech || biz.enterprise?.sector === 'construction'
      || /construction|real_estate|realestate/i.test(String(biz.typeId || ''))) continue;
    if (reserveIds && !reserveIds.has(biz.id)) continue;
    const pl = biz.lastPL;
    if (!pl || !(Number(pl.net) > 0)) continue;
    const book = biz.figuresCurrency || biz.country || S.country;
    const netHome = convertCurrency(Number(pl.net), book, S.country, S.year);
    const already = convertCurrency(num(pl.reinvest), book, S.country, S.year);
    const cap = convertCurrency(num(biz.capitalInvested) * 0.01, book, S.country, S.year);
    const ownerCap = opts.reserveCapByBizId?.[biz.id];
    add('business_reserve', `Equipment replacement reserve, ${biz.name || 'your business'}`,
      Math.min(cap, ownerCap == null ? Infinity : num(ownerCap),
        Math.max(0, netHome * 0.10 - already)),
      'kept in the business for worn equipment', { bizId: biz.id });
  }

  /* 4. Family obligations beyond any remittance already set, and beyond
     Weak30-A standing support already leaving for named kin: the same
     help is never charged twice. */
  const recipients = familyRecipients(S);
  if (wealthYears > 3 && recipients.length) {
    const expected = Math.min(basket * 0.5, liquid * 0.0008);
    const standingSupport = (S.money?.familyMoney?.support || [])
      .filter(s => s && s.status === 'active')
      .reduce((n, s) => n + num(s.monthlyLocal), 0);
    add('family_obligations', 'Help for family who count on you',
      Math.max(0, expected - num(S.money?.remittanceMonthlyLocal) - standingSupport),
      `shared between ${recipients.length} of your family`,
      { recipientIds: recipients.map(p => p.id) });
  }

  /* 5. Charitable giving, only where the will already chose it. */
  const charityPct = Math.min(33, num(S.willPlan?.charityPct));
  if (charityPct > 0) {
    add('charity', 'Charitable giving from your will plan',
      Math.min(charityPct, 10) / 100 * Math.max(0, income - basket)
        + (wealthYears > 15 ? liquid * 0.0005 : 0),
      `${charityPct}% to charity in your will, given monthly`);
  }

  /* 6. Lifestyle creep: the larger of income creep and wealth creep,
     never both. The chosen standard scales it, because the basket
     already charges generous/lavish households for their standard. */
  const modeScale = { frugal: 0.35, comfortable: 1, generous: 0.7, lavish: 0.4 }[S.money?.lifestyleMode] ?? 1;
  const incomeCreep = Math.min(income * 0.25, Math.max(0, income - basket * 2) * 0.06);
  const wealthCreep = wealthYears > 10 ? liquid * 0.0015 : 0;
  add('lifestyle_creep', 'Extra spending as your income grew',
    Math.max(incomeCreep, wealthCreep) * modeScale,
    'subscriptions, eating out, gifts and upgrades that come with the income');

  /* Pay in priority order up to what is actually available. Lines
     keep their due figure so the statement can say what was put off. */
  let remaining = opts.available == null ? Infinity : Math.max(0, round(opts.available));
  for (const line of lines) {
    line.amount = Math.min(line.due, remaining);
    remaining -= line.amount;
  }
  const paid = lines.filter(l => l.amount > 0);
  return {
    lines: paid,
    total: paid.reduce((n, l) => n + l.amount, 0),
    dueTotal: lines.reduce((n, l) => n + l.due, 0),
    liquid, wealthYears: Math.round(wealthYears * 100) / 100,
    unpaidMaintenance: lines.filter(l => l.id === 'maintenance')
      .reduce((n, l) => n + (l.due - l.amount), 0),
  };
}

/* Side effects of the lines actually paid: family money lands in the
   recipients' savings, the business reserve becomes equipment
   capital, charity is totalled, and unpaid maintenance becomes a
   backlog that wears the homes down. Cash itself moves through the
   settlement's walletMove lines, never here. */
export function applyMoneySinkEffects(S, quote) {
  for (const line of quote.lines) {
    if (line.id === 'family_obligations' && line.recipientIds?.length) {
      const share = line.amount / line.recipientIds.length;
      for (const id of line.recipientIds) {
        const p = S.people?.[id];
        if (!p || !p.alive) continue;
        p.career = p.career || {};
        p.career.savingsLocal = round(num(p.career.savingsLocal)
          + convertCurrency(share, S.country, p.residenceCountry || S.country, S.year));
      }
    } else if (line.id === 'business_reserve' && line.bizId) {
      const biz = (S.career?.businesses || []).find(b => b && b.id === line.bizId);
      if (biz) {
        const book = biz.figuresCurrency || biz.country || S.country;
        biz.capitalInvested = round(num(biz.capitalInvested)
          + convertCurrency(line.amount, S.country, book, S.year));
        biz.equipmentReserveTotal = round(num(biz.equipmentReserveTotal)
          + convertCurrency(line.amount, S.country, book, S.year));
      }
    } else if (line.id === 'charity') {
      S.money.charityGivenTotal = round(num(S.money.charityGivenTotal) + line.amount);
      /* Weak25-D: the same total the giving card reads back. */
      if (S.giving && typeof S.giving === 'object')
        S.giving.totalDonatedLocal = round(num(S.giving.totalDonatedLocal) + line.amount);
    }
  }
  S.money.maintenanceBacklogLocal = round(quote.unpaidMaintenance || 0);
  if (quote.unpaidMaintenance > 0) {
    for (const p of (S.housing?.properties || [])) {
      if (!p || p.sold) continue;
      const wear = (target) => {
        if (typeof target.conditionPct === 'number')
          target.conditionPct = Math.max(40, target.conditionPct - 1);
      };
      wear(p);
      for (const u of (p.units || [])) wear(u);
    }
  }
  S.money.moneySinkTotal = round(num(S.money.moneySinkTotal) + quote.total);
  return quote;
}
