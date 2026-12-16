// gaps3-b: (1) wasta needs a live contact, (2) Chancenkarte and golden /
// premium residency wait for a decision with a visible clock, (3) a
// licence is enforced in the country it was issued in, (4) a funeral
// flight needs a real entry visa and a kafeel exit permit is not promised.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { interactWithPerson, buildBereavementScene } from '../src/systems/soulEngine.js';
import { applyGermanChancenkarte, drivingLicenceNextStep } from '../src/systems/completeLifeSystems.js';
import { applyPremiumOrGoldenResidency, premiumResidencyQuote, processPendingVisaApplications, pendingApplicationsView } from '../src/systems/visaMigrationEngine.js';
import { licenceValidIn, finalizeCarPurchase, settleHouseholdMonth } from '../src/systems/economyEngine.js';

const journalText = S => (S.journal || []).map(j => j.text || '').join('\n');
function base(country, seed = 7) {
  const S = createNewLifeState({ country, seed });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 35; S.money.cash = 100000000; S.money.savings = 0;
  S.legal.passports = [{ country: 'egy', issuedYear: 2024, expiresYear: 2034 }];
  S.legal.citizenships = ['egy'];
  S.legal.military.travelPermitted = true;
  S.career.businesses = []; S.career.business = null;
  return S;
}
const decide = S => { S.month += 3; if (S.month > 12) { S.month -= 12; S.year += 1; } processPendingVisaApplications(S); };

/* ---------- 1. wasta contact check ---------- */
{
  const S = base('egy');
  const p = createPerson(S, { age: 45, role: 'friend', nationality: 'egy', residenceCountry: 'egy' });
  S.people[p.id] = p;
  p.career.monthlyIncomeNative = 50000;
  p.rel.respect = 60; p.rel.trust = 60; p.rel.resentment = 0;
  p.rel.lastContactYear = 2024; p.rel.lastContactMonth = 6; p.rel.lastContactUnknown = false;
  const silent = interactWithPerson(S, p.id, 'wasta_referral');
  assert.equal(silent.ok, false, 'a year of silence refuses the referral');
  assert.match(silent.msg, /have not spoken to .* in about 2 years\. Call or visit first/);
  assert.equal(S.cooldowns[`wasta_ask_${p.id}_2026`], undefined, 'a refused ask does not burn the year');
  assert.equal(p.rel.lastContactYear, 2024, 'the refused ask is not stamped as contact');
  /* weak trust also refuses without burning the year */
  p.rel.lastContactYear = 2026; p.rel.lastContactMonth = 5;
  p.rel.respect = 20; p.rel.trust = 20;
  assert.equal(interactWithPerson(S, p.id, 'wasta_referral').ok, false);
  assert.equal(S.cooldowns[`wasta_ask_${p.id}_2026`], undefined);
  /* live contact + trust: the referral works, once a year */
  p.rel.respect = 60; p.rel.trust = 60;
  const ok = interactWithPerson(S, p.id, 'wasta_referral');
  assert.equal(ok.ok, true, ok.msg);
  assert.equal(interactWithPerson(S, p.id, 'wasta_referral').ok, false, 'second ask this year refused');
}

