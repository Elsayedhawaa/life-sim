/* era-c1 0011: which employers actually run an Islamic banking operation, and from which year.
   One flag per bank, so two countries cannot disagree. A bank not listed here is refused for islamic_finance.
   basis 'sourced' = the year is dated by the source named. basis 'estimate' = the best dated bound a source gives (none used yet: ADCB's Meethaq division is dated only to the span 2008-2010, so ADCB is left out until a year is found). */
export const ISLAMIC_BANKING_EMPLOYERS = [
  { re: /^faisal islamic bank/i, from: 1977, basis: 'sourced', source: 'https://www.faisalbank.com.eg/en/Incorporation-and-History' },
  { re: /^adib egypt/i, from: 2007, basis: 'sourced', source: 'https://www.adib.eg/media/172834/ADIBEG_Annual_Report_English_2022.pdf (started operations on acquiring National Bank for Development in 2007)' },
  { re: /^dubai islamic bank/i, from: 1975, basis: 'sourced', source: 'https://www.dib.ae/about-us/our-history (opened 15 September 1975)' },
  { re: /^alinma/i, from: 2006, basis: 'sourced', source: 'https://ir.alinma.com/en/investor-relations/ (established 2006 as a full-fledged Islamic bank)' },
  { re: /^al ?rajhi/i, from: 1987, basis: 'sourced', source: 'https://www.alrajhibank.com.sa/ir24/overview/this_is_alrajhi_bank.html (formed and licensed as a bank June 1987; the 1957/1978 entities were exchange and trading houses)' },
  { re: /^mashreq( bank)?$/i, from: 2009, basis: 'sourced', source: 'https://www.mashreqalislami.com/en/uae/about-us/ (Islamic banking window since 2009; UAE entity only, not Mashreq Egypt)' },
  { re: /^hsbc( uk)?$/i, from: 2003, basis: 'sourced', source: 'https://amp.theguardian.com/money/2003/jul/05/jobsandmoney (HSBC Amanah Finance launched its first UK products on 14 July 2003; HSBC Egypt is not this window)' },
  { re: /^(al rayan bank|islamic bank of britain)/i, from: 2004, basis: 'sourced', source: 'http://news.bbc.co.uk/2/hi/business/3547374.stm and https://www.alrayanbank.co.uk/values-and-heritage (first UK bank run wholly on Islamic principles, 2004; renamed Al Rayan Bank in December 2014)' }
];
export const islamicBankingEntry = (name) => ISLAMIC_BANKING_EMPLOYERS.find(e => e.re.test(String(name || ''))) || null;

/* Weak31-A: where a retail Islamic window exists at all, and from which
   year. MODELLED years, labelled modelled wherever printed: the core
   markets follow the sourced employers above (Egypt 1977 Faisal, UAE
   1975 Dubai Islamic, Saudi 1987 Al Rajhi licensed as a bank, UK 2003
   HSBC Amanah window); the rest are modelled window years, not sourced
   claims. A country with no year has no retail Islamic window in the
   game and the panel says so plainly instead of selling the product. */
export const ISLAMIC_WINDOW_FROM = {
  egy: 1977, sau: 1987, uae: 1975, tur: 1985, gbr: 2003, usa: 2002,
  deu: 2015, fra: 2010, can: 2012, aus: 2012, sgp: 2008, nld: 2013,
  che: 2016, swe: null, ita: null, jpn: null, bra: null, ind: null
};
export function islamicWindowFrom(countryId) {
  const y = ISLAMIC_WINDOW_FROM[countryId];
  return Number.isFinite(y) ? y : null;
}
export function islamicWindowOpen(countryId, year) {
  const from = islamicWindowFrom(countryId);
  return from != null && (Number(year) || 0) >= from;
}
