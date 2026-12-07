// v676ci - A TENANT OUT OF WORK CAN TAKE A JOB AT HIS OWN SHOP IN THAT CITY.
// Main's five rules (7 Dec, 11:26 AM): one writer for her state; reversible with the actual balance; the affordability line
// keeps telling the truth even when awkward; one diary line naming the shop and the person; the wage is the shop's going
// wage and the payroll moves by exactly that, with nothing else about the shop changed.
// This test pins the whole slice on a fixture (not his save): the gate, the hire, the instalment the month then takes, the
// payroll moving by exactly the wage, the let-go putting her back where she was, and a tenancy ending taking the job with it.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { normalizeLandlordState, landlordRentForMonth, tenancyArrearsInstalmentLocal, tenantArrearsLocal, rentNetOfManagement, endTenancy, tenancyOverLine } from '../src/systems/propertyLandlord.js';
import { shopVacancy, tenantHireCandidates, hireTenantAtShop, letTenantGoFromShop, tenantShopJob } from '../src/systems/tenantShopHiring.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

/* A Cairo flat at a rent the shop's wage carries, a tenant out of work, and one cafe in the same city with two on the rota. */
function scene({ shopCity = 'Cairo', arrears = 1000, jobLost = true, rent = 400 } = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 11, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28;
  const v = 900000;
  const p = { id: 'prop_t', name: 'Test Flat', shape: 'apartment', country: 'egy', city: 'Cairo', valueLocal: v, nativeValue: v, valueYear: 1998,
    conditionPct: 80, rentedOut: true, tenantMode: 'long_term', areaM2: 90, rooms: 3, footprintM2: 90 };
  S.housing.properties = [p]; S.housing.currentHomeId = 'elsewhere';
  const st = normalizeLandlordState(S, p);
  st.tenant = { personId: 'tp', name: 'Sophie Turner', jobTitle: 'Driver', employer: 'Clinic', monthlyIncomeNative: 0, reliability: 95,
    relationship: 55, monthsHere: 20, lateMonths: 0, arrearsLocal: arrears, arrearsNoted: true, jobLost, graceMonthsLeft: 0, eviction: null };
  st.lease = { termMonths: 12, monthsLeft: 9, count: 1, renewalOffered: false, rentNative: rent, signedYear: 1998, legacyRentFrozen: { year: 1998, month: 5 } };
  p.nativeMonthlyRent = rent;
  S.people = { tp: { id: 'tp', firstName: 'Sophie', fullName: 'Sophie Turner', alive: true, age: 33, role: 'tenant',
    nationality: 'gbr', residenceCountry: 'egy', career: { title: 'Driver', employer: 'Clinic', wageModel: 1, monthlyIncomeLocal: 0 }, rel: {}, traits: {} } };
  S.career ??= {};
  S.career.businesses = [{ id: 'biz_t', name: 'Test Cafe', typeId: 'cafe', city: shopCity, country: 'egy', level: 1, dead: false,
    staff: [{ id: 'e1', name: 'Chef One', role: 'chef', wageLocal: 2000, skill: 60, hoursPerWeek: 40 },
            { id: 'e2', name: 'Waiter One', role: 'waiter', wageLocal: 1200, skill: 50, hoursPerWeek: 40 }] }];
  S.journal = []; S.sceneQueue = []; S.activeScene = null;
  return { S, p, t: st.tenant, biz: S.career.businesses[0] };
}
const payroll = biz => (biz.staff || []).reduce((n, e) => n + (Number(e.wageLocal) || 0), 0);
const month = (S, p) => { landlordRentForMonth(S, p); S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } };

/* (1) THE GATE: same city, out of work, a shop of his with a role. Nothing else qualifies. */
{
  const { S, p, biz } = scene();
  const v = shopVacancy(S, biz);
  assert.equal(v.role, 'barista', 'the role is the one the shop has fewest of, in the cafe\'s own role order');
  assert.equal(v.wageNative, 1600, 'and where nobody holds it yet, the wage is the shop\'s own average');
  assert.deepEqual(tenantHireCandidates(S, p).map(c => c.biz.id), ['biz_t']);
  const far = scene({ shopCity: 'Alexandria' });
  assert.deepEqual(tenantHireCandidates(far.S, far.p), [], 'a shop in another city cannot take her');
  assert.equal(hireTenantAtShop(far.S, 'prop_t', 'biz_t').ok, false, 'and the hire refuses');
  const working = scene({ jobLost: false });
  assert.deepEqual(tenantHireCandidates(working.S, working.p), [], 'a tenant with work is not looking');
}

