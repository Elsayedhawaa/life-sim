/* ============================================================================
   Remodel Phase 4 — reaction and dialogue layer.

   One place decides what an NPC says, from the record that already exists:
   traits and personMind, the relationship numbers, the memories the player
   actually made with them, their money and health, where they live, and the
   year. "Voice" is living text dialogue, never audio.

   No new event cards live here. Existing scenes and player actions ask this
   layer for a line about a real situation (an ask, a gift, a refusal, a
   conversation topic, an open promise). When nothing real applies, the
   contextual line is '' — no generic filler, as before.
   ========================================================================== */

import { hashSeed } from '../core/rng.js';
import { getCountry, countryNameInSentence, formatMoney } from '../data/countries.js';
import { convertCurrency, eraSalary } from '../data/economy.js';
import { getMemories } from './npcMemory.js';
import { personMind } from './personMind.js';
import { memoryQuote } from './recordDraw.js';

const num = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

/* The strongest trait is the voice; ties break in a fixed order so the same
   person always sounds like themselves. Thrift and loyalty come from
   personMind, which is derived from the saved traits, never rerolled. */
function voiceOf(p, mind) {
  const t = p.traits || {};
  const scores = [
    ['warm', num(t.warmth, 50)],
    ['proud', num(t.pride, 50)],
    ['material', num(t.materialism, 50)],
    ['traditional', num(t.traditionalism, 50)],
    ['ambitious', num(t.ambition, 50)],
    ['steady', Math.max(num(t.reliability, 50), num(mind.loyalty, 50))],
    ['thrifty', num(mind.thrift, 50)],
    ['independent', num(mind.independence, 50)],
  ];
  scores.sort((a, b) => b[1] - a[1]);
  return scores[0][1] >= 62 ? scores[0][0] : 'plain';
}

/* How each voice finishes a thought. Plain words, different people. */
const VOICE_CLAUSES = {
  warm: [
    'I am not saying it to make you feel bad.',
    'We go back too far for me to dress it up.',
    'Just be honest with me, that is enough.',
  ],
  proud: [
    'I do not ask twice.',
    'I would rather manage alone than beg.',
    'Do not make me regret saying it out loud.',
  ],
  material: [
    'Money is the part that decides it, not good wishes.',
    'I know exactly what it costs. I counted.',
    'Help that arrives late is not much help.',
  ],
  traditional: [
    'Family carries each other. That is how it should be.',
    'People remember who stood by their own.',
    'Family should show up for each other.',
  ],
  ambitious: [
    'I am trying to build something, not sit still.',
    'Give me a fair chance and I will do the rest.',
    'Standing still is the one thing I cannot afford.',
  ],
  steady: [
    'I keep my word. I am asking you to keep yours.',
    'No drama. Just say yes or no.',
    'I have thought it through before coming to you.',
  ],
  thrifty: [
    'I hate owing anyone anything.',
    'Every bit of it would go where I said.',
    'I would not ask if I had another way.',
  ],
  independent: [
    'I can manage either way. I am telling you, not leaning on you.',
    'Do not do it out of pity. I will not take pity.',
    'My life is mine to carry. This is one rough month.',
  ],
  plain: [
    'That is the truth of it.',
    'I wanted you to hear it from me.',
    'Say what you can do, and I will plan around it.',
  ],
};

/* What a remembered deed sounds like when the person brings it up. The
   paraphrase is by kind; the summary on the record stays the evidence. */
const MEMORY_PHRASES = {
  refused_help: 'you said no when I asked for help',
  broke_promise: 'you broke your word to me',
  betrayed: 'you let me down when it mattered',
  insulted: 'you spoke to me like I was nothing',
  neglected: 'you went quiet when I needed you',
  helped_money: 'you helped me when money was short',
  kept_promise: 'you kept your word to me',
  supported_crisis: 'you stood by me in a bad time',
  gift: 'you thought of me without being asked',
  visited: 'you made time for me',
  proud_moment: 'you were there for my good day',
  made_promise: 'you made me a promise',
};

