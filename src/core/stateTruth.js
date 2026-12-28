/* Slice B state truth: one record per situation, every reader derives.
   Leaf module (no imports) so schema, engines and views can all read the
   same derivation without a cycle. */

export function livingParent(S, which) {
  const id = which === 'mother' ? S?.relations?.motherId : S?.relations?.fatherId;
  const p = id ? S?.people?.[id] : null;
  return p && p.alive ? p : null;
}
export function livingParents(S) {
  return [livingParent(S, 'mother'), livingParent(S, 'father')].filter(Boolean);
}
/* "your parents" only when both live; one living parent is named by role;
   none living is the family, never the dead. */
export function parentsWording(S, { possessive = false } = {}) {
  const m = livingParent(S, 'mother'), f = livingParent(S, 'father');
  if (m && f) return possessive ? "your parents'" : 'your parents';
  if (m) return possessive ? "your mother's" : 'your mother';
  if (f) return possessive ? "your father's" : 'your father';
  return possessive ? "the family's" : 'the family';
}
export function bothParentsAlive(S) {
  return !!(livingParent(S, 'mother') && livingParent(S, 'father'));
}
/* Subject + verb agreeing with whoever is actually alive: "your parents
   cover", "your mother covers", "the family covers" — never "your mother
   cover" or "the family give". */
export function parentsSubjectVerb(S, plural, singular) {
  return `${parentsWording(S)} ${bothParentsAlive(S) ? plural : singular}`;
}

/* Weak18-A: a family introduction is a prospective match at the meeting,
   not forever. Once the two have actually been seeing each other — the
   conversion stamp courtshipLife writes, or, on an older save, six months
   together with real affection on the record — they are partners, and
   every label reader derives that from this one place. */
export function prospectiveMatchConverted(S, person) {
  if (!person || person.metChannel !== 'family_intro') return false;
  if (Number.isFinite(person.partnerConvertedAt)) return true;
  const startedAt = person.courtship?.startedAt;
  if (!Number.isFinite(startedAt) || !S) return false;
  const months = (S.year * 12 + (S.month || 1)) - startedAt;
  return months >= 6 && (person.rel?.affection ?? 0) >= 60;
}
/* Weak18-A: a partner's father is a father-in-law only once the marriage
   exists. Before the wedding he is that person's father, however the old
   record labelled him; after a divorce he is a former in-law, not a
   current one. One derivation for the People cards, the family tree and
   the event cast. */
export function inLawLabelFor(S, person) {
  if (!person) return 'family';
  const raw = String(person.relationLabel || '').trim();
  const poss = /^(.+)'s (Father|Mother)$/.exec(raw);
  const kinWord = /mother/i.test(raw) ? 'Mother' : 'Father';
  const spouses = (S?.relations?.spouseIds || []).map(id => S?.people?.[id]).filter(x => x && x.alive);
  const marriedChild = spouses.find(sp => sp.waliId === person.id || (poss && sp.firstName === poss[1]));
  if (marriedChild) return `${kinWord}-in-law`;
  const child = [S?.relations?.partnerId, ...(S?.relations?.spouseIds || [])]
    .map(id => S?.people?.[id]).find(x => x && (x.waliId === person.id || (poss && x.firstName === poss[1])));
  if (child) return `${child.firstName}'s ${kinWord.toLowerCase()}`;
  if (poss) return `${poss[1]}'s ${poss[2].toLowerCase()}`;
  return raw || 'family';
}

