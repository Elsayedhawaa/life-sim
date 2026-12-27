import { missingCountry } from '../data/countries.js';
/* v553 THE CHAIN. Demand is a count of people, in five steps the player can read:
   footfall, conversion, ticket, what the staff can serve, and what is on the shelf.
   Nothing multiplies revenue unseen: each step is a number on the business screen.
   The rates below are ASSUMPTIONS with nothing measured behind them, chosen so a
   neighbourhood shop serves a believable number of people and stated as such here,
   never on a player screen. */
import { DISTRICT_CENSUS, GROWTH, populationFactor } from '../data/supermarketDemand.js';
import { anchorCeilingRatio, servesPerHeadMonthV822 } from '../data/ventureCatalog.js';
import { cityForDistrict } from '../data/propertyMarket.js';
import { shopDemand } from './shopDemand.js';

export const FOOTFALL = { sharePerDay: 0.01, basis: 'Estimate: 1 in 100 district residents pass a given shop front each day. No pedestrian count for each shop front is published for Egypt.' };
/* v557 - WHAT A DOOR DOES. The old base was 2 in 100, which put a shop on a street with 180 passers-by a day at four
   and a half customers: a rumour, not a shop. A street-facing cafe converts 15 to 30 in 100 of the people who pass its
   door; this takes the bottom of that range, 15 in 100, before price and quality move it. The earlier 10 in 100 was
   abandoned because it left wages at 8 percent of takings, and that was true of the prices of the time, not of the
   conversion: with the menu priced in the played year's money the ratio is nothing like it was. */
export const CONVERSION = { base: 0.05, pricePower: 2, max: 0.15, basis: 'Estimate: five in 100 people who walk past a street shop come in; the best-run shop takes fifteen in 100. More than about one walker in seven is a queue on the pavement, not a shop, so fifteen is the ceiling.' };
export const TICKET = { unitsPerVisit: 1.4, basis: 'Estimate: the average visit buys 1.4 items.' };
export const HOME_POP = { pop: 60000, basis: 'Estimate: a home kitchen with no district trades as if 60,000 people lived around it.' };
/* v554 — NO SHOPFRONT, LESS TRAFFIC. A business trading from home sees three in ten of the people a shop on the
   same street would. v560 - HOME IS NOT A PREMISES. There is no third-of-a-street door and no zero-rent address any
   more: every business trades from a unit of its own kind and pays that unit's rent from its first month, so the only
   door this function prices is a real one. */
export const CITY_FALLBACK = { pop: 60000, basis: 'Estimate: the district census covers Egypt only, so a shopfront in another country trades as if 60,000 people lived around it.' };
export const DAYS_PER_MONTH = 30.4;
/* v557 - WHAT AN ITEM COSTS IN LABOUR. At 4.6 minutes a person served 328 items a day, so four staff ran a 600,000 EGP
   month and wages came to 4 percent of takings, which no cafe does. Serving one item is the order, the make, the carry
   and the clean: 12 minutes is the working figure for a counter cafe, and it makes the rota a real constraint. */
/* v560 - WHAT ONE PAIR OF HANDS DOES IN AN HOUR. Twelve minutes an item was a sit-down restaurant's figure carried into a
   counter. Five was the second reading and it was still too slow: at five, a 45 m2 shop needed six people to reach a door
   that three could serve, and the wage bill came to 55% of takings against the 27% a real sandwich bar runs. Three
   minutes an item is about twenty items an hour at a counter - take the order, make it, hand it over - and it is an
   assumption with nothing measured behind it. */
export const SERVICE = { minutesPerMonth: 173 * 60, minutesPerPoint: 3, itemsPerHourOne: 20, basis: 'Estimate: a full-time member works 173 hours a month, and one item sold costs 3 minutes of staff time (about twenty items an hour at a counter: take the order, make it, hand it over).' };
/* v594 - ONE PER-PERSON NUMBER, ONE PLACE. What one person on the floor hands over in a month is the shop's paid minutes
   in a month over the minutes one item takes, and that is the whole of it: 10,380 minutes a month over 3 minutes an item
   is 3,460 items. The catalogue month's service cap, the rota the door asks for and the hire row all read this function,
   so one screen cannot print two different figures for what a person serves. The cap used to count 160 paid hours a month
   while this one counted 173, which is how the same shop came to read 3,200 a head on the cap and 3,460 on the rota: a
   month is 4.345 weeks of 40 hours, not four weeks, and wages are charged for the month. */
