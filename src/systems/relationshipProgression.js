import{hashSeed,clamp,randInt}from'../core/rng.js';
import{recordJournal,walletMove,getCoupleForSpouse,getCoupleForPartner,setCoupleStage,createPerson}from'../core/schema.js';
import{eraLocalCost}from'../data/economy.js';
import{getCountry,formatMoney}from'../data/countries.js';
import{getMarriageProfile}from'../data/visasAndMarriage.js';
import{personMind,rememberChoice,setTryingWithSpouse}from'./personMind.js';
import{recordMemory}from'./npcMemory.js';

/* ============================================================================
   Weak22-A — relationship integrity residuals.

   Before this, infidelity ran one way only: a spouse could secretly start
   an affair (weak17-A gave it a discovery spread), but the player had no
   recorded path at all — meeting anyone while married, engaged, cohabiting
   or dating was simply refused, so there was nothing to continue, confess
   or end, no evidence, nobody for it to spread to, no reaction from the
   person betrayed, and a divorce case recorded no grounds. A spouse's
   affair likewise could never be confessed, never be asked to end, left
   no evidence record, and never spread beyond the player.

   GAME DESIGN (mine, modelled, unsourced — no explicit content anywhere;
   this is recorded state and consequences only):
   - One affair record on S.relationshipIntegrity.playerAffair, naming the
     other person, who the player is committed to, meetings, money spent,
     evidence, suspicion and exactly who knows. An old save has no such
     record and none is invented for it.
   - Meeting/continuing costs a modelled evening (a share of one adult's
     monthly food basket, the courtship-date owner shape); the quote the
     button prints is the charge, and no cash means no meeting, never a
     free one. The other person can refuse a committed player, and a
     refusal cannot be rerolled for two months.
   - Evidence accumulates from what actually happened — app messages,
     being seen, the spending ledger, someone telling — suspicion rises
     per committed person at different rates, discovery is a threshold
     crossed at a modelled pace, and knowledge then spreads one named
     relative or friend a month. Confession is softer than discovery.
   - The betrayed person's reaction is read from their own record
     (pride, traditionalism, warmth, trust, affection, resentment, the
     kind of commitment, how long and how it came out): a spouse may
     separate and later file on recorded grounds, a fiancé(e)'s consent
     standing reads the betrayal, a live-in partner may move out, a
     dating partner may end the courtship. Cheating adds no money
     penalty to a settlement — that rule already stood and still stands.
   ========================================================================== */

const nowAbs = S => S.year * 12 + S.month;
const AFFAIR_STATUSES = ['hidden', 'suspected', 'discovered', 'confessed', 'ended'];

/* Who the player is committed to right now, from the records that already
   exist. A separated spouse is still a spouse until a divorce is final;
   the kind says so, and the reaction reads it more mildly. */
export function commitmentStanding(S) {
  const out = [];
  for (const id of S.relations?.spouseIds || []) {
    const sp = S.people?.[id];
    if (sp?.alive) out.push({ person: sp, kind: sp.relationshipProgress?.stage === 'separated' ? 'separated_spouse' : 'spouse' });
  }
  const partner = S.relations?.partnerId ? S.people?.[S.relations.partnerId] : null;
  if (partner?.alive && !out.some(c => c.person.id === partner.id)) {
    const kind = S.marriage?.engagement?.partnerId === partner.id ? 'engaged'
      : partner.relationLabel === 'Live-In Partner' ? 'cohabiting' : 'dating';
    out.push({ person: partner, kind });
  }
  return out;
}
const commitmentWord = kind => ({
  spouse: 'married to', separated_spouse: 'still legally married to',
  engaged: 'engaged to', cohabiting: 'living with', dating: 'seeing',
}[kind] || 'committed to');

/* Old-save guard: a record written before a field existed is completed
   with neutral defaults — no evidence, nobody knows, the clock starts at
   load rather than inventing a start date in the past. Nothing here
   creates an affair where none was recorded. */
export function normalizePlayerAffair(S) {
  const box = S.relationshipIntegrity;
  if (!box || typeof box !== 'object') return null;
  if (!Array.isArray(box.history)) box.history = [];
  const a = box.playerAffair;
  if (!a || typeof a !== 'object') { box.playerAffair = null; return null; }
  if (!AFFAIR_STATUSES.includes(a.status)) a.status = 'hidden';
  if (!Number.isFinite(a.startedAt)) { a.startedAt = nowAbs(S); a.startedAtRecorded = false; }
  if (!Number.isFinite(a.lastMetAt)) a.lastMetAt = a.startedAt;
  if (!Number.isFinite(a.meetings)) a.meetings = 0;
  if (!Number.isFinite(a.spentLocal)) a.spentLocal = 0;
  if (!Array.isArray(a.evidence)) a.evidence = [];
  if (!Array.isArray(a.knownBy)) a.knownBy = [];
  if (!a.suspicionBy || typeof a.suspicionBy !== 'object') a.suspicionBy = {};
  if (!a.reactionBy || typeof a.reactionBy !== 'object') a.reactionBy = {};
  if (!Array.isArray(a.committedTo)) a.committedTo = [];
  return a;
}
export function activePlayerAffair(S) {
  const a = normalizePlayerAffair(S);
  return a && a.status !== 'ended' ? a : null;
}
/* The last affair, active or ended, for grounds and the panel's memory. */
export function lastPlayerAffair(S) { return normalizePlayerAffair(S); }

