/* Weak13 slice D: travel / visa / citizenship residuals.
   Era desks that the page never showed, a Schengen visa lodged before
   Schengen existed, visa-free edges read in today's map for every year,
   a Saudi premium year renewing for $250, family residence lapsing for
   want of a job, entry bans walked through by every route except the
   tourist desk, and decisions that ignored the life as it stood on the
   decision date (moved away, passport expired, reserve spent). */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const visa = await import('../src/systems/visaMigrationEngine.js');
const life = await import('../src/systems/completeLifeSystems.js');
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const fresh = (country = 'egy', year = 2026, age = 36) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = 6;
  S.money.cash = 5000000; S.money.savings = 5000000;
  S.legal.passports = [{ country: S.legal.citizenships[0], issuedYear: year - 1, expiresYear: year + 6 }];
  return S;
};
const abroad = (country, kind = 'work_visa', year = 2026) => {
  const S = fresh('egy', year);
  S.country = country; S.homeCountry = 'egy';
  S.legal.residency = { kind, country, permitName: 'Work permit', expiresYear: year + 2, expiresMonth: 6, legalMonths: 24, studentMonths: 0 };
  return S;
};
const spouseHere = (S, country) => {
  const sp = Object.values(S.people).find(p => p.alive) || Object.values(S.people)[0];
  sp.alive = true; sp.residenceCountry = country; delete sp.country;
  S.relations.spouseIds = [sp.id];
  return sp;
};

/* 1. Era desks: national desks before Schengen, no Schengen product. */
{
  const S = fresh('egy', 1990);
  const ids = visa.embassyDeskSpecs(S).map(v => v.id);
  ok(ids.includes('visit_deu') && ids.includes('visit_che') && ids.includes('visit_swe') && !ids.includes('schengen_c'),
    '1990 desk shows German, Swiss and Swedish national desks and no Schengen desk');
  ok(visa.needsTouristVisaFor(S, 'deu').id === 'visit_deu', 'a 1990 Germany trip needs the German national visa the desk shows');
  const cash = S.money.cash;
  const r = visa.applyConsularTouristVisa(S, 'schengen_c');
  ok(!r.ok && r.msg === 'That visa does not exist in 1990. Apply at the national desk for the country you are visiting instead. No fee taken.' && S.money.cash === cash,
    'a Schengen visa cannot be lodged in 1990 and no fee is taken');
  const S96 = fresh('egy', 1996);
  const ids96 = visa.embassyDeskSpecs(S96).map(v => v.id);
  ok(ids96.includes('schengen_c') && ids96.includes('visit_che') && ids96.includes('visit_swe'),
    '1996 desk has Schengen plus Swiss and Swedish national desks (joined 2008 and 2001)');
  const S26 = fresh('egy', 2026);
  ok(!visa.embassyDeskSpecs(S26).some(v => v.id.startsWith('visit_') && ['visit_deu', 'visit_che', 'visit_swe'].includes(v.id)),
    '2026 desk folds Germany, Switzerland and Sweden into Schengen');
}

/* 2. Visa-free edges are the year's, not today's. */
{
  ok(visa.visaFreeWithPassport(fresh('uae', 2005), 'gbr') === false, 'a UAE passport needed a UK visa in 2005');
  ok(visa.visaFreeWithPassport(fresh('uae', 2026), 'gbr') === true, 'a UAE passport enters the UK visa-free in 2026');
  ok(visa.visaFreeWithPassport(fresh('uae', 2026), 'usa') === false, 'a UAE passport still needs a US visa in 2026');
  ok(visa.visaFreeWithPassport(fresh('deu', 1970), 'usa') === false, 'a German passport needed a US visa in 1970, before the Visa Waiver Program');
  ok(visa.visaFreeWithPassport(fresh('deu', 2026), 'usa') === true, 'a German passport enters the USA visa-free in 2026');
  ok(visa.visaFreeWithPassport(fresh('can', 1970), 'usa') === true, 'a Canadian passport was already exempt from a US visa in 1970');
}

/* 3. Saudi premium annual renewal charges the annual premium fee. */
{
  const S = abroad('sau', 'golden_visa');
  S.legal.residency = { kind: 'golden_visa', country: 'sau', permitName: 'Saudi Premium Residency (1-Year Iqama Mumayaza)', expiresYear: 2026, expiresMonth: 7, legalMonths: 11 };
  const q = visa.permitRenewalQuote(S);
  ok(q.ok && q.years === 1 && q.fee >= 100000, `a Saudi premium year renews for the premium fee, not $250 (quoted ${q.fee})`);
  const cash = S.money.cash;
  const r = visa.renewCurrentPermit(S);
  ok(r.ok && cash - S.money.cash === q.fee, 'the renewal charge is exactly the quoted fee');
  ok(S.legal.residency.expiresYear === 2027 && S.legal.residency.expiresMonth === 6, 'the renewed premium year runs one year from renewal');
}

/* 4. Family residence renews on the marriage, not on a job. */
{
  const S = abroad('gbr');
  spouseHere(S, 'gbr');
  S.legal.residency = { kind: 'work_visa', country: 'gbr', permitName: 'British Family / Spouse Residence', expiresYear: 2026, expiresMonth: 7, familySponsored: true, legalMonths: 35 };
  S.career.employed = false; S.career.job = null;
  const q = visa.permitRenewalQuote(S);
  const cash = S.money.cash;
  const r = visa.renewCurrentPermit(S);
  ok(r.ok && S.legal.residency.kind === 'work_visa' && cash - S.money.cash === q.fee,
    'an unemployed spouse renews family residence for the quoted fee instead of lapsing into grace');
  const S2 = abroad('gbr');
  S2.relations.spouseIds = [];
  S2.legal.residency = { kind: 'work_visa', country: 'gbr', permitName: 'British Family / Spouse Residence', expiresYear: 2026, expiresMonth: 7, familySponsored: true };
  S2.career.employed = false; S2.career.job = null;
  const cash2 = S2.money.cash;
  const r2 = visa.renewCurrentPermit(S2);
  ok(!r2.ok && S2.legal.residency.kind === 'grace_period' && S2.money.cash === cash2,
    'family residence with no spouse here refuses into grace and takes no fee');
}