function memoryClause(ctx, memory) {
  if (!memory) return '';
  const recorded = memoryQuote(memory);
  if (recorded) return `I still remember: ${recorded.replace(/\.*$/, '')}.`;
  const phrase = MEMORY_PHRASES[memory.kind];
  if (!phrase) return '';
  const years = Math.max(0, ctx.S.year - num(memory.year, ctx.S.year));
  const when = years >= 2 ? `${years} years ago, ` : years === 1 ? 'Last year, ' : '';
  const shapes = [
    `${when}${when ? phrase : phrase.charAt(0).toUpperCase() + phrase.slice(1)}. I have not forgotten that.`,
    `I still remember: ${when.toLowerCase()}${phrase}.`,
    `${when}${phrase.charAt(0).toUpperCase() + phrase.slice(1)}. That stays with a person.`,
  ];
  return pickShape(ctx, `memory:${memory.kind}`, shapes);
}

function pickShape(ctx, salt, shapes) {
  if (!shapes.length) return '';
  const key = [
    ctx.S.seed, ctx.p.id, ctx.kind, salt, ctx.voice,
    ctx.memory?.id || ctx.memory?.summary || '',
    ctx.amount || '', ctx.topic || '',
    /* The person-card line is stable within a year, then the same
       memory is said in the person's other words: one exact quote
       repeated for a decade read as a recording, not a person. */
    ctx.kind === 'contextual' ? ctx.S.year : '',
  ].join('|');
  return shapes[hashSeed(key) % shapes.length];
}

function roleWord(p) {
  const label = String(p.relationLabel || p.role || '').replace(/^Your\s+/i, '').toLowerCase();
  return label || 'family';
}

function placeOf(S, p) {
  const home = getCountry(p.residenceCountry || S.country);
  return home.cities.includes(p.city) ? `${p.city}, ${home.name}` : countryNameInSentence(p.residenceCountry || S.country);
}

function buildContext(S, p, situation = {}) {
  const mind = personMind(S, p);
  const memories = getMemories(p);
  const negative = memories.find(m => ['refused_help', 'broke_promise', 'betrayed', 'insulted', 'neglected'].includes(m.kind));
  const positive = memories.find(m => ['helped_money', 'kept_promise', 'supported_crisis', 'gift', 'visited', 'proud_moment'].includes(m.kind));
  const amount = Math.max(0, Math.round(num(situation.amount)));
  return {
    S, p, mind,
    kind: situation.kind || 'contextual',
    topic: situation.topic || '',
    purpose: situation.purpose || '',
    amount,
    amountText: amount > 0 ? formatMoney(amount, S.country) : '',
    voice: voiceOf(p, mind),
    memories,
    memory: situation.memory || negative || positive || memories[0] || null,
    negative, positive,
    role: roleWord(p),
    place: placeOf(S, p),
    abroad: (p.residenceCountry || S.country) !== S.country,
    job: p.career?.title && !['Retired', 'Seeking Work'].includes(p.career.title) ? p.career.title : '',
    savingsPlayerCurr: Math.round(convertCurrency(num(p.career?.savingsLocal), p.residenceCountry || S.country, S.country, S.year)),
    incomePlayerCurr: Math.round(convertCurrency(num(p.career?.monthlyIncomeNative), p.residenceCountry || S.country, S.country, S.year)),
    playerCash: num(S.money?.cash),
    resentment: num(p.rel?.resentment),
    affection: num(p.rel?.affection, 50),
    trust: num(p.rel?.trust, 50),
    health: num(p.vitals?.health, 85),
  };
}

/* Core sentences by situation. Each one names a real fact from the record:
   the amount, the purpose, the job, the place, the promise, the memory. */
