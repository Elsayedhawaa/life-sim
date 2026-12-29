/* Weak27-C — housing distress profiles, one row per country.
   Every figure is MODELLED and labelled so where the player meets
   it: foreclosure court length and auction recovery, the social /
   public housing route and its wait, the shelter route and its
   monthly charge, and whether shared ownership (buy a share, rent
   the rest, staircase up) exists and from when. The shapes follow
   each country's real institutions; no figure is a statute. */
export const HOUSING_DISTRESS = {
  egy: { foreclosureMonths: 12, auctionPct: 0.62, socialName: 'social housing (iskan igtimaaey)', socialFrom: 2014, socialWaitMonths: 36, socialRentPct: 0.35, shelterName: 'a charity shelter', shelterPct: 0.08, sharedFrom: null, sharedRentPct: 0 },
  sau: { foreclosureMonths: 6, auctionPct: 0.70, socialName: 'Sakani supported housing', socialFrom: 2017, socialWaitMonths: 24, socialRentPct: 0.45, shelterName: 'a charitable housing shelter', shelterPct: 0.10, sharedFrom: null, sharedRentPct: 0 },
  uae: { foreclosureMonths: 6, auctionPct: 0.68, socialName: 'citizen housing support', socialFrom: 2005, socialWaitMonths: 30, socialRentPct: 0.40, shelterName: 'a charity shelter', shelterPct: 0.12, sharedFrom: null, sharedRentPct: 0 },
  gbr: { foreclosureMonths: 6, auctionPct: 0.75, socialName: 'council / housing association housing', socialFrom: 1919, socialWaitMonths: 30, socialRentPct: 0.45, shelterName: 'a homelessness hostel', shelterPct: 0.15, sharedFrom: 1980, sharedRentPct: 0.0275 },
  usa: { foreclosureMonths: 8, auctionPct: 0.72, socialName: 'public housing / housing voucher', socialFrom: 1937, socialWaitMonths: 36, socialRentPct: 0.40, shelterName: 'an emergency shelter', shelterPct: 0.06, sharedFrom: 1980, sharedRentPct: 0.03 },
  deu: { foreclosureMonths: 12, auctionPct: 0.74, socialName: 'social housing (Sozialwohnung)', socialFrom: 1949, socialWaitMonths: 24, socialRentPct: 0.50, shelterName: 'an emergency shelter (Notunterkunft)', shelterPct: 0.10, sharedFrom: null, sharedRentPct: 0 },
  can: { foreclosureMonths: 7, auctionPct: 0.73, socialName: 'social / rent-geared-to-income housing', socialFrom: 1949, socialWaitMonths: 36, socialRentPct: 0.40, shelterName: 'an emergency shelter', shelterPct: 0.08, sharedFrom: 1990, sharedRentPct: 0.03 },
  aus: { foreclosureMonths: 6, auctionPct: 0.74, socialName: 'public / community housing', socialFrom: 1945, socialWaitMonths: 42, socialRentPct: 0.40, shelterName: 'a homelessness shelter', shelterPct: 0.10, sharedFrom: 1975, sharedRentPct: 0.03 },
  nld: { foreclosureMonths: 9, auctionPct: 0.72, socialName: 'social rental housing (sociale huur)', socialFrom: 1901, socialWaitMonths: 60, socialRentPct: 0.50, shelterName: 'a night shelter (nachtopvang)', shelterPct: 0.12, sharedFrom: 1990, sharedRentPct: 0.028 },
  fra: { foreclosureMonths: 12, auctionPct: 0.70, socialName: 'HLM social housing', socialFrom: 1949, socialWaitMonths: 30, socialRentPct: 0.45, shelterName: 'an emergency shelter (CHRS)', shelterPct: 0.08, sharedFrom: null, sharedRentPct: 0 },
  jpn: { foreclosureMonths: 10, auctionPct: 0.68, socialName: 'public housing (koei jutaku)', socialFrom: 1951, socialWaitMonths: 18, socialRentPct: 0.40, shelterName: 'a self-reliance support shelter', shelterPct: 0.10, sharedFrom: null, sharedRentPct: 0 },
  ita: { foreclosureMonths: 18, auctionPct: 0.62, socialName: 'public housing (edilizia residenziale pubblica)', socialFrom: 1963, socialWaitMonths: 36, socialRentPct: 0.40, shelterName: 'a dormitory shelter (dormitorio)', shelterPct: 0.08, sharedFrom: null, sharedRentPct: 0 },
  sgp: { foreclosureMonths: 6, auctionPct: 0.76, socialName: 'HDB public rental housing', socialFrom: 1960, socialWaitMonths: 18, socialRentPct: 0.30, shelterName: 'a transitional shelter', shelterPct: 0.10, sharedFrom: null, sharedRentPct: 0 },
  bra: { foreclosureMonths: 12, auctionPct: 0.65, socialName: 'social housing (Minha Casa Minha Vida)', socialFrom: 2009, socialWaitMonths: 30, socialRentPct: 0.35, shelterName: 'a municipal shelter (centro de acolhida)', shelterPct: 0.06, sharedFrom: null, sharedRentPct: 0 },
  ind: { foreclosureMonths: 18, auctionPct: 0.63, socialName: 'public / EWS housing (PMAY)', socialFrom: 2015, socialWaitMonths: 36, socialRentPct: 0.35, shelterName: 'a night shelter (rain basera)', shelterPct: 0.05, sharedFrom: null, sharedRentPct: 0 },
  che: { foreclosureMonths: 10, auctionPct: 0.75, socialName: 'cooperative / subsidised housing', socialFrom: 1945, socialWaitMonths: 36, socialRentPct: 0.55, shelterName: 'an emergency shelter (Notschlafstelle)', shelterPct: 0.12, sharedFrom: null, sharedRentPct: 0 },
  swe: { foreclosureMonths: 8, auctionPct: 0.75, socialName: 'municipal rental housing (allmannyttan)', socialFrom: 1945, socialWaitMonths: 48, socialRentPct: 0.55, shelterName: 'an emergency shelter (akutboende)', shelterPct: 0.12, sharedFrom: null, sharedRentPct: 0 },
  tur: { foreclosureMonths: 12, auctionPct: 0.65, socialName: 'TOKI social housing', socialFrom: 1984, socialWaitMonths: 30, socialRentPct: 0.40, shelterName: 'a municipal shelter (barinma evi)', shelterPct: 0.07, sharedFrom: null, sharedRentPct: 0 }
};
export const DEFAULT_HOUSING_DISTRESS = { foreclosureMonths: 9, auctionPct: 0.70, socialName: 'public housing', socialFrom: 1950, socialWaitMonths: 36, socialRentPct: 0.45, shelterName: 'an emergency shelter', shelterPct: 0.10, sharedFrom: null, sharedRentPct: 0 };

export function housingDistressProfile(countryId, year) {
  const p = { ...(HOUSING_DISTRESS[countryId] || DEFAULT_HOUSING_DISTRESS) };
  const y = Number(year) || 2026;
  /* Era gates: before the named scheme existed there is no queue to
     join, only the older municipal / charity provision at a longer
     modelled wait; shared ownership does not exist before its year. */
  p.socialAvailable = y >= p.socialFrom;
  if (!p.socialAvailable) { p.socialName = 'municipal poor-relief housing'; p.socialWaitMonths = Math.round(p.socialWaitMonths * 1.5); p.socialAvailable = y >= 1900; }
  p.sharedAvailable = p.sharedFrom != null && y >= p.sharedFrom;
  if (y < 1980) p.foreclosureMonths = Math.round(p.foreclosureMonths * 1.25);
  return p;
}
