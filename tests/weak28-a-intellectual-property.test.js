/* Weak28 slice A: intellectual property & royalties.
   Before (measured on weak27 4a994eda): patent/copyright/trademark in
   zero files; "royalty" only the franchise brand royalty; creator
   income only the 2006+ sponsorship channel, landing gross untaxed.
   No book, album, artwork or program could be made, owned, licensed,
   copied, defended, sold or inherited. All figures modelled and
   labelled. Quote = charge throughout. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const ip = await import('../src/systems/intellectualProperty.js');
const { estateValue } = await import('../src/systems/estateShares.js');
const eco = await import('../src/systems/economyEngine.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country, age, year, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = opts.month ?? 6; S.country = country;
  S.money.cash = opts.cash ?? 5000000; S.pacing = 'monthly';
  if (opts.creativity != null) S.skills.creativity = opts.creativity;
  if (opts.smarts != null) S.player.vitals.smarts = opts.smarts;
  return S;
};
const journalHas = (S, text) => (S.journal || []).some(j => String(j.text || j) === text);

/* 1. Era gates, cooldown, quote = charge on making a work. */
{
  assert.equal(ip.createWorkQuote(mk('usa', 35, 1970), 'software').lock,
    'Not in 1970: a program you can own and license this way starts in 1980 (modelled). Before that there is no market here that pays its maker a royalty.',
    'no software IP in 1970, whole sentence');
  assert.equal(ip.createWorkQuote(mk('usa', 35, 1979), 'software').ok, false, 'still shut in 1979');
  assert.equal(ip.createWorkQuote(mk('usa', 35, 1980), 'software').ok, true, 'software opens in 1980 (modelled)');
  assert.equal(ip.createWorkQuote(mk('egy', 35, 1965), 'book').ok, true, 'a book can be owned in 1965 Egypt');
  assert.equal(ip.createWorkQuote(mk('gbr', 15, 2025), 'book').lock,
    'Your own work opens at 16; before that it is schoolwork, and the school keeps it.',
    'a minor is refused whole');
  const S = mk('gbr', 35, 2025, { creativity: 80, smarts: 85 });
  const q = ip.createWorkQuote(S, 'book');
  assert.equal(q.words,
    'Make a book for 672 GBP (modelled production cost). Most works earn little; a good one pays a royalty that fades month by month.',
    'the creation quote is whole');
  const before = S.money.cash;
  const r = ip.createWork(S, 'book', { title: 'The Long Platform' });
  assert.equal(r.ok, true, r.msg);
  assert.equal(before - S.money.cash, q.feeLocal, 'the charge is the quote, to the unit');
  assert.equal(r.msg,
    'The Long Platform is out: 51 GBP/month in royalties to start (modelled), fading as it ages. Making it cost 672 GBP as quoted.',
    'the creation result is whole');
  assert.equal(ip.createWorkQuote(S, 'book').lock,
    'Your last book is still new. The next one can start in June 2026 (modelled: a book takes 12 months of real work).',
    'the cooldown refuses a second book whole');
  /* Skewed market: the mean opening royalty is a small share of an
     entry wage, so a catalogue is side income, not a printer. */
  let total = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const X = mk('gbr', 35, 2025, { seed, creativity: 60, smarts: 60 });
    total += ip.createWork(X, 'book').royaltyLocal;
  }
  const mean = total / 200;
  assert.ok(mean < ip.entryMonthlyLocal(S) * 0.04,
    `mean opening royalty ${Math.round(mean)} GBP is under 4% of an entry wage (modelled skew)`);
}

