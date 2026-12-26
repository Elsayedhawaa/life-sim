/* ============================================================================
   v614 - THE YEAR HAS A SHAPE, AND A MONTH HAS A SKY.

   WHY THIS EXISTS
   A shop's month was one draw of a nameless swing. Nothing on the screen said why the month was good or bad, so a player
   could not tell a bad month from a mistake. This module names the two causes a shop can see for itself and cannot
   control: the shape of the year, and the weather.

   THE RULE IT OBEYS
   Nothing here adds money. Both causes are one multiplier on the people who walk past the shop, which the chain already
   turns into visits, items and takings. No new row, no new figure, nothing to reconcile.

   WHAT IS SOURCED AND WHAT IS NOT
   Sourced: the Ramadan days and the Eid date, read from src/data/ramadanDates.js, which computes them from the platform's
   Umm al-Qura calendar (plus or minus a day). Nothing about Ramadan is hard-coded to a month, because it walks back about
   eleven days a year.
   NOT sourced: every number below. The shape of the year, the size of the Ramadan dip, the size of the Eid lift, the
   chance and size of each weather cause, and the cap. They are PROPOSALS by the reviewer, labelled as such where they
   live. Do not present them to anyone as research.
   ========================================================================== */
import { ramadanDaysByMonth, eidDate } from './ramadanDates.js';

/* PROPOSAL (not researched), all of it, in one place so it can be read and moved as one thing: the shape of a hot city's
   year for a cafe with the Ramadan movement kept out of the table, the size of the Ramadan dip, and the size of the Eid
   lift. Normalised at read time, so editing these numbers cannot drift the average month. */
import { rollOf, monthKey } from './lifeRoll.js';

export const SEASON = {
  base: { 1: 1.00, 2: 1.00, 3: 1.04, 4: 1.04, 5: 0.97, 6: 0.99, 7: 0.95, 8: 0.95, 9: 1.02, 10: 1.04, 11: 1.04, 12: 1.02 },
  ramadanDip: 0.10,  /* by the share of the month's days that are Ramadan days, so a Ramadan opening on the last day of a month does not halve that month */
  eidLift: 0.07,     /* by the days from Eid to the end of the month */
  basis: 'PROPOSAL, not researched: the shape of a hot city year for a cafe, and the size of the Ramadan dip and the Eid lift.'
};
/* PROPOSAL: one weather cause a month at most, each in its own season, rolled from a hash of the life, the business and
   the month (never from the game's random stream, so a month's luck is not spent on the sky). */
export const WEATHER = [
  { id: 'heat_wave', label: 'Heat wave', months: [6, 7, 8, 9], chance: 0.25, factor: 0.94, basis: 'PROPOSAL: a quarter of summer months, and one person in seventeen stays off the street.' },
  { id: 'cold_rain', label: 'Cold rain', months: [12, 1, 2], chance: 0.20, factor: 0.95, basis: 'PROPOSAL: a fifth of winter months, and one in twenty stays off the street.' },
  { id: 'dust_storm', label: 'Dust storm', months: [3, 4, 5], chance: 0.20, factor: 0.96, basis: 'PROPOSAL: a fifth of spring months, and one in twenty-five stays off the street.' }
];
/* PROPOSAL: whatever the causes add up to, no month moves more than a quarter down or fifteen in a hundred up. One month
   cannot be wrecked by three causes at once, and one cannot be made. */
export const VARIANCE_CAP = { low: 0.75, high: 1.15 };

/* ============================================================================
   Weak16-D - EVERY COUNTRY HAS A SKY, NOT ONLY EGYPT.

   Before this, varianceFor returned no cause and a flat 1.00 for 17 of
   the 18 countries: a Toronto shop had no winter, a Mumbai shop no
   monsoon, a Sydney shop summer in July. The table below is MODELLED,
   not researched: broad climate shape per country (which months are
   hot, cold, wet or stormy, and roughly how often a bad month of that
   kind keeps people off the street), labelled as a proposal wherever
   it is read. Egypt's own rows above are unchanged at 2026, so an
   Egyptian month prices exactly as it did; the era trend is normalised
   to 1.00 in 2026 and only moves other years.

   Era mechanism, modelled: heat/wet/storm hazards get likelier from
   1960 to the 2020s while cold snaps get rarer; at the same time
   cooling, heating, drainage and warnings blunt each hit, so the
   footfall loss per event is larger in 1960 and smaller after 2026.
   Frequency up, impact per event down - adaptation is in the model,
   not just worsening weather. Neither trend can run away: both clamp.
   ========================================================================== */
