/* ============================================================================
   Childhood decisions (opening pass).
   Before this, a child in the first ten years was asked nothing: the home
   screen promised "Start school at six" and then flipped the chapter without
   a question, and the curated life scenes only start at age seven.

   Four decisions, each a card with a key so a saved game can rebuild it:
   - first_school_choice, age 5, every country: which school you start at in
     September. Real schools from the country's own list (institutions.js), the
     fee each one really charges that year, and only the ones the family can
     carry. Choosing writes the same school fields the age-6 tick reads, so the
     fee, the yearly learning boost and the language all follow from it.
   - childhood_nursery, age 3, Egypt: hadana or Teta's flat.
   - childhood_summer, age 8, Egypt: where the long school holiday goes.
   - childhood_game_shop, age 9, Egypt, births 1985 to 2006: the corner game shop.

   GAME DESIGN CALLS (mine, unsourced, disclosed): the stat nudges below are small
   (2 to 5 points) and are balance numbers, not statistics. The era details are
   general knowledge of an Egyptian city childhood from the nineties to the 2000s
   and carry no prices or dates the game does not hold.
   ========================================================================== */
import { totalMonthlyIncomeLocal } from './personIncome.js';
import { getSchoolsFor } from '../data/institutions.js';
import { formatMoney, aboutMoney } from '../data/countries.js';
import { recordJournal, queueScene, ensureExtendedState, wealthClassOf } from '../core/schema.js';

/* Weak18-E: a rich childhood is not the same childhood with more money
   behind it. The offers differ (a nanny and a nursery with a waiting
   list, the family chalet, lessons the parents expect) and so do the
   expectations (the school with the name, the summer course that is
   not really a question). Poor and middle lives keep their cards
   exactly as they were. */
function richStart(S) { return ['rich', 'ultra_rich'].includes(wealthClassOf(S)); }
import { clamp } from '../core/rng.js';
import { schoolAnnualFee, familyCanAffordSchool, schoolSystemFor, ensureEduExtras, syncTrackToSchool } from './careerEducationEngine.js';
import { educationFamilyPayers } from './educationFunding.js';

const TIER_ORDER = { state: 0, private: 1, international: 2 };

function nameOf(S, id, fallback) {
  const p = id && S.people ? S.people[id] : null;
  return (p && p.firstName) || fallback;
}

/* Who is actually raising you when a card asks. The game has no guardian model:
   relations.motherId and fatherId are fixed at birth and their labels are
   "Mother" and "Father" for life, and there are no grandparents or aunts in the
   cast. What can change is that a parent dies. So the card names a living
   parent when there is one, and otherwise speaks about the family without
   naming anyone, instead of telling a child that a dead mother is back at work.
   The speaker line follows the same person, so it never says Mother over a
   father who is the one at home. (Opening pass, deploy 9.) */
function caregiverOf(S) {
  const mother = S.people?.[S.relations?.motherId];
  const father = S.people?.[S.relations?.fatherId];
  const alive = p => p && p.alive !== false;
  if (alive(mother)) return { person: mother, name: mother.firstName || 'your mother', label: 'mother' };
  if (alive(father)) return { person: father, name: father.firstName || 'your father', label: 'father' };
  return { person: null, name: 'the family', label: 'family' };
}

function bumpSkill(S, key, d) {
  if (S.skills && Number.isFinite(S.skills[key])) S.skills[key] = clamp(S.skills[key] + d, 0, 100);
}
function bumpVital(S, key, d) {
  const v = S.player && S.player.vitals;
  if (v && Number.isFinite(v[key])) v[key] = clamp(v[key] + d);
}

/* ---- first school ------------------------------------------------------- */

