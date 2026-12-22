/* ============================================================================
   Weak-area slice A (2026-12-19) — choice depth, memory callbacks,
   repetition caps (choiceDepth.js)

   The audit (docs/WEAK-AREAS.md) measured the cheapness: 376 of 758
   labelled scene choice blocks had at most 2 choices, consequences often
   ended at the toast, and the same repeatable card could return every
   cooldown for a whole life (scene.maxPerLife was 99). This module holds
   the three shared rules that lift that, so no scene file invents its own:

   1. REPETITION CAPS. A repeatable event fires at most
      REPEATABLE_MAX_PER_LIFE times in one life (a scene may declare its
      own maxPerLife to override), however many cooldowns pass. And a
      category streak cap: when the last CATEGORY_STREAK_CAP resolved
      scenes were all the same category, another card of that category
      sits out — unless it is a recorded consequence (afterEvent /
      afterMajor / memoryKind), because a chain must be allowed to
      finish. The picker already deprioritised repeats; this is the hard
      floor under that soft ranking.

   2. NPC MEMORY CALLBACKS IN TEXT. When a scene names a person who holds
      a defining, favour or betrayal memory that the scene's own words do
      not already quote, one plain sentence is appended naming that
      memory and its year. The same memory is not callbacked again while
      it is still in the last MEMORY_CALLBACK_WINDOW resolved scenes, so
      the callback itself does not become the repeated template.

   3. Nothing here invents a fact: the callback quotes the recorded
      memory summary verbatim, and the caps read only sceneCounts and
      eventHistory, the records the engine already keeps.
   ========================================================================== */

import { getMemories } from './npcMemory.js';
import { hashSeed } from '../core/rng.js';
import { countryNameInSentence, formatMoney } from '../data/countries.js';

export const REPEATABLE_MAX_PER_LIFE = 3;
export const CATEGORY_STREAK_CAP = 4;
export const MEMORY_CALLBACK_WINDOW = 8;
/* Weak2-B text caps: a scene opening that already opened a recent
   resolved scene sits out, a person's spoken voice is not appended
   again while it is still recent, and no voice clause repeats across
   people while it is still in the player's ear. */
export const TEXT_OPENING_WINDOW = 8;
export const VOICE_PERSON_WINDOW = 10;
export const VOICE_DENSITY_WINDOW = 3;
export const VOICE_CLAUSE_WINDOW = 12;

/* Memory kinds worth saying out loud when that person is on screen:
   the ones a real person would still be carrying into the room. */
export const CALLBACK_MEMORY_KINDS = [
  'broke_promise', 'kept_promise', 'betrayed', 'supported_crisis',
  'refused_help', 'helped_money', 'made_amends',
];

const CALLBACK_CATEGORIES = new Set([
  'family', 'friends', 'marriage', 'children', 'relationship', 'social',
]);

function isCausal(ev) {
  const g = ev?.gates || {};
  return !!(g.afterEvent || g.afterMajor || g.memoryKind);
}

/* Why this event must sit out for repetition, or null. Read by
   eventGatePasses; the reason is for tests and debugging, never shown. */
export function repetitionBlock(S, ev) {
  if (!S || !ev) return null;
  const seen = (S.sceneCounts || {})[ev.id] || 0;
  if (ev.repeatable) {
    const cap = Number.isFinite(ev.maxPerLife) ? ev.maxPerLife : REPEATABLE_MAX_PER_LIFE;
    if (seen >= cap) return `repeatable cap: ${ev.id} already fired ${seen} times this life (cap ${cap})`;
  }
  if (!isCausal(ev) && ev.category) {
    const recent = (S.eventHistory || []).slice(-CATEGORY_STREAK_CAP);
    /* eventHistory records carry no category; the engine stamps it on
       resolution (see prepareRandomLifeScene). Older saves without the
       stamp simply never trip the streak cap. */
    if (recent.length >= CATEGORY_STREAK_CAP
      && recent.every((r) => r && r.category === ev.category)) {
      return `category streak: last ${CATEGORY_STREAK_CAP} resolved scenes were all ${ev.category}`;
    }
  }
  return null;
}

/* The memory a named participant would bring into this scene, or null.
   participants: person records actually named in the built words.
   text: the built title + body + choice labels, so a scene that already
   quotes the memory is left alone. */