function polygamyOpen(S, committed) {
  if (!committed.length || committed.some(c => c.kind !== 'spouse' && c.kind !== 'separated_spouse')) return false;
  const prof = getMarriageProfile(S.country, S.year);
  return !!(prof.polygamyAllowedForMuslimMen && S.player.gender === 'm'
    && S.player.religion === 'muslim' && committed.length < 4);
}

export function playerAffairStanding(S) {
  const committed = commitmentStanding(S);
  const affair = activePlayerAffair(S);
  const last = lastPlayerAffair(S);
  const declinedAt = S.relationshipIntegrity?.lastDeclinedAt;
  const declineWait = Number.isFinite(declinedAt) ? Math.max(0, 2 - (nowAbs(S) - declinedAt)) : 0;
  let canMeet = true, reason = '';
  if ((S.player?.age ?? 0) < 18) { canMeet = false; reason = 'Relationships open at age 18.'; }
  else if (!committed.length) {
    canMeet = false;
    reason = 'You are not committed to anyone. Meeting someone new is ordinary dating, on the meeting buttons above.';
  } else if (affair) {
    canMeet = false;
    const other = S.people?.[affair.personId];
    reason = `You are already seeing ${other?.firstName || 'someone'} in secret. End that first.`;
  } else if (polygamyOpen(S, committed)) {
    canMeet = false;
    reason = 'The law here allows you another wife openly. Use the meeting buttons above; a secret arrangement is not the lawful path.';
  } else if (declineWait > 0) {
    canMeet = false;
    reason = `The last person you approached said no. Give it ${declineWait} more month${declineWait === 1 ? '' : 's'}.`;
  }
  return { committed, affair, last, canMeet, reason, declineWait };
}

/* ONE owner for what a secret meeting costs, read by the button and the
   charge. MODELLED: the same food-basket share a date out costs. */
export function playerAffairQuote(S) {
  const basket = getCountry(S.country).monthlyBasket2026.foodAdult;
  const cost = Math.max(1, Math.round(eraLocalCost(basket * 0.35, S.country, S.year)));
  return { modelled: true, cost, affordable: (S.money?.cash ?? 0) >= cost };
}

function integrityBox(S) {
  if (!S.relationshipIntegrity || typeof S.relationshipIntegrity !== 'object') {
    S.relationshipIntegrity = { playerAffair: null, history: [], lastDeclinedAt: null };
  }
  if (!Array.isArray(S.relationshipIntegrity.history)) S.relationshipIntegrity.history = [];
  return S.relationshipIntegrity;
}

function endPlayerAffairRecord(S, a, reason, line) {
  a.status = 'ended'; a.endedAt = nowAbs(S); a.endedReason = reason;
  const other = S.people?.[a.personId];
  if (other) { other.affairPartner = false; }
  const box = integrityBox(S);
  box.history.unshift({
    personId: a.personId, startedAt: a.startedAt, endedAt: a.endedAt,
    meetings: a.meetings, spentLocal: a.spentLocal, endedReason: reason,
    knownBy: [...a.knownBy],
  });
  box.history = box.history.slice(0, 12);
  if (line) recordJournal(S, line, 'relationship');
}

/* How hard the truth lands on one committed person, from their record.
   Confession is softer than being found out; a long affair, a proud or
   traditional person, and a marriage or engagement all weigh more. */
function betrayalScore(S, person, kind, a, how) {
  const t = person.traits || {};
  let score = { spouse: 46, engaged: 44, cohabiting: 40, dating: 34, separated_spouse: 22 }[kind] ?? 34;
  score += Math.min(18, (a.meetings || 0) * 2);
  score += Math.round(((t.pride ?? 50) - 50) * 0.35);
  score += Math.round(((t.traditionalism ?? 50) - 50) * 0.3);
  score -= Math.round(((t.warmth ?? 50) - 50) * 0.25);
  score += Math.round(((person.rel?.resentment ?? 0)) * 0.15);
  if (how === 'confessed') score -= 14;
  if (a.channel === 'app') score += 3; /* the messages were there to be read */
  return score;
}