/* 2. Registration: formal register vs automatic right, quote = charge,
      and the record strengthens a claim. */
{
  const gbr = mk('gbr', 35, 2025, { creativity: 80, smarts: 85 });
  const w = ip.createWork(gbr, 'book', { title: 'The Long Platform' }).work;
  const q = ip.registerWorkQuote(gbr, w.id);
  assert.equal(q.words,
    'Deposit dated evidence of The Long Platform for 134 GBP (modelled): the right itself is automatic here, and the dated deposit is what proves the work was yours first.',
    'Britain: automatic right, dated evidence, whole sentence');
  const before = gbr.money.cash;
  assert.equal(ip.registerWork(gbr, w.id).msg,
    'The Long Platform is on record for 134 GBP as quoted. A claim or licence now starts from proof, not memory.',
    'the registration result is whole');
  assert.equal(before - gbr.money.cash, q.feeLocal, 'registration charge is the quote');
  assert.equal(ip.registerWorkQuote(gbr, w.id).lock,
    'The Long Platform is already registered. The record stands; registering twice buys nothing.',
    'no second registration sold');
  const egy = mk('egy', 35, 2025, { creativity: 80, smarts: 85 });
  const ew = ip.createWork(egy, 'book', { title: 'Cairo Nights' }).work;
  assert.equal(ip.registerWorkQuote(egy, ew.id).words,
    'Register Cairo Nights for 346 EGP (modelled): the dated record is what a court and a licensee ask for first here.',
    'Egypt: formal register, whole sentence');
  const claim = { direction: 'for-you', country: 'gbr', registered: false };
  assert.ok(ip.claimWinChance(gbr, { ...claim, registered: true }) > ip.claimWinChance(gbr, claim),
    'a registered work wins more often than an unregistered one (modelled)');
  assert.ok(ip.claimWinChance(gbr, claim) > ip.claimWinChance(egy, { ...claim, country: 'egy' }),
    'the same claim is stronger in a stronger court (modelled country variation)');
}

/* 3. Decay, the catalogue cap, and taxed settlement in the tick. */
{
  const S = mk('usa', 40, 2025);
  S.ip.works.push({ id: 'w1', kind: 'book', country: 'usa', title: 'Old Bestseller',
    createdMonthIndex: ip.ipAbsMonth(S), quality: 90, baseMonthlyLocal: 10000,
    registered: true, uncleared: false, sold: false, advanceBalanceLocal: 0, valueLocal: 0 });
  const now = ip.workRoyaltyLocal(S, S.ip.works[0]);
  S.year += 3; S.month = 12; /* 42 months on: one half-life for a book */
  const later = ip.workRoyaltyLocal(S, S.ip.works[0]);
  assert.ok(Math.abs(later - now / 2) <= 1, `a book royalty halves in 42 months (${now} to ${later}, modelled)`);
  S.year = 2025; S.month = 7;
  const cashBefore = S.money.cash;
  const tick = ip.tickIpMonthly(S);
  assert.ok(tick.grossLocal > 9000, 'the royalty settles in the monthly tick');
  assert.ok(tick.taxLocal > 0, 'the royalty is taxed, not landed gross');
  assert.equal(tick.netLocal, tick.grossLocal - tick.taxLocal, 'net is gross less tax');
  assert.equal(S.money.cash - cashBefore, tick.netLocal, 'cash moves by exactly the net');
  assert.equal(tick.words,
    `Royalties and licence fees paid ${tick.grossLocal.toLocaleString('en-GB')} USD gross this month (modelled); tax of ${tick.taxLocal.toLocaleString('en-GB')} USD came off and ${tick.netLocal.toLocaleString('en-GB')} USD landed.`,
    'the settlement sentence is whole');
  assert.equal(ip.tickIpMonthly(S), null, 'the same month ticked twice pays once');
  /* Cap: ten huge works still pay at most the modelled catalogue cap. */
  const C = mk('gbr', 40, 2025);
  for (let i = 0; i < 10; i++)
    C.ip.works.push({ id: 'cw' + i, kind: 'book', country: 'gbr', title: 'Hit ' + i,
      createdMonthIndex: ip.ipAbsMonth(C), quality: 100, baseMonthlyLocal: 100000,
      registered: true, uncleared: false, sold: false, advanceBalanceLocal: 0, valueLocal: 0 });
  C.month = 7;
  const capped = ip.tickIpMonthly(C);
  assert.equal(capped.grossLocal, Math.round(ip.entryMonthlyLocal(C) * ip.IP_CATALOGUE_CAP_ENTRY),
    'the whole catalogue is capped against the entry wage (modelled)');
  /* No personal income tax country: the same royalty lands whole. */
  const sau = mk('sau', 40, 2025);
  sau.ip.works.push({ id: 'sw', kind: 'book', country: 'sau', title: 'Desert Lines',
    createdMonthIndex: ip.ipAbsMonth(sau), quality: 90, baseMonthlyLocal: 10000,
    registered: true, uncleared: false, sold: false, advanceBalanceLocal: 0, valueLocal: 0 });
  sau.month = 7;
  assert.equal(ip.tickIpMonthly(sau).taxLocal, 0, 'no royalty tax where there is no personal income tax');
}

