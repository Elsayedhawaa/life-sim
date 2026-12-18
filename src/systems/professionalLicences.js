/* Batch19 slice C — one owner for professional licences, language
   certificates and professional associations.

   The rows in megaCareerEduMedical.js carry the country, the first year
   the route exists, the name it had in each era, what it needs and how
   often it is renewed. Every screen and engine reads the helpers here,
   so Education, Career, job offers and visa locks cannot disagree:
   a modern name (PLAB/UKMLA, USMLE, SCFHS/Mumaris, DHA, Fachsprach-
   prüfung, SCE, CEng, CFA, IELTS for UKVI, TCF Canada, JLPT N2) never
   appears before it exists, a licence only pays in its own country
   (the CFA charter is the one global row), and a fee written as a 2026
   US-dollar amount is priced in the save's own year, not converted at
   an old exchange rate as if it were a modern amount. Fees are modelled
   from the modern amount; they are not official quotes. */
import { PROFESSIONAL_LICENSES, LANGUAGE_EXAMS } from '../data/megaCareerEduMedical.js';
import { convertCurrency, eraUsdCost, priceFactor } from '../data/economy.js';
import { countryNameInSentence, cashHoldWords } from '../data/countries.js';
import { hasCurrentLanguage } from '../data/languageQualifications.js';
import { holdsDegree, sameQualification } from './qualifications.js';

const DEGREE_WORD = {
  medicine: 'Medicine', dentistry: 'Dentistry', pharmacy: 'Pharmacy',
  nursing: 'Nursing', engineering: 'Engineering', architecture: 'Architecture',
  law: 'Law', business: 'Business',
};
export const degreeWord = d => DEGREE_WORD[d] || String(d || '').replace(/_/g, ' ');

/* A 2026 US-dollar fee in the save's year: first take the amount back
   to that year's dollars, then convert at that year's rate. A local
   fee (Egyptian syndicate, lawyer admission at home) is priced like
   other local costs in that country and year. */
export function eraFeeLocal(feeUsd2026, S, feeKind = 'foreign') {
  const amount = Number(feeUsd2026) || 0;
  if (feeKind === 'local') return Math.max(1, Math.round(eraUsdCost(amount, S.country, S.year)));
  const eraUsd = amount * priceFactor('usa', S.year);
  return Math.max(1, Math.round(convertCurrency(eraUsd, 'usa', S.country, S.year)));
}

function eraPick(list, year, fallback) {
  let out = fallback;
  for (const row of list || []) if (year >= row.from) out = row.label ?? row.lang ?? out;
  return out;
}

export function licenceById(id) {
  return (PROFESSIONAL_LICENSES || []).find(l => l.id === id) || genericRecognitionLicence(id) || pilotLicence(id);
}
/* Commercial pilot licence, one per country of practice. No degree is
   required; the licence itself (training, exams, medical) is the gate,
   priced modelled. It counts only in its own country. */
export function pilotLicence(id) {
  const m = /^lic_pilot_([a-z]{3})$/.exec(String(id || ''));
  if (!m) return null;
  return { id, country: m[1], scope: 'country', pilot: true,
    label: `Commercial pilot licence in ${countryNameInSentence(m[1])}`,
    reqDegree: null, feeUsd: 45000, feeKind: 'foreign', minSmarts: 62, passBase: 0.7,
    renewalYears: 1, renewalFeeUsd: 600 };
}
export function pilotLicenceFor(country) { return pilotLicence(`lic_pilot_${country}`); }
export function licenceLabel(lic, S) {
  if (!lic) return '';
  const label = eraPick(lic.eraLabels, S.year, lic.label);
  return label.replace('{country}', countryNameInSentence(S.country));
}
export function licenceFeeLocal(lic, S) {
  return eraFeeLocal(lic.feeUsd, S, lic.feeKind);
}
export function licenceRenewalFeeLocal(lic, S) {
  return eraFeeLocal(lic.renewalFeeUsd || Math.max(60, lic.feeUsd * 0.2), S, lic.feeKind);
}

/* Where the degree was earned, from the record. A legacy save with no
   country stamped falls back to the home country, never to wherever
   the player happens to be standing. */
export function degreeCountryFor(S, reqDegree) {
  const held = (S.education?.degrees || []).find(d => sameQualification(d, reqDegree));
  if (!held) return null;
  return S.education?.degreeCountries?.[held] || S.homeCountry || null;
}

