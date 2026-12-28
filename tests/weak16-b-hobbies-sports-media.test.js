/* Weak16-B hobbies / sports / media / phone-internet / language.
   Before: 17 habits, no team sport/instrument/cinema/language
   practice, no hobby skill, no injury, streaming stored at a
   modelled $120/mo, language exam passed 32/40 at smarts 20 with
   no study, creator posted with no device or connection.
   Prices and era/country start years are modelled, labelled so. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const eco = await import('../src/systems/economyEngine.js');
const lei = await import('../src/systems/leisureLife.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { LANGUAGE_EXAMS } = await import('../src/data/megaCareerEduMedical.js');

function life(country = 'egy', year = 2026, age = 30, seed = 7) {
  const S = createNewLifeState({ country, birthYear: year - age, seed });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age; S.pacing = 'monthly';
  S.money.cash = 100000000; S.housing.mode = 'rent'; S.housing.monthlyRent = 0;
  S.cars = []; S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* Catalogue breadth and country/era labels. */
{
  assert.equal(cls.ALL_ACTIVITIES.length, 40 /* weak24-on-main repin: 33 -> 40, +7 language practice habits (Dutch, Turkish, Italian, Portuguese, Hindi, Swedish, Arabic) */, '17 old habits plus 16 leisure habits plus 7 weak24 language habits');
  for (const id of ['football', 'tennis', 'martial', 'cycling', 'music', 'art',
    'chess', 'garden', 'fishing', 'cinema', 'screen', 'gaming',
    'lang_english', 'lang_german', 'lang_french', 'lang_japanese'])
    assert.ok(cls.ALL_ACTIVITIES.some(a => a.id === id), `${id} is a real habit button`);
  assert.equal(cls.activityLabelFor(life('usa'), cls.ALL_ACTIVITIES.find(a => a.id === 'football')),
    'Play soccer with a team', 'the USA card says soccer');
  assert.equal(cls.activityLabelFor(life('egy'), cls.ALL_ACTIVITIES.find(a => a.id === 'football')),
    'Play football with a team', 'the Egypt card says football');
  assert.equal(cls.activityLabelFor(life('egy', 1965), cls.ALL_ACTIVITIES.find(a => a.id === 'screen')),
    'Listen to the radio / watch TV at home', 'a 1965 screen is radio and TV, not streaming');
  assert.equal(cls.activityAvailability(life('egy', 1965), 'gaming').locked, 'era',
    'no home video games in 1965');
  const homeless = life(); homeless.housing.mode = 'homeless';
  assert.equal(cls.activityAvailability(homeless, 'garden').locked, 'home',
    'no garden with no home');
}

/* Hobby skill: rises, diminishes, caps, rusts. */
{
  const S = life();
  const r1 = cls.doDailyActivity(S, 'football');
  assert.equal(r1.ok, true, r1.msg);
  assert.ok(S.hobbySkills.football.level > 0, 'a match builds football skill');
  assert.ok(r1.msg.includes('Football'), 'the result names the skill');
  const gains = [];
  let prev = S.hobbySkills.football.level;
  for (let m = 7; m <= 12; m++) {
    S.month = m; S.medical.sportInjury = null;
    cls.doDailyActivity(S, 'football');
    gains.push(S.hobbySkills.football.level - prev);
    prev = S.hobbySkills.football.level;
  }
  assert.ok(prev < 45, `six more months is improving, not expert (${prev}/100)`);
  S.hobbySkills.music = { level: 99, sessions: 40, lastMonthIndex: S.year * 12 + S.month };
  cls.doDailyActivity(S, 'music');
  assert.ok(S.hobbySkills.music.level <= 100, 'skill caps at 100');
  assert.ok(S.skills.creativity > 44, 'music practice feeds Creativity');
  /* Rust after a year away, once per settled month. */
  S.hobbySkills.chess = { level: 50, sessions: 10, lastMonthIndex: (S.year - 2) * 12 + S.month };
  eco.settleHouseholdMonth(S);
  assert.equal(S.hobbySkills.chess.level, 49, 'a hobby untouched for a year rusts a point');
  eco.settleHouseholdMonth(S);
  assert.equal(S.hobbySkills.chess.level, 49, 'the same month settled twice does not rust twice');
}

