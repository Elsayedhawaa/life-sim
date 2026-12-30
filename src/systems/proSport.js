/* ============================================================================
   Weak31-C — Professional sport & performance career.
   Before (measured): "athlete" appeared in no system file; football and
   tennis existed only as hobby habits (leisureLife) with a skill and a
   knock risk, and no academy, contract, wage, agent, transfer, ban or
   sporting retirement existed at all. Fame/creator income (civicLife,
   creatorChannel) is a different road and is NOT reused here: image
   rights below never add followers and never read the channel.
   Now, one owner for the sporting life, every figure MODELLED game
   tuning shaped like the real structures, labelled modelled wherever
   printed, no line claims a sourced wage or statute:
   - Six tracks (football, tennis, golf, athletics, boxing, esports
     from a modelled 2005) with academy age gates, a paid trial, and
     a talent draw most entrants lose to: the quote says plainly that
     most academy entrants never earn a full-time pro wage, and the
     test measures the distribution that backs the sentence.
   - Contract offers with level/country/era wage, a short peak and an
     age decline priced into every renewal, an agent fee % named on
     the offer and deducted in settlement, a signing/transfer bonus
     taxed at the marginal rate before it lands, image-rights money
     taxed in the same monthly stack, and a pension/transition-fund
     contribution deducted monthly and paid back after retirement.
   - A full-time contract (lower-league and up) ends the day job by
     name through the real resignation road; semi-pro and academy
     sit beside a day job and say so. Unemployment benefit never
     pays beside a full-time contract.
   - Injury risk by sport and training load, treatment priced with
     the existing health-cover owner, club sick-pay shares by level,
     and a career-ending route with club cover only where the
     contract said so. The injury record is the existing
     S.medical.sportInjury, so physical habits rest too.
   - Doping is an abstract choice only ("a banned shortcut"): no
     method is ever named. It lifts form, and testing can catch it:
     a ban, the contract ended, half of the last year's gross
     earnings clawed back, reputation and sponsors gone. A clean
     career keeps its clean record, named at retirement.
   - Release and free agency with a lower-league/semi-pro fallback
     trial, and retirement into coaching, media or scouting behind
     a licence fee (quote = charge), with the post-career earnings
     drop named in money before any contract is signed.
   Old saves get an empty record; nothing invented, nothing charged.
   ========================================================================== */
import { recordJournal, walletMove } from '../core/schema.js';
import { clamp, chance, rand } from '../core/rng.js';
import { formatMoney } from '../data/countries.js';
import {
  computeMonthlyNetPay, egyptHouseholdFor, eraUsdCost, isPensionCitizen,
} from '../data/economy.js';
import { hobbySkillOf, activeInjury } from './leisureLife.js';
import { adjustReputation, reputationOf, sponsorsPaused } from './civicLife.js';
import { healthCoverShareFor } from './insuranceCompletion.js';
import { resignCurrentJob } from './careerEducationEngine.js';

/* Levels: 0 academy, 1 semi-pro (part-time, day job kept),
   2 lower-league/full-time, 3 professional, 4 top level, 5 star. */
export const PRO_SPORT_LEVEL_WORDS = [
  'academy', 'semi-professional', 'lower-league', 'professional',
  'top-level', 'star',
];
/* wageUsd: modelled 2026 monthly gross anchors by level, before the
   country market, the era money factor and the age curve. prizeShare
   is the part of tennis/golf/athletics pay that rides on results. */
export const PRO_SPORT_TRACKS = {
  football: { label: 'Football', skill: 'football', from: 1960,
    academyMin: 8, academyMax: 16, proAge: 16, peakStart: 24, peakEnd: 29,
    retireAge: 38, decline: 0.13, injuryMonthly: 0.030, careerEndShare: 0.04,
    agentPct: 10, trialUsd: 200, trainingUsd: 120, hoursPerWeek: 16,
    prizeShare: 0, wageUsd: [100, 700, 4000, 25000, 120000, 600000],
    injuryLabels: ['torn hamstring', 'twisted knee', 'broken metatarsal', 'groin strain'] },
  tennis: { label: 'Tennis', skill: 'tennis', from: 1960,
    academyMin: 7, academyMax: 16, proAge: 16, peakStart: 23, peakEnd: 30,
    retireAge: 38, decline: 0.12, injuryMonthly: 0.020, careerEndShare: 0.03,
    agentPct: 12, trialUsd: 300, trainingUsd: 250, hoursPerWeek: 18,
    prizeShare: 0.7, wageUsd: [50, 500, 3000, 20000, 90000, 400000],
    injuryLabels: ['strained shoulder', 'wrist injury', 'ankle sprain', 'back strain'] },
  golf: { label: 'Golf', skill: 'golf', from: 1960,
    academyMin: 9, academyMax: 18, proAge: 18, peakStart: 28, peakEnd: 38,
    retireAge: 50, decline: 0.05, injuryMonthly: 0.008, careerEndShare: 0.02,
    agentPct: 15, trialUsd: 400, trainingUsd: 300, hoursPerWeek: 20,
    prizeShare: 0.7, wageUsd: [50, 600, 3500, 22000, 100000, 450000],
    injuryLabels: ['back strain', 'wrist injury', 'shoulder strain'] },
  athletics: { label: 'Athletics', skill: 'running', from: 1960,
    academyMin: 10, academyMax: 17, proAge: 17, peakStart: 23, peakEnd: 30,
    retireAge: 36, decline: 0.14, injuryMonthly: 0.025, careerEndShare: 0.03,
    agentPct: 10, trialUsd: 150, trainingUsd: 80, hoursPerWeek: 16,
    prizeShare: 0.6, wageUsd: [50, 400, 2000, 10000, 40000, 150000],
    injuryLabels: ['torn hamstring', 'Achilles injury', 'stress fracture', 'calf tear'] },
  boxing: { label: 'Boxing', skill: 'martial', from: 1960,
    academyMin: 12, academyMax: 18, proAge: 18, peakStart: 25, peakEnd: 32,
    retireAge: 40, decline: 0.12, injuryMonthly: 0.045, careerEndShare: 0.08,
    agentPct: 15, trialUsd: 150, trainingUsd: 100, hoursPerWeek: 18,
    prizeShare: 0.4, wageUsd: [0, 500, 2500, 15000, 80000, 500000],
    injuryLabels: ['broken hand', 'cut that needs stitches', 'rib injury', 'shoulder injury'] },
  esports: { label: 'Esports', skill: 'gaming', from: 2005,
    academyMin: 13, academyMax: 18, proAge: 16, peakStart: 19, peakEnd: 25,
    retireAge: 30, decline: 0.16, injuryMonthly: 0.006, careerEndShare: 0.02,
    agentPct: 10, trialUsd: 100, trainingUsd: 60, hoursPerWeek: 20,
    prizeShare: 0.3, wageUsd: [50, 600, 3000, 12000, 50000, 200000],
    injuryLabels: ['wrist strain', 'back strain', 'eye strain'] },
};
/* Modelled market size by country, then by sport inside it. A star
   wage in a small market is a small-market star wage; the shape is
   disclosed, the numbers are tuning, not a sourced table. */
const MARKET = { egy: 0.18, sau: 0.55, uae: 0.50, gbr: 1.0, usa: 1.15,
  deu: 0.95, can: 0.70, aus: 0.65, nld: 0.80, fra: 0.95, jpn: 0.70,
  ita: 0.90, sgp: 0.35, bra: 0.75, ind: 0.30, che: 0.75, swe: 0.60, tur: 0.70 };
