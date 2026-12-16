/* THE TEACHER IS A PERSON ON THE FILE, AND THE REVIEW IS WRITTEN FROM THE FILE.
   Before this, a teacher existed only as a world-roster entity with a name and a
   temperament, and nothing ever reviewed the pupil: no grades read back, no
   attendance, no behaviour, no memory of last year. A school year ended and the
   file said nothing about it.

   ONE RECORD: S.education.teacher is the canonical teacher for the school and
   stage the pupil is in now; S.education.teacherHistory keeps the teachers he
   has left (a school move, a stage change, graduation), and
   S.education.schoolReviews keeps every yearly review in order. The world
   roster mirrors the current teacher for the cast card; it does not own a
   second name. A legacy save whose roster already named a teacher keeps that
   exact person: the record adopts the roster entity rather than generating a
   stranger over the top of it. A save with neither gets the same deterministic
   person the roster used to generate for that school and stage, so the name is
   stable across loads and never re-rolled on a render.

   WHAT A REVIEW READS (nothing invented at review time):
   - grades: education.academicSkill as the yearly tick left it, and the change
     against the previous review on the file;
   - attendance and behaviour: the year's own journal (detention, a scolding,
     praise, homework not done, telling a teacher about a bully), the study
     effort on record, and any medical condition on record. The percentages are
     a game model built from those recorded facts, written once into the review
     and never recomputed, so a later year cannot rewrite an earlier one;
   - history: the previous review (who wrote it, at which school, what it
     marked, what it was worried about) and whether this teacher wrote it;
   - the teacher's own traits: a demanding teacher's praise is harder to earn
     and says so; a warm or patient one names improvement sooner. The grade
     itself is never moved by temperament - only the words around it. */
import { pickFirstName, pickFamilyName } from '../data/names.js';

export const SCHOOL_STAGES = ['primary', 'middle', 'high'];
/* 'preparatory' is not a stage the engine sets, but older saves and fixtures can
   carry it; a pupil in it still has a teacher, he just gets no yearly review
   until the stage is one the engine recognises. */
const TEACHER_STAGES = [...SCHOOL_STAGES, 'preparatory'];

const TEMPERAMENTS = ['strict but fair', 'warm', 'demanding', 'patient'];
const TRAITS_BY_TEMPERAMENT = {
  'strict but fair': { strictness: 78, warmth: 55 },
  warm: { strictness: 45, warmth: 85 },
  demanding: { strictness: 88, warmth: 40 },
  patient: { strictness: 50, warmth: 75 },
};

/* Same deterministic hash the roster used for generated people, so a teacher
   generated here is the person the roster would have generated. */
function hash01(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 100000) / 100000;
}

export function teacherIdFor(schoolId, stage) {
  return `person:teacher:${schoolId}:${stage}`;
}

function inSchoolNow(S) {
  const edu = S?.education;
  const age = S.player?.age ?? 99;
  /* Age 18 in the high stage is the final school year, before the exam tick
     graduates him: the teacher is still his until that review is signed. */
  return !!(edu?.schoolId && TEACHER_STAGES.includes(edu.stage) && (age < 18 || (age === 18 && edu.stage === 'high')));
}

function ensureArrays(edu) {
  if (!Array.isArray(edu.teacherHistory)) edu.teacherHistory = [];
  if (!Array.isArray(edu.schoolReviews)) edu.schoolReviews = [];
}

function archiveTeacher(S, teacher, reason) {
  const edu = S.education;
  ensureArrays(edu);
  if (!teacher || edu.teacherHistory.some(t => t.id === teacher.id && t.endedYear === S.year)) return;
  edu.teacherHistory.push({ ...teacher, endedYear: S.year, endedReason: reason });
  edu.teacherHistory = edu.teacherHistory.slice(-12);
}

