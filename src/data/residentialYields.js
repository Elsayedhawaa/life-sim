/* Gross annual residential rent / property value, percent, before expenses and taxes.
   Five benchmark anchors only. Linear interpolation is a model, never a measured yearly series.
   Samples use different property sets and denominators; each reason preserves that limit.
   The 13 countries with no measured anchor (deu nld fra ita che swe can sgp sau uae aus bra tur) are
   modelled from their own policy rate by the formula below, labelled estimate, no empirical source.
   Estimates and proxy choices are explicit game design. No provenance is printed to the player. */
import { POLICY_RATE_ANCHORS } from './worldEvents.js';
import { unknownCountryStrict, warnUnknownCountryOnce } from './countries.js';

export const RESIDENTIAL_YIELD_ANCHORS = {
  "gbr": [
    {
      "year": 1990,
      "pct": 7,
      "kind": "estimate",
      "source": {
        "url": "https://www.independent.co.uk/property/house-and-home/investing-in-property-look-for-a-spot-in-demand-1154298.html",
        "title": "The Independent April 4 1998 gross yield survey"
      },
      "reason": "1998 general/prime sample extrapolated back eight years; not a measured 1990 national yield."
    },
    {
      "year": 2000,
      "pct": 8.13,
      "kind": "measured",
      "source": {
        "url": "https://www.landecon.cam.ac.uk/sites/default/files/2024-01/prs-report.pdf",
        "title": "Dataspring 2008 Table 4.1"
      },
      "reason": "England 2000/01 average annual rent / lower-quartile house price, Table 4.1. Not prime-property yield; England proxy applied across UK."
    },
    {
      "year": 2010,
      "pct": 6.1,
      "kind": "measured",
      "source": {
        "url": "https://www.mortgagestrategy.co.uk/news/landlords-report-rising-rents-in-q3/",
        "title": "Paragon Q3 2010 survey reported by Mortgage Strategy"
      },
      "reason": "Q3 landlord survey yield; current rental income / property value, not the lower-quartile denominator."
    },
    {
      "year": 2020,
      "pct": 5.8,
      "kind": "measured",
      "source": {
        "url": "https://www.paragonbankinggroup.co.uk/news/insights/private-rented-sector-prs-trends-q4-2020",
        "title": "Paragon/BVA BDRC Q4 2020 landlord survey"
      },
      "reason": "Q4 landlord survey average, approximately 850 landlords, not a transaction-weighted national census."
    },
    {
      "year": 2026,
      "pct": 5.8,
      "kind": "estimate",
      "source": {
        "url": "https://www.paragonbankinggroup.co.uk/news/insights/private-rented-sector-prs-trends-q4-2020",
        "title": "Paragon/BVA BDRC Q4 2020 landlord survey"
      },
      "reason": "2020 survey carried forward; current numeric series not accessible in this bounded check."
    }
  ],
  "usa": [
    {
      "year": 1990,
      "pct": 8.4,
      "kind": "estimate",
      "source": {
        "url": "https://www.attomdata.com/news/market-trends/single-family-rental/attom-data-solutions-q1-2020-single-family-rental-market-report/",
        "title": "ATTOM Q1 2020 SFR report"
      },
      "reason": "2020 sample: mean across 389 counties, HUD three-bedroom annual rent / median single-family sale price. Held across time; no matching benchmark observation recovered."
    },
    {
      "year": 2000,
      "pct": 8.4,
      "kind": "estimate",
      "source": {
        "url": "https://www.attomdata.com/news/market-trends/single-family-rental/attom-data-solutions-q1-2020-single-family-rental-market-report/",
        "title": "ATTOM Q1 2020 SFR report"
      },
      "reason": "2020 sample: mean across 389 counties, HUD three-bedroom annual rent / median single-family sale price. Held across time; no matching benchmark observation recovered."
    },
    {
      "year": 2010,
      "pct": 8.4,
      "kind": "estimate",
      "source": {
        "url": "https://www.attomdata.com/news/market-trends/single-family-rental/attom-data-solutions-q1-2020-single-family-rental-market-report/",
        "title": "ATTOM Q1 2020 SFR report"
      },
      "reason": "2020 sample: mean across 389 counties, HUD three-bedroom annual rent / median single-family sale price. Held across time; no matching benchmark observation recovered."
    },
    {
      "year": 2020,
      "pct": 8.4,
      "kind": "measured",
      "source": {
        "url": "https://www.attomdata.com/news/market-trends/single-family-rental/attom-data-solutions-q1-2020-single-family-rental-market-report/",
        "title": "ATTOM Q1 2020 SFR report"
      },
      "reason": "2020 sample: mean across 389 counties, HUD three-bedroom annual rent / median single-family sale price. Benchmark observed."
    },
    {
      "year": 2026,
      "pct": 8.4,
      "kind": "estimate",
      "source": {
        "url": "https://www.attomdata.com/news/market-trends/single-family-rental/attom-data-solutions-q1-2020-single-family-rental-market-report/",
        "title": "ATTOM Q1 2020 SFR report"
      },
      "reason": "2020 sample: mean across 389 counties, HUD three-bedroom annual rent / median single-family sale price. Held across time; no matching benchmark observation recovered."
    }
  ],
  "jpn": [
    {
      "year": 1990,
      "pct": 5.69,
      "kind": "estimate",
      "source": {
        "url": "https://www.housingnepal.com/downloads/gpg_recommendations_report.pdf",
        "title": "Global Property Guide recommendations 2010, archived by Housing Nepal"
      },
      "reason": "City-apartment proxy carried across time. Tokyo 2.66% reported March 2021 used near 2020; no exact benchmark observation."
    },
    {
      "year": 2000,
      "pct": 5.69,
      "kind": "estimate",
      "source": {
        "url": "https://www.housingnepal.com/downloads/gpg_recommendations_report.pdf",
        "title": "Global Property Guide recommendations 2010, archived by Housing Nepal"
      },
      "reason": "City-apartment proxy carried across time. Tokyo 2.66% reported March 2021 used near 2020; no exact benchmark observation."
    },
    {
      "year": 2010,
      "pct": 5.69,
      "kind": "measured",
      "source": {
        "url": "https://www.housingnepal.com/downloads/gpg_recommendations_report.pdf",
        "title": "Global Property Guide recommendations 2010, archived by Housing Nepal"
      },
      "reason": "2010 published city-apartment gross sample, not a national all-property series."
    },
    {
      "year": 2020,
      "pct": 2.66,
      "kind": "estimate",
      "source": {
        "url": "https://www.globalpropertyguide.com/news-japans-housing-market-gaining-momentum-4223",
        "title": "Global Property Guide March 2021 Tokyo apartment sample"
      },
      "reason": "City-apartment proxy carried across time. Tokyo 2.66% reported March 2021 used near 2020; no exact benchmark observation."
    },
    {
      "year": 2026,
      "pct": 2.66,
      "kind": "estimate",
      "source": {
        "url": "https://www.globalpropertyguide.com/news-japans-housing-market-gaining-momentum-4223",
        "title": "Global Property Guide March 2021 Tokyo apartment sample"
      },
      "reason": "City-apartment proxy carried across time. Tokyo 2.66% reported March 2021 used near 2020; no exact benchmark observation."
    }
  ],
  "ind": [
    {
      "year": 1990,
      "pct": 3.59,
      "kind": "estimate",
      "source": {
        "url": "https://www.housingnepal.com/downloads/gpg_recommendations_report.pdf",
        "title": "Global Property Guide recommendations 2010, archived by Housing Nepal"
      },
      "reason": "Mumbai upscale apartment sample 2010, not an India national census. Carried to unsupported benchmark."
    },
    {
      "year": 2000,
      "pct": 3.59,
      "kind": "estimate",
      "source": {
        "url": "https://www.housingnepal.com/downloads/gpg_recommendations_report.pdf",
        "title": "Global Property Guide recommendations 2010, archived by Housing Nepal"
      },
      "reason": "Mumbai upscale apartment sample 2010, not an India national census. Carried to unsupported benchmark."
    },
    {
      "year": 2010,
      "pct": 3.59,
      "kind": "measured",
      "source": {
        "url": "https://www.housingnepal.com/downloads/gpg_recommendations_report.pdf",
        "title": "Global Property Guide recommendations 2010, archived by Housing Nepal"
      },
      "reason": "Mumbai upscale apartment sample 2010, not an India national census. Benchmark sample observed."
    },
    {
      "year": 2020,
      "pct": 3.59,
      "kind": "estimate",
      "source": {
        "url": "https://www.housingnepal.com/downloads/gpg_recommendations_report.pdf",
        "title": "Global Property Guide recommendations 2010, archived by Housing Nepal"
      },
      "reason": "Mumbai upscale apartment sample 2010, not an India national census. Carried to unsupported benchmark."
    },
    {
      "year": 2026,
      "pct": 3.59,
      "kind": "estimate",
      "source": {
        "url": "https://www.housingnepal.com/downloads/gpg_recommendations_report.pdf",
        "title": "Global Property Guide recommendations 2010, archived by Housing Nepal"
      },
      "reason": "Mumbai upscale apartment sample 2010, not an India national census. Carried to unsupported benchmark."
    }
  ],
  "egy": [
    {
      "year": 1990,
      "pct": 3.5,
      "kind": "estimate",
      "source": {
        "url": "https://www.acash.org.pk/storage/topics/documents/A-ROADMAP-FOR-HOUSING-POLICY-REFORM-IN-EGYPT.pdf",
        "title": "World Bank/USAID 2007 Roadmap, rental housing section"
      },
      "reason": "No numeric historical gross-yield series recovered. Policy report explains vacancies and rent control, but does not establish this number; model estimate, not inferred measurement."
    },
    {
      "year": 2000,
      "pct": 3.5,
      "kind": "estimate",
      "source": {
        "url": "https://www.acash.org.pk/storage/topics/documents/A-ROADMAP-FOR-HOUSING-POLICY-REFORM-IN-EGYPT.pdf",
        "title": "World Bank/USAID 2007 Roadmap, rental housing section"
      },
      "reason": "No numeric historical gross-yield series recovered. Policy report explains vacancies and rent control, but does not establish this number; model estimate, not inferred measurement."
    },
    {
      "year": 2010,
      "pct": 4,
      "kind": "estimate",
      "source": {
        "url": "https://www.acash.org.pk/storage/topics/documents/A-ROADMAP-FOR-HOUSING-POLICY-REFORM-IN-EGYPT.pdf",
        "title": "World Bank/USAID 2007 Roadmap, rental housing section"
      },
      "reason": "No numeric historical gross-yield series recovered. Policy report explains vacancies and rent control, but does not establish this number; model estimate, not inferred measurement."
    },
    {
      "year": 2020,
      "pct": 5,
      "kind": "estimate",
      "source": {
        "url": "https://www.acash.org.pk/storage/topics/documents/A-ROADMAP-FOR-HOUSING-POLICY-REFORM-IN-EGYPT.pdf",
        "title": "World Bank/USAID 2007 Roadmap, rental housing section"
      },
      "reason": "No numeric historical gross-yield series recovered. Policy report explains vacancies and rent control, but does not establish this number; model estimate, not inferred measurement."
    },
    {
      "year": 2026,
      "pct": 5,
      "kind": "estimate",
      "source": {
        "url": "https://www.numbeo.com/property-investment/country_result.jsp?country=Egypt",
        "title": "Numbeo Property Investment, Egypt, last update 3 December 2026"
      },
      "reason": "Numbeo gross rental yield 4.86% city centre and 5.19% outside the centre (midpoint 5.03%, rounded to 5), from 682 crowd-sourced entries by 98 contributors over 18 months: apartments in cities, not villas, and user-entered rather than surveyed. Global Property Guide (Oct 2026, asking rents over asking prices from one listings portal) gives 7.68% for Egypt and 8.45% to 11.74% for New Cairo apartments; the two disagree and Numbeo is the lower and the nearer to this figure. Still an estimate, not a measured national yield."
    }
  ]
};

