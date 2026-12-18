/* Four-lives playtest slice A (2026-12-18): era, culture, localization,
   calendar age vs date of birth, and location moves. Egypt born 1980,
   USA born 2000, Saudi born 1990, UK born 1965 were the played lives.
   Every assertion is the whole sentence or exact figure the player sees. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const inst = await import('../src/data/institutions.js');
const eduX = await import('../src/data/educationExtras.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const visa = await import('../src/systems/visaMigrationEngine.js');
const ce = await import('../src/systems/careerEducationEngine.js');
const shop = await import('../src/data/megaCarsAndShop.js');
const fin = await import('../src/data/megaFinanceAndMarkets.js');
const uc = await import('../src/data/universityCosts.js');
const nl = await import('../src/systems/narrativeLoans.js');
const prog = await import('../src/systems/progressEngine.js');
const est = await import('../src/systems/estateShares.js');
const portraits = await import('../src/ui/portraits.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const life = (country, birthYear, opts = {}) => {
  const S = createNewLifeState({ country, birthYear, seed: 3, familyTier: 'middle', ...opts });
  ensureExtendedState(S);
  return S;
};

/* 1. A city that does not exist yet is not a birthplace. New Cairo was
   founded in 2000 and Sheikh Zayed in 1995; a 1980 Egyptian life that
   picks either is born in Cairo, and the journal says so. */
{
  for (const picked of ['New Cairo', 'Sheikh Zayed']) {
    const S = life('egy', 1980, { city: picked });
    assert.equal(S.city, 'Cairo', `${picked} does not exist in 1980`);
    assert.ok(!S.journal.some(j => j.text.includes(`near ${picked}`) || j.text.includes(`Born in ${picked}`)),
      `the birth line never names ${picked} in 1980`);
  }
  const housing1980 = inst.getHousingFor('egy', 1980);
  assert.ok(!housing1980.some(h => h.city === 'New Cairo' || h.city === 'Sheikh Zayed'),
    'no 1980 home stands in a city founded later');
}

/* 2. Choosing a city means living in it: no "small town near" the
   city the player picked. */
{
  const S = life('egy', 1980, { city: 'Mansoura' });
  assert.equal(S.city, 'Mansoura');
  assert.ok(['city_centre', 'suburb'].includes(S.housing.settlement),
    'a chosen city is a city settlement, not a small town near it');
  assert.ok(S.journal.some(j => j.text.startsWith('Born in Mansoura, Egypt in 1980')),
    'the birth line names the chosen city itself');
}

/* 3. Egypt 1986: no STEM track (2011), no IGCSE track (1988), no
   Coding Club and no robots. */
{
  const tracks = eduX.tracksOpenIn('egy', 1986).map(t => t.id);
  assert.ok(!tracks.includes('egy_stem'), 'the STEM schools track does not exist in 1986');
  assert.ok(!tracks.includes('egy_igcse'), 'the IGCSE track does not exist in 1986');
  const clubs = [...eduX.clubsOpenIn('school', 1986), ...eduX.clubsOpenIn('university', 1986)];
  assert.ok(!clubs.some(c => /coding|robot/i.test(c.name)), 'no Coding Club or robotics team in 1986');
  const S = life('egy', 1972);
  S.year = 1986; S.player.age = 16; S.education.stage = 'high';
  const refused = ce.setTrack(S, 'egy_stem');
  assert.equal(refused.ok, false);
  assert.match(refused.msg, /does not exist in 1986\.$/);
}

/* 4. UK 1971: O-levels, not GCSEs; no BTEC (1984); a girl is not
   offered Harrow, Eton, Winchester or Westminster. */
{
  assert.equal(eduX.britishExamName(1971), 'O-levels');
  assert.equal(eduX.britishExamName(1990), 'GCSEs');
  assert.ok(!eduX.tracksOpenIn('gbr', 1971).some(t => t.id === 'gbr_btec'),
    'BTEC does not exist in 1971');
  const girls = inst.getSchoolsFor('gbr', 1971, 'f').map(s => s.name);
  for (const boys of ['Harrow School', 'Eton College', 'Winchester College', 'Westminster School'])
    assert.ok(!girls.includes(boys), `${boys} is not offered to a girl in 1971`);
  const clubs = eduX.clubsOpenIn('school', 1971);
  assert.ok(!clubs.some(c => /coding/i.test(c.name)), 'no Coding Club in 1971');
}

