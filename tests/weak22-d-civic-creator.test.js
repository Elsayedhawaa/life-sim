/* Weak22-D: civic / creator residuals.
   Audit (measured on base 42092d59): a citizen abroad had no
   ballot at all (Egyptian in the UAE in an Egyptian election year
   told the UAE holds no election; Egyptian in Britain told "no
   absentee ballot for home is modelled", although Egypt takes
   expat votes since 2011); a 100,000-follower Saudi channel in
   2026 was paid in full with no Mawthooq advertising licence
   (required since 2022), likewise UAE e-media (2018) and Egyptian
   tax registration (2021), and no tax registration anywhere; a
   student-visa channel took brand deals unrestricted; a jailed
   creator's income was still counted by the bank; sponsorship
   was a tap not a contract (pause restarted in full, no term, no
   breach, niche change under a sponsor cost nothing); fame did
   not amplify a fall (-12 famous = -12 unknown, despite the
   journal promising "so does every mistake") and five silent
   years counted as fresh fame for a council run. These pins hold
   the fixes: one owner (civicLife), modelled labels, honest locks
   where no route exists, quote = charge, old-save grandfathering. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const civ = await import('../src/systems/civicLife.js');
const eco = await import('../src/systems/economyEngine.js');
const views = await import('../src/ui/views.js');

function life(country = 'egy', year = 2026, age = 30) {
  const S = createNewLifeState({ country, seed: 7 });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age; S.money.cash = 10000000;
  S.player.vitals.smarts = 90; S.player.vitals.looks = 80;
  if (S.skills) S.skills.creativity = 80;
  return S;
}
const journalHas = (S, text) => (S.journal || []).some(j => String(j.text || j).includes(text));
const channel = (S, over = {}) => {
  S.creatorChannel = { niche: 'Tech, Career & Finance Breakdown Channel', nicheId: 'tech_finance',
    followers: 50000, monthlyIncomeLocal: 0, posts: 12,
    lastPostMonthIndex: S.year * 12 + S.month, ...over };
  return S.creatorChannel;
};

/* 1. Absentee voting where law allows: era, home cycle, one vote,
      quote = charge. Egypt abroad since 2011, on Egypt's cycle. */
{
  const S = life('uae', 2028); /* Egyptian election year (modelled cycle) */
  S.legal.citizenships = ['egy'];
  const q = civ.absenteeQuote(S);
  assert.equal(q.ok, true, q.lock);
  assert.equal(q.home, 'egy');
  assert.match(cls.voteBlock(S), /Your absentee ballot for Egypt is below\./,
    'the local lock names the home route instead of denying it');
  const cash0 = S.money.cash;
  const r = cls.castAbsenteeVote(S, 'health');
  assert.equal(r.ok, true, r.msg);
  assert.equal(cash0 - S.money.cash, q.feeLocal, 'postage charged exactly as quoted');
  assert.deepEqual(
    (({ country, year, absentee, fromCountry }) => ({ country, year, absentee, fromCountry }))(S.civic.votes[0]),
    { country: 'egy', year: 2028, absentee: true, fromCountry: 'uae' },
    'the vote is recorded under the home country');
  assert.equal(cls.castAbsenteeVote(S, 'health').ok, false, 'one home election, one vote');
  assert.match(civ.absenteeQuote(S).lock, /One person, one vote, at home or abroad\./);
  /* Back home the same year, the local ballot is already spent. */
  const home = life('egy', 2028);
  home.civic.votes = S.civic.votes;
  assert.equal(cls.voteBlock(home), 'You already voted in the 2028 election. One person, one vote.');
  /* Before the route opened, and off-cycle, the lock says when. */
  const early = life('gbr', 2008); early.legal.citizenships = ['egy'];
  assert.match(civ.absenteeQuote(early).lock, /does not take votes from citizens abroad yet in 2008\. That route opens in 2011\./);
  const offCycle = life('gbr', 2027); offCycle.legal.citizenships = ['egy'];
  assert.match(civ.absenteeQuote(offCycle).lock, /No national election in Egypt in 2027\. The next one is 2028\./);
  /* Jail abroad posts no ballot; a child abroad waits for home age. */
  const jail = life('uae', 2028); jail.legal.citizenships = ['egy'];
  jail.legal.jail = { monthsLeft: 2, charge: 'theft' };
  assert.match(civ.absenteeQuote(jail).lock, /Not available while you are inside/);
  const young = life('uae', 2028, 16); young.legal.citizenships = ['egy'];
  assert.match(civ.absenteeQuote(young).lock, /Voting in Egypt starts at 18 in 2028\. You are 16\./);
}

