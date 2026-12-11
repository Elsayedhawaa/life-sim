/* ============================================================================
   HEALTH COVER IS A RECORD, NOT A FLAG.
   One record per cover held: { id, source, country, startPeriod,
   expiryPeriod, scope, status, renewals, lapsedPeriod, backfilled }.
     source  'bought' (a private policy you pay for), 'work' (your employer
             must insure you), or 'public' (the public system, reached the
             same way it always was: through a job in an NHS/public
             country — eligibility is unchanged, only the record is new).
     country the country the cover is for. Cover for another country does
             not pay here, however the old flag was set.
     startPeriod / expiryPeriod  months as year*12+month; expiryPeriod is
             the first month the cover no longer covers (the prescription
             convention). A term is 12 months.
     scope   'private' (bought: treatment to about a quarter) or 'standard'
             (work/public: about 45% off) — the depths pricing always used.
     status  'active' | 'lapsed' | 'cancelled'. The flip to lapsed happens
             once, in syncHealthCoverRecords, and only that flip journals.
             The lapse and renewal lines go through the capped journal
             (three sayings per source and country): a life of job churn
             or yearly renewals must not print the same sentence forever —
             the desk always shows the current cover either way.
   Renewal: a bought policy still held in its own country renews for
   another 12 months at expiry (renewals counted, one journal line);
   held from another country it lapses at expiry instead of silently
   paying abroad. Work/public cover renews while the job that carries it
   is still held in that country, and lapses once when that job ends or
   the country changes. The three old flags are mirrors derived from the
   records on every sync — S.insurance.health (a bought policy is held),
   S.insurance.employerHealth (work/public cover pays here),
   S.medical.healthInsurance (some cover pays here, now) — never the
   other way round once a record exists.
   Older saves hold only the flags. They backfill from what the save
   itself says: a bought flag becomes a policy for the country the save
   is in (the only country it names), starting now; an employer flag
   becomes a record only if the saved job and country actually carry
   cover under the contract rules. A lone S.medical.healthInsurance with
   no source flag invents nothing and is re-derived away.
   ========================================================================== */
import { nextId, recordJournalCapped } from '../core/schema.js';
import { getCountry } from '../data/countries.js';
import { contractRuleFor } from '../data/economy.js';

export const coverPeriodOf = (S) => S.year * 12 + S.month;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function coverPeriodLabel(period) {
  const p = Number(period);
  if (!Number.isFinite(p) || p <= 0) return '';
  const year = Math.floor((p - 1) / 12);
  return `${MONTHS[p - year * 12 - 1] || ''} ${year}`.trim();
}
export const coverCountryName = (id) => { try { return getCountry(id).name; } catch { return String(id || ''); } };
/* "Egypt, covers through May 2027" — expiryPeriod is the first month NOT
   covered, so the last covered month is the one before it. */
export const coverThroughLabel = (r) => `${coverCountryName(r.country)}, covers through ${coverPeriodLabel(Number(r.expiryPeriod) - 1)}`;

const TERM_MONTHS = 12;

function newRecord(S, source, country, period, backfilled = false) {
  return {
    id: nextId(S, 'cover'), source, country,
    startPeriod: period, expiryPeriod: period + TERM_MONTHS,
    scope: source === 'bought' ? 'private' : 'standard',
    status: 'active', renewals: 0, lapsedPeriod: null,
    ...(backfilled ? { backfilled: true } : {})
  };
}

/* The work/public cover the current job and country carry, or null.
   Same rule employerHealthCover has always read; eligibility unchanged. */
export function jobCoverSource(S, requireJob = true) {
  if (!S.career?.employed || (requireJob && !S.career?.job)) return null;
  const kind = contractRuleFor(S.country).employerHealth;
  if (kind === 'mandatory') return 'work';
  if (kind === 'nhs' || kind === 'public') return 'public';
  return null;
}

export function ensureCoverRecords(S) {
  if (!S.medical) S.medical = { conditions: [], fertilityScore: 82, healthInsurance: false };
  if (!S.insurance) S.insurance = { health: false, auto: false, home: false, employerHealth: false };
  if (!Array.isArray(S.insurance.coverRecords)) {
    S.insurance.coverRecords = [];
    const period = coverPeriodOf(S);
    if (S.insurance.health) S.insurance.coverRecords.push(newRecord(S, 'bought', S.country, period, true));
    const src = S.insurance.employerHealth ? jobCoverSource(S, false) : null; /* the saved flag plus employment is what the save holds; a missing job object does not erase it */
    if (src) S.insurance.coverRecords.push(newRecord(S, src, S.country, period, true));
  }
  return S.insurance.coverRecords;
}

const sourceWords = (r) => r.source === 'bought' ? 'private health policy'
  : r.source === 'public' ? 'public health cover' : 'health cover through your employer';

