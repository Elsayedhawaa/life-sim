/* Weak16-B — hobbies, sport, media, phone/internet and language
   learning. Leaf module (data + rng only) so the activity engine, the
   monthly settlement and the views all read one catalogue and one
   quote, with no import cycle.

   Everything priced here is a MODELLED 2026 USD anchor at local cost
   of living (eraUsdCost, the basis weak15-D set for habits), not a
   sourced price list. Era/country start years are modelled broad
   shapes (when a thing reached ordinary households in that country),
   disclosed as such on screen. */
import { eraUsdCost } from '../data/economy.js';
import { clamp } from '../core/rng.js';

/* ---- Extra habits: the catalogue used to stop at jog/gym/swim/read.
   A life had no team sport, no instrument, no cinema, no language
   practice — and no skill in any of them. `skill` names the hobby
   record the session feeds; `injury` is the modelled base chance of
   a knock that stops physical habits for a month or two. */
export const LEISURE_ACTIVITIES = [
  { id: 'football', group: 'body', label: 'Play football with a team', icon: 'fitness', costEgp: 0, repeat: 'month', minAge: 6, skill: 'football', injury: 0.04, physical: true, effects: { health: 3, happiness: 3, social: 3 }, looks: 1, line: 'A full match with the same faces. You are not the weakest link any more.' },
  { id: 'tennis', group: 'body', label: 'Play tennis', icon: 'fitness', costEgp: 0, repeat: 'month', minAge: 8, skill: 'tennis', injury: 0.02, physical: true, effects: { health: 3, happiness: 2, social: 2 }, looks: 1, line: 'An hour on court. Your second serve is starting to land.' },
  { id: 'martial', group: 'body', label: 'Martial arts training', icon: 'fitness', costEgp: 0, repeat: 'month', minAge: 6, skill: 'martial', injury: 0.03, physical: true, effects: { health: 3, happiness: 2, stress: -3 }, looks: 1, line: 'Forms, pads and discipline. The instructor nodded once. That is praise.' },
  { id: 'cycling', group: 'body', label: 'Cycle for fitness', icon: 'fitness', costEgp: 0, repeat: 'month', minAge: 8, skill: 'cycling', injury: 0.02, physical: true, effects: { health: 3, happiness: 2 }, looks: 1, line: 'Long rides at the weekend. The hills near home feel shorter.' },
  { id: 'music', group: 'mind', label: 'Practise an instrument', icon: 'music', costEgp: 0, repeat: 'month', minAge: 5, skill: 'music', creative: true, effects: { happiness: 3, stress: -3 }, line: 'Scales first, then the piece you actually like. It is coming together.' },
  { id: 'art', group: 'mind', label: 'Draw or paint', icon: 'art', costEgp: 0, repeat: 'month', minAge: 4, skill: 'art', creative: true, effects: { happiness: 3, stress: -3 }, line: 'An evening with paper and colour. One page is worth keeping.' },
  { id: 'chess', group: 'mind', label: 'Chess and board games', icon: 'dice', costEgp: 0, repeat: 'month', minAge: 6, skill: 'chess', effects: { smarts: 2, happiness: 2, social: 2 }, line: 'A long game, one blunder, and a rematch already agreed.' },
  { id: 'garden', group: 'mind', label: 'Work in the garden', icon: 'leaf', costEgp: 0, repeat: 'month', minAge: 8, skill: 'garden', needsHome: true, effects: { health: 1, happiness: 3, stress: -4 }, line: 'Weeds out, seedlings in. Something you planted is actually growing.' },
  { id: 'fishing', group: 'social', label: 'Go fishing', icon: 'fish', costEgp: 0, repeat: 'month', minAge: 8, skill: 'fishing', effects: { happiness: 3, stress: -4, social: 1 }, line: 'Quiet water, a slow morning, and one story about the one that got away.' },
  { id: 'cinema', group: 'social', label: 'Go to the cinema', icon: 'film', costEgp: 0, repeat: 'month', minAge: 5, effects: { happiness: 3, social: 1 }, line: 'A big screen, a dark room, and two hours inside another life.' },
  { id: 'screen', group: 'mind', label: 'Watch a film or match at home', icon: 'film', costEgp: 0, repeat: 'month', minAge: 4, effects: { happiness: 2, stress: -2 }, line: 'An evening in front of a good film. Nobody talked over the best part.' },
  { id: 'gaming', group: 'mind', label: 'Play video games', icon: 'dice', costEgp: 0, repeat: 'month', minAge: 8, availableFrom: 1980, skill: 'gaming', effects: { happiness: 3, stress: -2 }, line: 'A few evenings of games. You finally beat the level that beat you.' },
  { id: 'lang_english', group: 'mind', label: 'Practise English', icon: 'books', costEgp: 0, repeat: 'month', minAge: 6, language: 'english', effects: { smarts: 1, happiness: 1 }, line: 'English practice: listening, speaking, and words that stick this time.' },
  { id: 'lang_german', group: 'mind', label: 'Practise German', icon: 'books', costEgp: 0, repeat: 'month', minAge: 6, language: 'german', effects: { smarts: 1, happiness: 1 }, line: 'German practice: cases, word order, and one conversation that held up.' },
  { id: 'lang_french', group: 'mind', label: 'Practise French', icon: 'books', costEgp: 0, repeat: 'month', minAge: 6, language: 'french', effects: { smarts: 1, happiness: 1 }, line: 'French practice: sounds your mouth is learning to make.' },
  { id: 'lang_japanese', group: 'mind', label: 'Practise Japanese', icon: 'books', costEgp: 0, repeat: 'month', minAge: 6, language: 'japanese', effects: { smarts: 1, happiness: 1 }, line: 'Japanese practice: characters, listening, and slow real sentences.' },
  /* Weak24-A: every citizenship language has a learning route. Dutch,
     Turkish, Italian, Portuguese, Hindi, Swedish and Arabic were
     asked for at naturalisation with no in-game way to learn them —
     the blocked screen said "learn the language first" and there was
     nowhere to go. Same modelled era/country price as the four above. */
  { id: 'lang_arabic', group: 'mind', label: 'Practise Arabic', icon: 'books', costEgp: 0, repeat: 'month', minAge: 6, language: 'arabic', effects: { smarts: 1, happiness: 1 }, line: 'Arabic practice: script, listening, and slow real sentences.' },
  { id: 'lang_dutch', group: 'mind', label: 'Practise Dutch', icon: 'books', costEgp: 0, repeat: 'month', minAge: 6, language: 'dutch', effects: { smarts: 1, happiness: 1 }, line: 'Dutch practice: hard sounds, word order, and one conversation that held up.' },
  { id: 'lang_italian', group: 'mind', label: 'Practise Italian', icon: 'books', costEgp: 0, repeat: 'month', minAge: 6, language: 'italian', effects: { smarts: 1, happiness: 1 }, line: 'Italian practice: sounds your mouth is learning to make, and words that stick.' },
  { id: 'lang_portuguese', group: 'mind', label: 'Practise Portuguese', icon: 'books', costEgp: 0, repeat: 'month', minAge: 6, language: 'portuguese', effects: { smarts: 1, happiness: 1 }, line: 'Portuguese practice: nasal sounds, listening, and slow real sentences.' },
  { id: 'lang_hindi', group: 'mind', label: 'Practise Hindi', icon: 'books', costEgp: 0, repeat: 'month', minAge: 6, language: 'hindi', effects: { smarts: 1, happiness: 1 }, line: 'Hindi practice: script, listening, and one conversation that held up.' },
  { id: 'lang_swedish', group: 'mind', label: 'Practise Swedish', icon: 'books', costEgp: 0, repeat: 'month', minAge: 6, language: 'swedish', effects: { smarts: 1, happiness: 1 }, line: 'Swedish practice: pitch, word order, and words that stick this time.' },
  { id: 'lang_turkish', group: 'mind', label: 'Practise Turkish', icon: 'books', costEgp: 0, repeat: 'month', minAge: 6, language: 'turkish', effects: { smarts: 1, happiness: 1 }, line: 'Turkish practice: vowel harmony, suffixes, and slow real sentences.' },
];