export function itemsPerPerson(minutesPerItem = SERVICE.minutesPerPoint, trade = null) {
  /* v822 - A TRADE WITH A SOURCED PER-HEAD FIGURE READS IT HERE, IN THE ONE PLACE EVERY CALLER GOES THROUGH. A gym
     membership, a salon client and a book are not counter transactions at 3 minutes an item; the table in ventureCatalog
     carries what one head serves for those trades with its citation, and every other trade keeps the minutes arithmetic. */
  const row = trade ? servesPerHeadMonthV822(trade) : null;
  if (row) return Math.max(1, Number(row.units) || 0);
  return Math.max(1, SERVICE.minutesPerMonth / Math.max(0.01, Number(minutesPerItem) || SERVICE.minutesPerPoint));
}

/* Who walks past. District population from the CAPMAS census, grown to the year. */
/* v554 — A SHOPFRONT WITH NO NAMED DISTRICT TRADES AS AN AVERAGE LOCATION IN ITS OWN CITY. It used to fall back to the
   home figure of 60,000, so every rented unit in the game earned what a kitchen table earns: a 70 m² shop took 45,016
   against 54,000 of rent, wages and bills and no staff plan could save it. The fallback is now the median population of
   the city's own census districts, so a shop on a street in Alexandria trades like the middle of Alexandria. Home keeps
   its 60,000 and its three in ten. */
/* v560 - THE UK CITIES TRADE ON THEIR OWN WARDS, NOT ON A PLACEHOLDER. The district table is Egypt's, so a Manchester or
   Edinburgh shopfront fell through to the 60,000 placeholder and its door was never a real door. Each city now carries the
   ward it trades from, at the 1991 census, and the ward is multiplied by the stated pull of a district centre. The pull is
   an assumption, not a measurement: a district centre draws from the wards around it, not from one street's residents. */
export const UK_CITY_WARD = {
  manchester: { pop: 12918, ward: 'Chorlton', census: 1991, source: 'Nomis NM_35_1, ward 02BNFN (Chorlton), 1991 census.' },
  edinburgh: { pop: 6146, ward: 'Broughton', census: 1991, source: 'Broughton ward, 1991 census, second-hand: labelled Broughton, never Morningside.' }
};
/* v656 - A HOME BUSINESS SEES A FRACTION OF A SHOPFRONT'S PASSING TRADE. ASSUMPTION, 0.3: no source gives it, the existing
   comment on the shopfront branch already says home sees three in ten of the street, and nothing implemented that until the
   level came from the anchor. A kitchen table has no frontage, so it reads 0.3 of the 45 m2 median-district unit. */
export const FRONTAGE_MAX = { value: Math.SQRT2, basis: 'Estimate: the street-width effect stops at the 90 m2 value, 1.41, so a bigger unit does not double its trade per head.' };
export const HOME_SHARE = { value: 0.3, basis: 'Estimate: a home business sees about three in ten of the passing trade a shopfront on a median street does.' };
export const DISTRICT_PULL = { times: 3, basis: 'Estimate: a district centre draws about three wards of people around it, so a ward population is multiplied by 3 to stand for the district.' };

export function cityMedianDistrictPop(city, country = null) {
  /* The census is Egypt's: an omitted country is Egypt only where the named
     city is a census city; with no city and no country there is no market
     to take a median of, and missingCountry() says so. */
  if (!country) {
    country = city && Object.keys(DISTRICT_CENSUS).some(d => cityForDistrict(d, 'egy') === city) ? 'egy' : missingCountry();
  }
  /* v560 - A CITY WITH NO NAME IS STILL A CITY IN SOME COUNTRY. Without the country filter this returned the median of
     every district in the table whatever country was asked for, so a shop in Manchester or Edinburgh traded on the
     population of an Egyptian district. */
  const pops = Object.keys(DISTRICT_CENSUS)
    .filter((d) => { const c = cityForDistrict(d, country); return c && (!city || c === city); })
    .map((d) => Number(DISTRICT_CENSUS[d]?.pop) || 0)
    .filter((n) => n > 0)
    .sort((a, b) => a - b);
  if (!pops.length) return 0;
  const mid = pops.length >> 1;
  return pops.length % 2 ? pops[mid] : Math.round((pops[mid - 1] + pops[mid]) / 2);
}