const EXPERIENCE_TRACKS = {
  medicine: ['medicine', 'surgery', 'pediatrics', 'cardiology', 'dentistry', 'radiology_imaging', 'cardiology_surg', 'sports_medicine'],
  engineering: ['engineering', 'civil_eng', 'petroleum_energy', 'renewable_solar', 'urban_masterplan'],
  business: ['business', 'finance', 'accounting', 'investment', 'islamic_finance', 'sovereign_pe', 'quant_risk'],
  law: ['law', 'prosecutor', 'international_arb'],
};
export function experienceYearsFor(S, reqDegree) {
  const tracks = EXPERIENCE_TRACKS[reqDegree] || [reqDegree];
  const byTrack = Math.max(0, ...tracks.map(t => Number(S.career?.trackExperience?.[t]) || 0));
  if (byTrack > 0) return byTrack;
  /* Legacy saves and seeded lives may carry only total years. Count it
     for medicine and business, where the record has no finer split;
     engineering and law titles need time on that track itself. */
  if (['medicine', 'business'].includes(reqDegree)) return Number(S.career?.yearsExperience) || 0;
  return 0;
}

function requiredExperience(lic, S) {
  if (lic.id === 'lic_sau_sce') {
    /* SCE exists from 2002; the practice law bites from 2018, and a
       foreign engineer then needs five years before registration. */
    return S.year >= 2018 && degreeCountryFor(S, lic.reqDegree) !== 'sau' ? 5 : 0;
  }
  return Number(lic.reqExperienceYears) || 0;
}

/* Why this licence cannot be sat now, in plain words, or null.
   Held licences are the caller's business (renewal is separate). */
export function licenceLock(S, lic) {
  if (!lic) return 'Licence not found.';
  if (lic.availableFrom && S.year < lic.availableFrom) {
    return `Not in ${S.year}. This starts in ${lic.availableFrom}.`;
  }
  if (lic.reqDegree && !holdsDegree(S, lic.reqDegree)) {
    return `Requires a completed ${degreeWord(lic.reqDegree).toLowerCase()} degree.`;
  }
  const degCountry = degreeCountryFor(S, lic.reqDegree);
  if (lic.degreeFrom === 'foreign' && degCountry === lic.country) {
    return `Your ${degreeWord(lic.reqDegree).toLowerCase()} degree is from ${countryNameInSentence(lic.country)}. This route is for doctors trained outside ${countryNameInSentence(lic.country)}.`;
  }
  /* Batch20: a foreign law degree is not a dead end and not a pass.
     It goes through recognition: papers check, local exam, then
     supervised practice here before admission (route below). */
  if (lic.sitCountry && S.country !== lic.sitCountry) {
    return `Only in ${countryNameInSentence(lic.sitCountry)}. You live in ${countryNameInSentence(S.country)}.`;
  }
  const needExp = requiredExperience(lic, S);
  if (needExp > 0) {
    const have = experienceYearsFor(S, lic.reqDegree);
    if (have < needExp) {
      return `Needs ${needExp} year${needExp === 1 ? '' : 's'} of ${degreeWord(lic.reqDegree).toLowerCase()} work first. You have ${have}.`;
    }
  }
  if (lic.reqLang && S.year >= (lic.reqLangFrom || 0)
      && !hasCurrentLanguage(S, /German B2|German.*(Fluent|Native)/i)) {
    return `Needs current ${lic.reqLang} first.`;
  }
  return null;
}

/* The CFA charter is three exams, not one click: Level I, II and III,
   in order. The record counts levels passed; the licence, certificate
   and pay rise land only after Level III. */
