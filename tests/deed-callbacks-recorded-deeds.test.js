// Item 2: the deeds recorded by deedRecords.js get their callback lines. One line per
// deed, once in a life, at least a year after it happened, drawn from the record - and
// silent when the record is empty, because a callback that invents a job is worse than
// no callback at all.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { buildDeedCallbacks } = await import('../src/systems/deedCallbacks.js');

const life = () => {
  const S = createNewLifeState({ seed: 11, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S); S.year = 2026; S.month = 6; S.player.age = 30; S.money.cash = 50000;
  return S;
};
const keys = S => buildDeedCallbacks(S).map(([k]) => k);
const fire = (S, key) => {
  const entry = buildDeedCallbacks(S).find(([k]) => k === key);
  assert.ok(entry, `${key} should fire on this record`);
  const sc = entry[1]();
  assert.ok(sc && sc.text && sc.title, `${key} builds a scene with a title and a text`);
  assert.ok(Array.isArray(sc.choices) && sc.choices.length === 2, `${key} offers two ways to answer`);
  return sc;
};

/* a life with nothing recorded stays silent: no deed, no line */
{
  const S = life();
  assert.deepEqual(keys(S), [], 'nothing recorded means nothing fires');
}

/* 1. the first job, named from the record */
{
  const S = life();
  S.career.jobHistory = [{ employer: 'Nile Textiles', title: 'Junior Clerk', startYear: 2024, startMonth: 6, endYear: null, endMonth: null, endReason: null }];
  const sc = fire(S, 'cb_first_job');
  assert.match(sc.text, /Nile Textiles/, 'the employer is the one on the record: ' + sc.text);
  assert.match(sc.text, /as Junior Clerk/, 'and the title is the one on the record');
  assert.match(sc.text, /still there/, 'and it says he is still there while the record has no end');
  S.career.jobHistory[0].endYear = 2025; S.career.jobHistory[0].endMonth = 1;
  assert.match(fire(S, 'cb_first_job').text, /since left Nile Textiles/, 'and says so once the record has an end');
}

/* 2. the redundancy, named with the person who delivered it */
{
  const S = life();
  S.career.redundancies = [{ employer: 'Cairo Freight', title: 'Loader', year: 2024, month: 3, deliveredBy: 'Hala Mansour' }];
  const sc = fire(S, 'cb_redundancy');
  assert.match(sc.text, /Hala Mansour/, 'the person who read it out is named: ' + sc.text);
  assert.match(sc.text, /Cairo Freight/, 'and the employer');
  assert.match(sc.text, /never about your work/, 'and the line does not read as a dismissal for cause');
}

/* 3. the promotion, with the title it moved to and the title it moved from */
{
  const S = life();
  S.career.promotions = [{ employer: 'Delta Bank', title: 'Senior Clerk', previousTitle: 'Clerk', year: 2024, month: 9, noticedBy: 'Mr Fahmy' }];
  const sc = fire(S, 'cb_promotion');
  assert.match(sc.text, /Senior Clerk/, sc.text);
  assert.match(sc.text, /from Clerk/, 'the old title is in the line');
  assert.match(sc.text, /Mr Fahmy/, 'and the person who noticed');
}

/* 4. the repaid loan, with the creditor's own name where the record has it, and no amount invented */
{
  const S = life();
  S.people = S.people || {};
  S.people['p_aunt'] = { id: 'p_aunt', firstName: 'Nadia', alive: true };
  S.money.repaidLoans = [{ id: 'l1', label: 'shop deposit loan', lender: 'family', creditorPersonId: 'p_aunt', amount: 40000, repaidYear: 2024, repaidMonth: 2 }];
  const sc = fire(S, 'cb_loan_repaid');
  assert.match(sc.text, /Nadia/, 'the creditor is named from the person record: ' + sc.text);
  assert.match(sc.text, /shop deposit loan/, 'and the loan is the one on the record');
  assert.ok(!/40,000|40000/.test(sc.text), 'the line does not print an amount the deed record never promised to show');
}

/* 5. the graduation, with the degree and the university from the record */
{
  const S = life();
  S.education.degreeRecords = [{ majorId: 'accounting', majorLabel: 'accounting', university: 'Alexandria University', country: 'egy', year: 2024, month: 7 }];
  const sc = fire(S, 'cb_graduation');
  assert.match(sc.text, /Alexandria University/, sc.text);
  assert.match(sc.text, /accounting/, 'the degree is named from the record');
}

/* 6. once in a life: a key already in sceneCounts does not fire again */
{
  const S = life();
  S.career.jobHistory = [{ employer: 'Nile Textiles', title: 'Junior Clerk', startYear: 2024, startMonth: 6, endYear: null }];
  S.sceneCounts = { cb_first_job: 1 };
  assert.ok(!keys(S).includes('cb_first_job'), 'a callback that has fired does not fire again');
}

/* 7. not before its year is up */
{
  const S = life();
  S.career.jobHistory = [{ employer: 'Nile Textiles', title: 'Junior Clerk', startYear: 2026, startMonth: 1, endYear: null }];
  assert.ok(!keys(S).includes('cb_first_job'), 'five months in is not a year on');
}
console.log('deed-callbacks ok');
