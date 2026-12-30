/* v492 Phase A slice: buy a plot, build one apartment block on a real month timeline with staged payments, and
   hand the finished units to the Real Estate tab with a size, a monthly rent and a sale price, each of which the
   player can rent out or sell.
   Money is in the country's own currency for the era. Every market figure comes from src/data/propertyMarket.js,
   which carries the reviewer's sourced numbers; nothing here invents a price. */
import { getMarket, cityForDistrict, typicalLandForCity, inGreaterCairo, UNIT_TYPES, unitSizeFor, landIndexFor, constructionFor, cityId, landFor, plotPriceFor, plotChoices, apartmentsAllowedIn, saleForDistrict, BUILD_COST_BY_TYPE, shopRentFor, shopSaleFor, eraFactor } from '../data/propertyMarket.js';
import { MARGIN_ASSUMPTIONS, bestLandRow, landPriceOf, landRowsForDistrict, landPriceRefusal, pairableLandRow } from '../data/egyptDevelopmentCosts.js';
import { wageFactor, priceFactor, convertCurrency } from '../data/economy.js';
import { formatMoney, missingCountry } from '../data/countries.js';
import { nextId, walletMove, recordJournal, recordJournalCapped, moneyEvent } from '../core/schema.js';
import { purchase, propertyOwnershipBlock, closingCostsQuote } from '../systems/economyEngine.js';
import { companyById, projectBlocker, materialsForProject, payContractMonth, releaseProjectCrew, isConstructionCompany, siteBase, ensureConstruction, creditCompanyContract, accountBalance, companyBookCurrency } from './companyConstruction.js';
import { settleSupermarketMonth } from './supermarketBusiness.js';
import { flatBedsFor, flatBathsFor } from './landSpec.js';
import { propertyMarketFactor, propertyCycle } from './propertyMarketRisk.js';
export { propertyCycle };

/* v500 — A CITY IS PRINTED AS A NAME. A city id such as "cairo" or "new cairo" is a key; anything a player reads gets its
   capitals, whichever record the word was stored on. */
export function cityLabel(c) {
  if (c == null || c === '') return c;
  return String(c).replace(/_/g, ' ').replace(/(^|[\s-])([a-z])/g, (m, sp, ch) => sp + ch.toUpperCase());
}

export function ensurePropertyDev(S) {
  /* Weak19-E old-save shape: a propertyDev record of the wrong shape (a string, a list that is not a list, a bare entry with no id) crashed the develop tab or rendered undefined/NaN; repair it here, where every reader already comes. Real plots, projects and units always carry an id. */
  if (!S.propertyDev || typeof S.propertyDev !== 'object' || Array.isArray(S.propertyDev)) S.propertyDev = { plots: [], projects: [], units: [] };
  for (const key of ['plots', 'projects', 'units']) {
    if (!Array.isArray(S.propertyDev[key])) S.propertyDev[key] = [];
    S.propertyDev[key] = S.propertyDev[key].filter(r => r && typeof r === 'object' && r.id);
  }
  /* records written before this carry the city in lowercase; fix them where they are kept so every screen reads the same */
  /* Weak24-E: a string off-plan list threw on the develop
     tab and a string delay record survived as a choice
     nobody was offered. A build with no sale list has sold
     nothing off-plan; a delay with no record is no delay. */
  for (const proj of S.propertyDev.projects) {
    if (!Array.isArray(proj.offPlan)) proj.offPlan = [];
    proj.offPlan = proj.offPlan.filter(x => x && typeof x === 'object');
    if (proj.pendingDelay
      && (typeof proj.pendingDelay !== 'object' || Array.isArray(proj.pendingDelay)))
      proj.pendingDelay = null;
  }
  for (const list of [S.propertyDev.plots, S.propertyDev.projects, S.propertyDev.units]) {
    for (const r of (list || [])) {
      if (r && typeof r.city === 'string' && /^[a-z]/.test(r.city)) r.city = cityLabel(r.city);
      if (r && typeof r.name === 'string') r.name = r.name.replace(/, ([a-z][a-z -]*)$/, (m, c) => ', ' + cityLabel(c));
    }
  }
  /* the save keeps the city as a display label; the id is what the market is keyed by, and it is stored beside the
     label on the save so nothing downstream has to guess */
  if (!S.propertyDev.cityId && S.city) S.propertyDev.cityId = cityId(S.city);
  return S.propertyDev;
}

/* Land is priced per PLOT sqm, which is how every market source quotes it. The earlier rule multiplied by the floors,
   which spent the land price again on every floor: on a 600 m² plot with five floors it came out about 4.5 times the
   market and made land cost more than the build. One plot, one land price. */
export function landPricePerSqm(market) {
  if (!market) return null;
  return market.landPricePerSqm ?? null;
}

export function plotPrice(market, sizeSqm) {
  const per = landPricePerSqm(market);
  if (per == null) return null;
  return Math.round(per * sizeSqm);
}

/* Net-to-gross efficiency: corridors, stairs, lifts and the lobby eat 15-20% of gross floor area. 0.82 is an
   ASSUMPTION, not a measured figure, and it is the only place the allowance lives. */
export const NET_TO_GROSS = 0.82;

/* Build time is an ESTIMATE, not a measured figure: six months plus one month per floor for a mid-rise. */
export function buildMonths(floors) { return 6 + Math.max(1, floors); }

/* Construction comes from the city's own figure where it has one, the country's only as a fallback, and a market
   with neither has no build cost at all. */
export function buildCostTotal(market, sizeSqm, floors, district = null, country = null, era = 2026) {
  country = country || market?.country || (district ? missingCountry() : null);
  /* The grade band is the build price everywhere: the city's carried construction figure (15,000) was a second base for
     the same square metre and is no longer charged. */
  const row = country ? buildKindCost(district, 'apartments', country, era || (market && market.era) || 2026, market) : null;
  if (row && row.perSqm != null) return Math.round(row.perSqm * sizeSqm * floors);
  const c = constructionFor(market);
  if (!c) return null;
  return Math.round(c.perSqm * sizeSqm * floors);
}

/* v510 ONE BASIS FOR A DEVELOP PLOT. In Egypt a plot is bought in a district, and the district is stored on the plot, so
   the land, the build and the sale that the card, the margin and the finished building read all come from that district's
   own rows. A city-wide plot would be priced on a plot figure and sold on a compound index, which are two products. */
export function developDistricts(S, city) {
  if ((S && S.country) !== 'egy') return [];
  const here = city || S.city || '';
  const want = cityId(here);
  /* v525 — GREATER CAIRO IS ONE MARKET. A Giza or Qalyubia save has no land rows of its own, so the districts that sit
     inside Greater Cairo are offered on the Cairo sheet's asking medians, labelled. Mansoura and Assiut are not in that
     market and stay empty. */
  const wantGC = inGreaterCairo(here);
  return districtLandOffers('egy', S.year).filter(o => {
    if (o.premium) return false;
    const c = cityForDistrict(o.district, 'egy', S.year);
    if (c && cityId(c) === want) return true;
    return wantGC && (!c || inGreaterCairo(c));
  });
}

/* What the form describes for one district: the plot's price, the margin it gives, or the refusal in words. */
export function developDistrictQuote(S, district, sizeSqm, floors) {
  const o = developDistricts(S, S.city).find(x => x.district === district);
  if (!o) return null;
  const size = Number(sizeSqm) || 0, n = Number(floors) || 0;
  const price = plotPriceFor(district, size, S.country, S.year)?.total ?? null;
  const city = S.city;
  const blocker = buildKindBlocker(district, 'apartments', n, S.country, S.year, o.perPlotSqm, city);
  const m = blocker ? null : siteMargin({ district, sizeSqm: size, floors: n, country: S.country, era: S.year, landPerSqm: o.perPlotSqm }, getMarket(S.country, S.year, city), n, 'apartments');
  return { offer: o, perPlotSqm: o.perPlotSqm, price, blocker, margin: m && m.marginPct != null ? m : null };
}

/* v498 THE BUILD KINDS THE PLAYER CHOOSES. Each kind is priced on the sourced all-in build band for its grade, from
   the publisher's sheet: apartments and mixed on the mid residential band, offices and shops on the office band, and a
   mall on nothing, because no dated Egyptian mall construction cost is sourced. A kind with no sourced cost is refused
   in words rather than priced off a neighbour's number. */
export const BUILD_KINDS = [
  { id: 'apartments', label: 'Apartments', unitTypeId: 'apartment', costKey: 'residential' },
  { id: 'offices', label: 'Offices', unitTypeId: 'office', costKey: 'office' },
  { id: 'shops', label: 'Shops', unitTypeId: 'retail_ground', costKey: 'shop' },
  { id: 'mixed', label: 'Shops below, flats above', unitTypeId: 'apartment', costKey: 'residential' },
  { id: 'mall', label: 'Mall', unitTypeId: 'retail_ground', costKey: 'mall' },
  /* A supermarket is one trading floor per storey, not a stack of 90 m2 shops, so its unit is the floor plate. */
  { id: 'supermarket', label: 'Supermarket', unitTypeId: 'retail_ground', costKey: 'supermarket', value: 'commercial', floorPlateUnits: true },
  /* A gym refuses: a gym is mostly equipment and no row on the sheet covers equipment, so a shell plus fit-out price
     would be missing its biggest part. It sits behind the "cannot be priced here" tap, not on the card face. */
  { id: 'gym', label: 'Gym', unitTypeId: 'retail_ground', costKey: 'gym' }
];

/* The sourced all-in band for a kind, or null when the sheet has no figure for it. */
/* v498: the build band is a 2026 figure, so it is carried to the life's year by the same general price index the land
   sheet uses. Without this a 1987 build was quoted in 2026 money while the plot beside it was quoted in 1987 money. */
export function buildKindCost(districtName, kindId, country = missingCountry(), era = 2026, market = null) {
  const kind = BUILD_KINDS.find(k => k.id === kindId);
  if (!kind) return null;
  /* v498 — THE BAND IS AN EGYPTIAN EGP FIGURE. Applying it to Tokyo or New York charged a Cairo price in yen and
     dollars, which is where the test's 581% Tokyo margin came from. Outside Egypt the build falls to the market's own
     sourced construction figure, and a market with none refuses rather than borrowing this one. */
  if (String(country) !== 'egy') return null;
  if (market && market.currency && market.currency !== 'EGP') return null;
  const row = BUILD_COST_BY_TYPE[kind.costKey];
  if (!row || row.perSqm == null) return null;
  const f = eraFactor(country, era);
  return { ...row, perSqm: Math.round(row.perSqm * f), anchorPerSqm: row.perSqm, low: Math.round(row.low * f), high: Math.round(row.high * f), era, indexRatio: f, district: districtName || null };
}

/* A per-square-metre figure for a kind, kept for the older readers. Null means the build refuses. */
export function buildKindCostPerSqm(market, kindId, districtName) {
  const country = market && market.key ? String(market.key).split('_')[0] : (market && market.currency === 'EGP' ? 'egy' : null);
  if (!country) return null;
  const row = buildKindCost(districtName, kindId, country, (market && market.era) || 2026, market);
  return row ? row.perSqm : null;
}

/* v528 — A REFUSAL NAMES BOTH ROWS AND THEIR COUNTS. A count that was not recorded is said so, never printed as 0. */
function rowCount(n) { n = Number(n) || 0; return n > 0 ? `${n.toLocaleString('en-US')} listing${n === 1 ? '' : 's'}` : 'number of listings not recorded'; }
function bothRows(where, land, sale) {
  const landWho = land.cityFallback ? `${land.cityName}'s median` : `${where}'s own`;
  const saleWho = sale.cityFallback ? `${sale.cityName}'s median` : `${where}'s own`;
  return `Land is ${landWho} at ${Math.round(land.perPlotSqm).toLocaleString('en-US')} a plot m² (${rowCount(land.listings)}); flats are ${saleWho} at ${Math.round(sale.perSqm).toLocaleString('en-US')} a m² (${rowCount(sale.listings)}).`;
}

