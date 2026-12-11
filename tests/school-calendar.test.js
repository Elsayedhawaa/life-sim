// Item 5, first slice: the school year has a shape. The intake month, the terms, and how far the next
// intake is, with no fees in it - fees are a separate slice and would need sourcing rather than a
// plausible figure. The constant is a labelled calendar fact, so the test pins it as one.
import assert from 'node:assert/strict';
const { nextIntake, schoolYearLine, schoolPlaceOpensNow, SCHOOL_INTAKE_MONTH, SCHOOL_TERMS_PER_YEAR } = await import('../src/systems/schoolCalendar.js');

const at = (year, month) => ({ year, month });

/* 1. the intake is September and the year runs three terms */
assert.equal(SCHOOL_INTAKE_MONTH, 9, 'September is the intake month, the school year\'s own start');
assert.equal(SCHOOL_TERMS_PER_YEAR, 3, 'and the year runs three terms');

/* 2. the next intake is counted from the month he is in */
{
  const n = nextIntake(at(2026, 6));
  assert.equal(n.monthName, 'September');
  assert.equal(n.year, 2026);
  assert.equal(n.monthsUntil, 3, 'June to September is three months');
  assert.equal(n.isIntakeNow, false);
}
/* 3. in the intake month itself, the intake is now */
{
  const n = nextIntake(at(2026, 9));
  assert.equal(n.isIntakeNow, true, 'September is the intake month');
  assert.equal(n.monthsUntil, 0);
}
/* 4. after the intake, the next one is the following year */
{
  const n = nextIntake(at(2026, 10));
  assert.equal(n.year, 2027, 'October looks to next September');
  assert.equal(n.monthsUntil, 11);
}

/* 5. the card says the shape, the date and what it means for joining */
{
  const line = schoolYearLine(at(2026, 6));
  assert.match(line, /starts in September and runs 3 terms/, line);
  assert.match(line, /The next intake is September 2026, 3 months away/, line);
  assert.match(line, /joins at the intake, not mid-term/, line);
  assert.match(schoolYearLine(at(2026, 9)), /This is the intake month, so a place can start now/, 'and in the intake month it says so');
}

/* 6. a place opens at the intake and in the two months of arranging it, and not through the terms */
{
  assert.equal(schoolPlaceOpensNow(at(2026, 9)), true, 'the intake month');
  assert.equal(schoolPlaceOpensNow(at(2026, 8)), true, 'the month before');
  assert.equal(schoolPlaceOpensNow(at(2026, 7)), true, 'two months before, when the place is arranged');
  assert.equal(schoolPlaceOpensNow(at(2026, 11)), false, 'mid-term is not a joining month');
  assert.equal(schoolPlaceOpensNow(at(2026, 3)), false, 'nor is the spring term');
}
console.log('school-calendar ok');