/* 2. Honest locks where no absentee route exists: India in-person
      only, Gulf citizenships have no election anywhere, and a
      life with no other citizenship is told so plainly. */
{
  const ind = life('uae', 2028); ind.legal.citizenships = ['ind'];
  assert.match(civ.absenteeQuote(ind).lock, /only in person at the home constituency\. No absentee ballot is sent abroad/);
  const sau = life('gbr', 2028); sau.legal.citizenships = ['sau'];
  assert.match(civ.absenteeQuote(sau).lock, /holds no general national election its citizens can vote in, at home or abroad\. There is no ballot to send for\./);
  const none = life('egy', 2028);
  assert.equal(civ.absenteeQuote(none).home, null);
  assert.match(civ.absenteeQuote(none).lock, /no citizenship in another country/);
  assert.equal(cls.voteBlock(life('sau', 2024)),
    'Saudi Arabia holds no general national election you can vote in.',
    'a citizen at home reads exactly what he read before');
  /* Dual citizenship: the home whose election is open comes first. */
  const dual = life('uae', 2028); dual.legal.citizenships = ['gbr', 'egy'];
  assert.equal(civ.absenteeQuote(dual).home, 'egy', 'Egypt votes in 2028, Britain in 2029 (modelled)');
}

/* 3. Creator paper by country and era: Saudi advertising licence
      (2022), UAE e-media licence (2018), Egyptian tax registration
      (2021), tax registration elsewhere; under 1,000 followers or
      before the era, nothing is required and the button says so. */
{
  const sau = life('sau', 2026); channel(sau, { followers: 100000 });
  const q = civ.creatorPaperQuote(sau);
  assert.equal(q.required, true);
  assert.equal(q.valid, false, 'a channel that has not earned yet holds no paper');
  assert.match(q.label, /advertising licence for paid posts \(modelled on the Mawthooq licence\)/);
  assert.equal(q.annual, true);
  const cash0 = sau.money.cash;
  const r = cls.registerCreatorPaper(sau);
  assert.equal(r.ok, true, r.msg);
  assert.equal(cash0 - sau.money.cash, q.feeLocal, 'licence charged exactly as quoted');
  assert.equal(civ.creatorPaperValid(sau), true);
  assert.match(civ.creatorPaperQuote(sau).lock, /is in force here\. It comes up for renewal in 12 months/);
  sau.year++; /* a year on, the annual licence has run out */
  assert.equal(civ.creatorPaperValid(sau), false, 'an annual licence expires');
  assert.equal(cls.registerCreatorPaper(sau).ok, true, 'and renews for the quoted fee');

  const uae = life('uae', 2026); channel(uae, { followers: 100000 });
  assert.match(civ.creatorPaperQuote(uae).label, /e-media licence/);
  const uaeEarly = life('uae', 2016); channel(uaeEarly, { followers: 100000 });
  assert.equal(civ.creatorPaperQuote(uaeEarly).required, false);
  assert.match(civ.creatorPaperQuote(uaeEarly).lock, /That duty starts in 2018/);

  const egy = life('egy', 2026); channel(egy, { followers: 100000 });
  assert.match(civ.creatorPaperQuote(egy).label, /tax registration for creator income/);
  assert.equal(civ.creatorPaperQuote(egy).annual, false, 'tax registration is one-off');
  const egyEarly = life('egy', 2019); channel(egyEarly, { followers: 100000 });
  assert.equal(civ.creatorPaperQuote(egyEarly).required, false, 'no modelled duty before 2021 in Egypt');

  const usa = life('usa', 2026); channel(usa, { followers: 100000 });
  assert.match(civ.creatorPaperQuote(usa).label, /self-employment tax registration/);

  const small = life('sau', 2026); channel(small, { followers: 500 });
  assert.equal(civ.creatorPaperQuote(small).required, false);
  assert.match(civ.creatorPaperQuote(small).lock, /starts at 1,000 followers/);
  const broke = life('sau', 2026); channel(broke, { followers: 100000 }); broke.money.cash = 1;
  assert.match(civ.creatorPaperQuote(broke).lock, /Your cash does not cover it, and sponsors withhold payment until it is in force\./);
}