/* Why a kind cannot be built in a district, in one sentence. Null means it can. */
export function buildKindBlocker(districtName, kindId, floors, country = missingCountry(), era = 2026, landPerPlotSqm = null, cityHint = null) {
  const kind = BUILD_KINDS.find(k => k.id === kindId);
  if (!kind) return 'That is not a kind of building this company puts up.';
  /* v498 — never a raw null in a player-facing sentence: a plot with no district is a city-wide plot, and the city it
     sits in is named. */
  const where = districtName || 'this city-wide plot';
  const cityName = cityHint || cityForDistrict(districtName, country, era) || null;
  const useWord = kindId === 'offices' ? 'an office' : kindId === 'supermarket' ? 'a supermarket' : kindId === 'mall' ? 'a mall' : kindId === 'shops' ? 'a shop' : 'flats';
  const cost = buildKindCost(districtName, kindId, country, era);
  if (kindId === 'gym') return 'A gym is mostly equipment. The only dated figure is a supplier\'s range, EGP 1.5M-3M of equipment for a 300 m² mid-market gym (Union Sport, 25 Jun 2026, unionsport.store/blogs/news/buying-commercial-gym-equipment-in-egypt-a-buyers-guide-for-gym-owners), and the sheet has no dated membership income to set it against, so no profit left or yield is shown. It is not priced here rather than guessed.';
  if (!cost) return `No dated Egyptian construction cost for a ${kind.label.toLowerCase()} yet, so it cannot be priced and the company will not borrow the housing figure for it.`;
  /* A plot bought before the district sheet existed carries no district, so there is no district rule to check. The
     check is a district rule (land against what flats repay), not a city one, so it is skipped rather than guessed. */
  if ((kindId === 'apartments' || kindId === 'mixed') && districtName) {
    /* v525 — A DISTRICT WITH NO PRICE OF ITS OWN IS PRICED ON ITS CITY, AND SAYS SO. The district count rule is still
       checked, but it no longer refuses on its own: where the district has no land price or no flat price, landFor and
       saleForDistrict return the city's asking median with the count and the date, and the card labels it. Only a city
       with no figure at all refuses here. */
    /* Name the missing piece: a district with land but no published street sale price cannot be priced for flats, and
       saying "no land price" about a district that has one is the kind of sentence that makes a card untrustworthy. */
    const sale = saleForDistrict(districtName, country, era);
    const land = landFor(districtName, country, era);
    /* v525 — land is checked before the sale sentence that quotes it: a city with neither figure was crashing here */
    if (!land) return `No sourced land price for ${where}, so a build there cannot be priced.`;
    if (!sale) return `No published street sale price for flats in ${where} yet, so a flat build cannot be priced here. Land is sourced at ${Math.round(land.perPlotSqm).toLocaleString('en-US')} a plot m²; the missing input is the flat sale price.`;
    /* v498 LAND AND SALE FROM THE SAME MARKET. The district's apartment sale describes ordinary-street flats. A plot
       whose land is one listing, a villa street, is a different market: pairing its land with the ordinary
       street sale invents a margin in one direction or the other, so the two are not paired here and the reason is said
       in the district's own terms. */
    /* v528 — LAND OF ONE PART OF THE CITY AGAINST FLATS FROM THE WHOLE CITY IS NOT A PRICE. A district with its own land
       row and no flat price of its own would be sold at the city's flat median: cheap outlying land against city
       apartments. It refuses, naming both rows. (Both rows from the city, as in Maamura, is like with like and stays.) */
    if (!land.cityFallback && sale.cityFallback) {
      return `${where} cannot be priced for flats. ${bothRows(where, land, sale)} Flats are only published for the whole of ${sale.cityName}, and that would price ${where}'s land against city apartments, so no sale price can be given for ${where}.`;
    }
    const ordinary = bestLandRow(districtName);
    const plotLand = Number(landPerPlotSqm) > 0 ? Number(landPerPlotSqm) : (ordinary ? landPriceOf(ordinary) : null);
    /* v525 — LIKE WITH LIKE. The plot's price is in the year being played and the district row is a 2026 anchor, so the
       comparison is made on the anchor: in 2037 the scaled price is 4.7 times the row, and every district in the city was
       being refused as a villa street. */
    const plotAnchor = Number(landPerPlotSqm) > 0 ? Number(landPerPlotSqm) / (eraFactor(country, era) || 1) : (ordinary ? landPriceOf(ordinary) : null);
    if (ordinary && pairableLandRow(districtName) && plotAnchor != null && plotAnchor > landPriceOf(ordinary) * 2) {
      return `This plot's land is one seller's asking figure, not what ordinary land in ${where} goes for, while flats there sell at ${sale.perSqm.toLocaleString('en-US')} a m² across the district's own listings. Those are two markets, so a flat profit left on this plot would be made up rather than sourced. Build offices or shops on it, or buy a plot at the district's ordinary land price.`;
    }
    /* The margin on this plot's own land, at the floors being built: a site that cannot repay its build is refused in
       numbers instead of being offered as a choice. */
    const m = siteMargin({ district: districtName, sizeSqm: 1, floors: Number(floors) || 1, country, era, landPerSqm: plotLand }, getMarket(country, era, null), Number(floors) || 1, kindId);
    /* v525 — whose land figure this is, said in the refusal too: a district priced on its city's median must not read as
       though the number were the district's own. */
    const cityNote = land && land.cityFallback ? ` The land figure is ${land.cityName}'s asking median, not ${districtName}'s own.` : '';
    if (m && m.marginPct == null && m.reason) return `Apartments do not work on ${districtName}: ${m.reason}. ${bothRows(where, land, sale)}`;
    if (m && m.marginPct != null && m.marginPct <= 0) {
      return `The flats at ${Number(floors) || 1} floor${(Number(floors) || 1) === 1 ? '' : 's'} do not repay the build on this land at ${Math.round(plotLand).toLocaleString('en-US')} a plot m²: the profit left is ${m.marginPct}%. Nothing is put up on a site that loses money before it starts. ${bothRows(where, land, sale)}`;
    }
  }

  /* v498 A COMMERCIAL SALE IS A CITY FIGURE, SO THE PLOT HAS TO BE IN THAT CITY'S MARKET. An office or a shop is valued
     on its city's own sale price; pairing that with a plot whose land is nowhere near the city's typical land row invents
     a margin (a fringe plot against a city shop price printed 68%). The test is one rule for every district: the plot's
     land must sit within a factor of two of the median land row of the city whose sale price is used. */
  if (kindId === 'offices' || kindId === 'shops' || kindId === 'mall') {
    const city = cityName;
    if (!city) return `No sourced ${kindId === 'offices' ? 'office' : 'shop'} sale price for ${where}: the sheet does not place it in a market city, and another city's figure would be a different market. Nothing is priced here rather than borrowed.`;
    /* a market city with no commercial sale figure of its own refuses by name, before any land test */
    const cityMarket = getMarket(country, era, city);
    const saleFigure = kindId === 'offices' ? cityMarket && cityMarket.officeSalePerSqm : cityMarket && cityMarket.shopSalePerSqm;
    if (!(saleFigure > 0)) return `No sourced ${kindId === 'offices' ? 'office' : 'shop'} sale price for ${city}, which is the city ${where} sits in, so ${useWord} there cannot be valued. Nothing is borrowed from another city.`;
    const typical = typicalLandForCity(city, country, era);
    const plotLand = Number(landPerPlotSqm) > 0 ? Number(landPerPlotSqm) : null;
    if (typical && plotLand != null && (plotLand > typical.median * 2 || plotLand < typical.median / 2)) {
      return `The ${city} ${kindId === 'offices' ? 'office' : 'shop'} sale is a city-wide figure, and this plot's land is ${Math.round(plotLand).toLocaleString('en-US')} a plot m² against a typical ${city} land row of ${typical.median.toLocaleString('en-US')}: a different market, so no profit left is shown for ${kindId === 'offices' ? 'an office' : 'a shop'} here.`;
    }
  }
  /* v498 A SUPERMARKET IS A RENT ASSET, NOT A SALE. Its foot is judged on the rent the floor earns against what it costs
     all-in, with its own band, because the sale side of a supermarket floor flips below cost by design and a sale margin
     would refuse every one of them. Band: 3% to 20% gross yield, stated on the card. */
  if (kindId === 'supermarket') {
    /* v498 — judged on the rent the building actually earns, from the same plan that will be built, against what it
       costs all-in. The band is the one a rent asset lives in here: 3% is the floor where it stops paying for itself,
       20% is the top of anything the sources support, and either side of it is refused in words with the numbers. */
    const v = supermarketValuation({ district: districtName, city: cityName, sizeSqm: STANDARD_PLOT.sizeSqm, floors: Number(floors) || 1, country, era, landPerPlotSqm });
    if (!v || v.yieldPct == null) return `No sourced shop rent or build cost for ${where}, so a supermarket cannot be valued there.`;
    if (v.yieldPct < 3 || v.yieldPct > 20) {
      return `The building earns ${Math.round(v.annualRent).toLocaleString('en-US')} a year against ${Math.round(v.allIn).toLocaleString('en-US')} all-in: a ${v.yieldPct}% yield, ${v.yieldPct < 3 ? 'below the 3% floor a rent asset has to clear to pay for itself' : 'above the 20% ceiling a rent asset reaches in this market, so the rent and the cost here are not a pair the sources support'}, so no supermarket is built here.`;
    }
  }
  /* v498 THE 40% CEILING. A margin above 40% is not a good deal, it is a pairing the sources do not support: the sale
     side is a city or a district figure and the land is one plot's asking price. It is refused in words with the three
     numbers rather than printed with a footnote under it. The same ceiling applies to flats. */
  const plotLand = Number(landPerPlotSqm) > 0 ? Number(landPerPlotSqm) : (landPriceOf(bestLandRow(districtName)) ?? null);
  const mkt = getMarket(country, era, cityName);
  const gate = kindId === 'supermarket' ? null : siteMargin({ district: districtName || null, sizeSqm: 1, floors: Number(floors) || 1, country, era, landPerSqm: plotLand }, mkt, Number(floors) || 1, kindId);
  /* v903 - THE CEILING IS THE DEVELOPER BAND, ON THE NUMBER THAT MATCHES IT. The old 40% gated the all-in margin against a
     figure no developer reports. The gate is now the developer-comparable margin against the FY2024 band of the four listed
     developers, with the all-in margin shown beside it on the card. */
  if (gate && gate.devMarginPct != null && gate.devMarginPct > DEVELOPER_GROSS_MARGIN_BAND.highPct) {
    return `The sale side here is ${Math.round(gate.salePerSqm).toLocaleString('en-US')} a m²${gate.whole ? ' (' + gate.saleLabel + ')' : ''} against this plot's land of ${Math.round(plotLand).toLocaleString('en-US')} a plot m²: that gives a developer profit left of ${gate.devMarginPct}%, above the ${DEVELOPER_GROSS_MARGIN_BAND.lowPct} to ${DEVELOPER_GROSS_MARGIN_BAND.highPct}% band the four listed developers reported for FY2024, so none is shown for ${useWord} here.`;
  }
  if (gate && gate.marginPct != null && gate.marginPct <= 0) {
    return `The sale side here is ${Math.round(gate.salePerSqm).toLocaleString('en-US')} a m² against this plot's land of ${Math.round(plotLand).toLocaleString('en-US')} a plot m²: that gives ${gate.marginPct}%, so ${useWord} lose money on this plot and none is put up.`;
  }
  return null;
}

/* A commercial building's finished value comes from the city's own office or shop sale and rent per sqm. Until those
   figures are in the market file, the build refuses in words: pricing shops off the residential pair is exactly the
   borrowed number this project does not allow. */
export function commercialValuesFor(market, kindId) {
  if (!market) return null;
  const retail = kindId === 'shops' || kindId === 'mall' || kindId === 'supermarket';
  const sale = retail ? (market.shopSalePerSqm ?? null) : (market.officeSalePerSqm ?? null);
  const rent = retail ? (market.shopRentPerSqm ?? null) : (market.officeRentPerSqm ?? null);
  if (sale == null || rent == null) return null;
  return { sale, rent };
}

export function buildCostForKind(districtName, sizeSqm, floors, kindId, country = missingCountry(), era = 2026) {
  const row = buildKindCost(districtName, kindId, country, era);
  if (!row) return null;
  return Math.round(row.perSqm * Number(sizeSqm) * Number(floors));
}

/* v498 ONE SOURCE FOR A PLOT'S MONEY. The land, the build and the sale of one plot must come from one row of one sheet,
   or the card, the project record, the margin and the unit prices each describe a different building. So a plot reads:
   - the land from its own district row (landFor), or the city's land figure when the plot was bought without a district;
   - the build from the grade band the kind is priced on (buildKindCost), never the city's carried construction figure;
   - the sale from its own district's published street asks (saleForDistrict), or the city's new-build index when the plot
     has no district.
   `base` says which of the two the three figures came from, and the card prints it, so nothing is silently mixed. */
export function siteFigures(plot, market, kindId = 'apartments') {
  const district = plot?.district || null;
  const country = plot?.country || (market && market.key ? String(market.key).split('_')[0] : null) || missingCountry();
  /* the build and the sale are priced in the year being played; only the land is the plot's own record, because that is
     money already spent. A plot held three years must not build at three-year-old prices. */
  const era = (market && market.era) || plot?.era || 2026;
  const land = district ? landFor(district, country, era) : null;
  /* v498 EACH USE ON ITS OWN SALE. Flats are valued on the district's published street asks; offices on the city's
     office sale; shops and supermarkets on the city's shop sale. One sale price for every use is what made offices and
     shops print the flat margin on the same plot. */
  /* the city a district sits in, so an office or a shop is valued on its own city's sale figures */
  const cityMarket = district ? (getMarket(country, era, cityForDistrict(district, country, era)) || market) : market;
  const saleForKind = (id) => {
    if (id === 'offices') return cityMarket && cityMarket.officeSalePerSqm != null ? { perSqm: cityMarket.officeSalePerSqm, basis: 'city office sale', source: cityMarket.officeSource || cityMarket.source || 'city office sale figure' } : null;
    if (id === 'shops' || id === 'supermarket' || id === 'mall') return cityMarket && cityMarket.shopSalePerSqm != null ? { perSqm: cityMarket.shopSalePerSqm, basis: 'city shop sale', source: cityMarket.shopSource || cityMarket.source || 'city shop sale figure' } : null;
    /* v903 - A NEW BUILD SELLS AT THE NEW-BUILD ASK, NOT AT THE DISTRICT'S RESALE ASK. saleForDistrict reads published
       street asks for RESALE stock, so the tab valued a project it was about to build at the price of a flat that already
       exists, and in Agami that price (8,500 a m2 in 2026) sat below the construction cost (9,850), so every build-and-sell
       read as a loss. The sheet carries the figure that describes this sale: newBuildPricePerSqm, the city's asking price
       for a new unit (Alexandria 30,300, premium new build in Smouha 45,200). A city figure is sourced for the city and not
       for a district without a row of its own, so a sale taken from it is marked an estimate and the card says so; a
       district with its own published row is not marked. */
    const nb = cityMarket && cityMarket.newBuildPricePerSqm;
    if ((id === 'apartments' || id === 'mixed') && nb != null && nb > 0) {
      const premium = cityMarket.premiumArea && district && String(district).toLowerCase().includes(String(cityMarket.premiumArea).toLowerCase());
      const per = premium && cityMarket.premiumNewBuildPerSqm ? cityMarket.premiumNewBuildPerSqm : nb;
      const own = district ? saleForDistrict(district, country, era) : null;
      /* a district's own published ask is district evidence and it wins where it is the higher of the two: a new build
         cannot sell for less than the stock already standing in the same street. Where the district's own figure is the
         lower one, as in Agami (8,500 resale against a 30,300 city new-build ask), it is a resale ask describing old
         stock and the city's new-build figure is the one that describes this sale, marked an estimate. */
      if (own && Number(own.perSqm) >= Number(per)) return own;
      return { perSqm: per, basis: premium ? 'city premium new-build ask' : 'city new-build ask', source: cityMarket.source || 'city new-build ask', estimate: true };
    }
    return district ? saleForDistrict(district, country, era) : null;
  };
  const sale = saleForKind(kindId);
  const build = buildKindCost(district, kindId, country, era);
  /* the land is what this plot was actually bought at, recorded on the plot; a plot with no record falls back to its
     district row, then the city figure. Nothing else is a land price for this site. */
  /* the plot record carries both what was paid and the per-sqm it was paid at; where the two disagree (an older save
     bought before districts were stored) the money actually paid is the truth, divided by the plot's own size. */
  const recordedLand = Number(plot?.landCost) > 0 && Number(plot?.sizeSqm) > 0
    ? Math.round(Number(plot.landCost) / Number(plot.sizeSqm))
    : (Number(plot?.landPerSqm) > 0 ? Number(plot.landPerSqm) : null);
  return {
    district,
    country,
    base: district ? 'district' : 'city',
    landFromRecord: recordedLand != null,
    landPerPlotSqm: recordedLand ?? (land ? land.perPlotSqm : (market ? landPricePerSqm(market) : null)),
    land: land || null,
    /* v902 - a city-wide request whose city figure the sheet takes from another district's listings is an estimate */
    estimate: !!(land && land.estimate),
    buildPerSqm: build ? build.perSqm : null,
    build: build || null,
    /* the residential index is a fallback for flats only; an office or a shop with no sourced sale is refused rather
       than valued on the flat price */
    salePerSqm: sale ? sale.perSqm : ((kindId === 'apartments' || kindId === 'mixed') && !district && market ? market.newBuildPricePerSqm : null),
    sale: sale || null,
    saleFromDistrict: !!sale,
    /* v903 - WHOSE FIGURE IS IT. True when the sale side is the city's new-build ask rather than this district's own row,
       so the margin built on it is an estimate and the card says so. */
    saleEstimate: !!(sale && sale.estimate),
    /* v525 — WHOSE FIGURE IS IT. landOwn/saleOwn say the district's own published figure was used; when it was not, the
       city median stands in and the card says so, with the city, the count and the date. */
    landOwn: !!(land && !land.cityFallback),
    landCity: (land && land.cityFallback) ? land.cityName : null,
    landCityListings: (land && land.cityFallback) ? land.listings : null,
    landCityDate: (land && land.cityFallback) ? land.date : null,
    saleOwn: !!(sale && !sale.cityFallback),
    saleCity: (sale && sale.cityFallback) ? sale.cityName : null,
    saleCityListings: (sale && sale.cityFallback) ? sale.listings : null,
    saleCityDate: (sale && sale.cityFallback) ? sale.date : null,
    saleSource: sale ? (sale.basis || '') : '',
    saleOwnListings: (sale && !sale.cityFallback) ? (Number(sale.listings) || 0) : null,
    saleOwnDate: (sale && !sale.cityFallback) ? (sale.date || null) : null,
    saleLabel: kindId === 'offices' ? 'the city office sale' : (kindId === 'shops' || kindId === 'supermarket' || kindId === 'mall') ? 'the city shop sale' : (sale && district ? (/^derived/.test(sale.basis || '') ? "the district's own published street asks" : "the district's " + (sale.basis || 'asking price') + (sale.date ? ', ' + sale.date : '')) : 'the city new-build index')
  };
}

/* v525 — A MARGIN BELOW -40% IS NOT A MARGIN, IT IS BAD DATA. Where the land is priced for villas and the sale is a
   district flat price, the two do not belong in one sentence and "-125.6%" reads as a broken game. Anything at or above
   -40% is shown as a number, however thin; anything under it refuses by name in the player's words. */
export const MARGIN_FLOOR_PCT = -40;

/* v903 - THE DEVELOPER'S OWN BAND. The 40% ceiling gated the game's all-in margin, which carries 8% fees and papers and 22% a
   year finance over 30 months; a listed developer's reported gross margin carries neither, so gating one against the other
   compared two different numbers. The gate is now the developer-comparable margin - revenue after net-to-gross, less land
   and build, before fees and papers and finance - against the band four listed Egyptian developers reported for FY2024:
   Palm Hills 34.3% (revenue 27,167m, gross profit 9,330m), TMG Holding 35.9% (42.6bn, 15.3bn), Emaar Misr 49.9%
   (19,003m, 9,480m), SODIC 55% (stated gross margin, 5.41bn gross profit). The all-in margin is shown beside it, labelled. */