/* 4. An advance is recouped out of royalties before money lands. */
{
  let found = null;
  for (let seed = 1; seed <= 300 && !found; seed++) {
    const S = mk('usa', 35, 2025, { seed, creativity: 95, smarts: 95 });
    const r = ip.createWork(S, 'book', { title: 'Advance Book' });
    if (r.work.advanceBalanceLocal > 0) found = { S, r };
  }
  assert.ok(found, 'a strong work draws a publisher advance (modelled)');
  const { S, r } = found;
  assert.match(r.msg, /A publisher paid a [\d,]+ USD advance \(modelled\), recouped out of royalties before you see another unit\./,
    'the advance sentence is whole');
  S.month = 7;
  const tick = ip.tickIpMonthly(S);
  assert.equal(tick.royaltyLocal, 0, 'royalties recoup the advance before landing');
  assert.ok(r.work.advanceBalanceLocal < r.royaltyLocal * 2, 'the advance balance fell by the royalty');
}

/* 5. Licensing: fixed fee, term, exclusivity stops your own royalty,
      two non-exclusive at most, quote = signing payment. */
{
  const S = mk('gbr', 35, 2025, { creativity: 80, smarts: 85 });
  const w = ip.createWork(S, 'book', { title: 'The Long Platform' }).work;
  const q = ip.licenceQuote(S, w.id);
  assert.equal(q.words,
    'License The Long Platform non-exclusively for 24 months: 38 GBP on signing and 38 GBP a month fixed (modelled). The fee does not fade with the work; the term does end.',
    'the licence quote is whole');
  const before = S.money.cash;
  const signed = ip.signLicence(S, w.id);
  assert.equal(S.money.cash - before, q.signingLocal, 'the signing payment is the quote');
  assert.equal(signed.msg,
    'The Long Platform licensed non-exclusively: 38 GBP landed on signing and 38 GBP/month follows for 24 months (modelled).',
    'the licence result is whole');
  ip.signLicence(S, w.id);
  assert.equal(ip.licenceQuote(S, w.id).lock,
    'The Long Platform already carries two licences (modelled limit). A third buyer would pay for an audience the first two already reach.',
    'a third licence is refused whole');
  assert.match(ip.licenceQuote(S, w.id, { exclusive: true }).lock,
    /^The Long Platform already has a licence running\. An exclusive deal has to wait until /,
    'exclusive waits for running licences');
  /* The fee is fixed while the royalty fades under it. */
  S.year += 2;
  assert.equal(S.ip.licences[0].monthlyFeeLocal, 38, 'the licence fee does not fade');
  assert.ok(ip.workRoyaltyLocal(S, w) < 51, 'the royalty under it did fade');
  /* Term ends in the tick and the fee stops. */
  S.month = 7;
  ip.tickIpMonthly(S);
  assert.equal(S.ip.licences[0].status, 'ended', 'the licence ends at its term');
  assert.ok(journalHas(S, 'The licence on The Long Platform ran out after 24 months. The 38 GBP a month stops; the work is yours to license again.'),
    'the licence ending is journalled whole');
  /* Exclusive: your own royalty stops while it runs. */
  const E = mk('usa', 40, 2025);
  E.ip.works.push({ id: 'ew', kind: 'music', country: 'usa', title: 'Big Album',
    createdMonthIndex: ip.ipAbsMonth(E), quality: 90, baseMonthlyLocal: 2000,
    registered: true, uncleared: false, sold: false, advanceBalanceLocal: 0, valueLocal: 0 });
  const ex = ip.signLicence(E, 'ew', { exclusive: true });
  assert.equal(ex.monthlyFeeLocal, 3000, 'exclusive pays over today\u2019s royalty (modelled)');
  assert.equal(ip.workRoyaltyLocal(E, E.ip.works[0]), 0, 'your own royalty stops under an exclusive licence');
  assert.match(ip.licenceQuote(E, 'ew').lock, /^Big Album is already under an exclusive licence until /,
    'nobody else can take an exclusively licensed work');
}

