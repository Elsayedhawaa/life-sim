/* One record, one country. A business, property, unit or debt carries the
   country its money is in; readers used to re-derive it with a fresh
   `record.country || S.country || 'egy'` chain in every file, so the same
   record priced in Egypt in one reader, the player's country in another,
   and 1:1 against household cash in a third. These are the only chains:
   the record's own country first, the household's for a legacy record that
   predates the field, and missingCountry() (strict in tests, labelled in
   play) when neither exists. Never a silent Egypt, never a silent USA. */
import { missingCountry } from '../data/countries.js';
import { convertCurrency } from '../data/economy.js';

export function countryOfRecord(S, record) {
  return (record && record.country) || (S && S.country) || missingCountry();
}

/* The money a record books in: its figures currency, else its country. */
export function bookCountryOf(S, record) {
  return (record && record.figuresCurrency) || countryOfRecord(S, record);
}

/* Stamp a legacy record with the household country the first time a reader
   has to assume it, so a later move cannot silently reprice the record.
   Returns the record's country either way. */
export function stampRecordCountry(S, record) {
  if (record && !record.country && S && S.country) record.country = S.country;
  return countryOfRecord(S, record);
}

/* An amount in a record's own money, as household money. Identity when the
   record is in the household's country, so same-country figures never move. */
export function householdAmount(S, amount, fromCountry) {
  const n = Number(amount) || 0;
  if (!fromCountry || !S || fromCountry === S.country) return Math.round(n);
  return Math.round(convertCurrency(n, fromCountry, S.country, S.year));
}

/* The inverse: household money as an amount in the record's own money. */
export function recordAmount(S, amount, toCountry) {
  const n = Number(amount) || 0;
  if (!toCountry || !S || toCountry === S.country) return Math.round(n);
  return Math.round(convertCurrency(n, S.country, toCountry, S.year));
}

/* Full review A: a credit card's limit and balance are in the card's own
   country's money, stamped at opening. Every reader converts at read
   time: a 17,000 GBP limit held by a player now in Egypt reads as its
   EGP figure, never as 17,000 EGP and never re-priced by a move. */
export function cardLimitInPlayerMoney(S, cc) {
  return householdAmount(S, Number(cc?.limit) || 0, countryOfRecord(S, cc));
}
export function cardBalanceInPlayerMoney(S, cc) {
  return householdAmount(S, Number(cc?.balance) || 0, countryOfRecord(S, cc));
}
export function cardAvailableInPlayerMoney(S, cc) {
  return Math.max(0, householdAmount(S, (Number(cc?.limit) || 0) - (Number(cc?.balance) || 0), countryOfRecord(S, cc)));
}
