/* Weak25-C: politics beyond the local council.
   Audit: the ladder stopped at one part-time council seat — no
   mayor, regional or national office, no resignation, no term
   limit, no pension, and a seat survived moving abroad forever
   (pay paused, office kept, payable again on return). These pins
   hold the modelled ladder: eligibility by citizenship, residence,
   age, era and prior service; quote = charge at every level;
   salary and pension; scandal, resignation, term limits; and the
   honest sau/uae no-election lock at every level. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const civ = await import('../src/systems/civicLife.js');
const eco = await import('../src/systems/economyEngine.js');
const views = await import('../src/ui/views.js');

function life(country = 'egy', year = 2024, age = 45, seed = 7) {
  const S = createNewLifeState({ country, seed });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age; S.money.cash = 100000000;
  return S;
}
const councilWin = S => S.civic.campaigns.push(
  { country: S.country, year: 2020, month: 6, costLocal: 1, won: true });
const journalHas = (S, text) => (S.journal || []).some(j => String(j.text || j).includes(text));

/* 1. The ladder exists, priced and paid by level, modelled. */
{
  const S = life(); councilWin(S);
  const council = cls.campaignQuote(S, 'council');
  const mayor = cls.campaignQuote(S, 'mayor');
  const regional = cls.campaignQuote(S, 'regional');
  const national = cls.campaignQuote(S, 'national');
  assert.equal(council.ok, true, council.lock);
  assert.equal(mayor.ok, true, mayor.lock);
  assert.equal(regional.ok, true, regional.lock);
  assert.equal(national.ok, true, national.lock);
  assert.ok(council.costLocal < mayor.costLocal
    && mayor.costLocal < regional.costLocal
    && regional.costLocal < national.costLocal,
    'a bigger electorate costs more to campaign in');
  assert.ok(council.allowanceLocal < mayor.allowanceLocal
    && mayor.allowanceLocal < regional.allowanceLocal
    && regional.allowanceLocal < national.allowanceLocal,
    'full-time office pays more than the part-time council seat');
  assert.equal(mayor.termYears, 4);
  assert.equal(mayor.maxTerms, 2, 'the mayoralty is term-limited');
  assert.equal(national.maxTerms, null, 'a parliament seat must be re-won, not capped');
  assert.ok(national.winChance < council.winChance,
    'a national electorate is harder to win than a council ward');
  assert.ok(national.winChance >= 0.03 && national.winChance <= 0.65,
    'odds stay capped both ways at the top');
}

/* 2. Eligibility: prior service, age, citizenship and residence,
      era — each lock a whole sentence. */
{
  assert.equal(cls.campaignQuote(life(), 'mayor').lock,
    'Standing for the mayoralty here asks a record of elected service first (modelled): win a seat on the local council before this.');
  assert.equal(cls.campaignQuote(life(), 'national').lock,
    'Standing for a seat in the national parliament here asks a record of elected service first (modelled): win a seat on the local council or the mayoralty or a seat in the regional assembly before this.');
  const young = life('egy', 2024, 24); councilWin(young);
  assert.equal(cls.campaignQuote(young, 'national').lock,
    'Standing for a seat in the national parliament starts at 25 here (modelled). You are 24.');
  const expat = life('gbr', 2025, 45);
  expat.legal.citizenships = ['egy'];
  assert.equal(cls.campaignQuote(expat, 'national').lock,
    'Standing for a seat in the national parliament in the United Kingdom is for its citizens who live there. A permit to live here is not a candidacy, and there is no absentee candidacy (modelled).');
  const swiss = life('che', 1968, 45);
  swiss.player.gender = 'f'; councilWin(swiss);
  assert.equal(cls.campaignQuote(swiss, 'mayor').lock,
    'Women cannot stand in federal-era elections here yet. That changes in 1971.' /* main copy, exact */);
  const broke = life(); councilWin(broke); broke.money.cash = 1;
  assert.match(cls.campaignQuote(broke, 'national').lock,
    /^A campaign for a seat in the national parliament costs .* here \(modelled\)\. Your cash does not cover it\.$/);
}

/* 3. Saudi Arabia and the UAE: no elected office at any level,
      said honestly, never a dead button. */
{
  for (const level of ['mayor', 'regional', 'national']) {
    assert.equal(cls.campaignQuote(life('sau'), level).lock,
      `Saudi Arabia has no elected ${cls.officeLevelOf(level).label} to stand for (modelled). Seats there are appointed, not won.`);
    assert.equal(cls.campaignQuote(life('uae'), level).lock,
      `the United Arab Emirates has no elected ${cls.officeLevelOf(level).label} to stand for (modelled). Seats there are appointed, not won.`);
    assert.equal(cls.runCampaign(life('sau'), level).ok, false,
      'the press refuses what the button locks');
  }
}