function newTeacherRecord(S, schoolId, stage) {
  const edu = S.education;
  const id = teacherIdFor(schoolId, stage);
  /* Adopt the roster's person when a legacy save already has one for this
     school and stage: that name is already in the player's world. */
  const roster = S.world?.entities?.[id];
  if (roster?.name) {
    const temperament = TEMPERAMENTS.includes(roster.temperament) ? roster.temperament : 'patient';
    return {
      id, name: roster.name, gender: roster.gender || null,
      bornYear: roster.bornYear ?? null, temperament,
      traits: { ...TRAITS_BY_TEMPERAMENT[temperament] },
      schoolId, schoolName: edu.schoolName || null, stage,
      sinceYear: S.year, sinceAge: S.player?.age ?? null, generated: true,
    };
  }
  const gender = hash01(id + ':g') < 0.5 ? 'f' : 'm';
  const rng = salt => () => hash01(id + ':' + salt);
  const temperament = TEMPERAMENTS[Math.floor(hash01(id + ':t') * TEMPERAMENTS.length)];
  return {
    id,
    name: (() => { const f = pickFirstName(S.country, gender, rng('f')); let l = pickFamilyName(S.country, rng('l')); if (l === f) l = pickFamilyName(S.country, rng('l2'), [f]); return `${f} ${l}`; })(),
    gender,
    bornYear: S.year - 25 - Math.floor(hash01(id + ':a') * 30),
    temperament,
    traits: { ...TRAITS_BY_TEMPERAMENT[temperament] },
    schoolId, schoolName: edu.schoolName || null, stage,
    sinceYear: S.year, sinceAge: S.player?.age ?? null, generated: true,
  };
}

/* The current teacher, creating or replacing the record when the school or
   stage on file no longer matches it. This is the one place a move, a stage
   change or graduation changes the teacher, so no caller can forget: whoever
   changed schoolId/stage, the next reader (tick, roster sync, Education tab)
   archives the old teacher and names the new one. Returns null when the pupil
   is not in school - no placeholder teacher is ever invented. */
export function ensureTeacherRecord(S) {
  const edu = S?.education;
  if (!edu) return null;
  ensureArrays(edu);
  if (!inSchoolNow(S)) {
    if (edu.teacher) {
      archiveTeacher(S, edu.teacher, SCHOOL_STAGES.includes(edu.stage) ? 'left school' : 'graduated');
      edu.teacher = null;
    }
    return null;
  }
  const stage = edu.stage;
  const current = edu.teacher;
  if (current && current.schoolId === edu.schoolId && current.stage === stage && current.name) {
    if (!current.traits) current.traits = { ...(TRAITS_BY_TEMPERAMENT[current.temperament] || TRAITS_BY_TEMPERAMENT.patient) };
    if (edu.schoolName && current.schoolName !== edu.schoolName) current.schoolName = edu.schoolName;
    return current;
  }
  if (current) {
    /* A stage change often moves school with it (primary school to the
       secondary down the road); it is still the stage that ended this
       teacher's time, not a move the family chose. */
    archiveTeacher(S, current, current.stage !== stage ? 'stage change' : 'school move');
  }
  edu.teacher = newTeacherRecord(S, edu.schoolId, stage);
  return edu.teacher;
}

/* Graduation ends the record explicitly, after the final review is written. */
export function closeTeacherRecord(S, reason = 'graduated') {
  const edu = S?.education;
  if (!edu?.teacher) return null;
  ensureArrays(edu);
  archiveTeacher(S, edu.teacher, reason);
  const closed = edu.teacher;
  edu.teacher = null;
  return closed;
}

export function latestSchoolReview(S) {
  const list = S?.education?.schoolReviews;
  return Array.isArray(list) && list.length ? list[list.length - 1] : null;
}

/* The year's recorded conduct, read off the journal entries since the last
   review. Each pattern is a thing the game already wrote down when it
   happened; the review counts them, it does not invent new incidents. */
const CONDUCT_PATTERNS = [
  { key: 'detention', label: 'detention', re: /detention/i, behaviour: -12, attendance: -2 },
  { key: 'scolded', label: 'a scolding in class', re: /scolding|scolded/i, behaviour: -8, attendance: 0 },
  { key: 'cheating', label: 'copying in an exam', re: /copied|cheat/i, behaviour: -10, attendance: 0 },
  { key: 'homework', label: 'homework not done', re: /homework is not done|homework was not done|did half the homework/i, behaviour: -5, attendance: 0 },
  { key: 'lost-books', label: 'lost school books', re: /lost (the )?books|books are gone/i, behaviour: -3, attendance: 0 },
  { key: 'praise', label: 'work praised in class', re: /praised your work|holds up your work/i, behaviour: 8, attendance: 0 },
  { key: 'told-teacher', label: 'telling a teacher about a bully', re: /told a teacher about the bully/i, behaviour: 4, attendance: 0 },
  { key: 'apologised', label: 'an apology after a scolding', re: /apologised to the teacher/i, behaviour: 3, attendance: 0 },
  { key: 'absent', label: 'days missed', re: /skipped school|truant|absent from school/i, behaviour: -6, attendance: -6 },
];