export function cfaLevelsPassed(S) {
  return Math.min(3, Math.max(0, Number(S?.credentials?.cfaLevelsPassed) || 0));
}
export function licenceNeedText(S, lic) {
  const parts = [];
  if (lic.reqDegree) parts.push(`${degreeWord(lic.reqDegree)} degree`);
  if (lic.degreeFrom === 'foreign') parts.push(`trained outside ${countryNameInSentence(lic.country)}`);
  if (lic.degreeFrom === 'local') parts.push(`from ${countryNameInSentence(S.country)}`);
  const needExp = requiredExperience(lic, S);
  if (needExp > 0) parts.push(`${needExp} year${needExp === 1 ? '' : 's'} of work`);
  if (lic.reqLang && S.year >= (lic.reqLangFrom || 0)) parts.push(`current ${lic.reqLang}`);
  if (lic.experienceForPayYears) {
    parts.push(`pay rise after ${lic.experienceForPayYears} year${lic.experienceForPayYears === 1 ? '' : 's'} of ${degreeWord(lic.reqDegree).toLowerCase()} work`);
  }
  if (lic.sitCountry && lic.sitCountry !== 'local') parts.push(`register in ${countryNameInSentence(lic.sitCountry)}`);
  const scope = lic.scope === 'global' ? 'Works in any country'
    : lic.country === 'local' ? `Only for work in ${countryNameInSentence(S.country)}`
    : `Only for work in ${countryNameInSentence(lic.country)}`;
  const levels = lic.id === 'lic_cfa_cpa'
    ? ` Three exams in order, Level I, II and III; you have passed ${cfaLevelsPassed(S)} of 3. The charter and its pay rise come only after Level III, and the fee is per level.`
    : '';
  return `${parts.length ? `Needs ${parts.join(', ')}. ` : ''}${scope}.${levels}${recognitionNeedText(S, lic)}`;
}

/* The UAE accepts a UK or US medical licence instead of its own exam
   only under the unified qualification rules from 2014. Before that
   the local licence itself was needed. */
export function uaeTier1Exempt(S) {
  return S.year >= 2014
    && ['lic_uk_plab', 'lic_us_usmle'].some(id => (S.credentials?.licenses || []).includes(id));
}

export function licenceRenewalLapsed(S, lic) {
  if (!lic?.renewalYears) return false;
  const rec = S.credentials?.licenceRenewals?.[lic.id];
  return !!rec && rec.validUntilYear < S.year;
}
/* Two-lives Slice C (2026-12-18): a finished qualification registers a
   certificate on the record, so an MBA or a CFA charter is on the
   Certificates wall with its institution and year, not only in a journal
   line. One entry per qualification; re-registering updates nothing. */
export function registerCertificate(S, cert) {
  if (!S.credentials) S.credentials = { licenses: [], languageCerts: [] };
  if (!Array.isArray(S.credentials.certificates)) S.credentials.certificates = [];
  const id = String(cert?.id || cert?.label || '').trim();
  if (!id) return null;
  const existing = S.credentials.certificates.find(c => c.id === id);
  if (existing) return existing;
  const entry = {
    id,
    label: cert.label || id,
    institution: cert.institution || null,
    year: cert.year || S.year,
    country: cert.country || S.country,
    kind: cert.kind || 'certificate'
  };
  S.credentials.certificates.push(entry);
  return entry;
}

export function recordLicenceEarned(S, lic) {
  if (!S.credentials) S.credentials = { licenses: [], languageCerts: [] };
  registerCertificate(S, { id: `licence:${lic.id}`, label: licenceLabel(lic, S), year: S.year, country: lic.country === 'local' ? S.country : lic.country, kind: 'licence' });
  if (!S.credentials.licenceCountries) S.credentials.licenceCountries = {};
  S.credentials.licenceCountries[lic.id] = lic.country === 'local' ? S.country : lic.country;
  if (lic.renewalYears) {
    if (!S.credentials.licenceRenewals) S.credentials.licenceRenewals = {};
    S.credentials.licenceRenewals[lic.id] = {
      lastRenewedYear: S.year, validUntilYear: S.year + lic.renewalYears,
    };
  }
}

/* Does a held licence count for work in the country the player is in?
   A licence is for its own country. The CFA charter is global. Lawyer
   admission counts only in the country that admitted the player.
   A lapsed renewal does not pay. */
export function licenceCountsHere(S, lic) {
  if (!lic || !(S.credentials?.licenses || []).includes(lic.id)) return false;
  if (lic.availableFrom && S.year < lic.availableFrom) return false;
  if (licenceRenewalLapsed(S, lic)) return false;
  if (lic.experienceForPayYears
      && experienceYearsFor(S, lic.reqDegree) < lic.experienceForPayYears) return false;
  if (lic.scope === 'global') return true;
  if (lic.country === 'local') {
    const admittedIn = S.credentials?.licenceCountries?.[lic.id] || S.homeCountry;
    return admittedIn === S.country;
  }
  return lic.country === S.country;
}

