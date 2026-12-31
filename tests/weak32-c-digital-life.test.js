/* Weak32 slice C: digital life.
   Before (base weak31 fa3c47de): data breach, deepfake, loot box
   and gambling self-exclusion existed in zero files; privacy was
   six thin mentions. Now: a firm you use can lose your data
   (notification by era/country, free or bought monitoring, fraud
   attempts stopped by freeze/monitoring, one bounded compensation
   claim), privacy access/erasure/portability requests are era- and
   country-gated with honest no-right locks and a response wait,
   cloned-voice/face impersonation runs from 2020 with a family
   code-word defence and a takedown wait, in-game purchases and
   loot boxes carry era gates, disclosed-or-not odds, spend caps
   and child account controls with no resale value, and gambling
   self-exclusion bars the activity gate, pauses the weak25-B
   standing spend instead of double-counting it, forfeits a
   breaching stake, and returns only after a cooling month.
   All modelled. Run: node tests/weak32-c-digital-life.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const D = await import('../src/systems/digitalLife.js');
const CLS = await import('../src/systems/completeLifeSystems.js');
const H = await import('../src/systems/habitDependence.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const mk = (country = 'gbr', opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 35; S.year = opts.year ?? 2025; S.month = opts.month ?? 6; S.country = country;
  S.money.cash = opts.cash ?? 100000; S.money.savings = 0;
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  if (opts.income != null) { S.career.employed = true; S.career.job = { monthlyGross: opts.income, salaryLocal: opts.income, track: 'finance', title: 'Analyst', employer: 'Bank' }; }
  return S;
};
const journalText = S => (S.journal || []).map(j => j.text || '').join('\n');
const sentence = (text, re) => assert.match(text, re);

/* 1. Privacy law: all 18 countries, era gates, honest no-rights. */
{
  assert.equal(COUNTRY_IDS.length, 18);
  for (const c of COUNTRY_IDS) {
    assert.ok(D.privacyLawFor(c), `${c} has a modelled privacy profile`);
    assert.ok(D.SELF_EXCLUSION[c], `${c} has a modelled exclusion profile`);
    assert.ok(c in D.ODDS_DISCLOSED_FROM, `${c} has a modelled odds-disclosure profile`);
    assert.ok(c in D.BREACH_NOTIFY_FROM, `${c} has a modelled breach-notification year`);
  }
  /* GDPR shape: erasure/portability from 2018 in deu/gbr, not 2017. */
  assert.equal(D.privacyRequestQuote(mk('deu', { year: 2017 }), 'erasure', 'bank').ok, false);
  sentence(D.privacyRequestQuote(mk('deu', { year: 2017 }), 'erasure', 'bank').lock,
    /No erasure right exists here yet in 2017: GDPR-style data law is modelled to grant it from 2018\. Before that, your data sits with the firm on its terms\./);
  assert.equal(D.privacyRequestQuote(mk('deu', { year: 2018 }), 'portability', 'bank').ok, true);
  assert.equal(D.privacyRequestQuote(mk('gbr', { year: 1983 }), 'access', 'bank').ok, false);
  assert.equal(D.privacyRequestQuote(mk('gbr', { year: 1984 }), 'access', 'bank').ok, true);
  /* Egypt/Gulf laws are 2020s things; 2010 has no request to sell. */
  sentence(D.privacyRequestQuote(mk('egy', { year: 2010 }), 'access', 'bank').lock,
    /No access right exists here yet in 2010: Egyptian personal-data law is modelled to grant it from 2023\./);
  assert.equal(D.privacyRequestQuote(mk('egy'), 'erasure', 'bank').ok, true);
  assert.equal(D.privacyRequestQuote(mk('sau', { year: 2023 }), 'access', 'bank').ok, false);
  assert.equal(D.privacyRequestQuote(mk('sau'), 'access', 'bank').ok, true);
  /* Honest no-right countries: aus erasure, sgp portability, tur portability. */
  sentence(D.privacyRequestQuote(mk('aus'), 'erasure', 'bank').lock,
    /No general erasure right is modelled in Australia under Australian privacy law \(modelled\)\. The firm may still help if asked, but it does not have to, so no request is sold here\./);
  assert.equal(D.privacyRequestQuote(mk('sgp'), 'portability', 'bank').ok, false);
  assert.equal(D.privacyRequestQuote(mk('tur'), 'portability', 'bank').ok, false);
  assert.equal(D.privacyRequestQuote(mk('aus'), 'access', 'bank').ok, true);
  /* USA: state patchwork, named as no general federal right. */
  sentence(D.privacyRequestQuote(mk('usa'), 'access', 'bank').words,
    /See my data at your bank: state privacy laws \(no general federal right\) \(modelled\) gives you this right, the answer is due by August 2025 \(modelled 2 months\), and it costs nothing\./);
  /* 1970: nothing digital exists to request. */
  const old = mk('deu', { year: 1970, age: 35 });
  assert.equal(D.privacyRequestQuote(old, 'access', 'bank').ok, false);
  assert.equal(D.recordDataBreach(old, 'bank'), null);
  assert.equal(D.recordDeepfake(old, 'voice_clone'), null);
  assert.equal(D.iapQuote(old, 'loot_box').ok, false);
  console.log('privacy: 18 profiles; deu erasure 2018, egy access 2023, aus erasure honestly absent, usa state-only');
}