/* The reaction itself, once per committed person. Returns the kind. */
function applyBetrayalReaction(S, person, kind, a, how) {
  if (a.reactionBy[person.id]) return a.reactionBy[person.id].kind;
  const other = S.people?.[a.personId];
  const score = betrayalScore(S, person, kind, a, how);
  const trustHit = Math.round(clamp(score * 0.7, 12, 45));
  const affectionHit = Math.round(clamp(score * 0.55, 8, 38));
  person.rel.trust = clamp(person.rel.trust - trustHit);
  person.rel.affection = clamp(person.rel.affection - affectionHit);
  person.rel.respect = clamp((person.rel.respect ?? 50) - Math.round(trustHit * 0.5));
  person.rel.resentment = clamp((person.rel.resentment ?? 0) + Math.round(clamp(score * 0.6, 10, 42)));
  recordMemory(S, person, 'betrayal',
    how === 'confessed'
      ? `You confessed you had been seeing ${other?.firstName || 'someone else'} in secret.`
      : `Found out you had been seeing ${other?.firstName || 'someone else'} in secret.`,
    { weight: 4 });
  let reaction;
  if (kind === 'spouse' || kind === 'separated_spouse') {
    const r = person.relationshipProgress ??= { stage: 'together' };
    if (kind === 'spouse' && score >= 62) {
      reaction = 'separate';
      r.stage = 'separated'; r.separatedBy = 'spouse'; r.separatedAt = nowAbs(S);
      r.separationReason = 'player_affair';
      person.householdWith = person.id;
      setTryingWithSpouse(S, person.id, false);
      const m = personMind(S, person);
      if (m.pending && ['kids', 'no_kids', 'boundary'].includes(m.pending.kind)) m.pending = null;
      recordJournal(S, `${person.firstName} moved out after ${how === 'confessed' ? 'your confession' : 'finding out about the affair'}. You are separated, and the affair is on the record as grounds if a divorce is filed.`, 'family');
    } else {
      reaction = score >= 44 ? 'demand_end' : 'hurt_stay';
      recordJournal(S, reaction === 'demand_end'
        ? `${person.firstName} said the affair ends now or the marriage does. Trust fell hard, and it is on the record as grounds if a divorce is filed.`
        : `${person.firstName} was hurt and angry, and stayed. Trust will take a long time to rebuild.`, 'family');
    }
  } else if (kind === 'engaged') {
    reaction = score >= 62 ? 'consent_collapsing' : 'demand_end';
    recordJournal(S, `${person.firstName} ${how === 'confessed' ? 'heard your confession' : 'found out about the affair'} before the wedding. The engagement is under real strain now; consent may not survive to the wedding.`, 'relationship');
  } else if (kind === 'cohabiting') {
    if (score >= 58) {
      reaction = 'move_out';
      person.relationLabel = 'Romantic Partner';
      person.householdWith = person.id;
      if (S.marriage) S.marriage.householdSplit = 'proportional';
      recordJournal(S, `${person.firstName} moved out after ${how === 'confessed' ? 'your confession' : 'finding out about the affair'}. You are still seeing each other, but you no longer live together.`, 'relationship');
    } else {
      reaction = 'demand_end';
      recordJournal(S, `${person.firstName} said the affair ends now or living together does.`, 'relationship');
    }
  } else { /* dating */
    if (score >= 58) {
      reaction = 'end_courtship';
      const couple = getCoupleForPartner(S, person.id);
      if (couple) { setCoupleStage(S, couple, 'ended'); couple.endedReason = 'player_affair'; }
      if (S.relations.partnerId === person.id) S.relations.partnerId = null;
      if (S.marriage && !(S.relations.spouseIds || []).some(id => S.people[id]?.alive)) S.marriage.status = 'single';
      person.role = 'ex_partner'; person.relationLabel = 'Former Partner'; person.householdWith = person.id;
      if (person.waliId) S.relations.inLawIds = (S.relations.inLawIds || []).filter(id => id !== person.waliId);
      person.courtship = person.courtship || { startedAt: nowAbs(S), lastTimeAt: nowAbs(S), deferrals: 0, history: [], serial: 0 };
      person.courtship.endedAt = nowAbs(S); person.courtship.endedReason = 'player_affair';
      person.courtship.pending = null;
      (person.courtship.history ||= []).push({ kind: 'player_affair', at: nowAbs(S) });
      recordJournal(S, `${person.firstName} ended the relationship after ${how === 'confessed' ? 'your confession' : 'finding out about the affair'}.`, 'relationship');
    } else {
      reaction = 'demand_end';
      recordJournal(S, `${person.firstName} said the affair ends now or the relationship does.`, 'relationship');
    }
  }
  a.reactionBy[person.id] = { kind: reaction, at: nowAbs(S), how, score };
  if (!a.knownBy.includes(person.id)) a.knownBy.push(person.id);
  return reaction;
}

/* The truth reaches every committed person at once — a confession told to
   a spouse is not a secret kept from a fiancée beside the marriage. */
function revealPlayerAffair(S, a, how, evidenceKind) {
  const committed = commitmentStanding(S);
  a.status = how === 'confessed' ? 'confessed' : 'discovered';
  if (how === 'confessed') a.confessedAt = nowAbs(S); else a.discoveredAt = nowAbs(S);
  a.evidence.push({ kind: evidenceKind, at: nowAbs(S), strength: how === 'confessed' ? 100 : 80, knownBy: committed.map(c => c.person.id) });
  const other = S.people?.[a.personId];
  for (const c of committed) {
    a.suspicionBy[c.person.id] = 100;
    applyBetrayalReaction(S, c.person, c.kind, a, how);
  }
  S.player.vitals.stress = clamp(S.player.vitals.stress + (how === 'confessed' ? 4 : 8));
  S.player.vitals.happiness = clamp(S.player.vitals.happiness - (how === 'confessed' ? 5 : 9));
  return committed;
}