function schoolOptions(S) {
  const edu = ensureEduExtras(S);
  const all = getSchoolsFor(S.country, S.year + 1);
  const city = String(S.city || '').toLowerCase();
  const local = all.filter(s => !s.city || String(s.city).toLowerCase() === city);
  const pool = (local.length ? local : all).filter(s => {
    const n = String(s.name || '');
    if (S.player.gender === 'm' && /\bgirls\b/i.test(n)) return false;
    if (S.player.gender === 'f' && /\bboys\b/i.test(n)) return false;
    return true;
  });
  /* A school year is a cost every year until eighteen, so a family must have the money in hand AND be able to carry it: a paid school may not
     take more than a quarter of what the two parents earn in a year. (Game balance, not a statistic.) */
  const income = educationFamilyPayers(S).reduce((n, p) => n + totalMonthlyIncomeLocal(p) * 12, 0);
  /* The data holds secondary schools under names that would be odd for a five year old; use them only when nothing else is left. */
  const primaryish = pool.filter(s => { const n = String(s.name);
    return /primary|elementary/i.test(n) || !/secondary|high|preparatory|prep\b|institute|college|academy|lyc[e\u00e9]e|gymnasium|universit/i.test(n); });
  const names = primaryish.filter(s => s.tier === 'state').length ? primaryish : pool;
  const rows = names.map(s => {
    /* The fee quoted is the first school year's fee (the September he
       starts, next year), the same figure the Education tab prints for that
       year — not this year's, which read as a second price for one year. */
    const fee = schoolAnnualFee(S, s, S.year + 1);
    return { s, name: displayNameFor(S, s), fee, ok: fee <= 0 || s.tier === 'state' || (fee <= income * 0.25 && familyCanAffordSchool(S, fee)), tier: TIER_ORDER[s.tier] ?? 0, boost: Number(s.academicBoost) || 1 };
  }).filter(r => r.ok);
  /* The cards: the plainest state school (the one the street goes to), the best-teaching state school if it is a different one, the best paid school
     the family can carry on each rung above, and always the school the family would have picked anyway. Up to five cards. */
  const picked = [];
  const add = r => { if (r && !picked.some(x => x.s.id === r.s.id)) picked.push(r); };
  const states = rows.filter(r => r.tier === 0);
  const cheapest = states.slice().sort((a, b) => a.fee - b.fee || (/azhar/i.test(a.s.name) ? 1 : 0) - (/azhar/i.test(b.s.name) ? 1 : 0) || b.boost - a.boost)[0];
  add(cheapest);
  const sharper = states.slice().sort((a, b) => b.boost - a.boost || a.fee - b.fee)[0];
  if (sharper && cheapest && sharper.fee > cheapest.fee) add(sharper);
  add(states.find(r => /azhar/i.test(r.s.name)));
  for (const t of [1, 2]) add(rows.filter(r => r.tier === t).sort((a, b) => b.boost - a.boost || a.fee - b.fee)[0]);
  add(rows.find(r => r.s.id === edu.schoolId));
  /* Two rows with one name and two prices is nonsense on a money decision: when
     the plain names collide (two state schools both shown as "the local primary
     school"), keep the first and drop the rest. */
  const seenNames = new Set();
  const unique = picked.filter(r => {
    const key = (r.name || r.s.name || '').toLowerCase();
    if (seenNames.has(key)) return false;
    seenNames.add(key);
    return true;
  });
  return unique.sort((a, b) => a.tier - b.tier || a.fee - b.fee).slice(0, 5);
}

/* The country school lists were built for teenagers, so outside Egypt most of
   what they hold is a secondary school under its own name. A five year old is
   not offered a secondary school, and a wrong name is worse than a plain one:
   where the name does not read as a primary school, the card names the tier
   instead of the school. (Game copy call, mine, disclosed.) */
const PRIMARY_NAME = /primary|elementar|grundschul|primaire|primaria|elementare|elementary|ibtidai|preparatory primary|prep primary/i;
function displayNameFor(S, school) {
  const n = String(school?.name || '');
  /* The selected school keeps its real name on the card, the journal and
     the school file. Only a name that reads as a later stage (a secondary
     school offered to a five-year-old) falls back to the plain tier name. */
  if (n && !/secondary|high school|preparatory|lyc[eé]e|gymnasium|universit/i.test(n)) return n;
  if (PRIMARY_NAME.test(n)) return n;
  if (school?.tier === 'international') return 'An international primary school';
  if (school?.tier === 'private') return 'A private primary school';
  return 'The local primary school';
}

function schoolLine(S, r) {
  const n = r.name || r.s.name;
  const fee = r.fee > 0 ? `about ${aboutMoney(r.fee, S.country)} a year from September ${S.year + 1}` : 'No fees';
  if (/azhar/i.test(n)) return `${n}. ${fee}. The religious lessons run beside the ordinary ones, and the day starts early.`;
  if (/experimental language/i.test(n)) return `${n}. ${fee}. A state school with English from the first year, and the places go quickly.`;
  if (/government primary/i.test(n)) return `${n}. ${fee}, big classes, and half of your street goes there.`;
  const homeSys = schoolSystemFor(null, S.country);
  const sys = schoolSystemFor(r.s, S.country);
  const langs = { french: 'French as well as Arabic from the first week', british: 'English from the first day', american: 'English from the first day', german: 'German lessons from the start' };
  const lang = sys !== homeSys ? langs[sys] : null;
  if (r.s.tier === 'state') return `${n}. ${fee}, a big school with children from all over the area.`;
  if (r.s.tier === 'international') return `${n}. ${fee}. ${lang || 'An international school system'}, and children from a dozen countries.`;
  return `${n}. ${fee}. ${lang || 'Smaller classes'}, and parents who ask about homework.`;
}