/* 5. Egypt 1998: no Online Retail, no Webmaster, no dog-walker gig.
   The same year in the USA keeps them. */
{
  const egy1998 = ce.getMergedCareerTracks(1998, 'egy');
  assert.ok(!egy1998.ecommerce_operations, 'Online Retail is not an Egyptian career in 1998');
  assert.ok(!egy1998.web_development, 'Webmaster is not an Egyptian career in 1998');
  const usa1998 = ce.getMergedCareerTracks(1998, 'usa');
  assert.ok(usa1998.ecommerce_operations, 'Online Retail exists in the USA in 1998');
  const { V1_PARTTIME_JOBS } = await import('../src/data/megaCareerEduMedical.js');
  const dogWalker = V1_PARTTIME_JOBS.find(g => g.id === 'dog_walker');
  const egy = life('egy', 1980); egy.year = 1998; egy.player.age = 18;
  assert.equal(cls.gigOfferedHere(egy, dogWalker), false, 'paid dog walking is not offered in 1998 Egypt');
  const usa = life('usa', 1980); usa.year = 1998; usa.player.age = 18;
  assert.equal(cls.gigOfferedHere(usa, dogWalker), true, 'paid dog walking is offered in 1998 USA');
}

/* 6. Nusuk is a 2023 platform: 2005 and 2015 Umrah never names it. */
{
  assert.equal(cls.eraTripName('Official Nusuk Umrah Package', 2005), 'Umrah Package');
  assert.equal(cls.eraTripName('Nusuk Umrah', 2015), 'Umrah');
  assert.equal(cls.eraTripName('Umrah, Makkah & Madinah (Nusuk)', 2015), 'Umrah, Makkah & Madinah');
  const { ALL_VACATIONS } = await import('../src/data/megaCareerEduMedical.js');
  const umrah = ALL_VACATIONS.find(v => v.pilgrimage === 'umrah');
  for (const year of [2005, 2015]) {
    const S = life('egy', 1975); S.year = year; S.player.age = 30; S.money.cash = 500000;
    const shown = cls.vacationFor(S, umrah);
    assert.ok(!/Nusuk/.test(`${shown.name} ${shown.desc}`), `no Nusuk in the ${year} Umrah row`);
    const plan = cls.planTrip(S, umrah.id);
    assert.equal(plan.ok, true, plan.msg);
    assert.ok(!/Nusuk/.test(plan.msg), `no Nusuk in the ${year} plan message`);
    assert.ok(!S.tripPlans.at(-1).papers.some(p => /Nusuk/.test(p)), `no Nusuk in the ${year} papers`);
  }
}

/* 7. Egyptian T-Bills yielded about 9.5% in 2005, not 22.5%. */
{
  const tbill = fin.GLOBAL_MARKET_ASSETS.find(a => a.id === 'tbill_egy');
  assert.equal(fin.marketAssetYield(tbill, 2005), 0.095);
  assert.notEqual(fin.marketAssetYield(tbill, 2005), 0.225);
}

/* 8. KFUPM admitted its first women in 2019, not in 2008. */
{
  assert.ok(!inst.getUniversitiesFor('sau', 2008, 'f').some(u => u.id === 'sau_kfupm'),
    'KFUPM is not offered to a Saudi woman in 2008');
  assert.ok(inst.getUniversitiesFor('sau', 2019, 'f').some(u => u.id === 'sau_kfupm'),
    'KFUPM is offered to a Saudi woman in 2019');
  const S = life('sau', 1990, { gender: 'f' });
  S.year = 2008; S.month = 9; S.player.age = 18; S.money.cash = 500000;
  S.education.stage = 'graduated_high'; S.education.highSchoolScore = 99;
  const refused = ce.applyToUniversity(S, 'sau_kfupm', 'cs');
  assert.equal(refused.ok, false);
  assert.equal(refused.msg,
    'King Fahd University of Petroleum and Minerals did not admit women in 2008. Its first women students entered in 2019.');
}