export function playerAffairAction(S, action, channel = 'social') {
  const standing = playerAffairStanding(S);
  const { committed, affair } = standing;
  if (action === 'meet') {
    if (!standing.canMeet) return { ok: false, msg: standing.reason };
    if (!['social', 'app'].includes(channel)) {
      return { ok: false, msg: 'Meet through friends or work, or on a dating app where the era has them. Family introductions are not a door to a secret.' };
    }
    if (channel === 'app' && S.year < 2012) {
      return { ok: false, msg: `There are no dating apps in ${S.year}. Meet through friends or work.` };
    }
    const quote = playerAffairQuote(S);
    if (!quote.affordable) {
      return { ok: false, msg: `An evening out costs ${formatMoney(quote.cost, S.country)} (modelled) and you hold ${formatMoney(S.money.cash, S.country)} in cash. Nothing was arranged and nothing was charged.` };
    }
    const targetGender = S.player.gender === 'm' ? 'f' : 'm';
    const age = Math.min(90, Math.max(18, S.player.age + randInt(S, -4, 4)));
    const other = createPerson(S, {
      gender: targetGender, age, role: 'friend', relationLabel: 'Acquaintance',
      nationality: S.country, citizenships: [S.country], residenceCountry: S.country, city: S.city,
      affection: 58, trust: 50, respect: 52,
    });
    S.people[other.id] = other;
    /* The other person has a say, knowing the player is committed. A
       traditional or very reliable person usually refuses; the refusal is
       recorded and cannot be rerolled for two months. */
    const trad = other.traits?.traditionalism ?? 50;
    const relia = other.traits?.reliability ?? 50;
    const declineRoll = hashSeed(`${S.seed}|affair-consent|${other.id}|${nowAbs(S)}`) % 100;
    const declineChance = clamp(Math.round((trad - 45) * 0.9 + (relia - 55) * 0.4 + 18), 5, 85);
    if (declineRoll < declineChance) {
      integrityBox(S).lastDeclinedAt = nowAbs(S);
      recordJournal(S, `You approached ${other.fullName}, who knew you are ${commitmentWord(committed[0].kind)} ${committed[0].person.firstName} and said no, clearly. Nothing began.`, 'relationship');
      return { ok: false, declined: true, person: other, msg: `${other.firstName} said no. They knew you are ${commitmentWord(committed[0].kind)} ${committed[0].person.firstName}, and that was the end of it.` };
    }
    walletMove(S, -quote.cost, `Evening out with ${other.firstName} (modelled cost)`, 'family');
    other.affairPartner = true;
    other.rel.affection = clamp(other.rel.affection + 6);
    const a = {
      personId: other.id, channel, status: 'hidden',
      startedAt: nowAbs(S), startedAtRecorded: true, lastMetAt: nowAbs(S),
      meetings: 1, spentLocal: quote.cost, country: S.country,
      committedTo: committed.map(c => ({ id: c.person.id, kind: c.kind })),
      evidence: [], knownBy: [], suspicionBy: {}, reactionBy: {},
    };
    integrityBox(S).playerAffair = a;
    S.player.vitals.stress = clamp(S.player.vitals.stress + 3);
    recordJournal(S, `You started seeing ${other.fullName} in secret, while ${commitmentWord(committed[0].kind)} ${committed[0].person.firstName}. The evening cost ${formatMoney(quote.cost, S.country)} (modelled). Nobody else knows yet, and it may not stay that way.`, 'relationship');
    return { ok: true, person: other, affair: a, msg: `You are seeing ${other.firstName} in secret. The evening cost ${formatMoney(quote.cost, S.country)} (modelled).` };
  }
  if (!affair) return { ok: false, msg: 'There is no secret relationship to act on.' };
  const other = S.people?.[affair.personId];
  if (action === 'continue') {
    if (!other?.alive) return { ok: false, msg: 'That person is no longer alive. The secret relationship is over.' };
    if (affair.lastMetAt === nowAbs(S)) return { ok: false, msg: `You already met ${other.firstName} this month.` };
    const quote = playerAffairQuote(S);
    if (!quote.affordable) {
      return { ok: false, msg: `An evening out costs ${formatMoney(quote.cost, S.country)} (modelled) and you hold ${formatMoney(S.money.cash, S.country)} in cash. You did not meet and nothing was charged.` };
    }
    walletMove(S, -quote.cost, `Evening out with ${other.firstName} (modelled cost)`, 'family');
    affair.meetings += 1; affair.lastMetAt = nowAbs(S); affair.spentLocal += quote.cost;
    other.rel.affection = clamp(other.rel.affection + 4);
    other.rel.trust = clamp(other.rel.trust + 2);
    S.player.vitals.stress = clamp(S.player.vitals.stress + 2);
    /* Continuing after being found out, or after confessing, is a second
       betrayal on top of the first and the record says so. */
    const known = affair.status === 'discovered' || affair.status === 'confessed';
    if (known) {
      for (const c of committed) {
        if (!affair.knownBy.includes(c.person.id)) continue;
        c.person.rel.trust = clamp(c.person.rel.trust - 6);
        c.person.rel.resentment = clamp((c.person.rel.resentment ?? 0) + 8);
      }
      affair.evidence.push({ kind: 'continued_after_known', at: nowAbs(S), strength: 100, knownBy: [...affair.knownBy] });
    }
    recordJournal(S, known
      ? `You met ${other.firstName} again even though the affair is known. The evening cost ${formatMoney(quote.cost, S.country)} (modelled), and the people who know will not read it as a mistake.`
      : `You met ${other.firstName} again in secret. The evening cost ${formatMoney(quote.cost, S.country)} (modelled); ${affair.meetings} meetings are on the record now.`, 'relationship');
    return { ok: true, affair, msg: `You met ${other.firstName}. The evening cost ${formatMoney(quote.cost, S.country)} (modelled).` };
  }
  if (action === 'confess') {
    if (affair.status === 'confessed') return { ok: false, msg: 'You have already confessed. What remains is to end it or face what continuing means.' };
    if (!committed.length) return { ok: false, msg: 'There is nobody you are committed to left to confess to.' };
    const wasDiscovered = affair.status === 'discovered';
    revealPlayerAffair(S, affair, 'confessed', 'confession');
    recordJournal(S, wasDiscovered
      ? `You admitted the affair with ${other?.firstName || 'the other person'} instead of denying what was already known.`
      : `You confessed to ${committed.map(c => c.person.firstName).join(' and ')} that you have been seeing ${other?.firstName || 'someone else'} in secret. It came from you, not from evidence, and that counted for something — not everything.`, 'family');
    return { ok: true, affair, msg: `You confessed. ${committed.map(c => c.person.firstName).join(' and ')} now know${committed.length === 1 ? 's' : ''} about ${other?.firstName || 'the affair'}.` };
  }
  if (action === 'end') {
    const known = affair.status === 'discovered' || affair.status === 'confessed';
    if (other?.alive) {
      other.rel.affection = clamp(other.rel.affection - (affair.meetings >= 6 ? 18 : 10));
      other.rel.resentment = clamp((other.rel.resentment ?? 0) + (affair.meetings >= 6 ? 16 : 8));
      recordMemory(S, other, 'affair_ended', 'You ended the secret relationship.', { weight: 3 });
    }
    if (known) {
      for (const c of committed) {
        if (!affair.knownBy.includes(c.person.id)) continue;
        c.person.rel.trust = clamp(c.person.rel.trust + 3);
        c.person.rel.resentment = clamp((c.person.rel.resentment ?? 0) - 3);
      }
    }
    endPlayerAffairRecord(S, affair, 'player_ended',
      `You ended things with ${other?.firstName || 'the other person'}. ${known ? 'The people who knew were told it is over; the record of it stays.' : 'Nobody else ever knew, and the record stays only in your own journal.'}`);
    return { ok: true, affair, msg: `You ended things with ${other?.firstName || 'them'}.` };
  }
  return { ok: false, msg: 'That choice is not available.' };
}