export function buildFirstSchoolScene(S) {
  const opts = schoolOptions(S);
  if (opts.length < 2) return null;
  const caregiver = caregiverOf(S);
  const parents = [S.people?.[S.relations?.motherId], S.people?.[S.relations?.fatherId]]
    .filter(x => x && x.alive !== false && x.firstName).map(x => x.firstName);
  const who = parents.length ? parents.join(' and ') : 'The family';
  const egy = S.country === 'egy';
  const rich = richStart(S);
  const text = rich
    ? `School starts in September, and ${who} ${parents.length > 1 ? 'have' : 'has'} already heard which school a child from this family is expected to attend. The fees are not the argument; the name, the languages and the other families are. Where you start sets a lot of what comes after.`
    : egy && parents.length > 1
    ? `School starts in September, and ${who} have talked about nothing else for weeks. Everyone at work and on the stairs has an opinion, and the opinions do not agree. The little ones are asked to sit and talk to a teacher before they are let in. Where you start sets a lot of what comes after.`
    : egy
    ? `School starts in September, and ${who} ${parents.length > 1 ? 'have' : 'has'} talked about little else for weeks. The fees below are every year, not once. Where you start sets a lot of what comes after.`
    : `School starts in September, and ${who} ${parents.length > 1 ? 'have' : 'has'} been weighing it up all year. The fees below are every year, not once.`;
  return {
    key: 'first_school_choice',
    category: 'life',
    title: 'Which school in September?',
    text,
    speakerId: caregiver.person ? caregiver.person.id : undefined,
    choices: opts.map(r => ({
      label: schoolLine(S, r),
      effect: st => {
        const edu = ensureEduExtras(st);
        edu.schoolId = r.s.id;
        edu.schoolName = r.name || r.s.name;
        edu.schoolNameGeneric = (r.name || r.s.name) !== r.s.name;
        edu.schoolTier = r.s.tier;
        edu.firstSchoolChosen = true;
        syncTrackToSchool(st, r.s);
        const m = caregiverOf(st).name;
        const shown = r.name || r.s.name;
        recordJournal(st, r.s.tier === 'state'
          ? `You will start at ${shown} in September. ${m === 'the family' ? 'The notebooks are bought.' : `${m} has bought the notebooks.`}`
          : `You will start at ${shown} in September. The fees are settled for the first year.`, 'milestone');
      }
    }))
  };
}

/* ---- Egyptian childhood ---------------------------------------------------- */

