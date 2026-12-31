/* Batch13 slice B: the neighbours next to a plot.
   Pulling a building down, or putting a tower up, is not done in empty
   air: named people live on both sides, and they hear the noise and
   breathe the dust for months. The neighbours are read from the record
   the game already holds (seed, country, city, district, plot), the
   same way the shops on a block are, so the same plot always has the
   same neighbours and no save needs a migration. Street standing comes
   from districtStanding, the one owner of that reading.
   Choices move the risk, never a typed constant alone: careful work
   (neighbours told first, dust screens, day hours only) costs a little
   money and a month; rushed work (long hours, no warning) saves the
   month and brings complaints, pay-outs and court. A good builder and
   day hours lower the chance; a cheap builder and long hours raise it.
   All chances and pay-outs are modelled. */
import { hashSeed } from '../core/rng.js';
import { recordJournal, walletMove } from '../core/schema.js';
import { formatMoney, aboutMoney } from '../data/countries.js';
import { districtStanding } from './landSpec.js';

const NAME_POOLS = {
  egyptian: [['Hajja Fatma', 'Hassan'], ['Umm Ahmed', 'Salem'], ['Haj Mahmoud', 'Naguib'], ['Mrs Samira', 'Rashad'], ['Mr Adel', 'Kamel'], ['Hajja Mona', 'Sorour'], ['Mr Fikry', 'Habib'], ['Mrs Hoda', 'Sharaf']],
  emirati: [['Mrs Mariam', 'Al Suwaidi'], ['Mr Khalid', 'Al Mansoori'], ['Mrs Latifa', 'Al Falasi'], ['Mr Rashid', 'Al Ghurair'], ['Mrs Aisha', 'Al Ketbi'], ['Mr Saif', 'Al Shamsi'], ['Mrs Hessa', 'Al Blooshi'], ['Mr Majid', 'Al Futtaim']],
  saudi: [['Mrs Noura', 'Al Qahtani'], ['Mr Fahad', 'Al Otaibi'], ['Mrs Sara', 'Al Harbi'], ['Mr Turki', 'Al Dosari'], ['Mrs Lama', 'Al Shammari'], ['Mr Badr', 'Al Mutairi'], ['Mrs Reem', 'Al Ghamdi'], ['Mr Sultan', 'Al Anazi']],
  english: [['Mrs Parker', 'Parker'], ['Mr Thompson', 'Thompson'], ['Mrs Ellis', 'Ellis'], ['Mr Carter', 'Carter'], ['Mrs Hughes', 'Hughes'], ['Mr Bennett', 'Bennett'], ['Mrs Doyle', 'Doyle'], ['Mr Fraser', 'Fraser']],
  german: [['Frau Weber', 'Weber'], ['Herr Schneider', 'Schneider'], ['Frau Fischer', 'Fischer'], ['Herr Wagner', 'Wagner'], ['Frau Koch', 'Koch'], ['Herr Braun', 'Braun']],
  french: [['Mme Moreau', 'Moreau'], ['M. Laurent', 'Laurent'], ['Mme Petit', 'Petit'], ['M. Girard', 'Girard'], ['Mme Fontaine', 'Fontaine']],
  dutch: [['Mevrouw De Vries', 'De Vries'], ['Meneer Bakker', 'Bakker'], ['Mevrouw Jansen', 'Jansen'], ['Meneer Visser', 'Visser']],
  japanese: [['Mrs Tanaka', 'Tanaka'], ['Mr Sato', 'Sato'], ['Mrs Suzuki', 'Suzuki'], ['Mr Watanabe', 'Watanabe']],
  turkish: [['Mrs Yilmaz', 'Yilmaz'], ['Mr Kaya', 'Kaya'], ['Mrs Demir', 'Demir'], ['Mr Arslan', 'Arslan']],
  indian: [['Mrs Sharma', 'Sharma'], ['Mr Patel', 'Patel'], ['Mrs Iyer', 'Iyer'], ['Mr Khan', 'Khan']],
  brazilian: [['Dona Maria', 'Silva'], ['Seu Carlos', 'Santos'], ['Dona Ana', 'Costa'], ['Seu Paulo', 'Almeida']],
  italian: [['Signora Rossi', 'Rossi'], ['Signor Bianchi', 'Bianchi'], ['Signora Romano', 'Romano'], ['Signor Greco', 'Greco']],
};
const POOL_FOR = { egy: 'egyptian', sau: 'saudi', uae: 'emirati', gbr: 'english', usa: 'english', can: 'english', aus: 'english', sgp: 'english', deu: 'german', che: 'german', swe: 'english', fra: 'french', nld: 'dutch', jpn: 'japanese', tur: 'turkish', ind: 'indian', bra: 'brazilian', ita: 'italian' };

