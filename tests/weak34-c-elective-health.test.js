/* Weak34 slice C: elective health, appearance and medical travel.
   Before (measured on weak33 2f050913): "cosmetic surgery",
   "medical tourism", "dental implant" and "elective surgery" in no
   src file; laser eye, hair transplant, rhinoplasty, breast
   augmentation and veneers were instant operations-list rows that
   always succeeded and added a flat looks boost once a year, with
   no consultation, cooling-off, waiting list, complication,
   revision, recovery wage loss, insurance exclusion at booking, or
   treatment-abroad quote. Fertility already existed in the clinic
   card and is not duplicated. All figures modelled and labelled;
   quote = charge; confidence is a capped pool, repeats cost more
   and risk more, abroad totals count flight, stay, follow-up,
   records and expected home-priced complication/revision cost. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const eh = await import('../src/systems/electiveHealth.js');
const { ensurePrevention } = await import('../src/systems/preventiveHealth.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { renderMedicalAndSurgeriesSubtabHtml } = await import('../src/ui/views.js');

const mk = (country, age, year, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = opts.month ?? 6; S.country = country;
  S.money.cash = opts.cash ?? 5000000; S.pacing = 'monthly';
  if (opts.gender) S.player.gender = opts.gender;
  return S;
};
const latest = S => String(S.journal[0]?.text || S.journal[0] || '');

/* 1. Catalogue shape: named procedures, era gates, tiers, and the
      insurance exclusion sentence in the whole quote. */
{
  assert.deepEqual(eh.ELECTIVE_PROCEDURES.map(p => p.id),
    ['laser_eye', 'dental_implant', 'orthodontics', 'hair_transplant', 'rhinoplasty',
     'breast_augmentation', 'liposuction', 'facelift', 'dental_veneers', 'reconstructive'],
    'the elective catalogue is the named ten, fertility not duplicated');
  assert.equal(COUNTRY_IDS.length, 18, 'the game still has 18 countries');
  const S = mk('gbr', 35, 2025, { gender: 'f' });
  S.player.appearance.glasses = true;
  assert.equal(eh.electiveQuote(S, 'laser_eye', {}).words,
    'Laser eye surgery at home at a standard clinic costs 2,400 GBP in all (modelled). Your health cover does not pay for elective work: the whole 2,400 GBP is yours whether or not you hold a policy (modelled exclusion, stated before any money moves). A complication cover add-on would cost 192 GBP and pay 80% of complication or revision treatment up to 1,440 GBP (modelled). Modelled outcome: 94% straightforward, 2% a complication, 4% a revision is needed. A complication is treated at home for about 960 GBP and a revision at home for about 720 GBP (modelled). Counting that risk, the expected cost of this route is 2,448 GBP (modelled). Recovery is 3 days off work (modelled); you have no wage to lose. If it goes well, glasses come off and the glasses bill stops (modelled). First a consultation at a standard clinic for 103 GBP (modelled), paid even if the surgeon then refuses on health grounds; booking opens 1 month after it, a cooling-off period, and the consultation holds for 6 months.',
    'the laser eye quote, exclusion first, is whole');
  /* Era gates in the engine, not only the screen. */
  assert.equal(eh.electiveQuote(mk('egy', 35, 1985), 'laser_eye', {}).words,
    'Not in 1985: laser eye surgery reaches ordinary clinics from 1991 (modelled).',
    'no laser eye surgery in 1985');
  assert.equal(eh.electiveQuote(mk('egy', 35, 1990), 'hair_transplant', {}).refusal,
    'Not in 1990: hair transplant reaches ordinary clinics from 1995 (modelled).',
    'no hair transplant in 1990');
  assert.equal(eh.electiveQuote(mk('egy', 35, 1970), 'dental_implant', {}).refusal,
    'Not in 1970: dental implant (1 tooth) reaches ordinary clinics from 1982 (modelled).',
    'no dental implant in 1970');
  /* Provider tiers move price, risk and wait together. */
  const budget = eh.electiveQuote(S, 'rhinoplasty', { tier: 'budget' });
  const standard = eh.electiveQuote(S, 'rhinoplasty', { tier: 'standard' });
  const premium = eh.electiveQuote(S, 'rhinoplasty', { tier: 'premium' });
  assert.ok(budget.total < standard.total && standard.total < premium.total, 'tiers price in order');
  assert.ok(budget.rates.complication > standard.rates.complication
    && standard.rates.complication > premium.rates.complication, 'cheaper clinic, higher modelled risk');
  assert.deepEqual([budget.waitMonths, standard.waitMonths, premium.waitMonths], [3, 2, 1],
    'waiting lists by tier, measured');
  /* Even with a private policy held, elective work is excluded. */
  S.insurance.health = true; S.medical.healthInsurance = true;
  assert.equal(eh.electiveQuote(S, 'rhinoplasty', {}).total, standard.total,
    'a held policy does not discount elective work');
}