export function chainPopulation(S, b) {
  const district = b?.premises?.district || null;
  /* A census district is Egypt's: a foreign business carrying a stale
     Egyptian district name does not trade on Egypt's population. */
  const bizCountry = b?.country || S?.country || null;
  const row = district && bizCountry === 'egy' ? DISTRICT_CENSUS[district] : null;
  if (row) {
    const growth = populationFactor(S.year);
    return { pop: row.pop * growth, district, sourced: true };
  }
  const shopfront = !!b?.premises && String(b.premises.kind || 'home') !== 'home';
  if (shopfront) {
    const country = b?.country || S?.country || missingCountry();
    const median = cityMedianDistrictPop(b.city || b.premises?.city || null, country);
    if (median > 0) {
      const growth = populationFactor(S.year);
      return { pop: median * growth, district: null, sourced: true, basis: 'median district of the city' };
    }
    /* a UK city prices its door off its own ward, times the district's pull; the ward is not grown by Egypt's census series */
    const uk = UK_CITY_WARD[String(b.city || b.premises?.city || '').toLowerCase().trim()];
    if (uk) return { pop: uk.pop * DISTRICT_PULL.times, district: uk.ward, sourced: true, basis: `${uk.census} census ward ${uk.ward}, times ${DISTRICT_PULL.times} for the district centre` };
    /* v560 - NO CENSUS FOR THIS COUNTRY. The district table is Egypt's; a shopfront in a country it does not cover used
       to trade on an Egyptian median. It now says so: a named assumption, not a borrowed census. */
    return { pop: CITY_FALLBACK.pop, district: null, sourced: false, basis: CITY_FALLBACK.basis };
  }
  return { pop: HOME_POP.pop, district: null, sourced: false };
}

/* The chain itself. Every argument is a figure the screen can name. */
/* v558 - A DECISION BUYS A LEVER, NOT A POUND. Every effect on a shop that sells from its item list is one of three
   physical moves: more people past the door, a bigger basket, or a higher share of the people who pass coming in. The
   first two have no ceiling; the conversion stops at the top of the range a shopfront really converts at. A lever that
   is already at its ceiling changes nothing, and the card has to say so. */
/* v573 - A SHOP THE STREET DOES NOT KNOW YET. Nothing in this model ever started low: a shop opened on its first day
   with the whole street's passing trade already walking in, and only its rota held it back. A shop builds custom, so the
   door opens at half of what it settles at and closes the rest of the gap over twelve months. The curve is stated where
   the player reads it, and the settle and the card both read this one function. */
export const OPENING_RAMP = { firstShare: 0.5, monthsToFull: 12, basis: 'A shop with no habit takes about half of what it settles at in its first month and finds its regulars over about a year.' };
export function openingRampShare(S, biz) {
  /* Weak-area slice A: the ramp is set at launch (openingRampV1). A shop already on the books when the
     ramp first reached the settle keeps the full door it has been booking; only a shop launched now
     builds its custom over its first year, which is what the card has always told the player. */
  if (biz && biz.openingRampV1 !== true) return 1;
  const p = biz?.premises || {};
  const y = Number(p.rentedYear ?? biz?.foundedYear ?? S?.year);
  const m = Number(p.rentedMonth ?? biz?.foundedMonth ?? S?.month);
  const now = Number(S?.year) * 12 + Number(S?.month);
  const opened = Number.isFinite(y) && Number.isFinite(m) ? y * 12 + m : now;
  const monthsOpen = Math.max(1, now - opened + 1);
  const share = OPENING_RAMP.firstShare + (1 - OPENING_RAMP.firstShare) * Math.min(1, (monthsOpen - 1) / Math.max(1, OPENING_RAMP.monthsToFull - 1));
  return Math.min(1, Math.max(OPENING_RAMP.firstShare, share));
}
/* v560 - THE DOOR IS A CATCHMENT, NOT A FLAT SHARE OF THE POPULATION. One person in a hundred walking past was a number
   with nothing behind it, and it made a district-centre shop trade like a side street. The reviewer's shape, which is the
   right one because every part can be checked:
     residents the centre draws from x the share of them who use it x trips a person makes a day
     / the units of this trade in that centre x a main-street lift.
   Each factor is picked once, here, with its reason, and every one is an assumption with no source behind it. */