/* 6. Patents: cost, wait by country, grant and refusal, renewal lapse. */
{
  const usa = mk('usa', 40, 2025);
  const q = ip.patentQuote(usa);
  assert.equal(q.words,
    'File a patent for 3,950 USD (modelled filing and attorney). Examination takes about 24 months here; most filings are refused or narrowed, and the fee is gone either way. A granted patent runs twenty years with a yearly renewal fee, and earns only if someone licenses it.',
    'the patent quote is whole');
  assert.ok(ip.patentQuote(mk('egy', 40, 2025)).waitMonths > q.waitMonths,
    'examination waits longer in Egypt than the USA (modelled)');
  const before = usa.money.cash;
  const filed = ip.filePatent(usa, { title: 'Self-sealing valve' });
  assert.equal(before - usa.money.cash, q.feeLocal, 'the filing charge is the quote');
  assert.equal(filed.msg,
    'Patent filed on Self-sealing valve for 3,950 USD as quoted. Examination runs about 24 months (modelled); a refusal keeps the fee.',
    'the filing result is whole');
  assert.match(ip.patentQuote(usa).lock, /^Your last filing is still being examined until /,
    'one examination at a time');
  /* Grant and refusal both happen across seeds; the fee is gone either way. */
  let granted = 0, refused = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const S = mk('usa', 40, 2025, { seed, creativity: 80, smarts: 85 });
    const p = ip.filePatent(S, { title: 'Valve ' + seed }).patent;
    S.year = 2027; S.month = 7;
    ip.tickIpMonthly(S);
    if (p.status === 'granted') granted++;
    if (p.status === 'refused') refused++;
  }
  assert.ok(granted > 0 && refused > 0, `examination grants some and refuses some (${granted} granted, ${refused} refused of 60)`);
  /* A granted patent earns only licensed, and lapses unpaid. */
  const G = mk('usa', 40, 2025);
  G.ip.patents.push({ id: 'gp', title: 'Granted Valve', country: 'usa', quality: 80,
    filedMonthIndex: ip.ipAbsMonth(G) - 24, status: 'granted',
    grantedMonthIndex: ip.ipAbsMonth(G), expiresMonthIndex: ip.ipAbsMonth(G) + 216,
    nextRenewalMonthIndex: ip.ipAbsMonth(G) + 12, feeLocal: 3950, valueLocal: 0 });
  G.month = 7;
  assert.equal(ip.tickIpMonthly(G).grossLocal, 0, 'an unlicensed patent earns nothing');
  const lic = ip.signLicence(G, 'gp');
  assert.ok(lic.monthlyFeeLocal > 0, 'a granted patent can be licensed');
  G.month = 8;
  assert.ok(ip.tickIpMonthly(G).licenceLocal > 0, 'the patent licence settles in the tick');
  G.money.cash = 0; G.year = 2026; G.month = 6;
  ip.tickIpMonthly(G);
  assert.equal(G.ip.patents[0].status, 'lapsed', 'an unpaid renewal lapses the patent');
  assert.ok((G.journal || []).some(j => String(j.text || j).startsWith('The patent on Granted Valve lapsed:')),
    'the lapse is journalled with its reason');
}