export const DEVELOPER_GROSS_MARGIN_BAND = {
  lowPct: 34,
  highPct: 55,
  basis: 'gross profit left reported for FY2024 by four listed Egyptian developers',
  sources: [
    'Palm Hills Developments (PHDC), FY2024: money taken in 27,167m, gross profit 9,330m, 34.3%',
    'Talaat Moustafa Group Holding (TMG), FY2024: money taken in 42.6bn, gross profit 15.3bn, 35.9%',
    'Emaar Misr (EMFD), FY2024: money taken in 19,003m, gross profit 9,480m, 49.9%',
    'SODIC (OCDI), FY2024: gross profit 5.41bn at a stated 55% gross profit left'
  ]
};
const villaLandRefusal = 'the land there is priced for villas, not for flats';

/* The margin the same three figures produce, on the framework's own assumptions (fees and papers and finance), so the card
   cannot print a margin that its own land, build and sale do not support. Null when the sale side is missing. */
export function siteMargin(plot, market, floors, kindId = 'apartments') {
  const fig = siteFigures(plot, market, kindId);
  const n = Number(floors) || Number(plot?.floors) || 0;
  /* v525 — THE CITY FALLBACK ANSWERS FOR A DISTRICT WITH NO PRICE OF ITS OWN. There is no district refusal here any
     more: siteFigures has already fallen back to the city's asking median, labelled, and only a figure that is missing
     altogether refuses below. The -40% floor still refuses a pairing the sources do not support. */
  if (fig.landPerPlotSqm == null || fig.buildPerSqm == null || fig.salePerSqm == null || !(n > 0)) {
    return { ...fig, marginPct: null, reason: fig.salePerSqm == null ? (kindId === 'offices' ? 'no sourced office sale price for this city' : (kindId === 'shops' || kindId === 'supermarket' || kindId === 'mall') ? 'no sourced shop sale price for this city' : 'no published street sale price for flats') : fig.landPerPlotSqm == null ? 'no sourced land price' : 'no sourced build cost' };
  }
  const landPerBuildable = fig.landPerPlotSqm / n;
  if ((kindId === 'mixed' || kindId === 'apartments') && fig.district && n >= 2 && fig.country === 'egy') {
    const plotSqm = Number(plot?.sizeSqm) > 1 ? Number(plot.sizeSqm) : STANDARD_PLOT.sizeSqm;
    const v = buildingValuation({ district: fig.district, sizeSqm: plotSqm, floors: n, country: 'egy', era: (market && market.era) || plot?.era || 2026, landPerPlotSqm: fig.landPerPlotSqm, buildKind: kindId });
    if (v && (kindId === 'apartments' || v.shops > 0)) {
      const gross = plotSqm * n;
      const revenuePerGrossV = v.saleValue / gross;
      /* v903 - the developer-comparable margin, before fees and papers and finance, is what the FY2024 developer band gates */
      const devMarginPctV = revenuePerGrossV > 0 ? Math.round(((revenuePerGrossV - fig.buildPerSqm - landPerBuildable) / revenuePerGrossV) * 1000) / 10 : null;
      return {
        ...fig, floors: n, landPerBuildable: Math.round(landPerBuildable), revenuePerGross: Math.round(v.saleValue / gross), soft: Math.round(v.soft / gross), finance: Math.round(v.finance / gross),
        totalCost: Math.round(v.totalCost / gross), softTotal: Math.round(v.soft), financeTotal: Math.round(v.finance), marginPct: v.marginPct, devMarginPct: devMarginPctV, developerBand: DEVELOPER_GROSS_MARGIN_BAND, assumptions: MARGIN_ASSUMPTIONS,
        ...(v.marginPct != null && v.marginPct < MARGIN_FLOOR_PCT ? { marginPct: null, reason: villaLandRefusal } : {}),
        salePerSqm: fig.salePerSqm, whole: v,
        ...(kindId === 'mixed' ? { saleLabel: 'the whole building: ' + v.shops + ' ground-floor shops at the city shop sale (' + v.shopPerSqm.toLocaleString('en-US') + ' a m²) and ' + v.flats + ' flats at the district ask (' + v.flatPerSqm.toLocaleString('en-US') + ' a m²)' } : {})
      };
    }
  }
  const revenuePerGross = fig.salePerSqm * MARGIN_ASSUMPTIONS.netToGross;
  const devMarginPct = revenuePerGross > 0 ? Math.round(((revenuePerGross - fig.buildPerSqm - landPerBuildable) / revenuePerGross) * 1000) / 10 : null;
  const soft = revenuePerGross * MARGIN_ASSUMPTIONS.softPctOfRevenue;
  const finance = (landPerBuildable + fig.buildPerSqm * MARGIN_ASSUMPTIONS.financeShareOfBuild) * (MARGIN_ASSUMPTIONS.financeRatePct / 100) * (MARGIN_ASSUMPTIONS.months / 12);
  const totalCost = fig.buildPerSqm + landPerBuildable + soft + finance;
  return {
    ...fig,
    floors: n,
    landPerBuildable: Math.round(landPerBuildable),
    revenuePerGross: Math.round(revenuePerGross),
    soft: Math.round(soft),
    finance: Math.round(finance),
    totalCost: Math.round(totalCost),
    softTotal: Math.round(soft * (Number(plot?.sizeSqm) > 1 ? Number(plot.sizeSqm) : STANDARD_PLOT.sizeSqm) * n),
    financeTotal: Math.round(finance * (Number(plot?.sizeSqm) > 1 ? Number(plot.sizeSqm) : STANDARD_PLOT.sizeSqm) * n),
    marginPct: Math.round(((revenuePerGross - totalCost) / revenuePerGross) * 1000) / 10 < MARGIN_FLOOR_PCT ? null : Math.round(((revenuePerGross - totalCost) / revenuePerGross) * 1000) / 10,
    devMarginPct,
    developerBand: DEVELOPER_GROSS_MARGIN_BAND,
    ...(Math.round(((revenuePerGross - totalCost) / revenuePerGross) * 1000) / 10 < MARGIN_FLOOR_PCT ? { reason: villaLandRefusal } : {}),
    assumptions: MARGIN_ASSUMPTIONS
  };
}

/* v528 — THE MARGIN, WORKED OUT IN FULL. Every line the card prints comes from here and the margin is taken from the
   printed whole-number lines themselves, so anyone with the card can reproduce it to the digit. The sellable area is the
   plot's own: plot m² times floors times the share that is sellable, in whole flats, the same for every district. */
export function marginDerivation(m, sizeSqm, floors) {
  if (!m || m.marginPct == null) return null;
  const size = Number(sizeSqm) > 1 ? Number(sizeSqm) : STANDARD_PLOT.sizeSqm, n = Number(floors) || 0;
  const gross = size * n;
  let units = null, sellable, revenue, build, land, soft, finance;
  if (m.whole) {
    const v = m.whole;
    units = v.units.length; sellable = Math.round(v.netArea); revenue = Math.round(v.saleValue); build = Math.round(v.build); land = Math.round(v.land); soft = Math.round(v.soft); finance = Math.round(v.finance);
  } else {
    sellable = Math.round(gross * MARGIN_ASSUMPTIONS.netToGross);
    revenue = Math.round(m.salePerSqm * gross * MARGIN_ASSUMPTIONS.netToGross);
    build = Math.round(m.buildPerSqm * gross); land = Math.round(m.landPerPlotSqm * size);
    soft = Math.round(revenue * MARGIN_ASSUMPTIONS.softPctOfRevenue);
    finance = Math.round((land + build * MARGIN_ASSUMPTIONS.financeShareOfBuild) * (MARGIN_ASSUMPTIONS.financeRatePct / 100) * (MARGIN_ASSUMPTIONS.months / 12));
  }
  const cost = build + land + soft + finance, profit = revenue - cost;
  const marginPct = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : null;
  return { size, floors: n, gross, units, sellable, maxSellable: Math.round(gross * MARGIN_ASSUMPTIONS.netToGross), avgFlat: units ? Math.round(sellable / units) : null, saleEstimate: !!(m && m.saleEstimate), devMarginPct: (m && m.devMarginPct != null) ? m.devMarginPct : null, developerBand: DEVELOPER_GROSS_MARGIN_BAND, revenue, salePerSqm: Math.round(m.salePerSqm), build, buildPerSqm: Math.round(m.buildPerSqm), land, landPerPlotSqm: Math.round(m.landPerPlotSqm), soft, finance, cost, profit, marginPct,
    softPct: Math.round(MARGIN_ASSUMPTIONS.softPctOfRevenue * 100), netPct: Math.round(MARGIN_ASSUMPTIONS.netToGross * 100), financeRatePct: MARGIN_ASSUMPTIONS.financeRatePct, financeMonths: MARGIN_ASSUMPTIONS.months, financeBuildPct: Math.round(MARGIN_ASSUMPTIONS.financeShareOfBuild * 100) };
}

/* v498 LAND BY DISTRICT. The publisher's sheet is the only land price: one row per district from 1,600 Ameriya to
   108,108 Asafra seafront, each carrying its own basis, source and date. A district that carries a premium row beside
   its ordinary one (Smouha's villa street at 87,719 against its ordinary 4,500-5,300) is two choices, never one price. */
export const STANDARD_PLOT = { sizeSqm: 600, floors: 5 };

export function districtLandOffers(country = missingCountry(), era = 2026) {
  if (country !== 'egy') return []; /* the district land sheet is Egypt's; no foreign offers are priced off it */
  const rows = [];
  for (const c of plotChoices()) {
    const name = c.district || String(c.place).split(',')[0].trim();
    const land = landFor(name, country, era);
    if (!land) continue;
    /* v498 — where a district holds more than one land market, the row is named by the market it is, not by the
       district: Smouha's fringe and its villa street are two different places, and calling either one "Smouha" is how a
       fringe price ends up read as the district's. */
    const placeHead = String(c.place || '').split(',')[0].trim();
    /* a place that opens with the district itself ("New Cairo / Fifth Settlement, building plots") is named by the district, like every other district row; one that opens with the city ("Alexandria, Smouha ...") is named by what follows, as before. The tail alone read "building plots", a description with no place in it. */
    const subMarket = placeHead === name ? name : ((String(c.place || '').split(',').slice(1).join(',').trim()) || name);
    rows.push({
      id: 'd_' + rows.length, district: name, place: c.place, short: (land.otherRows && land.otherRows.length) ? subMarket : name, sizeSqm: STANDARD_PLOT.sizeSqm, floors: STANDARD_PLOT.floors,
      perPlotSqm: land.perPlotSqm, lowest: land.lowestPerPlotSqm, high: land.high, basis: land.basis, source: land.source, date: land.date, listings: land.listings,
      cityFallback: !!land.cityFallback,
      /* the city a row sits in: the city's own label on a fallback row, else the city the district belongs to. A later duplicate key here used to overwrite this with null on every own-price row, so the company's "near" list never held one. */
      cityName: land.cityFallback ? land.cityName : (cityForDistrict(name, country, era) || String(c.place || '').split(',')[0].trim() || null),
      premium: false, price: plotPriceFor(name, STANDARD_PLOT.sizeSqm, country, era)?.total ?? null
    });
    /* the premium row beside an ordinary district price: a single listing on a villa street, never the district price */
    for (const other of (land.otherRows || [])) {
      const detail = String(other.place || '').split(',').map(x => x.trim()).filter(Boolean);
      rows.push({
        id: 'd_' + rows.length, district: name, place: other.place || name, short: detail.slice(1).join(', ') || name, cityName: detail[0] || '', sizeSqm: STANDARD_PLOT.sizeSqm, floors: STANDARD_PLOT.floors,
        perPlotSqm: other.perPlotSqm, high: other.high, basis: other.basis, source: other.source, date: other.date, listings: other.listings,
        premium: true, price: Math.round(Number(other.perPlotSqm) * STANDARD_PLOT.sizeSqm)
      });
    }
  }
  return rows;
}

/* The land on offer in a city: sized plots at the market's own land price, so the number on the card is the number
   the plot costs. Nothing is invented: a city with no sourced land price has no offers. */
export function landOffers(S, market) {
  const per = landPricePerSqm(market);
  if (per == null) return [];
  const plots = [[400, 3], [600, 5], [900, 8], [300, 2], [1200, 10]];
  return plots.map(([sizeSqm, floors], i) => ({
    id: 'offer_' + i,
    sizeSqm,
    floors,
    buildable: sizeSqm * floors,
    perSqm: per,
    price: plotPrice(market, sizeSqm)
  }));
}

/* v498 — A UNIT'S MONEY IN THE YEAR BEING PLAYED. Rents and sale prices are sourced as 2026 figures; a unit minted before
   this fix carries those 2026 figures on a 1986 save, so the card, the letting, the sale and the supermarket business all
   read the unit's money through these two functions, computed for the life's own year. The stored figure is only a
   fallback for a unit whose basis cannot be re-derived. */
/* The district a unit stands in: stamped on the unit at handover, and for units handed over before that, read from the
   project that built them. One reader, so a floor in an older save is not left on a different basis. */
export function unitDistrict(S, u) {
  if (u && u.district) return u.district;
  const pr = u && S && S.propertyDev && (S.propertyDev.projects || []).find(x => x.id === u.projectId);
  return (pr && pr.district) || null;
}
export function unitRentNow(S, u) {
  return scaleUnitMoney(u.monthlyRent, u, S.year, 'rent', S);
}
export function unitSaleNow(S, u) {
  return scaleUnitMoney(u.salePrice, u, S.year, 'sale', S);
}
/* A unit's rent and sale price are minted in one year's money and stored. Every reader scales that stored figure from
   the year it was minted (moneyYear, 2026 for units that predate this field, which is the year the sheet's figures are
   in) to the year being played, so the card, the letting, the sale and the supermarket business all speak one year.
   v517 RULE: where a stored price and a shown price can drift apart across a year, the shown price wins and the ACTION
   calls the same function the card calls. v517 was the bulk sale summing u.salePrice while the card summed unitSaleNow:
   identical in 2026, and the button paid less than the card said from 2027 on. A new sell or pay action that reads a
   stored price must go through unitSaleNow / unitRentNow (or its own *Now), never the raw field. */
