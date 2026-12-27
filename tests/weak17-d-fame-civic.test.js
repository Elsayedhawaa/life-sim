/* Weak17-D: fame / reputation / civic-politics.
   Audit found no voting or politics system at all, and reputation
   as a one-way farm: +1 global standing for every gig month
   (measured 55 -> 79 over 24 months), no decay, no scandal price,
   a 0%-charity will paying +2, the 100,000-follower +5 repeatable
   per crossing, sponsors paying a convicted creator in full, and
   posting from a prison cell. These pins hold the fixes: one
   owner (civicLife), modelled labels, quote = charge, old-save
   safe, reputation never a gate. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const civ = await import('../src/systems/civicLife.js');
const eco = await import('../src/systems/economyEngine.js');
const views = await import('../src/ui/views.js');
const { V1_PARTTIME_JOBS } = await import('../src/data/megaCareerEduMedical.js');

function life(country = 'egy', year = 2026, age = 30) {
  const S = createNewLifeState({ country, seed: 7 });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age; S.money.cash = 10000000;
  S.player.vitals.smarts = 90; S.player.vitals.looks = 80;
  if (S.skills) S.skills.creativity = 80;
  return S;
}
const journalHas = (S, text) => (S.journal || []).some(j => String(j.text || j).includes(text));

/* 1. Showing up to a gig is not fame. 24 months of one gig used to
      take global reputation 55 -> 79; now only a noticed complaint
      moves it, and it can only fall. */
{
  const S = life();
  const idx = V1_PARTTIME_JOBS.findIndex(j => j.id === 'tutor');
  for (let m = 0; m < 24; m++) {
    S.month = m % 12 + 1; S.year = 2026 + Math.floor(m / 12);
    assert.equal(cls.takeSideOrStudentGig(S, 'parttime', idx).ok, true);
  }
  assert.ok(S.reputation <= 55,
    `24 gig months do not farm global reputation (55 -> ${S.reputation}, was 79)`);
  assert.ok(S.career.gigs.byId['parttime:tutor'].reputation > 50,
    'the gig client reputation still records the work itself');
}

/* 2. Standing fades toward ordinary, once per month, and a low
      name slowly recovers. An old save starts the clock now. */
{
  const S = life();
  S.reputation = 100;
  assert.equal(civ.tickReputationMonthly(S), 0, 'no retroactive decay on an unstamped old save');
  for (let m = 0; m < 12; m++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    civ.tickReputationMonthly(S);
  }
  assert.equal(S.reputation, 80, 'a year of doing nothing cools 100 to 80 (modelled)');
  const again = S.reputation;
  civ.tickReputationMonthly(S);
  assert.equal(S.reputation, again, 'the same month settled twice does not decay twice');
  const low = life(); low.reputation = 30;
  civ.tickReputationMonthly(low);
  low.month++;
  civ.tickReputationMonthly(low);
  assert.equal(low.reputation, 31, 'a scandal fades one point a month back toward ordinary');
  const high = life(); high.reputation = 90;
  assert.equal(civ.adjustReputation(high, 6), 2, 'gains shrink as the name grows');
  assert.equal(civ.adjustReputation(high, -12), -12, 'losses land in full');
}

/* 3. Gig client reputation forgets, both ways, after six months
      away; an unstamped old record does not decay. */
{
  const S = life('egy', 2026);
  const idx = V1_PARTTIME_JOBS.findIndex(j => j.id === 'tutor');
  S.career.gigs = { byId: { 'parttime:tutor': { months: 14, reputation: 80, complaints: 0, lastWorkedMonthIndex: S.year * 12 + S.month - 18 } }, warnings: 0 };
  assert.equal(cls.evaluateGig(S, 'parttime', idx).reputation, 68,
    'a year away from the gig cools its client reputation toward 50');
  S.career.gigs.byId['parttime:tutor'] = { months: 6, reputation: 30, complaints: 4, lastWorkedMonthIndex: S.year * 12 + S.month - 18 };
  const ev = cls.evaluateGig(S, 'parttime', idx);
  assert.equal(ev.reputation, 42, 'clients also forget complaints');
  assert.equal(ev.available, true, 'the complaint lock lifts after time away');
  S.career.gigs.byId['parttime:tutor'] = { months: 6, reputation: 30, complaints: 4 };
  assert.equal(cls.evaluateGig(S, 'parttime', idx).reputation, 30,
    'an old record with no stamp keeps its figure');
}