const CORES = {
  ask_money: [
    c => `I need ${c.amountText} for ${c.purpose}. My own savings do not cover it.`,
    c => `Can you put ${c.amountText} toward ${c.purpose}? I have gone through my own money first.`,
    c => `${c.amountText} is what stands between me and ${c.purpose}. I am asking you because you are my ${c.role}.`,
  ],
  ask_time: [
    c => `I do not need money. I need you here, properly, not a quick call.`,
    c => `Come and sit with me. That is the help I am asking for.`,
  ],
  declined: [
    c => `Fine. I heard you. I will find another way to cover it.`,
    c => `You said no. At least now I know where I stand.`,
    c => `Alright. Do not worry about it again.`,
  ],
  helped: [
    c => `Thank you. This takes the weight off ${c.purpose || 'a bad month'}.`,
    c => `You came through. I will remember this when you need me.`,
    c => `That helps more than you know. I mean it.`,
  ],
  gift: [
    c => c.voice === 'material'
      ? `You remembered. And you did not buy the cheapest thing you could find.`
      : `You thought of me. That matters more than the thing itself.`,
    c => `Thank you. I was not expecting this from you today.`,
  ],
  visited: [
    c => c.abroad
      ? `Hearing your voice from ${countryNameInSentence(c.S.country)} does me good. ${c.place} is far, but not that far.`
      : `It is good to see you properly, not just hear about you.`,
    c => `You came. People say they will and then they do not.`,
  ],
  apology: [
    c => c.resentment >= 40
      ? `I hear you. It does not undo it, but I hear you.`
      : `Alright. Let us not carry it any further.`,
    c => `Thank you for saying it plainly. That is a start.`,
  ],
  advice: [
    c => c.voice === 'material' || c.voice === 'thrifty'
      ? `Count what comes in, count what goes out, and do not borrow to look successful.`
      : c.voice === 'proud'
        ? `Hold your head up, do the work, and let people see the result.`
        : c.voice === 'traditional'
          ? `Keep your word, look after your family, and do not chase every shortcut.`
          : c.voice === 'ambitious'
            ? `Pick the door that leads somewhere bigger, even if it is harder this year.`
            : c.voice === 'warm'
              ? `Do not carry it alone. Tell the people who love you what is actually wrong.`
              : `Sleep on it, then decide with a clear head and the numbers in front of you.`,
  ],
  conversation_work: [
    c => c.job
      ? `${c.job} work is steady enough. It is the costs around it that keep rising.`
      : `Work is thin right now. I am looking, and I am tired of looking.`,
    c => c.job
      ? `At work they want more every year for the same pay. I am deciding how long I put up with it.`
      : `No steady work yet. Do not tell the family I said that.`,
  ],
  conversation_family: [
    c => c.abroad
      ? `From ${c.place}, family news reaches me late. Tell me what is actually happening at home.`
      : c.health < 55
        ? `I am managing, but my health takes most of my attention now.`
        : `At home we are getting by. I would rather hear how you are doing.`,
  ],
  conversation_news: [
    c => `Thank you for telling me yourself. What do you need from me now?`,
  ],
  promise: [
    c => `Do not forget what we talked about: ${c.promise.description}, by ${c.promise.dueYear}.`,
    c => `I am holding you to your word on this: ${c.promise.description}.`,
  ],
  resentment: [
    c => c.resentment >= 55
      ? `Let us keep this polite and short.`
      : `I am still not over how things went between us.`,
    c => `You want things normal again. Normal has to be earned back.`,
  ],
  abroad: [
    c => c.job
      ? `${c.job} work keeps me here in ${c.place}. There is a bed for you if you come.`
      : `Life in ${c.place} is settled now. Come and see it with your own eyes.`,
    c => c.gap >= 2
      ? `${c.gap} years since I last saw you. Come and put that right in ${c.place}.`
      : `From ${c.place} everything at home sounds further away than it is. Call more.`,
  ],
  health: [
    c => `My health is not what it was. I am managing, but do not leave it a year between calls.`,
    c => `The doctors keep me busy. What I need from you is time, not worry.`,
  ],
  money_strain: [
    c => `Money is tight here. I am not asking, I am telling you before it gets worse.`,
    c => `Prices in ${c.place} do not wait for anyone's pay to catch up.`,
  ],
};

/* Distinct written patterns in this layer, counted from the registries
   themselves so the number cannot drift from the code. */
export const REACTION_PATTERN_COUNT =
  Object.values(CORES).reduce((n, arr) => n + arr.length, 0) +
  Object.values(VOICE_CLAUSES).reduce((n, arr) => n + arr.length, 0) +
  Object.keys(MEMORY_PHRASES).length * 3;

/* The person's own finishing clause, for ask cards written elsewhere
   (people/spouse autonomy): same voice table, same trait rule, picked by
   a caller salt so one ask reads the same on every render and the next
   ask is said in their other words. Adults only, like the lines above. */
export function npcVoiceClause(S, person, salt = '') {
  if (!S || !person?.alive || person.age < 18) return '';
  const mind = personMind(S, person);
  const voice = voiceOf(person, mind);
  const clauses = VOICE_CLAUSES[voice];
  return clauses[hashSeed(`${S.seed}|${person.id}|voice|${salt}`) % clauses.length];
}

/* Does a money ask make sense for this person and this player? A wealthy
   brother does not beg, and nobody sensible asks a broke player for money
   they plainly do not have. Amount is in the player's currency. */