/* The people either side of this plot or building, from its own record. */
export function neighboursFor(S, rec) {
  if (!rec) return [];
  const country = String(rec.country || (S && S.country) || 'egy');
  const pool = NAME_POOLS[POOL_FOR[country] || 'english'];
  const key = `${S && S.seed != null ? S.seed : 0}|plot-neighbours|${country}|${rec.city || ''}|${rec.district || ''}|${rec.id || rec.name || ''}`;
  const out = [], used = new Set();
  for (let i = 0; i < 2; i++) {
    let pick = null;
    for (let attempt = 0; attempt < 12 && !pick; attempt++) {
      const h = hashSeed(`${key}|${i}|${attempt}`);
      const row = pool[h % pool.length];
      if (used.has(row[1])) continue;
      pick = { name: row[0], family: row[1], side: i === 0 ? 'left' : 'right', years: 3 + ((h >>> 8) % 25) };
    }
    if (pick) { used.add(pick.family); out.push(pick); }
  }
  return out;
}

export function streetStandingFor(S, rec) {
  const st = districtStanding((rec && (rec.district || rec.city)) || null, S ? S.year : null);
  return { index: st.index, label: st.label, modelled: true };
}

/* How the work is done. Careful: neighbours told first, screens up, day
   hours. Rushed: long hours, no warning, a month saved on demolition. */
export const NEIGHBOUR_PLANS = {
  careful: { id: 'careful', label: 'Careful: tell the neighbours first, dust screens, day hours only', chanceMult: 0.35, extraMonths: 1, upfrontRatio: 0.01 },
  normal: { id: 'normal', label: 'Normal hours, no special warning', chanceMult: 1, extraMonths: 0, upfrontRatio: 0 },
  rushed: { id: 'rushed', label: 'Rushed: long hours, no warning, finish sooner', chanceMult: 2.6, extraMonths: -1, upfrontRatio: 0 },
};
export const planOf = (plan) => NEIGHBOUR_PLANS[plan] || NEIGHBOUR_PLANS.normal;

/* One quote the screen, the ledger and the month tick all read.
   basePlayer is the money size of the works in the player's money
   (demolition net, or the whole build), so a pay-out is sized by the
   job, the street and how it is done - never a flat typed figure. */
export function neighbourWorksQuote(S, rec, { kind = 'build', months = 1, plan = 'normal', contractorId = 'standard', hours = null, basePlayer = 0, floors = 2 } = {}) {
  const p = planOf(plan);
  const neighbours = neighboursFor(S, rec);
  const standing = streetStandingFor(S, rec);
  const workHours = hours || (plan === 'rushed' ? 'long' : 'day');
  const builderMult = contractorId === 'premium' ? 0.55 : contractorId === 'budget' ? 1.7 : 1;
  const hoursMult = workHours === 'long' ? 1.8 : workHours === 'careful' ? 0.5 : 1;
  const sizeMult = 1 + Math.min(1.2, Math.max(0, (Number(floors) || 2) - 2) * 0.12);
  const kindMult = kind === 'demolition' ? 1.35 : 1;
  const chanceMonthly = Math.min(0.85, Math.max(0.01,
    0.07 * standing.index * sizeMult * kindMult * p.chanceMult * builderMult * hoursMult));
  const worksMonths = Math.max(1, Math.round(months) + (kind === 'demolition' ? p.extraMonths : 0));
  const compensationPlayer = Math.max(1, Math.round((Number(basePlayer) || 0) * 0.008 * standing.index));
  return {
    neighbours, standing, plan: p.id, planLabel: p.label, hours: workHours, contractorId,
    kind, months: worksMonths, extraMonths: kind === 'demolition' ? p.extraMonths : 0,
    upfrontPlayer: Math.round((Number(basePlayer) || 0) * p.upfrontRatio),
    chanceMonthly: +chanceMonthly.toFixed(3),
    expectedComplaints: +(chanceMonthly * worksMonths).toFixed(2),
    compensationPlayer,
    courtCompensationPlayer: compensationPlayer * 3,
    modelled: true,
    line: neighbours.length
      ? `${neighbours.map(n => `${n.name} (${n.side}, ${n.years} years on this ${standing.label} street)`).join(' and ')} will hear noise and dust for about ${worksMonths} month${worksMonths === 1 ? '' : 's'}. ${p.label}. Complaint chance about ${Math.round(chanceMonthly * 100)}% a month (estimate); paying a complaint costs about ${aboutMoney(compensationPlayer, S.country)}, court about ${aboutMoney(compensationPlayer * 3, S.country)}.`
      : '',
  };
}