const SPORT_MARKET = {
  football: { bra: 1.3, tur: 1.1, usa: 0.7, can: 0.6, aus: 0.7, ind: 0.5, sgp: 0.6, sau: 1.4, uae: 1.3, egy: 1.6 },
  tennis: { fra: 1.2, che: 1.2, aus: 1.2, usa: 1.2, gbr: 1.1 },
  golf: { usa: 1.4, gbr: 1.1, sau: 1.2, uae: 1.2, jpn: 1.1 },
  athletics: { usa: 1.3, jpn: 1.1, deu: 1.1, fra: 1.1 },
  boxing: { usa: 1.3, gbr: 1.2, sau: 1.3, egy: 0.8 },
  esports: { usa: 1.2, deu: 1.1, fra: 1.1, sgp: 1.2, sau: 1.1, bra: 1.1, ind: 0.8 },
};
/* Sport money grew far faster than prices: a 1960 professional was
   paid like a skilled worker, a 2026 star is not. Modelled factor
   on top of the era price index eraUsdCost already applies. */
const ERA_MONEY = [[1960, 0.05], [1975, 0.09], [1990, 0.20], [2000, 0.45],
  [2010, 0.70], [2026, 1.0]];
export function sportEraMoneyFactor(year) {
  const y = Number(year) || 2026;
  if (y <= ERA_MONEY[0][0]) return ERA_MONEY[0][1];
  for (let i = 1; i < ERA_MONEY.length; i++) {
    if (y <= ERA_MONEY[i][0]) {
      const [y0, f0] = ERA_MONEY[i - 1], [y1, f1] = ERA_MONEY[i];
      return f0 + (f1 - f0) * (y - y0) / (y1 - y0);
    }
  }
  return 1;
}
export const TRANSITION_PCT = 5; /* of gross, deducted monthly (modelled) */
export const POST_CAREER_KINDS = {
  coaching: { label: 'Coaching', licenceUsd: 2500, shareOfPeak: 0.16, minLevel: 1 },
  media: { label: 'Media work', licenceUsd: 800, shareOfPeak: 0.20, minLevel: 3 },
  scouting: { label: 'Scouting', licenceUsd: 1500, shareOfPeak: 0.12, minLevel: 2 },
};
const nowAt = S => S.year * 12 + S.month;
const money = (S, v) => formatMoney(Math.round(v), S.country);
const monthsWord = n => `${n} month${n === 1 ? '' : 's'}`;
const ageOf = S => Number(S.player?.age) || 0;

export function normalizeProSport(S) {
  if (!S.proSport || typeof S.proSport !== 'object' || Array.isArray(S.proSport))
    S.proSport = {};
  const p = S.proSport;
  if (p.track && !PRO_SPORT_TRACKS[p.track]) { S.proSport = {}; return S.proSport; }
  if (p.stage && !['academy', 'contract', 'free_agent', 'released', 'retired'].includes(p.stage))
    p.stage = p.track ? 'released' : null;
  for (const k of ['talent', 'form'])
    if (p[k] != null) p[k] = clamp(Number(p[k]) || 0);
  for (const k of ['transitionFund', 'careerEarningsGross', 'peakMonthlyGross',
    'recentGross12', 'cleanMonths', 'banMonthsLeft', 'bans', 'monthsInStage',
    'freeAgentMonths', 'transitionMonthsLeft', 'transitionMonthly'])
    if (p[k] != null) p[k] = Math.max(0, Number(p[k]) || 0);
  const badOffer = o => !o || typeof o !== 'object' || !PRO_SPORT_TRACKS[o.track]
    || !Number.isFinite(o.level) || o.level < 1 || o.level > 5
    || !Number.isFinite(o.monthlyGross) || o.monthlyGross < 0
    || !Number.isFinite(o.months) || o.months < 1;
  if (p.offer && badOffer(p.offer)) p.offer = null;
  if (p.contract && (badOffer(p.contract) || !Number.isFinite(p.contract.monthsLeft)
      || p.contract.monthsLeft < 1)) {
    p.contract = null;
    if (p.stage === 'contract') p.stage = 'free_agent';
  }
  if (p.postCareer && (!POST_CAREER_KINDS[p.postCareer.kind]
      || !Number.isFinite(p.postCareer.monthlyGross) || p.postCareer.monthlyGross < 0))
    p.postCareer = null;
  if (!['light', 'normal', 'hard'].includes(p.trainingLoad)) p.trainingLoad = 'normal';
  if (!['clean', 'shortcut'].includes(p.dopingStance)) p.dopingStance = 'clean';
  return p;
}
const rec = S => normalizeProSport(S);
export function proSportFullTime(S) {
  const p = rec(S);
  return !!(p.stage === 'contract' && p.contract && p.contract.level >= 2
    && !(p.banMonthsLeft > 0));
}

/* Talent is drawn once, at academy entry, skewed hard: most entrants
   are ordinary. Hobby skill and fitness tilt the draw, they do not
   buy the top of it. Potential is the level that talent can reach. */
export function potentialLevelFor(talent) {
  const t = Number(talent) || 0;
  return t >= 97.5 ? 5 : t >= 93 ? 4 : t >= 84 ? 3 : t >= 72 ? 2 : t >= 60 ? 1 : 0;
}
export function talentWord(talent) {
  const t = Number(talent) || 0;
  return t >= 93 ? 'exceptional' : t >= 84 ? 'rare' : t >= 72 ? 'strong'
    : t >= 60 ? 'useful' : 'ordinary';
}
export function ageCurveFactor(trackId, age) {
  const t = PRO_SPORT_TRACKS[trackId];
  if (!t) return 1;
  if (age < t.peakStart) {
    const span = Math.max(1, t.peakStart - t.proAge);
    return 0.55 + 0.45 * clamp((age - t.proAge) / span, 0, 1);
  }
  if (age <= t.peakEnd) return 1;
  return Math.max(0.15, 1 - t.decline * (age - t.peakEnd));
}
export function wageForLevel(S, trackId, level, age = ageOf(S)) {
  const t = PRO_SPORT_TRACKS[trackId];
  if (!t) return 0;
  const market = (MARKET[S.country] ?? 0.6) * (SPORT_MARKET[trackId]?.[S.country] ?? 1);
  const usd = t.wageUsd[clamp(level, 0, 5)] * market
    * sportEraMoneyFactor(S.year) * ageCurveFactor(trackId, age);
  return Math.round(eraUsdCost(usd, S.country, S.year));
}
const netOfGross = (S, gross) => Math.round(computeMonthlyNetPay(
  Math.max(0, Math.round(gross)), S.country, S.year,
  isPensionCitizen(S), egyptHouseholdFor(S)).net);
const taxOfGross = (S, gross) => Math.max(0, Math.round(gross) - netOfGross(S, gross));

/* Image rights / sponsorship: only from professional level up, a
   share of the wage, paused when reputation is in scandal territory
   (the civic owner's line), lifted by a long clean record. It is
   taxed in the monthly stack and never touches creator followers. */
export function sponsorshipGrossFor(S, level, monthlyGross) {
  if (level < 3) return 0;
  const p = rec(S);
  if (p.banMonthsLeft > 0 || sponsorsPaused(S)) return 0;
  const share = level >= 5 ? 0.60 : level >= 4 ? 0.35 : 0.15;
  const cleanLift = p.cleanMonths >= 36 && !p.bans ? 1.10 : 1;
  return Math.round(monthlyGross * share * cleanLift);
}