export function memoryCallbackFor(S, ev, scene, participants) {
  if (!S || !scene || !CALLBACK_CATEGORIES.has(ev?.category || scene.category)) return null;
  const said = [scene.title || '', scene.text || '',
    ...(scene.choices || []).map((c) => (typeof c.label === 'function' ? '' : c.label || ''))].join(' ');
  const recentCallbackIds = new Set(
    (S.eventHistory || []).slice(-MEMORY_CALLBACK_WINDOW)
      .map((r) => r && r.memoryCallbackId).filter(Boolean),
  );
  for (const person of participants || []) {
    if (!person?.alive || !person.firstName) continue;
    const mem = getMemories(person).find((m) => m && CALLBACK_MEMORY_KINDS.includes(m.kind)
      && m.summary && !said.includes(m.summary) && !recentCallbackIds.has(m.id));
    if (!mem) continue;
    const when = Number.isFinite(mem.year) && mem.year < S.year ? ` in ${mem.year}` : '';
    return {
      personId: person.id,
      memoryId: mem.id,
      line: `${person.firstName} has not forgotten${when}: "${mem.summary}"`,
    };
  }
  return null;
}

/* --------------------------------------------------------------------------
   Weak2-B (2026-12-20) — text generation variety and repetition caps.

   Three felt repetitions the Weak-A caps did not reach:
   1. Two different cards opening with the same words ("Your mother
      calls you on a quiet evening…" after a near-identical opening)
      read as the same card with the name swapped. The picker now
      holds a non-causal card whose opening signature matches one of
      the last TEXT_OPENING_WINDOW resolved scenes.
   2. A named person in a relationship scene spoke in the scene
      author's voice, not their own. When that person is the one
      speaking (name + speech verb in the built text), the scene has
      no quoted dialogue yet, and it is a decision rather than an
      emergency or a celebration, one line is appended in the voice
      their strongest trait gives them, coloured by how the
      relationship actually stands (guarded after resentment or low
      trust, plain-spoken when close). Caps keep the voice itself
      from becoming the template: not the same person within
      VOICE_PERSON_WINDOW resolved scenes, not any voice within
      VOICE_DENSITY_WINDOW, not the same clause across people within
      VOICE_CLAUSE_WINDOW. A memory callback already appended wins;
      the engine appends at most one of the two.
   3. The fallback journal line for a choice with no journal of its
      own was one fixed shape. It now rotates through four shapes,
      never repeating the shape of the last three resolved scenes.

   Nothing here invents a fact about the life: the voice line is how
   a person with those traits and that history speaks, the opening
   signature is the scene's own words, and the journal shapes name
   only the person, the title and the label the player chose.
   -------------------------------------------------------------------------- */

/* The opening words of a built scene, normalised: lower case, no
   punctuation, no figures, first eight words. Two cards that open
   alike share a signature even when the amounts differ. */
