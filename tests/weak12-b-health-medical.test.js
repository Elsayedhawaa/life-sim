/* Weak12 slice B: health/medical tester depth.
   Genuine bugs found and fixed:
   - treatment bills converted a 2026 USD price at the played year's
     exchange rate (1970 USA paid the 2026 bill; 1970 Egypt 3,698 EGP);
     now era-scaled, 2026 figures unchanged.
   - staff treatment discount missing from the private checkup price
     the Medical tab said already included it.
   - minor treatment quote returned coverPays 0 at 0% (bill nobody
     paid) and Medical copy said a minor's serious illness is charged
     in full; parents/public carry it.
   - relative accident bill read the player's own quote: minor player
     offered an adult relative's bill at 0, staff discount covered
     family, pay choice had no cash gate.
   - surgery era gate lived only in the view for one procedure (1965
     LASIK bookable); insured surgery charged full list fee.
   - health/home/building cover bought and cancelled inside one month
     was free (claim/treatment discount, no premium ever billed).
   - building claim inside the excess read as "no cover" and advised
     buying cover already held; claim journal named current cover,
     not cover at damage.
   - diagnosis card cash-gated public treatment and gave no reason
     when cover changed after pricing.
   Egypt 2026 anchors unchanged; modelled figures labelled in copy.
   Run directly: node tests/weak12-b-health-medical.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const hd = await import('../src/systems/healthDirectorEngine.js');
const mort = await import('../src/systems/mortalityModel.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const npc = await import('../src/systems/npcHealthLife.js');
const prop = await import('../src/systems/propertyLandlord.js');
const views = await import('../src/ui/views.js');

function mk(country = 'egy', age = 35, year = 2026) {
  const s = createNewLifeState({ country, seed: 7 });
  ensureExtendedState(s);
  s.player.age = age; s.year = year; s.month = 6; s.money.cash = 10000000;
  return s;
}
const heart = { id: 'heart_disease', label: 'Coronary Heart Disease', managed: false, sinceYear: 2026 };

/* Era pricing: 2026 anchor unchanged, past years era-scaled. */
{
  const now = mort.treatmentCostQuote(mk('egy', 50, 2026), heart, 'private');
  assert.equal(now.fullBill, 474555, `Egypt 2026 treatment anchor unchanged, got ${now.fullBill}`);
  const egy1970 = mort.treatmentCostQuote(mk('egy', 50, 1970), heart, 'private');
  assert.equal(egy1970.fullBill, 1054,
    `Egypt 1970 treatment is era money, not 3,698 EGP, got ${egy1970.fullBill}`);
  const usa1970 = mort.treatmentCostQuote(mk('usa', 50, 1970), heart, 'private');
  const usa2026 = mort.treatmentCostQuote(mk('usa', 50, 2026), heart, 'private');
  assert.equal(usa2026.fullBill, 8500, 'USA 2026 anchor unchanged');
  assert.ok(usa1970.fullBill > 500 && usa1970.fullBill < 2000,
    `USA 1970 treatment deflated from the 2026 price, got ${usa1970.fullBill}`);
  /* quote = charge on both routes, insured and not */
  for (const care of ['private', 'public']) {
    const s = mk('egy', 50, 2026); s.insurance.health = true; s.medical.healthInsurance = true;
    s.medical.conditions = [{ ...heart }];
    const q = mort.treatmentCostQuote(s, s.medical.conditions[0], care);
    const cash0 = s.money.cash;
    const r = mort.runDiseaseTreatment(s, 'heart_disease', care);
    assert.ok(r.ok, `${care} treatment runs: ${r.msg}`);
    assert.equal(cash0 - s.money.cash, q.youPay, `${care} charge equals quoted youPay ${q.youPay}`);
    assert.equal(q.coverPays + q.youPay, q.routeBill, `${care} quote parts add up`);
  }
}

/* Staff private checkup discount; public route unchanged. */
{
  const s = mk(); s.career.employed = true; s.career.job = { track: 'medicine', title: 'Doctor' };
  assert.equal(hd.hospitalVisitCost(s, 'private'), 125,
    `staff private checkup is a quarter of the 500 EGP list fee, got ${hd.hospitalVisitCost(s, 'private')}`);
  assert.equal(hd.hospitalVisitCost(s, 'public'), 15, 'staff discount does not cut the public route');
  const cash0 = s.money.cash;
  assert.ok(hd.visitHospitalCheckup(s, 'private').ok, 'staff checkup runs');
  assert.equal(cash0 - s.money.cash, 125, 'staff checkup charge equals the quoted price');
}