/* 2. Medical travel: exact totals home against abroad, expected
      cost with home-priced risk on both sides, era gate, and the
      no-saving truth where travel eats the difference. */
{
  const U = mk('usa', 35, 2025, { gender: 'm' });
  assert.equal(eh.electiveComparisonWords(U, 'hair_transplant'),
    'At home the exact total is 7,795 USD and the expected cost counting complication and revision risk is 8,107 USD (modelled). In Egypt the exact total is 2,094 USD once flight, stay, follow-up and records are counted, and the expected cost is 2,406 USD (modelled), so the expected saving abroad is 5,701 USD.',
    'the USA against Egypt comparison is whole and measured');
  const abroad = eh.electiveQuote(U, 'hair_transplant', { route: 'abroad' });
  assert.equal(abroad.fee + abroad.travel + abroad.stay + abroad.followUp + abroad.records,
    abroad.total, 'the abroad total is the sum of its named parts');
  assert.deepEqual([abroad.fee, abroad.travel, abroad.stay, abroad.followUp, abroad.records],
    [761, 485, 615, 175, 58], 'abroad parts measured');
  const E = mk('egy', 35, 2025);
  assert.equal(eh.electiveComparisonWords(E, 'hair_transplant'),
    'At home the exact total is 37,455 EGP and the expected cost counting complication and revision risk is 38,953 EGP (modelled). In India the exact total is 77,846 EGP once flight, stay, follow-up and records are counted, and the expected cost is 79,344 EGP (modelled), so the expected saving abroad is −40,391 EGP, which is no saving at all once travel and risk are counted.',
    'from Egypt there is no saving printer: travel and risk eat it, said plainly');
  const old = mk('egy', 35, 1995);
  assert.equal(eh.electiveComparisonWords(old, 'rhinoplasty'),
    'At home the exact total is 2,135 EGP and the expected cost counting complication and revision risk is 2,250 EGP (modelled). Treatment abroad as a priced package is a 2000+ market here, so no abroad quote is offered in 1995 (modelled).',
    'mass medical tourism is era-gated to 2000+');
  assert.equal(eh.bookElective(old, 'rhinoplasty', { route: 'abroad' }).ok, false,
    'the abroad booking refuses before 2000');
}

/* 3. Public route only where real: reconstructive after a recorded
      injury on the NHS with a wait; appearance refused in words. */
{
  const S = mk('gbr', 35, 2025, { gender: 'f' });
  assert.equal(eh.electiveQuote(S, 'reconstructive', {}).words,
    'Reconstructive surgery repairs damage from a recorded injury or illness, and none is on your record (modelled).',
    'no basis, no reconstructive surgery');
  assert.equal(eh.electiveQuote(S, 'rhinoplasty', { route: 'public' }).words,
    'The NHS does not pay for elective rhinoplasty; the public route is for reconstructive work after injury or illness, not appearance (modelled).',
    'the NHS does not carry appearance work');
  S.medical.conditions = [{ id: 'fracture', label: 'Fracture', severity: 'moderate' }];
  assert.equal(eh.electiveQuote(S, 'reconstructive', { route: 'public' }).words,
    'Reconstructive surgery on the public route costs nothing (modelled). The NHS carries reconstructive work here, so you pay nothing and wait 12 months (modelled). Complication treatment on this route is public care, not a bill. Modelled outcome: 86% straightforward, 6% a complication, 8% a revision is needed. A complication is treated at home for about 2,744 GBP and a revision at home for about 2,058 GBP (modelled). Counting that risk, the expected cost of this route is 0 GBP (modelled). Recovery is 21 days off work (modelled); you have no wage to lose. If it goes well, form and function damaged by injury or illness are repaired: looks +1 of a lifetime elective cap of 6 (modelled, so repeat work cannot farm confidence). First a public consultation at no charge (modelled); booking opens 1 month after it, a cooling-off period, and the consultation holds for 6 months.',
    'the NHS reconstructive quote is whole');
  const cash = S.money.cash;
  assert.equal(eh.consultElective(S, 'reconstructive').ok, true, 'public consultation opens');
  assert.equal(S.money.cash, cash, 'the public consultation charges nothing');
  S.month = 7;
  assert.equal(eh.bookElective(S, 'reconstructive', { route: 'public' }).ok, true, 'public booking opens');
  assert.equal(S.money.cash, cash, 'the public route charges the quoted nothing');
  assert.equal(eh.ensureElective(S).bookings[0].duePeriod, 2025 * 12 + 7 + 12,
    'the public wait is 12 months, measured');
}