export const CATCHMENT = {
  shareUseCentre: { value: 0.14, basis: 'Estimate: about one in seven residents of a district centre\'s catchment uses that centre for this kind of purchase.' },
  tripsPerPersonDay: { value: 0.55, basis: 'Estimate: a person makes about half a purchase of this kind a day across the whole centre, counting everyone who lives there.' },
  unitsPerCentre: { value: 118, basis: 'Estimate: a district centre holds about one hundred and eighteen units of the same trade, so one shop takes a hundred-and-eighteenth of what the centre sells. At twenty-two, a 45 square metre shop was credited with 2,236 visits a day and turned 1,100 of them away, on a pavement it could not have seen.' },
  mainStreetLift: { value: 1.35, basis: 'Estimate: a main-street pitch takes about a third more of its centre than a side street does.' }
};
export function catchmentVisitsDay(pop, { mainStreet = true } = {}) {
  const people = Math.max(0, Number(pop) || 0);
  const demand = people * CATCHMENT.shareUseCentre.value * CATCHMENT.tripsPerPersonDay.value;
  const perUnit = demand / Math.max(1, CATCHMENT.unitsPerCentre.value);
  return perUnit * (mainStreet ? CATCHMENT.mainStreetLift.value : 1);
}

export function demandChain(S, b, { quality = 50, condition = 95, skill = 50, priceRatio = 1, stockFit = 1, serviceUnits = Infinity, demandMult = 1, recipeFactor = 1, footfallShare = 0, ticketShare = 0, conversionShare = 0, rampShare = 1, rivalShare = 0, minutesPerItem = SERVICE.minutesPerPoint, anchorFootfallDay: anchorFootfallDayIn = 0, anchorUnitsCap: anchorUnitsCapIn = 0, footfallBand: footfallBandIn = null, conversionBase: conversionBaseIn = 0 } = {}) {
  const who = chainPopulation(S, b);
  /* A shopfront is premises that are not home. A district only says WHICH street it is on: with a district it trades on
     that district's census, and with no district yet it trades on the neighbourhood fallback at the full passing trade of
     a shopfront on that street. Home sees three in ten of that. Requiring a district made every rented unit in the game
     trade like a kitchen table, so moving out of home bought rent and nothing else. */
  const frontage = !!b?.premises && String(b.premises.kind || 'home') !== 'home';
  /* v560 - A SHOP CATCHES WHAT WALKS PAST ITS WIDTH, NOT ITS FLOOR. Passing trade is spread along the street, so the
     share a shop catches is its frontage against a small shop's frontage, and a 200 m2 unit catches more of the same
     street than a 45 m2 one. The rent already moves with the floor area; this is the other dimension. */
  const areaM2 = Number(b?.premises?.areaM2) || null;
  /* v656 - THE FRONTAGE FACTOR STOPS AT 1.41, THE 90 m2 VALUE. It was clamped at 2 (a 200 m2 unit), which with the same
     eight heads booked twice a 45 m2 unit's trade per head in the countries where the staff rush cap does not bind (Egypt,
     Turkey, Japan). Still an Estimate: no source says how much more passing trade a wider frontage catches. */
  const frontageFactor = frontage && areaM2 > 0 ? Math.max(0.5, Math.min(FRONTAGE_MAX.value, Math.sqrt(areaM2 / 45))) : 1;
  /* the door a shop needs in order to serve the catchment its centre gives it, at the share of passers-by it converts */
  const footfallBase = 0;
  const priceFit = Math.max(.35, Math.min(1.6, Math.pow(1 / Math.max(.2, priceRatio), CONVERSION.pricePower)));
  /* v657 - A DILUTED RECIPE IS TASTED. recipeFactor is the weighted recipeValueFactor of the shop's items (companyRecipes.js); it
     scales how many passers-by buy, not the printed price. The clamp .35 to 1.1 and the square root inside it are DESIGN
     ESTIMATES: no source says how a customer's visit rate falls as the milk in a latte is thinned. 1 for an untouched recipe. */
  const recipeShare = Math.max(.2, Math.min(1.1, Number(recipeFactor) || 1)); /* Weak21-B: floor follows companyRecipes linear value (.2), so a quarter-strength batch is not read back up to .35 here. */
  const qualityFit = recipeShare * Math.max(.6, Math.min(1.25, .75 + quality * .005)) * (.85 + .15 * Math.max(0, Math.min(1, condition / 100))) * (.8 + .4 * Math.max(0, Math.min(1, skill / 100)));
  /* v558 - WHAT THE MONEY DOES TO THE DOOR. A flyer, a better menu, a good rota and a busy street all put more people
     through the same door; they do not print takings. The demand multiplier moves the conversion, and it stops at the
     top of the range a shopfront really converts at, so no pile of promises can sell more people than walk past. */
  /* v611 - THE PAVEMENT IS THE PAVEMENT, AND THE SHARE IS THE SHOP'S. The people who walk past a frontage a day come
     from the catchment alone: price, quality, stock, the month's swing and the month's decisions move the share of them
     who come in, and that share has a ceiling. Before this every one of those fits multiplied the visits directly, so a
     good shop with a flyer and a marketing month was credited with four times the pavement of a plain one, and the door
     line on the card read 2,236 people a day through a 45 square metre counter. */
  /* THE TRADE'S OWN CONVERSION. One conversion for every trade cannot be right: at a pavement of 6,100 a day it over-sells a
     bookshop by two and a half times and under-sells a cafe, because each trade's filed reference month was worked out at its
     own rate of people coming in. The caller derives this trade's base conversion from its own reference at this street's
     pavement (businessCatalog), so the reference stays the trade's truth and the district is what moves it. */
  const baseConversion = Number(conversionBaseIn) > 0 ? Number(conversionBaseIn) : CONVERSION.base;
  const want = Math.max(0, baseConversion * priceFit * qualityFit * stockFit * (1 + Math.max(0, Number(conversionShare) || 0)));
  const convMax = CONVERSION.max;
  const conversion = Math.max(0, Math.min(convMax, want));
  /* what the centre gives this shop a day: the same catchment arithmetic, read as the people who walk past the frontage
     rather than as the customers. A busier month and a month that spends money on getting people past are both a busier
     pavement; the share who come in is the shop's own, and it has a ceiling. */
  const catchBase = catchmentVisitsDay(who.pop) / CONVERSION.base;
  /* v656 - THE LEVEL IS THE ANCHOR, THE DISTRICT MOVES IT. anchorFootfallDay is the passing trade a shop of these heads
     needs in a MEDIAN district at 45 m2 to book its measured turnover per head (businessCatalog works it from the
     catalogue's own prices). The district's own population against the city's median district population scales it, and
     the clamp 0.6 to 1.6 is an Estimate: passing trade moves with population, but nothing says it moves that tightly.
     A shop with no district is already read at the city median (chainPopulation), so it lands on exactly 1.0. */
  const anchorFootfallDay = Math.max(0, Number(anchorFootfallDayIn) || 0);
  /* the median is grown by the same population factor chainPopulation applies, so a shop with no district reads exactly 1.0 */
  const medianPop = (b?.premises?.district ? (cityMedianDistrictPop(b?.city || b?.premises?.city || null, b?.country || S?.country || missingCountry()) || 0) : 0) * populationFactor(S.year);
  const districtModulation = medianPop > 0 && who.pop > 0 && who.sourced && who.district !== undefined && b?.premises?.district ? Math.max(0.6, Math.min(1.6, who.pop / medianPop)) : 1;
  const homeShare = frontage ? 1 : HOME_SHARE.value;
  /* Phase 1 business truth - ONE DOOR, ONE CEILING. The street figure the card prints and the cap the settled month
     reads are the same number: the base door (anchored where the trade has an anchor, catchment where it does not,
     at the plain conversion a district row is priced with) times the anchor ceiling ratio. Quality, season and
     marketing lift a shop toward that ceiling; nothing lifts it through, so a shop cannot take more than its
     street trades. Before this the card priced the door on the catchment alone while the month settled on the
     anchor, and a retail shop took 382,043 on a street the card said trades 256,018. */
  const baseFootfallDay = Math.max(0, (anchorFootfallDay > 0 ? anchorFootfallDay * districtModulation * homeShare : catchBase) * frontageFactor);
  /* v830 - FOOTFALL IS A FACT ABOUT THE PLACE, CONVERSION IS WHAT THE SHOP DOES ABOUT IT. Marketing, the season and the
     opening ramp used to multiply the pavement, which meant a 15 m2 unit at full marketing was credited with four times
     the people of a 200 m2 shop on the same street, and out-earned it. They now multiply the SHARE of the people who
     come in, and that share stops at the same ceiling it always had (CONVERSION.max). A lever cannot invent walkers. */
  /* THE RIVAL'S SHARE COMES OFF THE SAME SHARE, IN THE SAME PRICER (Muse's ruling, 11 Dec 2026). It is not a multiplier on
     the takings afterwards: it is a cut to the share of the pavement that comes in, applied here with the other levers, so
     every reader of the door - the card, the month, the ceiling - sees the same smaller number. The share is already the
     contested part of his trade times the rival's pull of it, so a shop that keeps all its customers passes 0 and nothing
     changes for it. */
  const visitShare = Math.min(CONVERSION.max, conversion * (1 + Math.max(0, Number(footfallShare) || 0)) * Math.max(0, Number(demandMult) || 1) * Math.min(1, Math.max(0, Number(rampShare) || 1)) * (1 - Math.max(0, Math.min(1, Number(rivalShare) || 0))));
  const doorConversion = baseConversion * (0.85 + 0.15 * 0.95);
  const doorBaseUnits = baseFootfallDay * doorConversion * TICKET.unitsPerVisit * DAYS_PER_MONTH;
  const footfallDay = baseFootfallDay;
  /* THE DOOR IS THE SHOP'S; THE CEILING IS THE STREET'S SHARE OF THAT DOOR. Phase 1 built the ceiling from the base
     pavement alone and then clamped the month to it, so quality, price, stock, marketing, the season and the ramp all
     stopped moving the number sold: a shop above its ceiling sold the same whatever the player did to it, and his own
     flagship read 3,863 units where it had been selling 9,480. The ceiling is now built from the door the shop actually
     has - the pavement its marketing and its season bring, and the share its quality wins - so a better shop sells more,
     and the ratio still stops any shop taking more than its street trades. */
  const doorUnits = footfallDay * visitShare * TICKET.unitsPerVisit * DAYS_PER_MONTH;
  /* THE STREET'S OWN CEILING. The band is how many people this street carries; the shop's own share and basket turn them into
     items. Where the trade's reference already sits under its street, this binds nothing and the shop is unchanged. */
  const bandDay = Math.max(0, Number(footfallBandIn?.day) || Number(b?.footfallBand?.day) || 0);
  const streetFootfallDay = bandDay > 0 ? bandDay * districtModulation * homeShare * frontageFactor : 0;
  const streetCeilingUnits = streetFootfallDay * visitShare * TICKET.unitsPerVisit * DAYS_PER_MONTH;
  /* No country named: the labelled 1.2 default ceiling ratio, not a USA
     shop. Only gbr carries its own sourced ratio. */
  /* The street ceiling and the door are the same pavement under A, so the ceiling stays the trade's own ratio of its door;
     the street figure is reported for the screen and for the band test, not applied twice. */
  const doorCeilingUnits = doorUnits * anchorCeilingRatio(b?.country || S?.country || null);
  const visitsDay = footfallDay * visitShare;
  const ticket = Math.max(1, TICKET.unitsPerVisit * (1 + (Number(ticketShare) || 0)));
  /* v560 - NOBODY SELLS WHAT NOBODY CAN HAND OVER. The month used to be the door's own arithmetic with the service cap
     carried alongside as a display: a shop with two on the payroll sold as if it had fourteen. The month is now the lesser
     of what the door brings and what the staff can serve, and which of the two stopped it is stated with it. */
  /* v656 - THE CEILING. A shop of these heads does not read above the filed upper quartile per head (ventureCatalog.js
     anchorCeilingRatio), however good its quality, condition, street or marketing. The cap is in items, at the catalogue's
     own average price, the same price the anchor's door was worked from. */
  const wantedUncapped = visitsDay * ticket * DAYS_PER_MONTH;
  const unitsCap = Math.max(0, Number(anchorUnitsCapIn) || 0);
  /* the ceiling bounds what the shop EARNS (quality, condition, street, marketing, frontage). The month's own weather, season,
     crisis and the owner's hours are shocks on top of it and still move the month, or a shop at its ceiling would be deaf to a crisis. */
  const shock = Math.max(0, Number(demandMult) || 1);
  const wantedAnchored = unitsCap > 0 && shock > 0 ? Math.min(wantedUncapped / shock, unitsCap) * shock : wantedUncapped;
  /* the street ceiling binds last, shocks included: a good season moves a shop up to what its street trades, not past it */
  const wantedMonth = doorCeilingUnits > 0 ? Math.min(wantedAnchored, doorCeilingUnits) : wantedAnchored;
  const servedMonth = Number.isFinite(serviceUnits) ? Math.min(wantedMonth, Math.max(0, Number(serviceUnits) || 0)) : wantedMonth;
  const unitsMonth = Math.max(0, servedMonth);
  /* v560 - THE ROTA THE TRADE ASKS FOR, NOT A NUMBER THE GAME DECIDED. What one person can hand over in a month comes from
     the same 12 minutes an item the service cap already uses (order, make, carry, clean), and the rota is the month's items
     divided by it. A shop serving three hundred people a day does not run on three people, and this is the figure that says
     so: customers a day, times items a visit, times the days in the month, divided by what one pair of hands can do. */
  const itemsPerPersonMonth = itemsPerPerson(minutesPerItem, b && b.typeId);
  /* the rota the door asks for, not the rota the current staff can carry: what it would take to serve what comes in */
  const rotaNeeded = Math.max(0, Math.ceil(wantedMonth / itemsPerPersonMonth));
  return { ...who, frontage, areaM2, frontageFactor: Math.round(frontageFactor * 100) / 100, footfallBase, footfallDay, conversion, visitsDay, ticket, ticketBase: TICKET.unitsPerVisit, unitsMonth, serviceUnits, rotaNeeded, itemsPerPersonMonth: Math.round(itemsPerPersonMonth), priceFit, qualityFit, stockFit, doorBaseUnits, doorCeilingUnits,
    demandMult: Math.round((Number(demandMult) || 1) * 1000) / 1000,
    footfallShare: Math.round((Number(footfallShare) || 0) * 1000) / 1000,
    ticketShare: Math.round((Number(ticketShare) || 0) * 1000) / 1000,
    conversionShare: Math.round((Number(conversionShare) || 0) * 1000) / 1000,
    rampShare: Math.round(Math.min(1, Math.max(0, Number(rampShare) || 1)) * 1000) / 1000,
    conversionWant: Math.round(want * 1000) / 1000, conversionCapped: want > convMax + 1e-9, conversionMax: convMax,
    visitShare: Math.round(visitShare * 1000) / 1000,
    baseConversion: Math.round(baseConversion * 10000) / 10000,
    streetCeilingUnits: Math.round(doorCeilingUnits),
    streetFootfallDay: Math.round(streetFootfallDay),
    footfallBand: footfallBandIn ? { id: footfallBandIn.id, day: footfallBandIn.day } : (b?.footfallBand ? { id: b.footfallBand.id, day: b.footfallBand.day } : null) };
}

