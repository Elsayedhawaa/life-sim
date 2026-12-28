/* Weak23-D: prison / court / legal depth.
   Audit (measured on weak22 26fbd73c): crime was money-positive in
   expectation on the lawyer route (USA 2024 hack: haul 19,149, fine
   18,722, catch 39%, lawyer EV about +8,218; Egypt bike about
   +4,891) and repeat convictions cost no more than the first; a
   player who could not pay the lawyer fee had no defence at all; a
   plea and a lawyer cut the fine but never the months; there was no
   bail, no hearing date and a charge card lost to a reload left the
   case charged forever; the record never expired, so it barred
   visas and naturalisation for life, yet employers never read it
   (identical interview score with and without one); release had no
   probation, no family contact inside, no lease choice while rent
   ran on, and a minor's sentence never counted down in yearly
   turns. Each assert below is the whole sentence or the exact
   figure, quote against charge. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const jail = await import('../src/systems/jail.js');
const career = await import('../src/systems/careerEducationEngine.js');
const views = await import('../src/ui/views.js');
const { V1_CRIMES } = await import('../src/data/megaCareerEduMedical.js');

function life(country = 'egy', seed = 7, cash = 1000000) {
  const S = createNewLifeState({ seed, country });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2024; S.month = 6; S.money.cash = cash;
  S.player.vitals.smarts = 90; S.player.vitals.health = 90;
  if (S.skills) S.skills.charisma = 60;
  return S;
}
const journal = S => (S.journal || []).map(j => String(j.text || j));
const sceneOf = S => S.activeScene || S.sceneQueue?.[0] || null;
function charged(country, crimeId, cash = 1000000) {
  for (let seed = 1; seed < 400; seed++) {
    const S = life(country, seed, cash);
    cls.commitRiskyCrime(S, crimeId);
    const sc = sceneOf(S);
    if (sc && sc.title === 'The Charge') return { S, sc };
  }
  throw new Error(`no charge scene for ${crimeId}`);
}

/* 1. EV bounded: restitution floor inside the quoted fine, first
      offence lawyer EV under half the haul, two priors negative. */
for (const [country, id] of [['egy', 'bike'], ['usa', 'fraud'], ['usa', 'hack']]) {
  const S = life(country);
  const cr = V1_CRIMES.find(c => c.id === id);
  const haul = cls.crimeHaulLocal(S, id);
  const risk = cls.crimeRiskFor(S, cr);
  const p = cls.crimeConvictionPreview(S, id);
  assert.equal(p.restitutionFloor, Math.round(haul * 2.5),
    `${id}: the restitution floor is two and a half times the haul (modelled)`);
  assert.ok(p.baseFine >= p.restitutionFloor, `${id}: the quoted fine never falls below restitution`);
  const lawyerEV = (1 - risk) * haul - risk * (p.lawyerFee + 0.75 * 0.6 * p.baseFine);
  assert.ok(lawyerEV < haul * 0.5,
    `${id}: first-offence lawyer EV ${Math.round(lawyerEV)} is bounded under half the haul ${haul}, before prison, job and record costs`);
  jail.recordConviction(S, { charge: 'fraud', crimeId: 'fraud' });
  jail.recordConviction(S, { charge: 'fraud', crimeId: 'fraud' });
  const p2 = cls.crimeConvictionPreview(S, id);
  assert.equal(p2.priors, 2);
  assert.equal(p2.baseFine, p.baseFine * 3,
    `${id}: two unspent priors triple the quoted fine (modelled)`);
  const ev2 = (1 - risk) * haul - risk * (p2.lawyerFee + 0.75 * 0.6 * p2.baseFine);
  assert.ok(ev2 < 0, `${id}: with two priors the money EV is negative (${Math.round(ev2)})`);
}