function buildNurseryScene(S) {
  /* Egyptian texture, pinned by the remodel judge tests: Teta's flat is the
     country, not a roster claim, so it is not gated on a grandmother record. */
  const caregiver = caregiverOf(S);
  const mother = caregiver.name;
  const mj = caregiver.person?.career;
  const working = !!(mj && mj.title && !/homemaker|housewife/i.test(mj.title));
  return {
    key: 'childhood_nursery',
    category: 'life',
    title: 'Nursery, or Teta\u2019s flat?',
    speakerId: caregiver.person ? caregiver.person.id : undefined,
    /* The card sets its first letter as a drop cap, so a body never opens on a
       name: "Aliia" would print a huge A and "liia goes back to work" beside it. */
    text: richStart(S)
      ? `Somebody has to have you in the day, and money is not what decides it. There is the nursery with the waiting list, where children from families like yours start, there is a nanny at home, and there is Teta, who says a child raised by staff will not know its own family.`
      : working
      ? `Somebody has to have you now that ${mother} is back at work. There is a nursery two streets away with a yard and a teacher who sings, and there is Teta\u2019s flat, where the television is always on and nobody ever says no.`
      : `You could stay at home with ${mother}, but the neighbours\u2019 children have started at the nursery two streets away, and Teta says you will be spoiled if you stay in her flat all day.`,
    choices: richStart(S) ? [
      { label: 'The nursery with the waiting list. Songs in two languages, and children your own age.', effect: st => { bumpSkill(st, 'charisma', 3); bumpVital(st, 'smarts', 2); recordJournal(st, 'You started at the nursery everyone had named. The first week you cried at the gate, and by the second you did not want to leave.', 'life'); } },
      { label: 'Teta\u2019s flat. Her cooking, her stories, and all the sweets you can carry.', effect: st => { bumpVital(st, 'happiness', 4); bumpVital(st, 'health', 1); recordJournal(st, 'You spent your days at Teta\u2019s flat. She taught you the names of everyone in the family and fed you twice as much as you needed.', 'life'); } },
      { label: 'At home with a nanny, and lessons when you are older.', effect: st => { bumpVital(st, 'happiness', 2); bumpSkill(st, 'creativity', 2); recordJournal(st, 'You stayed at home with a nanny and played among the furniture, and made up your own games.', 'life'); } }
    ] : [
      { label: 'The nursery. A yard, songs, and children your own age.', effect: st => { bumpSkill(st, 'charisma', 3); bumpVital(st, 'smarts', 2); recordJournal(st, 'You started at the nursery. The first week you cried at the gate, and by the second you did not want to leave.', 'life'); } },
      { label: 'Teta\u2019s flat. Her cooking, her stories, and all the sweets you can carry.', effect: st => { bumpVital(st, 'happiness', 4); bumpVital(st, 'health', 1); recordJournal(st, 'You spent your days at Teta\u2019s flat. She taught you the names of everyone in the family and fed you twice as much as you needed.', 'life'); } },
      { label: 'Stay at home with the family.', effect: st => { bumpVital(st, 'happiness', 2); bumpSkill(st, 'creativity', 2); recordJournal(st, 'You stayed at home and played among the furniture, and made up your own games.', 'life'); } }
    ]
  };
}

function buildSummerScene(S) {
  const alex = String(S.city || '').toLowerCase() === 'alexandria';
  const mother = S.people?.[S.relations?.motherId];
  const father = S.people?.[S.relations?.fatherId];
  const who = mother?.alive && father?.alive ? 'Your parents say'
    : mother?.alive ? 'Your mother says'
    : father?.alive ? 'Your father says' : 'The family says';
  return {
    key: 'childhood_summer',
    category: 'life',
    title: 'The long summer',
    text: richStart(S)
      ? `School is out for three months and the heat sits on the city. The family will be at the chalet for most of it, and ${who.toLowerCase()} the summer is already arranged around lessons and people you are expected to know. You can choose how much of it is yours.`
      : `School is out for three months and the heat sits on the city. Half of your friends are going away. ${who} you can choose, within reason, and none of these costs the household anything this year.`,
    choices: richStart(S) ? [
      { label: 'The family chalet by the sea. Cousins, late nights, and the water every afternoon.', effect: st => { bumpVital(st, 'happiness', 5); bumpVital(st, 'health', 2); recordJournal(st, 'You spent the summer at the family chalet. You came back brown, and with a shell you refused to put down.', 'life'); } },
      { label: 'The club. Swimming and tennis lessons, and the children you will know for years.', effect: st => { bumpSkill(st, 'fitness', 4); bumpSkill(st, 'charisma', 2); recordJournal(st, 'You spent the summer at the club. By August you could swim the length of the pool.', 'life'); } },
      { label: 'Stay in the city with your cousins. Football until the call to prayer.', effect: st => { bumpVital(st, 'happiness', 3); bumpSkill(st, 'charisma', 3); bumpSkill(st, 'fitness', 2); recordJournal(st, 'You spent the summer in the city with your cousins. Nobody knew where you were, and nobody worried.', 'life'); } },
      { label: 'The summer course your parents expect. Reading, maths, and a language.', effect: st => { bumpVital(st, 'smarts', 4); bumpVital(st, 'stress', 3); recordJournal(st, 'You did the summer course your parents expected. You hated it in July, and in September school was easy.', 'life'); } }
    ] : [
      alex
        ? { label: 'Cairo, at your uncle\u2019s flat. The zoo, the Nile at night, and cousins you hardly know.', effect: st => { bumpVital(st, 'happiness', 4); bumpSkill(st, 'charisma', 2); recordJournal(st, 'You spent the summer at your uncle\u2019s flat in Cairo. The city was louder than you expected, and you loved it.', 'life'); } }
        : { label: 'Alexandria, at your uncle\u2019s flat. The sea every afternoon.', effect: st => { bumpVital(st, 'happiness', 5); bumpVital(st, 'health', 2); recordJournal(st, 'You spent the summer by the sea in Alexandria. You came back brown, and with a shell you refused to put down.', 'life'); } },
      { label: 'The club. Swimming lessons in the morning, football in the evening.', effect: st => { bumpSkill(st, 'fitness', 4); bumpSkill(st, 'charisma', 2); recordJournal(st, 'You spent the summer at the club. By August you could swim the length of the pool.', 'life'); } },
      { label: 'Stay in the street with your cousins. Football until the call to prayer.', effect: st => { bumpVital(st, 'happiness', 3); bumpSkill(st, 'charisma', 3); bumpSkill(st, 'fitness', 2); recordJournal(st, 'You spent the summer in the street with your cousins. Nobody knew where you were, and nobody worried.', 'life'); } },
      { label: `A summer course. ${mother?.alive ? 'Your mother found one' : 'The family found one'} for reading and maths.`, effect: st => { bumpVital(st, 'smarts', 4); bumpVital(st, 'stress', 3); recordJournal(st, 'You did a summer course. You hated it in July, and in September school was easy.', 'life'); } }
    ]
  };
}

