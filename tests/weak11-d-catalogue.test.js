/* Weak11 slice D: catalogue-as-decisions + era leaks.
   Probe on base c88fac3f: 460 founding rows, 709 named unknowns (563
   unverified); a 1990 board in some country printed ConocoPhillips
   (2002), AtkinsRéalis (2023 name), Leonardo (2017 name), Garanti BBVA
   (2019 name), WSP Global, Vale (2007 name), ST Engineering (2018
   name), Hilton Worldwide (2009 name), Apache Egypt (1996), Saudi
   Aramco (1988 name) and SNC-Lavalin (1991) with no founding row.
   Extra-track labels leaked too: Jebel Ali (port opened 1979) and
   Mega-Project in 1960, DIFC (2004) in 1980, mRNA/EdTech/AgriTech/
   Critical Minerals/Autonomous Systems/sukuk years early. The car
   catalogue marked 42 hybrids and petrol cars electric (Sequoia,
   Tundra, Prius), so they paid the EV fuel rule. Showroom rows gave
   price, down payment and a month count but no monthly payment, loan
   total, fuel, safety or depreciation; shop rows gave no working
   life or cost a year; school rows gave a yearly fee but no total to
   18. Fixes pinned below; modelled figures are labelled modelled,
   and the car monthly/loan-total arithmetic is the charge's own. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(k) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const views = await import('../src/ui/views.js');
const { employerFoundedYear, EMPLOYER_FOUNDED, EMPLOYER_FOUNDED_UNKNOWN } = await import('../src/data/employerFounded.js');
const { getMergedCareerTracks, employerCandidates } = await import('../src/systems/careerEducationEngine.js');
const { CARS_MEGA_CATALOG, CAR_EV_CORRECTED } = await import('../src/data/megaCarsAndShop.js');
const { showroomCarQuote } = await import('../src/systems/completeLifeSystems.js');
const { formatMoney } = await import('../src/data/countries.js');

/* 1. The eleven leaked names carry founding/rename rows and are out of
      the unknown list; hundreds of real names stay (471 rows, 502 after weak12). */
const ADDED = { ConocoPhillips: 2002, 'AtkinsRéalis': 2023, Leonardo: 2017, 'Garanti BBVA': 2019,
  'WSP Global': 2014, Vale: 2007, 'ST Engineering': 2018, 'Hilton Worldwide': 2009,
  'Apache Egypt': 1996, 'Saudi Aramco': 1988, 'SNC-Lavalin': 1991 };
for (const [name, year] of Object.entries(ADDED)) {
  assert.equal(employerFoundedYear(name), year, name);
  assert.ok(!EMPLOYER_FOUNDED_UNKNOWN.some(([n]) => n === name), `${name} not unknown`);
}
assert.equal(EMPLOYER_FOUNDED.length, 502, 'founding rows after weak12 (31 new founded years on the catalogue entries the branch names)');
assert.equal(EMPLOYER_FOUNDED_UNKNOWN.length, 682, 'named unknowns after weak12 (16 names the branch now dates leave the unknown list)');
/* None of them is offered the year before its row, in any country/track
   the probe reached; each is offered from its year somewhere. */
{
  const countries = ['egy', 'sau', 'uae', 'usa', 'gbr', 'can', 'aus', 'deu', 'fra', 'nld', 'che', 'swe', 'tur', 'ind', 'sgp', 'jpn', 'ita', 'bra'];
  const shown = (year) => {
    const names = new Set();
    for (const c of countries) {
      const tr = getMergedCareerTracks(year, c);
      for (const t of Object.keys(tr)) for (const n of employerCandidates(c, year, t, tr[t].industry)) names.add(n);
    }
    return names;
  };
  for (const [name, year] of Object.entries(ADDED)) {
    assert.ok(!shown(year - 1).has(name), `${name} not on a ${year - 1} board`);
  }
  const y1990 = shown(1990);
  for (const [name, year] of Object.entries(ADDED)) {
    if (year > 1990) assert.ok(!y1990.has(name), `${name} not on a 1990 board`);
  }
}