/* 2. Court process: legal aid for the poor, plea cuts time and
      money at the quoted figures, a paid lawyer cuts both more. */
{
  const { S, sc } = charged('egy', 'burgle', 10);
  assert.equal(sc.choices[0].label, 'Take the court-appointed lawyer (free, modelled)');
  assert.ok(sc.text.includes('You cannot pay for a lawyer, so the court appoints one free; a free defence is weaker than a paid one (modelled).'),
    'the charge card says why the defence is free');
  assert.ok(sc.text.includes('A conviction means a fine and restitution of up to 33,088 EGP and up to 2 months inside, and a criminal record (modelled figures).'),
    'the charge card quotes the whole sentence before the choice');
  const baseFine = S.legal.cases[0].baseFine;
  const cash0 = S.money.cash;
  sc.choices[1].effect(S); /* plead */
  assert.equal(S.legal.cases[0].fine, Math.round(baseFine * 0.75), 'plea fine is the quoted fine less a quarter');
  assert.equal(cash0 - S.money.cash, S.legal.cases[0].fine, 'plea charge equals the plea quote');
  assert.equal(jail.jailMonthsLeft(S), 1, 'a plea cuts two months inside to one (modelled)');
}
{
  let convicted = null, dropped = null;
  for (let seed = 1; seed < 400 && (!convicted || !dropped); seed++) {
    const S = life('egy', seed, 10);
    cls.commitRiskyCrime(S, 'burgle');
    const sc = sceneOf(S);
    if (!sc) continue;
    const cash0 = S.money.cash;
    sc.choices[0].effect(S); /* legal aid */
    if (S.legal.cases[0].outcome === 'dropped' && !dropped) dropped = { S, cash0 };
    if (S.legal.cases[0].outcome === 'convicted' && !convicted) convicted = { S, cash0 };
  }
  assert.ok(dropped && convicted, 'legal aid both drops and loses sometimes');
  assert.equal(dropped.S.money.cash, dropped.cash0, 'a dropped legal-aid charge costs nothing');
  assert.ok(journal(dropped.S).some(t => t === 'The court-appointed lawyer got the charge of burglary dropped. You paid nothing and kept a clean record.'));
  assert.equal(convicted.S.legal.cases[0].fine, Math.round(convicted.S.legal.cases[0].baseFine * 0.8),
    'legal aid convicted: fine is the quoted fine less a fifth (modelled)');
  assert.equal(jail.jailMonthsLeft(convicted.S), 1, 'legal aid convicted: time is cut too');
}
{
  let done = null;
  for (let seed = 1; seed < 400 && !done; seed++) {
    const S = life('egy', seed);
    S.career.employed = true;
    S.career.job = { title: 'Accountant', employer: 'Nile Textiles', monthlyGross: 5000 };
    cls.commitRiskyCrime(S, 'robbery');
    const sc = sceneOf(S);
    if (!sc) continue;
    const cash0 = S.money.cash;
    sc.choices[0].effect(S); /* paid lawyer */
    if (S.legal.cases[0].outcome === 'convicted') done = { S, cash0 };
  }
  assert.ok(done, 'a paid lawyer sometimes loses');
  const { S, cash0 } = done;
  assert.equal(jail.jailMonthsLeft(S), 18, 'a paid lawyer halves 36 months inside to 18 (modelled)');
  assert.equal(S.legal.cases[0].fine, Math.round(S.legal.cases[0].baseFine * 0.6));
  assert.equal(cash0 - S.money.cash, S.legal.cases[0].lawyerFee + S.legal.cases[0].fine,
    'lawyer charge is the quoted fee plus the reduced fine, nothing else');
  assert.ok(journal(S).some(t => t.includes('Your job is gone.')),
    'an imprisonable conviction says the job is gone');
}

/* 3. Bail: quoted deposit, hearing next month, refund on appearing,
      and a lost charge card rebuilds from the case record. */
{
  const { S, sc } = charged('egy', 'robbery');
  const kase = S.legal.cases[0];
  assert.equal(sc.choices[3].label,
    `Post bail of ${kase.bail.toLocaleString('en-US')} EGP and wait for next month's hearing (modelled)`);
  const cash0 = S.money.cash;
  sc.choices[3].effect(S);
  assert.equal(cash0 - S.money.cash, kase.bail, 'bail charged at the quoted deposit');
  assert.equal(kase.status, 'charged', 'the case waits for the hearing');
  assert.ok(journal(S).some(t => t === `You posted bail of ${kase.bail.toLocaleString('en-US')} EGP on the charge of armed robbery. The hearing is next month, the deposit comes back when you appear, and no new crime is open to you while the case waits.`));
  S.activeScene = null; S.sceneQueue = []; S.month = 7;
  assert.equal(cls.tickLegalCases(S), 1, 'the hearing falls due next month');
  const hearing = sceneOf(S);
  assert.equal(hearing.title, 'The Hearing');
  const cash1 = S.money.cash;
  hearing.choices[2].effect(S); /* face it */
  assert.equal(cash1 - S.money.cash, kase.baseFine - kase.bail,
    'hearing charge is the quoted fine with the bail returned against it');
  assert.ok(journal(S).some(t => t === `You appeared for the hearing, so your bail of ${kase.bail.toLocaleString('en-US')} EGP came back in full.`));
  assert.equal(jail.jailMonthsLeft(S), 36, 'facing it alone at the hearing risks the full sentence');
}
{
  const { S } = charged('egy', 'burgle');
  S.activeScene = null; S.sceneQueue = []; S.month = 8; /* reload lost the card */
  assert.equal(cls.tickLegalCases(S), 1, 'an orphaned charge rebuilds its card');
  assert.equal(sceneOf(S).title, 'The Hearing');
}