/* 2. Privacy flow: wait, partial bank erasure, repeat refusal, fee. */
{
  const S = mk('gbr');
  const q = D.privacyRequestQuote(S, 'erasure', 'bank');
  assert.equal(q.chargeLocal, 0);
  const cash0 = S.money.cash;
  const r = D.filePrivacyRequest(S, 'erasure', 'bank');
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.money.cash, cash0, 'free request charges nothing');
  sentence(r.msg, /You filed an erasure request with your bank under UK data-protection law \(modelled\) for free\. The answer is due by July 2025 \(modelled\); until then, nothing changes\./);
  /* One open at a time. */
  assert.equal(D.filePrivacyRequest(S, 'access', 'bank').ok, false);
  S.month = 7; D.tickDigitalMonthly(S);
  sentence(journalText(S), /Your bank erased what it could and kept the rest: records the law makes it keep, like tax and account history, stay until their retention runs out \(modelled\)\. What was erased can no longer leak\./);
  /* Repeat inside the year is the manifestly-excessive refusal. */
  sentence(D.privacyRequestQuote(S, 'erasure', 'bank').lock,
    /You already made an erasure request to your bank within the year\. A repeat this soon is refused as manifestly excessive \(modelled\), so it is not sold again yet\./);
  /* Access reveals holdings; portability exports, worth no money. */
  const A = mk('deu');
  assert.equal(D.filePrivacyRequest(A, 'access', 'social').ok, true);
  A.month = 7; D.tickDigitalMonthly(A);
  sentence(journalText(A), /A social platform you use answered your access request: it holds posts, contacts and viewing history \(modelled\)\. Knowing what is held is what makes an erasure request worth filing\./);
  /* Older access fee: quote = charge exact (aus 1990). */
  const F = mk('aus', { year: 1990 });
  const fq = D.privacyRequestQuote(F, 'access', 'bank');
  assert.ok(fq.chargeLocal > 0, 'pre-2018 non-strong access carries the modelled fee');
  const fcash = F.money.cash;
  assert.equal(D.filePrivacyRequest(F, 'access', 'bank').ok, true);
  assert.equal(fcash - F.money.cash, fq.chargeLocal, 'access fee quote = charge');
  console.log(`privacy flow: bank erasure partial, repeat refused, aus 1990 access fee ${fq.chargeLocal}`);
}