export const CLIMATE_BASIS = 'Modelled climate proposal, not researched weather statistics: broad seasonal shape and bad-month frequency per country, era trends normalised to 2026.';
const HAZARDS = {
  heat_wave:    { label: 'Heat wave', months: [6, 7, 8, 9], chance: 0.25, factor: 0.94, trend: 'heat', health: 'heat' },
  cold_rain:    { label: 'Cold rain', months: [12, 1, 2], chance: 0.20, factor: 0.95, trend: 'wet', health: null },
  dust_storm:   { label: 'Dust storm', months: [3, 4, 5], chance: 0.20, factor: 0.96, trend: 'heat', health: 'air' },
  heavy_rain:   { label: 'Heavy rain', months: [10, 11, 12, 1, 2, 3], chance: 0.18, factor: 0.96, trend: 'wet', health: null },
  cold_snap:    { label: 'Cold snap', months: [12, 1, 2], chance: 0.22, factor: 0.93, trend: 'cold', health: 'cold' },
  storm:        { label: 'Storm', months: [6, 7, 8, 9, 10, 11], chance: 0.08, factor: 0.90, trend: 'wet', health: null },
  monsoon_rain: { label: 'Monsoon rain', months: [6, 7, 8, 9], chance: 0.35, factor: 0.93, trend: 'wet', health: null },
  humid_heat:   { label: 'Humid heat', months: [4, 5, 6, 7, 8, 9], chance: 0.20, factor: 0.97, trend: 'heat', health: 'heat' },
  wildfire_smoke: { label: 'Wildfire smoke', months: [6, 7, 8, 9], chance: 0.12, factor: 0.95, trend: 'heat', health: 'air' }
};
/* shape: the year's footfall shape. ramadan: the share of the country
   whose month Ramadan moves (a Gulf shop and a Cairo shop both feel
   it; a Berlin shop, in this model, does not). southern: seasons run
   six months opposite. label/months/chance overrides name the local
   form of a hazard (a typhoon is not called a hurricane in Osaka). */