/* ---------------- Academy entry ---------------- */
export function academyQuote(S, trackId) {
  const p = rec(S);
  const t = PRO_SPORT_TRACKS[trackId];
  const block = msg => ({ ok: false, track: trackId, block: msg, modelled: true });
  if (!t) return block('That sport is not on offer here (modelled).');
  if (S.year < t.from)
    return block(`${t.label} as a paid profession does not exist here in ${S.year} (modelled). It arrives around ${t.from}, with paid leagues and sponsors.`);
  if (p.track && ['academy', 'contract', 'free_agent'].includes(p.stage))
    return block(`You are already in ${PRO_SPORT_TRACKS[p.track].label.toLowerCase()} as a ${p.stage === 'academy' ? 'academy player' : p.stage === 'contract' ? 'contracted professional' : 'free agent'} (modelled). One sporting career at a time.`);
  if (p.stage === 'retired')
    return block('Your sporting career is over and recorded as retired (modelled). Coaching, media and scouting are the roads that stay open.');
  const age = ageOf(S);
  if (age < t.academyMin)
    return block(`The ${t.label.toLowerCase()} academy takes children from age ${t.academyMin} (modelled). You are ${age}.`);
  if (age > t.academyMax)
    return block(`The ${t.label.toLowerCase()} academy door closes at ${t.academyMax} (modelled). You are ${age}; a semi-professional trial is the late road in, and it pays part-time money.`);
  if ((S.player?.vitals?.health ?? 70) < 30)
    return block('Your health is too poor for academy training right now (modelled). Recover first.');
  if (activeInjury(S))
    return block(`You are carrying a ${activeInjury(S).label} (modelled). Heal first, then trial.`);
  if (p.trialCooldownUntil && nowAt(S) < p.trialCooldownUntil)
    return block(`The last trial said no. The next ${t.label.toLowerCase()} trial opens in ${monthsWord(p.trialCooldownUntil - nowAt(S))} (modelled).`);
  const trialFee = Math.round(eraUsdCost(t.trialUsd, S.country, S.year));
  const trainingMonthly = Math.round(eraUsdCost(t.trainingUsd, S.country, S.year));
  const skill = hobbySkillOf(S, t.skill);
  const fitness = Number(S.skills?.fitness) || 45;
  const acceptChance = clamp(0.18 + skill / 250 + (fitness - 45) / 300, 0.08, 0.65);
  const line = `${t.label} academy trial: ${money(S, trialFee)} for the trial day, paid whether they take you or not (modelled). `
    + `About ${Math.round(acceptChance * 100)} in 100 with your current ${t.skill} skill (${Math.round(skill)}/100) and fitness are taken on (modelled). `
    + `Training then costs ${money(S, trainingMonthly)} a month and ${t.hoursPerWeek} hours a week${age < 18 ? `, ${money(S, trainingMonthly * 12)} a year while you are under 18` : ''} (modelled). `
    + 'Hear the odds plainly: most academy entrants never earn a full-time pro wage. About 96 in 100 are released or stay semi-professional, and the few who turn professional peak young and decline from their late twenties in most sports (modelled). '
    + 'A day job or school can sit beside the academy; a full-time contract later cannot.';
  return { ok: true, track: trackId, trialFee, trainingMonthly,
    hoursPerWeek: t.hoursPerWeek, acceptChance, line, modelled: true };
}

export function enterAcademy(S, trackId) {
  const q = academyQuote(S, trackId);
  if (!q.ok) return { ok: false, msg: q.block };
  if ((S.money?.cash ?? 0) < q.trialFee)
    return { ok: false, msg: `The trial costs ${money(S, q.trialFee)} and you hold ${money(S, S.money?.cash ?? 0)} (modelled). The fee is not waived.` };
  walletMove(S, -q.trialFee, `${PRO_SPORT_TRACKS[trackId].label} academy trial fee (modelled)`, 'career');
  const p = rec(S);
  if (!chance(S, q.acceptChance)) {
    p.trialCooldownUntil = nowAt(S) + 12;
    recordJournal(S, `The ${PRO_SPORT_TRACKS[trackId].label.toLowerCase()} academy trial said no. The ${money(S, q.trialFee)} trial fee is spent either way, and the next trial opens in 12 months (modelled).`, 'career');
    return { ok: false, msg: `Not taken on. The ${money(S, q.trialFee)} trial fee is spent, and the next trial opens in 12 months (modelled).` };
  }
  const t = PRO_SPORT_TRACKS[trackId];
  const skill = hobbySkillOf(S, t.skill);
  const fitness = Number(S.skills?.fitness) || 45;
  const tilt = clamp((skill - 30) / 400 + (fitness - 50) / 500, -0.06, 0.10);
  const talent = clamp(Math.round(100 * Math.pow(clamp(rand(S) + tilt, 0, 0.999), 2.2)), 1, 99);
  Object.assign(p, {
    track: trackId, stage: 'academy', talent, form: clamp(talent - 10),
    monthsInStage: 0, trainingMonthly: q.trainingMonthly,
    trainingLoad: 'normal', dopingStance: 'clean', cleanMonths: 0,
    banMonthsLeft: 0, bans: 0, transitionFund: 0, careerEarningsGross: 0,
    peakMonthlyGross: 0, peakLevel: 0, recentGross12: 0, offer: null,
    contract: null, postCareer: null, freeAgentMonths: 0,
    transitionMonthsLeft: 0, transitionMonthly: 0, enteredAt: nowAt(S),
    country: S.country,
  });
  recordJournal(S, `Taken on by the ${t.label.toLowerCase()} academy at ${ageOf(S)}. Training is ${t.hoursPerWeek} hours a week and ${money(S, q.trainingMonthly)} a month (modelled). The coaches call your talent ${talentWord(talent)}; most academy entrants still never earn a full-time pro wage (modelled).`, 'career');
  return { ok: true, msg: `Academy place won in ${t.label.toLowerCase()}. Talent looks ${talentWord(talent)}; training ${money(S, q.trainingMonthly)} a month, ${t.hoursPerWeek} hours a week (modelled).` };
}