/* Minor quote adds up and Medical copy agrees. */
{
  const q = mort.treatmentCostQuote(mk('egy', 15), { id: 'leukemia', label: 'Leukemia' }, 'private');
  assert.equal(q.youPay, 0, 'minor pays nothing');
  assert.equal(q.coverPays, q.routeBill, 'parents/public carry the whole route bill');
  assert.equal(q.coverShare, 1, 'minor cover share is the whole bill');
  const s = mk('egy', 15); s.medical.conditions = [{ id: 'leukemia', label: 'Leukemia', managed: false, sinceYear: 2026 }];
  const html = views.renderMedicalAndSurgeriesSubtabHtml(s);
  assert.ok(html.includes('checkups, lab tests, prescriptions and treatment are covered for you while you are under 18, with no bill of your own.'),
    'Medical copy says minor treatment is covered');
  assert.ok(!html.includes('a serious illness is charged in full'),
    'Medical copy no longer charges a minor in full');
}

/* Diagnostic fee owner: era-scaled, quote = charge. */
{
  const item = { id: 'bp_check', label: 'Blood Pressure Check', costEGP: 100 };
  assert.equal(hd.diagnosticFeeLocal(mk('egy', 35, 2026), 'test', item), 112,
    'Egypt 2026 diagnostic fee unchanged');
  const old = hd.diagnosticFeeLocal(mk('egy', 35, 1970), 'test', item);
  assert.ok(old >= 1 && old < 112, `Egypt 1970 diagnostic fee is era money, got ${old}`);
  const s = mk('egy', 35, 2026); s.medical.conditions = [{ id: 'hypertension', label: 'Hypertension', managed: false }];
  const cash0 = s.money.cash;
  assert.ok(hd.runDiagnosticTestOrMed(s, 'test', 'bp_check').ok, 'bp check runs');
  assert.equal(cash0 - s.money.cash, 112, 'diagnostic charge equals the fee owner figure');
}

/* Relative bill: never zero for a minor player, no staff discount. */
{
  const minor = npc.relativeTreatmentBillLocal(mk('egy', 16));
  assert.ok(minor.bill > 0, `relative bill for a minor player is real money, got ${minor.bill}`);
  assert.equal(minor.covered, false, 'no cover, no cover claim');
  const staff = mk(); staff.career.employed = true; staff.career.job = { track: 'medicine', title: 'Doctor' };
  const plain = npc.relativeTreatmentBillLocal(mk());
  assert.equal(npc.relativeTreatmentBillLocal(staff).bill, plain.bill,
    'staff treatment does not discount a relative bill');
  const insured = mk(); insured.insurance.health = true;
  const q = npc.relativeTreatmentBillLocal(insured);
  assert.equal(q.covered, true, 'private policy covers family bill');
  assert.ok(q.bill < plain.bill, 'insured family bill is lower');
  const old = npc.relativeTreatmentBillLocal(mk('egy', 35, 1970));
  assert.ok(old.bill >= 1 && old.bill < plain.bill, `relative bill era-scaled, got ${old.bill}`);
}

/* Surgery era gate in the engine; cover pays on treatment surgery. */
{
  const s = mk('egy', 30, 1965);
  s.medical.conditions = [{ id: 'myopia', label: 'Myopia', managed: false }];
  const r = cls.undergoSurgeryOrFertility(s, 'surgery', 'lasik');
  assert.equal(r.ok, false, '1965 LASIK refused');
  assert.equal(r.msg, 'Not in 1965: LASIK Eye Surgery reaches clinics from 1991.',
    'era refusal names the year it reaches clinics');
  assert.equal(s.money.cash, 10000000, 'era refusal charges nothing');

  const ins = mk('egy', 30, 2026);
  ins.insurance.health = true; ins.medical.healthInsurance = true;
  ins.medical.conditions = [{ id: 'gallstones', label: 'Gallstones', managed: false }];
  const surg = { id: 'gallbladder', label: 'Gallbladder Removal', baseCostEGP: 35000, cures: ['gallstones'] };
  const quote = cls.surgeryQuoteLocal(ins, surg);
  assert.equal(quote.full, 35000, 'Egypt 2026 surgery list fee unchanged');
  assert.equal(quote.youPay, 8750, 'private policy leaves a quarter of the surgery fee');
  const cash0 = ins.money.cash;
  assert.ok(cls.undergoSurgeryOrFertility(ins, 'surgery', 'gallbladder').ok, 'insured surgery runs');
  assert.equal(cash0 - ins.money.cash, quote.youPay, 'surgery charge equals the quote');

  const cosmetic = cls.surgeryQuoteLocal(ins,
    { id: 'rhinoplasty', label: 'Rhinoplasty', baseCostEGP: 55000, cosmetic: true, cures: [] });
  assert.equal(cosmetic.coverPays, 0, 'cover does not pay for cosmetic work');
  assert.equal(cosmetic.youPay, cosmetic.full, 'cosmetic fee charged in full');
}

