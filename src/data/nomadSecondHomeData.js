/* Weak34-D — digital-nomad visas and second homes: the modelled
 * country table and the pure state record.
 *
 * Audit (2026-12-24, base weak33 2f050913, grep-verified):
 * "nomad" appeared in ZERO files under src/. The visa engine's
 * routes are tourist, skilled, Gulf, study, sponsorship,
 * citizenship, Chancenkarte, golden, family, asylum and
 * reunification — no remote-worker route, so a remote job
 * (weak27-B) could be worked "from another country" with no
 * destination, no right to be there, no day count and one
 * instant generic tax charge. "second home" appeared only as
 * the empty-or-second-home premium inside the local-tax bill
 * (weak33-B civicLocal, 5 of 18 countries, no era gate, and no
 * difference between a furnished home kept for your own stays
 * and a bare empty one). Short-letting a home you do not live
 * in already exists (propertyLandlord holiday guests) and
 * short-letting the home you live in exists too (weak32-A);
 * neither is duplicated here.
 *
 * What this table adds, extending those owners:
 *  - a digital-nomad / remote-worker visa where one is real
 *    among the 18 (UAE 2021, Brazil 2022, Japan, Italy and
 *    Türkiye 2024) and an honest no-route lock everywhere else,
 *    including before those years: in 2019 there is no such
 *    visa anywhere in this game, and the words say so;
 *  - a second-home tax line only where the local-tax bill does
 *    not already carry an empty/second-home premium (the
 *    system reads civicLocal's premium and charges nothing
 *    where it stands, so no home is taxed twice for being a
 *    second home): Germany's Zweitwohnungssteuer shape,
 *    Italy's IMU on a non-main home, Switzerland's imputed
 *    rent, the Dutch box-3 shape, India's deemed rent on a
 *    second house (to 2018 modelled), Japan's vacant-house
 *    measures and Sweden's municipal fee shape.
 *
 * Every figure is MODELLED and labelled so wherever it is
 * printed. The outlines follow each country's real system, but
 * fees, income floors and rates are a simplified table for the
 * 18 countries and the 1960-2025 era, not a statute. Spain is
 * not one of the 18, so its non-resident imputed-income tax is
 * not modelled here and no line claims it.
 *
 * visa: route 'nomad' | 'none'; name is the honest local name;
 *   from is the first modelled year; fee2026 / income2026 /
 *   insurance2026 are native 2026 money of the DESTINATION
 *   (income2026 is the monthly remote-income floor);
 *   months is one grant, renewals how many modelled renewals
 *   follow it (0 = leave and apply again), waitMonths the
 *   modelled decision wait; note is the plain-words shape,
 *   for 'none' the reason there is no route.
 * second: taxName honest local name; kind 'civic' (the premium
 *   already stands in the local-tax bill — charged there,
 *   never here), 'value' (rate of home value a year),
 *   'rentShare' (rate of a modelled yearly rent, value x
 *   3.5%), 'none' (no second-home tax modelled); from/until
 *   bound the era, beforeRate is the modelled rate before
 *   `from` where an older tax stood; emptyOnly taxes only a
 *   bare empty home, not one kept furnished for your stays. */