export function licencePayBoost(S, reqDegrees = []) {
  const held = (PROFESSIONAL_LICENSES || []).some(lic =>
    reqDegrees.includes(lic.reqDegree) && licenceCountsHere(S, lic));
  if (held) return 1.14;
  if (S.country === 'uae' && reqDegrees.includes('medicine') && uaeTier1Exempt(S)) return 1.14;
  return 1;
}

/* Licences that belong to work in the current country (plus the one
   global charter and lawyer admission at home), for a job track. */
export function licencesForTrackHere(S, reqDegrees = []) {
  const named = (PROFESSIONAL_LICENSES || []).filter(lic =>
    reqDegrees.includes(lic.reqDegree)
    && (lic.scope === 'global' || lic.country === 'local' || lic.country === S.country));
  /* A foreign degree in a country with no named row still has its
     generic recognition licence on the same screens. */
  for (const degree of reqDegrees) {
    if (named.some(l => l.reqDegree === degree)) continue;
    const generic = practiceLicenceFor(S.country, degree);
    if (generic && (recognitionRoute(S, generic) || (S.credentials?.licenses || []).includes(generic.id))) named.push(generic);
  }
  return named;
}

/* ---- Language certificates ---- */
export function languageExamById(id) {
  return (LANGUAGE_EXAMS || []).find(e => e.id === id) || null;
}
export function languageExamLabel(ex, year) {
  return eraPick(ex.eraLabels, year, ex.label);
}
export function languageExamLang(ex, year) {
  return eraPick(ex.eraLangs, year, ex.lang);
}
export function languageExamFeeLocal(ex, S) {
  return eraFeeLocal(ex.feeUsd, S, 'foreign');
}
export function languageExamLock(S, ex) {
  if (!ex) return 'Exam not found.';
  if (ex.availableFrom && S.year < ex.availableFrom) {
    return `${languageExamLabel(ex, S.year)} does not exist in ${S.year}. It starts in ${ex.availableFrom}.`;
  }
  return null;
}

/* ---- Professional associations ----
   The modelled benefit (health cover help and a retirement supplement)
   is the Egyptian syndicate system. Selling the same membership in
   every country under an invented name was the bug: outside Egypt, or
   for a degree with no Egyptian syndicate, there is no button and the
   engine refuses in plain words. Membership is not a licence. */
const EGYPT_SYNDICATES = {
  medicine: { name: 'Egyptian Medical Syndicate', from: 1940 },
  dentistry: { name: 'Egyptian Dental Syndicate', from: 1944 },
  pharmacy: { name: 'Egyptian Pharmacists Syndicate', from: 1949 },
  nursing: { name: 'Egyptian Nursing Syndicate', from: 1976 },
  engineering: { name: 'Egyptian Engineers Syndicate', from: 1946 },
  architecture: { name: 'Egyptian Engineers Syndicate', from: 1946 },
  law: { name: 'Egyptian Lawyers Syndicate', from: 1912 },
  business: { name: 'Egyptian Syndicate of Commercial Professions', from: 1972 },
};
export function associationQuote(S) {
  const deg = (S.education?.degrees || []).find(d => EGYPT_SYNDICATES[d]);
  const fee = Math.round(eraUsdCost(185, 'egy', S.year));
  if (S.syndicate?.registered) {
    return { ok: false, registered: true, name: S.syndicate.name, fee,
      lock: `Already registered in ${S.syndicate.name}.` };
  }
  if (!deg) {
    return { ok: false, fee, lock: 'Your degree has no professional association to join.' };
  }
  const row = EGYPT_SYNDICATES[deg];
  if (S.country !== 'egy') {
    return { ok: false, name: row.name, fee,
      lock: `${row.name} membership is in Egypt. You live in ${countryNameInSentence(S.country)}. Membership is not a licence to work here.` };
  }
  if (S.year < row.from) {
    return { ok: false, name: row.name, fee,
      lock: `Not in ${S.year}. The ${row.name} starts in ${row.from}.` };
  }
  if ((S.money?.cash || 0) < fee) {
    return { ok: false, name: row.name, fee, lock: `Need ${fee.toLocaleString('en-US')} EGP to join. ${cashHoldWords(S.money?.cash || 0, 'egy', true)}.` };
  }
  return { ok: true, name: row.name, fee, lock: null };
}
export function egyptSyndicateFor(majorId, year) {
  const row = EGYPT_SYNDICATES[majorId];
  return row && year >= row.from ? row : null;
}

