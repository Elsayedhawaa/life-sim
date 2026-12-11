import { moneyEvent, recordJournal } from '../core/schema.js';
import { formatMoney } from '../data/countries.js';
import { convertCurrency } from '../data/economy.js';

/* Loans between the player and people in their life are read from the
   player's own recorded choice: cash that actually left the wallet in the
   resolved request. Nothing is assumed from the event having appeared. */
export function loanFromOutcome(S, eventId) {
  const o = S?.eventOutcomes?.[eventId];
  if (!o || !(Number(o.cashDelta) < 0)) return null;
  const settled = S.loanSettlements?.[eventId] || null;
  const months = (S.year - o.year) * 12 + (S.month - o.month);
  return { eventId, amount: Math.round(-o.cashDelta), months, settled, borrowerId: o.borrowerId || (Object.values(o.participants || {}).length === 1 ? Object.values(o.participants)[0] : null) };
}
export function loanOutstanding(S, eventId, minMonths = 0) {
  const l = loanFromOutcome(S, eventId);
  return !!l && !l.settled && l.months >= minMonths;
}
export function settleLoan(S, eventId, how) {
  S.loanSettlements ??= {};
  if (!S.loanSettlements[eventId]) S.loanSettlements[eventId] = { how, year: S.year, month: S.month };
}

/* The shop uncle dies with the player's stake still in his shop. A stake
   is a claim on the partnership, not a gift that vanishes with him: his
   estate settles it at the recorded amount (principal only, no profit is
   invented for a shop whose books were never kept). His recorded savings
   pay first and are actually deducted; whatever the savings cannot cover
   is bought out by the heirs who take the shop, or comes from selling the
   shop with the estate when no heir is on record — the shop itself is
   the consideration, so no money appears from nowhere. The stake record,
   the loan ledger and the journal all close on the same settlement, and
   a stake already settled (buyout, write-off, an old save whose loan
   ledger closed before the stake record carried an outcome) is never
   paid twice. Returns the settlement, or null when there was nothing
   open to settle. */
export function settleShopUncleEstate(S, person) {
  const rec = S?.extendedKin?.shopUncle;
  if (!rec || !person || rec.personId !== person.id || person.alive) return null;
  if (rec.outcome) return null;
  const prior = S.loanSettlements?.ev_family_uncle_investment;
  if (prior) {
    /* Settled in the loan ledger before the stake record said so: sync
       the business record, move no money. */
    rec.outcome = 'settled before his death';
    rec.returned = Number(rec.returned) || 0;
    rec.settledYear = prior.year;
    return null;
  }
  const stakeCountry = rec.country || S.country;
  const amount = Math.round(Number(rec.amount) > 0 ? Number(rec.amount)
    : (loanFromOutcome(S, 'ev_family_uncle_investment')?.amount || 0));
  const uncleName = person.firstName || rec.firstName || 'your uncle';
  if (!(amount > 0)) {
    rec.outcome = 'closed with his estate, no stake amount on record';
    rec.returned = 0;
    rec.settledYear = S.year;
    settleLoan(S, 'ev_family_uncle_investment', 'estate_no_amount_recorded');
    recordJournal(S, `Your uncle ${uncleName}'s estate was settled; no stake amount was on record, so nothing was paid back to you.`, 'family');
    return { amount: 0, paidFromEstate: 0, paidFromShop: 0, heirIds: [] };
  }
  const residence = person.residenceCountry || stakeCountry;
  const estateCash = Math.max(0, Math.round(convertCurrency(
    Math.max(0, Number(person.career?.savingsLocal) || 0), residence, stakeCountry, S.year)));
  const paidFromEstate = Math.min(amount, estateCash);
  const paidFromShop = amount - paidFromEstate;
  const heirs = [...new Set([person.spouseId, ...(person.spouseIds || []),
    ...Object.values(S.people || {}).filter((x) => x && (x.parentIds || []).includes(person.id)).map((x) => x.id)])]
    .map((id) => id && S.people?.[id]).filter((x) => x && x.alive && x.id !== 'player');
  if (paidFromEstate > 0 && person.career) {
    person.career.savingsLocal = Math.max(0, (Number(person.career.savingsLocal) || 0)
      - Math.round(convertCurrency(paidFromEstate, stakeCountry, residence, S.year)));
  }
  rec.outcome = paidFromShop === 0 ? 'settled from his estate after his death'
    : heirs.length ? 'bought out by his heirs after his death'
    : 'settled from his estate and the shop after his death';
  rec.returned = amount;
  rec.settledYear = S.year;
  rec.estateSettlement = { paidFromEstate, paidFromShop, heirIds: heirs.map((x) => x.id), year: S.year, month: S.month };
  settleLoan(S, 'ev_family_uncle_investment', 'estate_settlement');
  const paidPlayer = Math.round(convertCurrency(amount, stakeCountry, S.country, S.year));
  const stakeText = formatMoney(amount, stakeCountry);
  const who = paidFromShop === 0 ? `Your uncle ${uncleName}'s estate settled your ${stakeText} stake in his shop`
    : heirs.length ? `${heirs.map((x) => x.firstName).join(' and ')}, taking over your uncle ${uncleName}'s shop, bought out your ${stakeText} stake${paidFromEstate > 0 ? ` with his estate covering ${formatMoney(paidFromEstate, stakeCountry)} of it` : ''}`
    : `Your uncle ${uncleName}'s shop was sold with his estate, settling your ${stakeText} stake${paidFromEstate > 0 ? `, his savings covering ${formatMoney(paidFromEstate, stakeCountry)} of it` : ''}`;
  moneyEvent(S, paidPlayer, {
    label: `Estate settlement of stake in uncle ${uncleName}'s shop`,
    category: 'money', journalCategory: 'family',
    line: (m) => `${who}; you received ${m}.`
  });
  return { amount, paidFromEstate, paidFromShop, heirIds: heirs.map((x) => x.id) };
}