/* Injury: modelled chance, locks physical habits, treatment charged. */
{
  const young = life('egy', 2026, 25); young.player.vitals.health = 90;
  const old = life('egy', 2026, 65); old.player.vitals.health = 35;
  const act = cls.ALL_ACTIVITIES.find(a => a.id === 'football');
  assert.ok(lei.injuryChance(old, act) > lei.injuryChance(young, act),
    'age and poor health raise injury chance');
  assert.ok(lei.injuryChance(young, act) < 0.05, 'a fit young player is rarely hurt');
  let injured = null;
  for (let seed = 1; seed <= 200 && !injured; seed++) {
    const S = life('egy', 2026, 60, seed);
    S.player.vitals.health = 30;
    const cash0 = S.money.cash;
    const r = cls.doDailyActivity(S, 'football');
    if (S.medical.sportInjury) injured = { S, r, cash0 };
  }
  assert.ok(injured, 'an injury eventually happens at modelled odds');
  assert.ok(injured.r.msg.includes('Injury:'), 'the result names the injury');
  assert.equal(cls.activityAvailability(injured.S, 'gym').locked, 'injury',
    'physical habits rest while injured');
  assert.equal(cls.activityAvailability(injured.S, 'read').ok, true,
    'reading is still allowed while injured');
}

/* Subscriptions: quote = first charge = settlement, era/country gates,
   covered sessions free, cancel stops the charge. All 18 countries. */
{
  for (const c of COUNTRY_IDS) {
    const S = life(c, 2026, 30);
    for (const kind of lei.SUBSCRIPTION_KINDS) {
      const q = lei.subscriptionQuote(S, kind);
      assert.equal(q.ok, true, `${kind} is offered in ${c} in 2026`);
      assert.ok(q.monthlyLocal > 0, `${kind} has a positive modelled price in ${c}`);
    }
  }
  assert.equal(lei.subscriptionQuote(life('egy', 2010), 'streaming').ok, false,
    'streaming had not reached Egypt in 2010 (modelled 2016)');
  assert.equal(lei.subscriptionQuote(life('usa', 2010), 'streaming').ok, true,
    'streaming had reached the USA by 2010 (modelled 2007)');
  assert.equal(lei.subscriptionQuote(life('egy', 1995), 'broadband').ok, false,
    'no fast home internet in 1995 Egypt');
  assert.equal(lei.subscriptionQuote(life('egy', 2026, 15), 'gym').ok, false,
    'subscriptions are in an adult name');
  const S = life();
  const q = lei.subscriptionQuote(S, 'sports_club');
  const cash0 = S.money.cash;
  const joined = cls.joinLeisureSubscription(S, 'sports_club');
  assert.equal(joined.ok, true, joined.msg);
  assert.equal(cash0 - S.money.cash, q.monthlyLocal, 'the first charge is the quoted month');
  assert.equal(cls.activityCostLocal(S, 'football'), 0,
    'a sports club member is not charged again for football');
  assert.equal(cls.joinLeisureSubscription(S, 'sports_club').ok, false,
    'joining twice is refused, not double-charged');
  S.month = 7;
  const beforeSettle = S.money.cash;
  eco.settleHouseholdMonth(S);
  assert.ok(beforeSettle - S.money.cash >= q.monthlyLocal,
    'the settlement charges the subscription month');
  assert.equal(S.leisureMemberships.sports_club.paidThrough, S.year * 12 + S.month,
    'the charged month is stamped');
  const cancelled = cls.cancelLeisureSubscription(S, 'sports_club');
  assert.equal(cancelled.ok, true, cancelled.msg);
  assert.equal(eco.leisureMonthlyLocal(S), 0, 'a cancelled subscription charges nothing');
  const poor = life(); poor.money.cash = 1;
  assert.equal(cls.joinLeisureSubscription(poor, 'gym').ok, false,
    'no cash, no subscription, no charge');
  assert.equal(poor.money.cash, 1, 'a refused join takes nothing');
}

/* Old save: $120 streaming corrected, unknown kinds dropped,
   language progress seeded from held languages, junk records healed. */
{
  const S = life();
  S.leisureMemberships = { streaming: { monthlyUsd: 120, paidThrough: 0 },
    mystery: { monthlyUsd: 999, paidThrough: 0 }, gym: 'junk' };
  S.education.languages = ['Arabic', 'German B2'];
  S.hobbySkills = { football: { level: 140, sessions: 3 }, chess: 'junk' };
  S.languageLearning = { french: { points: 'x' } };
  ensureExtendedState(S);
  assert.equal(S.leisureMemberships.streaming.monthlyUsd, 18,
    'old streaming records are corrected to the catalogue $18 modelled price');
  assert.equal(S.leisureMemberships.mystery, undefined, 'unknown subscription kinds are dropped');
  assert.equal(S.leisureMemberships.gym, undefined, 'junk subscription records are dropped');
  assert.equal(S.languageLearning.german.points, 75,
    'a held German B2 seeds B2 progress, not zero');
  assert.equal(S.hobbySkills.football.level, 100, 'skill levels clamp to 100');
  assert.equal(S.hobbySkills.chess, undefined, 'junk hobby records are dropped');
}

