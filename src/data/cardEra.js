/* v423 CARD ERA (design calls mine, disclosed). One table says when each named card product, tier and country first had cards.
   Every card surface reads cardsOnOffer(S) / cardSpecForOpen(S, id): there is no second list, so a card added to V1_CREDIT_CARDS
   without a year entry fails w438 instead of leaking into 1975.
   ANCHORED (known launch): usa chase_sapphire 2016, capital_venture_x 2021, citi_double 2014, discover_it 2013, gbr barclaycard_avios 2022,
   monzo_flex 2021, fab_cashback_infinite 2017 (First Abu Dhabi Bank formed 2017), bunq cards 2015, Hello bank 2013, Egypt first card 1992
   (Banque Misr, per the brief), Visa Infinite 2003, Mastercard World Elite 2006.
   Chase Freedom Unlimited 2016 (the plain Chase Freedom of 2009 is a different card, so it is not shown before 2016). Europe first-card year 1970 is tuning: Eurocard dates to 1964 and Sweden had a card system from 1962.
   TUNING ("safe later year"): every other year below is a deliberately late estimate, never earlier than the product plausibly existed. */
import { unknownCountryStrict, warnUnknownCountryOnce } from './countries.js';
export const CARD_COUNTRY_FIRST = { usa: 1958, gbr: 1966, can: 1968, fra: 1967, jpn: 1961, aus: 1974, deu: 1970, ita: 1970, nld: 1970, sgp: 1980, bra: 1990, ind: 1995, che: 1970, swe: 1970, tur: 1990, egy: 1992, sau: 1995, uae: 1995 };
export const CARD_TIER_FIRST = { classic: 0, gold: 1985, platinum: 1990, infinite: 2003, islamic: 1995 };
export const CARD_AVAILABLE_FROM = {
  cib_classic: 1995, cib_titanium: 2005, cib_wealth: 2008, nbe_classic: 1995, nbe_platinum: 2000, nbe_world_elite: 2008, bm_titanium: 2005, hsbc_premier: 2007, adib_covered_gold: 2008,
  chase_freedom: 2016, chase_sapphire: 2016, amex_gold: 1966, capital_venture_x: 2021, citi_double: 2014, discover_it: 2013,
  snb_alfursan: 2008, rajhi_cashback_plus: 2010, riyad_infinite: 2008, enbd_skywards: 2008, fab_cashback_infinite: 2017, adcb_touchpoints: 2008,
  barclaycard_avios: 2022, hsbc_premier_uk: 2010, monzo_flex: 2021,
  deu_card_classic: 1990, deu_card_gold: 1995, deu_card_platinum: 2005,
  can_card_classic: 1995, can_card_gold: 1985, can_card_platinum: 1995,
  aus_card_classic: 1995, aus_card_gold: 1990, aus_card_platinum: 1995,
  nld_card_classic: 1995, nld_card_gold: 1995, nld_card_platinum: 2015,
  fra_card_classic: 1990, fra_card_gold: 1990, fra_card_platinum: 2014,
  jpn_card_classic: 2012, jpn_card_gold: 2005, jpn_card_platinum: 2013,
  ita_card_classic: 2010, ita_card_gold: 2013, ita_card_platinum: 1995,
  sgp_card_classic: 2005, sgp_card_gold: 2008, sgp_card_platinum: 2008,
  bra_card_classic: 2014, bra_card_gold: 2005, bra_card_platinum: 2013,
  ind_card_classic: 2012, ind_card_gold: 2019, ind_card_platinum: 2015,
  ubs_classic: 1990, zkb_gold: 1995, seb_classic: 1990, handelsbanken_gold: 1995, garanti_bonus: 1995, isbank_maximum_gold: 1998
};
/* Named gap: every one of the 18 countries has a CARD_COUNTRY_FIRST row and a
   V1_CREDIT_CARDS list, so an unknown code is a bug or a stale save, never a
   reason to offer USA cards. Strict outside the browser; in play no card is
   offered for that country and the warning names the code once. */
function cardCountryFirst(country) {
  const first = CARD_COUNTRY_FIRST[country];
  if (first != null) return first;
  if (unknownCountryStrict()) throw new Error(`cardEra: no card-era row for country code "${country}".`);
  warnUnknownCountryOnce(String(country || ''), `cardEra: no card-era row for country code "${country}": offering no cards there, but this is a bug.`);
  return null;
}
export function cardFirstYear(spec, country) {
  const first = cardCountryFirst(country);
  if (first == null) return 9999;
  return Math.max(first, CARD_TIER_FIRST[spec.tier] || 0, CARD_AVAILABLE_FROM[spec.id] ?? 9999);
}
/* generic era-true Classic / Gold rows stand in until a named product of that tier exists (design call: limits and APR copy the country's own classic or gold spec; no cashback, since rewards cards came later) */
function generic(base, tier, country) {
  const label = tier === 'gold' ? 'Gold' : 'Classic';
  return { ...base, id: `generic_${country}_${tier}`, bankId: 'generic', tier, name: `${label} Credit Card (your bank)`, cashbackRate: 0, reqScore: Math.min(base.reqScore || 580, 620), perks: ['Revolving credit at your bank'], generic: true };
}
export function cardsOnOffer(S, catalogs) {
  const country = S.country;
  const year = S.year;
  const first = cardCountryFirst(country);
  if (first == null) return [];
  const all = catalogs[country] || [];
  if (year < first) return [];
  const named = all.filter(c => year >= cardFirstYear(c, country));
  const out = named.slice();
  const base = (t) => all.find(c => c.tier === t) || all.find(c => c.tier === 'classic') || all[0];
  if (!named.some(c => c.tier === 'classic') && base('classic')) out.unshift(generic(base('classic'), 'classic', country));
  if (year >= CARD_TIER_FIRST.gold && !named.some(c => c.tier === 'gold') && base('gold')) out.splice(1, 0, generic(base('gold'), 'gold', country));
  return out;
}
export function cardSpecById(S, id, catalogs) {
  return cardsOnOffer({ country: S.country, year: 9999 }, catalogs).concat(cardsOnOffer(S, catalogs)).find(c => c.id === id) || null;
}
export function cardTierHeader(cards) {
  const names = { classic: 'Classic', gold: 'Gold', platinum: 'Platinum', infinite: 'Infinite', islamic: 'Islamic' };
  const present = [...new Set(cards.map(c => c.tier))].filter(t => names[t]);
  if (cards.some(c => /sharia/i.test(c.name)) && !present.includes('islamic')) present.push('islamic');
  return ['classic', 'gold', 'platinum', 'infinite', 'islamic'].filter(t => present.includes(t)).map(t => names[t]).join(' · ');
}
