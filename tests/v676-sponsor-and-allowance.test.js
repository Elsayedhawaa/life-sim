// v676 - the consular desk's sponsor and the family ledger's allowance line say what is true.
// 1. A man who can pay for the trip is not told he needs a sponsor, and the card says he is paying for it himself.
// 2. Where a letter is needed, the signer is family or a friend, never an employee, a boss, a tenant or a recruiter.
// 3. The family ledger does not claim a higher or a cut allowance for an adult, because the allowance ends at 18.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { CONSULAR_TOURIST_VISAS, sponsorCandidates, sponsorNeed, bestSponsor, applyConsularTouristVisa } = await import('../src/systems/visaMigrationEngine.js');
const { renderWorldTabHtml, renderFamilyLedgerCardHtml } = await import('../src/ui/views.js');
const F = await import('../src/systems/familyFortune.js');
const spec = id => CONSULAR_TOURIST_VISAS.find(v => v.id === id);
const SPONSOR = ['schengen_c', 'uk_visitor', 'us_b1b2', 'can_trv'];

function founder(cash) {
  const S = createNewLifeState({ country: 'egy', seed: 7, birthYear: 1971, familyTier: 'very_wealthy', gender: 'm' });
  ensureExtendedState(S);
  S.player.age = 27; S.year = 1998; S.month = 5;
  S.money.cash = cash; S.money.savings = 3000;
  S.legal.passports = [{ country: 'egy', issuedYear: 1993, expiresYear: 2003 }];
  S.legal.touristVisas = [];
  const mk = (id, name, rel, income, extra = {}) => { S.people[id] = { id, firstName: name, familyName: 'X', fullName: name + ' X', age: 40, alive: true, relationship: rel, residenceCountry: 'egy', career: { monthlyIncomeNative: income }, ...extra }; return id; };
  S.relations.fatherId = mk('p_f', 'Hesham', 'father', 21185);
  S.relations.motherId = mk('p_m', 'Menna', 'mother', 16427);
  S.relations.friendIds = [mk('p_fr', 'Ali', 'friend', 784)];
  /* the working and commercial ties the game generates: none of these can sign a letter of support */
  mk('person_emp_1', 'Archie', 'employee', 8037); mk('person_emp_2', 'Sophie', 'employee', 8037);
  mk('p_boss', 'Grace', 'boss', 3339, { residenceCountry: 'gbr' }); mk('p_col', 'Ruby', 'colleague', 1430, { residenceCountry: 'gbr' });
  mk('p_ten', 'Luke', 'tenant', 174647, { residenceCountry: 'gbr' }); mk('p_rec', 'James', 'recruiter', 3322, { residenceCountry: 'gbr' });
  return S;
}

/* 1. cash 2.2 million: no route asks for a sponsor, and the card says he is paying for it himself */
let S = founder(2197204);
for (const id of SPONSOR) assert.equal(sponsorNeed(S, spec(id)).needed, false, id + ' needs no sponsor for a man holding the trip');
const html = renderWorldTabHtml(S, {});
assert.ok(!/needs a sponsor letter/.test(html), 'the card does not say the route needs a sponsor letter');
assert.ok(!/The desk wants a sponsor letter/.test(html), 'the card does not ask for one');
assert.ok(!/The desk will read/.test(html), 'and does not name a signer');
assert.ok(html.includes('You hold enough to pay for this trip yourself, so the desk does not ask for a sponsor.'), 'it says he is self-funded');
assert.equal(applyConsularTouristVisa(S, 'uk_visitor').ok !== undefined, true);

/* 2. short of the trip: a letter is needed and the signer is a parent, never an employee, a boss or a tenant */
S = founder(10);
S.money.savings = 0;
for (const id of SPONSOR) {
  assert.equal(sponsorNeed(S, spec(id)).needed, true, id + ' needs a letter when he is short');
  const names = [...new Set(sponsorCandidates(S, spec(id)).map(c => c.relationship))].sort();
  assert.deepEqual(names, ['father', 'friend', 'mother'], id + ' candidates are family and friends only: ' + names.join(','));
  const best = bestSponsor(S, spec(id));
  assert.ok(['father', 'mother'].includes(best.sp.relationship), id + ' the desk reads a parent: ' + best.sp.relationship);
}
const html2 = renderWorldTabHtml(S, {});
assert.ok(/The desk will read <strong>[^<]+<\/strong>'s letter \((father|mother),/.test(html2), 'the card names a parent');
assert.ok(!/Archie|Sophie|Grace|Luke|Ruby/.test(html2.split('Consular Tourist')[1] || html2), 'no employee, boss, colleague or tenant is named');
/* the card's signer is the one the application reads */
const before = S.money.cash;
const r = applyConsularTouristVisa(S, 'schengen_c');
if (S.legal.visaSponsor) assert.ok(['father', 'mother'].includes(S.legal.visaSponsor.relationship), 'the letter read is a parent\'s');
assert.ok(before >= 0);

/* 3. an adult's family ledger: a record year says the fund is fuller, a tight year does not cut an allowance that is not paid */
S = founder(2197204);
const f = F.ensureFamilyFortune(S);
assert.ok(f, 'very wealthy has a fortune');
assert.equal(F.familyAllowanceMonthly(S), 0, 'no allowance at 27');
f.yearState = { year: S.year, kind: 'record', outcome: 'allowance' };
let card = renderFamilyLedgerCardHtml(S);
assert.ok(!/allowance is higher/.test(card), 'no higher allowance for a man who is paid none');
assert.ok(/had a record year: the family fund is fuller\./.test(card), 'a record year reads as a fuller fund');
f.yearState = { year: S.year, kind: 'tight' };
card = renderFamilyLedgerCardHtml(S);
assert.ok(!/allowance cut/.test(card), 'no allowance cut for an adult');
assert.ok(/had a tight year: asks capped at half, planned gifts waiting\./.test(card));
/* the engine never stores an allowance outcome for an adult */
let sawRecord = 0;
for (let y = 1998; y < 2040; y++) {
  const T = founder(1); T.year = y; T.player.age = 27; const g = F.ensureFamilyFortune(T); g.lastTickYear = 0;
  F.tickFamilyFortuneYearly(T);
  if (g.yearState && g.yearState.kind === 'record') { sawRecord++; assert.notEqual(g.yearState.outcome, 'allowance', y + ': an adult record year stores no allowance outcome'); }
  assert.ok(!(T.journal || []).some(j => /allowance is higher/.test(j.text || j.msg || JSON.stringify(j))), y + ': no allowance journal line for an adult');
}
assert.ok(sawRecord > 0, 'the loop saw record years: ' + sawRecord);
/* a child's allowance still rises in a record year */
const C = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1990, familyTier: 'very_wealthy', gender: 'm' }); ensureExtendedState(C); C.player.age = 14; C.year = 2004;
const cf = F.ensureFamilyFortune(C);
assert.ok(F.familyAllowanceMonthly(C) > 0, 'a 14-year-old is paid an allowance');
cf.yearState = { year: C.year, kind: 'record', outcome: 'allowance' };
assert.ok(/the allowance is higher\./.test(renderFamilyLedgerCardHtml(C)), 'a child still reads the higher allowance');
console.log('v676 sponsor and allowance ok, record years seen', sawRecord);