/* 4. Consultation, cooling-off, refusal, quote = charge, cancel. */
{
  const S = mk('usa', 35, 2025, { gender: 'm' });
  const q = eh.electiveQuote(S, 'hair_transplant', {});
  let cash = S.money.cash;
  assert.equal(eh.bookElective(S, 'hair_transplant', {}).msg,
    'A consultation at a standard clinic comes first, for 146 USD (modelled), and booking opens 1 month after it.',
    'no booking without a consultation');
  assert.equal(S.money.cash, cash, 'the refusal charged nothing');
  assert.equal(eh.consultElective(S, 'hair_transplant').msg,
    'Consultation done for 146 USD (modelled). Booking opens in 1 month, after the cooling-off period.',
    'the consultation charge is the quote');
  assert.equal(cash - S.money.cash, q.consultFee, 'consultation quote = charge');
  assert.equal(eh.bookElective(S, 'hair_transplant', {}).msg,
    'The cooling-off period after your consultation ends in 1 month; booking opens then, not today (modelled).',
    'cooling-off binds the booking');
  S.month = 7;
  cash = S.money.cash;
  assert.equal(eh.bookElective(S, 'hair_transplant', {}).msg,
    'Booked hair transplant for 7,795 USD in all (modelled). The procedure is in September 2025.',
    'the booking charge is the quoted total');
  assert.equal(cash - S.money.cash, q.total, 'booking quote = charge');
  assert.equal(eh.cancelElectiveBooking(S).msg,
    'Booking cancelled: 7,015 USD refunded, 780 USD kept (modelled).',
    'cancel refunds 90%, measured, so booking is no money loop');
  /* Surgeon refusal: age gate free, health gate at consultation. */
  const Y = mk('usa', 19, 2025, { gender: 'm' });
  cash = Y.money.cash;
  assert.equal(eh.consultElective(Y, 'hair_transplant').msg,
    'The surgeon refuses hair transplant under age 21, and you are 19: the result would not hold (modelled).',
    'the age refusal is whole');
  assert.equal(Y.money.cash, cash, 'a knowable refusal charges nothing');
  const H = mk('usa', 35, 2025, { gender: 'm' });
  H.player.vitals.health = 30;
  cash = H.money.cash;
  assert.equal(eh.consultElective(H, 'rhinoplasty').msg,
    'The surgeon refuses rhinoplasty: your health is 30/100, and elective work waits until it is stronger (modelled). The consultation fee of 195 USD stands (modelled).',
    'the health refusal is whole');
  assert.equal(cash - H.money.cash, 195, 'only the consultation fee stands');
  const minor = mk('usa', 16, 2025);
  assert.equal(eh.consultElective(minor, 'rhinoplasty').msg,
    'Elective treatment is adult-only, and you are 16 (modelled).', 'minors are refused');
}