/* Existing habits that also build a named skill. */
export const HABIT_SKILL = {
  jog: 'running', gym: 'strength', swim: 'swimming', read: 'reading',
  course: 'study', club: 'club', volunteer: 'volunteering',
};
export const SKILL_LABEL = {
  football: 'Football', tennis: 'Tennis', martial: 'Martial arts',
  cycling: 'Cycling', music: 'Music', art: 'Art', chess: 'Chess',
  garden: 'Gardening', fishing: 'Fishing', gaming: 'Gaming',
  running: 'Running', strength: 'Strength', swimming: 'Swimming',
  reading: 'Reading', study: 'Study', club: 'Club life',
  volunteering: 'Volunteering',
};
export const PHYSICAL_ACTIVITIES = ['jog', 'gym', 'swim', 'football', 'tennis', 'martial', 'cycling'];
export const INJURY_BASE = { jog: 0.015, gym: 0.02, swim: 0.005, football: 0.04, tennis: 0.02, martial: 0.03, cycling: 0.02 };

export function activityLabelFor(S, act) {
  if (!act) return '';
  if (act.id === 'football' && ['usa', 'can'].includes(S?.country))
    return 'Play soccer with a team';
  if (act.id === 'screen') {
    if ((S?.year ?? 2026) < 1970) return 'Listen to the radio / watch TV at home';
    if ((S?.year ?? 2026) < 2005) return 'Watch TV or a video at home';
    return 'Stream a film or match at home';
  }
  if (act.id === 'gaming' && (S?.year ?? 2026) < 1995) return 'Play computer games';
  /* Weak25-B era shape (modelled): vaping reaches ordinary shops
     around 2010; before that the button is cigarettes only. Both
     feed the one nicotine dependence record. */
  if (act.id === 'smoke' && (S?.year ?? 2026) >= 2010) return 'Smoke or vape';
  return act.label || act.name || act.id;
}