/* Which of the five steps stopped the month. Named in words, never a multiplier. */
export function chainLimit({ staffFactor = 1, rows = [] } = {}) {
  if (staffFactor <= 0) return 'staff';
  const lost = { staff: 0, stock: 0, people: 0 };
  for (const r of rows) if (r && r.lost > 0) lost[r.bound || 'people'] += r.lost;
  if (!lost.staff && !lost.stock) return 'people';
  return lost.staff >= lost.stock ? 'service' : 'stock';
}

/* v572 - WHAT ONE DOOR FEEDS, AT WHAT THIS SHOP TAKES A VISIT. One function for the lease card and the move preview, so the
   card, the preview and the settled month cannot price the same street three ways. perVisitLocal comes from the shop's own
   settled month (takings over visits); a caller with no month passes 0 and gets the chain's base basket. */
/* Downtown Cairo is a daytime population figure the model does not use, so its door is not one a shop can reach. One
   list, read by the lease card and by the move panel, so the two screens cannot offer different districts. */
export const DISTRICTS_NOT_ON_CARD = ['Downtown Cairo'];


/* v656 - ONE FUNCTION WORKS THE ANCHOR INTO A DOOR. The settled month (businessCatalog), the district table and the move preview
   all need the passers-by a shop of these heads requires, in a median district at 45 m2, to book the anchor's revenue at an
   average item price, and the item ceiling above it. Three copies of that arithmetic would give three doors. */
