/* ============================================================================
   Weak31-D — ESTATE SETTLEMENT DEPTH.

   Before this slice the estate record charged a bare tax schedule and
   divided the rest: no probate route or grant, no contested will, no
   missing heir, no digital legacy, and no way to trace a dormant
   account or a lost pension. The tax reliefs now live in
   estateShares.estateTaxDetail; this module owns the rest of the
   settlement, as one record on S.estateDepth (old saves default empty
   in ensureEstateDepth and in schema's ensureExtendedState; nothing
   is invented for the years before):

     probateRoute   null | 'diy' | 'solicitor' — chosen while alive;
                    the fee is charged to the estate once, by the
                    same formula the panel quotes. No route chosen
                    means no fee is taken and the panel says so, so
                    an old save's estate figures stand unchanged.
     contestChoice  'settle' | 'court' — what the executor is told to
                    do if the will is contested.
     letterOfWishes bool — paid for while alive; lowers contest risk.
     missingSearch  bool — pay a search fee from the estate for an
                    absent heir; without it their share is held.
     digital        { social: null|'memorialise'|'close',
                      recoveryInstruction: bool, feePaid }
     dormant[]      recorded dormant accounts / lost pensions
                    { id, kind, label, amount, status } — reclaim
                    pays the exact recorded amount, never a guess.
     tracedPensionAbs  when the recorded pension pot was traced.

   Money truth: every fee is quoted by the same function that charges
   it; the estate record (companyEstate.buildPlayerEstateRecord) is
   the one place probate, contest and missing-heir money leaves the
   estate, before shares, and its conservation line proves
   shares + charity + tax + fees + debts + held + lost = estate.
   ============================================================================ */
import { walletMove, recordJournal } from '../core/schema.js';
import { eraUsdCost } from '../data/economy.js';
import { formatMoney } from '../data/countries.js';
import { esc } from '../core/htmlEscape.js';

const money = (S, v) => formatMoney(Math.round(v), S.country);
const absNow = (S) => (Number(S.year) || 0) * 12 + (Number(S.month) || 1);
const adult = (S) => (S.player?.age ?? 0) >= 18;

export function ensureEstateDepth(S) {
  if (!S.estateDepth || typeof S.estateDepth !== 'object' || Array.isArray(S.estateDepth)) {
    S.estateDepth = { probateRoute: null, contestChoice: 'settle', letterOfWishes: false,
      missingSearch: false, digital: { social: null, recoveryInstruction: false, feePaid: 0 },
      dormant: [], tracedPensionAbs: null, dormantReclaimedTotal: 0 };
  }
  const d = S.estateDepth;
  if (!['diy', 'solicitor'].includes(d.probateRoute)) d.probateRoute = null;
  if (!['settle', 'court'].includes(d.contestChoice)) d.contestChoice = 'settle';
  d.letterOfWishes = !!d.letterOfWishes;
  d.missingSearch = !!d.missingSearch;
  if (!d.digital || typeof d.digital !== 'object' || Array.isArray(d.digital))
    d.digital = { social: null, recoveryInstruction: false, feePaid: 0 };
  if (!['memorialise', 'close'].includes(d.digital.social)) d.digital.social = null;
  d.digital.recoveryInstruction = !!d.digital.recoveryInstruction;
  d.digital.feePaid = Math.max(0, Math.round(Number(d.digital.feePaid) || 0));
  if (!Array.isArray(d.dormant)) d.dormant = [];
  d.dormant = d.dormant.filter(r => r && typeof r === 'object'
    && ['bank', 'pension'].includes(r.kind)
    && Number.isFinite(Number(r.amount)) && Number(r.amount) > 0);
  d.dormantReclaimedTotal = Math.max(0, Math.round(Number(d.dormantReclaimedTotal) || 0));
  return d;
}