/* ---- Hobby skill: 0-100, gains diminish as it fills, old age slows
   physical gains, a year away lets it rust. Caps are real: nobody
   farms to 100 in a season because each month is one session and the
   gain shrinks toward the top. */
export function hobbySkillOf(S, skill) {
  const rec = S?.hobbySkills?.[skill];
  return rec && Number.isFinite(Number(rec.level)) ? clamp(Number(rec.level)) : 0;
}
export function hobbyLevelWord(level) {
  return level >= 85 ? 'expert' : level >= 65 ? 'advanced'
    : level >= 45 ? 'confident' : level >= 25 ? 'improving'
    : level > 0 ? 'beginner' : 'new';
}
export function hobbyGain(S, act) {
  const skill = act.skill || HABIT_SKILL[act.id];
  if (!skill) return 0;
  const level = hobbySkillOf(S, skill);
  const headroom = Math.max(0.15, Math.min(1, (100 - level) / 60));
  const ageScale = act.physical || PHYSICAL_ACTIVITIES.includes(act.id)
    ? ((S.player?.age ?? 30) >= 70 ? 0.5 : (S.player?.age ?? 30) >= 55 ? 0.75 : 1) : 1;
  const childScale = (S.player?.age ?? 30) < 18 ? 1.25 : 1;
  return Math.max(level >= 99 ? 0 : 1, Math.round(4 * headroom * ageScale * childScale));
}

/* Modelled injury chance for one month of a physical habit. Skill and
   fitness protect; age and poor health expose. Never zero, never a
   certainty — and disclosed on the button, not a surprise tax. */
export function injuryChance(S, act) {
  const base = INJURY_BASE[act.id] ?? act.injury ?? 0;
  if (!base) return 0;
  const age = S.player?.age ?? 30;
  const health = S.player?.vitals?.health ?? 70;
  const skill = act.skill || HABIT_SKILL[act.id];
  const level = skill ? hobbySkillOf(S, skill) : 0;
  let p = base * (1 - Math.min(0.5, level / 200));
  if (age >= 55) p *= 1.6; else if (age >= 40) p *= 1.25;
  if (health < 40) p *= 1.8; else if (health < 60) p *= 1.3;
  if ((S.skills?.fitness ?? 50) >= 75) p *= 0.8;
  return Math.min(0.12, Math.max(0.002, p));
}
export function activeInjury(S) {
  const inj = S?.medical?.sportInjury;
  if (!inj || !Number.isFinite(Number(inj.untilMonthIndex))) return null;
  return (S.year * 12 + S.month) <= Number(inj.untilMonthIndex) ? inj : null;
}

/* ---- Language learning. Progress 0-100 per language; the level word
   follows the CEFR shape the exams certify. A practice month moves
   it a few points, less as it fills; months away let it slip. */
/* Weak24-A: all eleven languages the citizenship table asks for, one
   owner — practice habits, exams, seeding and the naturalisation
   language check all read this map. */