/* ---------------- Contract offers ---------------- */
function makeOffer(S, level, kind) {
  const p = rec(S);
  const t = PRO_SPORT_TRACKS[p.track];
  const lvl = clamp(Math.round(level), 1, 5);
  const monthlyGross = wageForLevel(S, p.track, lvl);
  const months = lvl >= 4 ? 36 : lvl >= 2 ? 24 : 12;
  const bonusMonths = lvl >= 5 ? 6 : lvl >= 4 ? 3 : lvl >= 3 ? 2 : lvl >= 2 ? 1 : 0;
  const signingBonusGross = monthlyGross * bonusMonths;
  const sponsorGross = sponsorshipGrossFor(S, lvl, monthlyGross);
  const agentPct = t.agentPct;
  const agentMonthly = Math.round((monthlyGross + sponsorGross) * agentPct / 100);
  const transitionMonthly = Math.round(monthlyGross * TRANSITION_PCT / 100);
  const taxMonthly = taxOfGross(S, monthlyGross + sponsorGross);
  const netMonthly = monthlyGross + sponsorGross - taxMonthly
    - agentMonthly - transitionMonthly;
  /* Bonus taxed at the marginal rate on top of the wage, agent's
     cut on the bonus named too; what lands is locked on the offer. */
  const bonusTax = Math.max(0, taxOfGross(S, monthlyGross + signingBonusGross)
    - taxOfGross(S, monthlyGross));
  const bonusAgent = Math.round(signingBonusGross * agentPct / 100);
  const bonusNet = signingBonusGross - bonusTax - bonusAgent;
  const postGross = Math.round(Math.min(monthlyGross * POST_CAREER_KINDS.coaching.shareOfPeak,
    eraUsdCost(6000, S.country, S.year)));
  const dayJob = S.career?.employed && S.career?.job ? S.career.job : null;
  const fullTime = lvl >= 2;
  const line = `${kind === 'transfer' ? 'Transfer offer' : kind === 'renewal' ? 'New contract offer' : 'Contract offer'}: ${PRO_SPORT_LEVEL_WORDS[lvl]} ${t.label.toLowerCase()}, ${monthsWord(months)} (modelled). `
    + `Pay is ${money(S, monthlyGross)} gross a month${t.prizeShare ? `, of which about ${Math.round(t.prizeShare * 100)}% is prize money that rises and falls with results` : ''}`
    + (sponsorGross ? `, plus ${money(S, sponsorGross)} a month of image-rights and sponsorship money${p.cleanMonths >= 36 && !p.bans ? ' (lifted 10% by your long clean record)' : ''}, taxed with the wage` : ', with no sponsorship money at this level')
    + ` (modelled). Tax takes ${money(S, taxMonthly)}, your agent takes ${agentPct}% (${money(S, agentMonthly)} a month), and ${TRANSITION_PCT}% (${money(S, transitionMonthly)} a month) goes into your pension and transition fund${lvl >= 3 ? ', matched by the club at this level' : ''}, leaving ${money(S, netMonthly)} a month in hand at the expected figure (modelled). `
    + (signingBonusGross
      ? `The signing bonus is ${money(S, signingBonusGross)} gross; after ${money(S, bonusTax)} marginal tax and the agent's ${money(S, bonusAgent)}, ${money(S, bonusNet)} lands when you sign (modelled). `
      : 'There is no signing bonus at this level (modelled). ')
    + (fullTime
      ? (dayJob
        ? `This is full-time: signing ends your day job at ${dayJob.employer} by name, and no salary or unemployment pay runs beside it (modelled). `
        : 'This is full-time: no day job, salary or unemployment pay runs beside it (modelled). ')
      : 'This is part-time semi-professional money: a day job can sit beside it, and most semi-professionals keep one (modelled). ')
    + `Pay peaks around age ${t.peakStart} to ${t.peakEnd} and falls about ${Math.round(t.decline * 100)}% a year after that at each renewal (modelled). `
    + `When it ends, coaching or similar work pays about ${money(S, postGross)} gross a month at this level — a plain drop from ${money(S, monthlyGross)}, which is what the transition fund is for (modelled). `
    + (lvl >= 3
      ? 'A career-ending injury at this level carries club cover of 6 months of gross pay, taxed (modelled).'
      : 'There is no club career-ending cover below professional level; an injury that ends it ends the pay (modelled).');
  return { track: p.track, level: lvl, kind, monthlyGross, months,
    signingBonusGross, bonusTax, bonusAgent, bonusNet, sponsorGross,
    agentPct, agentMonthly, transitionMonthly, taxMonthly, netMonthly,
    postCareerGross: postGross, line, offeredAt: nowAt(S), country: S.country };
}
export function contractOfferQuote(S) {
  const p = rec(S);
  if (!p.offer) return { ok: false, block: 'No contract offer is on the table (modelled).', modelled: true };
  return { ok: true, ...p.offer, modelled: true };
}
export function declineOffer(S) {
  const p = rec(S);
  if (!p.offer) return { ok: false, msg: 'No offer to decline.' };
  const lvl = p.offer.level;
  p.offer = null;
  if (p.stage === 'academy') p.stage = 'released';
  else if (p.stage !== 'contract') p.stage = 'free_agent';
  recordJournal(S, `You declined the ${PRO_SPORT_LEVEL_WORDS[lvl]} ${PRO_SPORT_TRACKS[p.track].label.toLowerCase()} offer (modelled). ${p.stage === 'free_agent' ? 'You are a free agent; a trial is the road to another offer, and form fades while you wait.' : 'The academy road ends there.'}`, 'career');
  return { ok: true, msg: 'Offer declined (modelled).' };
}
export function signContract(S) {
  const p = rec(S);
  if (!p.offer) return { ok: false, msg: 'No contract offer is on the table (modelled).' };
  if (p.banMonthsLeft > 0)
    return { ok: false, msg: `You are banned for ${monthsWord(p.banMonthsLeft)} more (modelled). No club can sign you until it ends.` };
  const offer = p.offer;
  const t = PRO_SPORT_TRACKS[p.track];
  let jobNote = '';
  if (offer.level >= 2) {
    const dayJob = S.career?.employed && S.career?.job ? S.career.job : null;
    if (dayJob) {
      const res = resignCurrentJob(S);
      jobNote = ` Signing ended your day job at ${dayJob.employer}${res?.msg ? '' : ''}: full-time sport and a day job do not run together (modelled).`;
    }
    if (S.workPatterns?.secondJob) { S.workPatterns.secondJob = null; jobNote += ' The second job ended with it.'; }
    if (S.workPatterns?.sabbatical) { S.workPatterns.sabbatical = null; jobNote += ' The sabbatical ended with it.'; }
    S.career.unemployment = null;
  }
  p.contract = { ...offer, monthsLeft: offer.months, signedAt: nowAt(S),
    injuredMonthsLeft: 0, injuryPayShare: 1 };
  p.offer = null;
  p.stage = 'contract';
  p.monthsInStage = 0;
  p.freeAgentMonths = 0;
  p.peakLevel = Math.max(p.peakLevel || 0, offer.level);
  p.peakMonthlyGross = Math.max(p.peakMonthlyGross || 0, offer.monthlyGross);
  if (offer.bonusNet > 0)
    walletMove(S, offer.bonusNet,
      `Signing bonus after ${money(S, offer.bonusTax)} tax and agent's ${money(S, offer.bonusAgent)} (modelled)`, 'career');
  if (offer.level >= 5) adjustReputation(S, 3);
  recordJournal(S, `Signed: ${PRO_SPORT_LEVEL_WORDS[offer.level]} ${t.label.toLowerCase()}, ${money(S, offer.monthlyGross)} gross a month for ${monthsWord(offer.months)}, agent ${offer.agentPct}% (modelled).${offer.bonusNet > 0 ? ` The signing bonus landed at ${money(S, offer.bonusNet)} after tax and the agent's cut.` : ''}${jobNote}`, 'career');
  return { ok: true, msg: `Signed at ${PRO_SPORT_LEVEL_WORDS[offer.level]} level: ${money(S, offer.netMonthly)} a month in hand at the expected figure (modelled).${jobNote}` };
}

/* Late / fallback road: a trial for semi-pro or lower-league money
   for the released, the free agent, or the adult who never had an
   academy. The level on offer is capped by talent and form. */
export function seekContractQuote(S, trackId = rec(S).track) {
  const p = rec(S);
  const t = PRO_SPORT_TRACKS[trackId];
  const block = msg => ({ ok: false, block: msg, modelled: true });
  if (!t) return block('Choose a sport first (modelled).');
  if (S.year < t.from)
    return block(`${t.label} as a paid profession does not exist here in ${S.year} (modelled). It arrives around ${t.from}.`);
  if (p.stage === 'contract') return block('You are under contract (modelled). A transfer offer or the end of the contract is the road to a new one.');
  if (p.stage === 'academy') return block('You are in the academy (modelled). The season review is where a first contract comes from.');
  if (p.stage === 'retired') return block('Your sporting career is recorded as retired (modelled).');
  if (p.banMonthsLeft > 0) return block(`You are banned for ${monthsWord(p.banMonthsLeft)} more (modelled). Trials open when the ban ends.`);
  if (ageOf(S) < t.proAge) return block(`Paid ${t.label.toLowerCase()} contracts start at ${t.proAge} (modelled). The academy is the road before that.`);
  if (ageOf(S) > t.retireAge) return block(`At ${ageOf(S)} no club offers a playing contract in ${t.label.toLowerCase()} (modelled); the usual last age is ${t.retireAge}. Coaching, media and scouting stay open.`);
  if (activeInjury(S)) return block(`You are carrying a ${activeInjury(S).label} (modelled). Heal first, then trial.`);
  const trialFee = Math.round(eraUsdCost(t.trialUsd, S.country, S.year));
  const line = `${t.label} trial for a contract: ${money(S, trialFee)}, paid either way (modelled). `
    + (p.track === trackId
      ? 'Your recorded talent and current form cap the level a club will offer; a free agent out of the game fades, and the offer fades with him (modelled). '
      : 'With no academy record in this sport, semi-professional part-time money is the realistic ceiling (modelled). ')
    + 'Most trials end with no offer, and semi-professional pay does not replace a day job (modelled).';
  return { ok: true, track: trackId, trialFee, line, modelled: true };
}
export function seekContract(S, trackId = rec(S).track) {
  const q = seekContractQuote(S, trackId);
  if (!q.ok) return { ok: false, msg: q.block };
  if ((S.money?.cash ?? 0) < q.trialFee)
    return { ok: false, msg: `The trial costs ${money(S, q.trialFee)} and you hold ${money(S, S.money?.cash ?? 0)} (modelled).` };
  walletMove(S, -q.trialFee, `${PRO_SPORT_TRACKS[trackId].label} contract trial fee (modelled)`, 'career');
  const p = rec(S);
  if (p.track !== trackId) {
    const t = PRO_SPORT_TRACKS[trackId];
    const skill = hobbySkillOf(S, t.skill);
    Object.assign(p, { track: trackId, stage: 'free_agent',
      talent: clamp(Math.round(35 + skill * 0.5), 1, 80),
      form: clamp(Math.round(30 + skill * 0.5)), monthsInStage: 0,
      trainingMonthly: Math.round(eraUsdCost(t.trainingUsd, S.country, S.year)),
      cleanMonths: p.cleanMonths || 0, transitionFund: p.transitionFund || 0,
      careerEarningsGross: p.careerEarningsGross || 0,
      peakMonthlyGross: p.peakMonthlyGross || 0, peakLevel: p.peakLevel || 0,
      recentGross12: 0, freeAgentMonths: 0 });
  }
  const potential = potentialLevelFor(p.talent);
  const formCap = p.form >= 85 ? 5 : p.form >= 72 ? 3 : p.form >= 58 ? 2 : 1;
  const level = Math.min(Math.max(1, potential), formCap,
    ageOf(S) > PRO_SPORT_TRACKS[trackId].peakEnd + 6 ? 2 : 5);
  const offerChance = clamp(0.25 + (p.form - 50) / 200, 0.10, 0.60);
  if (!chance(S, offerChance)) {
    p.stage = 'free_agent';
    recordJournal(S, `The ${PRO_SPORT_TRACKS[trackId].label.toLowerCase()} trial brought no offer. The ${money(S, q.trialFee)} fee is spent (modelled).`, 'career');
    return { ok: false, msg: `No offer from the trial. The ${money(S, q.trialFee)} fee is spent (modelled).` };
  }
  p.stage = 'free_agent';
  p.offer = makeOffer(S, level, 'trial');
  recordJournal(S, `The trial brought an offer. ${p.offer.line}`, 'career');
  return { ok: true, msg: `Offer on the table: ${PRO_SPORT_LEVEL_WORDS[level]} ${PRO_SPORT_TRACKS[trackId].label.toLowerCase()}, ${money(S, p.offer.netMonthly)} a month in hand at the expected figure (modelled). Read the full offer before signing.` };
}

/* ---------------- Training load & doping stance ---------------- */
export function setTrainingLoad(S, load) {
  const p = rec(S);
  if (!p.track || !['academy', 'contract', 'free_agent'].includes(p.stage))
    return { ok: false, msg: 'No sporting career to train for (modelled).' };
  if (!['light', 'normal', 'hard'].includes(load))
    return { ok: false, msg: 'Training load is light, normal or hard (modelled).' };
  p.trainingLoad = load;
  const t = PRO_SPORT_TRACKS[p.track];
  const msg = load === 'hard'
    ? `Hard training: form rises faster, private coaching costs ${money(S, Math.round((p.trainingMonthly || 0) * 0.5))} a month on top, health slips, and injury risk is about 80% higher than normal in ${t.label.toLowerCase()} (modelled). Overtraining breaks careers as surely as it builds them.`
    : load === 'light'
      ? 'Light training: injury risk falls, but form fades and season reviews notice (modelled).'
      : 'Normal training load (modelled).';
  recordJournal(S, msg, 'career');
  return { ok: true, msg };
}
export function setDopingStance(S, stance) {
  const p = rec(S);
  if (!p.track || !['academy', 'contract', 'free_agent'].includes(p.stage))
    return { ok: false, msg: 'No sporting career, no stance to take (modelled).' };
  if (!['clean', 'shortcut'].includes(stance))
    return { ok: false, msg: 'The choice is clean or a banned shortcut (modelled).' };
  if (stance === p.dopingStance)
    return { ok: false, msg: stance === 'clean' ? 'You are already clean (modelled).' : 'The shortcut is already taken (modelled).' };
  p.dopingStance = stance;
  if (stance === 'shortcut') {
    p.form = clamp(p.form + 8);
    recordJournal(S, 'You took a banned shortcut. Form jumps now; testing, a ban, clawed-back earnings and a ruined name are the price if it is caught (modelled). No detail of it is written here, and none is needed.', 'career');
    return { ok: true, msg: 'Banned shortcut taken: form +8 now, and every month under contract carries a testing risk. A catch means a ban, the contract ended, and half of the last year\'s gross earnings clawed back (modelled).' };
  }
  p.form = clamp(p.form - 8);
  recordJournal(S, 'You stopped the banned shortcut and went clean. Form gives back what it borrowed; the testing risk fades with time clean (modelled).', 'career');
  return { ok: true, msg: 'Clean again: form -8 as the borrowed edge goes, and the clean record starts building (modelled).' };
}

/* ---------------- Retirement & post-career ---------------- */
export function retireFromSport(S, reason = 'chosen') {
  const p = rec(S);
  if (!p.track || p.stage === 'retired')
    return { ok: false, msg: 'No sporting career to retire from (modelled).' };
  const t = PRO_SPORT_TRACKS[p.track];
  p.contract = null;
  p.offer = null;
  p.stage = 'retired';
  p.retiredAt = nowAt(S);
  p.retiredAge = ageOf(S);
  if (p.transitionFund > 0 && !(p.transitionMonthsLeft > 0)) {
    p.transitionMonthsLeft = 60;
    p.transitionMonthly = Math.round(p.transitionFund / 60);
  }
  const clean = !p.bans && p.cleanMonths >= 12;
  if (clean && (p.peakLevel || 0) >= 2) adjustReputation(S, 5);
  const fundNote = p.transitionMonthsLeft > 0
    ? ` The transition fund pays ${money(S, p.transitionMonthly)} gross a month for ${monthsWord(p.transitionMonthsLeft)}, taxed with any other sporting income (modelled).`
    : ' There is no transition fund to draw: it only builds from contract pay (modelled).';
  recordJournal(S, `${reason === 'injury' ? 'Injury ended the career' : 'You retired from professional ' + t.label.toLowerCase()} at ${ageOf(S)}. Career gross earnings were ${money(S, p.careerEarningsGross || 0)} (modelled).${clean ? ' The record is clean, and that name is worth money in coaching and media.' : ''}${fundNote}`, 'career');
  return { ok: true, msg: `Retired from ${t.label.toLowerCase()} at ${ageOf(S)}.${fundNote} Coaching, media and scouting are on the panel, each behind its licence fee (modelled).` };
}
export function postCareerQuote(S, kind) {
  const p = rec(S);
  const def = POST_CAREER_KINDS[kind];
  const block = msg => ({ ok: false, kind, block: msg, modelled: true });
  if (!def) return block('That post-career road is not on offer (modelled).');
  if (!p.track || !['retired', 'released'].includes(p.stage))
    return block('Coaching, media and scouting open when the playing career ends (modelled).');
  if (p.postCareer) return block(`You already work in ${POST_CAREER_KINDS[p.postCareer.kind].label.toLowerCase()} (modelled). One post-career road at a time.`);
  if ((p.peakLevel || 0) < def.minLevel)
    return block(`${def.label} asks for a career that reached ${PRO_SPORT_LEVEL_WORDS[def.minLevel]} level (modelled). Yours peaked at ${PRO_SPORT_LEVEL_WORDS[p.peakLevel || 0]} level, so this door stays shut.`);
  if (kind === 'media' && p.bans)
    return block('A doping ban on the record closes media work (modelled). Broadcasters do not hire the name that was banned.');
  if (ageOf(S) > 70) return block('At this age the sporting world has moved on (modelled).');
  const fee = Math.round(eraUsdCost(def.licenceUsd, S.country, S.year));
  const peak = p.peakMonthlyGross || wageForLevel(S, p.track, Math.max(1, p.peakLevel || 1));
  const monthlyGross = Math.max(Math.round(eraUsdCost(500, S.country, S.year)),
    Math.round(Math.min(peak * def.shareOfPeak, eraUsdCost(8000, S.country, S.year))
      * (reputationOf(S) >= 70 ? 1.15 : reputationOf(S) < 40 ? 0.7 : 1)));
  const tax = taxOfGross(S, monthlyGross);
  const line = `${def.label}: licence fee ${money(S, fee)} once, paid when you start (modelled). `
    + `It pays ${money(S, monthlyGross)} gross a month, ${money(S, monthlyGross - tax)} after ${money(S, tax)} tax, taxed monthly in settlement (modelled). `
    + (peak ? `Against peak playing pay of ${money(S, peak)} gross a month, that is the drop every retired player meets (modelled). ` : '')
    + 'It runs while you keep it, fading after 60 and ending at 70 (modelled). A day job can sit beside it.';
  return { ok: true, kind, fee, monthlyGross, taxMonthly: tax,
    netMonthly: monthlyGross - tax, line, modelled: true };
}
export function startPostCareer(S, kind) {
  const q = postCareerQuote(S, kind);
  if (!q.ok) return { ok: false, msg: q.block };
  if ((S.money?.cash ?? 0) < q.fee)
    return { ok: false, msg: `The licence costs ${money(S, q.fee)} and you hold ${money(S, S.money?.cash ?? 0)} (modelled). Quote and charge are the same figure; there is no discount.` };
  walletMove(S, -q.fee, `${POST_CAREER_KINDS[kind].label} licence fee (modelled)`, 'career');
  const p = rec(S);
  p.postCareer = { kind, monthlyGross: q.monthlyGross, startedAt: nowAt(S),
    country: S.country };
  recordJournal(S, `${q.line} You started.`, 'career');
  return { ok: true, msg: `${POST_CAREER_KINDS[kind].label} started: licence ${money(S, q.fee)} paid, ${money(S, q.netMonthly)} a month after tax (modelled).` };
}

/* ---------------- Monthly settlement ----------------
   Returns lines for the household settlement to land once: pay is
   net of tax, agent and transition contribution, each named in the
   label; costs are training/treatment the player carries. */
export function settleProSportMonth(S, { unemploymentPaidThisMonth = false } = {}) {
  const p = rec(S);
  const out = { pay: 0, label: '', costs: [], grossThisMonth: 0 };
  if (!p.track || S.gameOver) return out;
  if (p.lastSettledAt === nowAt(S)) return out;
  p.lastSettledAt = nowAt(S);
  const t = PRO_SPORT_TRACKS[p.track];
  const age = ageOf(S);
  p.monthsInStage = (p.monthsInStage || 0) + 1;

  if (p.banMonthsLeft > 0) {
    p.banMonthsLeft -= 1;
    if (p.banMonthsLeft <= 0) {
      p.stage = 'free_agent';
      p.freeAgentMonths = 0;
      recordJournal(S, 'The ban is served. You are a free agent with a banned name: trials open again, media work does not, and clubs offer less for the risk (modelled).', 'career');
    }
    return out;
  }
  if (p.dopingStance === 'clean') p.cleanMonths = (p.cleanMonths || 0) + 1;

  /* Form drifts toward talent, training load and age move it. */
  const loadForm = p.trainingLoad === 'hard' ? 1.2 : p.trainingLoad === 'light' ? -1.2 : 0.3;
  const ageDrag = age > t.peakEnd ? -0.8 : age < t.peakStart ? 0.4 : 0;
  if (['academy', 'contract', 'free_agent'].includes(p.stage)) {
    p.form = clamp(p.form + (p.talent - p.form) * 0.04 + loadForm + ageDrag
      + (rand(S) - 0.5) * 3);
    if (p.trainingLoad === 'hard') {
      const v = S.player.vitals;
      v.health = clamp((Number(v.health) || 50) - 1);
      v.stress = clamp((Number(v.stress) || 50) + 2);
    }
  }

  /* Injury roll: by sport, load, age and health. The record is the
     shared sportInjury, so hobby habits rest while it heals. */
  const contract = p.stage === 'contract' ? p.contract : null;
  if (['academy', 'contract'].includes(p.stage) && !(contract?.injuredMonthsLeft > 0)) {
    const health = S.player?.vitals?.health ?? 70;
    let risk = t.injuryMonthly
      * (p.trainingLoad === 'hard' ? 1.8 : p.trainingLoad === 'light' ? 0.6 : 1)
      * (age > t.peakEnd ? 1.5 : 1) * (health < 50 ? 1.4 : 1)
      * (p.dopingStance === 'shortcut' ? 1.3 : 1);
    if (chance(S, risk)) {
      const label = t.injuryLabels[Math.floor(rand(S) * t.injuryLabels.length)];
      const severityRoll = rand(S);
      const careerEnding = severityRoll < t.careerEndShare && age >= t.proAge;
      const months = careerEnding ? 12 : severityRoll < 0.65 ? 1 + Math.floor(rand(S) * 2)
        : 3 + Math.floor(rand(S) * 7);
      const treatmentGross = Math.round(eraUsdCost(
        careerEnding ? 25000 : months >= 3 ? 8000 : 1500, S.country, S.year));
      const clubShare = contract && contract.level >= 3 ? 0.80 : 0;
      const cover = healthCoverShareFor(S, 'medical');
      const coveredShare = Math.max(clubShare, cover.share);
      const playerPays = Math.round(treatmentGross * (1 - coveredShare));
      if (playerPays > 0) out.costs.push({ amount: playerPays,
        label: `Treatment for a ${label}, your share after ${coveredShare > 0 ? (clubShare >= cover.share ? 'the club paid 80%' : `${cover.label} paid ${Math.round(cover.share * 100)}%`) : 'no cover paid any of it'} of ${money(S, treatmentGross)} (modelled)` });
      if (!S.medical) S.medical = {};
      S.medical.sportInjury = { label, fromActivity: p.track,
        sinceMonthIndex: nowAt(S), untilMonthIndex: nowAt(S) + months };
      const v = S.player.vitals;
      v.health = clamp((Number(v.health) || 50) - (months >= 3 ? 8 : 4));
      v.stress = clamp((Number(v.stress) || 50) + 5);
      p.form = clamp(p.form - (months >= 3 ? 12 : 5));
      if (contract) {
        contract.injuredMonthsLeft = months;
        contract.injuryPayShare = contract.level >= 3 ? 1
          : contract.level === 2 ? 0.75 : 0.50;
      }
      recordJournal(S, `Injury: a ${label}. ${careerEnding ? 'The medical verdict is plain: the playing career is over.' : `Out for about ${monthsWord(months)}.`} Treatment is ${money(S, treatmentGross)}; ${coveredShare > 0 ? `${clubShare >= cover.share ? 'the club' : cover.label} carries ${Math.round(coveredShare * 100)}%` : 'no club or policy cover carries any of it'} and you carry ${money(S, playerPays)} (modelled).${contract && !careerEnding ? ` Contract pay runs at ${Math.round(contract.injuryPayShare * 100)}% while you are out.` : ''}`, 'medical');
      if (careerEnding) {
        if (contract && contract.level >= 3) {
          const coverGross = contract.monthlyGross * 6;
          const coverTax = Math.max(0, taxOfGross(S, contract.monthlyGross + coverGross)
            - taxOfGross(S, contract.monthlyGross));
          walletMove(S, coverGross - coverTax,
            `Club career-ending injury cover after ${money(S, coverTax)} tax (modelled)`, 'career');
          recordJournal(S, `The club career-ending cover paid ${money(S, coverGross)} gross, ${money(S, coverGross - coverTax)} after ${money(S, coverTax)} tax (modelled). Below professional level there would have been nothing.`, 'money');
        }
        retireFromSport(S, 'injury');
        return out;
      }
    }
  }

  /* Doping test: only a shortcut under contract or in the academy
     is tested at this rate; a catch ends the contract that month. */
  if (p.dopingStance === 'shortcut' && ['academy', 'contract'].includes(p.stage)
      && chance(S, contract && contract.level >= 2 ? 0.06 : 0.02)) {
    const clawback = Math.round((p.recentGross12 || 0) * 0.5);
    p.bans = (p.bans || 0) + 1;
    p.banMonthsLeft = p.bans >= 2 ? 48 : 24;
    p.contract = null;
    p.offer = null;
    p.stage = 'free_agent';
    p.cleanMonths = 0;
    p.dopingStance = 'clean';
    p.form = clamp(p.form - 15);
    adjustReputation(S, -20);
    if (clawback > 0) walletMove(S, -clawback,
      'Clawed-back sporting earnings after a doping ban (modelled)', 'career');
    recordJournal(S, `Caught by testing. The ban is ${monthsWord(p.banMonthsLeft)}, the contract is ended, sponsorship stops, and ${money(S, clawback)} — half of the last year's gross sporting earnings — is clawed back (modelled). The clean record is gone and media work is closed for good.`, 'career');
    return out;
  }

  /* Day-job conflict that appeared after signing (a job taken while
     full-time): the contract wins and the job ends by name. */
  if (proSportFullTime(S) && S.career?.employed && S.career?.job) {
    const employer = S.career.job.employer;
    resignCurrentJob(S);
    recordJournal(S, `The full-time ${t.label.toLowerCase()} contract and the day job at ${employer} could not both stand, so the day job ended (modelled).`, 'career');
  }

  let gross = 0, sponsorGross = 0, agentFee = 0, transition = 0;
  const labelParts = [];
  if (p.stage === 'academy') {
    const stipend = wageForLevel(S, p.track, 0);
    gross = stipend;
    if (stipend > 0) labelParts.push(`${t.label} academy stipend`);
    const training = p.trainingMonthly || 0;
    if (training > 0) out.costs.push({ amount: training,
      label: `${t.label} academy training, ${t.hoursPerWeek} hours a week (modelled)` });
    if (p.trainingLoad === 'hard')
      out.costs.push({ amount: Math.round(training * 0.5),
        label: 'Private coaching for hard training (modelled)' });
  } else if (contract) {
    const injured = contract.injuredMonthsLeft > 0;
    const payShare = injured ? (contract.injuryPayShare ?? 1) : 1;
    let wageGross = contract.monthlyGross;
    if (t.prizeShare && !injured) {
      const resultFactor = clamp(0.3 + (p.form / 100) * 1.1 + (rand(S) - 0.5) * 0.5, 0.2, 1.7);
      wageGross = Math.round(contract.monthlyGross
        * ((1 - t.prizeShare) + t.prizeShare * resultFactor));
      labelParts.push(`${PRO_SPORT_LEVEL_WORDS[contract.level]} ${t.label.toLowerCase()} pay with prize money at ${Math.round(resultFactor * 100)}% of the expected figure`);
    } else {
      labelParts.push(`${PRO_SPORT_LEVEL_WORDS[contract.level]} ${t.label.toLowerCase()} pay${injured ? ` at ${Math.round(payShare * 100)}% while injured` : ''}`);
    }
    gross = Math.round(wageGross * payShare);
    sponsorGross = injured && contract.injuredMonthsLeft > 3 ? 0
      : sponsorshipGrossFor(S, contract.level, contract.monthlyGross);
    if (sponsorGross > 0) labelParts.push('image rights and sponsorship');
    agentFee = Math.round((gross + sponsorGross) * contract.agentPct / 100);
    transition = Math.round(gross * TRANSITION_PCT / 100);
    p.transitionFund = (p.transitionFund || 0) + transition
      + (contract.level >= 3 ? transition : 0); /* club match at pro level */
    if (injured) contract.injuredMonthsLeft -= 1;
    contract.monthsLeft -= 1;
  } else if (p.stage === 'free_agent') {
    p.freeAgentMonths = (p.freeAgentMonths || 0) + 1;
    p.form = clamp(p.form - 0.8);
    if (p.trainingLoad !== 'light' && p.trainingMonthly > 0)
      out.costs.push({ amount: p.trainingMonthly,
        label: `Training to stay ready as a free agent (modelled)` });
    if (p.freeAgentMonths === 12)
      recordJournal(S, 'A year as a free agent with no contract. Form and offers fade from here; a lower trial or retirement are the honest roads (modelled).', 'career');
  }

  /* Post-career and transition-fund money, taxed in the same stack. */
  let postGross = 0;
  if (p.postCareer && age < 70) {
    postGross = Math.round(p.postCareer.monthlyGross * (age >= 60 ? 0.7 : 1));
    labelParts.push(POST_CAREER_KINDS[p.postCareer.kind].label.toLowerCase());
  } else if (p.postCareer && age >= 70) {
    p.postCareer = null;
    recordJournal(S, 'The post-career sporting work ended at 70 (modelled). The name remains; the monthly money does not.', 'career');
  }
  let transitionGross = 0;
  if (p.stage === 'retired' && p.transitionMonthsLeft > 0) {
    transitionGross = Math.min(p.transitionMonthly, p.transitionFund);
    p.transitionFund -= transitionGross;
    p.transitionMonthsLeft -= 1;
    if (transitionGross > 0) labelParts.push('transition fund');
  }

  const totalGross = gross + sponsorGross + postGross + transitionGross;
  if (totalGross > 0 && !unemploymentPaidThisMonth) {
    const tax = taxOfGross(S, totalGross);
    out.pay = Math.max(0, totalGross - tax - agentFee - transition);
    out.grossThisMonth = totalGross;
    out.label = `${labelParts.join(' plus ')}, ${money(S, totalGross)} gross, after ${money(S, tax)} tax${agentFee ? `, agent ${money(S, agentFee)}` : ''}${transition ? ` and ${money(S, transition)} into the transition fund` : ''} (modelled)`;
    p.careerEarningsGross = (p.careerEarningsGross || 0) + gross + sponsorGross;
    p.recentGross12 = Math.round((p.recentGross12 || 0) * (11 / 12) + gross + sponsorGross);
    p.peakMonthlyGross = Math.max(p.peakMonthlyGross || 0, gross);
  } else if (totalGross > 0 && unemploymentPaidThisMonth) {
    recordJournal(S, 'Pay while you have no job paid this month, so sporting pay did not. The two never pay together (modelled).', 'career');
  }

  /* Season review every 12 months in stage. */
  if (p.monthsInStage > 0 && p.monthsInStage % 12 === 0)
    seasonReview(S);
  else if (contract && contract.monthsLeft <= 0)
    contractEnded(S);
  return out;
}

function seasonReview(S) {
  const p = rec(S);
  const t = PRO_SPORT_TRACKS[p.track];
  const age = ageOf(S);
  if (p.stage === 'academy') {
    const potential = potentialLevelFor(p.talent);
    if (age >= t.proAge) {
      if (potential >= 1 && p.form >= 40) {
        const level = Math.min(potential, 2);
        p.offer = makeOffer(S, level, 'first');
        recordJournal(S, `Season review: the academy offers a first contract. ${p.offer.line}`, 'career');
      } else {
        p.stage = 'released';
        recordJournal(S, `Season review: released by the ${t.label.toLowerCase()} academy at ${age} with no contract offer. This is the common ending — most academy entrants never earn a full-time pro wage (modelled). A semi-professional trial is the road that remains.`, 'career');
      }
    } else if (potential === 0 && chance(S, 0.35)) {
      p.stage = 'released';
      recordJournal(S, `Season review: released by the ${t.label.toLowerCase()} academy at ${age}. The coaches do not see a professional in the making, and keeping a place would only delay the news (modelled).`, 'career');
    } else {
      recordJournal(S, `Season review: kept on by the ${t.label.toLowerCase()} academy at ${age}. Talent still reads ${talentWord(p.talent)}, form ${Math.round(p.form)}/100 (modelled).`, 'career');
    }
    return;
  }
  if (p.stage === 'contract' && p.contract) {
    const c = p.contract;
    if (c.monthsLeft <= 0) { contractEnded(S); return; }
    const potential = potentialLevelFor(p.talent);
    if (c.level < potential && p.form >= 68 && age <= t.peakEnd + 2) {
      c.level += 1;
      c.monthlyGross = wageForLevel(S, p.track, c.level);
      c.sponsorGross = sponsorshipGrossFor(S, c.level, c.monthlyGross);
      p.peakLevel = Math.max(p.peakLevel || 0, c.level);
      p.peakMonthlyGross = Math.max(p.peakMonthlyGross || 0, c.monthlyGross);
      recordJournal(S, `Season review: stepped up to ${PRO_SPORT_LEVEL_WORDS[c.level]} level. Pay is repriced to ${money(S, c.monthlyGross)} gross a month at your age on the curve (modelled).`, 'career');
    } else if (p.form < 38 && c.level > 1) {
      c.level -= 1;
      c.monthlyGross = wageForLevel(S, p.track, c.level);
      recordJournal(S, `Season review: dropped to ${PRO_SPORT_LEVEL_WORDS[c.level]} level on form. Pay is repriced to ${money(S, c.monthlyGross)} gross a month (modelled).`, 'career');
    } else if (c.level >= 3 && p.form >= 80 && chance(S, 0.4)) {
      p.offer = makeOffer(S, Math.min(5, c.level + (potential > c.level ? 1 : 0)), 'transfer');
      recordJournal(S, `A transfer offer arrived while you are under contract. Signing it replaces the current contract. ${p.offer.line}`, 'career');
    } else {
      /* Renewal repricing on the age curve, named either way. */
      const repriced = wageForLevel(S, p.track, c.level);
      if (repriced !== c.monthlyGross) {
        recordJournal(S, `Season review: pay repriced on the age curve from ${money(S, c.monthlyGross)} to ${money(S, repriced)} gross a month (modelled). The peak is short; the curve is the curve.`, 'career');
        c.monthlyGross = repriced;
      }
    }
  }
}
function contractEnded(S) {
  const p = rec(S);
  const t = PRO_SPORT_TRACKS[p.track];
  const c = p.contract;
  if (!c) return;
  p.contract = null;
  const age = ageOf(S);
  if (age >= t.retireAge) {
    recordJournal(S, `The contract ended at ${age}, past the usual last age of ${t.retireAge} in ${t.label.toLowerCase()}. No renewal is offered (modelled).`, 'career');
    retireFromSport(S);
    return;
  }
  const potential = potentialLevelFor(p.talent);
  let level = c.level;
  if (p.form < 42) level -= 1;
  else if (p.form >= 75 && potential > level) level += 1;
  if (age > t.peakEnd + 4) level = Math.min(level, 2);
  level = clamp(level, 0, 5);
  p.stage = 'free_agent';
  p.freeAgentMonths = 0;
  p.monthsInStage = 0;
  if (level >= 1) {
    p.offer = makeOffer(S, level, level < c.level ? 'lower' : 'renewal');
    recordJournal(S, `The contract ended. ${level < c.level ? 'Released at the old level; a lower offer is on the table — the usual fallback, and it pays like one.' : 'A new offer is on the table.'} ${p.offer.line}`, 'career');
  } else {
    recordJournal(S, `The contract ended and no club offered another. You are a free agent; a semi-professional trial or retirement are the roads left (modelled).`, 'career');
  }
}

/* Childhood moves a year at a time and the household settlement
   does not run under 18, so the academy year settles here: twelve
   months of training charged once, named, then the season review. */
export function tickProSportYear(S) {
  const p = rec(S);
  if (!p.track || p.stage !== 'academy' || ageOf(S) >= 18) return;
  const t = PRO_SPORT_TRACKS[p.track];
  const yearly = (p.trainingMonthly || 0) * 12;
  if (yearly > 0) {
    const cash = Math.max(0, S.money?.cash ?? 0);
    walletMove(S, -Math.min(yearly, cash),
      `${t.label} academy training for the year (modelled)`, 'career');
    recordJournal(S, `A year at the ${t.label.toLowerCase()} academy: training cost ${money(S, yearly)} for the year${cash < yearly ? `, of which your family covered ${money(S, yearly - cash)}` : ''} (modelled).`, 'career');
  }
  p.monthsInStage = (p.monthsInStage || 0) + 12;
  p.cleanMonths = (p.cleanMonths || 0) + 12;
  p.form = clamp(p.form + (p.talent - p.form) * 0.3
    + (p.trainingLoad === 'hard' ? 4 : p.trainingLoad === 'light' ? -4 : 1));
  if (chance(S, t.injuryMonthly * 6)) {
    const label = t.injuryLabels[Math.floor(rand(S) * t.injuryLabels.length)];
    p.form = clamp(p.form - 6);
    recordJournal(S, `An academy year with a ${label} in it. Form and confidence took the knock; physical habits rest while it heals (modelled).`, 'medical');
    if (!S.medical) S.medical = {};
    S.medical.sportInjury = { label, fromActivity: p.track,
      sinceMonthIndex: nowAt(S), untilMonthIndex: nowAt(S) + 2 };
  }
  seasonReview(S);
}

/* What the panel prints: each fact once, buttons only where the
   action behind them exists right now. */
export function proSportStanding(S) {
  const p = rec(S);
  const age = ageOf(S);
  const academyOffers = !p.track || ['released'].includes(p.stage)
    ? Object.keys(PRO_SPORT_TRACKS).map(k => academyQuote(S, k)).filter(q => q.ok)
    : [];
  const trialQuotes = ['free_agent', 'released'].includes(p.stage) || !p.track
    ? Object.keys(PRO_SPORT_TRACKS).map(k => seekContractQuote(S, k)).filter(q => q.ok)
    : [];
  return {
    record: p.track ? p : null,
    track: p.track ? PRO_SPORT_TRACKS[p.track] : null,
    stage: p.stage || null,
    offer: p.offer || null,
    contract: p.contract || null,
    academyOffers,
    trialQuotes: age >= 16 ? trialQuotes.slice(0, p.track ? 1 : 6) : [],
    postCareerQuotes: ['retired', 'released'].includes(p.stage) && !p.postCareer
      ? Object.keys(POST_CAREER_KINDS).map(k => postCareerQuote(S, k))
      : [],
    line: 'Professional sport here is modelled, not sourced wages or law. Most academy entrants never earn a full-time pro wage.',
  };
}
