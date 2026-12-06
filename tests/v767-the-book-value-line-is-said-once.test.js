/* v767 - THE BOOK-VALUE CHANGE IS SAID ONCE, AND NOT BURNED WHEN IT CANNOT BE SAID. Net worth now counts what a company is worth
   on the books, not the capitalised earnings a buyer might pay, and on a save that has been trading that takes a real figure off
   his screen. A number moving with nothing in the journal is the silent move the guard exists to stop, so the load says it once,
   with the amount worked out from his own companies. The three cases below are the ones that matter: said once on a save that has
   not seen it, silent on a save that has, and nothing written and the flag left unset when the difference really is zero, so a
   later load can still say it. */
import assert from 'node:assert/strict';
import test from 'node:test';
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const {createNewLifeState,ensureExtendedState,announceBookValue}=await import('../src/core/schema.js');
const {createBusiness}=await import('../src/systems/businessEngine.js');
const {companyAction}=await import('../src/systems/companyLifecycle.js');
const {hireBusinessEmployee}=await import('../src/systems/businessStaff.js');
const {settleHouseholdMonth}=await import('../src/systems/economyEngine.js');

function tradingSave() {
  const s=createNewLifeState({country:'egy',seed:5}); ensureExtendedState(s);
  s.player.age=40; s.year=2026; s.month=1; s.money.cash=1e9; s.city='Cairo';
  const b=createBusiness(s,'enterprise_retail','Corner Shop',{mode:'full_time'}).biz;
  companyAction(s,b,'niche',0);
  b.enterprise.progress=100; b.enterprise.stage='ready'; b.enterprise.office=1;
  for(const r of ['sales','cashier','packager']) hireBusinessEmployee(s,b,r);
  companyAction(s,b,'open');
  for(let m=0;m<13;m++){ s.month=(m%12)+1; companyAction(s,b,'order','full'); settleHouseholdMonth(s); }
  delete s.migrations.bookValueAnnounced;
  return s;
}
const linesOf=s=>(s.journal||[]).filter(l=>/valued properly/.test(JSON.stringify(l)));

test('said once, in his words, with the figure worked out from his own companies', () => {
  const s=tradingSave();
  assert.equal(announceBookValue(s), true, 'the first load that carries it says it');
  const lines=linesOf(s);
  assert.equal(lines.length, 1, 'exactly one line');
  const text=String(lines[0].text||lines[0]);
  assert.match(text, /You had your businesses valued properly\. On the books, not on a hoped-for multiple\. Net worth is [\d,]+ [A-Z]{3} (lower|higher) than you thought\./, text);
  assert.ok(!/0 (lower|higher)/.test(text), 'and it carries a real figure, not a zero: ' + text);
  assert.equal(s.migrations.bookValueAnnounced, true, 'and the flag is set');
});

test('a save that has seen it stays silent', () => {
  const s=tradingSave();
  assert.equal(announceBookValue(s), true);
  const before=linesOf(s).length;
  assert.equal(announceBookValue(s), false, 'the second load says nothing');
  assert.equal(linesOf(s).length, before, 'and writes nothing');
});

test('a save where the difference is zero writes nothing and keeps the right to say it later', () => {
  const s=createNewLifeState({country:'egy',seed:5}); ensureExtendedState(s);
  delete s.migrations.bookValueAnnounced;
  assert.equal(announceBookValue(s), false, 'no companies, no line');
  assert.equal(linesOf(s).length, 0, 'nothing written');
  assert.notEqual(s.migrations.bookValueAnnounced, true, 'and the flag is NOT set, so a later load can still say it');
  /* the case that bit: give the save a company afterwards, and the line is still available */
  s.player.age=40; s.year=2026; s.month=1; s.money.cash=1e9; s.city='Cairo';
  const b=createBusiness(s,'enterprise_retail','Corner Shop',{mode:'full_time'}).biz;
  companyAction(s,b,'niche',0);
  b.enterprise.progress=100; b.enterprise.stage='ready'; b.enterprise.office=1;
  for(const r of ['sales','cashier','packager']) hireBusinessEmployee(s,b,r);
  companyAction(s,b,'open');
  for(let m=0;m<13;m++){ s.month=(m%12)+1; companyAction(s,b,'order','full'); settleHouseholdMonth(s); }
  assert.equal(announceBookValue(s), true, 'and a later load says it');
});