export const LANGUAGE_NAMES = {
  english: 'English', german: 'German', french: 'French', japanese: 'Japanese',
  arabic: 'Arabic', dutch: 'Dutch', italian: 'Italian', portuguese: 'Portuguese',
  hindi: 'Hindi', swedish: 'Swedish', turkish: 'Turkish',
};
export function languageProgressOf(S, code) {
  const rec = S?.languageLearning?.[code];
  return rec && Number.isFinite(Number(rec.points)) ? clamp(Number(rec.points)) : 0;
}
export function languageLevelWord(points) {
  return points >= 90 ? 'C1' : points >= 75 ? 'B2' : points >= 55 ? 'B1'
    : points >= 35 ? 'A2' : points >= 15 ? 'A1' : 'starting out';
}
/* What the record already says, for old saves and school languages:
   a held "German B2" or "English (C1)" seeds real progress instead
   of starting the player from zero in a language they hold. */
export function seededLanguagePoints(S, code) {
  const name = LANGUAGE_NAMES[code];
  if (!name) return 0;
  let pts = 0;
  for (const entry of (S?.education?.languages || [])) {
    const t = String(entry);
    if (!new RegExp(`^${name}\\b`, 'i').test(t)) continue;
    if (/native|fluent|c2/i.test(t)) pts = Math.max(pts, 100);
    else if (/c1/i.test(t)) pts = Math.max(pts, 90);
    else if (/b2|advanced/i.test(t)) pts = Math.max(pts, 75);
    else if (/b1|intermediate/i.test(t)) pts = Math.max(pts, 55);
    else if (/a2/i.test(t)) pts = Math.max(pts, 35);
    else if (/a1|basic|elementary/i.test(t)) pts = Math.max(pts, 15);
    else pts = Math.max(pts, 100); /* bare name = the home language */
  }
  for (const cert of (S?.credentials?.languageCerts || [])) {
    if (!new RegExp(`^${name}\\b`, 'i').test(String(cert?.lang || ''))) continue;
    /* Weak24-A: the certificate seeds the level it names. A B1 exam
       used to seed B2 (75) because every non-C1 cert read as 75. */
    const t = String(cert.lang);
    if (/native|fluent|c2/i.test(t)) pts = Math.max(pts, 100);
    else if (/c1/i.test(t)) pts = Math.max(pts, 90);
    else if (/b2|advanced|n2|level 2/i.test(t)) pts = Math.max(pts, 75);
    else if (/b1|intermediate/i.test(t)) pts = Math.max(pts, 55);
    else if (/a2/i.test(t)) pts = Math.max(pts, 35);
    else if (/a1|basic|elementary/i.test(t)) pts = Math.max(pts, 15);
    else pts = Math.max(pts, 75);
  }
  return pts;
}
export function languageGain(S, code) {
  const pts = Math.max(languageProgressOf(S, code), seededLanguagePoints(S, code));
  if (pts >= 100) return 0;
  const headroom = Math.max(0.2, Math.min(1, (100 - pts) / 55));
  const smartsScale = 0.7 + Math.min(0.6, Math.max(0, ((S.player?.vitals?.smarts ?? 60) - 40)) / 100);
  const childScale = (S.player?.age ?? 30) < 18 ? 1.2 : 1;
  const online = (S.year >= 2010 && S.leisureMemberships?.broadband) ? 1.25 : 1;
  return Math.max(1, Math.round(6 * headroom * smartsScale * childScale * online));
}
/* Exam odds follow what was actually learned. Was: 72% for anyone,
   studied or not — a smarts-20 life passed IELTS four times in five.
   A fluent speaker sits at the cap; a beginner at the floor. */
export function languageExamPassChance(S, code) {
  const pts = Math.max(languageProgressOf(S, code), seededLanguagePoints(S, code));
  const smarts = S.player?.vitals?.smarts ?? 60;
  return Math.min(0.95, Math.max(0.05, 0.05 + (pts / 100) * 0.85 + (smarts - 60) * 0.002));
}
export const EXAM_LANGUAGE_CODE = {
  ielts_academic: 'english', toefl_ibt: 'english', goethe_b2: 'german',
  tcf_canada: 'french', jlpt_n2: 'japanese',
  /* Weak24-A: a B1 exam for every other citizenship language, so the
     practice route ends in a certificate the route accepts. */
  arabic_b1: 'arabic', dutch_nt2_b1: 'dutch', italian_cils_b1: 'italian',
  portuguese_caple_b1: 'portuguese', hindi_b1: 'hindi',
  swedish_b1: 'swedish', turkish_b1: 'turkish',
};