function scaleUnitMoney(value, u, year, kind = 'rent', S = null) {
  const base = Number(value);
  if (!(base > 0)) return 0;
  const country = u.country || (S && S.country) || missingCountry();
  const from = Number(u.moneyYear) || 2026;
  const to = Number(year) || from;
  if (from === to) return Math.round(base);
  /* v498 — the same index the wages on the card use, so rent, turnover and wages are one year's money and the wage bill
     is the same share of turnover in every year. The price index and the wage index are different series in this game;
     reading rent off one and wages off the other is what produced a card where wages were 0.02% of sales. */
  /* v529 — a flat's SALE moves with the price index, the one land, build and sale all use. Only what people are paid
     (rent here, wages elsewhere) moves with the wage index. */
  const f = kind === 'sale' ? priceFactor(country, to) / priceFactor(country, from) : wageFactor(country, to) / wageFactor(country, from);
  /* Weak19-C: a sale price also moves with the real housing market
     between the year it was minted and the year it is read (modelled
     seeded cycle, propertyMarketRisk). Rent does not: rent follows
     wages. Quote and charge both read unitSaleNow, so they stay equal
     in a downturn as well as a boom. Same-year sales are unchanged. */
  const mkt = kind === 'sale' && S ? propertyMarketFactor(S, country, from, to) : 1;
  return Math.round(base * f * mkt);
}
export function buyPlot(S, { country, era, city, sizeSqm, floors, district = null, perPlotSqm = null, kind = null, payer = null }) {
  ensurePropertyDev(S);
  /* the slice keeps building in the player's own country: a cross-border buy would need an exchange rate and a
     second cash book, so it refuses in words instead of charging one currency's price against another's cash */
  if (country !== S.country) return { ok: false, msg: 'You can only build in the country you live in for now.' };
  /* Weak11-B/C: a developer plot is a deed — the same age,
     foreigner and residence gate as a home, whoever pays. A minor
     could buy a plot here while every home route refused. */
  const ownBlock = propertyOwnershipBlock(S, country, null);
  if (ownBlock) return { ok: false, msg: ownBlock };
  const market = getMarket(country, era, city);
  if (!market) return { ok: false, msg: 'No sourced prices for ' + (city || country) + ' in ' + era + ', so a plot cannot be priced here.' };
  if (!(sizeSqm > 0) || !(floors > 0)) return { ok: false, msg: 'Give the plot a size and at least one floor.' };
  /* Weak19-C: the form's own limits are the market's limits. A caller
     asking for 400 floors or a 5 m2 plot was priced as if planning
     rules did not exist. */
  if (sizeSqm < 50 || sizeSqm > 50000) return { ok: false, msg: 'Plots sold here are 50 to 50,000 m².' };
  if (!Number.isInteger(floors) || floors > 40) return { ok: false, msg: 'Plots here are sold for buildings of 1 to 40 floors.' };
  /* a market whose land, construction and sale price describe different products refuses in words */
  if (market.buildRefused) return { ok: false, msg: market.buildRefused };
  /* no construction figure for this city means no build here: land would be bought against a number that is not
     this market's, so the refusal comes before any money moves */
  if (!constructionFor(market)) {
    return { ok: false, msg: 'No construction cost for ' + (city || country) + ' yet, so a build cannot be priced here. The country figure does not stand in for a city that has none.' };
  }
  /* v498: a district buy is priced from the publisher's sheet for that district, one price per plot. A plot with no
     district keeps the market's own land figure, which is the older path. */
  /* a plot bought for a kind of building is refused in words when that kind cannot be put up on it, before any money moves */
  const cost = district ? plotPriceFor(district, sizeSqm, country, era)?.total : plotPrice(market, sizeSqm);
  /* Weak19-C: the land figure the blocker and the plot record read is
     derived from the price actually charged, never from a caller-
     supplied per-m2 figure. A supplied figure of 1 could walk a villa-
     priced plot past the margin refusal while paying full price. */
  const effectivePerPlotSqm = cost != null && sizeSqm > 0 ? Math.round(cost / sizeSqm) : perPlotSqm;
  if (district && kind) {
    const why = buildKindBlocker(district, kind, floors, country, era, effectivePerPlotSqm, city);
    if (why) return { ok: false, msg: why };
  }
  if (district && cost == null) return { ok: false, msg: 'That district has no sourced land price, so a plot there cannot be priced.' };
  if (cost == null) {
    /* India's only land figure is a Ready Reckoner floor, a government valuation, so it would show a margin that is
       not real; the market exists but is deliberately left refusing until a market price lands. */
    let msg;
    if (country === 'ind') msg = 'No matched land and new-build price for India in ' + era + ' yet: the only land figure is a government value floor, and it would show a profit left that is not real.';
    /* an era other than the anchor has no land price, because land is not scaled off the house price index */
    else if (landIndexFor(country, era) == null && market.fromIndex) msg = 'No land price for ' + era + ': there is no sourced land price index, so land cannot be carried back from 2026. Building here refuses rather than guess.';
    else msg = 'No land price for this city yet, so a project cannot be priced here.';
    return { ok: false, msg };
  }
  /* v527 — A PLOT BOUGHT FROM A CONSTRUCTION COMPANY'S OWN CARD IS PAID BY THAT COMPANY, from its own account, and says so.
     It used to leave the player's cash whatever the card was, with the company balance untouched. The plot is then the
     company's. A short account refuses in words before anything moves; the player's cash is never the fallback. */
  /* Closing costs (modelled) ride with the deed price, from the
     same account that pays for the plot. */
  const closingCost = closingCostsQuote(S, cost, country, { firstHome: false }).native; /* Weak29-A: a development plot is not a first home */
  if (payer) {
    const c = ensureConstruction(S, payer);
    const book = companyBookCurrency(S, payer);
    const inBook = Math.round(convertCurrency(cost + closingCost, S.country, book, S.year));
    if (accountBalance(payer) < inBook) return { ok: false, msg: `The plot costs ${formatMoney(inBook, book)} with closing costs (modelled) and the company account holds ${formatMoney(accountBalance(payer), book)}. Move money in first.` };
    c.treasury.balance = accountBalance(payer) - inBook;
    c.log = [{ year: S.year, month: S.month, text: `Bought a ${sizeSqm} m² plot in ${district || (city ? cityLabel(city) : 'the city')} for ${formatMoney(inBook, book)} from the company account, closing costs (modelled) included.` }].concat(c.log || []).slice(0, 40);
    recordJournal(S, `${payer.name}: bought a ${sizeSqm} m² plot for ${formatMoney(inBook, book)} with closing costs (modelled), paid from the company account, not your cash.`, 'career');
  } else {
    if (S.money.cash < cost + closingCost) return { ok: false, msg: `Not enough cash for that plot: ${formatMoney(cost, S.country)} price plus ${formatMoney(closingCost, S.country)} closing costs (modelled).` };
    const paid = purchase(S, cost, `Bought a ${sizeSqm} m² plot for ${floors} ${floors === 1 ? 'floor' : 'floors'}`, 'cash', { category: 'housing' });
    if (!paid.ok) return paid;
    if (closingCost > 0) { const cp = purchase(S, closingCost, `Closing costs on the ${sizeSqm} m² plot (notary, transfer tax, registration, modelled)`, 'cash', { category: 'housing' }); if (!cp.ok) { walletMove(S, cost, 'Plot price refunded: purchase did not complete', 'housing'); return cp; } }
  }
  const plot = {
    id: nextId(S, 'plot'), country, era, city: city ? cityLabel(city) : null, cityId: cityId(city), sizeSqm, floors, district: district || null,
    landCost: cost, closingCostsNative: closingCost, closingCostsModelled: true, landPerSqm: district ? effectivePerPlotSqm : landPricePerSqm(market), currency: market.currency,
    boughtYear: S.year, boughtMonth: S.month, ownerCompanyId: payer ? payer.id : null
  };
  S.propertyDev.plots.push(plot);
  return { ok: true, msg: payer ? `Plot bought for ${cost}, paid from the ${payer.name} account.` : `Plot bought for ${cost}.`, plot };
}

function ensureConstructionAccount(S, company, amount) {
  return creditCompanyContract(S, company, amount);
}

/* Whole-home bedrooms come from the size, in plain bands: studio under
   60 sqm, then one to four bedrooms. Flats use flatBedsFor instead. */
export function bedsFor(sizeSqm) {
  if (!(sizeSqm > 0)) return null;
  if (sizeSqm < 60) return 0;
  if (sizeSqm < 90) return 1;
  if (sizeSqm < 130) return 2;
  if (sizeSqm < 180) return 3;
  return 4;
}

export function bedLabel(sizeSqm) {
  const b = bedsFor(sizeSqm);
  return b === 0 ? 'studio' : b + ' bed';
}

/* A building's mix is fixed by its own seed, so the same building always hands over the same units and two
   buildings in the same city do not hand over the same stack. */
function hash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function planUnits(project, market) {
  const total = Math.max(1, project.unitsPlanned);
  const floors = Math.max(1, project.floors || 1);
  const rand = rng(project.mixSeed || 1);
  const targetArea = total * project.unitSizeSqm;
  const isEgypt = Boolean(market && market.currency === 'EGP');
  let groundCommercial = isEgypt && floors >= 2 && rand() < 0.5;
  let groundKind = rand() < 0.5 ? 'shop' : 'office';
  /* v500 — A KIND IS WHAT IT SAYS. "Apartments" is flats on every floor and "Shops below, flats above" is shops on the
     ground floor and flats above, every time. Until now both kinds drew the ground floor from a coin, so the card priced
     one building and the plan built another. A project with no kind (an older save) keeps its drawn mix. */
  const fixedKind = project.buildKind === 'apartments' || project.buildKind === 'mixed';
  if (fixedKind) { groundCommercial = project.buildKind === 'mixed' && isEgypt && floors >= 2; groundKind = 'shop'; }

  /* units are spread over every floor the building has, and the top floor keeps at most two of them: a walk-up
     has one big top unit and at most one other, not a stack of three */
  const assigned = [];
  for (let i = 0; i < total; i++) assigned.push(Math.min(floors, Math.floor(i * floors / total) + 1));
  if (floors >= 2) {
    let topCount = assigned.filter(f => f === floors).length;
    for (let i = assigned.length - 1; i >= 0 && topCount > 2; i--) {
      if (assigned[i] === floors) { assigned[i] = floors - 1; topCount--; }
    }
  }
  const floorOf = i => assigned[i];
  const perFloorCount = [];
  for (let i = 0; i < total; i++) perFloorCount[floorOf(i)] = (perFloorCount[floorOf(i)] || 0) + 1;

  /* size weights: a small spread of real flat sizes, shuffled per floor, so the same size does not sit three in a
     row. The top floor gets one large unit and at most one other, which is how a walk-up is actually built. */
  const profile = [0.62, 0.8, 0.95, 1.0, 1.12, 1.3, 0.72, 1.05];
  const rows = [];
  for (let f = 1; f <= floors; f++) {
    const count = perFloorCount[f] || 0;
    const offset = Math.floor(rand() * profile.length);
    for (let j = 0; j < count; j++) {
      const pos = j + 1;
      const corner = pos === 1 || pos === count;
      let w;
      if (f === floors && count > 0) w = j === 0 ? 2.0 : (count === 2 ? 1.3 : 0.8 + 0.08 * j);
      else w = profile[(offset + j) % profile.length];
      if (corner) w *= 1.06;
      rows.push({ floor: f, pos, corner, w, commercial: groundCommercial && f === 1 });
    }
  }

  /* no more than two units of one size on a floor: nudge the extras by a square metre */
  const seen = new Map();
  for (const r of rows) {
    const key = r.floor;
    if (!seen.has(key)) seen.set(key, new Map());
    const m = seen.get(key);
    let w = r.w;
    let guard = 0;
    while (guard < 40) {
      const size = Math.round((w / rows.reduce((n, x) => n + x.w, 0)) * targetArea);
      const count = m.get(size) || 0;
      if (count < 2) { m.set(size, count + 1); break; }
      w *= 1.03;
      guard++;
    }
    r.w = w;
  }

  const sumW = rows.reduce((n, x) => n + x.w, 0);
  const sizes = rows.map(r => Math.max(20, Math.round((r.w / sumW) * targetArea)));
  /* the last unit absorbs the rounding so the building still sells exactly the area it planned */
  const drift = targetArea - sizes.reduce((n, x) => n + x, 0);
  sizes[sizes.length - 1] = Math.max(20, sizes[sizes.length - 1] + drift);

  const rawFactor = f => 1 + 0.005 * (f - 1);
  /* v525 — ONE DISTRICT, ONE SALE PRICE. The floor factor is centred on the area actually built, not on the unit count:
     a large top-floor flat at 1.12 lifted the building's blended price above the district ask, and the lift moved with
     the floor count (35,136 at five floors, 35,144 at eight). Weighting by each unit's own area makes the blended price
     the district's own figure at any floor count. */
  const areaTotal = sizes.reduce((n, x) => n + x, 0) || 1;
  const avgFactor = rows.reduce((n, x, i) => n + rawFactor(x.floor) * sizes[i], 0) / areaTotal;
  const floorFactor = f => rawFactor(f) / avgFactor;

  return rows.map((x, i) => {
    const sizeSqm = sizes[i];
    const number = x.floor * 100 + x.pos;
    /* v498 — A SUPERMARKET IS ONE TRADING FLOOR, NOT A STACK OF THEM. Nobody puts a supermarket on the third floor: the
       ground floor trades and the floors above are flats, which is how a building on a Smouha plot is actually put up.
       Until this, every floor carried the supermarket label while the rent code priced floors 2 and up on the flat rent,
       so the card said four supermarket floors and paid for one. One plan, one set of kinds, one set of rents. */
    const isSuper = project.buildKind === 'supermarket';
    const unitCommercial = isSuper ? x.floor === 1 : (x.commercial || project.buildKind === 'offices' || project.buildKind === 'shops' || project.buildKind === 'mall');
    const unitKind = (project.buildKind === 'offices') ? 'office'
      : isSuper ? (x.floor === 1 ? 'supermarket' : 'flat')
      : ((project.buildKind === 'shops' || project.buildKind === 'mall') ? 'shop' : (x.commercial ? groundKind : 'flat'));
    return {
      number, floor: x.floor, pos: x.pos, corner: x.corner,
      commercial: unitCommercial,
      kind: unitKind,
      sizeSqm,
      /* A flat's beds/baths come from its own size bands; a shop, office
         or supermarket floor has no bedrooms at all. */
      beds: unitKind === 'flat' ? flatBedsFor(sizeSqm) : null,
      baths: unitKind === 'flat' ? flatBathsFor(sizeSqm, flatBedsFor(sizeSqm)) : null,
      /* A ground-floor shop inside a residential build is let and sold at the district's own sourced retail pair. Where
         the district has no retail row of its own the publisher's city pair stands in and the unit says "city pair", so
         a city figure is never passed off as a district one. A district with neither keeps the refusal line. */
      monthlyRent: (project.buildKind === 'offices' || project.buildKind === 'shops' || project.buildKind === 'mall')
        ? Math.round((project.buildKind === 'offices' ? market.officeRentPerSqm : market.shopRentPerSqm) * sizeSqm * floorFactor(x.floor))
        : (unitCommercial ? (() => {
            const shop = shopRentFor(project.district || project.city || '', project.country || null, project.era || 2026);
            return shop ? Math.round(shop.perSqmMonth * sizeSqm * floorFactor(x.floor)) : null;
          })() : Math.round(market.referenceUnit.rentPerMonth * (sizeSqm / market.referenceUnit.sizeSqm) * floorFactor(x.floor))),
      shopRentFallback: unitCommercial && !(project.buildKind === 'offices' || project.buildKind === 'shops' || project.buildKind === 'mall') ? !!(shopRentFor(project.district || project.city || '', project.country || null, project.era || 2026) || {}).fallback : false,
      shopSaleFallback: unitCommercial && !(project.buildKind === 'offices' || project.buildKind === 'shops' || project.buildKind === 'mall') ? !!(shopSaleFor(project.district || project.city || '', project.country || null, project.era || 2026) || {}).fallback : false,
      salePrice: (project.buildKind === 'offices' || project.buildKind === 'shops' || project.buildKind === 'mall')
        ? Math.round((project.buildKind === 'offices' ? market.officeSalePerSqm : market.shopSalePerSqm) * sizeSqm * floorFactor(x.floor))
        : (isSuper && x.floor === 1 ? (() => {
            /* v498 — a supermarket floor's sale follows the rent it actually earns, capitalised at the yield the market
               itself implies (the city pair's annual rent over its sale price). Pricing it on the city shop ask while
               crediting the district's higher rent is what printed a sale worth twice what the building cost. */
            const shop = shopRentFor(project.district || project.city || '', project.country || null, project.era || 2026);
            const pair = shopSaleFor(project.city || project.district || '', project.country || null, project.era || 2026);
            const capRate = shop && pair && pair.perSqm > 0 ? (shop.perSqmMonth * 12) / pair.perSqm : null;
            if (!shop || !capRate) return null;
            return Math.round(((shop.perSqmMonth * 12) / capRate) * sizeSqm * floorFactor(x.floor));
          })()
        : (unitCommercial ? (() => {
            const shop = shopSaleFor(project.district || project.city || '', project.country || null, project.era || 2026);
            return shop ? Math.round(shop.perSqm * sizeSqm * floorFactor(x.floor)) : null;
          })() : Math.round(((siteFigures(project, market).salePerSqm) ?? market.newBuildPricePerSqm) * sizeSqm * floorFactor(x.floor))))
    };
  });
}

/* v498 — ONE VALUATION FOR A SUPERMARKET, BEFORE AND AFTER IT IS BUILT. The land card used to price a yield on a
   per-square-metre hypothetical while the finished card summed the rents of the units it actually planned, so the two
   read 42% and 15% for the same building. This runs the real plan: the same units, the same kinds, the same rents and
   the same sale prices startProject will hand over, so the card and the building cannot disagree. */
export function mixSeedFor(S, plotId, projectCount) {
  return hash32(String(S.seed) + '|' + String(plotId) + '|' + String(projectCount));
}