function conductForYear(S, sinceYear) {
  const found = [];
  for (const entry of S.journal || []) {
    if (!entry || entry.category !== 'school') continue;
    if (sinceYear != null && !(entry.year > sinceYear && entry.year < S.year)) continue;
    /* A first review (a legacy save mid-school) reads the last school year
       only; older incidents were never reviewed and are not piled into one. */
    if (sinceYear == null && entry.year !== S.year - 1) continue;
    for (const p of CONDUCT_PATTERNS) {
      if (p.re.test(entry.text || '') && !found.some(f => f.key === p.key && f.year === entry.year)) {
        found.push({ key: p.key, label: p.label, year: entry.year, behaviour: p.behaviour, attendance: p.attendance });
      }
    }
  }
  return found;
}

function gradeBand(grade) {
  if (grade >= 85) return 'excellent';
  if (grade >= 70) return 'strong';
  if (grade >= 55) return 'steady';
  if (grade >= 40) return 'below where it should be';
  return 'struggling';
}

function behaviourLabel(score) {
  if (score >= 88) return 'settled and cooperative';
  if (score >= 72) return 'no trouble worth naming';
  if (score >= 55) return 'patchy';
  if (score >= 38) return 'a concern';
  return 'serious trouble';
}

const clampPct = n => Math.max(5, Math.min(100, Math.round(n)));

/* Write this year's review, once. `teacher` is the teacher of the year being
   reviewed, captured before any stage transition in the same tick, so the
   primary teacher signs the last primary year even though the pupil moves up
   that September. Returns the review, or null when there is nothing honest to
   write (not in school, no teacher, already reviewed this year). */