/* 4. Scandal bites: sponsors pause below 35 at the target, at the
      bank and at the settlement; the audience itself stays. */
{
  const S = life();
  S.reputation = 30;
  S.creatorChannel = { niche: 'Tech, Career & Finance Breakdown Channel', nicheId: 'tech_finance', followers: 200000, monthlyIncomeLocal: 5000, posts: 40, lastPostMonthIndex: S.year * 12 + S.month - 1 };
  assert.equal(eco.creatorIncomeTargetLocal(S), 0, 'endorsement target is zero under a scandal');
  assert.equal(eco.creatorIncomeCountedLocal(S), 0, 'a bank counts no paused sponsorship');
  eco.settleHouseholdMonth(S);
  assert.equal(S.creatorChannel.monthlyIncomeLocal, 0, 'the settlement pays no paused sponsorship');
  assert.equal(S.creatorChannel.followers, 200000, 'the audience is not deleted by a scandal');
  assert.ok(journalHas(S, 'Sponsors paused your Tech, Career & Finance Breakdown Channel while your reputation is below 35.'),
    'the pause is journalled with its reason');
  const post = cls.growCreatorOrExpertChannel(S, 'tech_finance');
  assert.equal(post.ok, true, post.msg);
  assert.match(post.msg, /Sponsors are paused while your reputation is below 35; they return when your name recovers\./);
  assert.equal(S.creatorChannel.monthlyIncomeLocal, 0, 'posting does not restart paused sponsorship at 80%');
}

/* 5. Fame is once, and a cell is not a studio. */
{
  const S = life();
  S.creatorChannel = { niche: 'x', nicheId: 'tech_finance', followers: 99950, monthlyIncomeLocal: 0, posts: 30, lastPostMonthIndex: S.year * 12 + S.month - 1 };
  const rep0 = S.reputation;
  assert.equal(cls.growCreatorOrExpertChannel(S, 'tech_finance').ok, true);
  assert.equal(S.reputation, rep0 + 5, 'first crossing of 100,000 lifts the name');
  S.creatorChannel.followers = 99950; S.month++;
  assert.equal(cls.growCreatorOrExpertChannel(S, 'tech_finance').ok, true);
  assert.equal(S.reputation, rep0 + 5, 'dropping and regrowing across the line pays nothing again');
  const old = life();
  old.creatorChannel = { niche: 'x', nicheId: 'tech_finance', followers: 150000, monthlyIncomeLocal: 0, posts: 60, lastPostMonthIndex: old.year * 12 + old.month - 1 };
  const oldRep = old.reputation;
  assert.equal(cls.growCreatorOrExpertChannel(old, 'lifestyle_food').ok, true,
    'the niche change drops the old audience under the line');
  assert.equal(old.reputation, oldRep, 'an old save already famous gets no retroactive grant');
  const jail = life();
  jail.legal.jail = { monthsLeft: 3, charge: 'theft' };
  assert.equal(cls.creatorPostBlock(jail, 'tech_finance'), 'Not available while you are inside.');
  assert.equal(cls.growCreatorOrExpertChannel(jail).msg, 'Not available while you are inside.');
  assert.equal(cls.creatorPostBlock(life(), 'medical_edu'),
    'Health videos need a health degree (medicine, dentistry, pharmacy or nursing). Sponsors and viewers will not take medical advice from an unqualified channel, and neither will the platform for long.',
    'the button lock and the press refusal are the same sentence');
}