function buildGameShopScene(S) {
  return {
    key: 'childhood_game_shop',
    category: 'life',
    title: 'The corner arcade',
    text: 'The shop on the corner has a row of arcade cabinets and a boy behind the counter who watches the clock. Every child you know has a few coins and an opinion about which cabinet is best. You have your pocket money, and it is yours: nothing on this card comes out of the household money.',
    choices: [
      { label: 'Spend it at the shop with your friends, every Thursday.', effect: st => { bumpVital(st, 'happiness', 4); bumpSkill(st, 'charisma', 2); bumpVital(st, 'smarts', -1); recordJournal(st, 'Your pocket money went on the corner arcade. You were never the best player, but you were always there.', 'life'); } },
      { label: 'Keep it in the tin and count it on Fridays.', effect: st => { bumpSkill(st, 'financialIq', 4); bumpVital(st, 'happiness', -1); recordJournal(st, 'You kept your pocket money in a tin and counted it every Friday. Your friends called you the bank.', 'life'); } },
      { label: 'Spend half there and keep half.', effect: st => { bumpVital(st, 'happiness', 2); bumpSkill(st, 'financialIq', 2); recordJournal(st, 'You split your pocket money between the arcade and the tin, and told yourself it was a system.', 'life'); } }
    ]
  };
}


/* ---- ages 1, 2 and 4, every country ------------------------------------
   Before this, 0-5 held only an Egyptian nursery card at 3 and school
   at 5: four silent years at the start of every life. These read the
   record (who is raising you, siblings, era) and move small stats. */

function buildFirstStepsScene(S) {
  const caregiver = caregiverOf(S);
  const sib = (S.relations?.siblingIds || []).map(id => S.people?.[id]).find(x => x && x.alive !== false);
  return {
    key: 'childhood_first_steps',
    category: 'life',
    title: 'First steps',
    speakerId: caregiver.person ? caregiver.person.id : undefined,
    text: `You are one, and the room has become a country to cross. ${caregiver.name === 'the family' ? 'The family' : caregiver.name} holds out both hands from the other side of the rug${sib ? `, and ${sib.firstName} is already showing you how it is done` : ''}.`,
    choices: [
      { label: 'Straight across, arms out, no stopping.', effect: st => { bumpSkill(st, 'fitness', 3); bumpVital(st, 'happiness', 3); recordJournal(st, 'You walked across the room on your own and fell into waiting arms, laughing.', 'life'); } },
      { label: 'Along the furniture, hand over hand, careful.', effect: st => { bumpVital(st, 'smarts', 2); bumpSkill(st, 'fitness', 1); recordJournal(st, 'You cruised the furniture for weeks before you trusted the open floor. Then one day you just let go.', 'life'); } },
      { label: 'Crawl. Faster, and you know it.', effect: st => { bumpVital(st, 'happiness', 2); bumpSkill(st, 'creativity', 2); recordJournal(st, 'You crawled everywhere at speed and saw no reason to change. Walking came when it suited you.', 'life'); } }
    ]
  };
}