/* (2) THE HIRE: one writer. Her pay, her employer, her flag and her staff row move together; the balance does not move. */
{
  const { S, p, t, biz } = scene();
  const before = payroll(biz);
  const balBefore = tenantArrearsLocal(S, p, t);
  const r = hireTenantAtShop(S, 'prop_t', 'biz_t');
  assert.equal(r.ok, true);
  assert.equal(t.jobLost, false, 'she is working');
  assert.equal(t.hiredShopId, 'biz_t');
  assert.equal(S.people.tp.career.employer, 'Test Cafe');
  assert.equal(S.people.tp.career.monthlyIncomeNative, 1600, 'her pay lives on the person, once, in the money the card reads');
  assert.equal(S.people.tp.career.monthlyIncomeLocal, 1600, 'and in the player\'s money beside it');
  assert.equal(biz.staff.length, 3);
  const row = biz.staff.find(e => e.fromTenancyPropId === 'prop_t');
  assert.ok(row && row.name === 'Sophie Turner' && row.wageLocal === 1600, 'her row carries her and the shop wage');
  assert.equal(payroll(biz) - before, 1600, 'the payroll moves by exactly that wage, nothing else');
  assert.equal(tenantArrearsLocal(S, p, t), balBefore, 'the balance she owes is not touched by hiring her');
  const line = S.journal[0].text;
  assert.ok(/Sophie Turner/.test(line) && /Test Cafe/.test(line), 'one line, naming the person and the shop');
  assert.equal(tenantShopJob(S, p).wageNative, 1600, 'the card reads where she works and for how much');
}

/* (3) THE MONTH: a hired tenant who pays the rent pays the instalment, exactly, and the balance falls by exactly it. */
{
  const { S, p, t } = scene();
  const inst = tenancyArrearsInstalmentLocal(S, p);
  assert.ok(inst > 0);
  hireTenantAtShop(S, 'prop_t', 'biz_t');
  const dropAmounts = [];
  for (let i = 0; i < 24; i++) {
    const before = tenantArrearsLocal(S, p, t);
    month(S, p);
    const after = tenantArrearsLocal(S, p, t);
    if (after < before) { dropAmounts.push(before - after); assert.equal(before - after, Math.min(inst, before), 'a paid month takes exactly the instalment, and the last month takes what is left'); }
  }
  assert.deepEqual(dropAmounts.slice(0, 6), [176, 176, 176, 176, 176, 120], 'six paid months clear a 1,000 balance at 176 a month, the last taking the 120 left');
  assert.equal(tenantArrearsLocal(S, p, t), 0, 'the balance clears at the instalment a month');
}

/* (4) LET GO: back where she was, and the balance is the balance it actually has. */
{
  const { S, p, t, biz } = scene();
  const before = payroll(biz);
  hireTenantAtShop(S, 'prop_t', 'biz_t');
  for (let i = 0; i < 3; i++) month(S, p);
  const balAtLetGo = tenantArrearsLocal(S, p, t);
  const r = letTenantGoFromShop(S, 'biz_t', 'prop_t');
  assert.equal(r.ok, true);
  assert.equal(biz.staff.length, 2, 'her row is gone');
  assert.equal(payroll(biz), before, 'and the payroll is back to exactly what it was');
  assert.equal(t.jobLost, true, 'she is out of work again');
  assert.equal(t.hiredShopId, undefined);
  assert.equal(S.people.tp.career.monthlyIncomeNative, 0, 'her pay is back to what it was');
  assert.equal(S.people.tp.career.monthlyIncomeLocal, 0, 'in both moneys');
  assert.equal(S.people.tp.career.title, 'Driver');
  assert.equal(tenantArrearsLocal(S, p, t), balAtLetGo, 'and the balance is whatever it actually reached');
  const line = S.journal[0].text;
  assert.ok(/Sophie Turner/.test(line) && /Test Cafe/.test(line), 'one line, naming the person and the shop');
}

/* (5) A TENANCY THAT ENDS TAKES THE JOB WITH IT: the shop never pays someone who no longer lives there. */
{
  const { S, p, biz } = scene();
  hireTenantAtShop(S, 'prop_t', 'biz_t');
  assert.equal(biz.staff.length, 3);
  endTenancy(S, p, 'left');
  assert.equal(biz.staff.length, 2, 'the staff row left with the tenancy');
  assert.equal(payroll(biz), 3200, 'and the payroll with it');
}

/* (6) THE AFFORDABILITY LINE STAYS TRUE WHEN THE WAGE CANNOT CARRY THE RENT: the hire is allowed, and the card keeps saying
   the rent is over the line rather than pretending the job fixed it. */
{
  const { S, p, t } = scene({ rent: 12000, arrears: 1000 });
  const r = hireTenantAtShop(S, 'prop_t', 'biz_t');
  assert.equal(r.ok, true, 'the shop still takes her on');
  const line = tenancyOverLine(S, p, t);
  assert.equal(line.payLocal, 1600);
  assert.equal(line.over, true, 'and the rent is still over her pay');
  const balBefore = tenantArrearsLocal(S, p, t);
  month(S, p);
  assert.ok(tenantArrearsLocal(S, p, t) >= balBefore, 'so the balance does not fall on a wage that cannot carry it');
}
console.log('v676ci hire-tenant-at-shop: ok');