/* Cover bought and cancelled inside one month still bills a premium. */
{
  const s = mk();
  const cash0 = s.money.cash;
  assert.ok(cls.toggleInsurancePolicy(s, 'health').ok, 'health cover on');
  assert.equal(s.money.cash, cash0, 'no charge until settlement or cancellation');
  assert.ok(cls.toggleInsurancePolicy(s, 'health').ok, 'health cover off same month');
  assert.equal(cash0 - s.money.cash, 770,
    `one month premium charged on same-month cancellation, got ${cash0 - s.money.cash}`);
  /* rebuy and cancel again same month: never billed twice for it */
  assert.ok(cls.toggleInsurancePolicy(s, 'health').ok, 'health cover on again');
  assert.ok(cls.toggleInsurancePolicy(s, 'health').ok, 'health cover off again');
  assert.equal(cash0 - s.money.cash, 770, 'same month premium charged once only');
}

/* Building claim: excess words, journal cover label, cancel charge. */
{
  const s = mk();
  const home = { id: 'p1', name: 'Flat', kind: 'apartment', country: 'egy',
    valueInPlayerMoney: 2000000, nativeValue: 2000000, conditionPct: 90,
    ownerOccupied: true,
    landlord: { tenant: null, deposit: { months: 0, amountLocal: 0, held: false },
      lease: { termMonths: 12, monthsLeft: 12, count: 0 }, damage: [] } };
  s.housing.properties = [home];
  assert.ok(prop.setPropertyInsurance(s, 'p1', 'full').ok, 'full cover chosen');
  const dmg = prop.recordHomeAccident(s, home, 'burst_pipe');
  const claim = prop.insuranceClaimFor(s, home, dmg);
  assert.equal(claim, 35100, `full cover claim on 40,000 repair, got ${claim}`);
  assert.ok(prop.setPropertyInsurance(s, 'p1', 'basic').ok, 'downgrade same month');
  const cash0 = s.money.cash;
  const fix = prop.fixDamage(s, 'p1', dmg.id, 'full');
  assert.ok(fix.ok, `fix runs: ${fix.msg}`);
  assert.equal(cash0 - s.money.cash, 4900, 'net repair charge is the quoted share');
  assert.ok(s.journal.some(j => (j.text || '').includes(
    'Insurance claim paid: your full cover on Flat paid 35,100 EGP')),
    'claim journal names the cover at damage, not the downgraded cover');

  const small = { id: 'd9', label: 'Leak', costLocal: 1500, status: 'open',
    year: 2026, month: 6, coverAtDamage: 'basic' };
  const words = prop.insuranceClaimWords(s, home, small);
  assert.equal(words,
    'Basic cover pays nothing on this one: the repair is inside the first 2,000 EGP you pay yourself (the excess), so a proper fix is your bill in full.',
    'excess-eaten claim names the excess, not missing cover');

  const s2 = mk();
  const home2 = { ...home, id: 'p2', landlord: { tenant: null,
    deposit: { months: 0, amountLocal: 0, held: false }, lease: {}, damage: [] } };
  delete home2.insurance;
  s2.housing.properties = [home2];
  const before = s2.money.cash;
  assert.ok(prop.setPropertyInsurance(s2, 'p2', 'full').ok, 'full cover on second home');
  const cancel = prop.setPropertyInsurance(s2, 'p2', 'none');
  assert.ok(cancel.ok, 'cancel same month');
  assert.equal(before - s2.money.cash, 375,
    `building premium for the held month charged on cancellation, got ${before - s2.money.cash}`);
  assert.ok(cancel.msg.includes('The premium for the month full cover was held, 375 EGP, is charged now.'),
    'cancellation message names the held-month premium');
}

/* Diagnosis card: public treatment open without cash, stale quote explained. */
{
  const s = mk('egy', 40, 2026); s.money.cash = 0;
  s.medical.conditions = [{ id: 'heart_disease', label: 'Coronary Heart Disease',
    managed: false, sinceYear: 2026, stage: 'stable' }];
  const scene = hd.buildDiagnosisScene(s,
    { conditionId: 'heart_disease', sinceYear: 2026, year: 2026, country: 'egy' });
  assert.ok(scene, 'diagnosis scene builds');
  const [priv, pub] = scene.choices;
  assert.equal(priv.available(s), false, 'private treatment locked without cash');
  assert.equal(pub.available(s), true, 'public treatment not turned away for cash');
  assert.equal(typeof priv.lockReason, 'function', 'locked choice carries its reason');
  s.insurance.health = true; s.medical.healthInsurance = true;
  assert.equal(pub.available(s), false, 'stale priced card locks after cover changes');
  assert.equal(pub.lockReason(s),
    'Your cover changed since this card was priced, so its figure is stale. Use the Medical tab, where the price is current.',
    'stale quote lock reason is plain and exact');
}

console.log('weak12-b-health-medical: all assertions passed (era treatment/diagnostic/relative pricing with 2026 anchors unchanged, staff checkup, minor quote/copy, surgery era+cover, same-month insurance premium, building excess/claim words, diagnosis public gate)');