/* 4. Quote = charge at the top, one candidacy per election, and
      winning full-time office ends the day job. */
{
  let winner = null;
  for (let seed = 1; seed < 200 && !winner; seed++) {
    const S = life('egy', 2024, 45, seed); councilWin(S);
    S.reputation = 100; S.skills.charisma = 100;
    S.hobbySkills = { volunteering: { level: 100, sessions: 60 } };
    S.career.employed = true; S.career.job = { title: 'Clerk', performance: 70 };
    const q = cls.campaignQuote(S, 'national');
    const cash0 = S.money.cash;
    const r = cls.runCampaign(S, 'national');
    assert.equal(r.ok, true, r.msg);
    assert.equal(cash0 - S.money.cash, q.costLocal,
      'the national campaign charged exactly the quoted cost');
    assert.match(r.msg, /as quoted/);
    assert.equal(cls.runCampaign(S, 'mayor').msg,
      'You already stood in the 2024 election. The next chance is 2028.',
      'one election is one candidacy, whichever level');
    if (S.civic.office?.level === 'national') winner = { S, q, r };
  }
  assert.ok(winner, 'a strong candidate can win a national seat');
  const { S, q } = winner;
  assert.equal(S.civic.office.allowanceLocal, q.allowanceLocal,
    'the seat pays the quoted salary');
  assert.equal(S.civic.office.termEndsMonthIndex, 2028 * 12 + 6,
    'the term runs four years from the win');
  assert.equal(S.career.employed, false, 'full-time office ends the day job');
  assert.ok(journalHas(S, 'It is full-time work, so the day job ended with the win.'),
    'the journal says why the job ended');
  assert.equal(civ.officeAllowanceDue(S).amount, q.allowanceLocal,
    'the settlement pays the national salary at home');
}

/* 5. Holding one seat blocks another level; the mayoral term
      limit bites after two wins. */
{
  const S = life(); councilWin(S);
  S.civic.office = { country: 'egy', city: S.city, level: 'mayor',
    sinceYear: 2024, sinceMonth: 6, sinceMonthIndex: 2024 * 12 + 6,
    allowanceLocal: 12630, termEndsMonthIndex: 2028 * 12 + 6 };
  assert.equal(cls.campaignQuote(S, 'national').lock,
    'You already hold the mayoralty here until the term ends. Resign it or finish the term before standing for a seat in the national parliament (modelled).');
  const termed = life(); councilWin(termed);
  termed.civic.campaigns.push(
    { country: 'egy', year: 2016, month: 6, level: 'mayor', costLocal: 1, won: true },
    { country: 'egy', year: 2020, month: 6, level: 'mayor', costLocal: 1, won: true });
  assert.equal(cls.campaignQuote(termed, 'mayor').lock,
    'You have already won 2 terms as mayor here, the modelled term limit. The seat passes to someone else.');
  assert.equal(cls.campaignQuote(termed, 'regional').ok, true,
    'the term limit ends the mayoralty, not the political life');
}

/* 6. Resignation: a record, and a pension only after two years
      at mayor level or above. */
{
  const S = life();
  S.civic.office = { country: 'egy', city: S.city, level: 'national',
    sinceYear: 2021, sinceMonth: 6, sinceMonthIndex: 2021 * 12 + 6,
    allowanceLocal: 25260, termEndsMonthIndex: 2025 * 12 + 6 };
  const r = cls.resignOffice(S);
  assert.equal(r.msg,
    'You resigned a seat in the national parliament after 36 months. A former-office pension of 2,526 EGP a month follows while you live there (modelled).');
  assert.equal(S.civic.office, null, 'the seat is left');
  assert.equal(civ.officePensionDue(S), 2526, 'the pension is due at home');
  const abroad = life('usa');
  abroad.civic.pension = { ...S.civic.pension };
  assert.equal(civ.officePensionDue(abroad), 0,
    'an Egyptian pension is never relabelled as dollars');
  assert.equal(cls.resignOffice(S).msg, 'You hold no elected office to resign.');
  const early = life();
  early.civic.office = { country: 'egy', city: early.city, level: 'mayor',
    sinceYear: 2024, sinceMonth: 1, sinceMonthIndex: 2024 * 12 + 1,
    allowanceLocal: 12630, termEndsMonthIndex: 2028 * 12 + 1 };
  assert.equal(cls.resignOffice(early).msg,
    'You resigned the mayoralty after 5 months.');
  assert.equal(civ.officePensionDue(early), 0,
    'five months in office earns no pension');
  const councillor = life();
  councillor.civic.office = { country: 'egy', city: councillor.city,
    sinceYear: 2020, sinceMonth: 6, allowanceLocal: 632,
    termEndsMonthIndex: 2028 * 12 + 6 };
  cls.resignOffice(councillor);
  assert.equal(civ.officePensionDue(councillor), 0,
    'part-time council service earns no pension');
}

