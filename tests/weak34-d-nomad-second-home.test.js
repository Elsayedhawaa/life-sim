/* Weak34 slice D: digital-nomad visas and second homes.
   Before (measured on weak33 2f050913, grep-verified): "nomad"
   in zero files under src/; remote work abroad (weak27-B) had
   no destination, no right to be there, no day count and one
   instant generic tax charge; a second home was only the
   empty-or-second-home premium inside the local-tax bill
   (weak33-B, 5 of 18 countries), with no kept-furnished versus
   bare-empty difference, no standing utilities, no keyholder,
   and no tax line in Germany, Italy, Switzerland, the
   Netherlands, India, Japan or Sweden. All figures added are
   modelled and labelled so. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const nm = await import('../src/systems/nomadSecondHome.js');
const data = await import('../src/data/nomadSecondHomeData.js');
const civic = await import('../src/systems/civicLocal.js');

const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1990, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 35; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country; S.money.cash = opts.cash ?? 5000000; S.pacing = 'monthly';
  S.legal.citizenships = [country];
  S.legal.passports = [{ country, expiresYear: 2035 }];
  return S;
};
const remote = (S, gross = 6000) => {
  S.career.employed = true;
  S.career.job = { employer: 'Acme', monthlyGross: gross, performance: 60, remote: true };
  return S;
};
const homes = (S, secondOver = {}, mainOver = {}) => {
  const main = { id: 'm1', name: 'Main home', shape: 'apartment', country: S.country,
    city: 'Capital', nativeValue: 400000, valueInPlayerMoney: 400000,
    conditionPct: 90, rentedOut: false, ownerOccupied: true, ...mainOver };
  const second = { id: 's1', name: 'Second home', shape: 'house', country: S.country,
    city: 'Coast', nativeValue: 300000, valueInPlayerMoney: 300000,
    conditionPct: 90, rentedOut: false, ownerOccupied: false,
    furnishedRooms: { bedroom: 1 }, ...secondOver };
  S.housing.properties = [main, second];
  S.housing.mode = 'owned'; S.housing.currentHomeId = main.id;
  return { main, second };
};
const journalHas = (S, text) => (S.journal || []).some(j => j.text === text);

/* 1. The modelled table covers all 18 countries, honestly varied. */
{
  const keys = Object.keys(data.NOMAD_COUNTRY);
  assert.equal(keys.length, 18, 'all 18 countries carry a nomad/second-home rule');
  const routes = keys.filter(k => data.NOMAD_COUNTRY[k].visa.route === 'nomad');
  assert.deepEqual(routes.sort(), ['bra', 'ita', 'jpn', 'tur', 'uae'],
    'exactly the five real nomad routes among the 18 are modelled');
  for (const k of keys) {
    const v = data.NOMAD_COUNTRY[k].visa;
    assert.ok(v.note.length > 30, `${k}: visa shape named in plain words`);
    if (v.route === 'nomad') {
      assert.ok(v.from >= 2021, `${k}: nomad route is a 2020s route`);
      assert.ok(v.income2026 > 0 && v.months >= 6, `${k}: income floor and grant length stand`);
    }
    const s = data.NOMAD_COUNTRY[k].second;
    assert.ok(['civic', 'value', 'rentShare', 'none'].includes(s.kind), `${k}: second-home kind named`);
    /* No double tax: a charged line here never stands where the
       local-tax bill already carries the premium. */
    if (civic.CIVIC_RULES[k].emptyPct > 0)
      assert.equal(s.kind, 'civic', `${k}: premium country charges no second tax here`);
  }
  assert.equal(data.NOMAD_COUNTRY.jpn.visa.from, 2024);
  assert.equal(data.NOMAD_COUNTRY.jpn.visa.renewals, 0, 'Japan cannot be renewed in place');
  assert.equal(data.secondHomeRateFor('deu', 1965), 0, 'no Zweitwohnungssteuer before its modelled era');
  assert.equal(data.secondHomeRateFor('deu', 2025), 0.10);
  assert.equal(data.secondHomeRateFor('ita', 2000), 0.002, 'the older Italian rate stands before IMU');
  assert.equal(data.secondHomeRateFor('ind', 2018), 0.10);
  assert.equal(data.secondHomeRateFor('ind', 2019), 0, 'India deemed rent ends with two-home relief');
  assert.equal(data.secondHomeRateFor('gbr', 2025), 0, 'the UK premium is charged in the council tax bill only');
}