/* ---- Subscriptions. One catalogue; the join quote, the Finance row
   and the monthly settlement all read it. `from` is the modelled
   year the service reached ordinary households in each of the 18
   countries (broad shape, disclosed). Prices are modelled monthly
   2026 USD anchors — streaming was $120 a month, which no household
   pays; it is $18 now, and old records are corrected to it. */
const ALL18 = ['egy', 'sau', 'uae', 'gbr', 'usa', 'deu', 'can', 'aus', 'nld', 'fra', 'jpn', 'ita', 'sgp', 'bra', 'ind', 'che', 'swe', 'tur'];
const fromMap = (base, overrides = {}) =>
  Object.fromEntries(ALL18.map(c => [c, overrides[c] ?? base]));
export const SUBSCRIPTIONS = {
  gym: { label: 'Gym membership', monthlyUsd: 50, from: fromMap(1960), note: 'Gym sessions are included; no session fee on top.' },
  sports_club: { label: 'Sports club membership', monthlyUsd: 70, from: fromMap(1960), note: 'Football, tennis and martial arts sessions are included.' },
  newspaper: { label: 'Newspaper subscription', monthlyUsd: 12, from: fromMap(1960), note: 'Reading costs nothing extra while it runs.' },
  broadband: { label: 'Fast home internet', monthlyUsd: 45, note: 'On top of the phone and internet already in the living basket. Helps online language practice and a creator channel.',
    from: fromMap(2001, { egy: 2002, sau: 2004, uae: 2003, ind: 2004, tur: 2003, fra: 2001, ita: 2001, bra: 2001, jpn: 2001 }) },
  /* Weak29-B: a mobile contract is a handset-and-plan deal on top of
     the basic phone share already in the living basket (the same
     shape as fast home internet). `from` is the modelled year a
     contract mobile reached ordinary households in each country —
     no mobile contract in 1960 anywhere, and later in Egypt/India
     than in the USA/UK (broad shape, disclosed as modelled). */
  mobile: { label: 'Mobile phone contract', monthlyUsd: 35, note: 'A handset-and-plan contract on top of the basic phone share in the living basket (modelled price).',
    from: fromMap(1997, { usa: 1995, gbr: 1995, deu: 1996, nld: 1996, swe: 1996, che: 1996, fra: 1997, ita: 1997, jpn: 1997, can: 1997, aus: 1997, sgp: 1997, uae: 1998, sau: 1999, egy: 1999, tur: 1998, bra: 1998, ind: 2000 }) },
  streaming: { label: 'Streaming subscription', monthlyUsd: 18, note: 'Films and matches at home cost nothing extra while it runs.',
    from: fromMap(2014, { usa: 2007, can: 2010, bra: 2011, gbr: 2012, swe: 2012, nld: 2013, deu: 2014, fra: 2014, che: 2014, aus: 2015, ita: 2015, jpn: 2015, egy: 2016, sau: 2016, uae: 2016, sgp: 2016, ind: 2016, tur: 2016 }) },
  music_streaming: { label: 'Music streaming', monthlyUsd: 11, note: 'Music practice costs less while it runs.',
    from: fromMap(2012, { swe: 2008, gbr: 2009, fra: 2009, nld: 2010, deu: 2012, usa: 2011, can: 2014, jpn: 2016, egy: 2018, sau: 2018, uae: 2018, ind: 2019, tur: 2013, bra: 2014 }) },
};
export const SUBSCRIPTION_KINDS = Object.keys(SUBSCRIPTIONS);