/* ---------- 2a. Chancenkarte waits ---------- */
{
  const S = base('egy'); S.player.age = 30;
  S.education.degrees = ['cs']; S.career.yearsExperience = 5;
  S.education.languages = ['English (C1)'];
  const cash0 = S.money.cash;
  const res = applyGermanChancenkarte(S);
  assert.equal(res.ok, true, res.msg);
  assert.equal(res.pending, true, 'not instant');
  assert.match(res.msg, /decision is due in about \d+ weeks/);
  assert.equal(S.country, 'egy', 'no move before the decision');
  assert.equal(S.legal.blockedAccount, null, 'no blocked account before approval');
  assert.ok(S.money.cash < cash0, 'the blocked-account money is paid with the papers');
  const view = pendingApplicationsView(S);
  assert.equal(view.length, 1);
  assert.equal(view[0].label, 'Germany Chancenkarte');
  assert.ok(view[0].decisionDate && view[0].monthsLeft >= 1, 'the clock is visible');
  const cash1 = S.money.cash;
  assert.equal(applyGermanChancenkarte(S).ok, false, 'no second application while waiting');
  assert.equal(S.money.cash, cash1, 'and no second charge');
  decide(S);
  assert.equal(S.country, 'deu', 'the move lands at the decision');
  assert.match(S.legal.residency.permitName, /German Chancenkarte \(\d+ pts/);
  assert.equal(S.legal.blockedAccount.kind, 'Chancenkarte Sperrkonto');
  assert.equal(pendingApplicationsView(S).length, 0, 'the clock clears');
}

/* ---------- 2b. golden / premium residency waits ---------- */
{
  const S = base('egy');
  const q = premiumResidencyQuote(S, 'uae');
  assert.ok(q.ok && q.eligible);
  const res = applyPremiumOrGoldenResidency(S, 'uae');
  assert.equal(res.ok, true, res.msg);
  assert.equal(res.pending, true, 'not instant');
  assert.equal(S.country, 'egy', 'no move before the decision');
  assert.notEqual(S.legal.residency.kind, 'golden_visa');
  assert.equal(pendingApplicationsView(S)[0].label, '10-Year UAE Investor Golden Visa');
  decide(S);
  assert.equal(S.country, 'uae');
  assert.equal(S.legal.residency.kind, 'golden_visa');
  assert.equal(S.legal.residency.sponsorName, null);
}
{
  /* in-country Saudi premium: status changes only at the decision */
  const S = base('sau');
  S.legal.residency = { kind: 'gulf_iqama', country: 'sau', permitName: 'Saudi Work Iqama', sponsorName: 'Fixture', sponsorArchetype: 'fair', expiresYear: 2028 };
  const res = applyPremiumOrGoldenResidency(S, 'sau');
  assert.equal(res.pending, true, res.msg);
  assert.equal(S.legal.residency.kind, 'gulf_iqama', 'still on the iqama while waiting');
  decide(S);
  assert.equal(S.legal.residency.kind, 'golden_visa');
  assert.equal(S.legal.residency.sponsorName, null, 'no kafeel after the grant');
  assert.match(journalText(S), /without a kafeel/);
}

/* ---------- 3. licence-country road enforcement ---------- */
{
  const S = base('deu');
  S.drivingLicence = { valid: true, country: 'egy', issuedYear: 2024, expiresYear: 2034 };
  assert.equal(licenceValidIn(S), false, 'unexpired in Egypt is not valid in Germany');
  assert.match(drivingLicenceNextStep(S), /not valid for driving in Germany\. Convert it here/);
  const refused = finalizeCarPurchase(S, { name: 'Fixture car', fullPrice: 10000, monthlyUpkeep: 100 });
  assert.equal(refused.ok, false);
  assert.match(refused.msg, /Egypt licence is not valid for driving in Germany\. Convert it/);
  /* a chauffeur exempts the licence gate (insurance is the next gate) */
  S.housing.staff = [{ roleKey: 'driver' }];
  const withDriver = finalizeCarPurchase(S, { name: 'Fixture car', fullPrice: 10000, monthlyUpkeep: 100 });
  assert.doesNotMatch(withDriver.msg || '', /licence is not valid/);
  /* old save: no licence country reads as the home country, as before */
  const old = base('egy'); old.homeCountry = 'egy';
  old.drivingLicence = { valid: true, issuedYear: 2024, expiresYear: 2034 };
  assert.equal(licenceValidIn(old), true, 'grandfathered record still valid at home');
}
{
  /* checkpoint: driving on a foreign licence risks a yearly fine */
  let fined = null;
  for (let seed = 1; seed <= 200 && !fined; seed++) {
    const S = base('gbr', seed);
    S.drivingLicence = { valid: true, country: 'egy', issuedYear: 2024, expiresYear: 2034 };
    S.cars = [{ id: 'car1', name: 'Fixture car', valueLocal: 8000, monthlyUpkeep: 50 }];
    S.insurance = { auto: true, autoTier: 'compreh' };
    S.housing.staff = [];
    settleHouseholdMonth(S);
    if (S.lastLicenceFineYear === 2026) fined = S;
  }
  assert.ok(fined, 'a checkpoint fine lands for some seed');
  assert.match(journalText(fined), /Traffic checkpoint: fined .* your licence is a Egypt licence, not valid for driving in United Kingdom\. Convert it on the Cars screen\./);
  /* a licence valid here is never licence-fined */
  for (let seed = 1; seed <= 30; seed++) {
    const S = base('gbr', seed);
    S.drivingLicence = { valid: true, country: 'gbr', issuedYear: 2024, expiresYear: 2034 };
    S.cars = [{ id: 'car1', name: 'Fixture car', valueLocal: 8000, monthlyUpkeep: 50 }];
    S.insurance = { auto: true, autoTier: 'compreh' };
    S.housing.staff = [];
    settleHouseholdMonth(S);
    assert.equal(S.lastLicenceFineYear, undefined);
  }
}

/* ---------- 4. funeral visa foil + kafeel exit ---------- */
function funeral(country, funeralCountry, tweak, seed = 7) {
  const S = base(country, seed);
  S.career.employed = false; S.career.job = null;
  const p = S.people[S.relations.fatherId];
  p.alive = false; p.residenceCountry = funeralCountry; p.role = 'father';
  if (tweak) tweak(S, p);
  const scene = buildBereavementScene(S, {
    personId: p.id, year: 2026, month: 6, funeralShare: 1000, funeralShareNative: 1000,
    funeralCountry, country, estateCountry: funeralCountry, flightCost: 2000, abroad: true
  });
  return { S, p, scene };
}
{
  /* Egyptian in the UAE, funeral in Germany, no Schengen foil: locked */
  const { scene } = funeral('uae', 'deu');
  assert.equal(scene.choices[0].available(), false);
  assert.match(scene.choices[0].lockReason(), /You hold no visa for Germany: no live visa in your passport, and your passport does not enter visa-free\./);
  assert.match(scene.text, /a funeral does not waive the visa/);
  /* a live Schengen foil opens it; an expired one does not */
  const live = funeral('uae', 'deu', S => { S.legal.touristVisas = [{ id: 'schengen_c', issuedYear: 2025, expiresYear: 2027 }]; });
  assert.equal(live.scene.choices[0].available(), true);
  const dead = funeral('uae', 'deu', S => { S.legal.touristVisas = [{ id: 'schengen_c', issuedYear: 2023, expiresYear: 2025 }]; });
  assert.equal(dead.scene.choices[0].available(), false, 'an expired foil is history, not entry');
  /* visa-free passport and citizenship there both enter */
  const free = funeral('uae', 'deu', S => {
    S.legal.citizenships = ['egy', 'gbr'];
    S.legal.passports.push({ country: 'gbr', issuedYear: 2024, expiresYear: 2034 });
  });
  assert.equal(free.scene.choices[0].available(), true, 'UK passport enters Germany visa-free');
  const home = funeral('uae', 'egy');
  assert.equal(home.scene.choices[0].available(), true, 'a citizen flies home to the funeral');
}
{
  /* kafeel exit: named on the card, rolled at departure, never promised */
  let stalled = null, flew = null;
  for (let seed = 1; seed <= 60 && (!stalled || !flew); seed++) {
    const { S, p, scene } = funeral('sau', 'egy', st => {
      st.legal.residency = { kind: 'gulf_iqama', country: 'sau', permitName: 'Saudi Work Iqama', sponsorName: 'Fixture Kafeel', sponsorArchetype: 'exploitative', expiresYear: 2028 };
    }, seed);
    assert.match(scene.text, /exit\/re-entry permit from your kafeel \(Fixture Kafeel\); he may stall it/);
    const cash0 = S.money.cash;
    scene.choices[0].effect(S);
    const reply = S.legal.bereavementReplies['bereavement_' + p.id];
    if (!reply.attended && /stalled your exit\/re-entry permit/.test(journalText(S))) {
      stalled = { S, reply, cash0 };
    } else if (reply.attended) flew = { S, reply, cash0 };
  }
  assert.ok(stalled, 'the stall really happens');
  assert.equal(stalled.S.money.cash, stalled.cash0 - 1000, 'stalled: share paid, no flight charged');
  assert.equal(stalled.reply.flightPaid, 0);
  assert.ok(flew, 'and sometimes the permit comes through');
  assert.equal(flew.reply.flightPaid, 2000);
}

console.log('gaps3-b wasta contact, waiting Chancenkarte/golden, licence-country enforcement, funeral foil/kafeel pass');
