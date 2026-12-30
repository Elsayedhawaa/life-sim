/* Weak30-D — property tenure & building charges: the modelled country
 * table and the pure tenure record.
 *
 * Audit (2026-12-23, base weak29 7e09665f): "leasehold", "ground rent"
 * and "noise complaint" appeared in ZERO files under src/. What already
 * existed, and is extended here rather than duplicated:
 *  - a monthly home service charge (economyEngine, the catalogue's
 *    monthlyService2026, or monthlyServiceNative on a built building
 *    whose lift and guard running costs already sit inside it);
 *  - flats inside buildings with individual units, lobby/lift/guard
 *    (completeLifeSystems specQuote, propertyLandlord units);
 *  - loud-neighbour story events with no complaint record behind them;
 *  - propertyValue.js as the one owner of what a home is worth.
 *
 * This data module is pure (no schema import) so propertyValue.js can
 * read the lease value factor without joining an import cycle. Every
 * figure is MODELLED and labelled so wherever it is printed: tenure
 * kinds follow each country's real system in outline (England and
 * Wales leasehold flats, Singapore 99-year leases, German
 * Wohnungseigentum, Swedish bostadsratt, US condominium/HOA, Egypt
 * freehold flat shares with no leasehold at all), but terms, fees and
 * the value curve are a simplified table for the 18 countries and the
 * 1960-2025 era, not a statute.
 *
 * flat: tenure kind for a flat/apartment. leaseYears: the modelled
 *   full term a new lease starts with (0 = no lease, honest
 *   no-leasehold country). houseLeaseYears: same for a house.
 * extensionYears / enfranchise: modelled lease extension and
 *   buy-the-freehold-share route where that is real.
 * groundRent2026: modelled yearly ground rent in native 2026 money;
 *   groundRentPeppercornFrom: new leases from that year pay a
 *   peppercorn (nothing), as England and Wales did from 2022.
 * mortgageFloorYears: modelled lender floor — a mortgage needs at
 *   least this many lease years left, and 30 years past the term.
 * assoc: the owners' body that sets the service charge; assocFrom:
 *   the era it exists from (before that, no vote and no tribunal,
 *   modelled). tribunal: where a charge dispute is heard.
 * disputeFee2026 / mediationFee2026: native 2026 money, era-scaled
 *   by the caller. buildingUnits: modelled flats in a typical block,
 *   the denominator of your share of major works. */