/* Recorded divorce grounds for one spouse, from recorded state only.
   Grounds name who did what; they never move money. */
export function divorceGroundsFor(S, spouseId) {
  const sp = S.people?.[spouseId];
  const grounds = [];
  const a = lastPlayerAffair(S);
  if (a && a.knownBy.includes(spouseId)) {
    grounds.push({
      kind: 'adultery_player', by: 'player',
      label: `${sp?.firstName || 'Your spouse'} knows you had an affair${a.confessedAt ? ', because you confessed it' : ', because it was discovered'}; that is recorded as grounds.`,
      evidence: a.evidence.map(e => e.kind),
    });
  }
  const sa = sp?.relationshipProgress?.affair;
  if (sa && ['discovered', 'discussed', 'confessed'].includes(sa.status)) {
    grounds.push({
      kind: 'adultery_spouse', by: 'spouse',
      label: `${sp.firstName}'s affair is ${sa.status === 'confessed' ? 'confessed' : 'known'} and recorded as grounds.`,
      evidence: (sa.evidence || []).map(e => e.kind),
    });
  }
  const r = sp?.relationshipProgress;
  if (r?.stage === 'separated' && Number.isFinite(r.separatedAt)) {
    const months = Math.max(0, nowAbs(S) - r.separatedAt);
    grounds.push({
      kind: 'separation', by: r.separatedBy || 'mutual',
      label: `You have lived apart for ${months} month${months === 1 ? '' : 's'}${r.separationReason === 'player_affair' ? ', since the affair came out' : ''}.`,
      evidence: [],
    });
  }
  if (!grounds.length) {
    grounds.push({ kind: 'breakdown', by: 'player', label: 'No affair or separation is on the record; this filing stands on the breakdown of the marriage.', evidence: [] });
  }
  return grounds;
}