/* ====================================================================
   Batch20 slice C — foreign professional licensing and practice launch.

   Moving country does not move a licence. A degree earned in another
   country goes through recognition in the country of practice:
   1) papers check (the degree and home licence are verified; this
      takes months, longer before 1980 when records moved by post),
   2) the local exam, 3) supervised practice in that country.
   The licence is held only after the last step, so no job and no
   clinic or law firm opens on a foreign degree alone. A degree earned
   in the country of practice needs no recognition: the home route
   (syndicate, admission, board) is the one already modelled.
   Months and papers fees are modelled, not official quotes; exam fees
   are the licence rows above, priced in the save's year as before.
   ==================================================================== */
const REGULATED_DEGREES = ['medicine', 'dentistry', 'pharmacy', 'nursing', 'veterinary', 'physiotherapy', 'law', 'engineering'];
const PRACTICE_WORD = {
  medicine: 'Doctor', dentistry: 'Dentist', pharmacy: 'Pharmacist', nursing: 'Nurse',
  veterinary: 'Vet', physiotherapy: 'Physiotherapist', law: 'Lawyer', engineering: 'Engineer',
};
/* papers months / supervised months / papers fee (2026 USD, modelled) */
const RECOGNITION_ROUTE = {
  lic_uk_plab: { papers: 2, supervised: 12, papersFeeUsd: 450 },
  lic_us_usmle: { papers: 3, supervised: 24, papersFeeUsd: 600 },
  lic_deu_approbation: { papers: 3, supervised: 12, papersFeeUsd: 500 },
  lic_sau_scfhs: { papers: 2, supervised: 0, papersFeeUsd: 350 },
  lic_uae_dha: { papers: 2, supervised: 0, papersFeeUsd: 350 },
  lic_egy_syndicate_med: { papers: 3, supervised: 6, papersFeeUsd: 200 },
  lic_sau_sce: { papers: 2, supervised: 3, papersFeeUsd: 250 },
  lic_pe_chartered: { papers: 3, supervised: 12, papersFeeUsd: 400 },
  lic_us_pe: { papers: 3, supervised: 12, papersFeeUsd: 400 },
  lic_us_cpa: { papers: 2, supervised: 0, papersFeeUsd: 300 },
  lic_bar_exam: { papers: 3, supervised: 12, papersFeeUsd: 400 },
};
const GENERIC_ROUTE = {
  medicine: { papers: 3, supervised: 12, papersFeeUsd: 450, feeUsd: 900, renewalYears: 2 },
  dentistry: { papers: 3, supervised: 6, papersFeeUsd: 400, feeUsd: 800, renewalYears: 2 },
  pharmacy: { papers: 2, supervised: 6, papersFeeUsd: 350, feeUsd: 700, renewalYears: 2 },
  nursing: { papers: 2, supervised: 6, papersFeeUsd: 300, feeUsd: 500, renewalYears: 2 },
  veterinary: { papers: 3, supervised: 6, papersFeeUsd: 400, feeUsd: 700, renewalYears: 2 },
  physiotherapy: { papers: 2, supervised: 6, papersFeeUsd: 300, feeUsd: 600, renewalYears: 2 },
  law: { papers: 3, supervised: 12, papersFeeUsd: 400, feeUsd: 650, renewalYears: 1 },
  engineering: { papers: 2, supervised: 6, papersFeeUsd: 300, feeUsd: 550, renewalYears: 2 },
};

/* Countries with no named licence row for a degree still license the
   work. The generic row is built from its id, so the record, the job
   gate and the launch gate all read the same licence. */
export function genericRecognitionLicence(id) {
  const m = /^lic_recog_([a-z]{3})_([a-z_]+)$/.exec(String(id || ''));
  if (!m || !GENERIC_ROUTE[m[2]]) return null;
  const [, country, degree] = m;
  const route = GENERIC_ROUTE[degree];
  return {
    id, country, scope: 'country', generic: true,
    label: `${PRACTICE_WORD[degree]} licence in ${countryNameInSentence(country)}`,
    reqDegree: degree, feeUsd: route.feeUsd, minSmarts: 68, passBase: 0.68,
    renewalYears: route.renewalYears, renewalFeeUsd: Math.round(route.feeUsd * 0.25),
  };
}
export function recognitionLicenceId(country, degree) {
  return `lic_recog_${country}_${degree}`;
}
/* The named licence for this degree in this country, if one exists. */
export function namedLicenceFor(country, degree) {
  return (PROFESSIONAL_LICENSES || []).find(l =>
    l.reqDegree === degree && (l.country === country || (l.country === 'local' && degree === 'law'))) || null;
}
/* The licence a foreign-trained person needs to practise this degree
   in this country: the named row where there is one, else generic. */