/* 7. Trademark: business name, wait, grant, renewal, copycat both ways. */
{
  const S = mk('usa', 40, 2025);
  assert.equal(ip.trademarkQuote(S).lock,
    'A trademark protects a business name, and you have no live business to name.',
    'no business, no trademark, whole sentence');
  S.career.businesses = [{ id: 'biz1', name: 'Hawaa Coffee', monthlyRev: 20000 }];
  const q = ip.trademarkQuote(S, 'biz1');
  assert.equal(q.words,
    'File Hawaa Coffee as a trademark for 1,936 USD (modelled). The register answers in about 7 months; a granted mark runs ten years, renewable, and is what lets you stop a rival trading on your name. Without it, a copycat costs you customers and you have no claim.',
    'the trademark quote is whole');
  const before = S.money.cash;
  assert.equal(ip.fileTrademark(S, 'biz1').msg,
    'Hawaa Coffee filed as a trademark for 1,936 USD as quoted. The register answers in about 7 months (modelled).',
    'the trademark result is whole');
  assert.equal(before - S.money.cash, q.feeLocal, 'the trademark charge is the quote');
  let granted = 0, refused = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const X = mk('usa', 40, 2025, { seed });
    X.career.businesses = [{ id: 'b', name: 'Shop ' + seed, monthlyRev: 10000 }];
    const t = ip.fileTrademark(X, 'b').trademark;
    X.year = 2026; X.month = 2;
    ip.tickIpMonthly(X);
    if (t.status === 'granted') granted++;
    if (t.status === 'refused') refused++;
  }
  assert.ok(granted > refused && refused > 0, `the register grants most and refuses some (${granted} granted, ${refused} refused of 60)`);
  /* Renewal only in the last year, quote = charge. */
  const R = mk('usa', 40, 2025);
  R.career.businesses = [{ id: 'b', name: 'Hawaa Coffee', monthlyRev: 20000 }];
  R.ip.trademarks.push({ id: 'tm', businessId: 'b', title: 'Hawaa Coffee', country: 'usa',
    status: 'granted', expiresMonthIndex: ip.ipAbsMonth(R) + 6, feeLocal: 1936, valueLocal: 6000 });
  const rq = ip.renewTrademarkQuote(R, 'tm');
  assert.equal(rq.ok, true, rq.lock);
  const rBefore = R.money.cash;
  assert.match(ip.renewTrademark(R, 'tm').msg, /^Hawaa Coffee renewed for ten years for [\d,]+ USD as quoted\.$/,
    'the renewal result is whole');
  assert.equal(rBefore - R.money.cash, rq.feeLocal, 'the renewal charge is the quote');
}

/* 8. Infringement for you: piracy cuts the royalty, demand letter,
      court, legal aid by country and income. */
{
  const mkClaim = (country, opts = {}) => {
    const S = mk(country, 40, 2025, opts);
    S.ip.works.push({ id: 'w', kind: 'book', country, title: 'Copied Book',
      createdMonthIndex: ip.ipAbsMonth(S), quality: 85, baseMonthlyLocal: 2000,
      registered: true, uncleared: false, sold: false, advanceBalanceLocal: 0, valueLocal: 0,
      piracyUntilMonthIndex: ip.ipAbsMonth(S) + 12 });
    S.ip.claims.push({ id: 'c', direction: 'for-you', refId: 'w', refTitle: 'Copied Book',
      country, registered: true, status: 'open', demandLocal: 8000, openedMonthIndex: ip.ipAbsMonth(S) });
    return S;
  };
  const S = mkClaim('gbr');
  assert.equal(ip.workRoyaltyLocal(S, S.ip.works[0]), 1300, 'piracy cuts the royalty while copies sell (modelled)');
  const sueQ = ip.claimQuote(S, 'c', 'sue');
  assert.match(sueQ.words, /^Sue over Copied Book for [\d,]+ GBP \(modelled lawyer\)\. You win about \d+% of these here \(modelled, and the registered record is why it is that high\); winning pays 16,000 GBP in damages\.$/,
    'the court quote is whole and names the registered record');
  /* Legal aid: low income in Germany is carried in part; in the USA not. */
  const deu = mkClaim('deu', { cash: 5000 });
  const deuQ = ip.claimQuote(deu, 'c', 'sue');
  assert.equal(deuQ.aidShare, 0.6, 'civil legal aid carries 60% for a low-income claimant in Germany (modelled)');
  assert.match(deuQ.words, /legal aid carrying 60%/, 'legal aid is named on the quote');
  const usa = mkClaim('usa', { cash: 5000 });
  assert.equal(ip.claimQuote(usa, 'c', 'sue').aidShare, 0, 'no civil legal aid share in the USA (modelled)');
  const rich = mkClaim('deu');
  assert.equal(ip.claimQuote(rich, 'c', 'sue').aidShare, 0, 'legal aid is for low income, not for the comfortable');
  /* Demand letter: pays or refuses across seeds, fee is the quote. */
  let paid = 0, refused = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const X = mkClaim('gbr', { seed });
    const dq = ip.claimQuote(X, 'c', 'settle');
    const b = X.money.cash;
    const r = ip.answerClaim(X, 'c', 'settle');
    if (r.paidLocal) { paid++; assert.equal(X.money.cash - b, r.paidLocal - dq.feeLocal, 'letter fee and damages both move exactly'); }
    else { refused++; assert.equal(b - X.money.cash, dq.feeLocal, 'a refused letter still costs its quote'); }
  }
  assert.ok(paid > 0 && refused > 0, `demand letters sometimes pay, sometimes refuse (${paid} paid, ${refused} refused of 40)`);
  /* Court answers in the tick, win or lose. */
  let won = 0, lost = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const X = mkClaim('gbr', { seed });
    ip.answerClaim(X, 'c', 'sue');
    X.month = 12;
    ip.tickIpMonthly(X);
    if (X.ip.claims[0].status === 'won') won++;
    if (X.ip.claims[0].status === 'lost') lost++;
  }
  assert.ok(won > lost && lost > 0, `a registered claim in Britain wins most courts (${won} won, ${lost} lost of 40)`);
}