/* Language learning and the exam it feeds. */
{
  const S = life();
  S.education.languages = ['Arabic'];
  const before = lei.languageProgressOf(S, 'german');
  const r = cls.doDailyActivity(S, 'lang_german');
  assert.equal(r.ok, true, r.msg);
  assert.ok(S.languageLearning.german.points > before, 'practice moves German progress');
  assert.ok(r.msg.includes('German progress'), 'the result prints the progress');
  const fluent = life('gbr');
  assert.equal(cls.activityAvailability(fluent, 'lang_english').locked, 'fluent',
    'a native English speaker does not practise English');
  assert.ok(lei.languageExamPassChance(life(), 'german') < 0.2,
    'a beginner rarely passes a B2 exam');
  const ready = life(); ready.languageLearning = { german: { points: 85, sessions: 20 } };
  assert.ok(lei.languageExamPassChance(ready, 'german') > 0.75,
    'a prepared learner usually passes');
  let pass = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const T = life('egy', 2026, 25, seed);
    T.player.vitals.smarts = 20; T.education.languages = ['Arabic'];
    T.languageLearning = {};
    if (cls.sitExamOrLicensingBoard(T, 'language', LANGUAGE_EXAMS[0].id).ok) pass++;
  }
  assert.ok(pass <= 8, `no-study low-smarts IELTS passes ${pass}/40, not the old 32/40`);
  /* Broadband halves online-era language cost and speeds the gain. */
  const online = life(); online.leisureMemberships = { broadband: { monthlyUsd: 45, paidThrough: 0 } };
  assert.ok(cls.activityCostLocal(online, 'lang_german') < cls.activityCostLocal(life(), 'lang_german'),
    'fast home internet makes language practice cheaper');
  /* Decay after six months away. */
  const rusty = life();
  rusty.languageLearning = { german: { points: 60, sessions: 9, lastMonthIndex: (rusty.year - 1) * 12 + rusty.month } };
  eco.settleHouseholdMonth(rusty);
  assert.equal(rusty.languageLearning.german.points, 59, 'an untouched language slips a point');
}

/* Phone/internet basket and creator connection. */
{
  const child = life('egy', 2026, 8);
  child.housing.mode = 'parents';
  assert.equal(Math.round(eco.livingBasketParts(child, 'comfortable').phone), 0,
    'a small child with parents does not pay the household phone bill');
  const teen = life('egy', 2026, 15);
  teen.housing.mode = 'parents';
  assert.ok(eco.livingBasketParts(teen, 'comfortable').phone > 0,
    'a teenager carries a phone share');
  const bare = life('egy', 2010, 25);
  const barePost = cls.growCreatorOrExpertChannel(bare);
  assert.equal(barePost.ok, true, barePost.msg);
  const equipped = life('egy', 2010, 25);
  equipped.inventory = [{ id: 'lap1', name: 'Laptop', category: 'laptop' }];
  equipped.leisureMemberships = { broadband: { monthlyUsd: 45, paidThrough: 0 } };
  const equippedPost = cls.growCreatorOrExpertChannel(equipped);
  assert.equal(equippedPost.ok, true, equippedPost.msg);
  assert.ok(equipped.creatorChannel.followers > bare.creatorChannel.followers * 1.5,
    `a device and fast internet reach further (${equipped.creatorChannel.followers} vs ${bare.creatorChannel.followers})`);
}

/* Media era prices: broadcast free, streaming covered, cinema priced. */
{
  assert.equal(cls.activityCostLocal(life('egy', 1980), 'screen'), 0,
    'broadcast TV and radio ride in the basket');
  assert.ok(cls.activityCostLocal(life('egy', 2026), 'screen') > 0,
    'streaming a film costs without a subscription');
  const sub = life(); sub.leisureMemberships = { streaming: { monthlyUsd: 18, paidThrough: 0 } };
  assert.equal(cls.activityCostLocal(sub, 'screen'), 0,
    'a streaming member is not charged again to watch');
  assert.equal(cls.activityCostLocal(life('usa', 2026), 'cinema'), 30,
    'the USA cinema price is the modelled $30 anchor');
  assert.ok(cls.activityCostLocal(life('egy', 2026), 'cinema') > 0,
    'Egypt cinema is priced in local money at local cost of living');
}

/* The Life tab actually shows it: new habits, the panel, join
   buttons with modelled prices, injury risk disclosed. */
{
  const { renderLifeTabHtml } = await import('../src/ui/views.js');
  const html = renderLifeTabHtml(life(), {});
  for (const s of ['Hobbies, media &amp; subscriptions', 'data-action="join-leisure"',
    'Play football with a team', 'Practise German', 'modelled prices',
    'Phone and internet in the living basket', 'small injury risk, modelled'])
    assert.ok(html.includes(s), `the Life tab shows: ${s}`);
}

console.log('weak16-b: hobby skills/injury, subscriptions quote=charge across 18 countries, old-save correction, language progress/exam odds, phone basket and creator connection pass');