export const TENURE_COUNTRY = {
  egy: { flat: 'freehold', flatLabel: 'freehold flat share', assoc: 'owners union', assocFrom: 1960, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'court', disputeFee2026: 2000, mediationFee2026: 1500, buildingUnits: 24 },
  sau: { flat: 'strata', flatLabel: 'strata title flat', assoc: 'owners association', assocFrom: 2020, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'court', disputeFee2026: 1500, mediationFee2026: 1200, buildingUnits: 24 },
  uae: { flat: 'strata', flatLabel: 'jointly owned property (strata) flat', assoc: 'owners association', assocFrom: 2007, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'rental disputes centre', disputeFee2026: 2000, mediationFee2026: 1500, buildingUnits: 60 },
  gbr: { flat: 'leasehold', flatLabel: 'leasehold flat', assoc: 'residents management company', assocFrom: 1960, leaseYears: 125, houseLeaseYears: 0, extensionYears: 90, enfranchise: true, groundRent2026: 250, groundRentPeppercornFrom: 2022, mortgageFloorYears: 60, tribunal: 'First-tier Tribunal', disputeFee2026: 300, mediationFee2026: 250, buildingUnits: 24 },
  usa: { flat: 'condominium', flatLabel: 'condominium', assoc: 'homeowners association (HOA)', assocFrom: 1963, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'court', disputeFee2026: 400, mediationFee2026: 300, buildingUnits: 40 },
  deu: { flat: 'condominium', flatLabel: 'apartment ownership flat (Wohnungseigentum)', assoc: 'owners community (WEG)', assocFrom: 1951, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'court', disputeFee2026: 350, mediationFee2026: 300, buildingUnits: 20 },
  can: { flat: 'condominium', flatLabel: 'condominium / strata flat', assoc: 'condo corporation', assocFrom: 1967, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'condo tribunal', disputeFee2026: 300, mediationFee2026: 250, buildingUnits: 60 },
  aus: { flat: 'strata', flatLabel: 'strata title flat', assoc: 'owners corporation', assocFrom: 1961, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'civil tribunal', disputeFee2026: 350, mediationFee2026: 300, buildingUnits: 40 },
  nld: { flat: 'condominium', flatLabel: 'apartment right flat', assoc: 'owners association (VvE)', assocFrom: 1951, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'court', disputeFee2026: 300, mediationFee2026: 250, buildingUnits: 24 },
  fra: { flat: 'condominium', flatLabel: 'copropriete flat', assoc: 'syndicat des coproprietaires', assocFrom: 1965, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'court', disputeFee2026: 300, mediationFee2026: 250, buildingUnits: 24 },
  jpn: { flat: 'condominium', flatLabel: 'unit ownership flat', assoc: 'management association', assocFrom: 1962, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'court', disputeFee2026: 30000, mediationFee2026: 20000, buildingUnits: 60 },
  ita: { flat: 'condominium', flatLabel: 'condominium flat', assoc: 'condominium assembly', assocFrom: 1960, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'court', disputeFee2026: 300, mediationFee2026: 250, buildingUnits: 20 },
  sgp: { flat: 'leasehold', flatLabel: '99-year leasehold flat', assoc: 'management corporation', assocFrom: 1966, leaseYears: 99, houseLeaseYears: 99, extensionYears: 30, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 60, tribunal: 'Strata Titles Board', disputeFee2026: 400, mediationFee2026: 300, buildingUnits: 80 },
  bra: { flat: 'condominium', flatLabel: 'condominium flat', assoc: 'condominium assembly', assocFrom: 1964, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'court', disputeFee2026: 800, mediationFee2026: 600, buildingUnits: 60 },
  ind: { flat: 'condominium', flatLabel: 'apartment ownership flat', assoc: 'housing society', assocFrom: 1960, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'co-operative court', disputeFee2026: 10000, mediationFee2026: 7500, buildingUnits: 60 },
  che: { flat: 'condominium', flatLabel: 'floor ownership flat (Stockwerkeigentum)', assoc: 'owners community', assocFrom: 1965, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'court', disputeFee2026: 400, mediationFee2026: 350, buildingUnits: 16 },
  swe: { flat: 'cooperative', flatLabel: 'tenant-owner flat (bostadsratt)', assoc: 'housing cooperative', assocFrom: 1930, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'rent tribunal', disputeFee2026: 2500, mediationFee2026: 2000, buildingUnits: 40 },
  tur: { flat: 'condominium', flatLabel: 'condominium title flat (kat mulkiyeti)', assoc: 'owners board', assocFrom: 1965, leaseYears: 0, houseLeaseYears: 0, extensionYears: 0, enfranchise: false, groundRent2026: 0, groundRentPeppercornFrom: 0, mortgageFloorYears: 0, tribunal: 'court', disputeFee2026: 5000, mediationFee2026: 4000, buildingUnits: 40 }
};
export function tenureProfile(country) {
  return TENURE_COUNTRY[country] || TENURE_COUNTRY.usa;
}

const FLAT_SHAPES = ['apartment', 'studio', 'penthouse', 'flat', 'condo'];
const SHARED_HOUSE_SHAPES = ['townhouse', 'duplex', 'twin_house'];
export function isFlatShape(shape) {
  return FLAT_SHAPES.includes(String(shape || '').trim().toLowerCase());
}
/* A home in a shared building carries building charges, votes and
   neighbour friction. A detached house or villa does not, and neither
   does a rural cabin. A building of flats you own whole is shared
   too: you are the building owner and every flat's share is yours. */
export function isSharedBuilding(prop) {
  if (!prop || prop.ruralCabin) return false;
  if (Array.isArray(prop.units) && prop.units.length) return true;
  const shape = String(prop.shape || prop.kind || '').trim().toLowerCase();
  if (isFlatShape(shape)) return true;
  if (SHARED_HOUSE_SHAPES.includes(shape)) return true;
  return false;
}

/* The modelled lease value curve (relativity): a long lease is worth
   the freehold value, a short one drags, harder under 80 years where
   extension premiums bite in real life. Piecewise linear between the
   named points; the factor printed is the factor applied. */
const LEASE_CURVE = [[0, 0.05], [10, 0.22], [20, 0.38], [30, 0.52], [40, 0.64],
  [50, 0.75], [60, 0.84], [70, 0.91], [80, 0.96], [90, 0.99], [100, 1]];
export function leaseValueFactor(yearsLeft) {
  const y = Math.max(0, Number(yearsLeft) || 0);
  if (y >= 100) return 1;
  for (let i = 1; i < LEASE_CURVE.length; i += 1) {
    const [x1, f1] = LEASE_CURVE[i];
    if (y <= x1) {
      const [x0, f0] = LEASE_CURVE[i - 1];
      return Math.round((f0 + (f1 - f0) * ((y - x0) / (x1 - x0))) * 10000) / 10000;
    }
  }
  return 1;
}
export function leaseYearsLeft(prop, year) {
  const t = prop?.tenure;
  if (!t || t.kind !== 'leasehold' || !(Number(t.leaseEndYear) > 0)) return null;
  return Math.max(0, Math.round(Number(t.leaseEndYear) - (Number(year) || 0)));
}
/* What propertyValue.js multiplies by. No tenure record, no drag:
   the record is stamped at purchase and migrated on load, so a home
   nobody has stamped yet is never silently cut. */