/* 9. A Saudi woman could not hold a driving licence before June 2018. */
{
  const S = life('sau', 1990, { gender: 'f' });
  S.year = 2017; S.month = 6; S.player.age = 27; S.money.cash = 50000;
  const cash0 = S.money.cash;
  const refused = cls.obtainOrRenewDrivingLicence(S);
  assert.equal(refused.ok, false);
  assert.equal(refused.msg, 'Women cannot hold a driving licence in Saudi Arabia yet. The ban ends in June 2018.');
  assert.equal(S.money.cash, cash0, 'the refusal charged nothing');
  S.year = 2019;
  assert.equal(cls.drivingBanReason(S), null, 'the ban is gone in 2019');
}

/* 10. Bank branding follows the year: NCB before SNB (2021), SABB
   before Saudi Awwal (2023), Midland before HSBC UK (1999). */
{
  const sau2010 = inst.getBanksFor('sau', 2010).map(b => b.name);
  assert.ok(sau2010.includes('National Commercial Bank (AlAhli)'), 'the 2010 Saudi bank is NCB');
  assert.ok(!sau2010.some(n => /Saudi National Bank|Saudi Awwal/.test(n)), 'no SNB or Saudi Awwal branding in 2010');
  const gbr1984 = inst.getBanksFor('gbr', 1984).map(b => b.name);
  assert.ok(gbr1984.includes('Midland Bank'), 'the 1984 UK bank is Midland');
  assert.ok(!gbr1984.some(n => /HSBC/.test(n)), 'no HSBC UK branding in 1984');
}

/* 11. The iPhone 6s reached shops in September 2015, not February. */
{
  const iphone = shop.SHOP_MEGA_CATALOG.find(i => i.id === 'sh_17');
  assert.equal(shop.shopAvailableIn(iphone, 2015, 2), false);
  assert.equal(shop.shopAvailableIn(iphone, 2015, 9), true);
  const S = life('usa', 1990);
  S.year = 2015; S.month = 2; S.player.age = 25; S.money.cash = 100000;
  const cash0 = S.money.cash;
  const refused = cls.purchaseShopCatalogItem(S, 'sh_17', 'cash');
  assert.equal(refused.ok, false);
  assert.equal(refused.msg, 'Apple iPhone 6s is not sold yet in 2015.');
  assert.equal(S.money.cash, cash0, 'the refusal charged nothing');
}

/* 12. UK grant era: Hull charged a UK home student no tuition in
   1984, and there was no UK student loan until 1990. */
{
  const S = life('gbr', 1966);
  S.year = 1984; S.month = 9; S.player.age = 18;
  const hull = inst.getUniversitiesFor('gbr', 1984).find(u => /Hull/.test(u.name));
  assert.equal(uc.annualUniversityBudget(S, hull, 'cs'), 0,
    'a UK home student paid no tuition in 1984');
  assert.equal(nl.studentLoanOpen(S), false, 'no UK student loan in 1984');
  S.year = 1990;
  assert.equal(nl.studentLoanOpen(S), true, 'the UK student loan exists from 1990');
  const egy = life('egy', 1970); egy.year = 2005; egy.player.age = 35;
  assert.equal(nl.studentLoanOpen(egy), false, 'Egypt has no student-loan product');
}

/* 13. Salonat, shabka, mahr and qaima stay in the countries whose
   marriage custom carries them. */
{
  for (const country of ['usa', 'gbr']) {
    const S = life(country, 1995);
    S.year = 2025; S.month = 6; S.player.age = 30; S.money.cash = 100000;
    const html = strip(views.renderPeopleTabHtml(S, { peopleSub: 'marriage' }));
    assert.ok(!/Salonat|shabka|mahr|qaima/i.test(html),
      `no salonat/shabka/mahr/qaima on the ${country} people tab`);
  }
  const egy = life('egy', 1995);
  egy.year = 2025; egy.month = 6; egy.player.age = 30; egy.money.cash = 100000;
  assert.ok(/Salonat/.test(strip(views.renderPeopleTabHtml(egy, { peopleSub: 'marriage' }))),
    'the Salonat match is still offered in Egypt');
}