export function sceneTextSignature(scene) {
  const words = String(scene?.text || '')
    .toLowerCase()
    .replace(/[0-9][0-9,.'’-]*/g, ' ')
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);
  return words.length >= 5 ? words.join(' ') : '';
}

/* Why this built scene must sit out for text repetition, or null.
   Recorded consequences are exempt: a chain must be allowed to
   finish even when its opening echoes its parent. */
export function textOpeningBlock(S, ev, scene) {
  if (!S || !ev || !scene || isCausal(ev)) return null;
  const sig = sceneTextSignature(scene);
  if (!sig) return null;
  const recent = (S.eventHistory || []).slice(-TEXT_OPENING_WINDOW);
  if (recent.some((r) => r && r.textSig && r.textSig === sig)) {
    return `text opening repeat: "${sig}" opened one of the last ${TEXT_OPENING_WINDOW} resolved scenes`;
  }
  return null;
}

/* How each strong trait speaks. Three clauses each; the same person
   in the same kind of moment keeps a recognisable voice (some lines
   are shared with npcReaction.js on purpose), and the clause cap
   stops one line becoming every proud person's line. */
const SCENE_VOICE_CLAUSES = {
  warm: [
    'I am telling you because you matter to me, not to put weight on you.',
    'Just be honest with me. That is enough.',
    'We can sort this out if we say it plainly.',
  ],
  cold: [
    'Do not read more into this than I am saying.',
    'I would rather keep this simple.',
    'Say what you can do. I will plan around it.',
  ],
  proud: [
    'I am saying this once, plainly. Do not make me beg for an answer.',
    'I would rather manage alone than be pitied.',
    'Do not make me regret saying it out loud.',
  ],
  material: [
    'Good wishes do not pay for anything. I need to know what is real.',
    'I know what this costs. I counted before I came to you.',
    'Help that arrives late is not much help.',
  ],
  generous: [
    'If it were the other way round, I would not hesitate.',
    'Do not turn this into a debt between us.',
    'Take the help. Pride is expensive.',
  ],
  traditional: [
    'People remember who showed up when it was awkward.',
    'Showing up is the whole point. Words are cheap.',
    'Do it properly, or do not do it at all.',
  ],
  unconventional: [
    'I know it is not how people usually do it. It is how I want to do it.',
    'Normal has never settled anything for me.',
    'Judge it by whether it works, not by how it looks.',
  ],
  ambitious: [
    'I am not asking to stand still. Help me move, or tell me you cannot.',
    'Give me a fair chance and I will do the rest.',
    'Standing still is the one thing I cannot afford.',
  ],
  steady: [
    'I have thought about this before saying it. Take it seriously.',
    'I keep my word. I am asking you to keep yours.',
    'No drama. Just say yes or no.',
  ],
  flaky: [
    'I know I leave things late. This time I am telling you early.',
    'Do not pin me to a day. Pin me to doing it.',
    'I mean it today. Help me still mean it next week.',
  ],
};

export const SCENE_VOICE_PATTERN_COUNT =
  Object.values(SCENE_VOICE_CLAUSES).reduce((n, arr) => n + arr.length, 0);

/* The strongest trait is the voice; a person near the middle on
   everything gets no appended line rather than a generic one. */
function sceneVoiceOf(person) {
  const t = person.traits || {};
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 50);
  const candidates = [
    ['warm', num(t.warmth) - 50],
    ['cold', 50 - num(t.warmth)],
    ['proud', num(t.pride) - 50],
    ['material', num(t.materialism) - 50],
    ['generous', 50 - num(t.materialism)],
    ['traditional', num(t.traditionalism) - 50],
    ['unconventional', 50 - num(t.traditionalism)],
    ['ambitious', num(t.ambition) - 50],
    ['steady', num(t.reliability) - 50],
    ['flaky', 50 - num(t.reliability)],
  ].filter(([, dev]) => dev >= 18)
    .sort((a, b) => b[1] - a[1]);
  return candidates.length ? candidates[0][0] : null;
}

const SPEECH_VERBS = 'asks|asked|calls|called|says|said|tells|told|wants|invites|offers|promises|apologises|apologizes|admits|confesses|explains|complains|begs|pleads';
const VOICE_EMERGENCY = /\b(hospital|collapsed|chest pain|died|death|funeral|stranded|emergency|ambulance|baby has arrived)\b/i;
const VOICE_DECISION = /\b(ask|asks|asked|borrow|need|needs|help|money|pay|paid|cost|decide|decision|promise|apolog\w*|row|argue|talk|discuss|move|stay|visit|invite|offer|want|wants|whether|can you|could you|will you)\b/i;

/* The spoken line a named participant adds to this scene, or null.
   participants: [{ role, person }] actually named in the built
   words. Deterministic from seed, person, event and stance, so a
   restored card speaks the same line it was queued with. */