/* Weak33-E old-save repair: a string or bare neighbours record
   crashed the lands tab and the month tick; it loads as no works
   on record, and a string complaint or court record as none
   waiting, which is what every reader already handles. */
export function ensureNeighbourWorks(land) {
  const rec = land && land.neighbours;
  if (!rec) return null;
  if (typeof rec !== 'object' || Array.isArray(rec)
      || !Array.isArray(rec.neighbours)
      || !rec.neighbours.every(n => n && typeof n.name === 'string')
      || !rec.standing || typeof rec.standing.label !== 'string') {
    delete land.neighbours;
    return null;
  }
  if (rec.pending != null && (typeof rec.pending !== 'object'
      || typeof rec.pending.name !== 'string')) rec.pending = null;
  if (rec.court != null && typeof rec.court !== 'object') rec.court = null;
  return rec;
}

/* Write the works onto the land record and say it plainly in the journal. */
export function startNeighbourWorks(S, land, quote, { journal = true } = {}) {
  if (!land || !quote) return null;
  const rec = {
    neighbours: quote.neighbours, standing: quote.standing, kind: quote.kind,
    plan: quote.plan, hours: quote.hours, contractorId: quote.contractorId,
    monthsLeft: quote.months, totalMonths: quote.months,
    chanceMonthly: quote.chanceMonthly, compensationPlayer: quote.compensationPlayer,
    complaints: 0, paidPlayer: 0, pending: null, court: null,
    startedYear: S.year, startedMonth: S.month, modelled: true,
  };
  land.neighbours = rec;
  const names = quote.neighbours.map(n => n.name).join(' and ');
  if (journal) recordJournal(S, quote.kind === 'demolition'
    ? `Pulling the building down next to ${names}: noise and dust for about ${quote.months} month${quote.months === 1 ? '' : 's'}, ${quote.hours === 'long' ? 'long hours' : 'day hours only'}${quote.plan === 'careful' ? ', neighbours told first and dust screens up' : quote.plan === 'rushed' ? ', rushed with no warning' : ''}.`
    : `Building work starts next to ${names}: noise and dust for about ${quote.months} months, ${quote.hours === 'long' ? 'long hours' : 'day hours only'}${quote.plan === 'careful' ? ', neighbours told first and dust screens up' : ''}.`, 'housing');
  return rec;
}

function openCourt(S, land, rec, why) {
  rec.court = { monthsLeft: 3, compensationPlayer: rec.compensationPlayer * 3, why };
  recordJournal(S, `${rec.pending ? rec.pending.name : 'A neighbour'} took the ${rec.kind === 'demolition' ? 'demolition' : 'building work'} at ${land.name} to court: ${why}. About 3 months, and losing costs about ${aboutMoney(rec.court.compensationPlayer, S.country)} (estimate).`, 'housing');
}

/* The player answers a complaint: pay it, fix it cheaply, or refuse. */
export function resolveNeighbourComplaint(S, landId, route) {
  const land = (S.housing.lands || []).find(l => l && l.id === landId);
  const rec = ensureNeighbourWorks(land);
  if (!land || !rec || !rec.pending) return { ok: false, msg: 'No neighbour complaint is waiting there.' };
  const name = rec.pending.name;
  if (route === 'pay' || route === 'fix') {
    const amount = route === 'pay' ? rec.compensationPlayer : Math.round(rec.compensationPlayer / 2);
    if (S.money.cash < amount) return { ok: false, msg: `Paying ${name} costs ${formatMoney(amount, S.country)}. You have ${formatMoney(Math.round(S.money.cash), S.country)}.` };
    walletMove(S, -amount, route === 'pay' ? `Paid ${name} for noise and dust at ${land.name}` : `Dust screens and cleaning for ${name} at ${land.name}`, 'housing');
    rec.paidPlayer += amount; rec.pending = null;
    if (route === 'fix') rec.chanceMonthly = +(rec.chanceMonthly * 0.6).toFixed(3);
    recordJournal(S, route === 'pay'
      ? `Paid ${name} ${formatMoney(amount, S.country)} for the noise and dust at ${land.name}. The complaint is closed.`
      : `Put up dust screens and cleaned ${name}'s side at ${land.name} for ${formatMoney(amount, S.country)}. The complaint is closed, and the street is calmer.`, 'housing');
    return { ok: true, msg: `Complaint closed for ${formatMoney(amount, S.country)}.` };
  }
  if (route === 'refuse') {
    const why = 'you refused to pay for the noise and dust';
    rec.pending = { ...rec.pending, refused: true };
    openCourt(S, land, rec, why);
    return { ok: true, msg: `${name} is taking it to court. About 3 months; losing costs about ${aboutMoney(rec.court.compensationPlayer, S.country)}.` };
  }
  return { ok: false, msg: 'That does not answer the complaint.' };
}