/* 4. Withheld pay: unlicensed, student visa, and a cell all stop
      the money landing and stop the bank counting it; posting
      says so; registering releases it. An already-earning old
      channel is grandfathered, not retroactively fined. */
{
  const sau = life('sau', 2026); channel(sau, { followers: 100000 });
  const post = cls.growCreatorOrExpertChannel(sau);
  assert.equal(post.ok, true, post.msg);
  assert.match(post.msg, /Sponsors withhold payment until your advertising licence/);
  assert.ok(sau.creatorChannel.monthlyIncomeLocal > 0, 'the rate is real');
  assert.equal(eco.creatorIncomeCountedLocal(sau), 0, 'but a bank counts none of it unlicensed');
  const cash0 = sau.money.cash;
  eco.settleHouseholdMonth(sau);
  assert.ok(journalHas(sau, 'did not land this month'), 'the withheld month is journalled');
  assert.equal(cls.registerCreatorPaper(sau).ok, true);
  assert.ok(eco.creatorIncomeCountedLocal(sau) > 0, 'licensed income counts again');
  sau.month++;
  eco.settleHouseholdMonth(sau);
  assert.ok(journalHas(sau, 'A sponsor signed'), 'the first paid month signs the contract');

  const student = life('gbr', 2026);
  student.legal.citizenships = ['egy'];
  student.legal.residency = { kind: 'student_visa' };
  channel(student, { followers: 100000, monthlyIncomeLocal: 900 });
  assert.match(civ.creatorWorkRightsBlock(student), /student visa allows part-time work for an employer, not self-employed brand deals/);
  assert.equal(eco.creatorIncomeCountedLocal(student), 0, 'a bank counts no brand deals on a student visa');
  assert.match(civ.creatorPaperQuote(student).lock, /Paper alone does not change that status\./,
    'registration does not pretend to fix a status');

  const jail = life('egy', 2026);
  channel(jail, { monthlyIncomeLocal: 5000 });
  jail.legal.jail = { monthsLeft: 6, charge: 'theft' };
  assert.equal(eco.creatorIncomeCountedLocal(jail), 0, 'a bank counts no income from a cell');
  eco.settleHouseholdMonth(jail);
  assert.ok(journalHas(jail, 'Sponsors do not pay a channel from inside'),
    'the settlement withholds a prisoner\'s sponsorship and says why');

  const old = life('sau', 2026);
  channel(old, { followers: 100000, monthlyIncomeLocal: 3600, posts: 40 });
  assert.equal(civ.creatorPaperValid(old), true, 'an already-earning old channel is deemed licensed');
  eco.settleHouseholdMonth(old);
  assert.ok(old.creatorChannel.paper?.sau, 'the deemed licence is stamped so it can expire');
  assert.ok(!journalHas(old, 'did not land this month'), 'and its pay was not withheld');
}

/* 5. The sponsor contract: signs on the first paid month, pauses
      count, a paid month forgives, three paused months breach
      with a clawback charged once, a clean term renews, and
      changing niche mid-contract breaches on the spot. */
{
  const S = life('egy', 2026);
  channel(S, { monthlyIncomeLocal: 4000 });
  cls.registerCreatorPaper(S); /* tax registration in force */
  eco.settleHouseholdMonth(S);
  const contract = civ.sponsorContractOf(S);
  assert.ok(contract, 'first paid month signs a contract');
  assert.equal(contract.rateLocal, 4000);
  assert.equal(contract.endsMonthIndex - contract.startedMonthIndex, 6, 'six-month term (modelled)');
  eco.settleHouseholdMonth(S); /* same month again */
  assert.equal(civ.sponsorContractOf(S).pausedMonths, 0, 'a repeated settlement does not tick twice');

  S.reputation = 20; /* scandal: pause 1, income zeroed by the pause */
  S.month++; eco.settleHouseholdMonth(S);
  assert.equal(civ.sponsorContractOf(S).pausedMonths, 1);
  S.reputation = 60; /* recovery: posting restarts the rate, paid month forgives */
  S.month++; cls.growCreatorOrExpertChannel(S);
  eco.settleHouseholdMonth(S);
  assert.equal(civ.sponsorContractOf(S).pausedMonths, 0, 'a paid month forgives the pause count');

  S.reputation = 20;
  for (let i = 0; i < 2; i++) { S.month++; eco.settleHouseholdMonth(S); }
  assert.equal(civ.sponsorContractOf(S).pausedMonths, 2, 'two paused months: still a contract');
  const cashBeforeBreach = S.money.cash;
  S.month++; eco.settleHouseholdMonth(S);
  assert.equal(civ.sponsorContractOf(S), null, 'the third paused month ends it');
  assert.ok(journalHas(S, 'ended the Tech, Career & Finance Breakdown Channel contract after three paused months and clawed back'),
    'breach is journalled with its reason');
  assert.ok(S.money.cash < cashBeforeBreach, 'the clawback actually left the wallet');

  /* Renewal: a clean term rolls into a new one at the current rate. */
  const R = life('egy', 2026);
  channel(R, { monthlyIncomeLocal: 3000 });
  cls.registerCreatorPaper(R);
  for (let i = 0; i < 8; i++) { R.creatorChannel.lastPostMonthIndex = R.year * 12 + R.month; eco.settleHouseholdMonth(R); R.month++; if (R.month > 12) { R.month = 1; R.year++; } }
  assert.ok(journalHas(R, 'renewed the Tech, Career & Finance Breakdown Channel contract for six months'),
    'a clean term renews instead of silently expiring');

  /* Niche change mid-contract: breach and clawback on the post. */
  const N = life('egy', 2026);
  channel(N, { monthlyIncomeLocal: 4000 });
  cls.registerCreatorPaper(N);
  eco.settleHouseholdMonth(N);
  assert.ok(civ.sponsorContractOf(N));
  N.month++;
  const cash0 = N.money.cash;
  const r = cls.growCreatorOrExpertChannel(N, 'lifestyle_food');
  assert.equal(r.ok, true, r.msg);
  assert.match(r.msg, /sponsor contract ended with the old subject; .* was clawed back \(modelled\)\./);
  assert.equal(civ.sponsorContractOf(N), null);
  assert.ok(N.money.cash < cash0, 'the clawback was charged, not just narrated');
}