export function supermarketValuation({ district = null, city = null, sizeSqm = 600, floors = 5, country = missingCountry(), era = 2026, year = null, landPerPlotSqm = null, landCost = null, mixSeed = 1 }) {
  const cityName = city || cityForDistrict(district, country, era) || null;
  const market = getMarket(country, era, cityName);
  if (!market) return null;
  const buildArea = sizeSqm * floors;
  const unitSizeSqm = sizeSqm;
  const unitsPlanned = Math.max(1, Math.floor((buildArea * NET_TO_GROSS) / unitSizeSqm));
  const stub = { unitsPlanned, floors, unitSizeSqm, buildKind: 'supermarket', district, city: cityName, country, era, mixSeed, buildArea };
  const units = planUnits(stub, market);
  /* the plan is priced in the sheet's own year; the card has to read it in the year being played, by the same wage
     index unitRentNow and unitSaleNow use, or the land card and the finished building are a year apart */
  const toYear = Number(year) || Number(era) || 2026;
  const yearFactor = Number(era) && toYear !== Number(era) ? wageFactor(country, toYear) / wageFactor(country, Number(era)) : 1;
  const saleFactor = Number(era) && toYear !== Number(era) ? priceFactor(country, toYear) / priceFactor(country, Number(era)) : 1;
  const rentMonthly = Math.round(units.reduce((n, u) => n + (Number(u.monthlyRent) || 0), 0) * yearFactor);
  const saleValue = Math.round(units.reduce((n, u) => n + (Number(u.salePrice) || 0), 0) * saleFactor);
  const build = buildCostForKind(district, sizeSqm, floors, 'supermarket', country, era);
  const land = landCost != null ? Number(landCost) : (Number(landPerPlotSqm) > 0 ? Number(landPerPlotSqm) * sizeSqm : (landFor(district, country, era)?.perPlotSqm || 0) * sizeSqm);
  const allIn = (Number(build) || 0) + (Number(land) || 0);
  const annualRent = rentMonthly * 12;
  return {
    units, rentMonthly, annualRent, build: Number(build) || 0, land: Number(land) || 0, allIn,
    yieldPct: allIn > 0 ? Math.round((annualRent / allIn) * 1000) / 10 : null,
    saleValue, saleMarginPct: allIn > 0 ? Math.round((saleValue / allIn - 1) * 1000) / 10 : null,
    tradingFloors: units.filter(u => u.kind === 'supermarket').length,
    flats: units.filter(u => u.kind === 'flat').length
  };
}

/* v500 — ONE VALUATION FOR A MIXED BUILDING, BEFORE AND AFTER IT IS BUILT. "Shops below, flats above" earns the shop sale
   on its ground floor and the flat ask above it. The card used to price every floor at the flat ask while the finished
   building sold its shops at the city shop sale, so the card said 23% and the building sold at 3.6 times its cost. This
   runs the real plan (same units, same kinds, same sale prices startProject hands over) and takes the margin on what the
   whole building sells for, so the card, the building and the refusal read one number. */
export function buildingValuation({ district = null, city = null, sizeSqm = STANDARD_PLOT.sizeSqm, floors = 5, country = missingCountry(), era = 2026, landPerPlotSqm = null, landCost = null, buildKind = 'mixed' }) {
  const cityName = city || cityForDistrict(district, country, era) || null;
  const market = getMarket(country, era, cityName);
  if (!market) return null;
  const unitSizeSqm = unitSizeFor(cityName, 'apartment', market);
  const buildArea = sizeSqm * floors;
  const unitsPlanned = Math.max(1, Math.floor((buildArea * NET_TO_GROSS) / unitSizeSqm));
  const units = planUnits({ unitsPlanned, floors, unitSizeSqm, buildKind, district, city: cityName, country, era, mixSeed: 1, buildArea }, market);
  if (units.some(u => !(Number(u.salePrice) > 0))) return null;
  const saleValue = units.reduce((n, u) => n + (Number(u.salePrice) || 0), 0);
  const netArea = units.reduce((n, u) => n + (Number(u.sizeSqm) || 0), 0);
  const build = buildCostForKind(district, sizeSqm, floors, buildKind, country, era);
  const land = landCost != null ? Number(landCost) : (Number(landPerPlotSqm) > 0 ? Number(landPerPlotSqm) * sizeSqm : (landFor(district, country, era)?.perPlotSqm || 0) * sizeSqm);
  if (!(build > 0) || !(land > 0)) return null;
  const soft = saleValue * MARGIN_ASSUMPTIONS.softPctOfRevenue;
  const finance = (land + build * MARGIN_ASSUMPTIONS.financeShareOfBuild) * (MARGIN_ASSUMPTIONS.financeRatePct / 100) * (MARGIN_ASSUMPTIONS.months / 12);
  const totalCost = build + land + soft + finance;
  const shops = units.filter(u => u.kind === 'shop');
  const shopSale = shops.reduce((n, u) => n + u.salePrice, 0);
  const shopArea = shops.reduce((n, u) => n + u.sizeSqm, 0);
  return {
    units, saleValue: Math.round(saleValue), netArea, build: Math.round(build), land: Math.round(land), soft: Math.round(soft), finance: Math.round(finance), totalCost: Math.round(totalCost),
    marginPct: Math.round(((saleValue - totalCost) / saleValue) * 1000) / 10,
    shops: shops.length, flats: units.filter(u => u.kind === 'flat').length,
    shopPerSqm: shopArea > 0 ? Math.round(shopSale / shopArea) : null,
    flatPerSqm: (netArea - shopArea) > 0 ? Math.round((saleValue - shopSale) / (netArea - shopArea)) : null
  };
}

/* A project is named for its district plus a development name, the way a block is actually named, and no two
   buildings in one district share a name. The player can rename it. */
export const DEVELOPMENT_NAMES = [
  'Nile Gardens', 'Palm Court', 'El Zahraa', 'Sunrise Residence', 'Green Valley',
  'Cedar Court', 'Noor Gardens', 'Al Masah', 'Rose Garden', 'Gardenia'
];
/* A development is named for where it stands: Nile and El Zahraa are
   Egyptian names and do not appear on a Dubai or Riyadh villa. */
export const DEVELOPMENT_NAMES_BY_COUNTRY = {
  egy: DEVELOPMENT_NAMES,
  uae: ['Palm Court', 'Noor Gardens', 'Al Barsha Heights', 'Marina View', 'Falcon Court', 'Oasis Residence', 'Pearl Gardens', 'Safa Court'],
  sau: ['Noor Gardens', 'Palm Court', 'Al Nakheel', 'Wadi View', 'Falcon Court', 'Oasis Residence', 'Rimal Gardens', 'Diriyah Court'],
};
export function developmentNamesFor(country) {
  return DEVELOPMENT_NAMES_BY_COUNTRY[country]
    || ['Sunrise Residence', 'Green Valley', 'Cedar Court', 'Rose Garden', 'Gardenia', 'Palm Court', 'Hill View', 'Park Residence'];
}

function projectName(S, cityName, district, seed, country = null) {
  const place = district || cityLabel(cityName) || 'City';
  const taken = new Set((S.propertyDev.projects || []).map(p => p.name));
  const pick = rng(seed);
  const order = developmentNamesFor(country || S.country).map((n, i) => ({ n, k: pick() + i * 1e-9 })).sort((a, b) => a.k - b.k).map(x => x.n);
  for (const n of order) {
    const candidate = n + ', ' + place;
    if (!taken.has(candidate)) return candidate;
  }
  let k = 2;
  while (taken.has(order[0] + ' ' + k + ', ' + place)) k++;
  return order[0] + ' ' + k + ', ' + place;
}

export function renameProject(S, projectId, name) {
  const dev = ensurePropertyDev(S);
  const p = dev.projects.find(x => x.id === projectId);
  if (!p) return { ok: false, msg: 'Project not found.' };
  const clean = String(name || '').trim().slice(0, 60);
  if (!clean) return { ok: false, msg: 'Give the project a name.' };
  p.name = clean;
  return { ok: true, msg: 'Renamed to ' + clean + '.' };
}


/* Weak19-C — CONSTRUCTION RISK IS A CHOICE, NOT A SURPRISE TAX.
   A contractor build used to be a fixed price over fixed months: no
   permit wait, no delay, no overrun, nothing to decide after tapping
   Build. Now the player picks a contractor tier before ground breaks
   (the card quotes every number below, all modelled):
   - cheap: 6% under the build price, but a delay or an overrun is
     likelier each month and the finish sells for 3% less;
   - standard: the quoted price, middling risk;
   - careful: 7% over, delays and overruns are rare, finish sells
     for 2% more.
   Every tier waits for a building permit first (1 month, 2 for a
   tall block; no instalment is taken while waiting). A delay, when
   it comes, is the player's choice: pay overtime to hold the date,
   or accept a month later (off-plan buyers are then owed 1% of what
   they paid, modelled). Overruns add to the remaining build cost,
   capped at 15% of the original price in total. Rolls are seeded by
   project and month on site, so reloading cannot reroll them.
   Projects started before this (no contractor chosen) keep their old
   fixed price and months exactly: an old save is never repriced. */
export const CONTRACTORS = [
  { id: 'cheap', label: 'Cheap contractor', costMult: 0.94, delayChance: 0.12, overrunChance: 0.10, overrunMin: 0.03, overrunMax: 0.07, qualityMult: 0.97,
    line: '6% under the build price (modelled). Delays and cost overruns are likelier, and the finish sells for about 3% less.' },
  { id: 'standard', label: 'Standard contractor', costMult: 1, delayChance: 0.06, overrunChance: 0.05, overrunMin: 0.02, overrunMax: 0.05, qualityMult: 1,
    line: 'The quoted build price. Some delay and overrun risk (modelled).' },
  { id: 'careful', label: 'Careful contractor', costMult: 1.07, delayChance: 0.025, overrunChance: 0.02, overrunMin: 0.01, overrunMax: 0.03, qualityMult: 1.02,
    line: '7% over the build price (modelled). Delays and overruns are rare, and the finish sells for about 2% more.' }
];
export function contractorFor(id) { return CONTRACTORS.find(c => c.id === id) || null; }
export function permitMonthsFor(floors) { return Number(floors) >= 9 ? 2 : 1; }
export const OVERRUN_CAP_SHARE = 0.15;
export const OFF_PLAN_CAP_SHARE = 0.6;
export const PHASED_COST_MULT = 1.03;

function riskRoll(S, p, kind) {
  return (hash32(String(S.seed) + '|' + String(p.id) + '|' + kind + '|' + (Number(p.riskMonths) || 0)) % 10000) / 10000;
}
function offPlanReceipts(p) { return (p.offPlan || []).reduce((n, x) => n + (Number(x.price) || 0), 0); }
/* Weak24-D: of an off-plan price, the escrow share is held back until
   handover; only the rest is the developer's cash now. Old sales with
   no escrow field were paid in full. */
function offPlanCashNow(p) { return (p.offPlan || []).reduce((n, x) => n + (Number(x.cashNow ?? x.price) || 0), 0); }
function offPlanEscrowHeld(p) { return (p.offPlan || []).reduce((n, x) => n + (Number(x.escrow) || 0), 0); }

/* Who pays a project bill: the company account for a company-owned
   plot, the player's cash otherwise. One payer rule everywhere. */
function projectPayer(S, p) {
  const company = p.ownerPays && p.companyId ? companyById(S, p.companyId) : null;
  return company ? { company, balance: accountBalance(company) } : { company: null, balance: S.money.cash };
}
function projectCharge(S, p, amount, label) {
  const { company } = projectPayer(S, p);
  if (company) {
    const c = ensureConstruction(S, company);
    c.treasury.balance = accountBalance(company) - amount;
    c.log = [{ year: S.year, month: S.month, text: `${label}: ${formatMoney(amount, companyBookCurrency(S, company))} from the company account.` }].concat(c.log || []).slice(0, 40);
  } else walletMove(S, -amount, label, 'housing');
}

/* A delay has landed and waits for the player's choice. Paying
   overtime holds the finish date; accepting adds a month and pays
   off-plan buyers 1% of what they paid for the wait (modelled). */
export function resolveBuildDelay(S, projectId, choice) {
  const dev = ensurePropertyDev(S);
  const p = dev.projects.find(x => x.id === projectId);
  if (!p || !p.pendingDelay) return { ok: false, msg: 'That build is not waiting on a delay choice.' };
  if (choice === 'pay') {
    const cost = Math.round(Number(p.pendingDelay.overtimeCost) || 0);
    const { company, balance } = projectPayer(S, p);
    if (balance < cost) return { ok: false, msg: `Overtime costs ${formatMoney(cost, S.country)} and ${company ? 'the ' + company.name + ' account' : 'your cash'} holds ${formatMoney(balance, S.country)}. Accept the delay, or move money in first.` };
    projectCharge(S, p, cost, `${p.name || 'The build'}: overtime to hold the finish date (modelled)`);
    p.overtimePaid = Math.round((Number(p.overtimePaid) || 0) + cost);
    p.pendingDelay = null; p.stalled = null;
    recordJournal(S, `${p.name || 'The build'} hit a delay (${p.delayReason || 'site trouble'}). You paid ${formatMoney(cost, S.country)} of overtime (modelled) and the finish date holds.`, 'housing');
    return { ok: true, msg: `Overtime paid: ${formatMoney(cost, S.country)}. The finish date holds.` };
  }
  if (choice === 'accept') {
    const penalty = Math.round(offPlanReceipts(p) * 0.01);
    p.monthsLeft += 1; p.totalMonths += 1;
    p.delayMonths = (Number(p.delayMonths) || 0) + 1;
    p.pendingDelay = null; p.stalled = null;
    if (penalty > 0) {
      projectCharge(S, p, penalty, `${p.name || 'The build'}: late payment to off-plan buyers (modelled)`);
      p.offPlanPenalties = Math.round((Number(p.offPlanPenalties) || 0) + penalty);
    }
    recordJournal(S, `${p.name || 'The build'} will finish a month late.${penalty > 0 ? ` Off-plan buyers were paid ${formatMoney(penalty, S.country)} for the wait (modelled).` : ''}`, 'housing');
    return { ok: true, msg: penalty > 0 ? `A month later. Off-plan buyers paid ${formatMoney(penalty, S.country)} for the wait.` : 'A month later. No off-plan buyers to pay.' };
  }
  return { ok: false, msg: 'Choose: pay overtime, or accept the delay.' };
}

/* Weak24-D: off-plan selling is not legal everywhere in every era,
   and where it is legal the buyer's money is not all the developer's
   on day one. This table is modelled, not sourced law and not legal
   advice: from = first year off-plan sales are offered in that
   country, capShare = most of the units that may go off-plan,
   escrowShare = share of each price held back until handover.
   Before the from year the quote says so and no sale is taken; the
   units sell finished instead. */
export const OFF_PLAN_RULES = {
  egy: { from: 1985, capShare: 0.6, escrowShare: 0, line: 'developer instalment sales, no escrow held back (modelled)' },
  sau: { from: 2016, capShare: 0.5, escrowShare: 0.3, line: 'licensed off-plan sales with escrow (modelled)' },
  uae: { from: 2007, capShare: 0.6, escrowShare: 0.5, line: 'escrow-account off-plan sales (modelled)' },
  gbr: { from: 1960, capShare: 0.6, escrowShare: 0.1, line: 'off-plan deposits held back in part (modelled)' },
  usa: { from: 1960, capShare: 0.5, escrowShare: 0.1, line: 'state escrow rules, modelled as one share' },
  deu: { from: 1970, capShare: 0.7, escrowShare: 0.2, line: 'progress-payment rules (modelled)' },
  can: { from: 1976, capShare: 0.6, escrowShare: 0.15, line: 'deposit protection (modelled)' },
  aus: { from: 1970, capShare: 0.6, escrowShare: 0.1, line: 'deposit held in trust (modelled)' },
  nld: { from: 1970, capShare: 0.6, escrowShare: 0.05, line: 'a retention held back to handover (modelled)' },
  fra: { from: 1967, capShare: 0.7, escrowShare: 0.2, line: 'sale-before-completion progress caps (modelled)' },
  jpn: { from: 1972, capShare: 0.5, escrowShare: 0.2, line: 'deposit preservation (modelled)' },
  ita: { from: 2005, capShare: 0.6, escrowShare: 0.2, line: 'buyer guarantee rules (modelled)' },
  sgp: { from: 1965, capShare: 0.7, escrowShare: 0.3, line: 'progress payments through a project account (modelled)' },
  bra: { from: 1964, capShare: 0.6, escrowShare: 0.15, line: 'ring-fenced development funds (modelled)' },
  ind: { from: 2016, capShare: 0.5, escrowShare: 0.7, line: 'most buyer money escrowed until handover (modelled)' },
  che: { from: 1970, capShare: 0.5, escrowShare: 0.2, line: 'progress payments held back in part (modelled)' },
  swe: { from: 1970, capShare: 0.5, escrowShare: 0.15, line: 'housing-association deposit rules (modelled)' },
  tur: { from: 2013, capShare: 0.6, escrowShare: 0.2, line: 'prepaid-housing rules (modelled)' }
};
export function offPlanLegality(country, year) {
  const rule = OFF_PLAN_RULES[country] || null;
  const y = Number(year) || 2026;
  if (!rule) return { legal: false, rule: null, reason: `Off-plan sales are not offered in this country (modelled). Units sell finished.` };
  if (y < rule.from) return { legal: false, rule, reason: `Off-plan sales are not offered here in ${y}: in this modelled table they start in ${rule.from} (${rule.line}). Units sell finished.` };
  return { legal: true, rule, reason: null };
}