export const CLIMATE = {
  egy: { shape: 'hot', ramadan: 1, hazards: ['heat_wave', 'cold_rain', 'dust_storm'] },
  sau: { shape: 'gulf', ramadan: 1, hazards: ['heat_wave', 'dust_storm', 'heavy_rain'],
    over: { heat_wave: { chance: 0.35, months: [5, 6, 7, 8, 9] }, dust_storm: { months: [3, 4, 5, 6, 7] }, heavy_rain: { chance: 0.06, months: [11, 12, 1, 2] } } },
  uae: { shape: 'gulf', ramadan: 1, hazards: ['heat_wave', 'dust_storm', 'heavy_rain'],
    over: { heat_wave: { chance: 0.35, months: [5, 6, 7, 8, 9] }, dust_storm: { months: [3, 4, 5, 6, 7] }, heavy_rain: { chance: 0.06, months: [11, 12, 1, 2] } } },
  gbr: { shape: 'temperate', ramadan: 0, hazards: ['heavy_rain', 'cold_snap', 'storm'],
    over: { storm: { label: 'Winter storm', months: [10, 11, 12, 1, 2], chance: 0.10, factor: 0.94 } } },
  usa: { shape: 'temperate', ramadan: 0, hazards: ['heat_wave', 'cold_snap', 'storm', 'wildfire_smoke'],
    over: { storm: { label: 'Hurricane season storm' }, cold_snap: { label: 'Snow and ice' } } },
  deu: { shape: 'temperate', ramadan: 0, hazards: ['heavy_rain', 'cold_snap', 'heat_wave'],
    over: { heat_wave: { chance: 0.15 } } },
  can: { shape: 'cold', ramadan: 0, hazards: ['cold_snap', 'heavy_rain', 'heat_wave', 'wildfire_smoke'],
    over: { cold_snap: { label: 'Snow and ice', chance: 0.35, months: [11, 12, 1, 2, 3] }, heat_wave: { chance: 0.12 } } },
  aus: { shape: 'temperate', southern: true, ramadan: 0, hazards: ['heat_wave', 'wildfire_smoke', 'heavy_rain', 'storm'],
    over: { storm: { label: 'Tropical cyclone', months: [11, 12, 1, 2, 3, 4], chance: 0.07 } } },
  jpn: { shape: 'temperate', ramadan: 0, hazards: ['heat_wave', 'storm', 'heavy_rain', 'cold_snap'],
    over: { storm: { label: 'Typhoon', months: [6, 7, 8, 9, 10], chance: 0.14 }, humid_heat: { chance: 0.25 } } },
  nld: { shape: 'temperate', ramadan: 0, hazards: ['heavy_rain', 'cold_snap', 'heat_wave'],
    over: { heavy_rain: { chance: 0.24 }, heat_wave: { chance: 0.12 } } },
  fra: { shape: 'temperate', ramadan: 0, hazards: ['heat_wave', 'heavy_rain', 'cold_snap'],
    over: { heat_wave: { chance: 0.20 } } },
  ita: { shape: 'temperate', ramadan: 0, hazards: ['heat_wave', 'heavy_rain', 'cold_snap'],
    over: { heat_wave: { chance: 0.28 } } },
  sgp: { shape: 'tropical', ramadan: 0.15, hazards: ['heavy_rain', 'humid_heat'],
    over: { heavy_rain: { months: [11, 12, 1, 2], chance: 0.30 }, humid_heat: { months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], chance: 0.15 } } },
  bra: { shape: 'tropical', southern: true, ramadan: 0, hazards: ['heavy_rain', 'heat_wave'],
    over: { heavy_rain: { months: [11, 12, 1, 2, 3], chance: 0.26 } } },
  ind: { shape: 'monsoon', ramadan: 0.15, hazards: ['heat_wave', 'monsoon_rain', 'dust_storm'],
    over: { heat_wave: { months: [4, 5, 6], chance: 0.30 }, dust_storm: { months: [4, 5], chance: 0.12 } } },
  che: { shape: 'cold', ramadan: 0, hazards: ['cold_snap', 'heavy_rain', 'heat_wave'],
    over: { cold_snap: { label: 'Snow and ice', chance: 0.30 }, heat_wave: { chance: 0.12 } } },
  swe: { shape: 'cold', ramadan: 0, hazards: ['cold_snap', 'heavy_rain'],
    over: { cold_snap: { label: 'Snow and ice', chance: 0.32, months: [11, 12, 1, 2, 3] } } },
  tur: { shape: 'temperate', ramadan: 0.8, hazards: ['heat_wave', 'cold_snap', 'heavy_rain', 'dust_storm'],
    over: { dust_storm: { chance: 0.08 } } }
};
const SHAPE_BASE = {
  gulf:      { 1: 1.03, 2: 1.03, 3: 1.02, 4: 1.00, 5: 0.97, 6: 0.94, 7: 0.93, 8: 0.93, 9: 0.96, 10: 1.00, 11: 1.03, 12: 1.03 },
  temperate: { 1: 0.94, 2: 0.95, 3: 0.99, 4: 1.01, 5: 1.03, 6: 1.05, 7: 1.05, 8: 1.04, 9: 1.02, 10: 1.00, 11: 0.97, 12: 1.02 },
  cold:      { 1: 0.92, 2: 0.93, 3: 0.97, 4: 1.00, 5: 1.03, 6: 1.06, 7: 1.06, 8: 1.05, 9: 1.02, 10: 0.99, 11: 0.95, 12: 0.98 },
  tropical:  { 1: 1.02, 2: 1.02, 3: 1.01, 4: 1.00, 5: 0.99, 6: 0.98, 7: 0.98, 8: 0.99, 9: 1.00, 10: 1.01, 11: 0.99, 12: 1.00 },
  monsoon:   { 1: 1.04, 2: 1.03, 3: 1.01, 4: 0.98, 5: 0.95, 6: 0.96, 7: 0.96, 8: 0.97, 9: 0.98, 10: 1.05, 11: 1.05, 12: 1.03 }
};
export function climateCountry(raw) {
  const c = String(raw || '').toLowerCase();
  if (c === 'eg' || c === 'egy') return 'egy';
  return CLIMATE[c] ? c : null;
}
export function climateProfile(country) {
  const c = climateCountry(country);
  return c ? { country: c, ...CLIMATE[c], basis: CLIMATE_BASIS } : null;
}
/* Era trends, normalised so 2026 reads 1.00 (Egypt's settled numbers
   do not move) and clamped so no era is absurd. */