/* ---- Probate route ---------------------------------------------------- */
const GRANT_NAME = {
  gbr: 'grant of probate', usa: 'letters testamentary (modelled state court)',
  egy: "i'lam wiratha, the inheritance declaration (modelled)",
  sau: 'inheritance deed (modelled)', uae: 'inheritance certificate (modelled)',
  deu: 'certificate of inheritance (modelled)', fra: 'notaire deed of succession (modelled)',
  nld: 'certificate of inheritance (modelled)', ita: 'declaration of succession (modelled)',
  jpn: 'family court probate (modelled)', tur: 'certificate of inheritance (modelled)',
};
export function probateQuote(S, estateGross) {
  const gross = Math.max(0, Math.round(Number(estateGross) || 0));
  const grant = GRANT_NAME[S.country] || 'grant of probate (modelled)';
  const diyFee = Math.round(eraUsdCost(350, S.country, S.year));
  const solicitorFee = Math.min(
    Math.round(eraUsdCost(25000, S.country, S.year)),
    Math.max(Math.round(eraUsdCost(1500, S.country, S.year)), Math.round(gross * 0.015)));
  return { grant, basis: 'modelled',
    diy: { route: 'diy', fee: diyFee, waitMonths: 9,
      words: `Executor does it alone: a fixed ${money(S, diyFee)} court fee (modelled), about 9 months to the ${grant}.` },
    solicitor: { route: 'solicitor', fee: solicitorFee, waitMonths: 6,
      words: `Solicitor does it: ${money(S, solicitorFee)} (modelled 1.5% of the estate, at least ${money(S, eraUsdCost(1500, S.country, S.year))}, at most ${money(S, eraUsdCost(25000, S.country, S.year))}), about 6 months to the ${grant}.` } };
}
export function chooseProbateRoute(S, route) {
  if (!adult(S)) return { ok: false, msg: 'Probate choices are for an adult. Your parents hold what is yours until you are 18.' };
  if (!['diy', 'solicitor'].includes(route)) return { ok: false, msg: 'Choose the executor alone or a solicitor.' };
  const d = ensureEstateDepth(S);
  if (d.probateRoute === route) return { ok: false, msg: 'That probate route is already chosen. Nothing changes.' };
  d.probateRoute = route;
  const q = probateQuote(S, Math.max(0, (S.money?.cash || 0) + (S.money?.savings || 0)));
  const chosen = route === 'diy' ? q.diy : q.solicitor;
  const msg = `Probate route chosen. ${chosen.words} The fee comes out of the estate once, before the shares, by this same formula.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}

/* ---- Digital legacy --------------------------------------------------- */
export function cryptoHoldings(S) {
  let selfCustody = 0, exchange = 0; const names = [];
  for (const pos of S.investments || []) {
    const isCrypto = pos?.kind === 'crypto' || String(pos?.assetId || '').startsWith('cry_');
    if (!isCrypto) continue;
    const value = Math.max(0, Math.round(Number(pos.valueLocal) || 0));
    if (!value) continue;
    names.push(pos.name || 'crypto');
    if (pos.custody === 'self') selfCustody += value; else exchange += value;
  }
  return { selfCustody, exchange, names };
}
export function digitalRecoveryFee(S) {
  return Math.round(eraUsdCost(120, S.country, S.year));
}
export function recordDigitalWishes(S, social) {
  if (!adult(S)) return { ok: false, msg: 'Digital wishes are for an adult.' };
  if (!['memorialise', 'close'].includes(social))
    return { ok: false, msg: 'Choose memorialised or closed for your social accounts.' };
  const d = ensureEstateDepth(S);
  if (d.digital.social === social)
    return { ok: false, msg: 'That social account wish is already recorded. It is free, and nothing changes.' };
  d.digital.social = social;
  const msg = social === 'memorialise'
    ? 'Digital wishes recorded, free: your social accounts are to be memorialised after your death (modelled).'
    : 'Digital wishes recorded, free: your social accounts are to be closed after your death (modelled).';
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}
export function recordRecoveryInstruction(S) {
  if (!adult(S)) return { ok: false, msg: 'A recovery instruction is for an adult.' };
  const d = ensureEstateDepth(S);
  if (d.digital.recoveryInstruction)
    return { ok: false, msg: 'Your recovery instruction is already held. No second fee is taken.' };
  const fee = digitalRecoveryFee(S);
  if ((S.money?.cash || 0) < fee)
    return { ok: false, msg: `The solicitor-held recovery instruction costs ${money(S, fee)} (modelled) and your cash does not reach it. No money was taken.` };
  walletMove(S, -fee, 'Crypto recovery instruction held by a solicitor', 'family');
  d.digital.recoveryInstruction = true;
  d.digital.feePaid = fee;
  const msg = `Recovery instruction recorded for ${money(S, fee)} (modelled), held sealed by a solicitor: your executor can reach your self-custody crypto after your death. The key itself is never written in the game.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, fee };
}
/* What the estate can and cannot reach, named once. Self-custody crypto
   with no recovery instruction is unreachable and leaves the divided
   estate as a lost line; with the instruction, or on an exchange, the
   executor reaches it and it divides like any other asset. */