/* Partner label from status only: wife/husband after marriage, never before. */
export function partnerLabelFor(S, person) {
  if (!person) return 'partner';
  const spouseIds = S?.relations?.spouseIds || [];
  if (spouseIds.includes(person.id)) return person.gender === 'f' ? 'wife' : 'husband';
  const eng = S?.marriage?.engagement;
  const couple = (S?.marriage?.couples || []).find(c => c?.partners?.includes(person.id) || c?.partnerId === person.id || c?.spouseId === person.id);
  if ((eng && eng.partnerId === person.id) || couple?.stage === 'engaged') {
    return person.gender === 'f' ? 'fiancée' : 'fiancé';
  }
  if (S?.relations?.partnerId === person.id || person.role === 'partner') {
    /* A family introduction is a prospective match until an engagement is
       agreed; calling him her boyfriend (or her his girlfriend) invents a
       dating relationship the salonat path never had. */
    if (person.metChannel === 'family_intro' && !prospectiveMatchConverted(S, person)) return 'prospective match';
    return person.gender === 'f' ? 'girlfriend' : 'boyfriend';
  }
  return 'partner';
}
export function yourPartnerLabel(S, person) { return `your ${partnerLabelFor(S, person)}`; }

/* School stage: age + enrolment record, one label everywhere. A stale
   stage field never outranks the child's age. */
export function schoolStageTruth(S) {
  const age = S?.player?.age ?? 0;
  const edu = S?.education || {};
  /* Six-lives D: age wins over a stale stage. A two-year-old carrying a
     completed/university stage from another life read as finished
     primary school; nobody under six has finished any school. */
  if (age < 6) return { stage: 'early', label: 'Not at school yet', inSchool: false };
  if (edu.university || edu.stage === 'university') return { stage: 'university', label: 'At university', inSchool: false };
  if ((edu.degrees || []).length || edu.stage === 'completed') return { stage: 'completed', label: 'Studies completed', inSchool: false };
  if (age <= 11) return { stage: 'primary', label: 'Primary school', inSchool: true };
  if (age <= 14) return { stage: 'middle', label: 'Middle school', inSchool: true };
  if (age <= 17) return { stage: 'high', label: 'Secondary school', inSchool: true };
  if (edu.stage === 'graduated_high' || edu.examScore != null) return { stage: 'graduated_high', label: 'Finished school', inSchool: false };
  return { stage: 'past_school', label: 'School years over', inSchool: false };
}
export function childSchoolStage(age) {
  if (age < 6) return null;
  if (age <= 11) return { stage: 'primary', label: 'primary school' };
  if (age <= 14) return { stage: 'middle', label: 'middle school' };
  if (age <= 17) return { stage: 'high', label: 'secondary school' };
  return null;
}

/* One entry per language, highest level wins. English (Basic) +
   English (Fluent) + English (C1) is one English, at its best level. */
/* Weak24-A: CEFR words rank too, in or out of brackets — "Dutch B1"
   from an exam must beat "Dutch (Basic)" and never downgrade a held
   "Dutch B2". */
const LEVEL_RANK = { basic: 1, elementary: 1, a1: 1, intermediate: 2, a2: 2, b1: 3, advanced: 4, b2: 4, c1: 5, fluent: 6, native: 7, c2: 7 };
export function languageLevelRank(entry) {
  const s = String(entry || '');
  const m = s.match(/\(([^)]+)\)/) || s.match(/\b(a1|a2|b1|b2|c1|c2|basic|elementary|intermediate|advanced|fluent|native)\b/i);
  return LEVEL_RANK[String(m?.[1] || '').trim().toLowerCase()] || 2;
}
export function languageBase(entry) {
  /* Weak24-A: "Dutch B1" and "Dutch (Basic)" are one language; the
     trailing level word is not part of its name. */
  return String(entry || '')
    .replace(/\s*\([^)]*\)\s*$/, '')
    .replace(/\s+(a1|a2|b1|b2|c1|c2|basic|elementary|intermediate|advanced|fluent|native)\s*$/i, '')
    .trim().toLowerCase();
}
export function normalizeLanguages(list) {
  const best = new Map();
  for (const entry of (list || [])) {
    if (!entry) continue;
    const base = languageBase(entry);
    const prev = best.get(base);
    if (!prev || languageLevelRank(entry) > languageLevelRank(prev)) best.set(base, entry);
  }
  return [...best.values()];
}
export function addLanguage(list, entry) {
  return normalizeLanguages([...(list || []), entry]);
}