/* 4. The record: spent after its modelled period, employers read it
      until then, trust posts bar the matching offence. */
{
  const S = life('usa');
  const entry = jail.recordConviction(S, { charge: 'shoplifting', crimeId: 'shoplift' });
  assert.equal(jail.monthIndexWords(entry.spentAt), 'June 2027',
    'a fine-only offence is spent three years on (modelled)');
  assert.equal(jail.recordInterviewPenalty(S), 14, 'a fresh record costs 14 interview points (modelled)');
  S.year = 2027; S.month = 7;
  jail.tickLegalRecord(S);
  assert.equal(S.legal.criminalRecord, false, 'the spent record flips the flag every visa reader uses');
  assert.equal(jail.recordInterviewPenalty(S), 0, 'a spent record costs no interview points');
  assert.ok(journal(S).some(t => t === 'Your criminal record is now spent (the required period served with no new conviction). It no longer bars visas, naturalisation or a job application, though the court history stays on file.'));
}
{
  const clean = life('egy', 11);
  const record = life('egy', 11);
  jail.recordConviction(record, { charge: 'fraud', crimeId: 'fraud', financial: true });
  const offer = { employer: 'Nile Textiles', title: 'Cashier', track: 'entry', level: 0 };
  const a = career.scoreJobInterview(clean, offer);
  const b = career.scoreJobInterview(record, offer);
  assert.equal(Math.round((a.score - b.score) * 10) / 10, 14,
    'the same panel scores a fresh record 14 points lower');
  assert.equal(career.checkJobApplication(record,
    { employer: 'Bank', title: 'Junior Analyst', track: 'finance', level: 0 }).msg,
    'This post handles other people\'s money or the law, and your unspent conviction for fraud bars it (modelled). It lifts when the record is spent after June 2027 (modelled).');
  assert.equal(jail.recordJobBar(record, 'entry'), '', 'entry work stays open: the reintegration route');
  const violent = life('egy', 12);
  jail.recordConviction(violent, { charge: 'assault', crimeId: 'assault', months: 12, violent: true });
  assert.ok(jail.recordJobBar(violent, 'nursing').startsWith(
    'This post is trusted with patients, children or animals, and your unspent conviction for assault bars it (modelled).'));
  assert.equal(jail.recordJobBar(violent, 'finance'), '', 'a violent record does not bar a money post');
}
{
  /* Old save: bare flag, no detail. It gets a modelled spent date
     instead of barring visas for life. */
  const S = life('egy');
  S.legal.criminalRecord = true;
  jail.tickLegalRecord(S);
  assert.ok(journal(S).some(t => t === 'Your criminal record is on file with no date behind it, so it is treated as spent after June 2029 (modelled). Until then it still bars visas and naturalisation.'));
  S.year = 2029; S.month = 7;
  jail.tickLegalRecord(S);
  assert.equal(S.legal.criminalRecord, false);
  /* A child's record clears by a year after adulthood. */
  const kid = life('egy'); kid.player.age = 16;
  const e = jail.recordConviction(kid, { charge: 'burglary', crimeId: 'burgle', months: 2 });
  assert.equal(jail.monthIndexWords(e.spentAt), 'June 2027',
    'a record at 16 is spent by 19 at the latest (modelled)');
}