export function relationshipAction(S,spouseId,action){
 const sp=S.people[spouseId];if(!sp?.alive||!S.relations.spouseIds.includes(spouseId))return{ok:false,msg:'No active marriage.'};
 const r=sp.relationshipProgress??={stage:'together'};
 if(action==='separate'){if(r.stage==='separated')return{ok:false,msg:'Already separated.'};r.stage='separated';r.separatedBy='player';r.separatedAt=nowAbs(S);sp.householdWith=sp.id;setTryingWithSpouse(S,sp.id,false);{const m=personMind(S,sp);if(m.pending&&['kids','no_kids','boundary'].includes(m.pending.kind))m.pending=null;}recordJournal(S,`You and ${sp.firstName} separated. Shared income stopped.`,'family');return{ok:true,msg:'Separated'};}
 if(action==='counsel'){const key=nowAbs(S);if(r.lastCounsel===key)return{ok:false,msg:'Next session available next month.'};if(r.courtCase)return{ok:false,msg:'A divorce case is already filed.'};if(sp.residenceCountry!==S.country)return{ok:false,msg:sp.firstName+' lives in another country; joint talking help needs you in the same place.'};const fee=eraLocalCost(getCountry(S.country).healthcare.checkup2026,S.country,S.year);if(S.money.cash<fee)return{ok:false,msg:'Not enough cash for talking help.'};walletMove(S,-fee,'Couple talking help','family');r.lastCounsel=key;r.sessions=(r.sessions||0)+1;const gain=r.sessions>3?3:6;sp.rel.trust=clamp(sp.rel.trust+gain);sp.rel.affection=clamp(sp.rel.affection+Math.ceil(gain/2));rememberChoice(S,sp,'counsel','attended');recordJournal(S,`You and ${sp.firstName} went to talking help.`,'family');return{ok:true,msg:'Talking help done'};}
 if(action==='reconcile'){if(r.stage!=='separated'||r.courtCase)return{ok:false,msg:'Making peace is not possible now.'};if(sp.rel.trust<60||sp.rel.affection<55)return{ok:false,msg:sp.firstName+' is not ready to reconcile.'};r.stage='together';sp.householdWith='player';r.affair=null;delete r.separationReason;recordJournal(S,`You and ${sp.firstName} agreed to reconcile.`,'family');return{ok:true,msg:'Reconciled'};}
 if(action==='discuss'){if(!r.affair||!['discovered','confessed'].includes(r.affair.status))return{ok:false,msg:'No confirmed affair to discuss.'};const confessed=r.affair.status==='confessed';r.affair.status='discussed';sp.rel.trust=clamp(sp.rel.trust-(confessed?14:20));S.player.vitals.happiness=clamp(S.player.vitals.happiness-12);recordJournal(S,confessed?`${sp.firstName} had confessed the affair. You chose to discuss what comes next.`:`${sp.firstName} admitted the affair. You chose to discuss what comes next.`,'family');return{ok:true,msg:confessed?'Affair discussed · Trust −14':'Affair discussed · Trust −20'};}
 /* Weak22-A: asking a spouse to end their affair is their choice, read
    from loyalty, trust and affection — not a button that deletes it. */
 if(action==='ask-end-affair'){
  if(!r.affair||!['discovered','confessed','discussed'].includes(r.affair.status))return{ok:false,msg:'There is no known affair to ask about ending.'};
  if(r.affair.askedToEndAt===nowAbs(S))return{ok:false,msg:`You already asked ${sp.firstName} this month. Give the answer time to mean something.`};
  r.affair.askedToEndAt=nowAbs(S);
  const loyalty=personMind(S,sp).loyalty;
  const willingness=loyalty*0.45+sp.rel.trust*0.3+sp.rel.affection*0.25-(sp.rel.resentment??0)*0.2;
  const roll=hashSeed(`${S.seed}|spouse-affair-end|${spouseId}|${r.affair.startedAt??0}|${nowAbs(S)}`)%100;
  if(roll<willingness){
   r.affair={...r.affair,status:'ended',endedAt:nowAbs(S),endedReason:'spouse_ended_when_asked'};
   sp.rel.trust=clamp(sp.rel.trust+4);sp.rel.resentment=clamp((sp.rel.resentment??0)-4);
   recordJournal(S,`${sp.firstName} agreed to end the affair. It is over, and the record of it stays between you.`,'family');
   return{ok:true,msg:`${sp.firstName} agreed to end the affair.`};
  }
  sp.rel.trust=clamp(sp.rel.trust-6);sp.rel.resentment=clamp((sp.rel.resentment??0)+8);
  r.affair.refusedToEndAt=nowAbs(S);
  recordJournal(S,`${sp.firstName} would not promise to end the affair. That refusal is on the record now, beside the affair itself.`,'family');
  return{ok:true,msg:`${sp.firstName} would not promise to end the affair.`};
 }
 return{ok:false,msg:'Action unavailable.'};
}
export function fileFamilyCase(S,spouseId,mode,options={}){
 const sp=S.people[spouseId];if(!sp)return{ok:false,msg:'Spouse not found.'};const r=sp.relationshipProgress??={stage:'together'};if(r.courtCase)return{ok:false,msg:'Case already filed.'};
 relationshipAction(S,spouseId,'separate');const now=nowAbs(S);const couple0=getCoupleForSpouse(S,spouseId);const lawCountry=couple0?.country||S.country;const waitDays=Number(getMarriageProfile(lawCountry,S.year).fullProfile?.divorce?.waitingPeriodDays?.v)||0;const waitMonths=Math.max(1,Math.ceil(waitDays/30))+(options.contested?3:0);
 /* Weak22-A: the case records who filed and on what recorded grounds.
    Grounds are named, never priced — cheating adds no money penalty. */
 const grounds=divorceGroundsFor(S,spouseId);
 const filedBy=options.filedBy==='spouse'?'spouse':'player';
 r.courtCase={filedAt:now,stage:'filed',dueAt:now+waitMonths,mode,lawCountry,lawCountryRecorded:!!couple0?.country,filedBy,grounds,options:{...options,staged:false,courtApproved:true}};
 const couple=getCoupleForSpouse(S,spouseId);if(couple)couple.separationAt=now;
 recordJournal(S,`Divorce case filed in ${lawCountry.toUpperCase()}${filedBy==='spouse'?` by ${sp.firstName}`:''}. ${options.contested?'Contested hearing':'Agreement'} in about ${waitMonths} month${waitMonths===1?'':'s'}. Grounds on the record: ${grounds.map(g=>g.label).join(' ')}`,'family');return{ok:true,msg:'Case filed · Agreement pending'};
}

/* Who knowledge spreads to next: named family and friends on the record,
   in a stable order, one a month. Nobody is invented to be told. */
function spreadCandidates(S, excludeIds) {
  const rel = S.relations || {};
  const ids = [
    rel.motherId, rel.fatherId,
    ...(rel.siblingIds || []), ...(rel.inLawIds || []), ...(rel.friendIds || []),
    ...(rel.childIds || []).filter(id => (S.people?.[id]?.age ?? 0) >= 18),
  ];
  const seen = new Set(excludeIds);
  return ids.filter(id => id && !seen.has(id) && S.people?.[id]?.alive && (seen.add(id), true));
}