function buildFirstWordsScene(S) {
  const caregiver = caregiverOf(S);
  const egy = S.country === 'egy';
  return {
    key: 'childhood_first_words',
    category: 'life',
    title: 'Words, and other children',
    speakerId: caregiver.person ? caregiver.person.id : undefined,
    text: egy
      ? `You are two, and words are arriving faster than anyone can write them down. The neighbours' children play in the stairwell and the street below, and ${caregiver.name === 'the family' ? 'the family' : caregiver.name} is deciding how much of that world is yours yet.`
      : `You are two, and words are arriving faster than anyone can write them down. There are other children nearby, and ${caregiver.name === 'the family' ? 'the family' : caregiver.name} is deciding how much of that world is yours yet.`,
    choices: [
      { label: 'Out with the other children every day.', effect: st => { bumpSkill(st, 'charisma', 3); bumpVital(st, 'happiness', 3); recordJournal(st, 'You learned the names of every child nearby before you learned to say them properly.', 'life'); } },
      { label: 'Mostly at home, talked to all day.', effect: st => { bumpVital(st, 'smarts', 3); bumpVital(st, 'happiness', 1); recordJournal(st, 'You were talked to like a small adult, and your sentences came early and whole.', 'life'); } },
      { label: 'A bit of both, as the week allows.', effect: st => { bumpSkill(st, 'charisma', 2); bumpVital(st, 'smarts', 2); recordJournal(st, 'Some days were other children, some days were home. You were easy in both.', 'life'); } }
    ]
  };
}

function buildAgeFourScene(S) {
  const caregiver = caregiverOf(S);
  const egy = S.country === 'egy';
  return {
    key: 'childhood_age_four',
    category: 'life',
    title: egy ? 'Four, and nearly school' : 'Four, and nearly school',
    speakerId: caregiver.person ? caregiver.person.id : undefined,
    text: richStart(S)
      ? `You are four. School is next year, and which school it is has already been discussed as if it were a family decision about the future, because it is. For now there are lessons, the club, and being presented to people who knew your grandparents.`
      : egy
      ? `You are four. School is next year and the family talks about it the way they talk about weather coming. For now there is the street, the other children, and being sent on small errands you are very proud of.`
      : `You are four. School is next year and the family talks about it the way they talk about weather coming. For now there are small errands you are very proud of, and being trusted further from the door than last year.`,
    choices: [
      richStart(S)
        ? { label: 'The club and other children. Trusted, and knows it.', effect: st => { bumpSkill(st, 'charisma', 2); bumpSkill(st, 'fitness', 2); bumpVital(st, 'happiness', 3); recordJournal(st, 'You spent your days at the club and came home tired and pleased with yourself. The coaches knew your name.', 'life'); } }
        : { label: 'Errands and the street. Trusted, and knows it.', effect: st => { bumpSkill(st, 'charisma', 2); bumpSkill(st, 'fitness', 2); bumpVital(st, 'happiness', 3); recordJournal(st, 'You were sent on errands and came back with the right change. The shopkeepers knew your name.', 'life'); } },
      { label: 'Letters and numbers at the kitchen table.', effect: st => { bumpVital(st, 'smarts', 4); bumpVital(st, 'stress', 1); recordJournal(st, 'By the time school started you could already read a little, and it showed.', 'life'); } },
      { label: 'Mostly play. School will come soon enough.', effect: st => { bumpVital(st, 'happiness', 4); bumpSkill(st, 'creativity', 2); recordJournal(st, 'Your last year before school was mostly play, and you remember it that way still.', 'life'); } }
    ]
  };
}