export function tenureValueFactor(prop, year) {
  const left = leaseYearsLeft(prop, year);
  return left == null ? 1 : leaseValueFactor(left);
}

function typicalUnits(prop, profile) {
  if (Array.isArray(prop.units) && prop.units.length) return prop.units.length;
  const shape = String(prop.shape || prop.kind || '').trim().toLowerCase();
  if (shape === 'studio') return 40;
  if (SHARED_HOUSE_SHAPES.includes(shape)) return 12;
  if (isFlatShape(shape)) return profile.buildingUnits;
  return 1;
}

/* Stamp or repair the tenure record on a property. Old-save safe:
   a plausible existing record keeps its kind and lease end exactly;
   only missing fields are filled. A migrated leasehold (no record
   at all on an old save) is assumed long — at least 90 years left —
   so loading an old life never cuts a home's value overnight; a
   fresh purchase starts the modelled full term, or the exact years
   a resale spec names. A building of flats you own whole, and a
   building you built (spec/elevators on the record), is freehold:
   you are the building owner, not a leaseholder in your own block. */
export function ensureTenureRecord(prop, year, opts = {}) {
  if (!prop || typeof prop !== 'object') return null;
  const y = Math.round(Number(year) || 2026);
  const country = prop.country || opts.country || 'usa';
  const profile = tenureProfile(country);
  const shared = isSharedBuilding(prop);
  const wholeBuilding = (Array.isArray(prop.units) && prop.units.length > 0)
    || !!(prop.spec || prop.elevators?.length);
  const existing = (prop.tenure && typeof prop.tenure === 'object'
    && typeof prop.tenure.kind === 'string' && prop.tenure.kind) ? prop.tenure : null;
  if (existing) {
    const t = existing;
    if (!(Number(t.buildingUnits) > 0)) t.buildingUnits = typicalUnits(prop, profile);
    if (t.shared == null) t.shared = shared;
    if (!t.label) t.label = profile.flatLabel;
    if (t.assoc === undefined) t.assoc = shared ? profile.assoc : null;
    if (!(Number(t.reserveLocal) >= 0)) t.reserveLocal = 0;
    if (!(Number(t.arrearsLocal) >= 0)) t.arrearsLocal = 0;
    if (!(Number(t.arrearsMonths) >= 0)) t.arrearsMonths = 0;
    if (!t.noise || typeof t.noise !== 'object') t.noise = { againstYou: 0, byYou: 0, finesDueLocal: 0 };
    if (t.modelled == null) t.modelled = true;
    return t;
  }
  let kind; let label; let leaseYears = 0;
  if (wholeBuilding) {
    kind = 'freehold'; label = 'freehold building (you own the building)';
  } else if (isFlatShape(prop.shape || prop.kind)) {
    kind = profile.flat; label = profile.flatLabel; leaseYears = profile.leaseYears;
  } else if (profile.houseLeaseYears > 0 && !prop.ruralCabin) {
    kind = 'leasehold'; label = `${profile.houseLeaseYears}-year leasehold house`;
    leaseYears = profile.houseLeaseYears;
  } else {
    kind = 'freehold'; label = 'freehold house';
  }
  const t = {
    kind, label, shared,
    assoc: shared ? profile.assoc : null,
    buildingUnits: typicalUnits(prop, profile),
    leaseStartYear: null, leaseEndYear: null,
    groundRentAnnualNative: 0,
    reserveLocal: 0, arrearsLocal: 0, arrearsMonths: 0,
    levy: null, lastVoteYear: 0, lastDisputeYear: 0, disputes: 0,
    noise: { againstYou: 0, byYou: 0, finesDueLocal: 0 },
    lastServiceMonthlyLocal: 0, lastReviewYear: 0, warnedLeaseYears: 0,
    modelled: true
  };
  if (kind === 'leasehold' && leaseYears > 0) {
    const named = Math.round(Number(opts.leaseYearsRemaining) || 0);
    const start = Math.round(Number(prop.purchaseYear) || y);
    t.leaseStartYear = named > 0 ? y : start;
    t.leaseEndYear = named > 0 ? y + named
      : opts.fresh ? y + leaseYears
        : Math.max(start + leaseYears, y + Math.min(leaseYears, 90));
    /* Ground rent is fixed when the lease starts (modelled): a lease
       begun in the peppercorn era pays nothing, an older one keeps
       its rent. The native figure is era-scaled by the caller at
       stamp time through opts.groundRentAnnualNative. */
    const peppercorn = profile.groundRentPeppercornFrom > 0
      && t.leaseStartYear >= profile.groundRentPeppercornFrom;
    t.groundRentAnnualNative = peppercorn ? 0
      : Math.max(0, Math.round(Number(opts.groundRentAnnualNative) || 0));
  }
  prop.tenure = t;
  return t;
}
