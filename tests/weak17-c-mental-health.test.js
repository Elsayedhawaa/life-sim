/* Weak17 slice C: mental health / therapy / chronic care.
   Found naive/farmable:
   - one public checkup (15 EGP in Egypt, free on the NHS) managed
     severe depression for life; a childhood diagnosis stayed
     parent-managed into old age; no review, no relapse, no ongoing
     cost anywhere in chronic care.
   - public chronic treatment was instant like private, only cheaper.
   - every prescription fill was +5 health monthly per medicine, so
     two antidepressants for one condition paid twice; medicines had
     no era gate (Zoloft fillable in 1970).
   - a monthly checkup was +11 health / -5 stress every month.
   - therapy event labels carried no price and "weekly sessions"
     charged one session once.
   Fix (one owner: healthDirectorEngine care plans): modelled review
   intervals (severe 6 months, else 12), lapse un-manages, checkup
   referral for severe mental conditions, modelled public wait,
   transition-only prescription lift, medicine era gates, spaced
   checkup lift, therapy quote = charge. Old saves get a review date
   from today, never an instant lapse.
   Run: node tests/weak17-c-mental-health.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const hd = await import('../src/systems/healthDirectorEngine.js');
const views = await import('../src/ui/views.js');

function mk(country = 'egy', age = 35, year = 2026) {
  const s = createNewLifeState({ country, seed: 7 });
  ensureExtendedState(s);
  s.player.age = age; s.year = year; s.month = 6; s.money.cash = 10000000;
  return s;
}
const severeDep = () => ({ id: 'severe_depression', label: 'Severe Depression', severity: 'severe', chronic: true, sinceYear: 2026, managed: false, treatmentStatus: 'untreated', annualHealthHit: 6, annualHappinessHit: 15 });
const depression = () => ({ id: 'depression', label: 'Depression', severity: 'moderate', chronic: true, sinceYear: 2026, managed: false, treatmentStatus: 'untreated', annualHealthHit: 3, annualHappinessHit: 8 });

/* A general checkup no longer manages severe depression; it refers. */
{
  const s = mk('egy'); s.medical.conditions = [severeDep()];
  const r = hd.visitHospitalCheckup(s, 'public');
  assert.equal(r.ok, true, r.msg);
  assert.equal(s.medical.conditions[0].managed, false, 'severe depression is not managed by a general checkup');
  assert.ok(s.medical.conditions[0].referralPeriod != null, 'the referral is recorded');
  assert.match(r.msg, /needs specialist care/, 'the result names the referral, not a plan');
  const cab = views.renderMedicineCabinetHtml(s);
  assert.match(cab, /specialist referral recorded/, 'the cabinet reads the referral state');
}
/* Moderate depression: checkup plan with a review date; lapse relapses. */
{
  const s = mk('egy'); s.medical.conditions = [depression()];
  const r = hd.visitHospitalCheckup(s, 'public');
  assert.equal(s.medical.conditions[0].managed, true, 'moderate depression is managed under a plan');
  assert.equal(s.medical.conditions[0].carePlanUntilPeriod, 2026 * 12 + 6 + 12, 'review due in a modelled 12 months');
  assert.match(r.msg, /review due/, 'the result names the review');
  s.year = 2027; s.month = 8; /* past the review */
  hd.syncChronicCarePlans(s);
  assert.equal(s.medical.conditions[0].managed, false, 'a lapsed plan un-manages: relapse by neglect');
  assert.ok(s.journal.some(j => /care plan lapsed/.test(j.text || '')), 'the lapse is journalled');
  /* and care can start again */
  const r2 = hd.visitHospitalCheckup(s, 'public');
  assert.equal(s.medical.conditions[0].managed, true, 'a new checkup restarts care');
  assert.equal(r2.ok, true, r2.msg);
}
/* A checkup inside the plan is the review and extends it. */
{
  const s = mk('egy'); s.medical.conditions = [depression()];
  hd.visitHospitalCheckup(s, 'public');
  s.month = 12;
  const r = hd.visitHospitalCheckup(s, 'public');
  assert.match(r.msg, /already managed/, 'no second treatment is sold');
  assert.equal(s.medical.conditions[0].carePlanUntilPeriod, 2026 * 12 + 12 + 12, 'the review extends the plan');
}
/* Old save: managed chronic with no review date gets one, no instant lapse. */
{
  const s = mk('egy');
  s.medical.conditions = [{ ...severeDep(), managed: true, treatmentStatus: 'treated', sinceYear: 2010 }];
  hd.syncChronicCarePlans(s);
  assert.equal(s.medical.conditions[0].managed, true, 'old-save managed condition is not instantly un-managed');
  assert.equal(s.medical.conditions[0].carePlanUntilPeriod, 2026 * 12 + 6 + 6, 'severe review date is a modelled 6 months from today');
}
/* Diagnosis card: private starts now, public waits (modelled), quote = charge. */
{
  const s = mk('egy'); s.medical.conditions = [severeDep()];
  const scene = hd.buildDiagnosisScene(s, { conditionId: 'severe_depression', sinceYear: 2026, year: 2026, country: 'egy' });
  assert.ok(scene, 'diagnosis card builds');
  assert.match(scene.text, /public starts after a wait of/, 'the card names the public wait before the choice');
  const pub = scene.choices.find(c => /^Public treatment/.test(c.label));
  const cash0 = s.money.cash;
  pub.effect(s);
  assert.ok(s.money.cash < cash0, 'public treatment charges the quoted bill');
  assert.equal(s.medical.conditions[0].managed, false, 'public chronic care is not instant');
  assert.ok(s.medical.conditions[0].carePlanStartsPeriod > 2026 * 12 + 6, 'the plan start is after the wait');
  assert.equal(hd.buildDiagnosisScene(s, { conditionId: 'severe_depression', sinceYear: 2026, year: 2026, country: 'egy' }), null,
    'no second card charges again while on the public list');
  s.month = 12; hd.syncChronicCarePlans(s);
  assert.equal(s.medical.conditions[0].managed, true, 'the plan starts when the wait ends');
  assert.ok(s.medical.conditions[0].carePlanUntilPeriod > 2026 * 12 + 12, 'with a review date after the start');
}
{
  const s = mk('egy'); s.medical.conditions = [severeDep()];
  const scene = hd.buildDiagnosisScene(s, { conditionId: 'severe_depression', sinceYear: 2026, year: 2026, country: 'egy' });
  scene.choices.find(c => /^Private treatment/.test(c.label)).effect(s);
  assert.equal(s.medical.conditions[0].managed, true, 'private chronic care starts at once');
  assert.equal(s.medical.conditions[0].carePlanUntilPeriod, 2026 * 12 + 6 + 6, 'severe review in a modelled 6 months');
}
/* Prescriptions: era gate, transition-only lift, no double-pay per condition. */
{
  const s = mk('usa', 35, 1970); s.medical.conditions = [depression()];
  const cash0 = s.money.cash;
  const r = hd.runDiagnosticTestOrMed(s, 'med', 'zoloft');
  assert.equal(r.ok, false, 'Zoloft is not fillable in 1970');
  assert.match(r.msg, /reaches clinics from 1992/, 'the lock names the modelled first year');
  assert.equal(s.money.cash, cash0, 'a refused fill charges nothing');
}
{
  const s = mk('egy'); s.medical.conditions = [depression()];
  s.player.vitals.health = 50;
  assert.ok(hd.runDiagnosticTestOrMed(s, 'med', 'zoloft').ok, 'first fill runs');
  assert.equal(s.player.vitals.health, 55, 'coming under management lifts health once');
  assert.equal(s.medical.conditions[0].managed, true, 'the fill manages the condition');
  s.month = 7;
  assert.ok(hd.runDiagnosticTestOrMed(s, 'med', 'prozac').ok, 'a second antidepressant can be filled');
  assert.equal(s.player.vitals.health, 55, 'no second lift for the same already-managed condition');
  s.month = 8;
  assert.ok(hd.runDiagnosticTestOrMed(s, 'med', 'zoloft').ok, 'a refill runs');
  assert.equal(s.player.vitals.health, 55, 'a refill is maintenance, not a monthly health farm');
}
/* Checkup lift is spaced: monthly visits do not farm vitals. */
{
  const s = mk('egy'); s.player.vitals.health = 50; s.player.vitals.stress = 50;
  hd.visitHospitalCheckup(s, 'private');
  assert.equal(s.player.vitals.health, 61, 'a spaced private checkup gives the full lift');
  s.month = 7;
  hd.visitHospitalCheckup(s, 'private');
  assert.equal(s.player.vitals.health, 63, 'a next-month checkup gives only the small lift');
}
/* Minor plan ends at 18 (parents' plan, not for life). */
{
  const s = mk('egy', 17, 2026);
  const cond = { id: 'asthma', label: 'Asthma', severity: 'moderate', chronic: true, sinceYear: 2026, managed: false };
  hd.startChronicCarePlan(s, cond, 'parents');
  assert.equal(cond.carePlanUntilPeriod, 2026 * 12 + 6 + 12, 'a 17-year-old plan runs to 18');
  s.player.age = 18; s.year = 2027; s.month = 8;
  s.medical.conditions = [cond];
  hd.syncChronicCarePlans(s);
  assert.equal(cond.managed, false, 'the parents plan lapses in adulthood until care is renewed');
}
/* Therapy events: price on the label, weekly charges four sessions. */
{
  const { EVENTS_MONEY_HEALTH_CAREER } = await import('../src/data/eventsMoneyHealthCareer.js').catch(() => ({}));
  const list = EVENTS_MONEY_HEALTH_CAREER || (await import('../src/data/eventsMoneyHealthCareer.js')).default;
  assert.ok(Array.isArray(list), 'event list loads');
  const ev = list.find(e => e.id === 'ev_health_therapy_first');
  assert.ok(ev, 'therapy event exists');
  const s = mk('usa');
  const built = ev.build(s, {});
  const weekly = built.choices.find(c => /Book weekly/.test(c.label));
  const monthly = built.choices.find(c => /once a month/.test(c.label));
  assert.match(weekly.label, /600 USD for the first month/, 'weekly label quotes four $150 sessions');
  assert.match(monthly.label, /150 USD a session/, 'monthly label quotes the session');
  const cash0 = s.money.cash;
  weekly.effect(s);
  assert.equal(cash0 - s.money.cash, 600, 'weekly charge equals the quoted first month');
}
console.log('weak17-c mental health: care plans lapse and renew, severe mental needs specialist care, public waits, prescriptions era-gated with transition-only lift, therapy quote = charge.');