export const NOMAD_COUNTRY = {
  egy: { visa: { route: 'none', name: 'no digital-nomad visa', from: 0, fee2026: 0, income2026: 0, insurance2026: 0, months: 0, renewals: 0, waitMonths: 0,
      note: 'Egypt has no digital-nomad visa modelled: a tourist entry is not a right to live and work here, and remote work for a foreign employer has no residence route of its own' },
    second: { taxName: 'real-estate tax', kind: 'none', rate: 0, from: 0, until: 0, beforeRate: 0, emptyOnly: false,
      note: 'no second-home surcharge is modelled on top of the small yearly real-estate tax' } },
  sau: { visa: { route: 'none', name: 'no digital-nomad visa', from: 0, fee2026: 0, income2026: 0, insurance2026: 0, months: 0, renewals: 0, waitMonths: 0,
      note: 'Saudi Arabia has no digital-nomad visa modelled: premium residency is bought with investment or a high salary paid here, not with a remote job paid abroad' },
    second: { taxName: 'no yearly property tax modelled', kind: 'none', rate: 0, from: 0, until: 0, beforeRate: 0, emptyOnly: false,
      note: 'no yearly property tax and no second-home tax are modelled here' } },
  uae: { visa: { route: 'nomad', name: 'virtual working programme', from: 2021, fee2026: 2200, income2026: 12800, insurance2026: 400, months: 12, renewals: 4, waitMonths: 1,
      note: 'a one-year residence to work remotely for an employer outside the UAE; it gives no right to a local job' },
    second: { taxName: 'no yearly property tax modelled', kind: 'none', rate: 0, from: 0, until: 0, beforeRate: 0, emptyOnly: false,
      note: 'no yearly property tax and no second-home tax are modelled here; service charges still stand' } },
  gbr: { visa: { route: 'none', name: 'no digital-nomad visa', from: 0, fee2026: 0, income2026: 0, insurance2026: 0, months: 0, renewals: 0, waitMonths: 0,
      note: 'the United Kingdom has no digital-nomad visa modelled: a visitor may not work here, even remotely for a foreign employer, beyond narrow business-visitor tasks' },
    second: { taxName: 'council tax', kind: 'civic', rate: 0, from: 0, until: 0, beforeRate: 0, emptyOnly: false,
      note: 'the empty or second-home premium already stands in the council tax bill' } },
  usa: { visa: { route: 'none', name: 'no digital-nomad visa', from: 0, fee2026: 0, income2026: 0, insurance2026: 0, months: 0, renewals: 0, waitMonths: 0,
      note: 'the United States has no digital-nomad visa modelled: a tourist or business-visitor entry is not a right to live here and work remotely' },
    second: { taxName: 'property tax', kind: 'none', rate: 0, from: 0, until: 0, beforeRate: 0, emptyOnly: false,
      note: 'no national second-home tax is modelled; a few cities tax vacant homes, and that city shape is not modelled' } },
  deu: { visa: { route: 'none', name: 'no digital-nomad visa', from: 0, fee2026: 0, income2026: 0, insurance2026: 0, months: 0, renewals: 0, waitMonths: 0,
      note: 'Germany has no digital-nomad visa modelled: the freelance residence permit is for work for clients here, not for a remote job paid abroad' },
    second: { taxName: 'Zweitwohnungssteuer (second-home tax)', kind: 'rentShare', rate: 0.10, from: 1970, until: 0, beforeRate: 0, emptyOnly: false,
      note: 'many cities tax a second home as a share of its yearly rent' } },
  can: { visa: { route: 'none', name: 'no digital-nomad visa', from: 0, fee2026: 0, income2026: 0, insurance2026: 0, months: 0, renewals: 0, waitMonths: 0,
      note: 'Canada has no digital-nomad visa modelled: a visitor may work remotely for a foreign employer for a short stay, but that is a visit, not a residence route' },
    second: { taxName: 'property tax', kind: 'civic', rate: 0, from: 0, until: 0, beforeRate: 0, emptyOnly: false,
      note: 'the empty or second-home premium already stands in the local tax bill' } },
  aus: { visa: { route: 'none', name: 'no digital-nomad visa', from: 0, fee2026: 0, income2026: 0, insurance2026: 0, months: 0, renewals: 0, waitMonths: 0,
      note: 'Australia has no digital-nomad visa modelled: a working-holiday visa is age-capped and for work here, and a tourist entry gives no right to work' },
    second: { taxName: 'council rates', kind: 'civic', rate: 0, from: 0, until: 0, beforeRate: 0, emptyOnly: false,
      note: 'the empty or second-home premium already stands in the council rates bill' } },
  nld: { visa: { route: 'none', name: 'no digital-nomad visa', from: 0, fee2026: 0, income2026: 0, insurance2026: 0, months: 0, renewals: 0, waitMonths: 0,
      note: 'the Netherlands has no digital-nomad visa modelled: the self-employed and start-up permits are for a business here, not a remote job paid abroad' },
    second: { taxName: 'box 3 wealth tax on a second home', kind: 'value', rate: 0.0012, from: 2001, until: 0, beforeRate: 0.0008, emptyOnly: false,
      note: 'a second home sits in the wealth-tax box on its value, where the home you live in does not' } },
  fra: { visa: { route: 'none', name: 'no digital-nomad visa', from: 0, fee2026: 0, income2026: 0, insurance2026: 0, months: 0, renewals: 0, waitMonths: 0,
      note: 'France has no digital-nomad visa modelled: the talent passport is for skilled work or a business here, not a remote job paid abroad' },
    second: { taxName: 'taxe foncière', kind: 'civic', rate: 0, from: 0, until: 0, beforeRate: 0, emptyOnly: false,
      note: 'the empty or second-home premium already stands in the local tax bill, in place of a separate résidence secondaire line' } },
  jpn: { visa: { route: 'nomad', name: 'digital nomad visa', from: 2024, fee2026: 6000, income2026: 833333, insurance2026: 15000, months: 6, renewals: 0, waitMonths: 2,
      note: 'a six-month stay to work remotely for an employer outside Japan, with private health cover; it cannot be renewed in place, you leave and apply again' },
    second: { taxName: 'vacant-house fixed asset tax measures', kind: 'value', rate: 0.001, from: 2015, until: 0, beforeRate: 0, emptyOnly: true,
      note: 'a house left vacant can lose its residential-land tax reduction; a furnished home kept for your stays is not the target' } },
  ita: { visa: { route: 'nomad', name: 'digital nomad visa', from: 2024, fee2026: 150, income2026: 2400, insurance2026: 120, months: 12, renewals: 4, waitMonths: 2,
      note: 'a one-year residence to work remotely for an employer outside Italy; it gives no right to a local job' },
    second: { taxName: 'IMU on a non-main home', kind: 'value', rate: 0.004, from: 2012, until: 0, beforeRate: 0.002, emptyOnly: false,
      note: 'the home you live in is broadly exempt and a second home pays IMU on its value' } },
  sgp: { visa: { route: 'none', name: 'no digital-nomad visa', from: 0, fee2026: 0, income2026: 0, insurance2026: 0, months: 0, renewals: 0, waitMonths: 0,
      note: 'Singapore has no digital-nomad visa modelled: its high-earner passes are for work based here, and a tourist entry gives no right to work' },
    second: { taxName: 'property tax', kind: 'none', rate: 0, from: 0, until: 0, beforeRate: 0, emptyOnly: false,
      note: 'no yearly second-home tax is modelled; the extra stamp duty on buying a second home is a purchase charge and is not in the stamp-duty quote' } },
  bra: { visa: { route: 'nomad', name: 'digital nomad visa', from: 2022, fee2026: 600, income2026: 7500, insurance2026: 400, months: 12, renewals: 4, waitMonths: 2,
      note: 'a one-year residence to work remotely for an employer outside Brazil; it gives no right to a local job' },
    second: { taxName: 'IPTU', kind: 'civic', rate: 0, from: 0, until: 0, beforeRate: 0, emptyOnly: false,
      note: 'the empty or second-home premium already stands in the IPTU bill' } },
  ind: { visa: { route: 'none', name: 'no digital-nomad visa', from: 0, fee2026: 0, income2026: 0, insurance2026: 0, months: 0, renewals: 0, waitMonths: 0,
      note: 'India has no digital-nomad visa modelled: a tourist entry is not a right to live and work here' },
    second: { taxName: 'deemed rent on a second house', kind: 'rentShare', rate: 0.10, from: 1960, until: 2018, beforeRate: 0, emptyOnly: false,
      note: 'a second house was taxed on rent it was deemed to earn even standing empty; from 2019 two self-occupied homes are allowed, so the modelled charge ends' } },
  che: { visa: { route: 'none', name: 'no digital-nomad visa', from: 0, fee2026: 0, income2026: 0, insurance2026: 0, months: 0, renewals: 0, waitMonths: 0,
      note: 'Switzerland has no digital-nomad visa modelled: residence permits are tied to work, study or family here' },
    second: { taxName: 'imputed rental value (Eigenmietwert)', kind: 'rentShare', rate: 0.15, from: 1960, until: 0, beforeRate: 0, emptyOnly: false,
      note: 'an owner is taxed on the rent the home could earn, and a second home earns that imputed rent in full' } },
  swe: { visa: { route: 'none', name: 'no digital-nomad visa', from: 0, fee2026: 0, income2026: 0, insurance2026: 0, months: 0, renewals: 0, waitMonths: 0,
      note: 'Sweden has no digital-nomad visa modelled: the self-employed permit is for a business here, not a remote job paid abroad' },
    second: { taxName: 'municipal property fee on a second home', kind: 'value', rate: 0.0008, from: 2008, until: 0, beforeRate: 0.001, emptyOnly: false,
      note: 'a second home pays the municipal property fee on its value with no main-home relief modelled' } },
  tur: { visa: { route: 'nomad', name: 'digital nomad visa', from: 2024, fee2026: 15000, income2026: 100000, insurance2026: 3000, months: 12, renewals: 2, waitMonths: 2,
      note: 'a one-year residence to work remotely for an employer outside Türkiye; it gives no right to a local job' },
    second: { taxName: 'emlak vergisi', kind: 'none', rate: 0, from: 0, until: 0, beforeRate: 0, emptyOnly: false,
      note: 'no second-home surcharge is modelled on top of the yearly property tax' } }
};
export function nomadProfile(country) {
  return NOMAD_COUNTRY[country] || NOMAD_COUNTRY.usa;
}
/* The second-home tax rate in force in a year (modelled era
   gate): 0 where no tax stands that year. */