export function npcMoneyAskMakesSense(S, person, amountPlayerCurr) {
  if (!S || !person?.alive || person.age < 21) return false;
  const amount = Math.max(0, num(amountPlayerCurr));
  if (amount <= 0) return false;
  const ctx = buildContext(S, person, { kind: 'ask_money', amount });
  const cObj = getCountry(S.country);
  const annualMidPay = eraSalary(cObj.annualSalaryTiers2026.mid, S.country, S.year);
  const wealthy = ctx.savingsPlayerCurr > Math.max(amount * 3, annualMidPay * 0.5);
  if (wealthy) return false;
  const playerCanHelp = ctx.playerCash >= amount * 0.5 || num(S.money?.savings) >= amount;
  if (!playerCanHelp) return false;
  /* A real need: their savings do not already cover the ask twice over,
     or their income has plainly stopped. */
  const need = ctx.savingsPlayerCurr < amount * 2 || ctx.incomePlayerCurr <= 0;
  return need;
}

/* The line itself. situation.kind names a real moment; 'contextual' is the
   person-card line and stays silent when nothing real applies. */
export function npcReactionLine(S, person, situation = {}) {
  if (!S || !person?.alive || person.age < 18) return '';
  const ctx = buildContext(S, person, situation);
  const kind = ctx.kind;

  if (kind === 'contextual') {
    const openProm = (person.rel?.promises || []).find(pr => pr.status === 'open');
    if (openProm) {
      ctx.promise = openProm;
      return `"${pickShape(ctx, 'promise', CORES.promise.map(f => f(ctx)))}"`;
    }
    if (ctx.memory && MEMORY_PHRASES[ctx.memory.kind]) {
      const years = Math.max(0, S.year - num(ctx.memory.year, S.year));
      const defining = ['broke_promise', 'kept_promise', 'betrayed', 'supported_crisis'].includes(ctx.memory.kind);
      if (years <= 2 || defining) {
        const voice = pickShape(ctx, 'voice', VOICE_CLAUSES[ctx.voice]);
        return `"${memoryClause(ctx, ctx.memory)} ${voice}"`;
      }
    }
    if (ctx.resentment >= 35) {
      return `"${pickShape(ctx, 'resentment', CORES.resentment.map(f => f(ctx)))}"`;
    }
    if (ctx.health < 55) {
      return `"${pickShape(ctx, 'health', CORES.health.map(f => f(ctx)))}"`;
    }
    if (ctx.abroad) {
      const lastYear = num(person.rel?.lastContactYear);
      ctx.gap = lastYear > 0 ? Math.max(0, S.year - lastYear) : 0;
      const shapes = CORES.abroad.map(f => f(ctx)).filter(Boolean);
      /* Two people in the same job abroad must not read the same sentence:
         rank among same-job peers shifts the shape, as before. */
      let line = pickShape(ctx, 'abroad', shapes);
      if (ctx.job) {
        const peers = Object.values(S.people || {})
          .filter(q => q?.alive && q.id !== person.id && q.residenceCountry && q.residenceCountry !== S.country && q.career?.title === ctx.job)
          .map(q => q.id).sort();
        const before = peers.filter(id => String(id) < String(person.id)).length;
        if (before) line = shapes[(shapes.indexOf(line) + before) % shapes.length];
      }
      return `"${line}"`;
    }
    const cObj = getCountry(S.country);
    const annualMidPay = eraSalary(cObj.annualSalaryTiers2026.mid, S.country, S.year);
    if (ctx.savingsPlayerCurr < annualMidPay * 0.05 && ctx.incomePlayerCurr <= 0 && ctx.affection >= 55) {
      return `"${pickShape(ctx, 'money_strain', CORES.money_strain.map(f => f(ctx)))}"`;
    }
    return '';
  }

  const cores = CORES[kind];
  if (!cores) return '';
  if (kind === 'ask_money' && (!ctx.amount || !ctx.purpose)) return '';
  const parts = [pickShape(ctx, kind, cores.map(f => f(ctx)))];
  /* Memory is read back where it changes the meaning of this moment: an ask
     after a refusal, thanks after a history, a decline from someone who was
     helped before. */
  const memoryMatters = ['ask_money', 'ask_time', 'declined', 'helped', 'advice'].includes(kind);
  if (memoryMatters && ctx.memory && MEMORY_PHRASES[ctx.memory.kind]) {
    parts.push(memoryClause(ctx, ctx.memory));
  }
  parts.push(pickShape(ctx, 'voice', VOICE_CLAUSES[ctx.voice]));
  return `"${parts.filter(Boolean).join(' ')}"`;
}
