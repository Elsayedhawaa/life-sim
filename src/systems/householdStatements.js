/* ============================================================================
   v676o - THE HOUSEHOLD STATEMENT STORE.
   Each month the household settles, the statement the slip prints is kept as plain data on S.money.householdStatements,
   oldest first, 24 at most. Honest from the push that adds it: nothing is rebuilt for months that closed before it, and a
   month the store did not see is simply not held. The record is the printed figures (computeMonthlyStatement already
   converted them), never the raw lastMonthSummary values.

   THE APPEND CANNOT STOP A MONTH CLOSING. recordHouseholdStatement catches everything, counts the failure on
   S.money.householdStatementFailures and returns false; the settlement, lastMonthSummary and every later step of the turn
   have already run or run regardless. A history entry failing costs a history entry, never a month of play.
   ============================================================================ */
import { isHeldStatement, repairHouseholdStatements } from '../core/schema.js';
import { computeMonthlyStatement } from '../ui/documents.js';

export const HELD_STATEMENT_CAP = 24;

/* the readable statements, oldest first; a missing array or a malformed entry is skipped, never thrown on */
export function heldStatements(S) {
  const list = S && S.money && Array.isArray(S.money.householdStatements) ? S.money.householdStatements : [];
  return list.filter(isHeldStatement);
}

export function findHeldStatement(S, month, year) {
  return heldStatements(S).find(x => x.month === month && x.year === year) || null;
}

/* Keep this month's statement. `build` is a seam for the test that forces a failure; the game never passes it. */
export function recordHouseholdStatement(S, build = computeMonthlyStatement) {
  try {
    repairHouseholdStatements(S);
    const st = JSON.parse(JSON.stringify(build(S))); /* a copy that is plain data and shares nothing with the live state */
    if (!isHeldStatement(st)) throw new Error('the statement is not in a storable shape');
    const kept = heldStatements(S).filter(x => !(x.month === st.month && x.year === st.year)); /* a month is held once */
    kept.push(st);
    const next = kept.slice(-HELD_STATEMENT_CAP); /* oldest dropped */
    S.money.householdStatements = next;
    return true;
  } catch (_) {
    try { S.money.householdStatementFailures = (Number(S.money.householdStatementFailures) || 0) + 1; } catch (__) {}
    return false;
  }
}

/* What the screen says about the months it holds, so an empty or short list never looks like a bug. */
export function describeHeldMonths(S) {
  const list = heldStatements(S).slice().sort((a, b) => (a.year - b.year) || (a.month - b.month));
  /* v676bj - THE EMPTY STATE NAMED A STATEMENT THAT WAS NOT THERE. On his May save the Finance tab read "No past months are held
     yet. Each month is kept as it closes, so the first will appear after the next one." directly above a full MONTHLY HOUSEHOLD
     STATEMENT for 5/1998: the line describes the held past, the slip under it is the live month, and read together they said the
     page had no statement on it. It now says which statement the reader is looking at. */
  if (!list.length) return "No past months are held yet. The statement below is this month's, built as it closes; each closed month is then kept, so the first held one appears after the next month ends.";
  const label = (x) => `${x.month}/${x.year}`;
  const idx = (x) => x.year * 12 + x.month;
  const contiguous = list.every((x, i) => i === 0 || idx(x) === idx(list[i - 1]) + 1);
  const count = `${list.length} month${list.length === 1 ? '' : 's'}`;
  if (list.length === 1) return `Held: ${label(list[0])} (${count}). Earlier months were closed before statements were kept.`;
  return contiguous
    ? `Held: ${label(list[0])} to ${label(list[list.length - 1])} (${count}). Earlier months were closed before statements were kept.`
    : `Held: ${list.map(label).join(', ')} (${count}). Earlier months were closed before statements were kept.`;
}