export function anchoredDoor({ anchorMonthlyRevenue = 0, avgItemPrice = 0, country = null } = {}) {
  const rev = Number(anchorMonthlyRevenue) || 0, price = Number(avgItemPrice) || 0;
  if (!(rev > 0) || !(price > 0)) return { anchorFootfallDay: 0, anchorUnitsCap: 0 };
  if (!country) country = missingCountry();
  const units = rev / price;
  return { anchorFootfallDay: units / (TICKET.unitsPerVisit * DAYS_PER_MONTH) / CONVERSION.base, anchorUnitsCap: units * anchorCeilingRatio(country) };
}

export function doorTakingsFor(S, { typeId = null, city = null, country = null, premises = null, perVisitLocal = 0, itemsPerVisit = 0, anchor = null } = {}) {
  /* v865 - A MISSING TRADE IS NOT A CAFE. typeId defaulted to 'cafe', so any caller that forgot to name the trade was quietly
     priced as a cafe: the whole demand chain, its ticket and its per-head capacity. Every caller in src names its trade, and a
     caller that does not now gets no door instead of a cafe's. */
  if (!typeId) return { visitsDay: 0, footfallDay: 0, itemsPerVisit: 0, takingsMonth: 0 };
  const c = country || S?.country || missingCountry();
  const ch = demandChain(S, { typeId, country: c, city: city || null, premises: premises || { kind: 'shop', district: null, city: city || null } }, anchor ? { anchorFootfallDay: anchor.anchorFootfallDay, anchorUnitsCap: anchor.anchorUnitsCap } : {});
  const pv = Math.max(0, Number(perVisitLocal) || 0);
  const ipv = Math.max(0, Number(itemsPerVisit) || 0);
  const visitsDay = Math.round(Number(ch.visitsDay) || 0);
  return {
    visitsDay,
    footfallDay: Math.round(Number(ch.footfallDay) || 0),
    itemsPerVisit: Math.round((pv > 0 && ipv > 0 ? ipv : Number(ch.ticket) || 0) * 100) / 100,
    takingsMonth: pv > 0 ? Math.round(visitsDay * DAYS_PER_MONTH * pv) : 0
  };
}