/* 5. Prison life: family contact, probation on release, breach
      lengthens the next sentence, lease choice while rent runs. */
{
  const S = life('egy');
  S.relations.spouseIds = ['sp1'];
  S.people.sp1 = { id: 'sp1', alive: true, age: 30, firstName: 'Mona',
    residenceCountry: 'egy', rel: { resentment: 0, affection: 60, trust: 60, respect: 60, memories: [] } };
  jail.sendToPrison(S, 6, 'burglary');
  for (let i = 0; i < 6; i++) { S.month++; jail.tickJail(S); }
  assert.ok(journal(S).some(t => t === 'Mona visited this month. The visits help, and the household still carries on without you.'),
    'family contact inside is named, with its strain');
  assert.ok(journal(S).some(t => t === 'Released after 6 months for burglary. The record stays on file. Probation runs for 3 months (modelled): a new imprisonable conviction in that time lengthens the next sentence.'));
  assert.equal(jail.onProbation(S), true);
  S.month += 4;
  jail.tickLegalRecord(S);
  assert.equal(jail.onProbation(S), false, 'probation ends on its date');
}
{
  const { S, sc } = charged('egy', 'burgle');
  S.legal.probation = { charge: 'burglary', months: 3, untilMonthIndex: jail.monthIndexOf(S) + 3 };
  sc.choices[2].effect(S); /* face it: 2 months, breach lengthens */
  assert.equal(jail.jailMonthsLeft(S), 3, 'a conviction on probation lengthens 2 months to 3 (modelled)');
  assert.ok(journal(S).some(t => t.includes('The conviction came on probation, so the sentence lengthened to 3 months (modelled).')));
}
{
  const { S, sc } = charged('egy', 'robbery');
  S.housing = { ...S.housing, mode: 'rent', monthlyRent: 5000, currentHomeId: 'flat1', currentHomeName: 'A flat' };
  S.relations.spouseIds = []; S.relations.childIds = [];
  sc.choices[2].effect(S);
  assert.ok(journal(S).some(t => t.includes('Rent of 5,000 EGP a month keeps running while you are inside, and unpaid rent becomes arrears.')),
    'the sentence names the rent that keeps running');
  const leaseScene = [S.activeScene, ...(S.sceneQueue || [])]
    .find(x => x && x.title === 'The Flat While You Are Inside');
  assert.ok(leaseScene, 'a solo renter gets the lease choice');
  leaseScene.choices[1].effect(S);
  assert.equal(S.housing.mode, 'none');
  assert.equal(S.housing.monthlyRent, 0, 'giving up the lease stops the rent');
  assert.ok(journal(S).some(t => t === 'You gave up the lease before arrears built up. You will need a new home when you are released.'));
}

/* 6. A minor's sentence serves in yearly turns. */
{
  const S = life('egy');
  S.player.age = 16;
  jail.sendToPrison(S, 2, 'burglary');
  jail.tickJail(S, 12);
  assert.equal(jail.isInJail(S), false, 'two months inside ends within the childhood year');
  assert.ok(journal(S).some(t => t.startsWith('Released after 2 months for burglary.')));
}

/* 7. The Courts card prints the record and probation sentences, and
      the crime row names the repeat multiplier. */
{
  const S = life('egy');
  jail.recordConviction(S, { charge: 'fraud', crimeId: 'fraud', financial: true });
  S.legal.probation = { charge: 'fraud', months: 3, untilMonthIndex: jail.monthIndexOf(S) + 3 };
  const html = views.renderCourtsAndCrimeSubtabHtml(S).replace(/<[^>]+>/g, ' ');
  assert.ok(html.includes('Your record stays unspent until after June 2027 (modelled). Until then it bars visas and naturalisation, weighs at job panels, and closes the matching trust posts.'));
  assert.ok(html.includes('You are on probation until September 2024 (modelled). A new imprisonable conviction in that time lengthens the next sentence.'));
  assert.ok(html.includes('Repeat convictions raise the fine: yours is 2 times the first-offence figure (modelled).'));
  assert.ok(html.includes('A conviction: a fine and restitution of up to'));
}

/* 8. A restored duplicate card cannot convict or charge twice. */
{
  const { S, sc } = charged('egy', 'burgle');
  sc.choices[2].effect(S);
  const cash = S.money.cash, months = jail.jailMonthsLeft(S);
  sc.choices[2].effect(S);
  sc.choices[0].effect(S);
  assert.equal(S.money.cash, cash, 'the second answer charges nothing');
  assert.equal(jail.jailMonthsLeft(S), months, 'the second answer adds no time');
  assert.equal(jail.convictionsOf(S).length, 1, 'one case, one conviction on the record');
}

console.log('weak23-d prison/court/legal ok');