/* Selling a unit before it exists. The buyer takes the wait and the
   market risk, so the price is under the finished price, and the
   discount shrinks as the building rises (modelled: 18% under at
   ground-break to 3% under near handover). At most 60% of the units
   can go this way, so the developer keeps real skin in the building.
   One tap sells the next unit at the quoted price; each unit sells
   once, and a sold unit never lands in the portfolio at handover. */
export function offPlanQuote(S, p) {
  if (!p || p.done || p.abandoned) return null;
  const market = getMarket(p.country, p.era, p.cityId || p.city);
  if (!market) return null;
  const soldIdx = new Set((p.offPlan || []).map(x => x.index));
  const legality = offPlanLegality(p.country || S.country, S.year);
  const cap = legality.legal ? Math.floor((Number(p.unitsPlanned) || 0) * legality.rule.capShare) : 0;
  const plan = planUnits(p, market);
  const nextIndex = plan.findIndex((u, i) => !soldIdx.has(i) && Number(u.salePrice) > 0);
  const progress = Math.max(0, Math.min(1, (Number(p.paidSoFar) || 0) / Math.max(1, Number(p.buildCostTotal) || 1)));
  const factor = 0.82 + 0.15 * progress;
  const planYear = Number(p.era) || Number(p.startYear) || 2026;
  const finished = nextIndex >= 0 ? unitSaleNow(S, { salePrice: plan[nextIndex].salePrice, moneyYear: planYear, country: p.country }) : 0;
  const price = Math.round(finished * factor);
  const escrow = legality.legal ? Math.round(price * legality.rule.escrowShare) : 0;
  return {
    cap, sold: soldIdx.size, available: Math.max(0, cap - soldIdx.size),
    nextIndex, unit: nextIndex >= 0 ? plan[nextIndex] : null,
    finishedPrice: finished, price,
    discountPct: Math.round((1 - factor) * 100), progress,
    permitPending: (Number(p.permitMonthsLeft) || 0) > 0,
    receipts: offPlanReceipts(p), cashReceived: offPlanCashNow(p), escrowHeld: offPlanEscrowHeld(p),
    legal: legality.legal, legalReason: legality.reason, legalityLine: legality.rule?.line || null,
    capShare: legality.rule?.capShare ?? 0, escrowShare: legality.rule?.escrowShare ?? 0,
    cashNow: price - escrow, escrow
  };
}
export function sellOffPlan(S, projectId) {
  const dev = ensurePropertyDev(S);
  const p = dev.projects.find(x => x.id === projectId);
  if (!p || p.done || p.abandoned) return { ok: false, msg: 'That build is not running.' };
  if ((Number(p.permitMonthsLeft) || 0) > 0) return { ok: false, msg: 'The building permit is still waiting. Units can be sold off-plan once it is approved.' };
  if (p.pendingDelay) return { ok: false, msg: 'A delay on this build is waiting for your choice. Settle that before selling more units off-plan.' };
  const q = offPlanQuote(S, p);
  if (!q || q.nextIndex < 0) return { ok: false, msg: 'No unit in this building has a sourced sale price, so none can be sold off-plan.' };
  if (!q.legal) return { ok: false, msg: q.legalReason };
  if (q.available <= 0) return { ok: false, msg: `Off-plan sales stop at ${q.cap} of ${p.unitsPlanned} units (${Math.round(q.capShare * 100)}% here, modelled limit), so you keep a real share of the building. The rest sell finished.` };
  const sale = { index: q.nextIndex, number: q.unit.number, price: q.price, cashNow: q.cashNow, escrow: q.escrow, escrowShare: q.escrowShare, finishedPrice: q.finishedPrice, year: S.year, month: S.month };
  p.offPlan = (p.offPlan || []).concat([sale]);
  const escrowBit = q.escrow > 0 ? ` ${formatMoney(q.escrow, S.country)} of it is held in escrow until handover (modelled), so ${formatMoney(q.cashNow, S.country)} arrives now.` : '';
  const { company } = projectPayer(S, p);
  if (company) {
    creditCompanyContract(S, company, q.cashNow);
    recordJournal(S, `${company.name}: unit ${q.unit.number} in ${p.name || 'the build'} sold off-plan for ${formatMoney(q.price, S.country)}, ${q.discountPct}% under the finished price (modelled).${escrowBit} The money that arrived is in the company account.`, 'housing');
  } else {
    moneyEvent(S, q.cashNow, { line: m => `Unit ${q.unit.number} in ${p.name || 'the build'} sold off-plan for ${formatMoney(q.price, S.country)}, ${q.discountPct}% under the finished price (modelled). ${m} arrived now.${escrowBit}`, label: `Off-plan sale, unit ${q.unit.number}`, category: 'housing' });
  }
  return { ok: true, msg: `Unit ${q.unit.number} sold off-plan for ${formatMoney(q.price, S.country)} (${q.discountPct}% under the finished price, modelled).${escrowBit}`, sale };
}

export function startProject(S, plotId, { unitTypeId = 'apartment', buildKind = null, builder = null, contractor = null, phase = null } = {}) {
  ensurePropertyDev(S);
  const plot = S.propertyDev.plots.find(p => p.id === plotId);
  if (!plot) return { ok: false, msg: 'Plot not found.' };
  if (S.propertyDev.projects.some(p => p.plotId === plotId && !p.done && !p.abandoned)) return { ok: false, msg: 'A build is already running on this plot.' };
  /* Weak19-C: a finished building stands on this plot. Building again
     on the same land handed over a second set of units for no second
     land price. Demolishing is a different decision, elsewhere. */
  if (S.propertyDev.projects.some(p => p.plotId === plotId && p.done)) return { ok: false, msg: 'A finished building already stands on this plot. Buy another plot to build again.' };
  if (S.propertyDev.projects.some(p => p.plotId === plotId && p.abandoned)) return { ok: false, msg: 'This site was written off. Buy another plot to build again.' };
  const tier = contractor ? contractorFor(contractor) : null;
  if (contractor && !tier) return { ok: false, msg: 'Choose one of the listed contractors.' };
  const staged = phase === 'staged';
  if (staged && !(Number(plot.floors) >= 3)) return { ok: false, msg: 'Phased handover needs at least 3 floors: the lower floors open first, the rest at the end.' };
  /* v493 — a plot can be built by the player's own construction company. The company's base, crews and gear are
     checked before a penny moves, and a company that cannot take the site says which piece it is missing. */
  const company = builder?.companyId ? companyById(S, builder.companyId) : null;
  if (builder?.companyId) {
    const blocked = projectBlocker(S, company, plot);
    if (blocked) return { ok: false, msg: blocked.msg, blocker: blocked.code };
  }
  /* the build is priced in the year it starts, not the year the land was bought: the card quotes this year's figures,
     and the charge has to be the figure on the card. */
  /* v531 — the plot's stored era is the year the land sheet was anchored (2026), not the year being played: reading it
     first priced a 1996 build at 2026 money and charged 17.7M for a build the card quoted at 1.5M. */
  const era = Number(S.year) || Number(plot.era) || 2026;
  const market = getMarket(plot.country, era, plot.cityId || plot.city);
  if (!market) return { ok: false, msg: 'No sourced property figures for this plot.' };
  if (market.buildRefused) return { ok: false, msg: market.buildRefused };
  if (!constructionFor(market)) return { ok: false, msg: 'No construction cost for this city, so the build cannot be priced.' };
  const kindRow = buildKind ? BUILD_KINDS.find(k => k.id === buildKind) : null;
  if (kindRow && kindRow.value === 'commercial' && !commercialValuesFor(market, kindRow.id)) {
    return { ok: false, msg: 'No sourced ' + (kindRow.id === 'offices' ? 'office' : 'shop') + ' sale and rent per sqm for ' + (plot.city || plot.country) + ' yet, so a ' + kindRow.label.toLowerCase() + ' build cannot be valued here. It refuses rather than price it off the housing figures.' };
  }
  const unitType = UNIT_TYPES.find(u => u.id === unitTypeId) || UNIT_TYPES[0];
  /* a supermarket trades one floor at a time, so its unit is the whole floor plate rather than a 90 m2 retail bay */
  const unitSizeSqm = (kindRow && kindRow.floorPlateUnits) ? Number(plot.sizeSqm) : unitSizeFor(plot.cityId || plot.city, unitType.id, market);
  const buildArea = plot.sizeSqm * plot.floors;
  const baseTotal = buildKind ? (buildCostForKind(plot.district, plot.sizeSqm, plot.floors, buildKind, plot.country || S.country, era) ?? buildCostTotal(market, plot.sizeSqm, plot.floors, plot.district, plot.country || S.country, era)) : buildCostTotal(market, plot.sizeSqm, plot.floors, plot.district, plot.country || S.country, era);
  if (!(baseTotal > 0)) return { ok: false, msg: 'No sourced build cost for this plot, so the build cannot be priced.' };
  /* the contractor tier and the phasing choice move the quoted price
     before any money moves, so the card and the charge stay one number */
  const total = Math.round(baseTotal * (tier ? tier.costMult : 1) * (staged ? PHASED_COST_MULT : 1));
  const buildOnlyMonths = buildMonths(plot.floors);
  const permitMonths = tier ? permitMonthsFor(plot.floors) : 0;
  const months = buildOnlyMonths + permitMonths;
  const upfront = Math.round(total * 0.1);
  /* v527 — THE ACCOUNT THAT OWNS THE PLOT PAYS FOR THE BUILD. A plot the company bought is built with the company's money;
     a plot the player bought as a developer is built with his, paid to his contractor. One rule, said on the card. */
  const ownerPays = !!(company && plot.ownerCompanyId && plot.ownerCompanyId === company.id);
  if (ownerPays) {
    const book = companyBookCurrency(S, company);
    const upBook = Math.round(convertCurrency(upfront, S.country, book, S.year));
    if (accountBalance(company) < upBook) return { ok: false, msg: `The 10% on start costs ${formatMoney(upBook, book)} and the ${company.name} account holds ${formatMoney(accountBalance(company), book)}. Move money in first; your own cash is not used for a plot the company owns.` };
  } else if (S.money.cash < upfront) return { ok: false, msg: 'Not enough cash for the 10% on start.' };
  if (ownerPays) {
    const c = ensureConstruction(S, company);
    const book = companyBookCurrency(S, company);
    const upBook = Math.round(convertCurrency(upfront, S.country, book, S.year));
    c.treasury.balance = accountBalance(company) - upBook;
    c.log = [{ year: S.year, month: S.month, text: `Paid the 10% on start, ${formatMoney(upBook, book)}, from the company account.` }].concat(c.log || []).slice(0, 40);
    recordJournal(S, `${company.name}: the 10% on start of the build, ${formatMoney(upBook, book)}, paid from the company account, not your cash.`, 'career');
  } else if (company) {
    /* the 10% on start is the developer's first payment to the builder: with the player's own company it lands in the
       company account, the same as every later instalment */
    walletMove(S, -upfront, `${company.name}: construction instalment on start`, 'housing');
    ensureConstructionAccount(S, company, upfront);
  } else {
    const paid = purchase(S, upfront, `Broke ground on an apartment block`, 'cash', { category: 'housing' });
    if (!paid.ok) return paid;
  }
  const companySupplier = company?.construction?.supplierId || 'merchant';
  const project = {
    id: nextId(S, 'dev'), plotId, country: plot.country, era: plot.era, city: plot.city, cityId: plot.cityId,
    companyId: company ? company.id : null,
    ownerPays,
    companyName: company ? company.name : null,
    supplierId: company ? companySupplier : null,
    crewId: builder?.crewId || null,
    floors: plot.floors, district: plot.district || market.district || null,
    name: buildKind === 'supermarket'
      ? `${plot.district || plot.city || 'City'} Supermarket`
      : projectName(S, plot.city, market.district, hash32(String(S.seed) + '|' + String(plot.id) + '|name'), plot.country),
    mixSeed: hash32(String(S.seed) + '|' + String(plot.id) + '|' + String(S.propertyDev.projects.length)),
    unitTypeId: unitType.id, unitSizeSqm, buildKind: buildKind || null,
    buildArea, buildCostTotal: total, paidSoFar: upfront, cashOut: upfront, startYear: S.year || plot.era || 2026,
    totalMonths: months, monthsLeft: months, done: false,
    monthlyInstalment: Math.ceil((total - upfront) / buildOnlyMonths),
    contractorId: tier ? tier.id : null, contractorLabel: tier ? tier.label : null,
    riskModel: tier ? 'weak19c' : null, buildCostBase: baseTotal,
    permitMonths, permitMonthsLeft: permitMonths, buildOnlyMonths,
    phase: staged ? 'staged' : 'all', phase1Done: false, offPlan: [], mintedIndices: [],
    sellableArea: Math.round(buildArea * NET_TO_GROSS),
    unitsPlanned: Math.max(1, Math.floor((buildArea * NET_TO_GROSS) / unitSizeSqm))
  };
  if (company) {
    project.materials = materialsForProject(S, project, companySupplier);
    const crew = (company.construction?.crews || []).find(x => x.id === builder?.crewId) || (company.construction?.crews || []).find(x => !x.projectId && !x.incomplete);
    if (crew) { crew.projectId = project.id; project.crewId = crew.id; project.crewName = crew.name; }
    project.companyPaid = upfront;
  }
  /* v500 — a developer pays the fees and papers and the finance as well as the builder, and the card's margin has always counted
     both. They are charged here, from the same figures the card showed, so the margin a player is shown is the margin the
     building pays: finance is interest on the drawn land and build, charged with each month's instalment, and the soft
     costs are paid at handover. A kind the card gives no margin for carries neither. */
  if (buildKind && buildKind !== 'supermarket' && buildKind !== 'mall') {
    const sm = siteMargin({ ...plot, era }, market, plot.floors, buildKind);
    if (sm && sm.marginPct != null && sm.softTotal > 0) {
      project.softTotal = sm.softTotal; project.softPaid = false;
      project.financeTotal = sm.financeTotal || 0; project.financePaid = 0;
    }
  }
  S.propertyDev.projects.push(project);
  const riskBit = tier ? ` ${tier.label}: permit first (${permitMonths} month${permitMonths === 1 ? '' : 's'}, no instalment while waiting), then ${buildOnlyMonths} months building${staged ? ', lower floors handed over first (phased, 3% over, modelled)' : ''}. Delay and overrun risk is modelled; a delay will ask you to choose.` : '';
  return { ok: true, msg: (company ? `Build started with ${company.name}: ${months} months, ${project.unitsPlanned} units.` : `Build started: ${months} months, ${project.unitsPlanned} units.`) + riskBit, project };
}

/* The year index applied to what a build spends this year, relative to the year it started: the one wageFactor series the
   unit sale and rent already use. 1 in the start year. */
export function projectIndex(S, p) {
  const country = p.country || S.country || missingCountry();
  const from = Number(p.startYear) || Number(p.era) || Number(S.year) || 2026;
  const to = Number(S.year) || from;
  if (from === to) return 1;
  const r = priceFactor(country, to) / priceFactor(country, from);
  return r > 0 ? r : 1;
}

/* v529 — WHAT A BUILD IS EXPECTED TO RETURN IN NOMINAL MONEY. The card's margin is at today's prices. A build that
   crosses a year boundary pays its later instalments, finance and fees and papers, and sells its flats, in a later year's
   money, all by the one price index (projectIndex). This walks the same months the project walks, with the same
   rounding, from the card's own lines (marginDerivation): the land and the 10% on start in the start month's money,
   each month's instalment and finance at that month's year index, the fees and papers at handover, the flats at the handover
   year's index. */