function tickPlayerAffair(S) {
  const a = lastPlayerAffair(S);
  if (!a) return;
  const now = nowAbs(S);
  const other = S.people?.[a.personId];
  const committed = commitmentStanding(S);
  /* Ending a known affair does not un-tell anyone: word keeps spreading
     for six months after it came out, then the story is old news. */
  if (a.status === 'ended') {
    const knownAt = a.confessedAt ?? a.discoveredAt;
    if (knownAt == null || now <= knownAt || now - knownAt > 6 || !other) return;
    const next = spreadCandidates(S, [...a.knownBy, a.personId])[0];
    if (!next) return;
    const person = S.people[next];
    a.knownBy.push(next);
    a.evidence.push({ kind: 'told_by_someone', at: now, strength: 70, knownBy: [next] });
    person.rel.trust = clamp(person.rel.trust - 6);
    person.rel.respect = clamp((person.rel.respect ?? 50) - 8);
    if (S.values) S.values.integrity = clamp((S.values.integrity ?? 60) - 2);
    recordJournal(S, `Word reached ${person.firstName} about the affair with ${other.firstName}, even though it is over. Ending it did not un-tell anyone.`, 'family');
    return;
  }
  if (!other || !other.alive) {
    endPlayerAffairRecord(S, a, 'other_died',
      other ? `${other.firstName} died. The secret relationship ended with that news, and grief had nowhere public to go.` : null);
    return;
  }
  if (!committed.length) {
    endPlayerAffairRecord(S, a, 'commitment_ended',
      `There is no longer anyone you are committed to, so seeing ${other.firstName} is no longer a secret to keep. It does not become a relationship by itself; that would be a new, open choice.`);
    return;
  }
  /* Keep the committed list current: a wedding during the affair makes
     the fiancée a spouse on the same record, not a new secret. */
  a.committedTo = committed.map(c => ({ id: c.person.id, kind: c.kind }));

  if (a.status === 'hidden' || a.status === 'suspected') {
    const monthsSinceMet = now - a.lastMetAt;
    if (monthsSinceMet >= 4) {
      endPlayerAffairRecord(S, a, 'drifted',
        `You had not met ${other.firstName} in ${monthsSinceMet} months, and the secret relationship ended the way neglected things do: quietly, without a scene.`);
      other.rel.affection = clamp(other.rel.affection - 8);
      return;
    }
    /* Evidence and suspicion. MODELLED pace: a live-in or married home
       notices more than a dating partner across town; app messages and
       ledger spending leave traces; not meeting lets suspicion cool. */
    for (const c of committed) {
      const id = c.person.id;
      let level = Number.isFinite(a.suspicionBy[id]) ? a.suspicionBy[id] : 0;
      if (monthsSinceMet >= 2) {
        level = Math.max(0, level - 6);
      } else {
        const home = ['spouse', 'cohabiting', 'engaged'].includes(c.kind) ? 6 : c.kind === 'separated_spouse' ? 2 : 4;
        const traces = (a.channel === 'app' ? 3 : 0) + (a.spentLocal > 0 ? 1 : 0) + Math.min(5, a.meetings);
        const roll = hashSeed(`${S.seed}|player-affair-evidence|${a.personId}|${id}|${a.startedAt}|${now}`) % 11;
        /* Each affair has its own pace of coming out, hashed from its
           record: some are found in a few months, some run far longer. */
        const pace = 0.55 + (hashSeed(`${S.seed}|player-affair-pace|${a.personId}|${a.startedAt}`) % 100) / 100;
        level = clamp(level + (home + traces + roll) * pace);
        const kinds = a.channel === 'app'
          ? ['messages', 'seen_together', 'ledger', 'told_by_someone']
          : ['seen_together', 'ledger', 'told_by_someone', 'unexplained_absence'];
        const kind = kinds[hashSeed(`${S.seed}|player-affair-kind|${a.personId}|${id}|${now}`) % kinds.length];
        if (!a.evidence.some(e => e.at === now && e.knownBy.includes(id))) {
          a.evidence.push({ kind, at: now, strength: Math.round(level), knownBy: [id] });
        }
      }
      a.suspicionBy[id] = Math.round(level);
    }
    const highest = Math.max(0, ...committed.map(c => a.suspicionBy[c.person.id] || 0));
    if (highest >= 70) {
      const evidenceKind = a.evidence.at(-1)?.kind || 'seen_together';
      revealPlayerAffair(S, a, 'discovered', evidenceKind);
      const names = committed.map(c => c.person.firstName).join(' and ');
      recordJournal(S, `${names} found out about ${other.firstName}. The evidence had been building — ${evidenceKind.replaceAll('_', ' ')} — and now it is known, with everything that follows from that.`, 'family');
      return;
    }
    if (highest >= 35 && a.status === 'hidden') {
      a.status = 'suspected';
      const suspicious = committed.filter(c => (a.suspicionBy[c.person.id] || 0) >= 35);
      for (const c of suspicious) c.person.rel.trust = clamp(c.person.rel.trust - 3);
      recordJournal(S, `${suspicious.map(c => c.person.firstName).join(' and ')} ${suspicious.length === 1 ? 'has' : 'have'} started asking questions you are answering too carefully. Nothing is proven yet, and suspicion is its own damage.`, 'relationship');
    } else if (highest < 25 && a.status === 'suspected') {
      a.status = 'hidden';
    }
    return;
  }

  /* Known: knowledge spreads one named person a month, and their regard
     for the player moves with it. The affair record names every one. */
  if (a.status === 'discovered' || a.status === 'confessed') {
    const knownAt = a.confessedAt ?? a.discoveredAt ?? now;
    if (now <= knownAt) return;
    const next = spreadCandidates(S, [...a.knownBy, a.personId, ...committed.map(c => c.person.id)])[0];
    if (!next) return;
    const person = S.people[next];
    a.knownBy.push(next);
    a.evidence.push({ kind: 'told_by_someone', at: now, strength: 70, knownBy: [next] });
    person.rel.trust = clamp(person.rel.trust - 6);
    person.rel.respect = clamp((person.rel.respect ?? 50) - 8);
    if (S.values) S.values.integrity = clamp((S.values.integrity ?? 60) - 2);
    recordJournal(S, `Word reached ${person.firstName} about the affair with ${other.firstName}. It is spreading the way these things do: one person at a time, and never back.`, 'family');
  }
}

/* A spouse who separated over the player's affair, with trust still
   broken months later, files on the recorded grounds. The player had
   the months between to end it, confess fully, or repair trust. */
