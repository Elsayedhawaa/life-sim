/* Weak12 slice D: catalogue parity / era decisions.
   Audit (mentions in src/data): ind 151, sgp 152, aus 153, bra 154,
   jpn 161 against egy 587. Row counts were mostly at parity already
   (schools 12, hospitals 9-11, housing 24, wedding venues 11 in each
   of the five), so this slice fixes decision quality, not counts:
   - Generic private/international placeholder schools strictly
     dominated every named school in sgp/aus/bra/jpn (cheaper AND
     higher boost) and out-boosted them in ind. They are now the
     ordinary local option at the named-tier modelled tuition/boost.
   - Universities were 3/4/6/4/5 against Egypt's 18; India's only
     ordinary-cutoff row cost 400,000 a year. Sixteen real universities
     with real founding years spread cutoff/sector/city; tuition is a
     modelled budget and the quoted budget is the charged budget.
   - aus/sgp/bra emerging-tech employers were generic placeholders
     ("Cloud Infrastructure Provider") where other countries listed
     real firms. Real firms with founding years now stand there.
   - Present-day employer names leaked onto early boards (Westpac
     1982 on 1960, merged hospital names, Aspen before its parent).
     Founding rows 471 -> 502, named unknowns 698 -> 682. The weak11-d
     count pin (471/698) needs the integration repin with these numbers.
   - Generic housing rows were named for the whole country with no
     city on the lease card; they read tier + city now.
   - Merged career tracks carried no era field; availableFrom (the
     binding year for the country) now travels with the row, and the
     tech-niche card quotes its starting price (the charge formula).
   Residuals, not fixed here: V1_VENUES is a dead catalogue (48 rows,
   10 countries at zero, no consumer) — adding rows would be padding;
   generic emerging employers remain in ecommerce/social/ai/data/
   content/delivery/ev/renewables in every country; generic school
   dominance remains outside the five thinnest catalogues. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(k) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const inst = await import('../src/data/institutions.js');
const { employerFoundedYear, EMPLOYER_FOUNDED, EMPLOYER_FOUNDED_UNKNOWN } = await import('../src/data/employerFounded.js');
const { getMergedCareerTracks, employerCandidates, applyToUniversity, eligibleMajorsFor } = await import('../src/systems/careerEducationEngine.js');
const { annualUniversityBudget } = await import('../src/data/universityCosts.js');
const { TECH_NICHES, renderTech, initTech, techBase } = await import('../src/systems/techStartup.js');
const { formatMoney } = await import('../src/data/countries.js');

const THIN = ['ind', 'sgp', 'aus', 'bra', 'jpn'];

/* 1. No generic school strictly dominates a named school in its tier:
      the local placeholder costs the named-tier anchor and boosts the
      named-tier boost, and reads as a local school, not a country. */
for (const c of THIN) {
  const schools = inst.getSchoolsFor(c, 2026);
  assert.equal(schools.length, 15 /* weak19-on-main: thin-country parity lifts schools 12 -> 15 */, `${c} schools stay 15`);
  for (const tier of ['private', 'international']) {
    const local = schools.find(s => s.id === `${c}_${tier === 'private' ? 'priv' : 'intl'}_sch`);
    assert.ok(local, `${c} ${tier} local row`);
    assert.match(local.name, /^Local (private|international) school/, `${c} ${tier} reads local`);
    assert.equal(local.modelled, true, `${c} ${tier} labelled modelled`);
    const named = schools.filter(s => s.tier === tier && s.id !== local.id && s.city);
    assert.ok(named.length, `${c} ${tier} named schools exist`);
    for (const n of named) {
      assert.ok(!(local.annualTuition2026 < n.annualTuition2026 && local.academicBoost > n.academicBoost),
        `${c} local ${tier} does not dominate ${n.name}`);
      assert.equal(local.annualTuition2026, n.annualTuition2026, `${c} ${tier} tuition at named anchor`);
      assert.equal(local.academicBoost, n.academicBoost, `${c} ${tier} boost at named anchor`);
    }
  }
}