/* 5. Outcomes on the tick: success removes glasses, complication
      is treated at home with the add-on paying first, revision is
      an open record booked and paid at home prices. Seeds are
      searched, amounts are the quoted ones. */
{
  const runOutcome = want => {
    for (let seed = 1; seed < 600; seed++) {
      const S = mk('usa', 35, 2025, { gender: 'm', seed });
      if (!eh.consultElective(S, 'hair_transplant').ok) continue;
      S.month = 7;
      const booked = eh.bookElective(S, 'hair_transplant', { route: 'abroad', addon: true });
      if (!booked.ok) continue;
      const cashAfterBook = S.money.cash;
      const looksBefore = S.player.vitals.looks;
      S.month = 8;
      eh.tickElectiveMonthly(S);
      const E = eh.ensureElective(S);
      if (E.history[0]?.outcome === want)
        return { S, E, cashAfterBook, looksBefore, seed };
    }
    throw new Error(`no seed produced ${want}`);
  };
  const okRun = runOutcome('success');
  assert.equal(okRun.S.money.cash, okRun.cashAfterBook, 'a straightforward result charges nothing more');
  assert.equal(okRun.E.confidenceTotal, 3, 'the quoted looks gain lands once, measured');
  assert.ok(latest(okRun.S).includes('Hair transplant in Egypt went well (modelled)'),
    'the success journal names the place');
  const comp = runOutcome('complication');
  /* Home complication price 3,118 USD; the add-on cap on the cheap
     abroad fee is 457 USD, so 2,661 USD is the player's. */
  assert.equal(comp.cashAfterBook - comp.S.money.cash, 2661,
    'complication treated at home prices, add-on share first, measured');
  assert.equal(comp.E.confidenceTotal, 1.5, 'a complication lands half the quoted gain');
  assert.ok(latest(comp.S).includes('treated at home for 3,118 USD, the complication cover paid 457 USD and you paid 2,661 USD'),
    'the complication journal names home treatment and the split');
  const rev = runOutcome('revision');
  assert.equal(rev.E.revision.youPay, 1882, 'revision at home prices less the add-on cap, measured');
  assert.equal(eh.bookElectiveRevision(rev.S).msg,
    'The revision can be booked from October 2025; healing comes first (modelled).',
    'the revision waits for healing');
  rev.S.month = 10;
  const cash = rev.S.money.cash;
  assert.equal(eh.bookElectiveRevision(rev.S).msg, 'Revision done for 1,882 USD (modelled).',
    'the revision charge is the quoted home price');
  assert.equal(cash - rev.S.money.cash, 1882, 'revision quote = charge');
  assert.equal(rev.E.confidenceTotal, 3, 'the gain lands with the revision, not before');
  /* Laser success takes the glasses off every record. */
  for (let seed = 1; seed < 600; seed++) {
    const S = mk('gbr', 35, 2025, { gender: 'f', seed });
    S.player.appearance.glasses = true;
    ensurePrevention(S).senses.glasses = true;
    if (!eh.consultElective(S, 'laser_eye').ok) continue;
    S.month = 7; eh.bookElective(S, 'laser_eye', {});
    S.month = 9; eh.tickElectiveMonthly(S);
    if (eh.ensureElective(S).history[0]?.outcome !== 'success') continue;
    assert.equal(S.player.appearance.glasses, false, 'glasses come off the appearance record');
    assert.equal(ensurePrevention(S).senses.glasses, false, 'glasses come off the senses record');
    assert.equal(S.medical.eyesight.needsGlasses, false, 'the eyesight record agrees');
    break;
  }
}

/* 6. Recovery and sick pay: functional treatment uses the real
      sick-day allowance; planned appearance recovery is leave. */
{
  const G = mk('gbr', 35, 2025, { gender: 'f' });
  G.career.employed = true;
  G.career.job = { monthlyGross: 3000, title: 'Clerk', track: 'business', actionState: { leaveLog: [], lastAskYear: {} } };
  ensurePrevention(G).senses.dental = 50;
  assert.ok(eh.electiveQuote(G, 'dental_implant', {}).words.includes(
    'Recovery is 5 days off work (modelled): 5 days paid from your sick days and 0 days unpaid, about 0 GBP less pay (modelled).'),
    'functional recovery reads the sick-day allowance');
  const U = mk('usa', 35, 2025, { gender: 'm' });
  U.career.employed = true;
  U.career.job = { monthlyGross: 6000, title: 'Clerk', track: 'business', actionState: { leaveLog: [], lastAskYear: {} } };
  assert.ok(eh.electiveQuote(U, 'rhinoplasty', {}).words.includes(
    'Recovery is 14 days off work (modelled), taken as leave, not sick pay, because the procedure is elective: about 2,240 USD less pay if the leave is unpaid (modelled).'),
    'appearance recovery is leave, priced');
  /* The deduction actually lands on the tick, once. */
  for (let seed = 1; seed < 600; seed++) {
    const S = mk('usa', 35, 2025, { gender: 'm', seed });
    S.career.employed = true;
    S.career.job = { monthlyGross: 6000, title: 'Clerk', track: 'business', actionState: { leaveLog: [], lastAskYear: {} } };
    if (!eh.consultElective(S, 'rhinoplasty').ok) continue;
    S.month = 7; eh.bookElective(S, 'rhinoplasty', {});
    const cash = S.money.cash;
    S.month = 9; eh.tickElectiveMonthly(S);
    if (eh.ensureElective(S).history[0]?.outcome !== 'success') continue;
    assert.equal(cash - S.money.cash, 2240, 'unpaid recovery days are charged once, measured');
    eh.tickElectiveMonthly(S);
    assert.equal(cash - S.money.cash, 2240, 'the tick does not charge recovery twice');
    break;
  }
}