function buildNurserySceneGeneral(S) {
  const caregiver = caregiverOf(S);
  const mj = caregiver.person?.career;
  const working = !!(mj && mj.title && !/homemaker|housewife/i.test(mj.title));
  return {
    key: 'childhood_nursery',
    category: 'life',
    title: 'Nursery, or home?',
    speakerId: caregiver.person ? caregiver.person.id : undefined,
    text: richStart(S)
      ? `Somebody has to have you in the day, and money is not what decides it. There is the nursery with the waiting list, there is a nanny at home, and there is family who say a child raised by staff will not know its own people.`
      : working
      ? `Somebody has to have you now that ${caregiver.name} is back at work. There is a nursery nearby with a yard and other children, and there is family who would take you gladly.`
      : `You could stay at home with ${caregiver.name}, but children your age nearby have started at nursery, and the family says you will be spoiled if you stay home all day.`,
    choices: richStart(S) ? [
      { label: 'The nursery with the waiting list. Songs, and children your own age.', effect: st => { bumpSkill(st, 'charisma', 3); bumpVital(st, 'smarts', 2); recordJournal(st, 'You started at the nursery everyone had named. The first week you cried at the gate, and by the second you did not want to leave.', 'life'); } },
      { label: 'Family care. Their cooking, their stories, their rules.', effect: st => { bumpVital(st, 'happiness', 4); bumpVital(st, 'health', 1); recordJournal(st, 'You spent your days with family. They taught you the names of everyone and fed you twice as much as you needed.', 'life'); } },
      { label: 'At home with a nanny, and lessons when you are older.', effect: st => { bumpVital(st, 'happiness', 2); bumpSkill(st, 'creativity', 2); recordJournal(st, 'You stayed at home with a nanny and played among the furniture, and made up your own games.', 'life'); } }
    ] : [
      { label: 'The nursery. A yard, songs, and children your own age.', effect: st => { bumpSkill(st, 'charisma', 3); bumpVital(st, 'smarts', 2); recordJournal(st, 'You started at nursery. The first week you cried at the gate, and by the second you did not want to leave.', 'life'); } },
      { label: 'Family care. Their cooking, their stories, their rules.', effect: st => { bumpVital(st, 'happiness', 4); bumpVital(st, 'health', 1); recordJournal(st, 'You spent your days with family. They taught you the names of everyone and fed you twice as much as you needed.', 'life'); } },
      { label: 'Stay at home with the family.', effect: st => { bumpVital(st, 'happiness', 2); bumpSkill(st, 'creativity', 2); recordJournal(st, 'You stayed at home and played among the furniture, and made up your own games.', 'life'); } }
    ]
  };
}


/* ---- the school year itself (Weak18-D) -----------------------------------
   Between the first-school choice at five and the high-school strategy
   card at fifteen, a school year just happened to the player: fees,
   a review, no decision. At the start of the primary, middle and
   pre-exam years the year now asks how it will be spent, in words from
   the record (the school, the teacher on file, last year's focus).
   The choice writes the same studyEffort the yearly tick and the
   review read, plus a schoolYearFocus record, so the year that
   follows is the year the player chose. */
export const SCHOOL_YEAR_DECISION_AGES = [7, 10, 13];
const SCHOOL_YEAR_FOCUSES = [
  { id: 'hard', effort: 'hard',
    label: (S) => `Study hard this year. Homework first, every night.`,
    journal: (S) => `You decided this school year would be a studying year, and the homework came first.`,
    apply: st => { bumpVital(st, 'stress', 4); bumpVital(st, 'smarts', 2); } },
  { id: 'balanced', effort: 'normal',
    label: () => `Keep it balanced. School, friends and sleep, in that order most days.`,
    journal: () => `You kept the school year balanced: work done, friends kept, sleep defended.`,
    apply: st => { bumpVital(st, 'happiness', 2); } },
  { id: 'club', effort: 'normal',
    label: () => `Join the club or the team and give the afternoons to it.`,
    journal: () => `Your afternoons went to the club and the team this school year. You came home tired and pleased.`,
    apply: st => { bumpSkill(st, 'fitness', 4); bumpSkill(st, 'charisma', 3); bumpVital(st, 'happiness', 3); } },
  { id: 'coast', effort: 'coasting',
    label: () => `Coast. School will still be there next year.`,
    journal: () => `You coasted through the school year. The marks noticed, even if you pretended not to.`,
    apply: st => { bumpVital(st, 'happiness', 4); bumpVital(st, 'stress', -3); } },
];
export function buildSchoolYearScene(S) {
  const edu = ensureEduExtras(S);
  if (!['primary', 'middle', 'high'].includes(edu.stage)) return null;
  const age = S.player.age;
  const teacher = edu.teacher?.name || null;
  const last = edu.schoolYearFocus;
  const caregiver = caregiverOf(S);
  const stageWords = edu.stage === 'primary' ? 'primary school' : edu.stage === 'middle' ? 'the middle years' : 'secondary school';
  return {
    key: `school_year_decision_${age}`,
    baseId: 'school_year_decision',
    maxPerLife: 3,
    category: 'life',
    title: `A new school year at ${edu.schoolName || 'school'}`,
    speakerId: caregiver.person ? caregiver.person.id : undefined,
    text: `September again: ${stageWords} at ${edu.schoolName || 'your school'}${teacher ? `, with ${teacher} taking your class` : ''}. ${last ? `Last time you chose ${last.id === 'hard' ? 'the studying year' : last.id === 'club' ? 'the club afternoons' : last.id === 'coast' ? 'to coast' : 'the balanced year'}, and the year remembers it. ` : ''}How this year goes is, within reason, yours to say.`,
    choices: SCHOOL_YEAR_FOCUSES.map(f => ({
      label: f.label(S),
      effect: st => {
        const e = ensureEduExtras(st);
        e.studyEffort = f.effort;
        e.schoolYearFocus = { id: f.id, age: st.player.age, year: st.year };
        f.apply(st);
        recordJournal(st, f.journal(st), 'education');
      },
    })),
  };
}

