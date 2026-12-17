// Slice C: salary withheld record, visa deadlock, Graduate Route era gate,
// business hours/closed/stake, enterprise launch quote=charge=reserve.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { canLegallyWorkInCurrentCountry } = await import('../src/systems/careerEducationEngine.js');
const { postStudyRouteFor } = await import('../src/systems/visaMigrationEngine.js');
const { renderWorldTabHtml, renderWorkTabHtml } = await import('../src/ui/views.js');
const { createBusiness, findVentureRow, evaluateBusinessLaunch } = await import('../src/systems/businessEngine.js');
const { buildRelocationBusinessChoices } = await import('../src/systems/businessLegacy.js');
const { playerFamilyStakes, familyStakeBookValue, getBusinesses } = await import('../src/core/businessRecord.js');
const { renderBusinessesScreen } = await import('../src/ui/businessScreens.js');
const { recordJobEnd } = await import('../src/systems/deedRecords.js');

function adult(seed = 21, country = 'egy') {
  const S = createNewLifeState({ seed, country, birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 36; S.money.cash = 5000000;
  return S;
}

// 1. Withheld only with employer record; cleared on job end.
{
  const S = adult();
  S.career.employed = true;
  S.career.job = { employer: 'Nile Bank', title: 'Analyst', track: 'finance', level: 2, monthlyGross: 30000, performance: 80, monthsInRole: 12, workMode: 'normal' };
  S.money.salaryWithheld = { employer: 'Nile Bank', country: 'egy', sinceYear: 2026, sinceMonth: 2, monthlyGross: 30000, currency: 'egy' };
  S.legal.citizenships = ['gbr'];
  let page = renderWorkTabHtml(S, {});
  assert.match(page, /Nile Bank cannot legally pay you/);
  recordJobEnd(S, 'resigned');
  assert.equal(S.money.salaryWithheld, undefined);
  S.career.employed = false; S.career.job = null;
  page = renderWorkTabHtml(S, {});
  assert.ok(!page.includes('Salary Withheld'), 'no withheld card without employer');
  // Home as citizen: record for another country never renders.
  S.career.employed = true;
  S.career.job = { employer: 'Nile Bank', title: 'Analyst', track: 'finance', level: 2, monthlyGross: 30000, performance: 80, monthsInRole: 12, workMode: 'normal' };
  S.money.salaryWithheld = { employer: 'Nile Bank', country: 'gbr', sinceYear: 2026, sinceMonth: 2, monthlyGross: 30000, currency: 'gbr' };
  S.legal.citizenships = ['egy'];
  page = renderWorkTabHtml(S, {});
  assert.ok(!page.includes('Salary Withheld'), 'no withheld card home as citizen');
}

// 2. Grace period: sponsor search allowed; Passport options with dates.
{
  const S = adult(22, 'gbr');
  S.homeCountry = 'egy';
  S.legal.citizenships = ['egy'];
  S.legal.residency = { kind: 'grace_period', permitName: 'Sponsor Lost (60-Day Grace)', graceMonthsLeft: 2, yearsInCountryLegally: 3 };
  const auth = canLegallyWorkInCurrentCountry(S);
  assert.equal(auth.allowed, true);
  assert.equal(auth.sponsorSearch, true);
  const page = renderWorldTabHtml(S, {});
  assert.match(page, /Your options now, with dates/);
  assert.match(page, /Find a new sponsor job by May 2026/);
  assert.match(page, /Leave by May 2026/);
  assert.match(page, /Move back home to Egypt/);
}

// 3. Graduate Route is 2021+ law, never 2019.
{
  assert.equal(postStudyRouteFor('gbr', 2019, 'bachelor'), null);
  assert.equal(postStudyRouteFor('gbr', 2019, 'phd').name, 'Doctorate Extension Scheme');
  assert.equal(postStudyRouteFor('gbr', 2010, 'bachelor').name, 'Tier 1 Post-Study Work');
  const r = postStudyRouteFor('gbr', 2024, 'bachelor');
  assert.equal(r.name, '2-Year Graduate Route (PSW)');
  assert.equal(r.months, 24);
  assert.equal(postStudyRouteFor('gbr', 2024, 'phd').months, 36);
}

// 4. Hours gate refuses every self-run launch path, no charge left behind.
{
  const S = adult();
  S.career.employed = true;
  S.career.job = { employer: 'Nile Bank', title: 'Analyst', track: 'finance', level: 2, monthlyGross: 30000, performance: 80, monthsInRole: 12, workMode: 'normal', weeklyHours: 48 };
  const cashBefore = S.money.cash;
  const bizBefore = (S.career.businesses || []).length;
  const r = createBusiness(S, 'enterprise_food', '', { mode: 'full_time' }); // no runBy: legacy path
  assert.equal(r.ok, false, r.msg);
  assert.match(r.msg, /leaving your job|not enough to run this yourself/);
  assert.equal(S.money.cash, cashBefore);
  assert.equal((S.career.businesses || []).length, bizBefore);
}

// 5. Closed stays closed: relocation choices and stale mirror.
{
  const S = adult();
  const dead = { id: 'biz_dead', name: 'Closed Café', typeId: 'cafe', dead: true, monthlyRev: 1000, monthlyCost: 500, country: 'egy' };
  const live = { id: 'biz_live', name: 'Open Shop', typeId: 'retail', monthlyRev: 2000, monthlyCost: 900, country: 'egy', staff: [] };
  S.career.businesses = [dead, live];
  const choices = buildRelocationBusinessChoices(S);
  assert.deepEqual(choices.map(c => c.bizId), ['biz_live']);
  S.career.businesses = [];
  S.career.business = dead;
  assert.deepEqual(getBusinesses(S), [], 'stale dead mirror is not a live business');
}

// 6. Family stake listed in Businesses with sell action.
{
  const S = adult();
  const owner = Object.values(S.people).find(p => p.alive && p.id !== 'player');
  owner.ownedBusinesses = [{
    id: 'fam_biz', name: 'Family Bakery', typeId: 'bakery', country: 'egy',
    capitalInvested: 400000, retainedCash: 100000, debtLocal: 0, equityOwned: 70,
    familyCoOwners: [{ personId: 'player', equityPercent: 30 }],
    npcOwnerAccount: { year: 2026, month: 2, net: 20000 }
  }];
  const stakes = playerFamilyStakes(S);
  assert.equal(stakes.length, 1);
  assert.equal(stakes[0].percent, 30);
  assert.equal(familyStakeBookValue(stakes[0]), 150000);
  const page = renderBusinessesScreen(S, []);
  assert.match(page, /Family stakes you hold/);
  assert.match(page, /Family Bakery/);
  assert.match(page, /you hold 30%/);
  assert.match(page, /data-action="sell-family-stake"/);
  assert.ok(!page.includes('No businesses'));
}

// 7. Enterprise launch: quote = charge basis, small unit, reserve holds capital.
{
  const S = adult();
  S.career.employed = false; S.career.job = null;
  const bp = findVentureRow(S, 'enterprise_food');
  assert.ok(bp, 'enterprise_food row exists');
  const ev = evaluateBusinessLaunch(S, bp);
  const cashBefore = S.money.cash;
  const r = createBusiness(S, 'enterprise_food', '', { mode: 'full_time', runBy: 'self' });
  assert.equal(r.ok, true, r.msg);
  const biz = r.biz;
  assert.equal(biz.enterprise.stage, 'planning');
  assert.equal(biz.monthlyRev, 0);
  assert.ok(biz.premises.label && biz.premises.areaM2 > 0, 'launch keeps the real quoted unit with its floor area');
  assert.equal(biz.enterprise.reserve, biz.capitalInvested);
  assert.equal(biz.capitalInvested, ev.capitalLocal);
  assert.equal(biz.monthlyCost, ev.costLocal, 'quoted monthly cost = launched monthly cost (fixed + rent)');
  assert.equal(biz.monthlyCost, biz.enterprise.fixed + biz.premises.monthlyRentLocal);
  const charged = cashBefore - S.money.cash;
  assert.equal(charged, ev.capitalLocal + biz.premises.monthlyRentLocal, 'charge = capital + first rent, nothing else');
  const ledgerText = (S.ledger || []).map(e => e.label).join(' | ');
  assert.match(ledgerText, /Startup capital for/);
  assert.ok(ledgerText.includes(`First month's rent, ${biz.premises.label} for`), 'first rent ledger line names the real unit');
}

console.log('PASS full-review-c-visa-business');