/* 7. Anti-farm: repeats cost more, risk more, gain less, and the
      lifetime caps and confidence pool bind. Finance is the bank
      loan only. Old saves heal. */
{
  const S = mk('usa', 35, 2025, { gender: 'm' });
  const first = eh.electiveQuote(S, 'hair_transplant', {});
  eh.ensureElective(S).counts.hair_transplant = 1;
  const second = eh.electiveQuote(S, 'hair_transplant', {});
  assert.equal(second.total, 10525, 'a repeat costs 35% more, measured');
  assert.equal(Math.round(second.rates.complication * 1000) / 10, 6,
    'a repeat carries 50% more complication risk, measured');
  assert.equal(second.gain, 1.5, 'a repeat gains half the confidence, measured');
  eh.ensureElective(S).counts.hair_transplant = 3;
  assert.equal(eh.electiveQuote(S, 'hair_transplant', {}).refusal,
    'The surgeon refuses another hair transplant: the modelled lifetime limit here is 3 procedures, and repeat work only adds risk.',
    'the lifetime cap refuses in words');
  const capped = mk('usa', 35, 2025, { gender: 'f' });
  eh.ensureElective(capped).confidenceTotal = 6;
  assert.equal(eh.electiveQuote(capped, 'rhinoplasty', {}).gain, 0,
    'the confidence pool is capped at 6 in a lifetime');
  /* Cooling-off between procedures. */
  const cooled = mk('usa', 35, 2025, { gender: 'm' });
  eh.ensureElective(cooled).lastProcedurePeriod = 2025 * 12 + 4;
  assert.equal(eh.electiveQuote(cooled, 'rhinoplasty', {}).refusal,
    'Cooling-off after your last elective procedure: new elective work opens in 4 months (modelled 6-month gap, so one result settles before the next is sold).',
    'the six-month cooling-off is whole');
  /* Finance through the existing personal loan only. */
  const F = mk('usa', 35, 2025, { gender: 'm', cash: 1000 });
  F.career.employed = true;
  F.career.job = { monthlyGross: 6000, title: 'Clerk', track: 'business' };
  assert.equal(eh.electiveFinanceQuote(F, 'hair_transplant', {}).words,
    'Finance is the existing bank personal loan only: borrow the 6,795 USD shortfall over 3 years at 8.9% and repay 216 USD a month, 7,776 USD in all (modelled). The money lands in cash and the booking is still charged at the quoted total.',
    'the finance quote is whole and measured');
  const borrowed = eh.borrowForElective(F, 'hair_transplant', {});
  assert.equal(borrowed.ok, true, borrowed.msg);
  assert.equal(F.money.cash, 7795, 'the loan lands the exact shortfall in cash');
  assert.equal(F.money.loans.length, 1, 'one ordinary bank loan record, no clinic ledger');
  /* Old-save repair: string, array and half-written records heal. */
  for (const bad of ['x', [], { bookings: 'no', counts: { hair_transplant: 99, bogus: 2 }, confidenceTotal: 99 }]) {
    const O = mk('usa', 35, 2025, { gender: 'm' });
    O.medical.elective = bad;
    const E = eh.ensureElective(O);
    assert.ok(Array.isArray(E.bookings) && E.confidenceTotal <= 6, 'a malformed elective record heals');
    assert.ok(eh.electiveQuote(O, 'rhinoplasty', {}).words.includes('modelled'),
      'the quote still renders on a healed save');
  }
}

/* 8. Player-reachable: the Medical tab carries the elective card,
      the exclusion, and no instant elective operations rows. */
{
  const S = mk('usa', 35, 2025, { gender: 'm' });
  const html = renderMedicalAndSurgeriesSubtabHtml(S);
  assert.ok(html.includes('Elective treatment, appearance and treatment abroad'), 'the card is on the Medical tab');
  assert.ok(html.includes('your health cover does not pay for elective work'), 'the exclusion is on the screen');
  assert.ok(html.includes('Cosmetic surgery, laser eye surgery, dental implants, orthodontics and hair transplants are elective surgery'),
    'the named procedures are on the screen');
  assert.ok(html.includes('data-action="elective"'), 'elective buttons are wired');
  assert.ok(!html.includes('data-id="lasik"'), 'the instant laser row is gone from operations');
  assert.ok(html.includes('Rhinoplasty'), 'rhinoplasty prints as its name in the elective card');
}

console.log('Weak34-C elective health: catalogue, consultation and cooling-off, insurance exclusion, public reconstructive route, medical-travel exact and expected totals, outcomes, recovery sick pay, anti-farm caps, bank-loan finance and old-save repair all hold.');