export function climateTrend(kind, year) {
  const y = Number(year) || 2026;
  if (kind === 'cold') return Math.min(1.15, Math.max(0.80, 1.15 - (y - 1960) * (0.15 / 66)));
  if (kind === 'heat' || kind === 'wet') return Math.min(1.12, Math.max(0.75, 0.75 + (y - 1960) * (0.25 / 66)));
  return 1;
}
/* Adaptation: the same event costs more street trade in 1960 (no
   cooling, worse drainage, no warning on a phone) than in 2026, and
   a little less again later. 1.00 in 2026. */
export function climateImpactMult(year) {
  const y = Number(year) || 2026;
  return Math.min(1.25, Math.max(0.85, 1.25 - (y - 1960) * (0.25 / 66)));
}
const shiftMonths = (months, southern) => southern
  ? months.map(m => ((m + 5) % 12) + 1) : [...months];
/* The hazards a country can have, with local months/labels and the
   era's frequency and impact applied. One owner: the shop's sky, the
   home's flood season, the body's bad month and the trip's disruption
   all read this list, so they can never disagree about when monsoon
   season is. */
export function climateHazards(country, year) {
  const c = climateCountry(country);
  if (!c) return [];
  const prof = CLIMATE[c];
  return prof.hazards.map(id => {
    /* Egypt's three rows stay the live WEATHER table above, so a
       caller that stills that table stills the sky. */
    const legacy = WEATHER.find(w => w.id === id);
    const base = legacy ? { ...HAZARDS[id], months: legacy.months, chance: legacy.chance, factor: legacy.factor } : HAZARDS[id];
    const over = (prof.over || {})[id] || {};
    const months = over.months || shiftMonths(base.months, prof.southern);
    const chance = Math.min(0.6, (over.chance ?? base.chance) * climateTrend(base.trend, year));
    const rawFactor = over.factor ?? base.factor;
    const factor = Math.round((1 - (1 - rawFactor) * climateImpactMult(year)) * 10000) / 10000;
    return { id, label: over.label || base.label, months, chance: Math.round(chance * 10000) / 10000,
      factor, trend: base.trend, health: base.health, basis: CLIMATE_BASIS };
  });
}
export function hazardMonths(country, ids) {
  const out = new Set();
  for (const h of climateHazards(country, 2026)) if (ids.includes(h.id)) for (const m of h.months) out.add(m);
  return [...out].sort((a, b) => a - b);
}

const daysInMonth = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();
/* The twelve factors of one calendar year, normalised so their mean is exactly 1.00: the average month does not drift.
   Weak16-D: the shape is the country's own (southern summer is
   December-February; Ramadan moves a shop only where the country's
   month is Ramadan's), and the default stays Egypt so every existing
   caller reads the table it always read. */