/* 9. Infringement against you: the shortcut, settle, fight, ignore. */
{
  const S = mk('gbr', 35, 2025, { creativity: 80, smarts: 85 });
  const full = ip.createWorkQuote(S, 'music');
  const cut = ip.createWorkQuote(S, 'music', { shortcut: true });
  assert.equal(cut.feeLocal, Math.round(full.feeLocal / 2), 'the shortcut halves the cost');
  assert.match(cut.words, /using other people\u2019s material without clearing it: cheaper now, and the owner can claim later/,
    'the shortcut names its risk whole');
  const mkAgainst = (opts = {}) => {
    const X = mk('gbr', 40, 2025, opts);
    X.ip.works.push({ id: 'w', kind: 'music', country: 'gbr', title: 'Sampled Album',
      createdMonthIndex: ip.ipAbsMonth(X), quality: 80, baseMonthlyLocal: 1000,
      registered: false, uncleared: true, sold: false, advanceBalanceLocal: 0, valueLocal: 0 });
    X.ip.claims.push({ id: 'c', direction: 'against-you', refId: 'w', refTitle: 'Sampled Album',
      country: 'gbr', registered: false, status: 'open', demandLocal: 6000,
      openedMonthIndex: ip.ipAbsMonth(X), judgmentMonthIndex: ip.ipAbsMonth(X) + 6 });
    return X;
  };
  const settle = mkAgainst();
  const sq = ip.claimQuote(settle, 'c', 'settle');
  assert.equal(sq.words,
    'Settle the claim over Sampled Album for 6,000 GBP (modelled damages). It ends there; the uncleared material comes out of the work.',
    'the settle quote is whole');
  const b = settle.money.cash;
  assert.equal(ip.answerClaim(settle, 'c', 'settle').msg,
    'Settled for 6,000 GBP as quoted. The claim over Sampled Album is closed.',
    'the settle result is whole');
  assert.equal(b - settle.money.cash, sq.feeLocal, 'settling charges the quote');
  assert.equal(settle.ip.works[0].uncleared, false, 'the uncleared material comes out');
  const ignored = mkAgainst();
  assert.match(ip.answerClaim(ignored, 'c', 'ignore').msg,
    /^Ignore the claim over Sampled Album: nothing is charged now, and if it is still open in December 2025 the court takes 6,000 GBP plus costs \(modelled\)\.$/,
    'ignoring names the judgment date whole');
  const ib = ignored.money.cash;
  ignored.month = 12;
  ip.tickIpMonthly(ignored);
  assert.equal(ignored.ip.claims[0].status, 'judgment', 'an unanswered claim becomes a judgment');
  assert.ok(ib - ignored.money.cash >= 9000 - 1000, 'the judgment takes damages plus costs (modelled)');
  assert.ok(journalHas(ignored, 'The unanswered claim over Sampled Album became a judgment: the court took 9,000 GBP (modelled damages and costs) and your name took the hit.'),
    'the judgment is journalled whole');
}