/* 14. A USA or UK marriage creates no deferred-mahr debt on the
   estate; an Egyptian marriage does. */
{
  for (const [country, owed] of [['usa', 0], ['gbr', 0], ['egy', 50000]]) {
    const S = life(country, 1990);
    S.marriage.couples = [{ stage: 'married', country, partnerA: 'player', partnerB: 'x',
      money: { mahrDeferred: 50000, mahrDeferredPaid: 0 } }];
    assert.equal(est.deferredMahrDebt(S, 'player').owed, owed,
      `deferred mahr owed for a ${country} marriage is ${owed}`);
  }
}

/* 15. Nobody applies for a visa to their own country, and the Gulf
   kafala desk never offers a citizen their own country. */
{
  const usa = life('usa', 1995); usa.year = 2025; usa.player.age = 30;
  const desk = visa.embassyDeskSpecs(usa);
  assert.ok(!desk.some(v => v.id === 'us_b1b2'), 'no US visa on a US citizen desk');
  assert.ok(!desk.some(v => v.covers.length === 1 && v.covers[0] === 'usa'),
    'no own-country visa spec at all');
  const gbr = life('gbr', 1995); gbr.year = 2025; gbr.player.age = 30;
  assert.ok(!visa.embassyDeskSpecs(gbr).some(v => v.id === 'uk_visitor'),
    'no UK visitor visa on a UK citizen desk');
  const sau = life('sau', 1995); sau.year = 2025; sau.player.age = 30;
  assert.match(visa.gulfChannelLock(sau, 'sau', 'direct_hire') || '',
    /citizen of Saudi Arabia\. You need no kafala sponsor/);
}

/* 16. Schengen membership by year: Sweden from 2001, Switzerland
   from 2008, and no Schengen visa before 1995. */
{
  const covers = y => visa.consularVisasForYear(y).find(v => v.id === 'schengen_c')?.covers || [];
  assert.ok(!covers(2000).includes('swe'), 'Sweden is not Schengen in 2000');
  assert.ok(covers(2005).includes('swe'), 'Sweden is Schengen in 2005');
  assert.ok(!covers(2005).includes('che'), 'Switzerland is not Schengen in 2005');
  assert.ok(covers(2020).includes('che'), 'Switzerland is Schengen in 2020');
  assert.equal(visa.visitVisaSpecFor('che', 2005).id, 'visit_che');
  assert.equal(visa.visitVisaSpecFor('che', 2020).id, 'schengen_c');
  assert.ok(!visa.consularVisasForYear(1990).some(v => v.id === 'schengen_c'),
    'there is no Schengen visa in 1990');
}

/* 17. Trip funds are era-scaled: a 2005 Turkey trip from Egypt asks
   for thousands of pounds, not a 2026-lira fortune. */
{
  const S = life('egy', 1975); S.year = 2005; S.player.age = 30;
  const spec = visa.embassyDeskSpecs(S).find(v => v.covers.includes('tur'));
  const funds = visa.consularTripFunds(S, spec);
  assert.ok(funds.total > 0 && funds.total < 20000,
    `2005 Turkey trip funds are sane (${funds.total} EGP)`);
}

/* 18. Milestones speak the local currency: no EGP in Saudi wording. */
{
  const S = life('sau', 1990); S.year = 2025; S.player.age = 35;
  const million = prog.achievementDescFor(S, 'first_million');
  assert.ok(!/EGP/.test(million), `the Saudi million milestone names no EGP: ${million}`);
  assert.ok(/SAR/.test(million), `the Saudi million milestone names SAR: ${million}`);
  const helped = prog.achievementDescFor(S, 'helped_family');
  assert.ok(!/EGP/.test(helped), `the Saudi helped-family milestone names no EGP: ${helped}`);
}

