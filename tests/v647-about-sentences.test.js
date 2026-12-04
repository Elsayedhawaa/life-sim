/* v647 - EVERY FIGURE THAT FOLLOWS THE WORD "ABOUT" IS ROUNDED TO THREE SIGNIFICANT FIGURES.
   v646 rounded the People card's savings sentence. The rest of the screens still
   printed an exact figure after "about": the payslip's back-home net (183,789
   EGP), the withheld-pay line (12,345 EGP), a cash gig's day and hour rate, the
   living basket (4,007 EGP/mo), and a doctor's operation fee (1,375 EGP). Each
   of those now goes through the same aboutMoney helper, and the gig card's
   "ABOUT / HR" cell is rounded with the sentence beside it so the two cannot
   print two different numbers about the same hour.
   This reads the RENDERED screens. Fixtures set a birth year and set the age to
   match it, because these screens gate on age and createNewLifeState does not
   age the player. */
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k)
};

const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const V = await import('../src/ui/views.js');
const { getCountry, aboutMoney } = await import('../src/data/countries.js');
const { convertCurrency } = await import('../src/data/economy.js');
const { salaryNetFor } = await import('../src/systems/moneyTruth.js');

const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const sigFigs = (txt) => {
  const num = String(txt).replace(/[^\d.]/g, '');
  const [int, frac = ''] = num.split('.');
  const whole = int.replace(/^0+/, '');
  const kept = frac.replace(/0+$/, '');
  if (kept) return (whole + kept).replace(/^0+/, '').length;
  return Math.max(1, whole.replace(/0+$/, '').length);
};
const aboutFigures = (text) => [...String(text).matchAll(/about\s+([\d][\d,]*(?:\.\d+)?\s*(?:M\s*)?[A-Z]{3})/g)].map(m => m[1]);
const assertAbout = (figures, label) => {
  assert.ok(figures.length, `${label}: the sentence prints a figure after "about"`);
  for (const f of figures) assert.ok(sigFigs(f) <= 3, `${label}: "about ${f}" carries at most three significant figures`);
};

/* 1. The payslip's back-home net. A life in Britain with home in Egypt. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'gbr', birthYear: 1980 }));
  S.year = 2024; S.month = 6; S.player.age = 44; S.homeCountry = 'egy'; S.career.employed = true;
  S.career.job = { title: 'Accountant', employer: 'Test Co', monthlyGross: 4321, weeklyHours: 40, track: 'business' };
  const text = plain(V.renderPayslipHtml(S, S.career.job, getCountry('gbr'), false));
  const m = text.match(/that net is about ([\d,]+) EGP\s*\/mo at the exchange rate used here/);
  assert.ok(m, 'the payslip states the back-home net');
  assert.equal(`${m[1]} EGP`, aboutMoney(Math.round(convertCurrency(salaryNetFor(S).net, 'gbr', 'egy', S.year)), 'egy'), 'the back-home figure is the helper\'s rounding of the net it converts');
  assertAbout(aboutFigures(text), 'payslip');
}

/* 2. The withheld-pay line. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1980 }));
  S.year = 2024; S.month = 6; S.player.age = 44; S.career.employed = true;
  S.career.job = { title: 'Accountant', employer: 'Test Co', monthlyGross: 12345, weeklyHours: 40, track: 'business' };
  S.money._salaryWithheldNoted = true;
  const text = plain(V.renderWorkTabHtml(S, {}));
  const m = text.match(/Withheld: about ([\d,]+) EGP a month \(your gross pay\)/);
  assert.ok(m, 'the withheld card states the gross it is holding back');
  assert.equal(`${m[1]} EGP`, aboutMoney(12345, 'egy'), 'the withheld figure is the helper\'s rounding of the gross');
  assertAbout(aboutFigures(m[0]), 'withheld pay');
}

/* 3. A cash gig's day and hour rate, and the ABOUT / HR cell beside it.
   Egypt 2025 is the fixture because there the day rate has four significant
   figures before rounding (1,153), which is the case this rule exists for. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1980 }));
  S.year = 2025; S.month = 6; S.player.age = 45;
  const raw = String(V.renderWorkTabHtml(S, { workSub: 'gigs' }));
  const text = plain(raw);
  const days = [...text.matchAll(/8 days at about ([\d,]+ EGP) a day, cash in hand/g)].map(m => m[1]);
  assert.ok(days.includes('1,150 EGP'), 'a 1,153 day rate prints as 1,150 (days seen: ' + days.join(', ') + ')');
  assert.ok(days.length, 'a cash gig states its day rate after "about"');
  assertAbout(days, 'cash gig day rate');
  /* the ABOUT / HR cell is the same helper on the same page */
  const cells = [...text.matchAll(/ABOUT \/ HR ([\d,]+ EGP)/g)].map(m => m[1]);
  assert.ok(cells.length, 'the ABOUT / HR cell prints');
  for (const c of cells) assert.ok(sigFigs(c) <= 3, `ABOUT / HR cell "${c}" carries at most three significant figures`);

}

/* 4. The living basket preview. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1980 }));
  S.year = 2024; S.month = 6; S.player.age = 44;
  const text = plain(V.renderFinanceTabHtml(S, {}));
  const m = text.match(/the living basket runs about ([\d,]+ EGP)\s*\/mo/);
  assert.ok(m, 'the finance tab states the living basket after "about"');
  assertAbout(aboutFigures(text), 'living basket');
}

/* 5. A doctor's operation fee. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 42, country: 'egy' }));
  S.year = 1997; S.month = 4; S.player.age = 30; S.money.cash = 6000000;
  const text = plain(V.renderMedicalAndSurgeriesSubtabHtml(S));
  assert.ok(/· about [\d,]+ EGP ·/.test(text), 'an operation states its fee after "about"');
  assertAbout(aboutFigures(text), 'operation fees');
  assert.ok(text.includes('about 1,380 EGP'), 'a 1,375 fee prints as 1,380');
}

console.log('ok v647 about sentences');