/* v556 — WHAT EACH DOOR FEEDS, BEFORE HE PAYS RENT. One row per district of the city he is looking in, computed from
   the same two functions the settled month uses: the chain above (people, passing trade, conversion, ticket) and the
   district's cafe room in shopDemand. Nothing here is a separate estimate: the row IS what that shop would sell there.
   A thin district is not refused, it is shown. */
export function districtDoorTable(S, { typeId = null, city = null, country = null, ticketLocal = 0, perDay = false, perVisitLocal = 0, itemsPerVisit = 0, anchor = null, areaM2 = null } = {}) {
  /* v865 - A MISSING TRADE IS NOT A CAFE, here as in doorTakingsFor: the default priced every unnamed trade as a cafe's street. */
  if (!typeId) return [];
  const y = Number(S?.year) || 2026;
  const c = country || S?.country || missingCountry();
  const rows = [];
  for (const d of Object.keys(DISTRICT_CENSUS)) {
    if (city && cityForDistrict(d, c) !== city) continue;
    const ch = demandChain(S, { typeId, country: c, city: city || null, premises: { kind: 'shop', district: d, city: city || null, areaM2: Number(areaM2) > 0 ? Number(areaM2) : undefined } }, anchor ? { anchorFootfallDay: anchor.anchorFootfallDay, anchorUnitsCap: anchor.anchorUnitsCap } : {});
    const money = shopDemand({ typeId, district: d, year: y, country: c });
    /* v571 - WHAT A VISIT SPENDS, NOT WHAT AN ITEM COSTS. The row used to price the door at the chain's own base basket times
       the shop's average item price, so a shop whose own decisions raised its basket and its prices read 4.20 a visit here
       against 5.93 in its own settled month, and the same district appeared at two thirds of what the shop already takes.
       A caller that knows the shop's real spend per visit passes it and the row is priced at that; the ticket route stays
       for a caller that has no settled month to read. */
    const pv = Math.max(0, Number(perVisitLocal) || 0);
    const ipv = Math.max(0, Number(itemsPerVisit) || 0);
    const unitsDay = ch.visitsDay * (pv > 0 && ipv > 0 ? ipv : ch.ticket);
    const takingsMonth = pv > 0
      ? Math.round(ch.visitsDay * DAYS_PER_MONTH * pv)
      : Math.round(unitsDay * DAYS_PER_MONTH * Math.max(0, Number(ticketLocal) || 0));
    const ceilingMonth = money.ok ? Math.round(money.ceilingMonthly) : null;
    /* Phase 1: paidMonth is what the street trades for this shop - the door ceiling the settled month is capped
       by, priced at the same ticket. It is not the base door a plain shop takes; a good shop lifts toward it. */
    const streetMonth = pv > 0
      ? Math.round((Number(ch.doorCeilingUnits) || 0) / TICKET.unitsPerVisit * pv)
      : Math.round((Number(ch.doorCeilingUnits) || 0) * Math.max(0, Number(ticketLocal) || 0));
    rows.push({
      district: d,
      pop: Math.round(ch.pop),
      footfallDay: Math.round(ch.footfallDay),
      visitsDay: Math.round(ch.visitsDay * 10) / 10,
      unitsDay: Math.round(unitsDay * 10) / 10,
      unitsMonth: Math.round(ch.unitsMonth),
      takingsMonth,
      ceilingMonth,
      ceilingBinds: ceilingMonth !== null && streetMonth > ceilingMonth,
      paidMonth: ceilingMonth !== null ? Math.min(streetMonth, ceilingMonth) : streetMonth,
      poolMonth: money.ok ? Math.round(money.poolMonthly) : null,
      note: money.ok ? '' : (money.refusal || '')
    });
  }
  rows.sort((a, b) => b.paidMonth - a.paidMonth);
  return rows;
}