/* 2. Universities: counts, era gates, ordinary affordable route, and
      quote = charge (the budget quoted is the budget enrolment uses). */
{
  const counts = { ind: 10, sgp: 10, aus: 11, bra: 10, jpn: 11 }; /* weak19-on-main thin-country parity */
  for (const c of THIN) assert.equal(inst.getUniversitiesFor(c, 2026).length, counts[c], `${c} universities`);
  assert.ok(!inst.getUniversitiesFor('sgp', 2008).some(u => u.id === 'd-uni-sutd'), 'SUTD not offered before 2009');
  assert.ok(inst.getUniversitiesFor('sgp', 2009).some(u => u.id === 'd-uni-sutd'), 'SUTD offered from 2009');
  assert.ok(!inst.getUniversitiesFor('ind', 1977).some(u => u.id === 'd-uni-anna'), 'Anna University not offered before 1978');
  assert.ok(inst.getUniversitiesFor('aus', 1960).some(u => u.id === 'd-uni-monash'), 'Monash (1958) stands in 1960');
  for (const c of THIN) for (const u of inst.getUniversitiesFor(c, 2026)) {
    assert.ok(inst.universityCity(u), `${u.name} has a city`);
    assert.ok(u.feeBasis, `${u.name} fee basis stated`);
    if (u.id.startsWith('d-uni-')) assert.match(u.feeBasis, /not an institutional fee quote/, `${u.name} fee labelled an estimate`);
  }
  /* India: an ordinary score opens an affordable public university. */
  const S = createNewLifeState({ seed: 42, country: 'ind', birthYear: 2008, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 18;
  S.education.stage = 'graduated_high'; S.education.highSchoolScore = 72;
  S.money.cash = 500000;
  const delhi = inst.getUniversitiesFor('ind', 2026).find(u => u.id === 'd-uni-delhi');
  assert.ok(eligibleMajorsFor(S, delhi, 72).length > 0, 'score 72 opens majors at University of Delhi');
  const quoted = annualUniversityBudget(S, delhi, 'business');
  assert.ok(quoted < 100000, `Delhi budget ${quoted} is an ordinary public budget, not Manipal money`);
  for (const c of THIN) {
    const T = createNewLifeState({ seed: 43, country: c, birthYear: 2008, familyTier: 'middle', gender: 'f' });
    ensureExtendedState(T);
    T.year = 2026; T.month = 1; T.player.age = 18;
    T.education.stage = 'graduated_high'; T.education.highSchoolScore = 99; T.money.cash = 1e9;
    for (const u of inst.getUniversitiesFor(c, 2026).filter(x => x.id.startsWith('d-uni-'))) {
      assert.ok(eligibleMajorsFor(T, u, 99).length > 0, `${u.name} opens majors`);
      assert.ok(Number.isFinite(annualUniversityBudget(T, u, 'business')), `${u.name} budget finite`);
    }
  }
  const r = applyToUniversity(S, 'd-uni-delhi', 'business', 'self');
  assert.ok(r.ok, `enrolment at Delhi: ${r.msg}`);
  assert.equal(S.education.university.annualTuition, quoted, 'charged budget equals quoted budget');
}

/* 3. Emerging-tech employers in aus/sgp/bra are real firms, era-gated
      by founding year; no generic placeholder stands in those rows. */
{
  const v1 = (await import('../src/data/v1CompaniesByCountry.js')).V1_COMPANIES_BY_COUNTRY;
  const generic = /^(Local Computer|Corporate IT|Web Design|Software Product|Mobile Application|Digital Product|Managed Security|Corporate Security|Cloud Infrastructure|Software Platform)/;
  for (const c of ['aus', 'sgp', 'bra']) {
    for (const ind of ['emerging_pc_support', 'emerging_web_dev', 'emerging_mobile_apps', 'emerging_cybersecurity', 'emerging_cloud_devops']) {
      for (const row of v1[c][ind]) {
        assert.ok(!generic.test(row.name), `${c} ${ind}: ${row.name} is a real firm`);
        assert.ok(row.founded > 1900, `${c} ${ind}: ${row.name} carries its founding year`);
        assert.equal(employerFoundedYear(row.name), row.founded, `${row.name} founding row agrees with pool`);
      }
    }
  }
  const board = (year, c) => {
    const names = new Set();
    const tr = getMergedCareerTracks(year, c);
    for (const t of Object.keys(tr)) for (const n of employerCandidates(c, year, t, tr[t].industry)) names.add(n);
    return names;
  };
  assert.ok(!board(2010, 'aus').has('CyberCX'), 'CyberCX (2019) not on a 2010 board');
  assert.ok(board(2026, 'aus').has('CyberCX'), 'CyberCX on a 2026 board');
  assert.ok(!board(2000, 'bra').has('Nubank'), 'Nubank (2013) not on a 2000 board');
  assert.ok(board(2026, 'sgp').has('Grab'), 'Grab on a 2026 Singapore board');
}

/* 4. Founding leaks closed; counts are the repin numbers. */
{
  const ADDED = { Westpac: 1982, 'Aspen Pharmacare Australia': 1997, 'Lojas Renner': 1965,
    'Turkish Airlines Technic': 2006, 'Westminster Academy': 2006,
    'Karolinska University Hospital': 2004, 'Sahlgrenska University Hospital': 1997,
    'Geneva University Hospitals': 1995, 'Modern English School Cairo': 1990,
    'Nesma & Partners': 1981, Petrojet: 1975, 'Nobel İlaç': 1964, Apotex: 1974,
    Chevron: 1984, Enbridge: 1998, 'ICA Gruppen': 2013 };
  for (const [name, year] of Object.entries(ADDED)) {
    assert.equal(employerFoundedYear(name), year, name);
    assert.ok(!EMPLOYER_FOUNDED_UNKNOWN.some(([n]) => n === name), `${name} not unknown`);
  }
  assert.equal(EMPLOYER_FOUNDED.length, 502, 'founding rows after weak12-d');
  assert.equal(EMPLOYER_FOUNDED_UNKNOWN.length, 682, 'named unknowns after weak12-d');
  const board = (year, c) => {
    const names = new Set();
    const tr = getMergedCareerTracks(year, c);
    for (const t of Object.keys(tr)) for (const n of employerCandidates(c, year, t, tr[t].industry)) names.add(n);
    return names;
  };
  assert.ok(!board(1960, 'aus').has('Westpac'), 'Westpac name not on a 1960 board');
  assert.ok(board(1990, 'aus').has('Westpac'), 'Westpac on a 1990 board');
  assert.ok(!board(1990, 'aus').has('Aspen Pharmacare Australia'), 'Aspen not on a 1990 board');
  assert.ok(!board(1960, 'swe').has('Karolinska University Hospital'), 'merged hospital name not on a 1960 board');
}

/* 5. Housing generic rows read tier + city; district rows unchanged. */
for (const c of THIN) {
  const rows = inst.getHousingFor(c, 2026);
  assert.equal(rows.length, 30 /* weak19-on-main thin-country parity housing 24 -> 30 */, `${c} housing stays 30`);
  assert.ok(!rows.some(h => /^(India|Singapore|Australia|Brazil|Japan) (Modest|Standard|Upscale)/.test(h.name)),
    `${c} no country-named home`);
  assert.ok(rows.some(h => /^(Modest|Standard) apartment, /.test(h.name)), `${c} generic row names its city`);
}
assert.equal(inst.getHousingFor('egy', 2026)[0].name, 'Shubra', 'Egypt district rows unchanged');

/* 6. Era field on merged tracks; tech niches gated and priced on card. */
{
  const t2026 = getMergedCareerTracks(2026, 'ind');
  for (const tr of Object.values(t2026)) assert.ok(tr.availableFrom >= 1960, `${tr.id} carries an era field`);
  assert.equal(t2026.data_science.availableFrom, 2008);
  assert.equal(t2026.qa_engineering.availableFrom, 1995);
  assert.equal(t2026.software.availableFrom, 1960);
  for (const [id, n] of Object.entries(TECH_NICHES)) assert.ok(n.availableFrom > 1900, `${id} niche era-gated`);
  const S = createNewLifeState({ seed: 7, country: 'ind', birthYear: 1996, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 30;
  const b = { id: 'biz1', name: 'Test Co', country: 'ind', figuresCurrency: 'ind', staff: [] };
  initTech(S, b);
  const html = renderTech(S, b, 'products');
  const saasPrice = Math.max(1, Math.round(techBase(S, b) * TECH_NICHES.saas.price));
  assert.ok(html.includes(formatMoney(saasPrice, 'ind')), 'niche card quotes the starting price the choice charges');
  assert.match(html, /\(modelled\)/, 'niche price labelled modelled');
}
console.log('ok weak12-d catalogue parity');
