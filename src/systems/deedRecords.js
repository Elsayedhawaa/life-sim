/* Deed field records: facts written at the moment the deed happens, so
   anything that remembers the player (callbacks first) reads the record
   instead of inventing a line. No copy, no journal lines here. An empty
   list means the deed never happened in this life and stays silent. */

function career(S) { S.career ??= {}; return S.career; }
function list(obj, key) { if (!Array.isArray(obj[key])) obj[key] = []; return obj[key]; }

export function recordJobStart(S, job) {
  if (!S || !job?.employer) return null;
  const history = list(career(S), 'jobHistory');
  const open = history[history.length - 1];
  if (open && open.endYear == null) {
    if (open.employer === job.employer && open.title === job.title) return open;
    open.endYear = S.year; open.endMonth = S.month; open.endReason = open.endReason || 'left';
  }
  const entry = {
    employer: job.employer, title: job.title || null, track: job.track || null,
    level: job.level != null && Number.isFinite(Number(job.level)) ? Number(job.level) : null,
    startYear: S.year, startMonth: S.month,
    endYear: null, endMonth: null, endReason: null,
  };
  history.push(entry);
  return entry;
}

export function recordJobEnd(S, reason, job = S?.career?.job) {
  if (!S) return null;
  /* No employer, no withheld salary: the record dies with the job. */
  if (S.money) { delete S.money.salaryWithheld; S.money._salaryWithheldNoted = false; }
  const history = list(career(S), 'jobHistory');
  let open = [...history].reverse().find(e => e.endYear == null);
  if (!open && job?.employer) {
    /* A job taken before this record existed still ends as a record;
       its start is the job's own startYear where stored, else unknown. */
    open = {
      employer: job.employer, title: job.title || null, track: job.track || null,
      level: job.level != null && Number.isFinite(Number(job.level)) ? Number(job.level) : null,
      startYear: job.startYear ?? null, startMonth: job.startMonth ?? null,
      endYear: null, endMonth: null, endReason: null,
    };
    history.push(open);
  }
  if (!open) return null;
  open.endYear = S.year; open.endMonth = S.month; open.endReason = reason || 'left';
  return open;
}

/* Slice C: every job end writes endYear. Paths that end a job directly
   (undocumented firing, jail, relocation, repair) may miss recordJobEnd;
   this central repair closes an open entry once the player is plainly
   not employed, at the current month — never an invented earlier date.
   It also covers old saves carrying an open entry. */
export function closeOpenJobHistoryIfUnemployed(S) {
  if (!S?.career || S.career.employed || S.career.job) return null;
  const history = S.career.jobHistory || [];
  const open = [...history].reverse().find(e => e.endYear == null);
  if (!open) return null;
  return recordJobEnd(S, open.endReason || 'ended');
}

export function recordRedundancy(S, { employer, title = null, deliveredBy = null } = {}) {
  if (!S || !employer) return null;
  const entry = { employer, title, year: S.year, month: S.month, deliveredBy };
  list(career(S), 'redundancies').push(entry);
  recordJobEnd(S, 'redundancy', { employer, title });
  return entry;
}

export function recordPromotion(S, { employer, title, previousTitle = null, noticedBy = null } = {}) {
  if (!S || !employer || !title) return null;
  const entry = { employer, title, previousTitle, year: S.year, month: S.month, noticedBy };
  list(career(S), 'promotions').push(entry);
  return entry;
}

export function recordRepaidLoan(S, loan) {
  if (!S || !loan) return null;
  S.money ??= {};
  const repaid = list(S.money, 'repaidLoans');
  const id = loan.id || null;
  if (id && repaid.some(r => r.id === id)) return null;
  const entry = {
    id,
    label: loan.label || loan.name || null,
    lender: loan.lender || loan.creditorName || null,
    creditorPersonId: loan.creditorPersonId || null,
    amount: Number(loan.principal ?? loan.originalAmount ?? loan.amount) || null,
    repaidYear: S.year, repaidMonth: S.month,
  };
  repaid.push(entry);
  return entry;
}

export function recordGraduation(S, { majorId, majorLabel = null, university = null, country = null } = {}) {
  if (!S || !majorId) return null;
  S.education ??= {};
  const records = list(S.education, 'degreeRecords');
  if (records.some(r => r.majorId === majorId)) return null;
  const entry = { majorId, majorLabel, university, country, year: S.year, month: S.month };
  records.push(entry);
  return entry;
}