const SCENE_BUILDERS = {
  first_school_choice: buildFirstSchoolScene,
  childhood_first_steps: buildFirstStepsScene,
  childhood_first_words: buildFirstWordsScene,
  childhood_age_four: buildAgeFourScene,
  childhood_nursery: (S) => S.country === 'egy' ? buildNurseryScene(S) : buildNurserySceneGeneral(S),
  childhood_summer: buildSummerScene,
  childhood_game_shop: buildGameShopScene,
  school_year_decision: buildSchoolYearScene
};

/* Called once from the childhood yearly turn, after the education tick. */
export function queueChildhoodDecisions(S) {
  if (!S || !S.player || S.gameOver) return;
  ensureExtendedState(S);
  const age = S.player.age;
  const edu = ensureEduExtras(S);
  const egy = S.country === 'egy';
  /* Only lives started with the opening pass ask these; an older save in the middle of childhood is left alone. */
  if (!S.ageOnYearlyTurn) return;
  const asked = (S.childhoodAsked ??= {});
  const ask = key => {
    if (asked[key]) return;
    asked[key] = S.year;
    const sc = SCENE_BUILDERS[key](S);
    if (sc && queueScene(S, sc)) {
      /* The queue deals one card a year. These cards come first, ahead of a world-news card that was already waiting, so the school choice is
         asked the year before school and the summer is asked in the summer it belongs to. */
      const i = S.sceneQueue.findIndex(x => x && x.key === sc.key);
      if (i > 0) S.sceneQueue.unshift(S.sceneQueue.splice(i, 1)[0]);
    }
  };
  if (age === 1) ask('childhood_first_steps');
  if (age === 2) ask('childhood_first_words');
  if (age === 3) ask('childhood_nursery');
  if (age === 4) ask('childhood_age_four');
  if (age === 5 && edu.stage === 'infancy' && !edu.firstSchoolChosen) ask('first_school_choice');
  if (SCHOOL_YEAR_DECISION_AGES.includes(age) && ['primary', 'middle', 'high'].includes(edu.stage)) {
    const key = `school_year_decision_${age}`;
    if (!asked[key]) {
      asked[key] = S.year;
      const sc = buildSchoolYearScene(S);
      if (sc && queueScene(S, sc)) {
        const i = S.sceneQueue.findIndex(x => x && x.key === sc.key);
        if (i > 0) S.sceneQueue.unshift(S.sceneQueue.splice(i, 1)[0]);
      }
    }
  }
  if (egy && age === 8) ask('childhood_summer');
  if (egy && age === 9 && S.year >= 1992 && S.year <= 2012) ask('childhood_game_shop');
}

/* A saved, still-open card is rebuilt from the life, like the other keyed scenes. */
export function restoreChildhoodScene(S, saved) {
  const key = String(saved?.key || '');
  if (key.startsWith('school_year_decision')) {
    if (S.player.age > 17 || !['primary', 'middle', 'high'].includes(S.education?.stage)) return null;
    const sc = buildSchoolYearScene(S);
    return sc ? { ...saved, ...sc } : null;
  }
  const build = SCENE_BUILDERS[key];
  if (!build) return null;
  if (key === 'first_school_choice' && (S.education?.firstSchoolChosen || S.education?.stage !== 'infancy')) return null;
  if ((key === 'childhood_first_steps' && S.player.age > 2) || (key === 'childhood_first_words' && S.player.age > 3)) return null;
  /* Weak14-A: the other childhood cards had no stale gate at all, so a
     saved nursery, summer or arcade card rebuilt for a 30-year-old.
     A card may wait a year or two while it is open, but childhood
     cards do not follow the player past childhood, and the Egyptian
     cards keep their country and era on restore as on queue. */
  if (['childhood_nursery', 'childhood_age_four', 'childhood_summer', 'childhood_game_shop'].includes(key)
      && S.player.age > 12) return null;
  if ((key === 'childhood_summer' || key === 'childhood_game_shop') && S.country !== 'egy') return null;
  if (key === 'childhood_game_shop' && (S.year < 1992 || S.year > 2012)) return null;
  const sc = build(S);
  return sc ? { ...saved, ...sc } : null;
}