/* 2. Honest locks: no route, era, income, remote job, passport. */
{
  const S = remote(mk('gbr'));
  assert.equal(nm.nomadQuote(S, 'usa').lock,
    'There is no digital-nomad visa for United States in 2025 (modelled). The United States has no digital-nomad visa modelled: a tourist or business-visitor entry is not a right to live here and work remotely. Nothing is charged.');
  assert.equal(nm.nomadQuote(S, 'gbr').lock,
    'You already live in the United Kingdom; no visa is needed to work remotely from your own home (modelled).');
  assert.equal(nm.nomadQuote(remote(mk('gbr', { year: 2019 })), 'ita').lock,
    'The digital nomad visa in Italy does not exist yet in 2019 (modelled from 2024): before it, a tourist entry is not a right to live there and work remotely. Nothing is charged.');
  assert.equal(nm.nomadQuote(remote(mk('gbr', { year: 2020 })), 'uae').ok, false,
    'no nomad route anywhere in 2020 among the five');
  assert.equal(nm.nomadQuote(remote(mk('gbr'), 2000), 'jpn').lock,
    'The digital nomad visa in Japan asks remote income of at least 807,705 JPY a month (modelled floor). Acme pays about 385,403 JPY a month, so the application would fail on income. Nothing is charged.');
  const noJob = mk('gbr');
  assert.equal(nm.nomadQuote(noJob, 'ita').lock,
    'The digital nomad visa in Italy is for remote work paid from abroad (modelled): it needs a remote job first, asked for on the Career tab. Nothing is charged.');
  const noPassport = remote(mk('gbr'));
  noPassport.legal.passports = [];
  assert.equal(nm.nomadQuote(noPassport, 'ita').lock,
    'The digital nomad visa in Italy needs a valid passport first (modelled); renew it on the Passport page. Nothing is charged.');
  const citizen = remote(mk('gbr'));
  citizen.legal.citizenships = ['gbr', 'ita'];
  assert.equal(nm.nomadQuote(citizen, 'ita').lock,
    'You hold Italian citizenship, so no nomad visa is needed there: living there is the relocation road, not a temporary stay (modelled).');
}