/* One month of works: court first, then an unpaid complaint grows teeth,
   then a fresh complaint may land. force is the test hook, the same
   shape as forceBuildFailure. */
export function tickNeighbourWorks(S, land, { force = null } = {}) {
  const rec = ensureNeighbourWorks(land);
  if (!rec) return null;
  if (rec.court) {
    rec.court.monthsLeft -= 1;
    if (rec.court.monthsLeft <= 0) {
      const amount = rec.court.compensationPlayer;
      walletMove(S, -amount, `Court pay-out to neighbours at ${land.name}`, 'housing');
      rec.paidPlayer += amount; rec.court = null; rec.pending = null;
      /* The court stops the works for a month while screens go up. */
      if ((land.clearingMonths || 0) > 0) land.clearingMonths += 1;
      if (land.buildProject) { land.buildProject.monthsLeft += 1; const st = land.buildProject.stages?.[land.buildProject.stageIndex]; if (st) st.monthsLeft += 1; }
      rec.chanceMonthly = +(rec.chanceMonthly * 0.5).toFixed(3);
      recordJournal(S, `The neighbours won in court over the work at ${land.name}: you paid ${formatMoney(amount, S.country)} and the work stops for a month while dust screens go up.`, 'housing');
      return { courtPaid: amount };
    }
    return { courtMonthsLeft: rec.court.monthsLeft };
  }
  if (rec.pending) {
    rec.pending.monthsWaiting = (rec.pending.monthsWaiting || 0) + 1;
    /* No silent money: a normal complaint waits for the player. Only
       rushed or long-hours work left unpaid goes to court on its own. */
    if (rec.pending.monthsWaiting >= 2 && (rec.plan === 'rushed' || rec.hours === 'long')) {
      openCourt(S, land, rec, 'the complaint was left unpaid for two months');
      return { court: true };
    }
    return { pending: true };
  }
  if (rec.monthsLeft <= 0) return null;
  rec.monthsLeft -= 1;
  /* The draw comes off the record, not the shared random stream, so a
     neighbour complaining never changes a contractor or a tenant. */
  const draw = (hashSeed(`${S.seed}|neighbour-complaint|${land.id}|${S.year}|${S.month}|${rec.complaints}`) % 10000) / 10000;
  const complain = force === 'complaint' || (force !== 'none' && draw < rec.chanceMonthly);
  if (!complain) {
    if (rec.monthsLeft === 0) recordJournal(S, `The ${rec.kind === 'demolition' ? 'demolition' : 'building work'} at ${land.name} is done and the neighbours never complained. ${rec.neighbours.map(n => n.name).join(' and ')} still say hello.`, 'housing');
    return { quiet: true };
  }
  const n = rec.neighbours[rec.complaints % Math.max(1, rec.neighbours.length)] || { name: 'A neighbour' };
  rec.complaints += 1;
  rec.pending = { name: n.name, monthsWaiting: 0, year: S.year, month: S.month };
  recordJournal(S, `${n.name} complained about the ${rec.kind === 'demolition' ? 'demolition' : 'building work'} at ${land.name}: ${rec.hours === 'long' ? 'noise from early morning to night' : 'dust over everything'}. Pay ${formatMoney(rec.compensationPlayer, S.country)}, fix it for ${formatMoney(Math.round(rec.compensationPlayer / 2), S.country)}, or refuse and risk court at about ${aboutMoney(rec.compensationPlayer * 3, S.country)}.`, 'housing');
  return { complaint: n.name };
}