function tickSpouseFilesOnGrounds(S) {
  const a = lastPlayerAffair(S);
  if (!a) return;
  for (const id of S.relations?.spouseIds || []) {
    const sp = S.people?.[id];
    const r = sp?.relationshipProgress;
    if (!sp?.alive || !r || r.courtCase || r.stage !== 'separated') continue;
    if (r.separationReason !== 'player_affair' || !a.knownBy.includes(id)) continue;
    if (nowAbs(S) - (r.separatedAt ?? nowAbs(S)) < 3) continue;
    if (sp.rel.trust >= 35) continue;
    fileFamilyCase(S, id, 'standard', { filedBy: 'spouse' });
  }
}

export function tickRelationshipProgression(S){
 const ready=[];const now=nowAbs(S);
 tickPlayerAffair(S);
 tickSpouseFilesOnGrounds(S);
 for(const id of S.relations.spouseIds||[]){const sp=S.people[id];if(!sp?.alive)continue;const r=sp.relationshipProgress??={stage:'together'};
 if(r.stage==='together'&&!r.affair&&sp.rel.trust<50&&sp.rel.affection<50&&r.lastEventYear!==S.year){r.lastEventYear=S.year;const loyalty=personMind(S,sp).loyalty;const roll=hashSeed(`${S.seed}|relationship|${id}|${S.year}`)%1000;const risk=loyalty>=75?0:loyalty>=55?10:loyalty>=35?30:60;if(roll<risk){r.affair={startedAt:now,status:'hidden',evidence:[],knownBy:[]};}}
 /* Weak17-A: discovery is not a two-month timer every affair obeys.
    MODELLED: each month carries a chance of it coming out, rising the
    longer it runs, drawn from a hash of the record so the life's random
    stream does not move. And a marriage that genuinely recovers can end
    the affair in secret — the spouse's choice, never journalled, because
    the player never knew. Weak22-A: an old record with no start date
    starts its clock at load, a recovering spouse may confess instead of
    being found out, discovery leaves an evidence record, and knowledge
    spreads to named family afterwards. */
 if(r.affair?.status==='hidden'){
  if(!Number.isFinite(r.affair.startedAt)){r.affair.startedAt=now;r.affair.startedAtRecorded=false;}
  if(!Array.isArray(r.affair.evidence))r.affair.evidence=[];
  if(!Array.isArray(r.affair.knownBy))r.affair.knownBy=[];
  if(sp.rel.trust>=65&&sp.rel.affection>=65){r.affair={...r.affair,status:'ended',endedAt:now,endedReason:'ended_in_secret'};}
  else{const months=now-r.affair.startedAt;
   if(months>=1){
    /* Confession first: a spouse whose bond is recovering but not healed
       may tell the truth themselves. Softer than discovery, and the
       record says which it was. */
    const confessRoll=hashSeed(`${S.seed}|affair-confession|${id}|${r.affair.startedAt}|${now}`)%1000;
    if(sp.rel.trust>=55&&sp.rel.affection>=55&&confessRoll<90){
     r.affair.status='confessed';r.affair.confessedAt=now;
     r.affair.evidence.push({kind:'confession',at:now,strength:100,knownBy:['player']});
     if(!r.affair.knownBy.includes('player'))r.affair.knownBy.push('player');
     sp.rel.trust=clamp(sp.rel.trust-8);
     recordJournal(S,`${sp.firstName} confessed to an affair. It came from ${sp.gender==='f'?'her':'him'}, not from evidence, and that counted for something — not everything.`,'family');
    }else{
     const risk=Math.min(0.65,0.16+0.07*months);
     const roll=hashSeed(`${S.seed}|affair-discovery|${id}|${r.affair.startedAt}|${now}`)%1000;
     if(roll<risk*1000){
      const kinds=['messages','seen_together','told_by_someone','ledger'];
      const kind=kinds[hashSeed(`${S.seed}|affair-evidence|${id}|${r.affair.startedAt}|${now}`)%kinds.length];
      r.affair.status='discovered';r.affair.discoveredAt=now;
      r.affair.evidence.push({kind,at:now,strength:80,knownBy:['player']});
      if(!r.affair.knownBy.includes('player'))r.affair.knownBy.push('player');
      sp.rel.trust=clamp(sp.rel.trust-15);
      recordJournal(S,`You learned that ${sp.firstName} has been having an affair.`,'family');
     }}}}}
 /* Knowledge of a spouse's affair spreads to named family too, once it
    is known and discussed or confessed — one person a month. */
 if(r.affair&&(['discussed','confessed'].includes(r.affair.status)
  ||(r.affair.status==='ended'&&r.affair.endedReason==='spouse_ended_when_asked'&&now-(r.affair.endedAt??now)<=6))){
  if(!Array.isArray(r.affair.knownBy))r.affair.knownBy=['player'];
  if(!Array.isArray(r.affair.evidence))r.affair.evidence=[];
  const knownAt=r.affair.confessedAt??r.affair.discoveredAt??now;
  if(now>knownAt){
   const next=spreadCandidates(S,[...r.affair.knownBy,id])[0];
   if(next){
    r.affair.knownBy.push(next);
    r.affair.evidence.push({kind:'told_by_someone',at:now,strength:70,knownBy:[next]});
    recordJournal(S,`Word reached ${S.people[next].firstName} about ${sp.firstName}'s affair. It is spreading the way these things do: one person at a time.`,'family');
   }}}
 if(r.courtCase){const c=r.courtCase;if(now>=c.dueAt)ready.push({spouseId:id,...c});else if(now>c.filedAt)c.stage=c.options.contested?'hearing pending':'agreement review';}
 }
 return ready;
}
