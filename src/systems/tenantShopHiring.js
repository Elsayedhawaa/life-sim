/* ============================================================================
   v676ci - A TENANT OUT OF WORK CAN TAKE A JOB AT HIS OWN SHOP IN THAT CITY.
   The tenancy and the shop are two things the player already owns, and the same
   person can stand in both. This module is the ONE WRITER for that: her pay, her
   employer, her out-of-work flag and her staff row move together or not at all.
   The arrears balance is never recomputed here - it belongs to the receivable -
   so letting her go puts her back exactly where she was, with the balance she
   actually has. The wage is the shop's own going wage, and the payroll moves by
   it because the payroll is read off the staff rows.
   ========================================================================== */
import { nextId, recordJournal } from '../core/schema.js';
import { clamp } from '../core/rng.js';
import { formatMoney } from '../data/countries.js';
import { convertCurrency } from '../data/economy.js';
import { staffRolesForType } from './businessStaff.js';
import { normalizeLandlordState, tenantArrearsLocal } from './propertyLandlord.js';

const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

/* THE SHOP'S OWN GOING WAGE. The role she takes is the one the shop has fewest of; the wage is what the shop already pays
   that role, and where nobody holds it yet, the shop's own average wage. No table, no negotiation, nothing invented. */
export function shopVacancy(S, biz) {
  if (!biz || biz.dead) return null;
  const staff = Array.isArray(biz.staff) ? biz.staff : [];
  if (!staff.length) return null;
  const roles = (staffRolesForType(biz.typeId || biz) || []).filter(r => r !== 'manager');
  if (!roles.length) return null;
  const count = r => staff.filter(e => same(e.role, r)).length;
  const role = roles.slice().sort((a, b) => count(a) - count(b))[0];
  const paid = staff.filter(e => same(e.role, role)).map(e => Number(e.wageLocal) || 0).filter(w => w > 0);
  const mean = Math.round(staff.reduce((n, e) => n + (Number(e.wageLocal) || 0), 0) / staff.length);
  const wageNative = paid.length ? Math.round(paid.reduce((a, b) => a + b, 0) / paid.length) : mean;
  return wageNative > 0 ? { biz, role, wageNative } : null;
}

/* Same city, same country, the shop has a role, and she is out of work. Nothing else qualifies. */
export function tenantHireCandidates(S, prop) {
  const st = prop && normalizeLandlordState(S, prop);
  const t = st && st.tenant;
  if (!t || !t.jobLost || t.eviction) return [];
  return (((S.career && S.career.businesses) || []))
    .filter(b => b && !b.dead && same(b.city, prop.city) && (b.country || S.country) === (prop.country || S.country))
    .map(b => shopVacancy(S, b))
    .filter(Boolean);
}

/* Where she works, for the card: the shop and the wage she is on, or null. */
export function tenantShopJob(S, prop) {
  const st = prop && normalizeLandlordState(S, prop);
  const t = st && st.tenant;
  if (!t || t.jobLost || !t.hiredShopId) return null;
  const biz = ((S.career && S.career.businesses) || []).find(b => b && b.id === t.hiredShopId);
  if (!biz) return null;
  return { biz, role: t.jobTitle || '', wageNative: Number(t.monthlyIncomeNative) || 0, wageLocal: Number(t.monthlyIncomeLocal) || 0 };
}