export function practiceLicenceFor(country, degree) {
  if (!REGULATED_DEGREES.includes(degree)) return null;
  return namedLicenceFor(country, degree) || genericRecognitionLicence(recognitionLicenceId(country, degree));
}

export function licenceCountryOf(S, lic) {
  return lic.country === 'local' ? S.country : lic.country;
}
/* Recognition is needed only when the degree was earned outside the
   licence's country. The CFA charter is global and never needs it.
   The UAE tier-1 exemption (from 2014) replaces the whole route. */
export function recognitionRoute(S, lic) {
  if (!lic || lic.scope === 'global' || !lic.reqDegree) return null;
  if (lic.id === 'lic_uae_dha' && uaeTier1Exempt(S)) return null;
  const target = licenceCountryOf(S, lic);
  const degCountry = degreeCountryFor(S, lic.reqDegree);
  if (!degCountry || degCountry === target) return null;
  const base = RECOGNITION_ROUTE[lic.id] || GENERIC_ROUTE[lic.reqDegree];
  if (!base) return null;
  return {
    country: target, degree: lic.reqDegree, degreeCountry: degCountry,
    papersMonths: base.papers + (S.year < 1980 ? 2 : 0),
    supervisedMonths: base.supervised,
    papersFeeUsd: base.papersFeeUsd,
  };
}
export function recognitionPapersFeeLocal(S, lic) {
  const route = recognitionRoute(S, lic);
  return route ? eraFeeLocal(route.papersFeeUsd, S, 'foreign') : 0;
}
export function recognitionRecord(S, lic) {
  const rec = S.credentials?.recognition?.[lic.id];
  if (!rec || rec.country !== licenceCountryOf(S, lic)) return null;
  return rec;
}
const monthIndexOf = (y, m) => y * 12 + m;
function monthWords(idx) {
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const y = Math.floor((idx - 1) / 12), m = idx - y * 12;
  return `${names[m - 1]} ${y}`;
}
/* Where the player stands on the route, in plain words. stage is
   'none' | 'papers' | 'exam' | 'supervised' | 'done'; lock is the
   sentence a screen or refusal prints, or null when the next step
   can be taken now. */
export function recognitionState(S, lic) {
  const route = recognitionRoute(S, lic);
  if (!route) return { needed: false, stage: 'done', lock: null, route: null, record: null };
  const rec = recognitionRecord(S, lic);
  const label = licenceLabel(lic, S);
  const steps = `papers check (${route.papersMonths} months), exam${route.supervisedMonths ? `, then ${route.supervisedMonths} months supervised practice in ${countryNameInSentence(route.country)}` : ''}`;
  if (!rec) {
    return { needed: true, stage: 'none', route, record: null,
      lock: `Your ${degreeWord(route.degree).toLowerCase()} degree is from ${countryNameInSentence(route.degreeCountry)}. ${label} needs recognition first: ${steps}. You cannot practise in ${countryNameInSentence(route.country)} until it is done.` };
  }
  if (rec.stage === 'papers') {
    const ready = monthIndexOf(S.year, S.month) >= rec.papersReadyAt;
    return { needed: true, stage: ready ? 'exam' : 'papers', route, record: rec,
      lock: ready ? null
        : `Papers check for ${label} is still running. It ends in ${monthWords(rec.papersReadyAt)}. The exam comes after that.` };
  }
  if (rec.stage === 'supervised') {
    const left = Math.max(0, rec.supervisedMonthsNeeded - rec.supervisedMonthsDone);
    return { needed: true, stage: 'supervised', route, record: rec, monthsLeft: left,
      lock: left > 0
        ? `Exam passed. Supervised practice for ${label}: ${rec.supervisedMonthsDone} of ${rec.supervisedMonthsNeeded} months done in ${countryNameInSentence(route.country)}. ${left} month${left === 1 ? '' : 's'} left. You cannot practise alone until it is done.`
        : `Supervised practice for ${label} is done. Registration finishes at the end of this month.` };
  }
  return { needed: true, stage: rec.stage || 'exam', route, record: rec, lock: null };
}
export function recognitionNeedText(S, lic) {
  const route = recognitionRoute(S, lic);
  if (!route) return '';
  return ` Foreign degree: recognition first — papers check ${route.papersMonths} months, exam${route.supervisedMonths ? `, ${route.supervisedMonths} months supervised practice here` : ''}. No practice until licensed.`;
}