/* 6. A will pays standing for the bequest, not the paperwork. */
{
  const S = life();
  cls.setEstateWillPlan(S, 0);
  assert.equal(S.reputation, 55, 'a will naming 0% to charity lifts no name');
  cls.setEstateWillPlan(S, 10);
  assert.equal(S.reputation, 61, 'naming 10% to charity still earns the award after a 0% will');
  cls.setEstateWillPlan(S, 20);
  assert.equal(S.reputation, 61, 'the award is once only');
}

/* 7. Voting: era, country, citizenship, one vote. */
{
  const usa = life('usa', 2024);
  assert.equal(cls.voteBlock(usa), '', 'a 30-year-old citizen votes in an election year');
  const r = cls.castVote(usa, 'health');
  assert.equal(r.msg, 'Vote cast in the 2024 election. One person, one vote; the next election here is 2028.');
  assert.equal(cls.voteBlock(usa), 'You already voted in the 2024 election. One person, one vote.');
  assert.equal(cls.castVote(usa, 'health').ok, false, 'a second press casts no second vote');
  assert.equal(usa.civic.votes.length, 1);
  assert.equal(cls.voteBlock(life('usa', 2025)),
    'No national election here in 2025. The next one is 2028.');
  assert.equal(cls.voteBlock(life('sau', 2024)),
    'Saudi Arabia holds no general national election you can vote in.');
  assert.equal(cls.voteBlock(life('uae', 2024)),
    'the United Arab Emirates holds no general national election you can vote in.');
  const expat = life('usa', 2024);
  expat.legal.citizenships = ['egy'];
  assert.equal(cls.voteBlock(expat),
    'National elections in the United States are for its citizens. Living here on a permit is not a vote, and no absentee ballot for home is offered.');
  assert.equal(cls.voteBlock(life('usa', 1970, 19)),
    'Voting here starts at 21 in 1970. You are 19.');
  assert.equal(cls.voteBlock(life('usa', 1972, 19)), '', 'the voting age fell to 18 in 1971');
  assert.equal(cls.voteBlock(life('jpn', 2012, 19)),
    'Voting here starts at 20 in 2012. You are 19.');
  const swiss = life('che', 1968);
  swiss.player.gender = 'f';
  assert.equal(cls.voteBlock(swiss),
    'Women cannot vote in federal elections here yet. That changes in 1971.');
  const jail = life('usa', 2024);
  jail.legal.jail = { monthsLeft: 2, charge: 'theft' };
  assert.equal(cls.voteBlock(jail), 'Not available while you are inside.');
  /* Reputation never gates the vote (w494). */
  const low = life('usa', 2024); low.reputation = 0;
  assert.equal(cls.castVote(low, 'economy').ok, true, 'a ruined name still votes');
}

/* 8. Campaign: quote = charge, one run per election, odds capped,
      eligibility by citizenship / age / elected seats existing. */
{
  const S = life('egy', 2024);
  const q = cls.campaignQuote(S);
  assert.equal(q.ok, true, q.lock);
  assert.ok(q.winChance >= 0.05 && q.winChance <= 0.65, 'odds are capped both ways');
  const cash0 = S.money.cash;
  const r = cls.runLocalCampaign(S);
  assert.equal(r.ok, true, r.msg);
  assert.equal(cash0 - S.money.cash, q.costLocal, 'the campaign charged exactly the quoted cost');
  assert.match(r.msg, /as quoted/);
  assert.equal(cls.runLocalCampaign(S).msg,
    'You already stood in the 2024 election. The next chance is 2028.');
  assert.equal(cls.campaignQuote(life('sau', 2024)).lock,
    'Saudi Arabia has no elected local council to stand for. Seats there are appointed, not won.');
  assert.equal(cls.campaignQuote(life('egy', 2024, 19)).lock,
    'Standing for council starts at 21 here. You are 19.');
  const expat = life('gbr', 2025);
  expat.legal.citizenships = ['egy'];
  assert.equal(cls.campaignQuote(expat).lock,
    'Standing for council in the United Kingdom is for its citizens. A permit to live here is not a candidacy.');
  const broke = life('egy', 2024); broke.money.cash = 1;
  assert.match(cls.campaignQuote(broke).lock, /^A local campaign costs .* here\. Your cash does not cover it\.$/);
  const famous = life('egy', 2024);
  famous.reputation = 100; famous.skills.charisma = 100;
  famous.creatorChannel.followers = 5000000;
  famous.hobbySkills = { volunteering: { level: 100, sessions: 60 } };
  assert.ok(cls.campaignQuote(famous).winChance <= 0.65,
    'fame, name and volunteering together still cannot buy a certainty');
}