/* Modelled yields for the 13 countries whose series were unadjusted copies of another
   country or a flat 6% fallback. One simple rule, suitable for a game, derived in code:
     pct = clamp(5.8 + (policyRatePct(country, year) - 4.5) * 0.5, 2.8, 8.0)
   policyRatePct is the country's central-bank policy rate in percent, linearly
   interpolated between POLICY_RATE_ANCHORS (worldEvents.js) and held at the end
   anchors outside their range (so 2026 reads the 2025 anchor). Higher policy rates
   mean cheaper houses against rent, so the gross yield rises; the clamp keeps the
   result inside a plausible 2.8-8.0% band. Kind stays estimate and the source title
   says modelled with no empirical source: this is a derivation, not a measurement.
   egy/gbr/usa/jpn/ind above are untouched. */
export const MODELLED_YIELD_COUNTRIES = ['deu', 'nld', 'fra', 'ita', 'che', 'swe', 'can', 'sgp', 'sau', 'uae', 'aus', 'bra', 'tur'];

function policyRatePct(country, year) {
  const anchors = POLICY_RATE_ANCHORS[country];
  if (year <= anchors[0][0]) return anchors[0][1] * 100;
  const last = anchors[anchors.length - 1];
  if (year >= last[0]) return last[1] * 100;
  for (let i = 1; i < anchors.length; i++) {
    if (year <= anchors[i][0]) {
      const [y0, r0] = anchors[i - 1];
      const [y1, r1] = anchors[i];
      return (r0 + (r1 - r0) * (year - y0) / (y1 - y0)) * 100;
    }
  }
  return last[1] * 100;
}