export function nominalProjection(S, x, startYear = null, startMonth = null) {
  if (!x || !(x.revenue > 0)) return null;
  const country = S.country || missingCountry();
  const sy = Number(startYear) || Number(S.year) || 2026;
  const sm = Number(startMonth) || Number(S.month) || 1;
  const months = buildMonths(x.floors);
  const idx = y => { const r = priceFactor(country, y) / priceFactor(country, sy); return r > 0 ? r : 1; };
  const total = x.build, upfront = Math.round(total * 0.1), inst = Math.ceil((total - upfront) / months);
  const F = x.finance, SOFT = x.soft;
  let paid = upfront, finPaid = 0, cost = x.land + upfront, left = months, k = 0, yr = sy, mo = sm;
  while (left > 0 && k < 600) {
    k++; mo += 1; if (mo > 12) { mo = 1; yr += 1; }
    const r = idx(yr);
    const remaining = total - paid;
    const draw = left <= 1 ? remaining : Math.min(inst, remaining);
    const finDue = F > 0 ? (left <= 1 ? Math.max(0, F - finPaid) : Math.min(Math.round(F / months), Math.max(0, F - finPaid))) : 0;
    cost += Math.round(draw * r) + Math.round(finDue * r);
    paid += draw; finPaid += finDue; left -= 1;
    if (left <= 0) cost += Math.round(SOFT * r);
  }
  const revenue = Math.round(x.revenue * idx(yr));
  const profit = revenue - cost;
  return { startYear: sy, startMonth: sm, doneYear: yr, doneMonth: mo, months, crossesYear: yr !== sy, index: idx(yr), cost, revenue, profit, marginPct: Math.round((profit / revenue) * 1000) / 10 };
}

/* v527 — A COMPANY-OWNED BUILD THAT CANNOT PAY IS SUSPENDED, BY NAME, AND IT COSTS SOMETHING TO BE SHORT.
   While the account cannot pay an instalment: no month of the build runs, no new month is charged, each instalment that
   falls due is written down as missed (itemised, in that month's money), and interest keeps accruing on what has already
   been drawn. Nothing is repossessed, abandoned or destroyed. When the account covers the missed instalments and the
   interest, they are taken in order, the build counts them as paid, and the site runs again. The cost of being short is
   the delay and the interest, and both are on the card. The interest is an estimate: the build's own finance cost for
   one month, scaled by the share of the build already drawn. */
export function suspensionCost(S, p) {
  const sus = p && p.suspended;
  if (!sus) return null;
  const missed = Array.isArray(sus.missed) ? sus.missed : [];
  const missedCash = missed.reduce((n, x) => n + (Number(x.cash) || 0), 0);
  /* v528: the cost of debt has one owner, the build's own monthly finance. The finance for a missed month is not dropped,
     it is charged when the build runs again, so there is no second, separate interest charge for the delay. */
  return { missed, missedCash, accrued: 0, total: missedCash, months: Number(sus.months) || missed.length, since: sus.since };
}
/* ONE LINE FOR THE SUSPENDED STATE, written from the live suspension and the live balance, so the project card, the red
   line on the site list and the resume refusal can never read two different numbers. */
export function suspendedLine(S, p) {
  const company = companyById(S, p.companyId);
  const cost = suspensionCost(S, p);
  if (!company || !cost) return '';
  const book = companyBookCurrency(S, company);
  const inBook = Math.round(convertCurrency(cost.total, S.country, book, S.year));
  /* v659 - THE BUILDER IS CLOSED. A closed company cannot take money, so the card does not tell him to fund it. The build stays
     stopped and nothing is lost: the instalments already paid and the site are his. Two ways out, his choice: another property
     company takes the site over and pays what is owed (reassignBuild), or he walks away and the site is written off
     (abandonBuild). Nothing is taken from his cash and nothing is written off on its own. */
  if (company.dead) {
    return `${company.name} has closed${company.deadYear ? ` (${MONTH_NAMES_SHORT[(company.deadMonth || 1) - 1]} ${company.deadYear})` : ''}, so this build stays stopped and nothing is lost. ${formatMoney(inBook, book)} is owed for ${cost.missed.length} missed instalment${cost.missed.length === 1 ? '' : 's'}. Another of your property companies can take the site over and pay it, or you can walk away and give up the site; neither happens until you choose.`;
  }
  return `Suspended ${cost.months} month${cost.months === 1 ? '' : 's'}. Resuming costs ${formatMoney(inBook, book)} (${cost.missed.length} missed instalment${cost.missed.length === 1 ? '' : 's'}) and the ${company.name} account holds ${formatMoney(accountBalance(company), book)}.`;
}
/* the hand-over hold, from the live balance, for the Develop tab's list */
export function handoverLine(S, p) {
  const st = p && p.stalled;
  const company = companyById(S, p.companyId);
  if (!st || st.code !== 'handover' || !company) return '';
  const book = companyBookCurrency(S, company);
  const held = accountBalance(company);
  return `Built, waiting on the fees and papers of ${formatMoney(st.amountDue, book)}. The ${company.name} account holds ${formatMoney(held, book)}${held < st.amountDue ? `, still short by ${formatMoney(st.amountDue - held, book)}` : ''}. Nothing was taken; they are paid at the next month's turn once the account holds them, and then the units land.`;
}
function suspendedMonth(S, p, r) {
  const sus = p.suspended;
  const dueBase = Math.max(0, p.buildCostTotal - p.paidSoFar - sus.missed.reduce((n, x) => n + x.draw, 0));
  const draw = p.monthsLeft <= 1 ? dueBase : Math.min(p.monthlyInstalment, dueBase);
  if (draw > 0) sus.missed.push({ year: S.year, month: S.month, draw, cash: Math.round(draw * r) });
  sus.months = (Number(sus.months) || 0) + 1;
}
/* take the missed instalments in order from the company account; all or nothing */
export function resumeBuild(S, p) {
  const company = companyById(S, p.companyId);
  const cost = suspensionCost(S, p);
  if (!company || !cost) return { ok: false };
  const book = companyBookCurrency(S, company);
  const inBook = Math.round(convertCurrency(cost.total, S.country, book, S.year));
  if (accountBalance(company) < inBook) {
    return { ok: false, short: inBook - accountBalance(company), msg: suspendedLine(S, p) };
  }
  const c = ensureConstruction(S, company);
  let bal = accountBalance(company);
  const lines = [];
  for (const x of cost.missed) {
    bal -= x.cash; p.paidSoFar += x.draw; p.cashOut = (p.cashOut || 0) + x.cash; p.companyPaid = Math.round((Number(p.companyPaid) || 0) + x.cash);
    lines.push(`Missed instalment of ${MONTH_NAMES_SHORT[(x.month || 1) - 1]} ${x.year}: ${formatMoney(x.cash, book)} taken from the account.`);
  }
  c.treasury.balance = Math.round(bal);
  c.log = lines.map(t => ({ year: S.year, month: S.month, text: t })).concat(c.log || []).slice(0, 40);
  recordJournal(S, `${company.name}: ${p.name || 'the build'} is running again after ${cost.months} month${cost.months === 1 ? '' : 's'} suspended. Taken from the company account, not your cash: ${cost.missed.length} missed instalment${cost.missed.length === 1 ? '' : 's'}, ${formatMoney(inBook, book)} in all.`, 'career');
  p.suspendedHistory = (p.suspendedHistory || []).concat([{ months: cost.months, paid: inBook }]);
  p.suspended = null; p.stalled = null;
  return { ok: true, paid: inBook, lines };
}
/* v659 - a closed builder's site is his to move. The new company must be a living company of his; the missed instalments stay
   owed and are taken from its account by the ordinary resume at the next month's turn. */
export function reassignBuild(S, p, newCompanyId) {
  const to = companyById(S, newCompanyId), from = companyById(S, p && p.companyId);
  if (!p || p.done || p.abandoned || !from || !from.dead) return { ok: false, msg: 'That build does not have a closed builder.' };
  if (!to || to.dead || !isConstructionCompany(to)) return { ok: false, msg: 'Pick a property company of yours that is still trading.' };
  p.companyId = to.id; p.builderClosed = null;
  recordJournal(S, `${to.name} takes over ${p.name || 'the build'} from ${from.name}. The missed instalments are taken from its account when it holds them; nothing comes from your cash.`, 'career');
  return { ok: true };
}
export function abandonBuild(S, p) {
  if (!p || p.done || p.abandoned) return { ok: false, msg: 'Nothing to give up on.' };
  p.abandoned = { year: S.year, month: S.month, paid: Math.round(Number(p.paidSoFar) || 0) };
  p.stalled = null; p.pendingDelay = null;
  /* Weak19-C: off-plan buyers paid for units that will now never
     exist. Their money goes back before the site is written off;
     keeping it would be selling the same flat twice. */
  const refund = offPlanReceipts(p);
  const refundCharged = offPlanCashNow(p);
  const escrowBack = offPlanEscrowHeld(p);
  if (refundCharged > 0) {
    projectCharge(S, p, refundCharged, `${p.name || 'The build'}: off-plan buyers refunded`);
    p.offPlanRefunded = refund;
  }
  recordJournal(S, `You wrote off ${p.name || 'the build'}. ${formatMoney(p.abandoned.paid, S.country)} already paid is not recovered.${refund > 0 ? ` Off-plan buyers were refunded ${formatMoney(refund, S.country)}${escrowBack > 0 ? ` (${formatMoney(escrowBack, S.country)} of it straight from escrow, modelled)` : ''}.` : ''}`, 'career');
  return { ok: true, refund, refundCharged, escrowBack };
}
export function resumeSuspendedBuilds(S, company) {
  const out = [];
  for (const p of (ensurePropertyDev(S).projects || [])) if (!p.done && p.suspended && p.companyId === company.id) out.push({ project: p, res: resumeBuild(S, p) });
  return out;
}
const MONTH_NAMES_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* WHAT THE BUILD WILL ASK THE ACCOUNT FOR NEXT MONTH — one place, so the payment and the runway cannot drift apart.
   The instalment is fixed in the money of the year the build started and charged at the year index the sale uses; the
   finance interest is spread over the build's own months. A build in its last month is asked for whatever is left. */
export function nextBuildInstalment(S, p) {
  const remaining = p.buildCostTotal - p.paidSoFar;
  const draw = p.monthsLeft <= 1 ? remaining : Math.min(p.monthlyInstalment, remaining);
  const awaitingSoft = p.monthsLeft <= 0 && p.paidSoFar >= p.buildCostTotal;
  const r = projectIndex(S, p);
  const drawCash = Math.round(draw * r);
  const finDue = (p.financeTotal > 0 && !awaitingSoft)
    ? (p.monthsLeft <= 1 ? Math.max(0, p.financeTotal - (p.financePaid || 0)) : Math.min(Math.round(p.financeTotal / Math.max(1, p.totalMonths)), Math.max(0, p.financeTotal - (p.financePaid || 0))))
    : 0;
  const finCash = Math.round(finDue * r);
  return { draw, drawCash, finDue, finCash, need: drawCash + finCash, awaitingSoft, index: r };
}

/* Every running build a company owns, and what each will ask its account for next month. */
export function companyBuildDueNextMonth(S, companyId) {
  let due = 0; const lines = [];
  for (const p of ensurePropertyDev(S).projects || []) {
    if (p.done || p.companyId !== companyId || !p.ownerPays || p.suspended) continue;
    const inst = nextBuildInstalment(S, p);
    if (inst.need > 0) { due += inst.need; lines.push({ id: p.id, name: p.name, need: inst.need }); }
  }
  return { due: Math.round(due), lines };
}

/* Hand over some or all of a project's planned units: the lower
   floors at a phased handover, the rest at the end. A unit sold
   off-plan or already handed over never lands twice. The finish
   quality of the chosen contractor moves the sale price (modelled). */
function mintProjectUnits(S, dev, p, onlyFloorsUpTo = null) {
  const market = getMarket(p.country, p.era, p.cityId || p.city);
  const planYear = Number(p.era) || Number(p.startYear) || 2026;
  const tier = contractorFor(p.contractorId);
  const quality = tier ? tier.qualityMult : 1;
  const soldIdx = new Set((p.offPlan || []).map(x => x.index));
  p.mintedIndices = Array.isArray(p.mintedIndices) ? p.mintedIndices : [];
  const minted = new Set(p.mintedIndices);
  let landed = 0;
  planUnits(p, market).forEach((u, i) => {
    if (soldIdx.has(i) || minted.has(i)) return;
    if (onlyFloorsUpTo != null && u.floor > onlyFloorsUpTo) return;
    minted.add(i); landed++;
    dev.units.push({
      id: nextId(S, 'unit'), projectId: p.id, country: p.country, era: p.era, city: p.city, cityId: p.cityId,
      projectName: p.name, district: p.district || null, number: u.number, floor: u.floor, beds: u.beds, baths: u.baths, kind: u.kind, corner: u.corner,
      commercial: u.commercial, sizeSqm: u.sizeSqm,
      shopRentFallback: u.shopRentFallback || false, shopSaleFallback: u.shopSaleFallback || false,
      monthlyRent: unitRentNow(S, { ...u, moneyYear: planYear }),
      salePrice: Math.round(unitSaleNow(S, { ...u, moneyYear: planYear }) * quality),
      rented: false, sold: false,
      moneyYear: S.year || p.era || 2026
    });
  });
  p.mintedIndices = [...minted];
  return landed;
}