export function seasonVector(year, country = 'egy') {
  const y = Number(year);
  if (!y) return new Array(12).fill(1);
  const c = climateCountry(country);
  if (!c) return new Array(12).fill(1);
  const prof = CLIMATE[c];
  const shape = prof.shape === 'hot' ? SEASON.base : SHAPE_BASE[prof.shape];
  const ramadan = ramadanDaysByMonth(y);
  const eid = eidDate(y);
  const raw = [];
  for (let m = 1; m <= 12; m++) {
    const days = daysInMonth(y, m);
    const fasting = Math.min(days, Number(ramadan[m - 1]) || 0);
    const festive = eid && eid.month === m ? Math.max(0, days - eid.day + 1) : 0;
    const shapeMonth = prof.southern ? ((m + 5) % 12) + 1 : m;
    const base = Number(shape[shapeMonth]) || 1;
    raw.push(base * (1 - SEASON.ramadanDip * prof.ramadan * fasting / days)
      * (1 + SEASON.eidLift * prof.ramadan * festive / days));
  }
  const mean = raw.reduce((a, x) => a + x, 0) / 12 || 1;
  const out = raw.map(x => Math.round((x / mean) * 1e6) / 1e6);
  return out;
}
/* What to call the season in a month, in the fewest words that name it. */
export function seasonName(year, month, country = 'egy') {
  const y = Number(year), m = Number(month);
  const c = climateCountry(country) || 'egy';
  const prof = CLIMATE[c];
  if (prof.ramadan >= 0.5 && (ramadanDaysByMonth(y)[m - 1] || 0) >= 8) return 'Ramadan';
  const eid = eidDate(y);
  if (prof.ramadan >= 0.5 && eid && eid.month === m) return 'Eid';
  if (prof.shape === 'monsoon' && [6, 7, 8, 9].includes(m)) return 'Monsoon';
  const summer = prof.southern ? [12, 1, 2] : [7, 8];
  if (summer.includes(m)) return 'Summer';
  const winter = prof.southern ? [6, 7, 8] : [12, 1, 2];
  if ((prof.shape === 'cold' || prof.shape === 'temperate') && winter.includes(m)) return 'Winter';
  return 'Season';
}
/* A stable 0-1 roll for the month's weather, from the life's seed, the business and the month. Never touches S.rngState,
   so the shop's luck and the sky's are drawn from separate decks. */
export function weatherRoll(S, biz) {
  return rollOf(`sky:${S?.seed ?? 0}:${biz?.id ?? ''}:${monthKey(S)}`);
}
/* The month's weather cause, or null. One at most, and only in its own season.
   Weak16-D: the country's own hazards, in their own months. One roll
   walks the candidates' chances in order, so Egypt (one candidate a
   month) reads the same roll it always read. */
export function weatherFor(S, biz) {
  const m = Number(S?.month);
  const country = climateCountry(biz?.country || S?.country) || 'egy';
  const candidates = climateHazards(country, S?.year).filter(h => h.months.includes(m));
  if (!candidates.length) return null;
  let roll = weatherRoll(S, biz);
  for (const h of candidates) {
    if (roll < h.chance) return { id: h.id, label: h.label, factor: h.factor, health: h.health, basis: CLIMATE_BASIS };
    roll -= h.chance;
  }
  return null;
}
/* The same sky read for the person, not the shop: one deterministic
   hazard for this life and month, or null. `salt` keeps the body's
   month, a trip's month and a commute's month from being the same
   draw wearing three labels. */
export function climateMonth(S, salt = 'life') {
  if (!climateCountry(S?.country)) return null;
  return weatherFor(S, { id: `climate:${salt}`, country: S.country });
}
/* THE MONTH'S CAUSES. Returns the causes that are actually on this month and the one multiplier they add up to, with the
   cap applied. `offId` switches one cause off, which is how the screen line for it is priced: the same month, replayed
   with that cause removed, and the difference measured. */
export function varianceFor(S, biz, offIds = null) {
  const off = Array.isArray(offIds) ? offIds : (offIds ? [offIds] : []);
  const country = climateCountry(biz?.country || S?.country);
  const year = Number(S?.year), month = Number(S?.month);
  /* Weak16-D: every known country has its own shape and sky now. An
     unknown country code (an old save shape) still gets no cause
     rather than somebody else's season. */
  if (!country || !year || !(month >= 1 && month <= 12)) return { causes: [], mult: 1, country: country || String(biz?.country || S?.country || '').toUpperCase() };
  const causes = [];
  if (!off.includes('season')) causes.push({ id: 'season', label: seasonName(year, month, country), factor: seasonVector(year, country)[month - 1] });
  /* one cause out at a time: the season by its own id, and the weather by its own id (or 'weather' for either) */
  let sky = weatherFor(S, biz);
  if (sky && (off.includes('weather') || off.includes(sky.id))) sky = null;
  if (sky) causes.push(sky);
  const raw = causes.reduce((a, c) => a * c.factor, 1);
  const mult = Math.min(VARIANCE_CAP.high, Math.max(VARIANCE_CAP.low, raw));
  return { causes, mult: Math.round(mult * 10000) / 10000, capped: Math.abs(mult - raw) > 1e-9, country, basis: CLIMATE_BASIS };
}