for (const country of MODELLED_YIELD_COUNTRIES) {
  RESIDENTIAL_YIELD_ANCHORS[country] = [1990, 2000, 2010, 2020, 2026].map(year => {
    const policy = policyRatePct(country, year);
    const pct = Math.round(Math.min(8.0, Math.max(2.8, 5.8 + (policy - 4.5) * 0.5)) * 100) / 100;
    return {
      year,
      pct,
      kind: 'estimate',
      source: { title: 'Estimate, no published source', url: null },
      reason: `Estimate, no published source: clamp(5.8 + (policyRatePct ${Number(policy.toFixed(4))} - 4.5) * 0.5, 2.8, 8.0) = ${pct}%; policy rate interpolated from POLICY_RATE_ANCHORS (worldEvents.js), held at the end anchors outside their range.`
    };
  });
}

export function residentialYieldFor(country, year) {
  const rows = RESIDENTIAL_YIELD_ANCHORS[country];
  if (!rows) {
    /* Stability: an unknown country is not a flat 6% yield. Strict outside
       the browser like every sibling lookup; in play warn once and label it. */
    if (unknownCountryStrict()) throw new Error(`residentialYieldFor: no yield row for country code "${country}". A flat 6% would price the wrong market and hide the mistake.`);
    warnUnknownCountryOnce(String(country || ''), `residentialYieldFor: no yield row for country code "${country}": showing a flat 6% estimate so play keeps running, but this is a bug.`);
    return { pct: 6, kind: 'estimate', reason: 'Unknown country fallback (warned)', source: null };
  }
  const y = Number(year) || rows[0].year;
  if (y <= rows[0].year) return { ...rows[0], extrapolated: y < rows[0].year };
  if (y >= rows.at(-1).year) return { ...rows.at(-1), extrapolated: y > rows.at(-1).year };
  const hi = rows.findIndex(r => r.year >= y), a = rows[hi - 1], b = rows[hi];
  if (b.year === y) return { ...b };
  return { pct: a.pct + (b.pct - a.pct) * (y - a.year) / (b.year - a.year), kind: 'derived', reason: 'Linear interpolation between benchmark anchors', anchors: [a, b] };
}
export const residentialGrossYield = (country, year) => residentialYieldFor(country, year).pct / 100;