export function digitalEstatePlan(S) {
  const d = ensureEstateDepth(S);
  const crypto = cryptoHoldings(S);
  const lost = d.digital.recoveryInstruction ? 0 : crypto.selfCustody;
  const lines = [];
  if (crypto.selfCustody > 0 && lost > 0)
    lines.push(`Self-custody crypto of ${money(S, lost)} cannot be reached: no recovery instruction was recorded, so the key is lost with you and that money passes to nobody (modelled).`);
  if (crypto.selfCustody > 0 && !lost)
    lines.push(`Self-custody crypto of ${money(S, crypto.selfCustody)} is reachable through your recorded recovery instruction (modelled).`);
  if (crypto.exchange > 0)
    lines.push(`Exchange crypto of ${money(S, crypto.exchange)} passes through the executor like other investments (modelled).`);
  if (d.digital.social === 'memorialise')
    lines.push('Your social accounts are memorialised, as you recorded (modelled).');
  else if (d.digital.social === 'close')
    lines.push('Your social accounts are closed, as you recorded (modelled).');
  return { lost, reachable: crypto.selfCustody + crypto.exchange - lost,
    selfCustody: crypto.selfCustody, exchange: crypto.exchange,
    social: d.digital.social, lines, basis: 'modelled' };
}

/* ---- Letter of wishes / contested will -------------------------------- */
export function letterOfWishesFee(S) {
  return Math.round(eraUsdCost(200, S.country, S.year));
}
export function recordLetterOfWishes(S) {
  if (!adult(S)) return { ok: false, msg: 'A letter of wishes is for an adult.' };
  const d = ensureEstateDepth(S);
  if (d.letterOfWishes)
    return { ok: false, msg: 'Your letter of wishes is already recorded. No second fee is taken.' };
  const fee = letterOfWishesFee(S);
  if ((S.money?.cash || 0) < fee)
    return { ok: false, msg: `A letter of wishes costs ${money(S, fee)} (modelled) and your cash does not reach it. No money was taken.` };
  walletMove(S, -fee, 'Letter of wishes with the will', 'family');
  d.letterOfWishes = true;
  const msg = `Letter of wishes recorded for ${money(S, fee)} (modelled): it says in plain words why the will divides as it does, which makes a contest harder to win.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg, fee };
}
const CONTEST_WINDOW_MONTHS = { gbr: 6, usa: 4, egy: 12, sau: 12, uae: 12, deu: 6, fra: 6, tur: 12 };
export function contestGrounds(S) {
  const grounds = ['the will was not signed properly', 'you lacked capacity when you signed',
    'someone pressured you into it'];
  if (['gbr', 'usa', 'deu', 'fra', 'nld', 'ita', 'jpn'].includes(S.country))
    grounds.push('a dependant was left without reasonable provision');
  return grounds;
}
/* A contest is expected only where the record proves the shape of one:
   a drafted will naming one heir, and a living child, spouse or
   sibling left out of it who already resents the player. Sharia and
   civil fixed shares are not the will's to give, so no contest is
   modelled there; a letter of wishes or a solicitor route lowers the
   risk below the line. Deterministic from the record, never a roll
   the preview and the death could disagree on. */
export function contestAssessment(S, estateGross) {
  const d = ensureEstateDepth(S);
  const gross = Math.max(0, Math.round(Number(estateGross) || 0));
  const windowMonths = CONTEST_WINDOW_MONTHS[S.country] || 6;
  const none = { applies: false, windowMonths, grounds: contestGrounds(S), basis: 'modelled',
    words: `A contest must be brought within ${windowMonths} months of the grant (modelled window). Grounds, in plain words: ${contestGrounds(S).join('; ')}.` };
  const faraidOrCivil = S.country === 'tur'
    || (['egy', 'sau', 'uae'].includes(S.country) && S.player?.religion === 'muslim');
  if (faraidOrCivil || !S.willPlan?.draftedYear || !S.willPlan?.primaryHeirId) return none;
  const namedId = S.willPlan.primaryHeirId;
  const close = Object.values(S.people || {}).filter(p => p && p.alive !== false && !p.absent
    && p.id !== namedId && p.id !== 'player'
    && (['child', 'son', 'daughter', 'spouse', 'sibling'].includes(p.role)
      || (S.relations?.childIds || []).includes(p.id)
      || (S.relations?.spouseIds || []).includes(p.id)
      || (S.relations?.siblingIds || []).includes(p.id))
    && p.inheritsAsChild !== false && !['kafala', 'foster'].includes(p.adoptionKind));
  const contestant = close
    .filter(p => (Number(p.rel?.resentment) || 0) >= 40 || (p.rel?.affection == null ? 50 : Number(p.rel.affection)) <= 35)
    .sort((a, b) => (Number(b.rel?.resentment) || 0) - (Number(a.rel?.resentment) || 0))[0] || null;
  if (!contestant) return none;
  let strength = 50
    + Math.min(30, Math.max(0, (Number(contestant.rel?.resentment) || 0) - 40))
    - (d.letterOfWishes ? 45 : 0)
    - (d.probateRoute === 'solicitor' ? 15 : 0);
  strength = Math.max(5, Math.min(90, strength));
  if (strength < 40) return { ...none, contestantId: contestant.id,
    words: `${contestant.fullName || contestant.firstName} is left out of the will, but ${d.letterOfWishes ? 'your letter of wishes' : 'the record'} makes a contest unlikely to be brought (modelled). ${none.words}` };
  const settleAward = Math.min(Math.round(gross * 0.10),
    Math.round(eraUsdCost(8000, S.country, S.year)) + Math.round(gross * 0.02));
  const courtCost = Math.round(eraUsdCost(15000, S.country, S.year)) + Math.round(gross * 0.04);
  const courtAwardIfWins = Math.round(gross * 0.10);
  return { applies: true, contestantId: contestant.id,
    contestantName: contestant.fullName || contestant.firstName,
    windowMonths, grounds: contestGrounds(S), strengthPct: strength,
    choice: d.contestChoice, settleAward, courtCost, courtAwardIfWins, basis: 'modelled',
    words: `${contestant.fullName || contestant.firstName} is left out of the will and is expected to contest it within ${windowMonths} months of the grant (modelled window; grounds in plain words: ${contestGrounds(S).join('; ')}). Settling pays them ${money(S, settleAward)} and ends it. Court costs the estate ${money(S, courtCost)} either way, with a modelled ${strength}% chance they win ${money(S, courtAwardIfWins)} on top.` };
}
export function chooseContestRoute(S, choice) {
  if (!adult(S)) return { ok: false, msg: 'Contest instructions are for an adult.' };
  if (!['settle', 'court'].includes(choice)) return { ok: false, msg: 'Choose settle or court.' };
  const d = ensureEstateDepth(S);
  if (d.contestChoice === choice)
    return { ok: false, msg: 'That contest instruction is already recorded. Nothing changes.' };
  d.contestChoice = choice;
  const msg = choice === 'settle'
    ? 'Contest instruction recorded: if the will is contested, the executor settles for the modelled sum and ends it, rather than paying court costs.'
    : 'Contest instruction recorded: if the will is contested, the executor fights it in court and the estate pays the modelled court costs either way.';
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}
/* The contest money, resolved once by the estate record. Court outcome
   is deterministic from the recorded strength and a hash of the
   contestant and death year, so preview and death agree. */
export function contestResolution(S, estateGross) {
  const a = contestAssessment(S, estateGross);
  if (!a.applies) return { ...a, cost: 0, award: 0, outcome: null, lines: [] };
  if (a.choice === 'settle') {
    return { ...a, cost: 0, award: a.settleAward, outcome: 'settled',
      relationshipDamage: { affection: -15, trust: -10 },
      lines: [`${a.contestantName} contested the will inside the ${a.windowMonths}-month window and the executor settled for ${money(S, a.settleAward)} (modelled); the family relationship is damaged, but there are no court costs.`] };
  }
  let hash = 0;
  const seedText = `${a.contestantId}:${S.year}:${S.seed || 0}`;
  for (const ch of seedText) hash = (hash * 31 + ch.charCodeAt(0)) % 100;
  const wins = hash < a.strengthPct;
  const award = wins ? a.courtAwardIfWins : 0;
  return { ...a, cost: a.courtCost, award, outcome: wins ? 'court-won' : 'court-lost',
    relationshipDamage: { affection: -30, trust: -25 },
    lines: [wins
      ? `${a.contestantName} contested the will inside the ${a.windowMonths}-month window and won in court: ${money(S, award)} to them and ${money(S, a.courtCost)} of court costs from the estate (modelled), and the family relationship is badly damaged.`
      : `${a.contestantName} contested the will inside the ${a.windowMonths}-month window and lost in court: the will stands, the estate pays ${money(S, a.courtCost)} of court costs (modelled), and the family relationship is badly damaged.`] };
}

/* ---- Missing heir ----------------------------------------------------- */
export function missingHeirs(S) {
  return Object.values(S.people || {}).filter(p => p && p.absent && p.alive !== false
    && p.id !== 'player'
    && (['child', 'son', 'daughter', 'spouse', 'sibling', 'nephew', 'niece', 'grandchild'].includes(p.role)
      || (S.relations?.childIds || []).includes(p.id)
      || (S.relations?.spouseIds || []).includes(p.id)
      || (S.relations?.siblingIds || []).includes(p.id))
    && p.inheritsAsChild !== false && !['kafala', 'foster'].includes(p.adoptionKind));
}
export function missingSearchFee(S) {
  return Math.round(eraUsdCost(600, S.country, S.year));
}
export function chooseMissingSearch(S) {
  if (!adult(S)) return { ok: false, msg: 'Estate instructions are for an adult.' };
  const d = ensureEstateDepth(S);
  if (d.missingSearch)
    return { ok: false, msg: 'A missing-heir search is already instructed. Nothing changes.' };
  d.missingSearch = true;
  const msg = `Missing-heir instruction recorded: the executor pays a ${money(S, missingSearchFee(S))} search fee from the estate (modelled) before any share is held as unclaimed.`;
  recordJournal(S, msg, 'family');
  return { ok: true, msg };
}
export const BONA_VACANTIA_YEARS = 12;
/* heldShare is the missing heir's provisional share, worked out by the
   estate record on a shadow where they are present, so the relative
   shares of everyone else do not move. Search outcome is deterministic
   from the heir and death year. */
export function missingHeirPlan(S, person, heldShare) {
  const d = ensureEstateDepth(S);
  const held = Math.max(0, Math.round(Number(heldShare) || 0));
  const name = person.fullName || person.firstName;
  if (!held) return { personId: person.id, name, held: 0, searchFee: 0, found: false, lines: [] };
  const searchFee = d.missingSearch ? missingSearchFee(S) : 0;
  let found = false;
  if (d.missingSearch) {
    let hash = 0;
    for (const ch of `${person.id}:${S.year}:${S.seed || 0}`) hash = (hash * 31 + ch.charCodeAt(0)) % 100;
    found = hash < 50;
  }
  if (found) {
    return { personId: person.id, name, held: 0, paidToHeir: held, searchFee, found: true,
      basis: 'modelled',
      lines: [`${name} could not be found at first; the ${money(S, searchFee)} search (modelled) found them, and their ${money(S, held)} share is paid to them.`] };
  }
  return { personId: person.id, name, held, paidToHeir: 0, searchFee, found: false,
    bonaVacantiaYear: (Number(S.year) || 0) + BONA_VACANTIA_YEARS, basis: 'modelled',
    lines: [`${name} cannot be found, so their ${money(S, held)} share is held unclaimed${searchFee ? ` after a ${money(S, searchFee)} search (modelled)` : ''}; if nobody claims it in ${BONA_VACANTIA_YEARS} years it passes to the state as bona vacantia (modelled), in ${Number(S.year) + BONA_VACANTIA_YEARS}.`] };
}

/* ---- Dormant assets and lost pensions --------------------------------- */
/* Candidates come only from records already in the save: a matured
   certificate (exact principal), the recorded pension pot beside a
   job that ended years ago (exact pot, traced, not cashed early), and
   dormant records on S.estateDepth. Nothing is invented. */
export function dormantCandidates(S) {
  const d = ensureEstateDepth(S);
  const out = [];
  for (const cd of S.money?.certificates || []) {
    const principal = Math.max(0, Math.round(Number(cd.principal) || 0));
    const matured = cd.maturityYear != null
      ? (Number(cd.maturityYear) < S.year || (Number(cd.maturityYear) === S.year && (Number(cd.maturityMonth) || 1) <= S.month))
      : cd.matured === true;
    if (principal > 0 && matured) {
      out.push({ id: `cert:${cd.id || principal}`, kind: 'bank', source: 'certificate',
        label: 'a matured certificate', amount: principal, fee: 0, status: 'recorded' });
    }
  }
  const pot = Math.max(0, Math.round(Number(S.career?.market?.pension?.pot) || 0));
  const oldJob = (S.career?.jobHistory || []).find(j => j && j.endYear
    && S.year - Number(j.endYear) >= 5);
  if (pot > 0 && oldJob && !d.tracedPensionAbs) {
    out.push({ id: 'pension:pot', kind: 'pension', source: 'pension-pot',
      label: `the pension pot from ${oldJob.employer || 'a former employer'}`,
      amount: pot, fee: 0, status: 'recorded' });
  }
  for (const r of d.dormant) {
    if (r.status === 'reclaimed') continue;
    out.push({ id: r.id, kind: r.kind, source: 'recorded', label: r.label || 'a dormant account',
      amount: Math.round(Number(r.amount) || 0),
      fee: r.kind === 'pension' ? 0 : Math.round(eraUsdCost(45, S.country, S.year)),
      status: r.status || 'recorded' });
  }
  return out;
}
/* Recording a dormant account from an old statement. Bounded hard so
   it cannot print money: at most 3 records, a modelled statement cap
   each, and a lifetime reclaim cap, all era-scaled. */
export function recordDormantAsset(S, kind, label, amount) {
  if (!adult(S)) return { ok: false, msg: 'Dormant account records are for an adult.' };
  if (!['bank', 'pension'].includes(kind)) return { ok: false, msg: 'Record a bank account or a pension.' };
  const d = ensureEstateDepth(S);
  const cap = Math.round(eraUsdCost(25000, S.country, S.year));
  const value = Math.round(Number(amount) || 0);
  if (value <= 0) return { ok: false, msg: 'Record the exact amount on the old statement. Nothing was recorded.' };
  if (value > cap)
    return { ok: false, msg: `That is over the modelled statement cap of ${money(S, cap)} for one dormant record. Nothing was recorded.` };
  if (d.dormant.filter(r => r.status !== 'reclaimed').length >= 3)
    return { ok: false, msg: 'Three dormant records are already open. Trace those first.' };
  const cleanLabel = String(label || 'a dormant account').slice(0, 60);
  if (d.dormant.some(r => r.label === cleanLabel && r.status !== 'reclaimed'))
    return { ok: false, msg: 'That dormant record is already open. Nothing changes.' };
  const rec = { id: `dormant:${absNow(S)}:${d.dormant.length}`, kind, label: cleanLabel,
    amount: value, status: 'recorded', recordedAbs: absNow(S) };
  d.dormant.push(rec);
  const msg = `Dormant ${kind === 'pension' ? 'pension' : 'account'} recorded from an old statement: ${cleanLabel}, ${money(S, value)} exactly as recorded. Tracing reclaims that amount and no more.`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg, record: rec };
}
export function traceDormant(S, candidateId) {
  if (!adult(S)) return { ok: false, msg: 'Tracing is for an adult.' };
  const d = ensureEstateDepth(S);
  const cand = dormantCandidates(S).find(c => c.id === candidateId);
  if (!cand)
    return { ok: false, msg: 'No recorded dormant asset matches that. Tracing only reclaims amounts already recorded; nothing is invented and no money was taken.' };
  if (cand.source === 'pension-pot') {
    d.tracedPensionAbs = absNow(S);
    const msg = `Lost pension traced, free (modelled tracing service): ${cand.label} holds ${money(S, cand.amount)} exactly as recorded. It stays in the pension pot until retirement; no cash is paid early.`;
    recordJournal(S, msg, 'money');
    return { ok: true, msg, amount: cand.amount, fee: 0 };
  }
  if (cand.source === 'certificate') {
    const certs = S.money.certificates || [];
    const idx = certs.findIndex(cd => `cert:${cd.id || Math.round(Number(cd.principal) || 0)}` === cand.id);
    if (idx < 0) return { ok: false, msg: 'That certificate is no longer recorded. No money moved.' };
    certs.splice(idx, 1);
    walletMove(S, cand.amount, 'Matured certificate reclaimed', 'money');
    const msg = `Dormant asset reclaimed: ${cand.label} paid ${money(S, cand.amount)} into your cash, the exact recorded principal, with no tracing fee.`;
    recordJournal(S, msg, 'money');
    return { ok: true, msg, amount: cand.amount, fee: 0 };
  }
  const rec = d.dormant.find(r => r.id === cand.id);
  const lifetimeCap = Math.round(eraUsdCost(25000, S.country, S.year));
  if (d.dormantReclaimedTotal + cand.amount > lifetimeCap)
    return { ok: false, msg: `Reclaiming that would pass the modelled lifetime dormant cap of ${money(S, lifetimeCap)}. No money moved.` };
  if ((S.money?.cash || 0) + cand.amount < cand.fee)
    return { ok: false, msg: `The tracing fee is ${money(S, cand.fee)} (modelled) and it cannot be covered. No money moved.` };
  rec.status = 'reclaimed';
  d.dormantReclaimedTotal += cand.amount;
  walletMove(S, cand.amount - cand.fee, `Dormant ${cand.kind} reclaimed`, 'money');
  const msg = cand.fee > 0
    ? `Dormant asset reclaimed: ${cand.label} paid ${money(S, cand.amount)}, the exact recorded amount, less the ${money(S, cand.fee)} tracing fee (modelled), so ${money(S, cand.amount - cand.fee)} reached your cash.`
    : `Lost pension reclaimed: ${cand.label} paid ${money(S, cand.amount)}, the exact recorded amount, with no tracing fee (modelled).`;
  recordJournal(S, msg, 'money');
  return { ok: true, msg, amount: cand.amount, fee: cand.fee };
}

/* ---- Panel ------------------------------------------------------------ */
export function renderEstateDepthCard(S) {
  if (!adult(S)) return '';
  const d = ensureEstateDepth(S);
  const gross = Math.max(0, (S.money?.cash || 0) + (S.money?.savings || 0));
  const q = probateQuote(S, gross);
  const crypto = cryptoHoldings(S);
  const candidates = dormantCandidates(S);
  const missing = missingHeirs(S);
  /* Folded behind a head counting the choices inside, every button
     rendered with its literal data-action (weak-c: no dispatched
     action may be handler-only or dynamic-only). */
  const choices = 7 + (missing.length ? 1 : 0) + (crypto.selfCustody > 0 ? 1 : 0) + candidates.length;
  const cls = active => `btn btn-sm ${active ? 'btn-navy' : ''}`;
  const tick = active => active ? '✓ ' : '';
  return `<details style="border-top:1px dashed var(--line-soft);padding-top:8px;margin-top:8px"><summary><strong>Estate settlement choices</strong> (${choices} choices)</summary>
    <div class="muted ui-mb-2"><strong>Estate settlement:</strong> ${d.probateRoute
      ? esc((d.probateRoute === 'diy' ? q.diy : q.solicitor).words)
      : `No probate route is chosen, so no probate fee is taken in the estate preview. ${esc(q.diy.words)} ${esc(q.solicitor.words)}`}</div>
    <div class="ui-cluster">
      <button class="${cls(d.probateRoute === 'diy')}" data-action="estate-probate-route" data-route="diy">${tick(d.probateRoute === 'diy')}Executor alone (DIY probate)</button>
      <button class="${cls(d.probateRoute === 'solicitor')}" data-action="estate-probate-route" data-route="solicitor">${tick(d.probateRoute === 'solicitor')}Solicitor probate</button>
      <button class="${cls(d.letterOfWishes)}" data-action="estate-letter">${tick(d.letterOfWishes)}${d.letterOfWishes ? 'Letter of wishes recorded' : `Letter of wishes (${money(S, letterOfWishesFee(S))})`}</button>
      <button class="${cls(d.contestChoice === 'settle')}" data-action="estate-contest-choice" data-choice="settle">${tick(d.contestChoice === 'settle')}If contested: settle</button>
      <button class="${cls(d.contestChoice === 'court')}" data-action="estate-contest-choice" data-choice="court">${tick(d.contestChoice === 'court')}If contested: court</button>
      ${missing.length ? `<button class="${cls(d.missingSearch)}" data-action="estate-missing-search">${tick(d.missingSearch)}Search for a missing heir (${money(S, missingSearchFee(S))} from the estate)</button>` : ''}
    </div>
    <div class="muted ui-mb-2" style="margin-top:8px"><strong>Digital legacy:</strong> ${d.digital.social
      ? `social accounts to be ${d.digital.social === 'memorialise' ? 'memorialised' : 'closed'} (recorded free, modelled).`
      : 'no social account wish recorded; recording one is free (modelled).'}${crypto.selfCustody > 0
      ? d.digital.recoveryInstruction
        ? ` Self-custody crypto of ${esc(money(S, crypto.selfCustody))} is reachable through your recovery instruction.`
        : ` Self-custody crypto of ${esc(money(S, crypto.selfCustody))} would be unreachable after your death with no recovery instruction: the key would be lost and that money would pass to nobody (modelled).`
      : ''}</div>
    <div class="ui-cluster">
      <button class="${cls(d.digital.social === 'memorialise')}" data-action="estate-digital-social" data-social="memorialise">${tick(d.digital.social === 'memorialise')}Memorialise social accounts (free)</button>
      <button class="${cls(d.digital.social === 'close')}" data-action="estate-digital-social" data-social="close">${tick(d.digital.social === 'close')}Close social accounts (free)</button>
      ${crypto.selfCustody > 0 ? `<button class="${cls(d.digital.recoveryInstruction)}" data-action="estate-digital-recovery">${tick(d.digital.recoveryInstruction)}${d.digital.recoveryInstruction ? 'Recovery instruction held' : `Recovery instruction (${money(S, digitalRecoveryFee(S))})`}</button>` : ''}
    </div>
    <div class="muted ui-mb-2" style="margin-top:8px"><strong>Dormant assets and lost pensions:</strong> ${candidates.length
      ? candidates.map(c => `${esc(c.label)}: ${esc(money(S, c.amount))} recorded${c.fee ? `, tracing fee ${esc(money(S, c.fee))} (modelled)` : ', no tracing fee'}`).join('; ') + '. Tracing reclaims the exact recorded amount and no more.'
      : 'none recorded. Tracing only reclaims amounts already recorded in this save; nothing is invented.'}</div>
    ${candidates.length ? `<div class="ui-cluster">${candidates.map(c =>
      `<button class="btn btn-sm" data-action="estate-dormant-trace" data-id="${esc(c.id)}">Trace ${esc(c.label)}</button>`).join('')}</div>` : ''}
  </details>`;
}