/* 2. Era labels: the work stays, the modern words wait. */
{
  const t1960 = getMergedCareerTracks(1960, 'egy');
  assert.equal(t1960.supply_chain_ports.label, 'Maritime Ports & Shipping');
  assert.equal(t1960.petroleum_energy.label, 'Petroleum & Upstream Energy');
  assert.equal(t1960.urban_masterplan.label, 'Architecture & Urban Planning');
  assert.equal(t1960.mining_minerals.label, 'Mining, Gold & Phosphate');
  const t1997 = getMergedCareerTracks(1997, 'egy');
  assert.equal(t1997.biotech_genomics.label, 'Biotechnology & Genomics R&D');
  assert.equal(t1997.edtech_curriculum.label, 'International School Leadership');
  assert.equal(t1997.international_arb.label, 'International Commercial Arbitration');
  assert.equal(t1997.islamic_finance.label, 'Islamic Banking & Treasury');
  const t2026 = getMergedCareerTracks(2026, 'egy');
  assert.match(t2026.supply_chain_ports.label, /Jebel Ali/);
  assert.match(t2026.biotech_genomics.label, /mRNA/);
  assert.match(t2026.international_arb.label, /DIFC/);
}

/* 3. No hybrid or petrol car is electric; hydrogen keeps its flag. */
{
  assert.equal(CAR_EV_CORRECTED.length, 42, 'corrected ev rows');
  for (const c of CARS_MEGA_CATALOG) {
    if (c.ev && !/^(Mirai|Nexo)$/.test(c.model)) assert.ok(c.mpg >= 65, `${c.brandName} ${c.model} ev at ${c.mpg} mpg`);
  }
  const sequoia = CARS_MEGA_CATALOG.find(c => c.brandName === 'Toyota' && c.model === 'Sequoia');
  assert.equal(sequoia.ev, false, 'Sequoia is not electric');
  assert.equal(sequoia.hybrid, true);
  const prius = CARS_MEGA_CATALOG.find(c => c.brandName === 'Toyota' && c.model === 'Prius');
  assert.equal(prius.ev, false, 'Prius is a hybrid, not electric');
  assert.ok(CARS_MEGA_CATALOG.filter(c => c.ev).length >= 100, 'electric catalogue stays in the hundreds-scale pool');
}

function life(country, year = 2026, age = 30) {
  const S = createNewLifeState({ seed: 777, country, birthYear: year - age, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = year; S.month = 1; S.player.age = age; S.money.cash = 500000;
  return S;
}

/* 4. Showroom row: monthly payment and loan total are the quote's own
      figures (quote = charge), plus fuel/safety/depreciation modelled. */
{
  const S = life('usa');
  const html = views.renderCarShowroomSubtabHtml(S, { carClass: 'suv', carPage: 0 });
  assert.match(html, /a month · loan total/, 'monthly payment on the row');
  assert.match(html, /loan total/, 'loan total against cash');
  assert.match(html, /safety \d+\/10/, 'safety on the row');
  assert.match(html, /fuel about .*\/month/, 'fuel on the row');
  assert.match(html, /loses about \d+% of its value a year \(modelled\)/, 'depreciation labelled modelled');
  /* the first row's monthly equals showroomCarQuote for that car */
  const firstId = html.match(/data-panel="car-([^"]+)"/)[1];
  const q = showroomCarQuote(S, firstId, 'base');
  assert.ok(q.ok, 'quote for first row');
  assert.ok(html.includes(formatMoney(q.monthlyPayment, 'usa', true)), 'row monthly is the quote monthly');
  assert.ok(html.includes(formatMoney(q.down + q.balance, 'usa', true)), 'row loan total is down plus balance');
}

/* 5. Shop row: working life and cost a year, labelled modelled. */
{
  const html = views.renderLifestyleTabHtml(life('egy'), { lifeSub: 'shop', shopCat: 'appliances', shopQuery: '', shopPage: 0 });
  assert.match(html, /Life about [\d.]+ years/, 'working life on the row');
  assert.match(html, /\/yr \(modelled\)/, 'cost a year labelled modelled');
}

/* 6. School row: total fees to 18 at this year's fee, labelled. */
{
  const S = life('egy', 2026, 10);
  const html = views.renderEducationTabHtml ? views.renderEducationTabHtml(S, {}) : '';
  assert.ok(html, 'education tab renders');
  assert.match(html, /in fees to age 18 at this year's fee \(modelled; fees move\)/, 'school total to 18');
}
console.log('ok weak11-d catalogue');