/* 3. Data breach: notification shape, monitoring, fraud, claim. */
{
  /* Strong law: prompt letter + free monitoring, claim after wait. */
  const S = mk('gbr', { cash: 50000 });
  const b = D.recordDataBreach(S, 'bank');
  sentence(journalText(S), /Data breach: your bank wrote to tell you its systems were broken into and account, card and identity records were taken \(modelled\)\. It offers 12 months of credit monitoring free \(modelled\)\./);
  const mq = D.breachMonitoringQuote(S, b.id);
  assert.equal(mq.chargeLocal, 0);
  assert.equal(D.takeBreachMonitoring(S, b.id).ok, true);
  assert.equal(D.monitoringActive(S), true);
  assert.equal(D.takeBreachMonitoring(S, b.id).ok, false, 'monitoring cannot be taken twice');
  const cq = D.breachCompensationQuote(S, b.id);
  assert.equal(cq.ok, true, cq.lock);
  const cash0 = S.money.cash;
  assert.equal(D.claimBreachCompensation(S, b.id).ok, true);
  assert.equal(cash0 - S.money.cash, cq.chargeLocal, 'claim paperwork quote = charge');
  assert.equal(D.claimBreachCompensation(S, b.id).ok, false, 'one claim per breach');
  S.month = 9; D.tickDigitalMonthly(S);
  assert.equal(S.money.cash, cash0 - cq.chargeLocal + cq.payoutLocal, 'payout lands exactly as quoted');
  sentence(journalText(S), /Your bank paid .* in compensation for its data breach \(modelled\), after the .* claim paperwork\. The claim is settled and cannot be made again\./);
  /* Weak/no-law era: late notice, no free monitoring, no claim. */
  const W = mk('egy', { year: 2010, cash: 500000 });
  const wb = D.recordDataBreach(W, 'bank');
  sentence(journalText(W), /Data breach, learned late: your bank lost account, card and identity records to intruders and no law here in 2010 made it tell you promptly \(modelled\), so word reached you months after the fact\./);
  assert.equal(wb.freeMonitoringMonths, 0);
  assert.ok(D.breachMonitoringQuote(W, wb.id).chargeLocal > 0, 'monitoring bought yourself where none is offered');
  sentence(D.breachCompensationQuote(W, wb.id).lock,
    /No breach-notification or compensation route is modelled here in 2010 and the breach has cost you no money yet, so there is no claim to file\./);
  /* Fraud attempt: frozen accounts stop it; unfrozen it lands bounded. */
  let blocked = 0, landed = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const T = mk('gbr', { seed, cash: 20000 });
    const tb = D.recordDataBreach(T, 'bank');
    T.consumer.frozenUntilAbs = D.digitalAbsMonth(T) + 6;
    for (let m = 0; m < 6; m++) { T.month = 7 + m; if (T.month > 12) { T.month -= 12; T.year += 1; } D.tickDigitalMonthly(T); }
    if (tb.fraudBlocked) blocked++;
    assert.equal(tb.fraudLossLocal, 0, 'frozen accounts never pay the fraud');
  }
  for (let seed = 1; seed <= 40; seed++) {
    const T = mk('gbr', { seed, cash: 20000 });
    const tb = D.recordDataBreach(T, 'bank');
    for (let m = 0; m < 6; m++) { T.month = 7 + m; if (T.month > 12) { T.month -= 12; T.year += 1; } D.tickDigitalMonthly(T); }
    if (tb.fraudLossLocal > 0) { landed++; assert.ok(tb.fraudLossLocal <= 20000 * 0.15 + 1, 'fraud loss bounded by liquid share'); }
  }
  assert.ok(blocked > 0 && landed > 0, `fraud attempts both blocked (${blocked}) and landed (${landed}) across seeds`);
  console.log(`breach: gbr claim fee ${cq.chargeLocal} payout ${cq.payoutLocal}; fraud blocked ${blocked}/40 frozen, landed ${landed}/40 open`);
}

/* 4. Deepfake: era gate, code defence, bounded loss, takedown. */
{
  assert.equal(D.recordDeepfake(mk('gbr', { year: 2019 }), 'voice_clone'), null);
  sentence(D.familyCodeQuote(mk('gbr', { year: 2019 })).lock,
    /No cloned voice can ring your family in 2019 \(modelled from 2020\), so a verification code defends against nothing yet\./);
  const S = mk('gbr', { cash: 30000 });
  assert.equal(D.setFamilyCode(S).ok, true);
  sentence(journalText(S), /You agreed a family verification code word \(modelled\): any call or message that sounds like family asking for urgent money must say the word first, and a cloned voice cannot\./);
  const cash0 = S.money.cash;
  const x = D.recordDeepfake(S, 'voice_clone');
  assert.equal(x.blockedByCode, true);
  assert.equal(S.money.cash, cash0, 'code word stops the loss entirely');
  sentence(journalText(S), /A cloned voice rang your family sounding exactly like you, asking for urgent money\. It could not say the family code word, so nothing was sent \(modelled\)\./);
  /* No code: bounded loss, takedown restores reputation only. */
  const T = mk('gbr', { cash: 30000 });
  const t0 = T.money.cash;
  const tx = D.recordDeepfake(T, 'voice_clone');
  assert.ok(tx.lossLocal > 0 && tx.lossLocal <= 30000 * 0.20 + 1, 'clone loss bounded');
  assert.equal(t0 - T.money.cash, tx.lossLocal);
  sentence(journalText(T), /A cloned voice that sounded exactly like family rang asking for urgent money, and .* was sent before anyone checked \(modelled\)\. A family code word would have stopped it at the first question\./);
  assert.equal(D.reportDeepfake(T, tx.id).ok, true);
  assert.equal(D.reportDeepfake(T, tx.id).ok, false, 'one takedown report per clone');
  T.month = 7; D.tickDigitalMonthly(T);
  assert.equal(tx.status, 'resolved');
  const E = mk('gbr', { cash: 30000 });
  E.reputation = 80;
  const ex = D.recordDeepfake(E, 'fake_endorsement');
  assert.ok(ex.reputationLost > 0 && E.reputation < 80);
  const repAfterHit = E.reputation;
  D.reportDeepfake(E, ex.id);
  E.month = 7; D.tickDigitalMonthly(E);
  assert.ok(E.reputation > repAfterHit && E.reputation <= 80, 'takedown restores some, never more than lost');
  console.log(`deepfake: code blocks loss; uncoded loss ${tx.lossLocal}; endorsement rep 80 -> ${repAfterHit} -> ${E.reputation}`);
}