/* 10. Selling the catalogue vs keeping it; the estate reads the same
       value; royalties stop after the sale. */
{
  const S = mk('gbr', 35, 2025, { creativity: 80, smarts: 85 });
  const w = ip.createWork(S, 'book', { title: 'The Long Platform' }).work;
  ip.registerWork(S, w.id);
  ip.signLicence(S, w.id);
  const value = ip.ipCatalogueValueLocal(S);
  assert.ok(value > 0, 'the catalogue has a value');
  const line = netWorthLines(S).find(l => l.id === 'ipCatalogue');
  assert.ok(line && line.value > 0, 'net worth names the catalogue as its own line');
  assert.equal(line.label, 'Catalogue of works and rights', 'the net-worth line is named plainly');
  const estate = estateValue(S, 'player');
  const part = estate.parts.find(p => p.id === 'ipCatalogue');
  assert.ok(part && part.amount === line.value, 'the estate divides the same catalogue value the finance tab reads');
  assert.equal(ip.ipEstateSentence(S),
    `Your catalogue (1 work) is part of the estate at ${value.toLocaleString('en-GB')} GBP (modelled), divided by the same inheritance law as the rest; whoever inherits it inherits the royalties as they fade.`,
    'the estate sentence is whole');
  const q = ip.sellCatalogueQuote(S);
  assert.match(q.words, /^Sell the whole catalogue for [\d,]+ GBP \(modelled: a buyer pays 60% of its [\d,]+ GBP value, because the royalties fade and the risk becomes theirs\)\. Tax of [\d,]+ GBP comes off, leaving [\d,]+ GBP\. Keeping it pays about [\d,]+ GBP a month now, fading; selling ends every royalty and licence at once\.$/,
    'the sale quote names the tradeoff whole');
  const before = S.money.cash;
  const sold = ip.sellCatalogue(S);
  assert.equal(S.money.cash - before, q.netLocal, 'the sale lands exactly the quoted net');
  assert.equal(sold.netLocal, q.priceLocal - q.taxLocal, 'net is price less tax');
  S.month = 7;
  assert.equal(ip.tickIpMonthly(S).grossLocal, 0, 'no royalty lands after the catalogue is sold');
  assert.equal(ip.sellCatalogueQuote(S).lock,
    'There is no catalogue to sell. A work, a granted patent or a licence is what a buyer pays for.',
    'a sold catalogue cannot be sold twice');
}

/* 11. Every country has a modelled rights profile; the screen renders
       the card with its buttons and no NaN. */
{
  assert.equal(COUNTRY_IDS.length, 18, 'eighteen countries');
  for (const id of COUNTRY_IDS) {
    const p = ip.IP_COUNTRY[id];
    assert.ok(p && p.strength > 0 && p.piracy > 0 && p.patentWait > 0, `${id} has a modelled rights profile`);
  }
  assert.ok(ip.IP_COUNTRY.egy.piracy > ip.IP_COUNTRY.deu.piracy, 'piracy eats more in Egypt than Germany (modelled)');
  const S = mk('egy', 35, 2025, { creativity: 80, smarts: 85 });
  ip.createWork(S, 'book', { title: 'Cairo Nights' });
  const html = ip.renderIpHtml(S, s => String(s).replace(/&/g, '&amp;'));
  const text = strip(html);
  assert.match(text, /Your work & rights/, 'the card is headed plainly');
  assert.match(text, /Cairo Nights \(book, 2025\): [\d,]+ EGP\/month in royalties, fading \(modelled\), not registered\./,
    'the work row is whole');
  assert.match(html, /data-action="ip" data-kind="register"/, 'the register button is wired');
  assert.match(html, /data-action="ip" data-kind="create" data-id="software"/, 'the software button is wired');
  assert.doesNotMatch(text, /NaN|undefined/, 'no NaN or undefined on the card');
  assert.equal(ip.renderIpHtml(mk('egy', 12, 2025), s => s), '', 'no rights card for a child');
  /* Old save heal: a malformed record becomes an empty one. */
  const old = mk('gbr', 40, 2025);
  old.ip = 'junk';
  ensureExtendedState(old);
  assert.deepEqual(old.ip.works, [], 'a malformed rights record heals empty, nothing invented');
}

/* 12. Residual fixed: creator sponsorship no longer lands gross. */
{
  const S = mk('usa', 35, 2025);
  S.creatorChannel = { niche: 'Tech, Career & Finance Breakdown Channel', nicheId: 'tech_finance',
    followers: 200000, monthlyIncomeLocal: 10000, posts: 40,
    lastPostMonthIndex: S.year * 12 + S.month - 1 };
  eco.settleHouseholdMonth(S);
  const parts = S.money.lastMonthSummary.incomeParts;
  const gross = parts.find(p => p.label === 'Creator channel income');
  const tax = parts.find(p => p.label === 'Tax on creator channel income');
  assert.ok(gross && gross.amount === 10000, 'sponsorship gross is its own named line');
  assert.ok(tax && tax.amount < 0, 'tax on sponsorship is its own named line, taken off');
}

console.log('weak28-a intellectual property: all assertions passed');
