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

const daysInMonth = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();
/* The twelve factors of one calendar year, normalised so their mean is exactly 1.00: the average month does not drift. */
export function seasonVector(year) {
  const y = Number(year);
  if (!y) return new Array(12).fill(1);
  const ramadan = ramadanDaysByMonth(y);
  const eid = eidDate(y);
  const raw = [];
  for (let m = 1; m <= 12; m++) {
    const days = daysInMonth(y, m);
    const fasting = Math.min(days, Number(ramadan[m - 1]) || 0);
    const festive = eid && eid.month === m ? Math.max(0, days - eid.day + 1) : 0;
    const base = Number(SEASON.base[m]) || 1;
    raw.push(base * (1 - SEASON.ramadanDip * fasting / days) * (1 + SEASON.eidLift * festive / days));
  }
  const mean = raw.reduce((a, x) => a + x, 0) / 12 || 1;
  const out = raw.map(x => Math.round((x / mean) * 1e6) / 1e6);
  return out;
}
/* What to call the season in a month, in the fewest words that name it. */
export function seasonName(year, month) {
  const y = Number(year), m = Number(month);
  if ((ramadanDaysByMonth(y)[m - 1] || 0) >= 8) return 'Ramadan';
  const eid = eidDate(y);
  if (eid && eid.month === m) return 'Eid';
  if (m === 7 || m === 8) return 'Summer';
  return 'Season';
}
/* A stable 0-1 roll for the month's weather, from the life's seed, the business and the month. Never touches S.rngState,
   so the shop's luck and the sky's are drawn from separate decks. */
export function weatherRoll(S, biz) {
  let h = 2166136261 >>> 0;
  const key = `sky:${S?.seed ?? 0}:${biz?.id ?? ''}:${(Number(S?.year) || 0) * 12 + (Number(S?.month) || 0)}`;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return (h >>> 8) / 16777216;
}
/* The month's weather cause, or null. One at most, and only in its own season. */
export function weatherFor(S, biz) {
  const m = Number(S?.month);
  const table = WEATHER.find(w => w.months.includes(m));
  if (!table) return null;
  return weatherRoll(S, biz) < table.chance ? { id: table.id, label: table.label, factor: table.factor } : null;
}
/* THE MONTH'S CAUSES. Returns the causes that are actually on this month and the one multiplier they add up to, with the
   cap applied. `offId` switches one cause off, which is how the screen line for it is priced: the same month, replayed
   with that cause removed, and the difference measured. */
export function varianceFor(S, biz, offIds = null) {
  const off = Array.isArray(offIds) ? offIds : (offIds ? [offIds] : []);
  const country = String(biz?.country || S?.country || '').toUpperCase();
  const year = Number(S?.year), month = Number(S?.month);
  /* Only Egypt has a table. A shop anywhere else gets no cause rather than a Cairo season, because no other country's
     year has been sized and a guess would be a number with nothing behind it. */
  if (!['EG', 'EGY'].includes(country) || !year || !(month >= 1 && month <= 12)) return { causes: [], mult: 1, country };
  const causes = [];
  if (!off.includes('season')) causes.push({ id: 'season', label: seasonName(year, month), factor: seasonVector(year)[month - 1] });
  /* one cause out at a time: the season by its own id, and the weather by its own id (or 'weather' for either) */
  let sky = weatherFor(S, biz);
  if (sky && (off.includes('weather') || off.includes(sky.id))) sky = null;
  if (sky) causes.push(sky);
  const raw = causes.reduce((a, c) => a * c.factor, 1);
  const mult = Math.min(VARIANCE_CAP.high, Math.max(VARIANCE_CAP.low, raw));
  return { causes, mult: Math.round(mult * 10000) / 10000, capped: Math.abs(mult - raw) > 1e-9, country };
}
