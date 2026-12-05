/* Inline fixtures for the statement extraction gate (v676n). Each case is a state the monthly slip has to print the same way
   before and after the figures were pulled out into a plain object. The golden file beside this one holds what the slip printed
   for every case before the extraction. */
export async function buildCases() {
  const { createNewLifeState, ensureExtendedState } = await import('../../src/core/schema.js');
  const base = (age = 27) => {
    const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1971, familyTier: 'middle', gender: 'm', ambition: 'entrepreneur' });
    ensureExtendedState(S); S.year = 1998; S.month = 5; S.player.age = age; return S;
  };
  const sums = {
    empty: undefined,
    plain: { income: 5000, tax: 0, housing: 1000, living: 500, debt: 0, support: 0, net: 3500, incomeParts: [{ label: 'Pay', amount: 5000 }] },
    fallback: { income: 5000, tax: 0, housing: 1000, living: 500, debt: 200, support: 100, net: 3200 },
    payroll: { income: 9000, tax: 0, payrollDeductions: 900, businessTax: 300, housing: 1000, living: 2500, debt: 200, support: 100, service: 80, net: 4000, incomeParts: [{ label: 'Salary', amount: 9000 }] },
    oldtax: { income: 9000, tax: 700, housing: 1000, living: 2500, net: 5000 },
    deposit: { income: 5000, depositHeld: 2000, housing: 1000, living: 500, net: 5500, incomeParts: [{ label: 'Rent', amount: 5000 }] },
    shaped: { income: 8000, housing: 1000, living: 2400, net: 4600, payrollDeductions: 0, seasonLines: [{ label: 'Winter heating', amount: 300 }, { label: 'Eid', amount: -120 }], incomeParts: [{ label: 'Pay', amount: 8000 }] },
    bizHome: { income: 8000, housing: 1000, living: 2400, livingBusiness: 900, bizHomeMoney: true, net: 4600, incomeParts: [{ label: 'Pay', amount: 8000 }] },
    remainder: { income: 8000, housing: 1000, living: 2400, net: 9999, incomeParts: [{ label: 'Pay', amount: 8000 }] },
    convertedShop: { income: 8000, housing: 1000, living: 2400, net: 4600, incomeParts: [{ label: 'Pay', amount: 8000 }, { label: 'Business revenue: Corner Shop \u2014 Manchester', amount: 3324 }] }
  };
  const fees = [
    { year: 1998, month: 5, school: 'St Mary', schoolYear: '1997/98', payer: 'family', amount: 12000, country: 'egy' },
    { year: 1998, month: 5, school: 'B', schoolYear: 'x', payer: 'waived', amount: 5 },
    { year: 1998, month: 5, school: 'C', schoolYear: 'y', payer: 'self', amount: 777.6 }
  ];
  const cases = {};
  for (const [k, v] of Object.entries(sums)) {
    for (const age of [27, 15]) {
      const S = base(age);
      if (v) S.money.lastMonthSummary = JSON.parse(JSON.stringify(v)); else delete S.money.lastMonthSummary;
      if (k === 'convertedShop') S.career.businesses = [{ name: 'Corner Shop \u2014 Manchester', country: 'gbr', figuresCurrency: 'gbr', dead: false }];
      cases[`${k} age ${age}`] = JSON.parse(JSON.stringify(S));
      S.netWorthLastMonth = { month: 4, year: 1998, lines: { cash: (S.money.cash || 0) + 1234 } };
      cases[`${k} age ${age} with net worth record`] = JSON.parse(JSON.stringify(S));
      S.education = S.education || {}; S.education.feeCharges = fees;
      cases[`${k} age ${age} with school fees`] = JSON.parse(JSON.stringify(S));
    }
  }
  return cases;
}