/* 5. In-game purchases: era, odds, caps, no resale, child controls. */
{
  sentence(D.iapQuote(mk('gbr', { year: 2009 }), 'mobile_pack').lock,
    /Mobile game currency pack does not exist yet in 2009 \(modelled from 2010\)\. There is no smartphone store to buy it from\./);
  assert.equal(D.iapQuote(mk('gbr', { year: 2011 }), 'loot_box').ok, false);
  /* Odds disclosed where law requires, honestly not elsewhere. */
  sentence(D.iapQuote(mk('jpn'), 'loot_box').oddsWords,
    /Odds disclosed here \(modelled\): 5 in 100 for the rare item, 20 in 100 for an epic, the rest common\./);
  sentence(D.iapQuote(mk('egy'), 'loot_box').oddsWords,
    /Odds are not disclosed where you live in this year \(modelled\), so the box sells a chance you cannot price\./);
  assert.equal(D.oddsDisclosed(mk('deu', { year: 2020 })), false);
  assert.equal(D.oddsDisclosed(mk('deu', { year: 2021 })), true);
  /* Saudi paid-random lock; fixed content still sold. */
  sentence(D.iapQuote(mk('sau'), 'loot_box').lock,
    /Paid random rewards are not sold in Saudi Arabia in this model: a paid chance at a prize is treated as gambling-like and stays off the store \(modelled\)\. Fixed content is still sold\./);
  assert.equal(D.iapQuote(mk('sau'), 'battle_pass').ok, true);
  assert.equal(D.iapQuote(mk('uae', { year: 2023 }), 'loot_box').ok, false);
  assert.equal(D.iapQuote(mk('uae'), 'loot_box').ok, true);
  /* Quote = charge, cosmetic, resells for nothing. */
  const S = mk('gbr', { cash: 1000 });
  const q = D.iapQuote(S, 'loot_box');
  const cash0 = S.money.cash;
  const r = D.buyIap(S, 'loot_box');
  assert.equal(r.ok, true, r.msg);
  assert.equal(cash0 - S.money.cash, q.chargeLocal, 'loot box quote = charge');
  sentence(r.msg, /The item is cosmetic and resells for nothing; the money does not come back\./);
  /* Spend cap binds at the button. */
  const C = mk('gbr', { cash: 100000 });
  D.setIapSpendCap(C, 25);
  let buys = 0;
  while (D.buyIap(C, 'battle_pass').ok && buys < 20) buys++;
  assert.ok(buys >= 1 && buys < 20, 'cap stops the month');
  sentence(D.iapQuote(C, 'battle_pass').lock, /Your own monthly spend cap of .* \(modelled\) is reached:/);
  /* Child controls: approval waits, decline charges nothing,
     no-control charge is refundable inside the month. */
  const P = mk('gbr', { cash: 10000 });
  P.people = P.people || {};
  P.people.kid1 = { id: 'kid1', firstName: 'Kid', age: 10, alive: true };
  P.relations.childIds = ['kid1'];
  assert.equal(D.setChildControls(P, { approval: true }).ok, true);
  sentence(journalText(P), /Child account controls set \(modelled\): purchases wait for your approval, with no monthly cap\./);
  let pendingSeen = false;
  for (let m = 0; m < 24 && !pendingSeen; m++) {
    P.month = 1 + (m % 12); P.year = 2025 + Math.floor(m / 12);
    D.tickDigitalMonthly(P);
    pendingSeen = !!P.digital.iap.pendingChild;
  }
  assert.ok(pendingSeen, 'child purchase eventually asks for approval');
  const pcash = P.money.cash;
  assert.equal(D.resolvePendingChildPurchase(P, false).ok, true);
  assert.equal(P.money.cash, pcash, 'declined child purchase charges nothing');
  const R = mk('gbr', { cash: 10000 });
  R.people.kid1 = { id: 'kid1', firstName: 'Kid', age: 10, alive: true };
  R.relations.childIds = ['kid1'];
  let childBuy = null;
  for (let m = 0; m < 36 && !childBuy; m++) {
    R.month = 1 + (m % 12); R.year = 2025 + Math.floor(m / 12);
    D.tickDigitalMonthly(R);
    childBuy = R.digital.iap.purchases.find(p => p.child) || null;
  }
  assert.ok(childBuy, 'uncontrolled child purchase eventually lands');
  const rq = D.childRefundQuote(R, childBuy.id);
  assert.equal(rq.ok, true, rq.lock);
  const rcash = R.money.cash;
  assert.equal(D.claimChildRefund(R, childBuy.id).ok, true);
  assert.equal(R.money.cash - rcash, rq.refundLocal, 'child refund quote = payout');
  assert.ok(rq.refundLocal < childBuy.amountLocal, 'refund is partial, never a printer');
  console.log(`iap: loot box ${q.chargeLocal} gbr; cap stopped at ${buys} battle passes; child refund ${rq.refundLocal}/${childBuy.amountLocal}`);
}

