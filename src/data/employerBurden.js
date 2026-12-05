/* WHAT AN EMPLOYER PAYS ON TOP OF THE WAGE.
   The wage line in a company month is the money the staff take home. Every one of these four countries also charges the
   employer a statutory contribution on that wage, and until now nothing in the game charged it: benefitsCost() sums the
   optional per-employee perks (training, retirement) and no statutory line existed anywhere. A cleaning contractor's real
   labour cost is therefore its wages plus this, and in India that is a fifth of the payroll.
   Each country carries its own rate, its own basis and its own source. A country with no entry pays nothing rather than
   borrowing a neighbour's rate.
   RATES ARE THE EMPLOYER'S SHARE OF GROSS WAGES, 2025-26:
   - gbr: employer National Insurance 15 per cent above the secondary threshold of 417 GBP a month, plus auto-enrolment
     pension at 3 per cent of qualifying earnings. Charged as two lines because one has a threshold and one does not.
     https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026
   - deu: health 7.30 + long-term care 1.80 + pension 9.30 + unemployment 1.30 = 19.70 per cent.
     https://www.deutsche-flagge.de/en/news/current-contributions-and-operands-of-social-security
   - usa: FICA 7.65 (Social Security 6.2 + Medicare 1.45) plus FUTA 0.6 = 8.25 per cent.
     https://www.irs.gov/taxtopics/tc751
   - ind: Employees' Provident Fund 12 per cent plus Employees' State Insurance 3.25 per cent = 15.25 per cent.
     https://esic.gov.in/contribution and https://www.epfindia.gov.in
   The Indian gratuity and statutory bonus are not included: both are contingent and neither is a monthly charge. */
export const EMPLOYER_BURDEN = {
  gbr: {
    niRate: 0.15,
    niMonthlyThreshold: 417,
    pensionRate: 0.03,
    basis: 'employer NI 15% above the 417 GBP monthly secondary threshold, plus 3% auto-enrolment pension',
    date: '2025-26',
    source: 'GOV.UK, Rates and thresholds for employers 2025 to 2026'
  },
  deu: { rate: 0.197, basis: 'health 7.30 + long-term care 1.80 + pension 9.30 + unemployment 1.30', date: '2025', source: 'deutsche-flagge.de, contribution rates for social security 2025' },
  usa: { rate: 0.0825, basis: 'FICA 7.65 (Social Security 6.2 + Medicare 1.45) + FUTA 0.6', date: '2025', source: 'IRS Topic 751, Social Security and Medicare withholding rates' },
  ind: { rate: 0.1525, basis: "EPF 12 + ESI 3.25, the employer's share", date: '2025', source: 'ESIC contribution rates; EPFO employer contribution' }
};

/* The monthly burden on one payroll, in the company's own money. wages are monthly gross wages per employee. */
export function employerBurdenMonthly(country, wages) {
  const row = EMPLOYER_BURDEN[country];
  const total = (wages || []).reduce((n, w) => n + (Number(w) || 0), 0);
  if (!row || !(total > 0)) return { amount: 0, lines: [], basis: row ? row.basis : 'no statutory employer contribution is sourced for this country', source: row ? row.source : '' };
  if (row.niRate) {
    const ni = (wages || []).reduce((n, w) => n + Math.max(0, (Number(w) || 0) - row.niMonthlyThreshold) * row.niRate, 0);
    const pension = total * row.pensionRate;
    return { amount: Math.round(ni + pension), lines: [{ id: 'employerNI', label: 'Employer National Insurance', amount: Math.round(ni) }, { id: 'pension', label: 'Employer pension', amount: Math.round(pension) }], basis: row.basis, source: row.source, date: row.date };
  }
  return { amount: Math.round(total * row.rate), lines: [{ id: 'socialInsurance', label: 'Employer social contributions', amount: Math.round(total * row.rate) }], basis: row.basis, source: row.source, date: row.date };
}