function lapse(S, record, atPeriod, why) {
  record.status = 'lapsed';
  record.lapsedPeriod = atPeriod;
  recordJournalCapped(S, `cover_lapsed_${record.source}_${record.country}`,
    [`Your ${sourceWords(record)} in ${coverCountryName(record.country)} has lapsed${why ? ` ${why}` : ''}. It no longer cuts treatment bills.`], 'health', 3);
}

/* Reconcile records with the clock, the country and the job, then derive
   the three mirror flags. Idempotent: a second call at the same clock
   flips nothing and journals nothing. Returns the records. */
export function syncHealthCoverRecords(S) {
  const records = ensureCoverRecords(S);
  const period = coverPeriodOf(S);

  for (const r of records) {
    if (r.status !== 'active') continue;
    if (r.source === 'bought') {
      if (!S.insurance.health) { r.status = 'cancelled'; r.lapsedPeriod = period; continue; }
      if (period >= Number(r.expiryPeriod)) {
        if (r.country === S.country) {
          let renewed = 0;
          while (period >= Number(r.expiryPeriod)) { r.expiryPeriod = Number(r.expiryPeriod) + TERM_MONTHS; r.renewals = (r.renewals || 0) + 1; renewed++; }
          recordJournalCapped(S, `cover_renewed_bought_${r.country}`,
            [`Your private health policy renewed: ${coverThroughLabel(r)}${renewed > 1 ? ` (renewed ${renewed} times while time passed)` : ''}.`], 'health', 3);
        } else {
          lapse(S, r, Number(r.expiryPeriod), `at the end of its term while you were in ${coverCountryName(S.country)}`);
        }
      }
    }
  }

  /* Work/public: exactly the cover the current job in the current country
     carries. Anything else on record lapses once; a matching record
     renews in place while the job stands. */
  const desired = jobCoverSource(S);
  let held = null;
  for (const r of records) {
    if (r.status !== 'active' || r.source === 'bought') continue;
    const stillEmployedHere = jobCoverSource(S, false) === r.source && r.country === S.country;
    if (((desired && r.source === desired) || stillEmployedHere) && r.country === S.country && !held) {
      held = r;
      while (period >= Number(r.expiryPeriod)) { r.expiryPeriod = Number(r.expiryPeriod) + TERM_MONTHS; r.renewals = (r.renewals || 0) + 1; }
    } else {
      lapse(S, r, Math.min(period, Number(r.expiryPeriod) || period),
        r.country !== S.country ? `when you left ${coverCountryName(r.country)}` : 'with the job that carried it');
    }
  }
  if (desired && !held) records.push(newRecord(S, desired, S.country, period));

  const paying = records.filter(r => r.status === 'active' && r.country === S.country && period < Number(r.expiryPeriod));
  S.insurance.health = records.some(r => r.status === 'active' && r.source === 'bought');
  S.insurance.employerHealth = paying.some(r => r.source !== 'bought');
  S.medical.healthInsurance = paying.length > 0;
  return records;
}

/* What pays here, now — the one read for pricing and the desk. `best` is
   the deepest cover (a bought policy before work/public), `heldElsewhere`
   an active policy for another country, `latestLapsed` the most recent
   lapse, so a desk can say plainly why nothing pays. */
export function healthCoverHere(S) {
  const records = syncHealthCoverRecords(S);
  const period = coverPeriodOf(S);
  const paying = records.filter(r => r.status === 'active' && r.country === S.country && period < Number(r.expiryPeriod));
  const best = paying.find(r => r.source === 'bought') || paying[0] || null;
  const heldElsewhere = records.find(r => r.status === 'active' && r.source === 'bought' && r.country !== S.country) || null;
  const latestLapsed = records.filter(r => r.status === 'lapsed')
    .sort((a, b) => Number(b.lapsedPeriod || 0) - Number(a.lapsedPeriod || 0))[0] || null;
  return { records, paying, best, heldElsewhere, latestLapsed };
}

/* Buy a private policy for the country you are in. A policy held for
   another country is cancelled in the same press — one bought policy at
   a time, and it is for where you live. */
export function buyPrivateCover(S) {
  const records = syncHealthCoverRecords(S);
  const period = coverPeriodOf(S);
  for (const r of records) {
    if (r.status === 'active' && r.source === 'bought') { r.status = 'cancelled'; r.lapsedPeriod = period; }
  }
  const record = newRecord(S, 'bought', S.country, period);
  records.push(record);
  S.insurance.health = true;
  syncHealthCoverRecords(S);
  return record;
}

export function cancelPrivateCover(S) {
  const records = syncHealthCoverRecords(S);
  const period = coverPeriodOf(S);
  let cancelled = null;
  for (const r of records) {
    if (r.status === 'active' && r.source === 'bought') { r.status = 'cancelled'; r.lapsedPeriod = period; cancelled = r; }
  }
  S.insurance.health = false;
  syncHealthCoverRecords(S);
  return cancelled;
}