/* 3. Quote = charge, grant, living costs, day count, tax line. */
{
  const S = remote(mk('gbr'));
  const q = nm.nomadQuote(S, 'ita');
  assert.equal(q.line,
    'Apply for the digital nomad visa in Italy (modelled from 2024): a one-year residence to work remotely for an employer outside Italy; it gives no right to a local job. The fee is exactly 125 GBP and health cover for the 12 months is exactly 1,188 GBP, 1,313 GBP in all, charged now. Your remote pay from Acme, about 7,125 EUR a month, clears the modelled floor of 2,365 EUR a month. A decision takes about 2 months; about 3% of applications like this are refused (modelled), and a refusal keeps the fee and refunds the 1,188 GBP cover exactly. If granted, living there costs exactly 1,116 GBP a month, the stay is yours alone while family stays home, it can be renewed 4 times at the same fee and cover, and the return fare of exactly 240 GBP is charged when the stay ends. Days there count toward tax residence: past 183 days in one calendar year, a modelled settlement of 15% of the stint pay less a 10% credit for home withholding already paid is charged once for that year.');
  const cash0 = S.money.cash;
  assert.equal(nm.applyNomad(S, 'ita').msg,
    'You applied for the digital nomad visa in Italy and paid exactly 1,313 GBP: 125 GBP fee and 1,188 GBP health cover (modelled). A decision is due in about 2 months.');
  assert.equal(cash0 - S.money.cash, q.totalLocal, 'application charged exactly the quote');
  assert.equal(nm.applyNomad(S, 'bra').ok, false, 'one application at a time');
  S.month = 7; nm.tickNomadSecondHomeAfterSettlement(S);
  assert.equal(S.nomad.stay, null, 'no decision before the wait runs out');
  S.month = 8;
  const cash1 = S.money.cash;
  nm.tickNomadSecondHomeAfterSettlement(S);
  assert.ok(S.nomad.stay, 'granted at the decision month');
  assert.equal(cash1 - S.money.cash, q.livingMonthlyLocal,
    'first living month charged exactly the locked quote');
  assert.equal(S.nomad.stay.monthsLeft, 11);
  assert.equal(nm.nomadDaysInYear(S, 'ita'), 30);
  assert.equal(nm.nomadTaxQuote(S).line,
    '30 days in Italy this calendar year (modelled day count, 30 days a month of stay). Past 183 days, tax residence can move there: the modelled settlement is 15% of the stint pay for 1 month at 6,000 GBP a month, 900 GBP, less a 600 GBP credit for home withholding already paid, so 300 GBP due, charged once when the line is crossed.');
  /* Tick dedupe: the same month never charges twice. */
  const cash2 = S.money.cash;
  nm.tickNomadSecondHomeAfterSettlement(S);
  assert.equal(S.money.cash, cash2, 'a settlement run twice charges once');
  /* Run to past 183 days: months 9-12 of 2025, then Jan-Feb 2026
     resets the calendar-year count before any settlement. */
  for (const [y, m] of [[2025, 9], [2025, 10], [2025, 11], [2025, 12]]) {
    S.year = y; S.month = m; nm.tickNomadSecondHomeAfterSettlement(S);
  }
  assert.equal(nm.nomadDaysInYear(S, 'ita', 2025), 150, 'five months of stay in 2025');
  assert.equal(S.nomad.stay.taxSettledYear, null, 'no settlement under the line');
  for (const m of [1, 2, 3, 4, 5, 6]) {
    S.year = 2026; S.month = m; nm.tickNomadSecondHomeAfterSettlement(S);
  }
  assert.equal(nm.renewNomadStay(S).ok, true, 'renewed before the grant runs out');
  S.month = 7; nm.tickNomadSecondHomeAfterSettlement(S);
  assert.equal(nm.nomadDaysInYear(S, 'ita', 2026), 210, 'seven months of stay in 2026');
  assert.equal(S.nomad.stay.taxSettledYear, 2026, 'settled once past 183 days');
  assert.ok(journalHas(S,
    'Past 183 days in Italy this year, tax residence can move there (modelled). You settled exactly 2,100 GBP: 6,300 GBP destination tax on 7 months of stint pay less a 4,200 GBP credit for home withholding already paid.'),
    'settlement journal names the exact lines');
  /* A second renewal quote = charge, then ending charges the fare. */
  const rq = nm.renewNomadQuote(S);
  assert.equal(rq.ok, true);
  const cash3 = S.money.cash;
  assert.equal(nm.renewNomadStay(S).ok, true);
  assert.equal(cash3 - S.money.cash, rq.totalLocal, 'renewal charged exactly the quote');
  const cash4 = S.money.cash;
  const end = nm.endNomadStay(S);
  assert.equal(cash4 - S.money.cash, q.returnFareLocal, 'return fare charged exactly as locked');
  assert.equal(end.msg,
    'You ended the nomad stay in Italy early and came home (modelled). You spent 210 days in Italy this calendar year (modelled day count). The return fare of exactly 240 GBP was charged.');
  assert.equal(S.nomad.stay, null);
}

/* 4. Refusal keeps the fee, refunds the cover, rests the road. */
{
  const S = remote(mk('gbr', { seed: 14 }), 2200);
  const q = nm.nomadQuote(S, 'ita');
  assert.equal(q.refusalPct, 10, 'pay near the floor carries the higher refusal share');
  const cash0 = S.money.cash;
  nm.applyNomad(S, 'ita');
  S.month = 8; nm.tickNomadSecondHomeAfterSettlement(S);
  assert.equal(S.nomad.stay, null, 'refused');
  assert.equal(cash0 - S.money.cash, q.feeLocal, 'only the fee is kept, cover refunded to the unit');
  assert.ok(journalHas(S,
    `The digital nomad visa application for Italy was refused (modelled). The ${q.feeLocal} GBP fee is kept, the ${q.insuranceLocal.toLocaleString('en-GB')} GBP health cover came back exactly, and another application opens in 6 months.`));
  assert.equal(nm.nomadQuote(S, 'bra').ok, false, 'the road rests after a refusal');
  /* Withdrawal has the same money shape. */
  const W = remote(mk('gbr'));
  const wq = nm.nomadQuote(W, 'ita');
  const wcash = W.money.cash;
  nm.applyNomad(W, 'ita');
  assert.equal(nm.withdrawNomadApplication(W).msg,
    'You withdrew the nomad application for Italy (modelled). The 125 GBP fee is kept and the 1,188 GBP health cover came back exactly.');
  assert.equal(wcash - W.money.cash, wq.feeLocal);
}