/* Conditions: one record per condition id. Duplicate rows merge keeping
   the most-treated state; managed and treatmentStatus never disagree. */
export function conditionTreated(c) {
  if (!c || c.treatmentStatus === 'partial') return false;
  return !!(c.managed || c.treatmentStatus === 'treated' || c.treatmentStatus === 'managed');
}
export function normalizeConditions(S) {
  const med = S?.medical;
  if (!med || !Array.isArray(med.conditions)) return [];
  const byId = new Map();
  for (const c of med.conditions) {
    if (!c) continue;
    const key = c.id || c.label;
    const prev = byId.get(key);
    if (!prev) { byId.set(key, c); continue; }
    const keep = conditionTreated(c) && !conditionTreated(prev) ? c : prev;
    const other = keep === c ? prev : c;
    keep.sinceYear = Math.min(keep.sinceYear ?? 9999, other.sinceYear ?? 9999);
    if (keep.sinceYear === 9999) keep.sinceYear = other.sinceYear ?? keep.sinceYear;
    byId.set(key, keep);
  }
  med.conditions = [...byId.values()].filter(c => !(c.id === 'fracture' && (S?.year || 0) - (c.sinceYear || S?.year || 0) >= 1));
  for (const c of med.conditions) {
    /* A prescription-managed condition keeps no treatmentStatus stamp:
       the prescription record owns that state, and its lapse must be
       able to un-manage the condition (stamping 'managed' here made
       every lapse undo itself on the next turn). */
    if (conditionTreated(c)) { c.managed = true; if (!c.treatmentStatus && !c.managedByPrescriptionId) c.treatmentStatus = 'managed'; }
  }
  return med.conditions;
}
export function activeConditions(S) { return normalizeConditions(S); }
/* Headline health reflects the condition record: managed chronic illness
   costs a little, unmanaged costs more, neither is a death spiral and
   neither reads 100% while it is on the record. */
export function headlineHealth(S) {
  const base = Math.round(S?.player?.vitals?.health ?? 100);
  let cap = 100;
  for (const c of (S?.medical?.conditions || [])) {
    const hit = conditionTreated(c) ? 4 : 12;
    cap -= c.chronic ? hit : Math.round(hit / 2);
  }
  return Math.max(1, Math.min(base, Math.max(40, cap)));
}
export function recordCheckup(S, sector) {
  if (!S?.medical) return;
  S.medical.lastCheckupYear = S.year;
  S.medical.lastCheckupPeriod = S.year * 12 + (S.month || 1);
  if (sector) S.medical.lastCheckupSector = sector;
}
export function checkupGapYears(S) {
  const med = S?.medical || {};
  if (Number.isFinite(med.lastCheckupPeriod)) {
    return Math.max(0, (S.year * 12 + (S.month || 1) - med.lastCheckupPeriod) / 12);
  }
  if (med.lastCheckupYear) return Math.max(0, S.year - med.lastCheckupYear);
  return null;
}

/* Pets age and die by species. Modelled lifespans (design values). */
export const PET_LIFESPAN_YEARS = {
  cat_mau: 15, dog_golden: 12, dog_shepherd: 11, bird_parrot: 45,
  horse_arabian: 28, falcon_saker: 15,
  cat: 15, golden_retriever: 12, german_shepherd: 11, african_grey: 45,
  arabian_horse: 28, falcon: 15, dog: 12, parrot: 40, horse: 28
};
export function petAgeYears(S, pet) {
  if (!pet) return 0;
  const adoptedAge = Number.isFinite(pet.adoptedAgeYears) ? pet.adoptedAgeYears : 1;
  /* Weak14-B: months count. A pet adopted in December used to age a
     full year in January, and die up to a year before its span.
     Old saves carry no adoptedMonth and read as January, as before. */
  const months = Math.max(0,
    ((S?.year ?? pet.adoptedYear ?? 0) - (pet.adoptedYear ?? S?.year ?? 0)) * 12
    + ((S?.month || 1) - (pet.adoptedMonth || 1)));
  return Math.round((adoptedAge + months / 12) * 100) / 100;
}
export function petLifespanYears(pet) {
  return PET_LIFESPAN_YEARS[pet?.specId] || PET_LIFESPAN_YEARS[String(pet?.species || '').toLowerCase()] || 14;
}