/* 7. Term end pays the pension through the settlement; moving
      abroad vacates the seat instead of keeping it forever. */
{
  const S = life('egy', 2028, 49);
  S.month = 7;
  S.civic.office = { country: 'egy', city: S.city, level: 'mayor',
    sinceYear: 2024, sinceMonth: 6, sinceMonthIndex: 2024 * 12 + 6,
    allowanceLocal: 12630, termEndsMonthIndex: 2028 * 12 + 6 };
  const due = civ.officeAllowanceDue(S);
  assert.equal(due.ended, true, 'the term ends');
  assert.equal(due.reason, 'term');
  assert.equal(due.pensionLocal, 1263, 'a completed mayoral term earns the pension');
  assert.equal(civ.officePensionDue(S), 1263);
  const moved = life('usa', 2026, 47);
  moved.civic.office = { country: 'egy', city: 'Cairo', level: 'national',
    sinceYear: 2024, sinceMonth: 6, sinceMonthIndex: 2024 * 12 + 6,
    allowanceLocal: 25260, termEndsMonthIndex: 2028 * 12 + 6 };
  const vacated = civ.officeAllowanceDue(moved);
  assert.equal(vacated.ended, true, 'moving abroad vacates the seat');
  assert.equal(vacated.reason, 'moved');
  assert.equal(moved.civic.office, null, 'no seat is kept from abroad');
  eco.settleHouseholdMonth(S);
  assert.ok(journalHas(S, 'Former-office pension') === false,
    'the pension is a settlement line, not a journal boast');
}

/* 8. Scandal: conviction takes the seat and forfeits the pension. */
{
  const S = life();
  S.civic.office = { country: 'egy', city: S.city, level: 'regional',
    sinceYear: 2024, sinceMonth: 6, sinceMonthIndex: 2024 * 12 + 6,
    allowanceLocal: 15788, termEndsMonthIndex: 2028 * 12 + 6 };
  S.civic.pension = { country: 'egy', level: 'mayor', amountLocal: 1263 };
  const lost = civ.loseOfficeToScandal(S);
  assert.equal(lost.level, 'regional');
  assert.equal(lost.pensionForfeitedLocal, 1263,
    'the pension is forfeited with the conviction');
  assert.equal(S.civic.office, null);
  assert.equal(S.civic.pension, null);
  assert.equal(civ.officePensionDue(S), 0);
}

/* 9. Old saves: a level-less office is a council seat, a malformed
      pension is cleared, and the card shows the whole ladder. */
{
  const S = life('sau');
  S.civic.pension = 'junk';
  ensureExtendedState(S);
  assert.equal(S.civic.pension, null, 'a malformed pension is never paid');
  const html = views.renderLifeTabHtml(S, {});
  assert.match(html, /Stand for local council/);
  assert.match(html, /Stand for the mayoralty/);
  assert.match(html, /Stand for a seat in the regional assembly/);
  assert.match(html, /Stand for a seat in the national parliament/);
  assert.match(html, /Saudi Arabia has no elected national parliament to stand for \(modelled\)\. Seats there are appointed, not won\./);
  const seated = life();
  seated.civic.office = { country: 'egy', city: seated.city, level: 'mayor',
    sinceYear: 2024, sinceMonth: 6, allowanceLocal: 12630,
    termEndsMonthIndex: 2028 * 12 + 6 };
  const seatedHtml = views.renderLifeTabHtml(seated, {});
  assert.match(seatedHtml, /You hold the mayoralty in Egypt/);
  assert.match(seatedHtml, /data-action="resign-office"/);
}

console.log('weak25-c: the politics ladder climbs council to national with service, age, citizenship, era and sau/uae locks, quote=charge, salary, pension, resignation, term limit and scandal forfeiture');