/* 5. Gulf home: no withholding credit. Japan: no renewal. */
{
  const S = remote(mk('uae'), 30000);
  const q = nm.nomadQuote(S, 'bra');
  assert.equal(q.ok, true);
  assert.ok(q.line.includes('with no home withholding to credit because home levies no income tax'),
    'the no-credit shape is named before applying');
  nm.applyNomad(S, 'bra');
  S.month = 8; nm.tickNomadSecondHomeAfterSettlement(S);
  assert.ok(S.nomad.stay, 'granted');
  const tq = nm.nomadTaxQuote(S);
  assert.equal(tq.creditLocal, 0);
  assert.equal(tq.dueLocal, tq.destTaxLocal, 'the whole destination tax is due');
  const J = remote(mk('gbr'), 9000);
  const jq = nm.nomadQuote(J, 'jpn');
  assert.equal(jq.ok, true);
  assert.ok(jq.line.includes('it cannot be renewed in place'));
  nm.applyNomad(J, 'jpn');
  J.month = 8; nm.tickNomadSecondHomeAfterSettlement(J);
  assert.ok(J.nomad.stay, 'Japan granted');
  assert.equal(nm.renewNomadQuote(J).lock,
    'The digital nomad visa in Japan cannot be renewed in place (modelled): when the 5 months left run out you come home, and a fresh application opens after the rest. Nothing is charged.');
  /* Losing the remote job ends the stay. */
  J.career.job.remote = false;
  J.month = 9; nm.tickNomadSecondHomeAfterSettlement(J);
  assert.equal(J.nomad.stay, null, 'no remote job, no stay');
}

/* 6. Second-home tax where it stands; premium read, never doubled. */
{
  const D = mk('deu');
  const { second } = homes(D, { name: 'Lake house', city: 'Potsdam' });
  const q = nm.secondHomeMonthQuote(D, second);
  assert.equal(q.line,
    'Lake house in Germany is your second home, kept furnished for your own stays, unchecked for 0 days. Zweitwohnungssteuer (second-home tax) at 10% a year of a modelled yearly rent (3.5% of value) is 88 EUR a month (modelled; many cities tax a second home as a share of its yearly rent). Standing utilities are 92 EUR a month and no keyholder checks it (modelled), so exactly 180 EUR a month moves here. Property tax, insurance and service charges stay on their own lines and are not charged again.');
  assert.equal(q.taxLocal + q.standingLocal + q.keyholderLocal, q.totalLocal,
    'the lines sum to the total exactly');
  const cash0 = D.money.cash;
  nm.tickNomadSecondHomeAfterSettlement(D);
  assert.equal(cash0 - D.money.cash, q.totalLocal, 'the month charged exactly the quote');
  assert.equal(nm.secondHomes(D).length, 1, 'the main home is not a second home');

  const G = mk('gbr');
  const g = homes(G, { name: 'Cornwall cottage', city: 'Truro' });
  const gq = nm.secondHomeMonthQuote(G, g.second);
  assert.equal(gq.taxLocal, 0, 'no second tax where the council tax premium stands');
  assert.ok(gq.civicPremiumMonthly > 0, 'the premium is read from the local-tax owner');
  assert.equal(gq.line,
    `Cornwall cottage in the United Kingdom is your second home, kept furnished for your own stays, unchecked for 0 days. The council tax bill already carries a 100% empty or second-home premium, about ${gq.civicPremiumMonthly} GBP a month of that bill (modelled), so this line charges no second tax for the same thing. Standing utilities are 81 GBP a month and no keyholder checks it (modelled), so exactly 81 GBP a month moves here. Property tax, insurance and service charges stay on their own lines and are not charged again.`);
  /* Era: a German second home in 1965 pays standing costs only. */
  const old = mk('deu', { year: 1965 });
  const oh = homes(old);
  assert.equal(nm.secondHomeMonthQuote(old, oh.second).taxLocal, 0);
  /* Let homes pay nothing here; the letting owners carry them. */
  const L = mk('deu');
  const lh = homes(L, { rentedOut: true, tenantMode: 'long_term' });
  const lq = nm.secondHomeMonthQuote(L, lh.second);
  assert.equal(lq.totalLocal, 0);
  assert.ok(lq.line.includes("It is let long-term and is the tenant's home"));
  const H = mk('deu');
  const hh = homes(H, { rentedOut: true, tenantMode: 'short_term' });
  const hq = nm.secondHomeMonthQuote(H, hh.second);
  assert.equal(hq.totalLocal, 0, 'holiday guests already carry their guest tax');
  assert.ok(hq.line.includes('let to holiday guests'));
  /* Japan taxes only the bare empty house. */
  const J = mk('jpn');
  const jh = homes(J, { nativeValue: 60000000, valueInPlayerMoney: 60000000 });
  assert.equal(nm.secondHomeMonthQuote(J, jh.second).taxLocal, 0,
    'a kept furnished home is not the vacant-house target');
  nm.designateSecondHome(J, 's1', 'empty');
  assert.ok(nm.secondHomeMonthQuote(J, jh.second).taxLocal > 0,
    'a bare empty house pays the vacant-house line');
}

