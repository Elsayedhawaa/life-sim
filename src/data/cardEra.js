/* v423 CARD ERA (design calls mine, disclosed). One table says when each named card product, tier and country first had cards.
   Every card surface reads cardsOnOffer(S) / cardSpecForOpen(S, id): there is no second list, so a card added to V1_CREDIT_CARDS
   without a year entry fails w438 instead of leaking into 1975.
   ANCHORED (known launch): usa chase_sapphire 2016, capital_venture_x 2021, citi_double 2014, discover_it 2013, gbr barclaycard_avios 2022,
   monzo_flex 2021, fab_cashback_infinite 2017 (First Abu Dhabi Bank formed 2017), bunq cards 2015, Hello bank 2013, Egypt first card 1992
   (Banque Misr, per the brief), Visa Infinite 2003, Mastercard World Elite 2006.
   Chase Freedom Unlimited 2016 (the plain Chase Freedom of 2009 is a different card, so it is not shown before 2016). Europe first-card year 1970 is tuning: Eurocard dates to 1964 and Sweden had a card system from 1962.
   TUNING ("safe later year"): every other year below is a deliberately late estimate, never earlier than the product plausibly existed. */
import { unknownCountryStrict, warnUnknownCountryOnce } from './countries.js';
import { eraDepositRates } from './economy.js';
import { POLICY_RATE_ANCHORS } from './worldEvents.js';
import { creditScore } from '../systems/familyName.js';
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
/* Weak9-C: a card's APR is priced for THIS applicant in THIS year, not
   read flat off the catalogue. The catalogue figure is the product's
   rate for a 700 score at the reference year's policy rate; the offer
   moves with the country's policy rate since then (a 1981 American card
   and a 2012 one are not the same price of money) and with the score
   the lender reads (700 is the pivot, roughly 3 points of APR per 100
   score points, clamped to -4/+4.5 points). The floor is the best
   certificate the country can pay — the deposit anchor at the most
   generous bank factor (1.4, economyEngine's clamp) — plus 2 points,
   so revolving on the card while cash sits in a certificate can never
   pocket a spread. MODELLED spreads, disclosed; no source claimed.
   cardsOnOffer is the one list both the apply screen and the booking
   read, so the APR quoted is the APR booked. The catalogue rows are
   never mutated: priced offers are copies. A caller with no applicant
   (cardSpecById's year-9999 lookup for a held card's perks) gets the
   catalogue figure, because there is nobody to price for. */
function policyRateAt(country, year) {
  const anchors = POLICY_RATE_ANCHORS[country] || POLICY_RATE_ANCHORS.usa;
  const y = Math.floor(Number(year) || 2026);
  if (y <= anchors[0][0]) return anchors[0][1];
  const last = anchors[anchors.length - 1];
  if (y >= last[0]) return last[1];
  for (let i = 1; i < anchors.length; i++) {
    if (y <= anchors[i][0]) {
      const [y0, r0] = anchors[i - 1];
      const [y1, r1] = anchors[i];
      return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
    }
  }
  return last[1];
}
export function pricedCardApr(S, spec) {
  const base = Number(spec?.apr);
  if (!Number.isFinite(base) || !S || !S.money || !(Number(S.year) < 9000)) return spec?.apr;
  const eraShift = policyRateAt(S.country, S.year) - policyRateAt(S.country, 2026);
  const score = creditScore(S) || 650;
  const scoreSpread = Math.max(-0.04, Math.min(0.045, (700 - score) * 0.0003));
  const dep = eraDepositRates(S.country, S.year);
  const certFloor = Math.max(dep.cd1Yr, dep.cd3Yr) * 1.4 + 0.02;
  /* Rounded up, never down: rounding to nearest could dip the priced
     APR a hair under the certificate floor it is floored over. */
  return Math.ceil(Math.max(0.03, Math.min(0.65, Math.max(base + eraShift + scoreSpread, certFloor))) * 10000) / 10000;
}
function pricedOffer(S, spec) {
  const apr = pricedCardApr(S, spec);
  return apr === spec.apr ? spec : { ...spec, apr };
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
  return out.map(spec => pricedOffer(S, spec));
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