const DELAY_REASONS = ['rain stopped work for weeks', 'a site inspection failed and work was redone', 'materials arrived short', 'the crane broke down'];
/* One month of every build: pay the instalment, then finish and hand over the units. Rented units pay rent. */
export function advancePropertyDevelopment(S) {
  const dev = ensurePropertyDev(S);
  const finished = [];
  for (const p of dev.projects) {
    if (p.done) continue;
    /* v527 — a suspended company build first tries to resume (the missed instalments, in order, from the
       company account). If it cannot, this month is another suspended month: nothing builds, nothing new is charged. */
    if (p.abandoned) continue;
    /* v659 - a closed builder takes no instalment and accrues nothing: the stored months and missed instalments stay as they are,
       the status line says what happened, and a journal line names it once when the builder closed this month or last. */
    { const builder = p.ownerPays && p.companyId ? companyById(S, p.companyId) : null;
      if (builder && builder.dead) {
        if (!p.builderClosed) {
          p.builderClosed = { year: S.year, month: S.month };
          const fresh = builder.deadYear && (S.year * 12 + S.month) - (builder.deadYear * 12 + (builder.deadMonth || S.month)) <= 1;
          if (fresh) recordJournal(S, `${builder.name} closed. ${p.name || 'The build'} stays stopped and nothing is lost. You decide whether another property company takes it over or the site is written off.`, 'career');
        }
        if (p.suspended) p.stalled = { month: p.monthsLeft, amountDue: (suspensionCost(S, p) || {}).total || 0, shortfall: 0, code: 'builder_closed', reason: suspendedLine(S, p) };
        continue;
      } }
    if (p.suspended && p.ownerPays) {
      const back = resumeBuild(S, p);
      if (!back.ok) {
        suspendedMonth(S, p, projectIndex(S, p));
        const cst = suspensionCost(S, p);
        p.stalled = { month: p.monthsLeft, amountDue: cst.total, shortfall: back.short || 0, code: 'suspended', reason: suspendedLine(S, p) };
        continue;
      }
    }
    /* ONE INDEX FOR BOTH SIDES. The instalments are fixed in the money of the year the build started; the sale is priced
       in the money of the year it finishes. So every instalment, the finance and the fees and papers are charged at the same
       year index the sale uses, and a build that crosses a year boundary pays 2027 money for what it spends in 2027.
       v586: the figures come from nextBuildInstalment, the same helper the company runway divides by. */
    /* Weak19-C: the permit wait comes first. No instalment is taken
       while the papers wait; the month still passes. */
    if ((Number(p.permitMonthsLeft) || 0) > 0) {
      p.permitMonthsLeft -= 1; p.monthsLeft -= 1; p.stalled = null;
      if (p.permitMonthsLeft <= 0) recordJournal(S, `Building permit approved for ${p.name || 'the build'}. Work starts next month; units can now be sold off-plan.`, 'housing');
      continue;
    }
    /* A delay waits for the player's choice; the site does not quietly
       absorb it and no instalment is taken meanwhile. */
    if (p.pendingDelay) {
      p.stalled = { month: p.monthsLeft, amountDue: p.pendingDelay.overtimeCost, shortfall: 0, code: 'delay_choice',
        reason: `Delayed: ${p.delayReason || 'site trouble'}. Pay ${formatMoney(p.pendingDelay.overtimeCost, S.country)} overtime (modelled) to hold the finish date, or accept finishing a month late.` };
      continue;
    }
    /* Delay and overrun rolls for a contractor build, seeded by the
       month on site so a reload cannot reroll them. */
    if (p.riskModel && p.monthsLeft > 1) {
      const tier = contractorFor(p.contractorId) || CONTRACTORS[1];
      const delayRoll = riskRoll(S, p, 'delay');
      const overrunRoll = riskRoll(S, p, 'overrun');
      p.riskMonths = (Number(p.riskMonths) || 0) + 1;
      if (overrunRoll < tier.overrunChance) {
        const capLeft = Math.round((Number(p.buildCostBase) || p.buildCostTotal) * OVERRUN_CAP_SHARE) - (Number(p.overrunTotal) || 0);
        if (capLeft > 0) {
          const share = tier.overrunMin + (overrunRoll / Math.max(tier.overrunChance, 1e-9)) * (tier.overrunMax - tier.overrunMin);
          const extra = Math.min(capLeft, Math.round((Number(p.buildCostBase) || p.buildCostTotal) * share));
          if (extra > 0) {
            p.buildCostTotal += extra;
            p.overrunTotal = Math.round((Number(p.overrunTotal) || 0) + extra);
            p.monthlyInstalment = Math.ceil(Math.max(0, p.buildCostTotal - p.paidSoFar) / Math.max(1, p.monthsLeft));
            recordJournal(S, `${p.name || 'The build'} ran over: materials and labour cost ${formatMoney(extra, S.country)} more than quoted (modelled overrun, ${formatMoney(p.overrunTotal, S.country)} over so far). The remaining instalments carry it.`, 'housing');
          }
        }
      }
      if (delayRoll < tier.delayChance) {
        p.delayReason = DELAY_REASONS[hash32(String(S.seed) + '|' + String(p.id) + '|reason|' + p.riskMonths) % DELAY_REASONS.length];
        const remaining = Math.max(0, p.buildCostTotal - p.paidSoFar);
        p.pendingDelay = { overtimeCost: Math.max(1, Math.round(remaining * 0.04)), sinceYear: S.year, sinceMonth: S.month };
        p.stalled = { month: p.monthsLeft, amountDue: p.pendingDelay.overtimeCost, shortfall: 0, code: 'delay_choice',
          reason: `Delayed: ${p.delayReason}. Pay ${formatMoney(p.pendingDelay.overtimeCost, S.country)} overtime (modelled) to hold the finish date, or accept finishing a month late.` };
        recordJournal(S, `${p.name || 'The build'} is delayed: ${p.delayReason}. Your choice: pay overtime, or finish a month late.`, 'housing');
        continue;
      }
    }
    const { draw, drawCash, finDue, finCash, awaitingSoft, index: r } = nextBuildInstalment(S, p);
    if (awaitingSoft) {
      /* the build is paid and handed over once the fees and papers are paid, below */
    } else if (!p.ownerPays && finDue > 0 && S.money.cash < drawCash + finCash) {
      p.stalled = { month: p.monthsLeft, amountDue: drawCash + finCash, shortfall: Math.round(drawCash + finCash - S.money.cash), reason: `Not enough cash for this month: the instalment ${Math.round(draw).toLocaleString('en-US')} plus ${Math.round(finDue).toLocaleString('en-US')} of finance interest` };
    } else if (p.companyId) {
      /* v493 — the company's own site: the instalment leaves the player's cash into the company account, the company
         pays that month's materials from it, and a missing crew, a short account or a late delivery stops the month
         with the reason written on the project. */
      const company = companyById(S, p.companyId);
      const run = payContractMonth(S, p, drawCash, p.ownerPays ? { ownerPays: true, extra: finCash } : {});
      if (run.ok) {
        if (!p.ownerPays) walletMove(S, -drawCash, `${company ? company.name : 'Your company'}: construction instalment`, 'housing');
        p.cashOut = (p.cashOut || 0) + drawCash;
        p.paidSoFar += draw; p.monthsLeft -= 1; p.stalled = null;
        p.companyPaid = Math.round((Number(p.companyPaid) || 0) + drawCash);
        p.materialsPaid = Math.round((Number(p.materialsPaid) || 0) + (run.materials || 0));
        if (finDue > 0) { if (!p.ownerPays) walletMove(S, -finCash, `${p.name || 'The build'}: finance interest`, 'housing'); p.cashOut = (p.cashOut || 0) + finCash; p.financeCash = (p.financeCash || 0) + finCash; p.financePaid = (p.financePaid || 0) + finDue; }
        if (p.ownerPays) recordJournalCapped(S, 'build_instalment_' + (p.id || p.name), [`${company ? company.name : 'Your company'} pays the build instalment each month from its own account, ${formatMoney(Math.round(drawCash + finCash), companyBookCurrency(S, company))} the first time.`], 'career', 1);
      } else if (p.ownerPays && run.reason === 'account') {
        /* the account is short for this instalment: the build is suspended, by name, and this instalment is the first missed */
        p.suspended = { since: { year: S.year, month: S.month }, missed: [], accrued: 0, months: 0 };
        suspendedMonth(S, p, projectIndex(S, p));
        const cst = suspensionCost(S, p);
        p.stalled = { month: p.monthsLeft, amountDue: cst.total, shortfall: run.shortfall || 0, code: 'suspended', reason: suspendedLine(S, p) };
        recordJournal(S, `${company ? company.name : 'Your company'}: ${p.name || 'the build'} is suspended. The company account could not pay this month's instalment. No further months are charged while it waits. Your own cash is not touched.`, 'career');
      } else {
        p.stalled = { month: p.monthsLeft, amountDue: drawCash, reason: run.msg, code: run.reason, shortfall: run.shortfall || 0 };
      }
    } else if (draw > 0) {
      const paid = purchase(S, drawCash, `Construction instalment`, 'cash', { category: 'housing' });
      if (paid.ok) {
        p.cashOut = (p.cashOut || 0) + drawCash;
        p.paidSoFar += draw; p.monthsLeft -= 1; p.stalled = null;
        if (finDue > 0) { walletMove(S, -finCash, `${p.name || 'The build'}: finance interest`, 'housing'); p.cashOut = (p.cashOut || 0) + finCash; p.financePaid = (p.financePaid || 0) + finDue; }
      } else {
        /* a stalled build says why and by how much, and the month does not advance */
        p.stalled = { month: p.monthsLeft, amountDue: drawCash, shortfall: Math.max(0, drawCash - S.money.cash), reason: 'Not enough cash for this month\'s construction instalment' };
      }
    } else {
      p.monthsLeft -= 1;
    }
    if (p.monthsLeft <= 0 && p.paidSoFar >= p.buildCostTotal && p.softTotal > 0 && !p.softPaid) {
      const softCash = Math.round(p.softTotal * r);
      const softCo = p.ownerPays ? companyById(S, p.companyId) : null;
      if (p.ownerPays ? (softCo && accountBalance(softCo) >= softCash) : S.money.cash >= softCash) {
        if (softCo) { ensureConstruction(S, softCo).treasury.balance = accountBalance(softCo) - softCash; recordJournal(S, `${softCo.name}: fees and papers at handover, ${softCash.toLocaleString('en-US')}, paid from the company account, not your cash.`, 'career'); }
        else walletMove(S, -softCash, `${p.name || 'The build'}: fees and papers at handover`, 'housing');
        p.cashOut = (p.cashOut || 0) + softCash;
        p.softCash = softCash;
        p.softPaid = true; p.stalled = null;
      } else {
        p.stalled = { month: 0, code: 'handover', amountDue: softCash, shortfall: Math.round(softCash - (p.ownerPays && softCo ? accountBalance(softCo) : S.money.cash)), reason: p.ownerPays ? `Built, but the fees and papers of ${softCash.toLocaleString('en-US')} are due before hand-over and the company account holds ${(softCo ? accountBalance(softCo) : 0).toLocaleString('en-US')}. Move money in; nothing was taken.` : `Built, but the fees and papers of ${Math.round(p.softTotal).toLocaleString('en-US')} are due before hand-over and the cash is short` };
        continue;
      }
    }
    /* Weak19-C phased handover: the lower floors open while the top
       is still building, so they can be let or sold months earlier.
       The 3% phasing cost was quoted at the start. */
    if (p.phase === 'staged' && !p.phase1Done && !p.stalled && p.monthsLeft > 0
        && p.monthsLeft <= Math.ceil((Number(p.buildOnlyMonths) || p.totalMonths) * 0.45)) {
      p.phase1Done = true;
      const lowerFloors = Math.ceil((Number(p.floors) || 1) / 2);
      const landed = mintProjectUnits(S, dev, p, lowerFloors);
      if (landed > 0) recordJournal(S, `${p.name || 'The build'}: the lower ${lowerFloors} floor${lowerFloors === 1 ? '' : 's'} handed over first (${landed} unit${landed === 1 ? '' : 's'}). The rest is still building.`, 'housing');
    }
    if (p.monthsLeft <= 0 && p.paidSoFar >= p.buildCostTotal) {
      p.done = true;
      p.doneYear = S.year; p.doneMonth = S.month;
      const market = getMarket(p.country, p.era, p.cityId || p.city);
      if (p.companyId) {
        const company = companyById(S, p.companyId);
        if (company) releaseProjectCrew(S, company, p.id);
        recordJournal(S, `${p.name || 'The build'} handed over. ${company ? company.name : 'Your company'} finished it with its own crew.`, 'money');
      }
      /* v529 — the plan is priced in the money of the year the plot was planned (p.era, the year the card was read), not the
         sheet's 2026. mintProjectUnits keeps that basis, skips units sold
         off-plan or handed over in an earlier phase, and stamps the
         stored figures in THIS year's money so no reader scales twice. */
      mintProjectUnits(S, dev, p);
      /* Weak24-D: escrow held back from off-plan prices is released at
         handover, once, to whoever the sales paid. */
      const escrowRelease = offPlanEscrowHeld(p) - (Number(p.offPlanEscrowReleased) || 0);
      if (escrowRelease > 0) {
        p.offPlanEscrowReleased = offPlanEscrowHeld(p);
        const { company: escrowCompany } = projectPayer(S, p);
        if (escrowCompany) {
          creditCompanyContract(S, escrowCompany, escrowRelease);
          recordJournal(S, `${escrowCompany.name}: ${formatMoney(escrowRelease, S.country)} of off-plan escrow on ${p.name || 'the build'} was released at handover (modelled) into the company account.`, 'housing');
        } else {
          moneyEvent(S, escrowRelease, { line: m => `Off-plan escrow on ${p.name || 'the build'} was released at handover (modelled): ${m}.`, label: 'Off-plan escrow released', category: 'housing' });
        }
      }
      finished.push(p);
    }
  }
  for (const u of dev.units) {
    /* A floor the player runs himself is not let, so it never pays rent: letting it and running it are alternatives. */
    if (u.rented && !u.sold && !u.businessId) walletMove(S, unitRentNow(S, u), `Rent from ${u.sizeSqm} m² unit`, 'housing');
    if (u.businessId && u.business) settleSupermarketMonth(S, u, u.business);
  }
  return { finished };
}

/* v516 The business, if any, that trades from this unit. Read from the businesses themselves, so a business that closes
   or moves out frees the unit with nothing to clean up. */
export function unitHeldBy(S, u) {
  if (!u || !S || !S.career) return null;
  const key = 'dev:' + u.id;
  return (S.career.businesses || []).find(b => b && !b.dead && b.premises && b.premises.unitId === key) || null;
}
const heldMsg = (b, what) => `${b.name} trades from this unit, so it is not ${what}. Move ${b.name} out first.`;

export function rentUnit(S, unitId) {
  const dev = ensurePropertyDev(S);
  const u = dev.units.find(x => x.id === unitId);
  if (!u) return { ok: false, msg: 'Unit not found.' };
  if (u.sold) return { ok: false, msg: 'That unit is sold.' };
  if (u.businessId) return { ok: false, msg: 'You run this floor yourself. Running it and renting it out are alternatives: stop running it first.' };
  { const h = unitHeldBy(S, u); if (h) return { ok: false, msg: heldMsg(h, 'let') }; }
  if (u.rented) return { ok: false, msg: 'Already rented.' };
  const rentNow = unitRentNow(S, u);
  if (!(rentNow > 0)) return { ok: false, msg: 'No sourced rent for a ' + (u.kind || 'unit') + ' here, so it is not let.' };
  u.rented = true;
  return { ok: true, msg: `Rented for ${rentNow} a month.` };
}

export function sellUnit(S, unitId) {
  const dev = ensurePropertyDev(S);
  const u = dev.units.find(x => x.id === unitId);
  if (!u) return { ok: false, msg: 'Unit not found.' };
  if (u.sold) return { ok: false, msg: 'Already sold.' };
  if (u.businessId) return { ok: false, msg: 'You run this floor yourself, so it is not sold from under the staff. Stop running it first.' };
  { const h = unitHeldBy(S, u); if (h) return { ok: false, msg: heldMsg(h, 'sold') }; }
  const saleNow = unitSaleNow(S, u);
  if (!(saleNow > 0)) return { ok: false, msg: 'No sourced sale price for a ' + (u.kind || 'unit') + ' here, so it is not sold.' };
  u.sold = true; u.rented = false;
  moneyEvent(S, saleNow, { line: m => `You sold the ${u.sizeSqm} m² unit for ${m}.`, label: `Sold a ${u.sizeSqm} m² unit`, category: 'housing' });
  return { ok: true, msg: `Sold for ${saleNow}.` };
}

/* Every vacant unit in one building, let or sold in one go. The card shows the count and the money before either runs,
   so these return what they would do when called with dry: true. */
export function vacantUnitsIn(S, projectName) {
  const dev = ensurePropertyDev(S);
  return dev.units.filter(u => !u.sold && !u.rented && !u.businessId && !unitHeldBy(S, u) && (u.projectName || '') === (projectName || '') && unitRentNow(S, u) > 0 && unitSaleNow(S, u) > 0);
}

export function rentVacantIn(S, projectName, dry = false) {
  const list = vacantUnitsIn(S, projectName);
  const monthly = list.reduce((n, u) => n + unitRentNow(S, u), 0);
  if (!list.length) return { ok: false, msg: 'No empty unit with a sourced rent in that building.' };
  if (dry) return { ok: true, count: list.length, monthlyRent: monthly };
  for (const u of list) u.rented = true;
  return { ok: true, count: list.length, monthlyRent: monthly, msg: `Let ${list.length} unit${list.length === 1 ? '' : 's'} for ${monthly} a month.` };
}

export function sellVacantIn(S, projectName, dry = false) {
  const list = vacantUnitsIn(S, projectName);
  /* v517 — the sale speaks the played year's money, the same figure the card shows, not the year the price was minted. */
  const total = list.reduce((n, u) => n + unitSaleNow(S, u), 0);
  if (!list.length) return { ok: false, msg: 'No empty unit with a sourced sale price in that building.' };
  if (dry) return { ok: true, count: list.length, total };
  /* one sale, one line: the card sells a building's vacant units in one press, so the record names the
     count and the money once rather than one line per flat. */
  let taken = 0;
  for (const u of list) { const price = unitSaleNow(S, u); u.sold = true; u.rented = false; taken += price; }
  moneyEvent(S, taken, { line: m => `You sold ${list.length} unit${list.length === 1 ? '' : 's'} in ${projectName} for ${m}.`, label: `Sold ${list.length} unit${list.length === 1 ? '' : 's'} in ${projectName}`, category: 'housing' });
  return { ok: true, count: list.length, total, msg: `Sold ${list.length} unit${list.length === 1 ? '' : 's'} for ${total}.` };
}

export function propertyDevSummary(S) {
  const dev = ensurePropertyDev(S);
  const owned = dev.units.filter(u => !u.sold);
  return {
    plots: dev.plots.length,
    building: dev.projects.filter(p => !p.done && !p.abandoned).length,
    units: owned.length,
    rented: owned.filter(u => u.rented).length,
    monthlyRent: owned.filter(u => u.rented).reduce((n, u) => n + unitRentNow(S, u), 0)
  };
}