export function subscriptionQuote(S, kind, termMonths = null) {
  const def = SUBSCRIPTIONS[kind];
  if (!def) return { ok: false, kind, lock: 'Unknown subscription.' };
  const monthlyLocal = Math.round(eraUsdCost(def.monthlyUsd, S.country, S.year));
  const from = def.from[S.country] ?? 9999;
  const terms = CONTRACT_TERMS[kind] || null;
  const term = terms ? (terms.terms.includes(Number(termMonths)) ? Number(termMonths) : terms.terms[terms.terms.length - 1]) : null;
  let lock = null;
  if (S.gameOver) lock = 'This life is over.';
  else if ((S.legal?.jail?.monthsLeft ?? 0) > 0) lock = 'Not available while you are inside.';
  else if ((S.player?.age ?? 0) < 18) lock = 'Subscriptions are in an adult name. From age 18.';
  else if (S.year < from) lock = `Not here yet in ${S.year}. This reaches ordinary households here from about ${from} (modelled).`;
  else if (S.leisureMemberships?.[kind]) lock = 'Already running. Cancel it first if you want to change.';
  else if (terms && contractRejoinWaitMonths(S, kind) > 0)
    lock = `You left this contract recently. The same deal can be joined again in ${contractRejoinWaitMonths(S, kind)} month${contractRejoinWaitMonths(S, kind) === 1 ? '' : 's'} (modelled cooling-off, so cancelling and rejoining cannot farm a fresh deal).`;
  return { ok: !lock, kind, label: def.label, monthlyUsd: def.monthlyUsd, monthlyLocal, from, note: def.note, lock,
    termMonths: term, contract: !!terms,
    contractNote: terms ? `${term}-month contract (modelled terms). Leaving early costs ${terms.exitRate * 100}% of the months left, capped at ${terms.exitCapMonths} months of payments${terms.midRise ? `; the price rises ${terms.midRise * 100}% after month 12` : ''}; after the end date it rolls on at ${Math.round((terms.outFactor - 1) * 100)}% more unless you renew or cancel.` : null };
}

/* ---- Weak29-B household contracts. Gym/leisure, broadband and
   mobile are contracts, not rolling subscriptions: a fixed term,
   a named mid-contract rise (broadband/mobile), an early-exit fee
   of the months left capped (modelled), a dearer out-of-contract
   price, and — for the gym — one freeze per term. Old saves hold
   memberships with no contract record: those stay rolling monthly
   and cancel free, exactly as they were sold. Every figure here is
   modelled and labelled so on screen. */
export const CONTRACT_TERMS = {
  gym: { terms: [12], exitCapMonths: 3, exitRate: 0.5, outFactor: 1.10, freezable: true },
  sports_club: { terms: [12], exitCapMonths: 3, exitRate: 0.5, outFactor: 1.10, freezable: true },
  broadband: { terms: [12, 24], exitCapMonths: 6, exitRate: 0.8, outFactor: 1.20, midRise: 0.05 },
  mobile: { terms: [12, 24], exitCapMonths: 6, exitRate: 0.8, outFactor: 1.20, midRise: 0.05 },
};
export const contractMonthIndex = (S) => (Number(S?.year) || 0) * 12 + (Number(S?.month) || 1);
export function contractOf(S, kind) {
  const c = S?.leisureMemberships?.[kind]?.contract;
  return c && Number.isFinite(Number(c.endsMonthIndex)) ? c : null;
}
export function contractMonthsLeft(S, kind) {
  const c = contractOf(S, kind);
  return c ? Math.max(0, Number(c.endsMonthIndex) - contractMonthIndex(S)) : 0;
}
export function contractFrozen(S, kind) {
  const c = contractOf(S, kind);
  return !!c && Number(c.frozenUntilMonthIndex || 0) >= contractMonthIndex(S);
}
/* Price factor over the catalogue month: the named mid-contract
   rise from month 13, then the out-of-contract price once the term
   has ended. A frozen gym month is not charged at all (settlement
   and the quoted total both read contractFrozen). */
export function contractPriceFactor(S, kind) {
  const c = contractOf(S, kind);
  const terms = CONTRACT_TERMS[kind];
  if (!c || !terms) return 1;
  if (contractMonthsLeft(S, kind) <= 0) return terms.outFactor;
  const elapsed = contractMonthIndex(S) - Number(c.startMonthIndex || contractMonthIndex(S));
  return terms.midRise && elapsed >= 12 ? 1 + terms.midRise : 1;
}
export function contractMonthlyLocal(S, kind) {
  const rec = S?.leisureMemberships?.[kind];
  if (!rec || !(Number(rec.monthlyUsd) > 0)) return 0;
  return Math.round(eraUsdCost(Number(rec.monthlyUsd) * contractPriceFactor(S, kind), S.country, S.year));
}
/* Early exit: the months left at the current monthly price, at the
   modelled exit rate, capped at the modelled cap in months of
   payments. This is the one figure the panel prints and the cancel
   action charges — quote equals charge. */