/* 6. Fame decay interactions: a famous fall is larger, a famous
      name cools slower, stale fame does not help a council run,
      and the audience itself is never deleted by a scandal. */
{
  const famous = life(); famous.reputation = 80;
  channel(famous, { followers: 500000 });
  assert.equal(civ.adjustReputation(famous, -12), -18, '100,000+ followers: a loss lands half again');
  const known = life(); known.reputation = 80;
  channel(known, { followers: 50000 });
  assert.equal(civ.adjustReputation(known, -12), -15, '25,000+ followers: a quarter again');
  const nobody = life(); nobody.reputation = 80;
  assert.equal(civ.adjustReputation(nobody, -12), -12, 'a nobody loses exactly the loss');
  const gain = life(); gain.reputation = 60;
  channel(gain, { followers: 500000 });
  assert.equal(civ.adjustReputation(gain, 4), 4, 'fame does not amplify gains');

  const cool = life(); cool.reputation = 100;
  channel(cool, { followers: 500000 });
  civ.tickReputationMonthly(cool);
  for (let m = 0; m < 12; m++) { cool.month++; if (cool.month > 12) { cool.month = 1; cool.year++; } civ.tickReputationMonthly(cool); }
  assert.ok(cool.reputation > 80, `a famous name cools slower than an ordinary one (100 -> ${cool.reputation}, ordinary 80)`);

  const stale = life('egy', 2028);
  channel(stale, { followers: 1000000, lastPostMonthIndex: 2023 * 12 + 6 });
  const fresh = life('egy', 2028);
  channel(fresh, { followers: 1000000 });
  assert.ok(civ.campaignWinChance(stale) < civ.campaignWinChance(fresh),
    'five silent years are not fresh fame at the ballot box');
  const unstamped = life('egy', 2028);
  channel(unstamped, { followers: 1000000, lastPostMonthIndex: null });
  assert.equal(civ.campaignWinChance(unstamped), civ.campaignWinChance(fresh),
    'an unstamped old record is not proof of silence');
}

/* 7. Screens carry the owner's words and figures: absentee row,
      licence button with its fee and lock, contract status. */
{
  const expat = life('uae', 2028); expat.legal.citizenships = ['egy'];
  const lifeHtml = views.renderLifeTabHtml(expat, {});
  assert.match(lifeHtml, /Absentee ballot for Egypt/);
  assert.match(lifeHtml, /data-action="cast-absentee-vote"/);
  const sau = life('sau', 2026); channel(sau, { followers: 100000 });
  const workHtml = views.renderWorkTabHtml(sau, { workSub: 'gigs' });
  assert.match(workHtml, /data-action="register-creator-paper"/);
  assert.match(workHtml, /advertising licence for paid posts/);
  assert.match(workHtml, /Sponsors withhold payment until your/);
}

console.log('weak22-d: absentee voting where law allows with honest locks, creator licence/tax by country and era, withheld pay for missing paper, student visa and a cell, sponsor contract pause/breach/renewal, fame amplifies falls and stale fame fades, quote=charge throughout');
