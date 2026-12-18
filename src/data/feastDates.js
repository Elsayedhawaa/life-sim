/* ============================================================================
   v670 - THE OTHER TWO CALENDARS.

   WHY THIS EXISTS
   The household's year was shaped by Ramadan and Eid alone, because the only calendar this module had was the Islamic
   one. A Coptic household in Egypt keeps Christmas on 7 January and Easter in the spring, and a year that names only
   the Islamic feasts tells that household a story that is not its own.

   THE RULE IT OBEYS
   Null means no line, never a guess. Every date here is computed from a calendar, not stored as a constant, so it
   moves with the calendar the way the real feast moves. Where a calendar is unavailable at runtime, the function
   returns null and the caller prints nothing.

   WHAT IS SOURCED AND WHAT IS NOT
   Sourced: the calendars themselves. Coptic Christmas is Kiahk 29, read from the platform's Coptic calendar; Orthodox
   Easter is the Alexandrian computus (Meeus/Jones/Butcher, Julian reckoning, plus the Julian-Gregorian offset for the
   century); Eid al-Adha is Dhu al-Hijjah 10 in Umm al-Qura, the same calendar src/data/ramadanDates.js reads for Eid
   al-Fitr. The date arithmetic is arithmetic; no date is typed in as a fact.
   NOT sourced: how much any household spends on any feast. Those sizes live in seasonCalendar.js, labelled PROPOSAL.
   ========================================================================== */

const cache = new Map();

/* One pass over a Gregorian year, looking for one day in another calendar. Returns { month, day } in the Gregorian
   calendar, or null when the calendar is unavailable or the day is not in this year. */
function scanYear(calendar, wantMonth, wantDay, year) {
  const key = calendar + '|' + wantMonth + '|' + wantDay + '|' + year;
  if (cache.has(key)) return cache.get(key);
  let res = null;
  try {
    const f = new Intl.DateTimeFormat(calendar, { timeZone: 'UTC', month: 'numeric', day: 'numeric' });
    for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d = new Date(d.getTime() + 864e5)) {
      const p = f.formatToParts(d);
      const m = Number(p.find(x => x.type === 'month')?.value);
      const dd = Number(p.find(x => x.type === 'day')?.value);
      if (m === wantMonth && dd === wantDay) { res = { month: d.getUTCMonth() + 1, day: d.getUTCDate() }; break; }
    }
  } catch (e) { res = null; }
  cache.set(key, res);
  return res;
}

/* Coptic Christmas: Kiahk 29. It lands on 7 January in most years and on 8 January in the Gregorian leap years that
   the Coptic year's extra day pushes across - the calendar decides, not a table of exceptions. */
export function copticChristmas(year) {
  const y = Number(year);
  if (!y) return null;
  return scanYear('en-u-ca-coptic', 4, 29, y);
}

/* Orthodox (Alexandrian) Easter, in the Gregorian calendar. The computus gives the Julian date; the offset converts it,
   and the offset is a property of the century rather than a constant: +13 days from 1900 to 2099, +12 in the 1800s. */
export function orthodoxEaster(year) {
  const y = Math.floor(Number(year) || 0);
  if (!y) return null;
  const a = y % 4, b = y % 7, c = y % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const julianMonth = Math.floor((d + e + 114) / 31);
  const julianDay = ((d + e + 114) % 31) + 1;
  const offset = y >= 2100 ? 14 : y >= 1900 ? 13 : y >= 1800 ? 12 : y >= 1700 ? 11 : 13;
  const g = new Date(Date.UTC(y, julianMonth - 1, julianDay + offset));
  return { month: g.getUTCMonth() + 1, day: g.getUTCDate(), julian: { month: julianMonth, day: julianDay }, offset };
}

/* Eid al-Adha: Dhu al-Hijjah 10 in Umm al-Qura, the calendar the game already reads for Eid al-Fitr. */
export function eidAlAdha(year) {
  const y = Number(year);
  if (!y) return null;
  return scanYear('en-u-ca-islamic-umalqura', 12, 10, y);
}

/* The Hajj season: the rites fall on 8-13 Dhu al-Hijjah, the month Eid
   al-Adha (10 Dhu al-Hijjah) falls in. Returns that Gregorian month, or
   null when the calendar is unavailable. */
export function hajjSeasonMonth(year) {
  const d = eidAlAdha(year);
  return d ? d.month : null;
}
export function nextHajjSeason(year, month) {
  for (let y = Number(year) || 0; y <= (Number(year) || 0) + 2; y++) {
    const m = hajjSeasonMonth(y);
    if (m && (y > year || m >= month)) return { year: y, month: m };
  }
  return null;
}

export function isMuslimFaith(faith) {
  const f = String(faith || '').toLowerCase();
  return f === 'muslim' || f === 'islam' || f === 'sunni' || f === 'shia';
}

export function isChristianFaith(faith) {
  const f = String(faith || '').toLowerCase();
  return f === 'christian' || f === 'coptic' || f === 'orthodox' || f === 'catholic' || f === 'protestant';
}

/* What one household's year keeps, by faith. A faith this module does not name gets nulls, and the season then shapes
   the year from the summer and the school alone rather than inventing a feast. */
export function feastsForYear(year, faith) {
  const y = Number(year);
  if (!y) return { christmas: null, easter: null, adha: null };
  if (isChristianFaith(faith)) return { christmas: copticChristmas(y), easter: orthodoxEaster(y), adha: null };
  if (isMuslimFaith(faith)) return { christmas: null, easter: null, adha: eidAlAdha(y) };
  return { christmas: null, easter: null, adha: null };
}