/* 9. The seat pays in its own country's money until the term ends,
      and a conviction takes it. */
{
  const S = life('egy', 2024);
  S.civic.office = { country: 'egy', city: S.city, sinceYear: 2024, sinceMonth: 6, allowanceLocal: 1263, termEndsMonthIndex: 2028 * 12 + 6 };
  assert.equal(civ.officeAllowanceDue(S).amount, 1263, 'the allowance is due at home');
  const abroad = life('usa', 2024);
  abroad.civic.office = { ...S.civic.office };
  assert.equal(civ.officeAllowanceDue(abroad).amount, 0,
    'an Egyptian council allowance is never relabelled as dollars');
  const ended = life('egy', 2029);
  ended.civic.office = { ...S.civic.office };
  const due = civ.officeAllowanceDue(ended);
  assert.equal(due.ended, true, 'the term ends');
  assert.equal(ended.civic.office, null, 'and the seat is cleared');
  const lost = civ.loseOfficeToScandal(S);
  assert.equal(lost.country, 'egy');
  assert.equal(S.civic.office, null, 'a conviction clears the seat');
}

/* 10. Old saves: malformed civic / creator / reputation records are
       sanitised, never rendered as NaN, never invented. */
{
  const S = life();
  S.civic = 'junk'; S.reputation = 'famous';
  S.creatorChannel = { niche: null, followers: 'many', monthlyIncomeLocal: NaN };
  ensureExtendedState(S);
  assert.deepEqual(S.civic, { votes: [], campaigns: [], office: null });
  assert.equal(S.reputation, 55);
  assert.equal(S.creatorChannel.followers, 0);
  assert.equal(S.creatorChannel.monthlyIncomeLocal, 0);
  const str = life();
  str.creatorChannel = 'tech'; str.reputation = 20;
  ensureExtendedState(str);
  assert.deepEqual(str.creatorChannel, { niche: null, followers: 0, monthlyIncomeLocal: 0 },
    'a string creator record is no channel, not a settlement crash');
}

/* 11. The Life tab shows the civic card with the owner's locks and
       quote, and the creator buttons carry their lock reasons. */
{
  const S = life('sau', 2024);
  const html = views.renderLifeTabHtml(S, {});
  assert.match(html, /Voting &amp; community/);
  assert.match(html, /Saudi Arabia holds no general national election you can vote in\./);
  assert.match(html, /Stand for local council/);
  assert.match(html, /data-action="cast-vote"/);
  assert.match(html, /data-action="run-campaign"/);
  const jail = life('egy', 2026);
  jail.legal.jail = { monthsLeft: 3, charge: 'theft' };
  const work = views.renderWorkTabHtml(jail, { workSub: 'gigs' });
  assert.match(work, /Not available while you are inside\./,
    'creator buttons in a cell carry the lock on their face');
}

console.log('weak17-d: reputation decays and scandal bites, gig standing forgets, fame is once, sponsors pause, voting and council follow era/country/citizenship with quote=charge, old saves sanitised');