/* 6. Self-exclusion: gate, standing-spend pause, breach, return. */
{
  sentence(D.selfExclusionQuote(mk('sau'), 12).lock,
    /There is no legal gambling in Saudi Arabia to exclude yourself from \(modelled\)\. The ban already does the work an exclusion scheme does elsewhere\./);
  sentence(D.selfExclusionQuote(mk('gbr'), 12).words,
    /Enrol in the GAMSTOP-style multi-operator exclusion \(modelled\) for 12 months, free: every licensed operator must refuse you; the state lottery sits outside it and stays open, and you cannot lift it early\./);
  sentence(D.selfExclusionQuote(mk('egy'), 12).words,
    /No multi-operator scheme is modelled in Egypt in 2025, so this enrols you operator by operator \(modelled\) for 12 months, free\./);
  const S = mk('gbr', { cash: 50000, income: 3000 });
  /* Build a gambling dependence, then exclude: spend pauses. */
  S.habitDependence = { gambling: { level: 60, peak: 60, uses: 20, cleanMonths: 0, relapses: 0, lastUseIdx: D.digitalAbsMonth(S), treatment: null } };
  const spendBefore = H.standingSpendQuote(S, 'gambling');
  assert.ok(spendBefore > 0, 'standing spend exists before exclusion');
  assert.equal(D.enrolSelfExclusion(S, 12).ok, true);
  assert.equal(H.standingSpendQuote(S, 'gambling'), 0, 'exclusion pauses standing spend, no double-count');
  assert.equal(H.dependenceOf(S, 'gambling'), 60, 'exclusion does not cure the level');
  const gate = CLS.activityGate(S, { id: 'gamble' });
  assert.equal(gate.ok, false);
  sentence(gate.reason, /Self-excluded until June 2026 \(modelled\)\. Licensed operators must refuse you, and you cannot lift it early\./);
  assert.equal(CLS.activityGate(S, { id: 'lottery' }).ok, true, 'GBR lottery sits outside the scheme');
  const deu = mk('deu', { cash: 50000 });
  D.enrolSelfExclusion(deu, 12);
  assert.equal(CLS.activityGate(deu, { id: 'lottery' }).ok, false, 'DEU exclusion covers the lottery');
  /* Early return refused; breach forfeits and extends. */
  sentence(D.returnFromExclusionQuote(S).lock,
    /Your exclusion runs to June 2026 \(modelled\) and cannot be lifted early, including by you\./);
  const bq = D.breachExclusionQuote(S);
  const cash0 = S.money.cash;
  const br = D.breachSelfExclusion(S);
  assert.equal(br.ok, true, br.msg);
  assert.equal(cash0 - S.money.cash, bq.chargeLocal, 'forfeited stake quote = charge');
  sentence(br.msg, /the stake is forfeited win or lose \(modelled\): an excluded account keeps no winnings\. Your exclusion now runs to December 2026\./);
  /* Deposit limit: lowering instant, raising cools a month. */
  const L = mk('gbr', { cash: 50000 });
  D.setDepositLimit(L, 200);
  const limitNow = L.digital.gambling.depositLimitLocal;
  D.setDepositLimit(L, 50);
  assert.ok(L.digital.gambling.depositLimitLocal < limitNow, 'lowering bites now');
  const low = L.digital.gambling.depositLimitLocal;
  const raiseMsg = D.setDepositLimit(L, 1000).msg;
  sentence(raiseMsg, /Raising your deposit limit waits a cooling month \(modelled\):/);
  assert.equal(L.digital.gambling.depositLimitLocal, low, 'raise does not bite yet');
  L.month = 7; D.tickDigitalMonthly(L);
  assert.ok(L.digital.gambling.depositLimitLocal > low, 'raise bites after the cooling month');
  /* Limit reached blocks the gate. */
  const G = mk('gbr', { cash: 50000 });
  D.setDepositLimit(G, 50);
  D.noteGamblingSpend(G, G.digital.gambling.depositLimitLocal);
  sentence(CLS.activityGate(G, { id: 'gamble' }).reason, /Your deposit limit of .* a month \(modelled\) is reached\./);
  /* Return: term ends, request, cooling month, back under a limit. */
  const T = mk('gbr', { cash: 50000 });
  D.enrolSelfExclusion(T, 6);
  T.month = 12; T.year = 2025;
  assert.equal(D.requestExclusionReturn(T).ok, false, 'term not ended yet');
  T.month = 1; T.year = 2026;
  const req = D.requestExclusionReturn(T);
  assert.equal(req.ok, true, req.msg);
  sentence(req.msg, /You asked to return from self-exclusion \(modelled\)\. A cooling month runs first: the door reopens in February 2026 if you still want it then/);
  assert.equal(D.gamblingExcluded(T), false);
  assert.equal(D.requestExclusionReturn(T).ok, false, 'cooling month binds');
  T.month = 2;
  const back = D.requestExclusionReturn(T);
  assert.equal(back.ok, true, back.msg);
  assert.ok(T.digital.gambling.depositLimitLocal > 0, 'return lands under a deposit limit');
  console.log(`exclusion: standing spend ${spendBefore} -> 0 while excluded; breach stake ${bq.chargeLocal} forfeited, term extended`);
}