export function secondHomeRateFor(country, year) {
  const s = nomadProfile(country).second;
  if (s.kind === 'none' || s.kind === 'civic') return 0;
  if (s.until && year > s.until) return 0;
  if (year >= s.from) return s.rate;
  return s.beforeRate || 0;
}

/* Stamp or repair the one record. Old-save safe: an absent
   record starts empty (no application, no stay, no home
   designated, so loading an old life moves no money); a
   plausible existing record keeps its stay and designations
   exactly and only missing fields are filled. */
export function ensureNomadRecord(S) {
  if (!S || typeof S !== 'object') return null;
  if (!S.nomad || typeof S.nomad !== 'object' || Array.isArray(S.nomad)) {
    S.nomad = { application: null, stay: null, homes: {}, days: {},
      cooldownUntilAbs: null, lastTickAbs: null, modelled: true };
    return S.nomad;
  }
  const n = S.nomad;
  for (const k of ['application', 'stay']) {
    if (n[k] != null && (typeof n[k] !== 'object' || Array.isArray(n[k]))) n[k] = null;
  }
  if (n.application && !NOMAD_COUNTRY[n.application.dest]) n.application = null;
  if (n.stay && !NOMAD_COUNTRY[n.stay.dest]) n.stay = null;
  if (!n.homes || typeof n.homes !== 'object' || Array.isArray(n.homes)) n.homes = {};
  for (const [id, h] of Object.entries(n.homes))
    if (!h || typeof h !== 'object' || Array.isArray(h)) delete n.homes[id];
  if (!n.days || typeof n.days !== 'object' || Array.isArray(n.days)) n.days = {};
  for (const [k, v] of Object.entries(n.days))
    if (!Number.isFinite(Number(v)) || Number(v) < 0) delete n.days[k];
  if (n.cooldownUntilAbs === undefined) n.cooldownUntilAbs = null;
  if (n.lastTickAbs === undefined) n.lastTickAbs = null;
  if (n.modelled == null) n.modelled = true;
  return n;
}