export function writeSchoolReview(S, teacher, snapshot = {}) {
  const edu = S?.education;
  if (!edu || !teacher?.name) return null;
  /* Effort and tutoring are the year's, captured by the tick before tutoring
     expires and fees settle; a review must not read next year's routine. */
  const effort = snapshot.effort || edu.studyEffort || 'normal';
  const privateTutoring = snapshot.privateTutoring != null ? !!snapshot.privateTutoring : !!edu.privateTutoring;
  ensureArrays(edu);
  if (edu.schoolReviews.some(r => r.year === S.year)) return null;

  const prev = latestSchoolReview(S);
  const grade = clampPct(Number(edu.academicSkill) || 0);
  const conduct = conductForYear(S, prev ? prev.year - 1 : null);

  /* Attendance: the recorded year, not a dice roll. Effort, illness on the
     medical record, stress at the top of the scale and recorded absences are
     the inputs; the figure is stored on the review and never recomputed. */
  let attendance = 97;
  if (effort === 'coasting') attendance -= 6;
  else if (effort === 'hard') attendance += 1;
  const conditions = (S.medical?.conditions || []).filter(c => c && (c.deathRiskPerYear > 0 || /severe|serious|major/i.test(String(c.severity || ''))));
  attendance -= Math.min(8, conditions.length * 4);
  if ((S.player?.vitals?.stress ?? 0) >= 75) attendance -= 3;
  attendance += conduct.reduce((n, c) => n + c.attendance, 0);
  attendance = Math.max(55, Math.min(99, Math.round(attendance)));

  let behaviour = 80 + conduct.reduce((n, c) => n + c.behaviour, 0);
  if (effort === 'hard') behaviour += 4;
  else if (effort === 'coasting') behaviour -= 6;
  behaviour = clampPct(behaviour);

  const traits = teacher.traits || TRAITS_BY_TEMPERAMENT[teacher.temperament] || TRAITS_BY_TEMPERAMENT.patient;
  const delta = prev ? grade - prev.grade : null;
  const sameTeacher = !!(prev && prev.teacherId === teacher.id);
  const yearsWithTeacher = edu.schoolReviews.filter(r => r.teacherId === teacher.id).length;

  const concern = grade < 55 ? 'grades' : attendance < 90 ? 'attendance' : behaviour < 72 ? 'behaviour' : null;

  const lines = [];
  /* Memory first: who marked him last, and what they marked. */
  if (prev && sameTeacher) {
    lines.push(`Last year I marked you at ${prev.grade}/100; this year it is ${grade}/100${delta > 0 ? `, up ${delta}` : delta < 0 ? `, down ${-delta}` : ', no move either way'}.`);
  } else if (prev) {
    lines.push(`Your file came to me from ${prev.schoolName || 'your last school'}, where ${prev.teacherName} marked you at ${prev.grade}/100 in ${prev.year}; this year I mark you at ${grade}/100.`);
  } else {
    lines.push(`First review on your file at ${teacher.schoolName || edu.schoolName || 'this school'}: ${grade}/100, ${gradeBand(grade)}.`);
  }
  /* The teacher's own standard, read from their traits. */
  if (traits.strictness >= 75 && grade < 80) {
    lines.push(teacher.temperament === 'demanding'
      ? 'That is not the standard I set in my classroom, and you know it.'
      : 'Fair is fair: the work is honest, but it is not yet at the standard I expect.');
  } else if (traits.warmth >= 75 && delta != null && delta >= 3) {
    lines.push('I have watched that improvement happen, and it is real.');
  } else if (grade >= 85) {
    lines.push('Work at this level needs no dressing up from me.');
  }
  if (attendance < 90) lines.push(`Attendance is ${attendance}% and it shows in the gaps. Being here is the first part of the work.`);
  else if (attendance >= 97) lines.push(`Attendance ${attendance}%: you were here, and it counts.`);
  const trouble = conduct.filter(c => c.behaviour < 0);
  const credit = conduct.filter(c => c.behaviour > 0);
  if (trouble.length) lines.push(`On the record this year: ${trouble.map(c => c.label).join(', ')}. Behaviour ${behaviour}/100, ${behaviourLabel(behaviour)}.`);
  else if (credit.length) lines.push(`On the record this year: ${credit.map(c => c.label).join(', ')}. Behaviour ${behaviour}/100, ${behaviourLabel(behaviour)}.`);
  else if (behaviour < 72) lines.push(`Behaviour ${behaviour}/100, ${behaviourLabel(behaviour)}: nothing written down, but the effort is not there either.`);
  /* Last year's worry, answered. */
  if (prev?.concern === 'grades') lines.push(grade >= 55 ? 'The worry last year was the marks; that worry is smaller now.' : 'The worry last year was the marks, and it is still the worry.');
  else if (prev?.concern === 'attendance') lines.push(attendance >= 90 ? 'Attendance was the worry last year; this year you were here.' : 'Attendance was the worry last year, and it still is.');
  else if (prev?.concern === 'behaviour') lines.push(behaviour >= 72 ? 'Behaviour was the worry last year; this year it settled.' : 'Behaviour was the worry last year, and it has not settled.');
  /* Effort and tutoring, as recorded. */
  if (effort === 'hard') lines.push(privateTutoring ? 'Hard study, with tutoring paid for, and the marks carry both.' : 'The hard routine is yours and it is working.');
  else if (effort === 'coasting') lines.push('You are coasting, and a coasting year is a year given away.');
  else if (privateTutoring) lines.push('Tutoring is paid for this year; the marks should show it.');
  /* One next step, aimed at the weakest recorded thing. */
  lines.push(concern === 'grades'
    ? 'Next year: the marks come first, before anything else.'
    : concern === 'attendance'
      ? 'Next year: be in the room, every week, and the rest follows.'
      : concern === 'behaviour'
        ? 'Next year: keep your name off the record and the work will speak.'
        : yearsWithTeacher >= 2
          ? 'Keep doing what you are doing; I will be watching for the same again.'
          : 'Keep this standard and next year takes care of itself.');

  const review = {
    year: S.year,
    age: S.player?.age ?? null,
    schoolId: teacher.schoolId,
    schoolName: teacher.schoolName || edu.schoolName || null,
    stage: teacher.stage,
    teacherId: teacher.id,
    teacherName: teacher.name,
    /* Which of this teacher's reviews this is, counted from the reviews
       already on the file. The journal line keys on it in words: a year
       typed into the sentence is stripped as digits by the repeat cap, so
       six primary years with one teacher read as one line repeated. */
    yearWithTeacher: yearsWithTeacher + 1,
    temperament: teacher.temperament,
    grade,
    gradeBand: gradeBand(grade),
    previousGrade: prev ? prev.grade : null,
    attendancePct: attendance,
    behaviourScore: behaviour,
    behaviourLabel: behaviourLabel(behaviour),
    conduct: conduct.map(c => c.label),
    effort,
    privateTutoring,
    concern,
    comment: lines.join(' '),
  };
  edu.schoolReviews.push(review);
  edu.schoolReviews = edu.schoolReviews.slice(-15);
  return review;
}

const ORDINAL_WORDS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth'];

/* The one journal line a review leaves. It keys on the person and which of
   their reviews this is, in words from the record, so each school year is a
   new record rather than the same sentence again. No "(school year YYYY)"
   tail: the journal entry and the review both already carry the year. */
export function schoolReviewJournalLine(review) {
  const ordinal = ORDINAL_WORDS[(review.yearWithTeacher || 1) - 1] || 'next';
  return `The ${ordinal} school review from ${review.teacherName} at ${review.schoolName}: ${review.grade}/100, attendance ${review.attendancePct}%, behaviour ${review.behaviourLabel}.`;
}