/* ============================================================================
   v670 - THE HOUSEHOLD'S MONTH HAS THE SAME SHAPE (item 1 of the connections doc).

   WHY THIS EXISTS
   The shop's month varies and says why. The household's month was one constant basket times the price index, twelve times
   a year, with no cause on any line. This gives the household the same treatment: a shape, and named causes, built from
   the same calendar the shop already reads.

   THE RULE IT OBEYS (the reason it cannot restate a row)
   Nothing here adds money over a year. The flat basket is what it is; this only redistributes it across the twelve months
   and then corrects the rounding so the twelve shaped months total the twelve flat months to the pound. January does not
   jump because January is not special: the whole year is re-cut, not topped up.

   WHAT IS SOURCED AND WHAT IS NOT
   Sourced: Ramadan's days in each month and the Eid date, from ramadanDates.js (Umm al-Qura, +/- a day). Ramadan walks
   back about eleven days a year, so the line moves and the table shows it moving.
   NOT sourced: every multiplier below. They are PROPOSALS, labelled, in one table, exactly like SEASON above. Do not
   present them as research.
   ========================================================================== */
export const HOUSEHOLD_SEASON = {
  /* PROPOSAL: a household eats better in Ramadan - the table line is the largest single movement in the year. */
  ramadanFoodLift: 0.18,
  /* PROPOSAL: the Eid month carries its own food and gifts. */
  eidFoodLift: 0.10,
  /* PROPOSAL: the two hottest months cost more to keep cool. */
  summerUtilityLift: 0.12,
  /* PROPOSAL: per school-age child, September carries uniforms, books and shoes. */
  schoolStartFoodShare: 0.10,
  basis: 'PROPOSAL, not researched: the size of the Ramadan table, the Eid month, the summer utilities lift and the September school start.'
};

const monthDays = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/* The household's twelve months, from the basket's own parts, so every named line is money the player already pays.
   `parts` is the flat monthly basket in local money: { food, utilities, transport, phone, schoolAgeChildren }.
   Returns the month's total, its named causes, and the twelve-month factors (mean exactly 1.00 by construction). */
