/* Real Ramadan start (Umm al-Qura calendar, same as published dates, e.g. 13 Apr 2021, 18 Feb 2026) computed with the platform's Islamic calendar. Returns the Gregorian month 1-12 in which Ramadan begins, or 0 if the runtime has no such calendar. */
const cache = {};
export function ramadanStartMonth(year) {
  if (cache[year] != null) return cache[year];
  let res = 0;
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: 'UTC', month: 'numeric', day: 'numeric' });
    for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d = new Date(d.getTime() + 864e5)) {
      const p = f.formatToParts(d); const m = p.find(x => x.type === 'month')?.value, dd = p.find(x => x.type === 'day')?.value;
      if (Number(m) === 9 && Number(dd) === 1) { res = d.getUTCMonth() + 1; break; }
    }
  } catch (e) { res = 0; }
  return (cache[year] = res);
}
/* True when this turn is the month Ramadan starts (or any turn of a yearly-paced childhood year, or when the calendar is unavailable). */
export function ramadanBeginsNow(S) {
  if (S.pacing === 'yearly') return true;
  const m = ramadanStartMonth(S.year);
  return !m || m === S.month;
}

/* v614 - WHICH DAYS OF THE YEAR ARE RAMADAN, AND WHICH MONTH EID FALLS IN.
   The start month alone was enough for a family event; a seasonal index needs the days, because Ramadan walks back about
   eleven days a year and can open in December and run into January, where a whole-month dip would be wrong for the
   December half. Counted from the same Umm al-Qura calendar as the function above, cached per year. */
const dayCache = {};
export function ramadanDaysByMonth(year) {
  if (dayCache[year]) return dayCache[year];
  const counts = new Array(12).fill(0);
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: 'UTC', month: 'numeric', day: 'numeric' });
    for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d = new Date(d.getTime() + 864e5)) {
      const m = Number(f.formatToParts(d).find(x => x.type === 'month')?.value);
      if (m === 9) counts[d.getUTCMonth()] += 1;
    }
  } catch (e) { /* no calendar in this runtime: no Ramadan days, and the index falls back to the plain season */ }
  return (dayCache[year] = counts);
}
/* The Gregorian month in which Eid al-Fitr (1 Shawwal) falls, or 0 when the calendar is unavailable. */
const eidCache = {};
export function eidMonth(year) {
  if (eidCache[year] != null) return eidCache[year];
  let res = 0;
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: 'UTC', month: 'numeric', day: 'numeric' });
    for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d = new Date(d.getTime() + 864e5)) {
      const p = f.formatToParts(d), m = Number(p.find(x => x.type === 'month')?.value), dd = Number(p.find(x => x.type === 'day')?.value);
      if (m === 10 && dd === 1) { res = d.getUTCMonth() + 1; break; }
    }
  } catch (e) { res = 0; }
  return (eidCache[year] = res);
}

/* The Gregorian date of Eid al-Fitr (1 Shawwal), as {month, day}, or null when the calendar is unavailable. */
const eidDateCache = {};
export function eidDate(year) {
  if (eidDateCache[year] !== undefined) return eidDateCache[year];
  let res = null;
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: 'UTC', month: 'numeric', day: 'numeric' });
    for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d = new Date(d.getTime() + 864e5)) {
      const p = f.formatToParts(d), m = Number(p.find(x => x.type === 'month')?.value), dd = Number(p.find(x => x.type === 'day')?.value);
      if (m === 10 && dd === 1) { res = { month: d.getUTCMonth() + 1, day: d.getUTCDate() }; break; }
    }
  } catch (e) { res = null; }
  return (eidDateCache[year] = res);
}