/* 7. Designation, keyholder, visit, arrears: quote = charge. */
{
  const D = mk('deu');
  const { second } = homes(D, { name: 'Lake house' });
  const kq0 = nm.secondHomeMonthQuote(D, second);
  assert.equal(nm.setKeyholder(D, 's1', true).ok, true);
  const kq = nm.secondHomeMonthQuote(D, second);
  assert.ok(kq.keyholderLocal > 0);
  assert.equal(kq.totalLocal, kq0.totalLocal + kq.keyholderLocal,
    'the keyholder adds exactly its line');
  assert.equal(nm.setKeyholder(D, 's1', true).ok, false, 'no double keyholder');
  const cash0 = D.money.cash;
  nm.tickNomadSecondHomeAfterSettlement(D);
  assert.equal(cash0 - D.money.cash, kq.totalLocal);
  assert.equal(nm.secondHomeMonthQuote(D, second).emptyDays, 30,
    'a checked home still counts its unchecked stretch until a visit');
  const vq = nm.visitSecondHomeQuote(D, second);
  const cash1 = D.money.cash;
  assert.equal(nm.visitSecondHome(D, 's1').msg,
    `You visited Lake house for exactly ${vq.fareLocal} EUR in travel (modelled). The place is aired and checked, and its unchecked stretch starts again from 0 days.`);
  assert.equal(cash1 - D.money.cash, vq.fareLocal, 'visit charged exactly the quote');
  assert.equal(nm.secondHomeMonthQuote(D, second).emptyDays, 0);
  assert.equal(nm.visitSecondHome(D, 's1').ok, false, 'one visit a month');
  /* Arrears: a month cash cannot cover is named, then cleared. */
  const P = mk('deu', { cash: 10 });
  homes(P, { name: 'Lake house' });
  nm.tickNomadSecondHomeAfterSettlement(P);
  const pq = nm.secondHomeMonthQuote(P, P.housing.properties[1]);
  assert.equal(pq.arrearsLocal, pq.totalLocal, 'the unpaid month stands as arrears');
  assert.equal(nm.paySecondHomeArrears(P, 's1').ok, false, 'no cash, no clearing');
  P.money.cash = 100000;
  const cash2 = P.money.cash;
  assert.equal(nm.paySecondHomeArrears(P, 's1').ok, true);
  assert.equal(cash2 - P.money.cash, pq.arrearsLocal, 'arrears cleared to the unit');
}

/* 8. Old saves, panel, singular counts. */
{
  const S = mk('egy');
  delete S.nomad;
  ensureExtendedState(S);
  assert.deepEqual(
    { a: S.nomad.application, s: S.nomad.stay, h: S.nomad.homes },
    { a: null, s: null, h: {} }, 'an old save starts with nothing invented');
  const cash0 = S.money.cash;
  nm.tickNomadSecondHomeAfterSettlement(S);
  assert.equal(S.money.cash, cash0, 'nothing owned, nothing charged');
  const html = nm.renderNomadSecondHomeHtml(remote(mk('gbr')), s => String(s));
  assert.ok(html.includes('Second home and working abroad'));
  assert.ok(html.includes('No digital-nomad visa is modelled for Egypt, Saudi Arabia'),
    'the no-route countries are named on the panel');
  assert.ok(html.includes('data-action="nomad-second"'));
  assert.ok(!/\b1 months\b|\b1 days\b|\b1 renewals\b/.test(html), 'singular counts stand');
  const young = mk('gbr', { age: 16 });
  assert.equal(nm.renderNomadSecondHomeHtml(young, s => String(s)), '',
    'no panel for a minor');
  assert.equal(nm.nomadQuote(remote(mk('gbr', { age: 16 })), 'ita').lock,
    'A nomad visa in your own name opens at 18.');
}
console.log('weak34-d nomad/second-home: all assertions passed');
