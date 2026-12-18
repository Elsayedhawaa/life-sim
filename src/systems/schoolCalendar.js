/* THE SCHOOL YEAR HAS A SHAPE (Muse's agenda item 5, relayed 11 Dec 2026).
   Enrolment in this game carried a course length and an elapsed-months counter and nothing else: no
   intake month, no terms, so a parent could not plan a year around a child's schooling because the
   schooling had no year to plan around. This gives the calendar its shape first, with no fees in it
   - fees are a separate slice and a harder one, because a school fee is a number that would have to
   be sourced rather than invented.

   THE INTAKE MONTH IS SEPTEMBER, and it is a labelled calendar fact rather than a modelled figure:
   the school year starts in September in every country this game models (Egypt, the UK, and the
   European and North American systems the education data covers). If a country's own school year is
   ever sourced differently, this constant is the one place to change and every reader follows. */
export const SCHOOL_INTAKE_MONTH = 9;
export const SCHOOL_TERMS_PER_YEAR = 3;

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* The next intake on or after the month the player is in. In the intake month itself the answer is
   this month, because that is when a child joins. */
export function nextIntake(S) {
  const year = Number(S && S.year) || 0;
  const month = Number(S && S.month) || 1;
  const thisYear = year * 12 + SCHOOL_INTAKE_MONTH;
  const now = year * 12 + month;
  const at = now <= thisYear ? thisYear : thisYear + 12;
  const monthsUntil = at - now;
  const atYear = Math.floor((at - 1) / 12);
  return {
    month: SCHOOL_INTAKE_MONTH,
    monthName: MONTH_NAMES[SCHOOL_INTAKE_MONTH - 1],
    year: atYear,
    monthsUntil,
    isIntakeNow: monthsUntil === 0,
  };
}

/* The sentence the education card prints: the shape of the year, the next intake, and what that
   means for joining. */
export function schoolYearLine(S) {
  /* A baby is not joining at the next intake: before age 5 the line names
     the September he actually starts, at age 6, not an intake months away
     while he is still under one. */
  const age = S?.player && Number.isFinite(Number(S.player.age)) ? Number(S.player.age) : null;
  if (age !== null && age < 5) {
    const startYear = (Number(S?.player?.birthYear) || Number(S?.year) || 0) + 6;
    return `School starts at age 6, in September ${startYear}, and runs ${SCHOOL_TERMS_PER_YEAR} terms a year. There is nothing to choose yet.`;
  }
  const n = nextIntake(S);
  const when = n.isIntakeNow
    ? `This is the intake month, so a place can start now.`
    : `The next intake is ${n.monthName} ${n.year}, ${n.monthsUntil} month${n.monthsUntil === 1 ? '' : 's'} away; a child joins at the intake, not mid-term.`;
  return `School starts in ${MONTH_NAMES[SCHOOL_INTAKE_MONTH - 1]} and runs ${SCHOOL_TERMS_PER_YEAR} terms. ${when}`;
}

/* Whether a school place can start this month: true in the intake month and in the two months before
   it, when a place is arranged for the year ahead, and false through the terms themselves. */
export function schoolPlaceOpensNow(S) {
  const n = nextIntake(S);
  return n.monthsUntil === 0 || n.monthsUntil === 1 || n.monthsUntil === 2;
}
