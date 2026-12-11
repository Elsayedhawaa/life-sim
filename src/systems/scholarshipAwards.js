/* Scholarship awards are records with a deadline, not a permanent flag.
   One rule for both award families (named scholarships and the overseas
   tuition award): an award won in a month can be taken up in that month
   and the eleven after it — twelve months to enrol, a modelled window,
   not any real scheme's terms. The record carries awardedPeriod and
   deadlinePeriod (the last month it can be used, period = year*12+month).
   Taking it up writes status 'used'; the clock passing the deadline
   writes status 'expired' once, with one plain journal line, in
   syncScholarshipAwardExpiry on the turn that crosses it. Readers check
   the deadline against the clock themselves, so an award past its
   deadline never pays even before that turn's sync has run.
   Older saves: a named award with only a history year gets the latest
   deadline that year allows (December of the next year — the month it
   was won is not in the save, so none is invented); a held award with no
   history at all keeps no deadline rather than a guessed one. An older
   overseas award keeps its old meaning: usable in its award year only. */
import { recordJournal } from '../core/schema.js';
import { SCHOLARSHIPS, scholarshipName } from '../data/educationExtras.js';
import { COUNTRIES } from '../data/countries.js';

export const SCHOLARSHIP_AWARD_MONTHS = 12;
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function awardPeriod(S) {
  const month = Math.max(1, Math.min(12, Number(S?.month) || 1));
  return (Number(S?.year) || 0) * 12 + month;
}
export function awardPeriodLabel(period) {
  const p = Number(period);
  if (!Number.isFinite(p) || p <= 0) return '';
  const year = Math.floor((p - 1) / 12);
  return `${MONTH_NAMES[p - year * 12 - 1]} ${year}`;
}
/* The stamp every new award record carries. An award won before 18
   (any-stage routes open at 17, on yearly pacing) runs its twelve
   months from the 18th birthday instead: enrolment opens at 18, and
   the yearly turn must not kill the award before it can be taken up. */
export function awardStamp(S) {
  const awardedPeriod = awardPeriod(S);
  let deadlinePeriod = awardedPeriod + SCHOLARSHIP_AWARD_MONTHS - 1;
  if ((Number(S?.player?.age) || 0) < 18 && Number(S?.player?.birthYear)) {
    const eighteenth = (Number(S.player.birthYear) + 18) * 12
      + Math.max(1, Math.min(12, Number(S.player.birthMonth) || 1));
    deadlinePeriod = Math.max(deadlinePeriod, eighteenth + SCHOLARSHIP_AWARD_MONTHS - 1);
  }
  return { awardedPeriod, deadlinePeriod, status: 'awarded' };
}

function deadlineOf(record, legacyYear, legacyMonths) {
  if (Number.isFinite(Number(record?.deadlinePeriod)) && Number(record.deadlinePeriod) > 0) return Number(record.deadlinePeriod);
  const year = Number(record?.year) || Number(legacyYear) || 0;
  if (!year) return null;
  /* Won some month of `year`: the latest deadline the record allows. */
  return year * 12 + 12 + (legacyMonths === 12 ? 12 : 0);
}
const pastDeadline = (S, deadline) => deadline != null && awardPeriod(S) > deadline;

/* ---- named scholarships: education.awardedScholarship (the held award)
   plus education.scholarships (the application history, one row per
   application, whose status follows the award: awarded/used/expired). */
export function namedAwardDeadline(S) {
  const held = S?.education?.awardedScholarship;
  if (!held) return null;
  if (Number.isFinite(Number(held.deadlinePeriod)) && Number(held.deadlinePeriod) > 0) return Number(held.deadlinePeriod);
  const row = [...(S.education.scholarships || [])].reverse()
    .find(a => a && a.id === held.schId && a.status === 'awarded');
  return row ? deadlineOf(row, null, 12) : null;
}
export function namedAwardUsable(S) {
  const held = S?.education?.awardedScholarship;
  if (!held || held.status === 'used' || held.status === 'expired') return false;
  return !pastDeadline(S, namedAwardDeadline(S));
}
export function heldNamedAward(S) {
  const held = S?.education?.awardedScholarship;
  if (!held) return null;
  const sch = SCHOLARSHIPS.find(x => x.id === held.schId) || null;
  return { held, sch, deadlinePeriod: namedAwardDeadline(S), usable: namedAwardUsable(S) };
}
function latestNamedRow(S, schId, statuses) {
  return [...(S.education?.scholarships || [])].reverse()
    .find(a => a && a.id === schId && statuses.includes(a.status)) || null;
}
/* Spend the held award. False when there is nothing usable to spend, so
   no path can pay twice off one award. */