export function householdSeason(S, parts) {
  const y = Number(S?.year) || 0;
  const m = Math.min(12, Math.max(1, Number(S?.month) || 1));
  const food = Math.max(0, Number(parts?.food) || 0);
  const utilities = Math.max(0, Number(parts?.utilities) || 0);
  const transport = Math.max(0, Number(parts?.transport) || 0);
  const phone = Math.max(0, Number(parts?.phone) || 0);
  const kids = Math.max(0, Number(parts?.schoolAgeChildren) || 0);
  const flat = food + utilities + transport + phone;
  const empty = { flat: Math.round(flat), month: Math.round(flat), delta: 0, lines: [], factors: new Array(12).fill(1), basis: HOUSEHOLD_SEASON.basis };
  if (!y || flat <= 0) return empty;

  /* Weak15-D: the household's faith, not only the player's — a Muslim
     spouse's Ramadan table is this household's table too. And the
     year's shape is the country's own: southern-hemisphere summer is
     December-February, cold-country utilities peak in winter, and
     school starts in the month that country starts school (modelled
     table, disclosed; Egypt keeps September and summer cooling). */
  const faiths = [S?.player?.religion,
    ...((S?.relations?.spouseIds || []).map(id => S?.people?.[id])
      .filter(sp => sp && sp.alive && sp.residenceCountry === S?.country)
      .map(sp => sp.religion))].map(f => String(f || '').toLowerCase());
  const muslim = faiths.some(f => f === 'muslim' || f === 'islam');
  const country = String(S?.country || '');
  const utilityMonths = { aus: [12, 1, 2], bra: [12, 1, 2],
    gbr: [12, 1, 2], deu: [12, 1, 2], can: [12, 1, 2], nld: [12, 1, 2],
    fra: [12, 1, 2], ita: [12, 1, 2], che: [12, 1, 2], swe: [12, 1, 2],
    tur: [12, 1, 2], jpn: [1, 2, 8] }[country] || [7, 8];
  const schoolMonth = { aus: 1, bra: 2, jpn: 4, ind: 4, usa: 8,
    can: 9, sau: 8, uae: 8, sgp: 1 }[country] || 9;
  const ramadan = ramadanDaysByMonth(y);
  const eid = eidDate(y);

  const raw = [], cause = [];
  for (let mm = 1; mm <= 12; mm++) {
    const days = monthDays(y, mm);
    const fasting = muslim ? Math.min(days, Number(ramadan[mm - 1]) || 0) : 0;
    const fastingShare = days ? fasting / days : 0;
    const festive = (muslim && eid && eid.month === mm) ? Math.max(0, days - eid.day + 1) / days : 0;
    const c = {
      ramadan: food * HOUSEHOLD_SEASON.ramadanFoodLift * fastingShare,
      eid: food * HOUSEHOLD_SEASON.eidFoodLift * festive,
      utilities: utilityMonths.includes(mm) ? utilities * HOUSEHOLD_SEASON.summerUtilityLift : 0,
      school: (mm === schoolMonth && kids > 0) ? food * HOUSEHOLD_SEASON.schoolStartFoodShare * kids : 0
    };
    cause.push(c);
    raw.push(flat + c.ramadan + c.eid + c.utilities + c.school);
  }

  /* The twelve shaped months must total the twelve flat months, to the pound. Round first, then move the residual one
     pound at a time across the largest months so no single month carries the whole correction. */
  const target = Math.round(flat) * 12;
  const mean = raw.reduce((a, x) => a + x, 0) / 12 || flat;
  const shaped = raw.map(x => Math.round(x * flat / mean));
  let diff = target - shaped.reduce((a, b) => a + b, 0);
  if (diff) {
    const order = shaped.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    for (let k = 0; diff !== 0 && k < 48; k++) {
      const i = order[k % order.length];
      shaped[i] += diff > 0 ? 1 : -1;
      diff += diff > 0 ? -1 : 1;
    }
  }

  const i = m - 1;
  const flatMonth = Math.round(flat);
  const month = shaped[i];
  const delta = month - flatMonth;
  const c = cause[i];
  const rawDelta = c.ramadan + c.eid + c.utilities + c.school;
  const lines = [];
  const add = (id, label, amount) => { const v = Math.round(amount); if (v !== 0) lines.push({ id, label, amount: v }); };
  /* Each cause is named at its own size after the year's normalisation; whatever movement is left - the rest of the
     year paying for it - is one balancing line. Nothing is attributed to a cause that did not cause it. */
  const k = flat / mean;
  /* v676aj - NO LINE NOBODY CAN ACT ON. The statement printed "Summer utilities -7 EGP" and "Outside the season +22 EGP": the season
     normalisation's own rounding, dressed as causes. A cause now prints only when it is at least one part in a hundred of the
     household's flat month, so a seven-pound line on a six-hundred-pound basket stays off the page; the balancing line prints only
     beside a cause, because a month explained by nothing should not carry a line that explains nothing. Whatever is left over stays
     on the balancing line when it does print, which is the line that never claimed to be a cause. The money is untouched either
     way: these lines explain the living figure, they are not it. */
  add('ramadan', 'Ramadan table', c.ramadan * k);
  add('eid', 'Eid', c.eid * k);
  add('utilities', utilityMonths.includes(7) ? 'Summer utilities' : 'Seasonal utilities', c.utilities * k);
  add('school', 'School start', c.school * k);
  const noiseFloor = Math.max(1, Math.round(flatMonth * 0.01));
  const kept = lines.filter(l => Math.abs(l.amount) >= noiseFloor);
  const named = kept.reduce((a, l) => a + l.amount, 0);
  const rest = delta - named;
  if (kept.length && rest !== 0 && Math.abs(rest) >= noiseFloor) kept.push({ id: 'season', label: 'Outside the season', amount: rest });
  return { flat: flatMonth, month, delta, lines: kept, factors: shaped.map(v => Math.round((v / flatMonth) * 1e6) / 1e6), basis: HOUSEHOLD_SEASON.basis };
}