/* 19. The USA pet shelf and names are local: no Egyptian Mau, no
   falcon, no Faris. Gulf clothing is not a default USA look. */
{
  const S = life('usa', 1995); S.year = 2025; S.player.age = 30;
  const labels = cls.petCatalogFor(S).map(p => p.label);
  assert.ok(labels.includes('Domestic Cat'), 'the USA cat is a domestic cat');
  assert.ok(!labels.some(l => /Egyptian|Falcon/.test(l)), 'no Egyptian cat or falcon in the USA');
  assert.ok(!cls.petNamesFor(S).includes('Faris'), 'Faris is not a default USA pet name');
  const pool = portraits.wardrobePoolFor({ nationality: 'usa', residenceCountry: 'usa', appearance: {} });
  assert.ok(!pool.some(w => w.style === 'thobe'), 'no white thobe in the default USA wardrobe pool');
  const shemagh = portraits.INK_PORTRAIT_ARCHETYPES.find(a => a.id === 'p_man_shemagh');
  assert.equal(portraits.inkArchetypeFits(shemagh,
    { age: 30, gender: 'm', nationality: 'usa', residenceCountry: 'usa', appearance: {} }), false,
    'the shemagh portrait does not fit a USA man by default');
}

/* 20. A flat tyre in the USA is a flat tire. */
{
  const { EVENTS_EVERYDAY_FAMILY } = await import('../src/data/eventsEverydayFamily.js');
  const events = EVENTS_EVERYDAY_FAMILY || [];
  const puncture = events.find(e => e.id === 'ev_life_puncture');
  assert.ok(puncture, 'the puncture event exists');
  {
    const S = life('usa', 1995); S.year = 2025; S.player.age = 30;
    const built = puncture.build(S, {});
    assert.equal(built.title, 'A Flat Tire on the Way Home');
    const uk = life('gbr', 1995); uk.year = 2025; uk.player.age = 30;
    assert.equal(puncture.build(uk, {}).title, 'A Flat Tyre on the Way Home');
  }
}

/* 21. Calendar age follows the date of birth: a created 35-year-old
   is 35 on the calendar, and a drifted age is repaired from the DOB. */
{
  const S = life('usa', 1990); S.year = 2025; S.month = 6;
  const dana = createPerson(S, { gender: 'f', age: 35, role: 'friend' });
  const calendarAge = S.year - dana.birthYear - (S.month < dana.birthMonth ? 1 : 0);
  assert.equal(dana.age, 35);
  assert.equal(calendarAge, 35, 'Dana is 35 by her date of birth too');
  dana.age = 60;
  S.people[dana.id] = dana;
  ensureExtendedState(S);
  assert.equal(dana.age, 35, 'a drifted age of 60 is repaired to the DOB age of 35');
}

/* 22. Enrolling moves you to the university city: MIT is Cambridge,
   not Chicago; Hull is Hull, not Manchester. */
{
  const usa = life('usa', 2000, { city: 'Chicago', familyTier: 'rich' });
  usa.year = 2018; usa.month = 9; usa.player.age = 18; usa.money.cash = 5000000;
  usa.education.stage = 'graduated_high'; usa.education.highSchoolScore = 99;
  const mit = inst.getUniversitiesFor('usa', 2018).find(u => u.id === 'usa_mit');
  const enrolled = ce.applyToUniversity(usa, mit.id, 'cs');
  assert.equal(enrolled.ok, true, enrolled.msg);
  assert.equal(usa.city, 'Cambridge', 'enrolling at MIT moves the student to Cambridge');
  assert.ok(usa.journal.some(j => j.text.includes('moved from Chicago to Cambridge')),
    'the journal records the move to the university city');

  const uk = life('gbr', 1966, { city: 'Manchester' });
  uk.year = 1984; uk.month = 9; uk.player.age = 18; uk.money.cash = 50000;
  uk.education.stage = 'graduated_high'; uk.education.highSchoolScore = 99;
  const hull = inst.getUniversitiesFor('gbr', 1984).find(u => /Hull/.test(u.name));
  const enrolledUk = ce.applyToUniversity(uk, hull.id, 'cs');
  assert.equal(enrolledUk.ok, true, enrolledUk.msg);
  assert.equal(uk.city, 'Hull', 'enrolling at Hull moves the student to Hull');
}

/* 23. Forty Candles is a fortieth-birthday scene, not a 47-year-old's. */
{
  const src = await import('node:fs').then(fs =>
    fs.readFileSync(new URL('../src/systems/healthDirectorEngine.js', import.meta.url), 'utf8'));
  assert.ok(src.includes("age === 40 ? 'Forty Candles & Looking Back' : 'Looking Back'"),
    'the Forty Candles title is gated to age 40 exactly');
}

console.log('four-lives-a era/culture/age/location: all assertions passed');