/* Monthly tick: supervised months count only while living in the
   licence's country. Finishing grants the licence and returns the
   completions so the caller can journal them in the player's words. */
export function tickRecognitionMonthly(S) {
  const done = [];
  const records = S.credentials?.recognition || {};
  for (const rec of Object.values(records)) {
    if (!rec || rec.stage !== 'supervised') continue;
    if (S.country !== rec.country) continue;
    rec.supervisedMonthsDone = (Number(rec.supervisedMonthsDone) || 0) + 1;
    if (rec.supervisedMonthsDone >= rec.supervisedMonthsNeeded) {
      rec.stage = 'done';
      rec.doneYear = S.year; rec.doneMonth = S.month;
      const lic = licenceById(rec.licenceId);
      if (lic && !(S.credentials.licenses || []).includes(lic.id)) {
        S.credentials.licenses.push(lic.id);
        recordLicenceEarned(S, lic);
        done.push({ lic, label: licenceLabel(lic, S) });
      }
    }
  }
  return done;
}

/* ---- Clinic / law firm launch licence ----
   A licensed practice needs two licences: the owner must be allowed
   to practise that work in the launch country, and the premises
   itself is licensed for a fee, recorded on the business. A degree
   earned in the launch country is the home route (the same record
   the job gate reads); a foreign degree needs the local licence. */
export const LICENSED_PRACTICE_TYPES = {
  clinic: 'medicine', enterprise_clinic: 'medicine',
  dental_clinic: 'dentistry', dental_center: 'dentistry',
  pharmacy: 'pharmacy', community_pharmacy: 'pharmacy', enterprise_pharmacy: 'pharmacy',
  vet_clinic: 'veterinary', physio_clinic: 'physiotherapy',
  law_firm: 'law', law_chambers: 'law',
};
const PREMISES_FEE_USD = { medicine: 1200, dentistry: 1000, pharmacy: 900, veterinary: 800, physiotherapy: 700, law: 800 };
export function premisesLicenceLabel(typeId, country) {
  const degree = LICENSED_PRACTICE_TYPES[typeId];
  if (!degree) return '';
  const what = degree === 'law' ? 'Law practice premises licence'
    : degree === 'pharmacy' ? 'Pharmacy premises licence'
    : 'Clinic premises licence';
  return `${what} in ${countryNameInSentence(country)}`;
}
export function launchLicenceQuote(S, typeId, country = S.country) {
  const degree = LICENSED_PRACTICE_TYPES[typeId];
  if (!degree) return null;
  const premisesFeeLocal = String(typeId).startsWith('enterprise_') ? 0
    : eraFeeLocal(PREMISES_FEE_USD[degree] || 800, { ...S, country }, 'local');
  const quote = { degree, country, premisesFeeLocal,
    premisesLabel: premisesLicenceLabel(typeId, country), professionalOk: false, lock: null };
  if (!holdsDegree(S, degree)) return quote; /* degree lock is printed by the launch gate itself */
  const degCountry = degreeCountryFor(S, degree);
  if (degCountry === country) { quote.professionalOk = true; return quote; }
  if (country === 'uae' && degree === 'medicine' && uaeTier1Exempt(S)) { quote.professionalOk = true; return quote; }
  const lic = practiceLicenceFor(country, degree);
  if (lic && licenceCountsHere({ ...S, country }, lic)) { quote.professionalOk = true; return quote; }
  const what = degree === 'law' ? 'a law firm' : 'a clinic';
  const state = lic ? recognitionState({ ...S, country }, lic) : null;
  quote.lock = `You cannot open ${what} in ${countryNameInSentence(country)} yet. `
    + (state?.record ? state.lock
      : `Your ${degreeWord(degree).toLowerCase()} degree is from ${countryNameInSentence(degCountry || S.homeCountry || country)}. You need ${lic ? licenceLabel(lic, { ...S, country }) : 'a local licence'} first, on the Education tab. A foreign degree alone does not let you practise here.`);
  return quote;
}