export function hireTenantAtShop(S, propId, bizId) {
  const prop = ((S.housing && S.housing.properties) || []).find(p => p.id === propId);
  const st = prop && normalizeLandlordState(S, prop);
  const t = st && st.tenant;
  const biz = ((S.career && S.career.businesses) || []).find(b => b && b.id === bizId);
  if (!prop || !t) return { ok: false, msg: 'There is no tenant at that home.' };
  if (!biz) return { ok: false, msg: 'That shop is not yours.' };
  if (!t.jobLost) return { ok: false, msg: `${t.name} already has work.` };
  if (t.eviction) return { ok: false, msg: 'An forcing out is running; the rental contract has to be settled first.' };
  if (!same(biz.city, prop.city) || (biz.country || S.country) !== (prop.country || S.country)) {
    return { ok: false, msg: `${biz.name} is not in ${prop.city}.` };
  }
  if ((biz.staff || []).some(e => e && e.fromTenancyPropId === prop.id)) return { ok: false, msg: `${t.name} already works at ${biz.name}.` };
  const v = shopVacancy(S, biz);
  if (!v) return { ok: false, msg: `${biz.name} has no open role.` };
  const country = prop.country || S.country;
  const wageLocal = Math.round(convertCurrency(v.wageNative, country, S.country, S.year));
  const person = S.people && S.people[t.personId];
  /* THE ONE WRITER. Her pay lives on the person's career, which is what the tenancy's affordability line reads; her
     out-of-work flag lives on the tenancy, which is what the month's roll reads. Both move here, together. */
  t.priorJob = {
    title: t.jobTitle || '',
    employer: t.employer || '',
    incomeNative: Number(person && person.career && person.career.monthlyIncomeNative) || 0,
    incomeLocal: Number(person && person.career && person.career.monthlyIncomeLocal) || 0
  };
  /* THE PAY GOES WHERE THE CARD READS IT: monthlyIncomeNative is the number in the person's own money (the figure the tenancy's
     affordability line and the month's miss reason both read), monthlyIncomeLocal the same pay in the player's money. */
  if (person && person.career) {
    person.career.title = v.role;
    person.career.employer = biz.name;
    person.career.monthlyIncomeNative = v.wageNative;
    person.career.monthlyIncomeLocal = wageLocal;
    person.career.incomeIndexYear = S.year;
  }
  t.jobLost = false;
  t.graceMonthsLeft = 0;
  t.employer = biz.name;
  t.jobTitle = v.role;
  t.hiredShopId = biz.id;
  t.monthlyIncomeNative = v.wageNative; /* the tenancy's record of the wage, the same number the person holds */
  const avgSkill = Math.round((biz.staff || []).reduce((n, e) => n + (Number(e.skill) || 0), 0) / Math.max(1, (biz.staff || []).length));
  biz.staff.push({
    id: nextId(S, 'emp'),
    name: (person && (person.fullName || `${person.firstName || ''} ${person.lastName || ''}`.trim())) || t.name,
    gender: (person && person.gender) || 'f',
    role: v.role,
    wageLocal: v.wageNative,
    morale: 60,
    skill: clamp(avgSkill || 50, 20, 90),
    personId: t.personId,
    fromTenancyPropId: prop.id,
    hoursPerWeek: 40,
    hiredYear: S.year,
    hiredMonth: S.month
  });
  const balance = tenantArrearsLocal(S, prop, t);
  /* ONE LINE, NAMING THE PERSON AND THE SHOP. The city is named only where the shop's own name does not already say it. */
  const cityInName = new RegExp(`(^|[^a-z])${String(biz.city || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`, 'i').test(String(biz.name || ''));
  const where = biz.city && !cityInName ? ` in ${biz.city}` : '';
  recordJournal(S, `${t.name} has taken the ${v.role} job at ${biz.name}${where}, ${formatMoney(wageLocal, S.country)} a month. The ${formatMoney(balance, S.country)} owed on ${prop.name} is unchanged, and what comes off it comes out of the rent that comes in.`, 'money');
  return { ok: true, wageLocal, role: v.role, biz: biz.name };
}

/* A TENANCY THAT ENDS TAKES THE JOB WITH IT. Called where the tenancy ends (the tenant leaves, or the court evicts them), so
   the shop never pays someone who no longer lives there. No journal line of its own: the tenancy's line already says they left. */
export function releaseTenantShopJob(S, prop, t) {
  if (!S || !prop || !t) return false;
  const biz = ((S.career && S.career.businesses) || []).find(b => b && b.id === t.hiredShopId);
  if (!biz) { delete t.hiredShopId; return false; }
  const at = (biz.staff || []).findIndex(e => e && e.fromTenancyPropId === prop.id);
  if (at >= 0) biz.staff.splice(at, 1);
  delete t.hiredShopId;
  return at >= 0;
}

export function letTenantGoFromShop(S, bizId, propId) {
  const biz = ((S.career && S.career.businesses) || []).find(b => b && b.id === bizId);
  const prop = ((S.housing && S.housing.properties) || []).find(p => p.id === propId);
  const st = prop && normalizeLandlordState(S, prop);
  const t = st && st.tenant;
  if (!biz || !prop || !t) return { ok: false, msg: 'That job is not on a rental contract of yours.' };
  const at = (biz.staff || []).findIndex(e => e && e.fromTenancyPropId === prop.id);
  if (at < 0) return { ok: false, msg: `${t.name} does not work at ${biz.name}.` };
  const [row] = biz.staff.splice(at, 1);
  const person = S.people && S.people[t.personId];
  const prior = t.priorJob || {};
  /* BACK WHERE SHE WAS, AND THE BALANCE UNTOUCHED: nothing here reads or writes the receivable. */
  if (person && person.career) {
    person.career.title = prior.title || person.career.title;
    person.career.employer = prior.employer || person.career.employer;
    person.career.monthlyIncomeNative = Number(prior.incomeNative) || 0;
    person.career.monthlyIncomeLocal = Number(prior.incomeLocal) || 0;
  }
  t.jobLost = true;
  t.employer = prior.employer || '';
  t.jobTitle = prior.title || t.jobTitle;
  t.monthlyIncomeNative = Number(prior.incomeNative) || 0;
  delete t.hiredShopId;
  delete t.priorJob;
  const balance = tenantArrearsLocal(S, prop, t);
  recordJournal(S, `${t.name} has left ${biz.name} and is out of work again. The ${formatMoney(balance, S.country)} owed on ${prop.name} is unchanged.`, 'money');
  return { ok: true, name: row && row.name, biz: biz.name };
}