export function markNamedAwardUsed(S) {
  const held = S?.education?.awardedScholarship;
  if (!held || !namedAwardUsable(S)) return false;
  const row = latestNamedRow(S, held.schId, ['awarded']);
  if (row) { row.status = 'used'; row.usedPeriod = awardPeriod(S); }
  S.education.awardedScholarship = null;
  return true;
}

/* ---- overseas tuition awards: education.studyAwards, keyed
   year:dest:level (one review per country/level/year, as before). The
   record, not the key year, decides whether it still pays. */
const LEVEL_LABEL = { bachelor: "bachelor's", masters: "master's", phd: 'PhD' };
function overseasRows(S) {
  return Object.entries(S?.education?.studyAwards || {}).map(([key, record]) => {
    const [keyYear, keyDest, keyLevel] = String(key).split(':');
    return {
      key, record,
      dest: record?.dest || keyDest,
      level: record?.level || keyLevel,
      deadlinePeriod: record?.awarded ? deadlineOf(record, keyYear, 0) : null,
    };
  }).filter(r => r.record && typeof r.record === 'object');
}
function overseasStatusAt(S, row) {
  if (!row.record.awarded) return 'rejected';
  if (row.record.status === 'used' || row.record.status === 'expired') return row.record.status;
  return pastDeadline(S, row.deadlinePeriod) ? 'expired' : 'awarded';
}
/* The usable overseas award for a destination/level, or null. */
export function overseasAwardFor(S, dest, level) {
  const rows = overseasRows(S)
    .filter(r => r.dest === dest && r.level === level && overseasStatusAt(S, r) === 'awarded')
    .sort((a, b) => (b.record.awardedPeriod || 0) - (a.record.awardedPeriod || 0));
  return rows.length ? { ...rows[0].record, key: rows[0].key, dest, level, deadlinePeriod: rows[0].deadlinePeriod } : null;
}
/* Latest overseas record for a destination/level in any state, for the
   desk line: held with its deadline, used, or expired. */
export function overseasAwardDesk(S, dest, level) {
  const rows = overseasRows(S).filter(r => r.dest === dest && r.level === level)
    .sort((a, b) => (Number(b.record.awardedPeriod) || Number(b.record.year) * 12 || 0)
      - (Number(a.record.awardedPeriod) || Number(a.record.year) * 12 || 0));
  if (!rows.length) return null;
  const row = rows[0];
  return { status: overseasStatusAt(S, row), deadlinePeriod: row.deadlinePeriod, dest, level };
}
export function markOverseasAwardUsed(S, dest, level) {
  const award = overseasAwardFor(S, dest, level);
  if (!award) return false;
  const record = S.education.studyAwards[award.key];
  record.status = 'used';
  record.usedPeriod = awardPeriod(S);
  return true;
}

/* Write every expiry the clock has crossed, once each, with one plain
   journal line per award. Returns what expired in this call; a second
   call at the same clock writes and journals nothing. */
export function syncScholarshipAwardExpiry(S) {
  const expired = [];
  if (!S?.education) return expired;
  const held = heldNamedAward(S);
  if (held && !held.usable && held.deadlinePeriod != null) {
    const name = held.sch ? scholarshipName(held.sch, Math.floor((held.deadlinePeriod - 1) / 12)) : 'Your scholarship';
    const row = latestNamedRow(S, held.held.schId, ['awarded']);
    if (row) { row.status = 'expired'; row.expiredPeriod = held.deadlinePeriod + 1; row.deadlinePeriod = held.deadlinePeriod; }
    S.education.awardedScholarship = null;
    recordJournal(S, `Your ${name} expired unused: it had to be taken up by ${awardPeriodLabel(held.deadlinePeriod)}. You can apply again.`, 'education');
    expired.push({ kind: 'named', schId: held.held.schId, name, deadlinePeriod: held.deadlinePeriod });
  }
  for (const row of overseasRows(S)) {
    if (!row.record.awarded || row.record.status === 'used' || row.record.status === 'expired') continue;
    if (!pastDeadline(S, row.deadlinePeriod)) continue;
    row.record.status = 'expired';
    row.record.expiredPeriod = row.deadlinePeriod + 1;
    row.record.deadlinePeriod = row.deadlinePeriod;
    const country = COUNTRIES[row.dest]?.name || row.dest;
    recordJournal(S, `Your overseas tuition award for ${LEVEL_LABEL[row.level] || row.level} study in ${country} expired unused: it had to be taken up by ${awardPeriodLabel(row.deadlinePeriod)}. You can apply again.`, 'education');
    expired.push({ kind: 'overseas', dest: row.dest, level: row.level, deadlinePeriod: row.deadlinePeriod });
  }
  return expired;
}
