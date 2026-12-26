/* Weak15-C: when app work actually reached a country. The gig catalogue
   carries one global `from` year (ride-hailing 2009, food-delivery apps
   2004), which put an Uber driver in 2010 Cairo and a Talabat rider in
   2005 New York. These are modelled first years per country, not launch
   claims: Uber Egypt arriving in November 2014 is sourced in
   eraTrackStartBasis.js; the rest are conservative design estimates in
   the same spirit (DoorDash and Deliveroo both founded 2013, Lyft 2012,
   Careem founded in Dubai in 2012 and in Egypt by 2014). Delivery work
   itself is older than the apps, so before the app year the gig stays
   open under a plain name; ride-hailing has no pre-app form here, so it
   stays shut until its year. One table, read by the gig evaluator and
   by the shown label, so the card and the handler cannot disagree. */
export const RIDE_HAIL_FROM = {
  usa: 2010, can: 2012, gbr: 2012, uae: 2013, egy: 2014, sau: 2014,
  deu: 2013, fra: 2011, nld: 2012, sgp: 2013, jpn: 2014, tur: 2014,
  aus: 2012, ita: 2013, bra: 2014, ind: 2013, che: 2013, swe: 2013
};
export const RIDE_HAIL_FROM_DEFAULT = 2014;
export function rideHailFrom(country) {
  return RIDE_HAIL_FROM[country] || RIDE_HAIL_FROM_DEFAULT;
}
export const DELIVERY_APP_FROM = {
  uae: 2010, sau: 2011, egy: 2012, usa: 2013, can: 2013, gbr: 2013,
  deu: 2014, fra: 2015, nld: 2015, sgp: 2013, jpn: 2016, tur: 2015,
  aus: 2013, ita: 2015, bra: 2016, ind: 2014, che: 2015, swe: 2015
};
export const DELIVERY_APP_FROM_DEFAULT = 2015;
export function deliveryAppFrom(country) {
  return DELIVERY_APP_FROM[country] || DELIVERY_APP_FROM_DEFAULT;
}