/* 7. Old save, UI reachable, journal truthful. */
{
  const S = mk('egy', { cash: 200000 });
  delete S.digital;
  ensureExtendedState(S);
  assert.ok(S.digital && Array.isArray(S.digital.breaches), 'old save gains the empty shell, nothing invented');
  assert.equal(S.digital.breaches.length, 0);
  S.digital = 'junk';
  ensureExtendedState(S);
  assert.ok(typeof S.digital === 'object', 'malformed record heals to the shell');
  const html = views.renderFinanceTabHtml(S, {});
  assert.ok(html.includes('data-panel="fin-digital"'), 'digital panel renders on Finance');
  const text = strip(html);
  sentence(text, /Digital Life: Privacy, Breaches, Clones, Games & Exclusion/);
  sentence(text, /Egyptian personal-data law \(modelled\): access from 2023, erasure from 2023, portability from 2023/);
  sentence(text, /No multi-operator exclusion scheme is modelled here in 2025, so exclusion enrols you operator by operator and still binds \(modelled\)\./);
  sentence(text, /Odds are not disclosed where you live in this year \(modelled\)/);
  /* 1970 panel says what does not exist yet. */
  const old = mk('egy', { year: 1970, cash: 200000 });
  const oldText = strip(views.renderFinanceTabHtml(old, {}));
  sentence(oldText, /No cloned voice can ring your family in 1970 \(modelled from 2020\)\./);
  console.log('old save + UI: fin-digital panel renders 2025 egy and honest 1970 locks');
}
console.log('weak32-c digital life: all checks passed');