export function contractExitFeeLocal(S, kind) {
  const terms = CONTRACT_TERMS[kind];
  const left = contractMonthsLeft(S, kind);
  if (!terms || left <= 0) return 0;
  return Math.round(Math.min(left, terms.exitCapMonths) * contractMonthlyLocal(S, kind) * terms.exitRate);
}
export function contractEndLabel(S, kind) {
  const c = contractOf(S, kind);
  if (!c) return null;
  const idx = Number(c.endsMonthIndex);
  const month = ((idx - 1) % 12) + 1;
  const year = Math.floor((idx - month) / 12);
  return { month, year };
}
/* No repeat-join farm: leaving a contract early starts a modelled
   three-month cooling-off before the same deal can be joined again. */
export function contractRejoinWaitMonths(S, kind) {
  const ended = Number(S?.leisureContractHistory?.[kind]?.lastEarlyExitMonthIndex || 0);
  if (!ended) return 0;
  return Math.max(0, ended + 3 - contractMonthIndex(S));
}
/* One panel line, each fact once, simple English. `fmt` is the
   caller's money formatter so this leaf module stays cycle-free. */
export function contractPanelLine(S, kind, fmt, monthNames) {
  const def = SUBSCRIPTIONS[kind];
  if (!def || !S?.leisureMemberships?.[kind]) return '';
  const monthly = contractMonthlyLocal(S, kind);
  const c = contractOf(S, kind);
  if (!c) return `${def.label}: ${fmt(monthly)}/mo (modelled), charged monthly until cancelled.`;
  const end = contractEndLabel(S, kind);
  const endText = `${monthNames[end.month - 1]} ${end.year}`;
  const left = contractMonthsLeft(S, kind);
  const terms = CONTRACT_TERMS[kind];
  if (contractFrozen(S, kind))
    return `${def.label}: frozen, so no charge this month (modelled terms). The contract now ends ${endText}; leaving now costs ${fmt(contractExitFeeLocal(S, kind))}.`;
  if (left <= 0)
    return `${def.label}: ${fmt(monthly)}/mo (modelled), out of contract since ${endText}. Renew to go back to the contract price, or cancel free.`;
  const rise = terms.midRise && contractPriceFactor(S, kind) > 1
    ? ` The price already includes the ${terms.midRise * 100}% rise after month 12.` : '';
  return `${def.label}: ${fmt(monthly)}/mo (modelled), contract ends ${endText} (${left} month${left === 1 ? '' : 's'} left). Leaving now costs ${fmt(contractExitFeeLocal(S, kind))}; after ${endText} it rolls on at ${Math.round((terms.outFactor - 1) * 100)}% more unless you renew or cancel.${rise}`;
}

/* Which session fees a running subscription already covers, so a
   member is never charged twice for the same thing. */
export const SUBSCRIPTION_COVERS = {
  gym: ['gym'],
  sports_club: ['football', 'tennis', 'martial'],
  newspaper: ['read'],
  streaming: ['screen'],
  music_streaming: [],
  broadband: [],
  mobile: [],
};
export function subscriptionCovers(S, actId) {
  return SUBSCRIPTION_KINDS.some(kind =>
    S?.leisureMemberships?.[kind] && !contractFrozen(S, kind) && (SUBSCRIPTION_COVERS[kind] || []).includes(actId));
}

/* Session prices for the new habits (modelled 2026 USD anchors).
   Language practice follows its era: an evening class before the
   web, coursebooks and tapes in between, an app and a tutor now —
   cheaper with fast home internet, which is what it is for. */
export const LEISURE_ACTIVITY_USD2026 = {
  football: 25, tennis: 45, martial: 50, cycling: 20, music: 30,
  art: 25, chess: 10, garden: 20, fishing: 30, cinema: 30,
  screen: 12, gaming: 35,
};
export function leisureActivityUsd(S, act) {
  if (act.language) {
    const base = S.year < 1995 ? 60 : S.year < 2010 ? 40 : 35;
    return (S.year >= 2010 && S.leisureMemberships?.broadband) ? Math.round(base / 2) : base;
  }
  let usd = LEISURE_ACTIVITY_USD2026[act.id];
  if (usd == null) return null;
  if (act.id === 'music' && S.leisureMemberships?.music_streaming) usd = Math.round(usd / 2);
  if (act.id === 'screen' && S.year < 2005) usd = 0; /* broadcast TV and radio were in the basket */
  return usd;
}