export function npcVoiceForScene(S, ev, scene, participants) {
  if (!S || !scene || !CALLBACK_CATEGORIES.has(ev?.category || scene.category)) return null;
  const text = String(scene.text || '');
  if (/["“]/.test(text) || VOICE_EMERGENCY.test(text) || !VOICE_DECISION.test(text)) return null;
  const history = S.eventHistory || [];
  if (history.slice(-VOICE_DENSITY_WINDOW).some((r) => r && r.voiceKey)) return null;
  const recentPersons = new Set(history.slice(-VOICE_PERSON_WINDOW)
    .map((r) => r && r.voicePersonId).filter(Boolean));
  const recentClauses = new Set(history.slice(-VOICE_CLAUSE_WINDOW)
    .map((r) => r && r.voiceKey).filter(Boolean));
  for (const { person } of participants || []) {
    if (!person?.alive || !person.firstName || (person.age ?? 0) < 18) continue;
    if (recentPersons.has(person.id)) continue;
    const esc = person.firstName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp(`${esc}\\s+(?:${SPEECH_VERBS})\\b`).test(text)) continue;
    const voice = sceneVoiceOf(person);
    if (!voice) continue;
    const rel = person.rel || {};
    const stance = (Number(rel.resentment) >= 35 || Number(rel.trust ?? 50) <= 38)
      ? 'guarded'
      : (Number(rel.affection ?? 50) >= 75 && Number(rel.trust ?? 50) >= 68)
        ? 'close'
        : 'neutral';
    const clauses = SCENE_VOICE_CLAUSES[voice];
    const start = hashSeed(`${S.seed}|${person.id}|${ev?.id || scene.key || ''}|${voice}|${stance}`) % clauses.length;
    let picked = -1;
    for (let i = 0; i < clauses.length; i++) {
      const idx = (start + i) % clauses.length;
      if (!recentClauses.has(`${voice}:${idx}`)) { picked = idx; break; }
    }
    if (picked < 0) continue;
    const clause = clauses[picked];
    const line = stance === 'guarded'
      ? `${person.firstName} chooses each word, as if expecting to be let down: "${clause}"`
      : stance === 'close'
        ? `${person.firstName} does not dress it up with you: "${clause}"`
        : `${person.firstName} adds, "${clause}"`;
    return { personId: person.id, voice, stance, voiceKey: `${voice}:${picked}`, line };
  }
  return null;
}

/* The journal line for a choice whose own effect wrote none. Four
   shapes, rotated deterministically and never repeating the shape
   of the last three resolved scenes, so the diary does not read as
   one stamp pressed on every decision. */
export function fallbackJournalLine(S, scene, label, who) {
  const clean = String(label || '').replace(/\s+$/, '').replace(/[.]$/, '');
  const shapes = who ? [
    `${who} asked, and you decided: ${clean}.`,
    `You chose: ${clean}. ${who} heard the answer from you directly.`,
    `${scene?.title || 'The moment'} came to a decision: ${clean}.`,
    `When ${who} put it to you, your answer was clear: ${clean}.`,
  ] : [
    `${scene?.title || 'The moment'}: ${clean}.`,
    `You chose: ${clean}.`,
    `${scene?.title || 'The moment'} came to a decision: ${clean}.`,
    `Your answer was clear: ${clean}.`,
  ];
  const recentShapes = new Set((S?.eventHistory || []).slice(-3)
    .map((r) => r && r.journalShape).filter((n) => Number.isFinite(n)));
  const start = hashSeed(`${S?.seed}|${scene?.eventId || scene?.key || ''}|${clean}`) % shapes.length;
  for (let i = 0; i < shapes.length; i++) {
    const idx = (start + i) % shapes.length;
    if (!recentShapes.has(idx)) return { shape: idx, line: shapes[idx] };
  }
  return { shape: start, line: shapes[start] };
}

/* --------------------------------------------------------------------------
   Weak3-A (2026-12-20) — contextual opening/closing variants.

   A scene's authored words are the same in Cairo in 1975 and in
   Toronto in 2040, at 16 and at 70, broke and comfortable, at home
   and far from it. The life around the card is not the same, and
   the player feels that flatness. When neither a memory callback
   nor an NPC voice line was appended (at most one appended line
   per scene, as before), one frame line may open or close the
   scene, drawn only from recorded state: living abroad, the era,
   the season in this country, the player's age, money actually
   tight or actually comfortable against the rent, or a named
   person's recorded stance toward you. Nothing here invents a
   fact: every line is true of the state it was read from, and a
   scene whose own words already say it (a winter scene in winter,
   a card that already names the home country) gets no frame.

   Repetition caps, same discipline as the voice: no frame at all
   while one is still in the last FRAME_DENSITY_WINDOW resolved
   scenes, and the same kind of frame not again within
   FRAME_KIND_WINDOW, so the frame itself never becomes the
   template it was meant to break. Recorded consequences are
   exempt from framing entirely: a chain's own words are tight
   and its opening echoes its parent on purpose.
   -------------------------------------------------------------------------- */

export const FRAME_DENSITY_WINDOW = 2;
export const FRAME_KIND_WINDOW = 10;

/* Weak4-A: money, career and business scenes frame too. The money
   frames below were written for them but unreachable while their
   categories sat outside this set: a priced family card could be
   framed for tight money, the actual money card could not. */
/* Weak6-B: school and health cards frame too. They are two of the
   largest random-event classes (school and health together are
   about a sixth of the authored cards) and neither could ever be
   framed, so a classroom card and a clinic card read the same in
   every year of every life. The new kinds below read only the
   recorded enrolment, the recorded conditions and the recorded
   insurance state; a card whose own words already name them is
   left alone, and the same density and kind caps apply. */
const FRAME_CATEGORIES = new Set([
  'family', 'friends', 'marriage', 'children', 'relationship', 'social', 'life',
  'money', 'career', 'business', 'school', 'health',
]);
const NORTHERN_WINTER = new Set(['gbr', 'usa', 'can', 'deu', 'fra', 'ita', 'nld', 'che', 'swe', 'tur', 'jpn']);
const SUMMER_HEAT = new Set(['egy', 'sau', 'uae']);
const FRAME_EMERGENCY = /\b(hospital|collapsed|chest pain|died|death|funeral|stranded|emergency|ambulance|baby has arrived)\b/i;

/* Candidate frames for this state, in the order a real moment would
   feel them: distance first, then era, season, age, money, and the
   person in the room. Each returns variants; the pick among them
   is deterministic from seed and event, so a restored card reads
   exactly as it was queued. */
function frameCandidates(S, ev, scene, participants) {
  const out = [];
  const text = String(scene.text || '');
  const category = ev?.category || scene.category;
  const age = Number(S.player?.age) || 0;
  const rent = Number(S.housing?.monthlyRent) || 0;
  const liquid = (Number(S.money?.cash) || 0) + (Number(S.money?.savings) || 0);
  const labels = (scene.choices || [])
    .map((c) => (typeof c.label === 'function' ? '' : c.label || '')).join(' ');
  const moneyScene = category === 'money' || /\d/.test(labels);

  if (S.country && S.homeCountry && S.country !== S.homeCountry
    && ['family', 'friends', 'children', 'marriage'].includes(category)) {
    const home = countryNameInSentence(S.homeCountry);
    if (!text.includes(home)) {
      out.push({
        kind: 'abroad', position: 'closing',
        lines: [
          `Home is still ${home}, and moments like this are the ones that make the distance feel real.`,
          `Whatever you decide, it will be decided far from ${home}, where this would once have been settled around a table.`,
        ],
      });
    }
  }
  if (S.year <= 1989 && ['family', 'friends', 'relationship', 'marriage'].includes(category)) {
    out.push({
      kind: 'era', position: 'opening',
      lines: [
        `There is no quick message to send in ${S.year}; news like this travels by letter, landline, or in person.`,
        `In ${S.year}, word travels slowly, so when it reaches you, it matters.`,
      ],
    });
  }
  if ([12, 1, 2].includes(S.month) && NORTHERN_WINTER.has(S.country)
    && !/\b(winter|cold|snow|frost|freezing)\b/i.test(text)) {
    out.push({
      kind: 'winter', position: 'opening',
      lines: [
        `It is the cold part of the year in ${S.city}, and everything takes a little more effort.`,
        `Winter in ${S.city} makes small decisions feel heavier than they are.`,
        `Outside in ${S.city} it is properly cold, and nobody is in a hurry to be out in it.`,
      ],
    });
  }
  if ([6, 7, 8].includes(S.month) && SUMMER_HEAT.has(S.country)
    && !/\b(heat|hot|summer)\b/i.test(text)) {
    out.push({
      kind: 'heat', position: 'opening',
      lines: [
        `The heat in ${S.city} is doing what it does every summer, and patience is shorter than usual.`,
        `Summer in ${S.city} slows everything down except tempers.`,
        `By midday in ${S.city} the heat has the streets to itself, and every errand waits for evening.`,
      ],
    });
  }
  if (age >= 65) {
    out.push({
      kind: 'age-old', position: 'closing',
      lines: [
        `At ${age}, you have seen enough of these moments to know which parts of them stay with you.`,
        `You are ${age} now; you no longer pretend decisions like this are small.`,
        `At ${age}, the years left are not endless, and you spend them like it matters.`,
      ],
    });
  }
  if (age > 0 && age <= 17) {
    out.push({
      kind: 'age-young', position: 'closing',
      lines: [
        `You are ${age}; adults decide most of your life, but this part is yours.`,
        `At ${age}, nobody asks your opinion about much. This time, it is the only one that counts.`,
        `At ${age}, you are old enough to be blamed for this and young enough to remember it.`,
      ],
    });
  }
  if (moneyScene && rent > 0 && liquid < rent * 2
    && !/money is tight|tight enough/i.test(text)) {
    out.push({
      kind: 'money-tight', position: 'closing',
      lines: [
        'Money is tight enough right now that even a small amount is a real decision.',
        'With the rent what it is and savings what they are, there is no such thing as a small amount right now.',
      ],
    });
  }
  if (moneyScene && rent > 0 && liquid > rent * 48
    && ['family', 'friends'].includes(category)) {
    out.push({
      kind: 'money-comfortable', position: 'closing',
      lines: [
        'You can afford this without it changing your month; what it changes is what people expect of you.',
        'The money itself is not the question any more. What saying yes or no teaches people to expect is.',
        'Comfortable money buys the choice; it does not buy a way out of choosing.',
      ],
    });
  }
  if (category === 'school') {
    const edu = S.education || {};
    const stageWords = { primary: 'primary school', middle: 'middle school', high: 'high school', university: 'university' }[edu.stage];
    const place = edu.stage === 'university'
      ? (typeof edu.university === 'string' ? edu.university : edu.university?.name)
      : edu.schoolName;
    if (stageWords && place && !text.includes(place)) {
      out.push({
        kind: 'school-stage', position: 'closing',
        lines: [
          `This is ${stageWords} at ${place}, and the people there will remember how it went.`,
          `At ${place}, in ${stageWords}, a term is long enough for a small thing to become your reputation.`,
          `${place} is where your days are spent right now; what happens there follows you home.`,
        ],
      });
    }
  }
  if (category === 'health') {
    const conditions = (S.medical?.conditions || []).filter((x) => x && (x.label || x.id));
    const first = conditions[0] && (conditions[0].label || conditions[0].id);
    if (first && !text.toLowerCase().includes(String(first).toLowerCase())) {
      const rest = conditions.length - 1;
      out.push({
        kind: 'health-record', position: 'closing',
        lines: [
          `Your medical record already carries ${first}${rest > 0 ? ` and ${rest} other recorded condition${rest === 1 ? '' : 's'}` : ''}; this is not happening to a blank chart.`,
          `With ${first} already on your record, you read every new symptom against what you know.`,
          `The doctor's file on you already says ${first}. Whatever this is, it joins that record.`,
        ],
      });
    } else if (!conditions.length && S.medical && S.medical.healthInsurance === false
      && !/insurance/i.test(text)) {
      out.push({
        kind: 'health-uninsured', position: 'closing',
        lines: [
          'You have no health insurance on record, so what care costs is yours to carry.',
          'With no health insurance on record, every price in this room is a price you pay yourself.',
          'Nothing on your record says anyone else pays for your care. That shapes what you can say yes to.',
        ],
      });
    }
  }
  /* Weak7-D: career and business cards frame from the recorded job
     and the recorded business. They could frame for tight money or
     the season, but never for the workplace the card is about. A card
     whose own words already name the employer or the business is
     left alone, and no name is invented where none is recorded. */
  if (category === 'career') {
    const job = S.career?.employed ? S.career.job : null;
    if (job?.employer && job?.title && !text.includes(job.employer)) {
      const months = Number(job.monthsInRole) || 0;
      out.push({
        kind: 'career-job', position: 'closing',
        lines: [
          `This is your life as ${job.title} at ${job.employer}, and the people there will remember how it went.`,
          `At ${job.employer}, where you work as ${job.title}, a small thing can become your reputation.`,
          months > 0
            ? `You have held the ${job.title} job at ${job.employer} for ${months} month${months === 1 ? '' : 's'}; what happens there follows you home.`
            : `${job.employer} is where your days are spent right now; what happens there follows you home.`,
        ],
      });
    }
  }
  /* Weak10-D: a career card could frame for the recorded job, but
     never for having none. The recorded months without work are
     the context every career card is read against while they last. */
  if (category === 'career' && age >= 18 && !S.career?.employed
    && Number(S.career?.unemployedMonths) >= 3
    && !/\b(unemployed|jobless|without work|no job)\b/i.test(text)) {
    const months = Number(S.career.unemployedMonths);
    out.push({
      kind: 'jobless-record', position: 'closing',
      lines: [
        `You have been without work for ${months} months now; that is the ground this decision stands on.`,
        `${months} months without a job changes what a risk is worth. You feel that in every choice like this.`,
        `The record says ${months} months unemployed. Nothing here is decided as if that were not true.`,
      ],
    });
  }
  if (category === 'business') {
    const list = Array.isArray(S.career?.businesses) && S.career.businesses.length
      ? S.career.businesses : (S.career?.business ? [S.career.business] : []);
    const biz = list.find((b) => b && !b.dead && b.name);
    if (biz && !text.includes(biz.name)) {
      const staff = Array.isArray(biz.staff) ? biz.staff.length
        : (Number.isFinite(Number(biz.employees)) ? Number(biz.employees) : null);
      out.push({
        kind: 'business-record', position: 'closing',
        lines: [
          staff != null && staff > 0
            ? `${biz.name} is yours, and ${staff} employee${staff === 1 ? ' feels' : 's feel'} what you decide there.`
            : `${biz.name} is yours, and what you decide there lands on your own books.`,
          `At ${biz.name}, a small decision can stay in the books for months.`,
          `${biz.name} is where your money is at work right now; this is part of running it.`,
        ],
      });
    }
  }
  /* Weak8-B: two recorded states no frame could say. A life card
     lived abroad could frame for distance on a family card, but
     never for the permit the life actually stands on; a money card
     could frame for tight or comfortable cash, but never for the
     debt already on the books. Both read only the record, and a
     card whose own words already name the permit or the debt is
     left alone. */
  if (category === 'life' && S.country && S.homeCountry && S.country !== S.homeCountry) {
    const res = S.legal?.residency;
    if (res?.permitName && !text.includes(res.permitName)) {
      const expiry = res.expiresYear ? `, running to ${res.expiresYear}` : '';
      const sponsor = res.sponsorName && !text.includes(res.sponsorName)
        ? ` sponsored by ${res.sponsorName}` : '';
      out.push({
        kind: 'residency-record', position: 'closing',
        lines: [
          `Your place in ${countryNameInSentence(S.country)} stands on your ${res.permitName}${sponsor}${expiry}; that is the ground under decisions like this.`,
          `You are living on a ${res.permitName}${sponsor}${expiry}, and it shapes what you can risk here.`,
          `The ${res.permitName}${expiry} is what lets you be in ${countryNameInSentence(S.country)} at all. Nothing here is decided without it in the room.`,
        ],
      });
    }
  }
  if (category === 'money' && !/\b(loan|debt|owe|owed|borrow|credit card|instalment|installment)\b/i.test(text)) {
    const owed = (S.money?.loans || [])
      .filter((l) => l && (Number(l.balance) || 0) > 0 && (!l.country || l.country === S.country))
      .reduce((n, l) => n + (Number(l.balance) || 0), 0);
    if (owed > 0) {
      out.push({
        kind: 'debt-record', position: 'closing',
        lines: [
          `You already owe ${formatMoney(Math.round(owed), S.country)} on your loans; every new amount is decided against that.`,
          `The books already carry ${formatMoney(Math.round(owed), S.country)} of loan debt. This decision lands on top of it, not instead of it.`,
          `With ${formatMoney(Math.round(owed), S.country)} still owed, there is no such thing as a clean-slate amount right now.`,
        ],
      });
    }
  }
  /* Weak10-D: a money card could frame for cash and for loan debt,
     but never for the credit record the bank actually judges. Only
     an extreme recorded score frames: the middle of the scale is
     not a fact worth saying, and no score is invented where none
     is recorded. */
  if (category === 'money' && !/\b(credit score|credit record|credit rating)\b/i.test(text)) {
    const score = Number(S.money?.creditScore);
    if (Number.isFinite(score) && score > 0 && (score <= 560 || score >= 740)) {
      out.push({
        kind: 'credit-record', position: 'closing',
        lines: score <= 560 ? [
          `Your credit score stands at ${score}; borrowing your way out of this is not really on the table.`,
          `With a credit score of ${score} on record, every amount here has to come from money you actually hold.`,
          `The bank's record of you says ${score}. That closes doors this decision has to work around.`,
        ] : [
          `Your credit score stands at ${score}; the bank trusts you, and that trust is worth not spending carelessly.`,
          `A credit score of ${score} is years of paying on time. Decisions like this are where it is kept or spent.`,
          `With ${score} on your credit record, borrowing is open to you. Whether it should be used is the real question.`,
        ],
      });
    }
  }
  for (const { person } of participants || []) {
    if (!person?.alive || !person.firstName || (person.age ?? 0) < 18) continue;
    const rel = person.rel || {};
    if (Number(rel.resentment) >= 40) {
      out.push({
        kind: 'person-strained', position: 'closing',
        lines: [
          `${person.firstName} and you have history, and both of you know it is in the room.`,
          `Nothing between you and ${person.firstName} is simple any more, and this will not be either.`,
          `You and ${person.firstName} have said hard things before. Neither of you has forgotten them.`,
        ],
      });
      break;
    }
    if (Number(rel.affection ?? 50) >= 80 && Number(rel.trust ?? 50) >= 70) {
      out.push({
        kind: 'person-close', position: 'closing',
        lines: [
          `Whatever you decide, ${person.firstName} will hear it from you straight; that is how it works between you.`,
          `You and ${person.firstName} have earned the right to be plain with each other.`,
          `${person.firstName} trusts you to say the true thing, even when it is not the easy thing.`,
        ],
      });
      break;
    }
  }
  /* On a money, career or business card the money itself is the
     context that matters, ahead of the season or the player's age.
     Weak7-D: on a career or business card the recorded workplace
     comes first, then the money. */
  if (['money', 'career', 'business'].includes(category)) {
    const rank = (k) => (k === 'career-job' || k === 'jobless-record' || k === 'business-record') ? 2
      : (k.startsWith('money-') || k === 'debt-record' || k === 'credit-record') ? 1 : 0;
    out.sort((a, b) => rank(b.kind) - rank(a.kind));
  }
  /* Weak6-B: on a school or health card the recorded enrolment or
     medical record is the context that matters, ahead of the season
     or the player's age. */
  if (['school', 'health'].includes(category)) {
    out.sort((a, b) => (/^(school|health)-/.test(b.kind) ? 1 : 0) - (/^(school|health)-/.test(a.kind) ? 1 : 0));
  }
  /* Weak8-B: on a life card abroad the recorded permit is the
     context that matters, ahead of the season or the player's age. */
  if (category === 'life') {
    out.sort((a, b) => (b.kind === 'residency-record' ? 1 : 0) - (a.kind === 'residency-record' ? 1 : 0));
  }
  return out;
}

export const FRAME_KIND_COUNT = 18; /* weak6-B: + school-stage, health-record, health-uninsured; weak7-D: + career-job, business-record; weak8-B: + residency-record, debt-record; weak10-D: + jobless-record, credit-record */

/* The frame line for this scene, or null. participants:
   [{ role, person }] actually named in the built words. */
export function contextualFrameForScene(S, ev, scene, participants) {
  if (!S || !scene || isCausal(ev)) return null;
  if (!FRAME_CATEGORIES.has(ev?.category || scene.category)) return null;
  const text = String(scene.text || '');
  if (!text || FRAME_EMERGENCY.test(text)) return null;
  const history = S.eventHistory || [];
  if (history.slice(-FRAME_DENSITY_WINDOW).some((r) => r && r.frameKey)) return null;
  const recentKinds = new Set(history.slice(-FRAME_KIND_WINDOW)
    .map((r) => r && r.frameKey && String(r.frameKey).split(':')[0]).filter(Boolean));
  for (const cand of frameCandidates(S, ev, scene, participants)) {
    if (recentKinds.has(cand.kind)) continue;
    const idx = hashSeed(`${S.seed}|${ev?.id || scene.key || ''}|frame|${cand.kind}`) % cand.lines.length;
    return {
      kind: cand.kind, position: cand.position,
      frameKey: `${cand.kind}:${idx}`, line: cand.lines[idx],
    };
  }
  return null;
}