/* NPC job sanity: a title needs the years its qualification takes.
   An 18-year-old is a student/trainee/entry worker, never a dentist. */
export const JOB_MIN_AGE = {
  Dentist: 24, Doctor: 25, Physician: 25, Lawyer: 24, Architect: 24,
  Pharmacist: 23, 'Civil Engineer': 23, Engineer: 23, Physiotherapist: 22,
  'Hospital Consultant': 32, 'Senior Merchant': 35, 'Ministry Advisor': 35,
  'School Director': 35, 'Retired Civil Engineer': 55, Surgeon: 28,
  'Sales Manager': 24, 'Marketing Manager': 24, 'Product Manager': 24,
  'Financial Analyst': 22, 'Data Analyst': 21, 'UX Designer': 21,
  'Software Designer': 21, Accountant: 21, Teacher: 22, Nurse: 21,
  Journalist: 21, Surveyor: 22, Translator: 21, 'Social Worker': 22,
  'Shop Manager': 22, Chef: 20, Electrician: 19, 'Bank Clerk': 18
};
export function jobFitsAge(title, age) {
  const min = JOB_MIN_AGE[title];
  return min == null || age >= min;
}
export function saneJobTitleForAge(title, age, fallbacks = []) {
  if (jobFitsAge(title, age)) return title;
  const fit = fallbacks.find(t => jobFitsAge(t, age));
  if (fit) return fit;
  return age < 21 ? 'Student' : 'Graduate';
}

/* Child action gates: one owner for UI and engine. */
export function childActionGate(S, action) {
  const age = S?.player?.age ?? 0;
  const gates = {
    call: [4, 'Calling on your own starts at age 4.'],
    conversation: [4, 'A proper conversation of your own starts at age 4.'],
    talk_visit: [4, 'Visiting and talking on your own starts at age 4.'],
    visit: [6, 'Visiting on your own starts at age 6.'],
    family_meal: [4, 'Sitting through the family meal as your own choice starts at age 4.'],
    reconcile: [8, 'Making peace yourself starts at age 8.'],
    mentor_child: [14, 'Mentoring a younger child starts at age 14.'],
    gift: [16, 'Buying gifts yourself starts at age 16.'],
    ask_help: [18, 'Asking for adult help starts at age 18.'],
    send_support: [18, 'Sending money support starts at age 18.']
  };
  const g = gates[action];
  if (!g || age >= g[0]) return { ok: true, reason: '' };
  return { ok: false, reason: `${g[1]} You are ${age}.` };
}

const LATER_STAGE_RE = /secondary|high|preparatory|prep\b|institute|college|academy|lyc[eé]e|gymnasium|universit/i;
export function stageSchoolFits(name, stage) {
  const n = String(name || '');
  if (!n) return false;
  const primaryOnly = /primary|elementary/i.test(n) && !LATER_STAGE_RE.test(n);
  if (stage === 'primary') return !LATER_STAGE_RE.test(n) || /primary|elementary/i.test(n);
  if (stage === 'middle') return !primaryOnly
    && (!/\bhigh school\b|secondary|lyc[eé]e|gymnasium/i.test(n) || /middle|preparatory|prep\b/i.test(n));
  if (stage === 'high') return !primaryOnly;
  return true;
}
export function schoolGenderFits(name, gender) {
  const n = String(name || '');
  if (/for girls|girls' school|girls school|for young ladies/i.test(n)) return gender === 'f';
  if (/for boys|boys' school|boys school/i.test(n)) return gender === 'm';
  return true;
}