/* 5. Gulf family route is a dependent Iqama, not a work visa. */
{
  const S = abroad('sau', 'gulf_iqama');
  spouseHere(S, 'sau');
  const r = visa.applyFamilyRoute(S);
  ok(r.ok, r.msg);
  const app = S.legal.pendingVisaApplications.at(-1);
  S.month = ((app.readyMonth - 1) % 12) + 1; S.year = Math.floor((app.readyMonth - 1) / 12);
  visa.processPendingVisaApplications(S);
  ok(S.legal.residency.kind === 'gulf_iqama' && /Dependent Iqama/.test(S.legal.residency.permitName),
    'family residence in Saudi Arabia grants a dependent Iqama, not a work visa around kafala');
}

/* 6. Entry bans close every route, with no fee taken. */
{
  const S = fresh('egy', 2026);
  S.education.degrees = ['cs']; S.career.yearsExperience = 5;
  S.legal.entryBans = { gbr: 2031, uae: 2031, sau: 2031 };
  S.legal.entryBanReasons = { gbr: 'deportation after a failed appeal' };
  ok(/Entry ban: United Kingdom will not admit you until 2031/.test(visa.skilledVisaLock(S, 'gbr')),
    'the skilled route names the entry ban instead of opening');
  ok(/Entry ban/.test(visa.gulfChannelLock(S, 'uae', 'direct_hire')), 'the Gulf channel names the entry ban');
  ok(visa.premiumResidencyQuote(S, 'sau', 'annual').ok === false
    && /Entry ban/.test(visa.premiumResidencyQuote(S, 'sau', 'annual').msg),
    'the premium quote names the entry ban');
  const cash = S.money.cash;
  const trip = life.takeVacationOrPilgrimage(S, 'gbr');
  ok(!trip.ok && /Entry ban/.test(trip.msg) && S.money.cash === cash,
    'a trip to a banned country is refused and no trip money is taken');
}

/* 7. Decisions read the life on the decision date. */
{
  /* Citizenship after moving away. */
  const S = fresh('egy', 2026);
  S.legal.pendingVisaApplications = [{ key: 'citizenship', kind: 'citizenship', label: 'British citizenship', destCountry: 'gbr', readyMonth: S.year * 12 + S.month }];
  visa.processPendingVisaApplications(S);
  ok(!S.legal.citizenshipCeremony && S.legal.visaDecisions.at(-1).outcome === 'refused',
    'citizenship is refused when the applicant no longer lives there, with no ceremony booked');

  /* Tourist foil into an expired booklet. */
  const T = fresh('egy', 2026);
  T.legal.passports = [{ country: 'egy', issuedYear: 2018, expiresYear: 2025 }];
  T.legal.pendingVisaApplications = [{ key: 'tourist_us_b1b2', kind: 'tourist', visaId: 'us_b1b2', label: 'USA B1/B2 10-Year', readyMonth: T.year * 12 + T.month, feeLocal: 100 }];
  visa.processPendingVisaApplications(T);
  ok(!T.legal.touristVisas.length && T.legal.visaDecisions.at(-1).outcome === 'refused',
    'no tourist foil is stamped into an expired passport');

  /* Skilled charge cannot overdraw the reserve spent while waiting. */
  const K = fresh('egy', 2026);
  K.money.cash = 100;
  K.legal.pendingVisaApplications = [{ key: 'skilled_gbr', kind: 'skilled', destCountry: 'gbr', sponsorEmployer: 'Acme', trackId: 'cs', monthlyGross: 3000, chargeLocal: 999999, fromCountry: 'egy', readyMonth: K.year * 12 + K.month }];
  visa.processPendingVisaApplications(K);
  ok(K.country === 'egy' && K.money.cash === 100 && K.legal.visaDecisions.at(-1).outcome === 'refused',
    'a skilled move whose charge the cash no longer covers refuses with nothing charged and no move');
}

/* 8. No status, no sponsoring family in. */
{
  const S = abroad('gbr', 'undocumented');
  const sp = spouseHere(S, 'egy');
  const cash = S.money.cash;
  const r = visa.sponsorFamilyReunification(S);
  ok(!r.ok && /no legal status here to sponsor family from/.test(r.msg) && S.money.cash === cash && sp.residenceCountry === 'egy',
    'an undocumented life cannot sponsor family in, and no fee is taken');
}

/* 9. Trip plan quotes the year's embassy fee. */
{
  const S = fresh('egy', 1997);
  const r = life.planTrip(S, 'gbr');
  ok(r.ok, r.msg);
  const plan = S.tripPlans.at(-1);
  ok(plan.papers.some(p => p.startsWith('Tourist visa: UK Visitor Visa,')),
    'a 1997 UK trip plan names the 1997 UK Visitor Visa, not the modern product');
  ok(!plan.papers.some(p => /UK Standard Visitor/.test(p)), 'the modern label is not quoted in 1997');
}
console.log('weak13-d travel/visa: all checks passed');
