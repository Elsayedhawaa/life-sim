/* Weak27-B workplace rights.
   Before (measured): no union membership existed and the union/strike
   events fired in Saudi Arabia and the UAE; no workplace injury could
   happen; dismissal and redundancy had no tribunal road; the
   non-compete had no enforceability, garden pay, challenge or buyout;
   remote work did not exist; wage arrears settled only at job end and
   overtime was always paid in full. Every figure is modelled and the
   screens say so; no line claims sourced law. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  WORKPLACE_RIGHTS_RULES, unionQuote, joinUnion, leaveUnion, strikeQuote,
  callStrike, injuryLine, injuryRiskFor, recordDismissalCase,
  tribunalQuote, fileTribunalClaim, nonCompeteQuote, challengeNonCompete,
  buyOutNonCompete, remoteQuote, requestRemoteWork, abroadQuote,
  workFromAbroad, wageClaimQuote, demandWages, tickWorkplaceRightsMonthly,
  ensureRightsState,
} from '../src/systems/workplaceRights.js';
import { dismissForCause } from '../src/systems/careerActions.js';
import { makeRedundant } from '../src/systems/careerConsequences.js';
import { civilClaimQuote } from '../src/systems/civilClaims.js';
import { renderWorkTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
function life(country = 'gbr', year = 2026, gross = 3000, track = 'software', seed = 7) {
  const S = createNewLifeState({ country, birthYear: year - 32, seed, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = 32;
  S.money.cash = 1e7; S.activeScene = null; S.sceneQueue = [];
  S.career.employed = true;
  S.career.job = { title: 'Developer', track, employer: 'Acme', monthlyGross: gross,
    performance: 80, monthsInRole: 36, monthsAtFirm: 36, workMode: 'normal' };
  return S;
}
const member = (S, months = 8) => { joinUnion(S); S.career.rights.union.since -= months; };

/* All 18 countries carry a rule. */
assert.deepEqual(Object.keys(WORKPLACE_RIGHTS_RULES).sort(),
  ['aus', 'bra', 'can', 'che', 'deu', 'egy', 'fra', 'gbr', 'ind', 'ita',
   'jpn', 'nld', 'sau', 'sgp', 'swe', 'tur', 'uae', 'usa']);

/* Union: quote sentence, first dues charged exactly, monthly dues in
   the tick, leaving stops them. Gulf: no union, plainly said. */
{
  const S = life();
  assert.equal(unionQuote(S).line,
    'Joining the union costs 30 GBP a month in dues (1% of gross pay, modelled). Membership covers your tribunal fee, pays strike pay after 6 months, and strengthens wage and non-compete claims (modelled).');
  const before = S.money.cash;
  assert.equal(joinUnion(S).msg, 'Union member. Dues 30 GBP a month (modelled).');
  assert.equal(S.money.cash - before, -30);
  const beforeTick = S.money.cash;
  tickWorkplaceRightsMonthly(S);
  assert.equal(S.money.cash - beforeTick, -30);
  assert.equal(leaveUnion(S).ok, true);
  const beforeTick2 = S.money.cash;
  tickWorkplaceRightsMonthly(S);
  assert.equal(S.money.cash - beforeTick2, 0);
  const sau = life('sau', 2026, 10000);
  assert.equal(unionQuote(sau).block,
    'There are no independent trade unions here, so there is no union to join (modelled). Wage and injury claims still run through the labour office and the courts.');
  assert.equal(joinUnion(sau).ok, false);
  assert.equal(strikeQuote(sau).block,
    'Strikes are not lawful here, and there is no union to call one (modelled). The wage-claim and tribunal roads are the ones that exist.');
}

/* Strike: quote = charge, strike pay after 6 months, cooldown, and
   Egypt's restricted shape pays no strike pay. */
{
  const S = life(); member(S);
  assert.equal(strikeQuote(S).line,
    'A 5-day strike costs 682 GBP in lost pay, of which the union pays back 341 GBP in strike pay (50%, modelled), so 341 GBP in all. It may win a pay rise; it will cool things with management (modelled).');
  const before = S.money.cash;
  const res = callStrike(S);
  assert.equal(res.ok, true);
  assert.equal(S.money.cash - before, -341);
  assert.equal(strikeQuote(S).ok, false);
  assert.match(strikeQuote(S).block, /Another ballot opens in 12 months/);
  const egy = life('egy', 2026, 20000); member(egy);
  assert.equal(strikeQuote(egy).line,
    'A 5-day strike costs 4,545 EGP in lost pay with no strike pay (modelled), so 4,545 EGP in all. It may win a pay rise; it will cool things with management, and strikes here run inside tight state rules, so the risk to your standing is higher (modelled).');
  const fresh = life(); joinUnion(fresh);
  assert.match(strikeQuote(fresh).block, /needs 3 months of membership first; you have 0 months/);
}

/* Injury: line, sector risk shape, and the locked deduction lands in
   the tick so the month pays exactly the replacement share. */
{
  const S = life('gbr', 2026, 3000, 'construction');
  assert.equal(injuryLine(S),
    'If you are hurt at work, pay is replaced at 80% of gross while you recover, with a lump sum for a serious injury of up to 6 months of gross pay (modelled). Working overtime raises the risk; working remotely lowers it.');
  assert.equal(injuryRiskFor(S), 0.004);
  S.career.job.workMode = 'overtime';
  assert.equal(injuryRiskFor(S), 0.006);
  S.career.job.remote = true;
  assert.ok(Math.abs(injuryRiskFor(S) - 0.0018) < 1e-12);
  const r = ensureRightsState(S);
  r.injury = { severity: 'moderate', monthsLeft: 2, share: 80, monthlyPay: 2400, deduction: 600, employer: 'Acme', at: S.year * 12 + S.month };
  assert.match(injuryLine(S), /2 months of recovery left, pay replaced at 80% of gross \(2,400 GBP a month, modelled\)/);
  const before = S.money.cash;
  tickWorkplaceRightsMonthly(S);
  assert.equal(S.money.cash - before, -600);
  assert.equal(r.injury.monthsLeft, 1);
  S.month += 1;
  tickWorkplaceRightsMonthly(S);
  assert.equal(r.injury, null);
  /* A disputed lump is a real court claim kind now. */
  S.legal.civilLosses = [{ id: 'x', kind: 'workplace_injury', amount: 9000, country: 'gbr', status: 'open', at: S.year * 12 + S.month, defendant: { name: 'Acme', frozenLocal: 9000, country: 'gbr' } }];
  const q = civilClaimQuote(S, 'sue_workplace_injury');
  assert.equal(q.available, true);
  assert.equal(q.recoverableLocal, 9000);
}

/* Tribunal: quote sentence, union fee cover, hearing pays the quoted
   award on a win and nothing on a loss, window and tenure gates. */
{
  const S = life(); member(S);
  recordDismissalCase(S, { kind: 'dismissed', employer: 'Acme', gross: 3000, tenureMonths: 36, warnings: 3, performance: 80 });
  assert.equal(tribunalQuote(S).line,
    'Tribunal claim against Acme: file within 3 months (modelled window). The fee is covered by your union membership and the hearing lands in 3 months. On the recorded facts (36 months of service, 3 warnings on file, performance 80%) the case is arguable; a win pays 15,000 GBP (5 months of gross pay, modelled cap 12 months) and softens the reference. A loss pays nothing and the fee stays paid.');
  const before = S.money.cash;
  assert.equal(fileTribunalClaim(S).ok, true);
  assert.equal(S.money.cash - before, 0);
  S.career.rights.tribunal.strength = 1;
  S.month += 3;
  const beforeHearing = S.money.cash;
  tickWorkplaceRightsMonthly(S);
  assert.equal(S.money.cash - beforeHearing, 15000 - 30); /* award minus that month's dues */
  assert.equal(S.career.rights.tribunal.status, 'won');

  const usa = life('usa', 2026, 5000);
  recordDismissalCase(usa, { kind: 'dismissed', employer: 'Acme', gross: 5000, tenureMonths: 36, warnings: 0, performance: 80 });
  assert.equal(tribunalQuote(usa).fee, 1250);
  const beforeUsa = usa.money.cash;
  fileTribunalClaim(usa);
  assert.equal(usa.money.cash - beforeUsa, -1250);
  usa.career.rights.tribunal.strength = 0;
  usa.month += 3;
  const beforeUsaHearing = usa.money.cash;
  tickWorkplaceRightsMonthly(usa);
  assert.equal(usa.money.cash - beforeUsaHearing, 0);
  assert.equal(usa.career.rights.tribunal.status, 'lost');

  const short = life();
  recordDismissalCase(short, { kind: 'dismissed', employer: 'Acme', gross: 3000, tenureMonths: 6, warnings: 0, performance: 80 });
  assert.match(tribunalQuote(short).block, /needs 24 months of service first; you had 6 months/);
  const late = life();
  recordDismissalCase(late, { kind: 'redundant', employer: 'Acme', gross: 3000, tenureMonths: 36, warnings: 0, performance: 80 });
  late.month += 4;
  assert.match(tribunalQuote(late).block, /window to claim against Acme has closed/);
}

/* Dismissal and redundancy open the case in the real flows. */
{
  const S = life();
  dismissForCause(S);
  assert.equal(S.career.rights.tribunal.kind, 'dismissed');
  assert.equal(S.career.rights.tribunal.warnings, 3);
  const R = life();
  const res = makeRedundant(R, { force: true });
  assert.equal(res.ok, true);
  assert.equal(R.career.rights.tribunal.kind, 'redundant');
}

/* Non-compete: German garden pay in the tick, US challenge removes
   it at the quoted fee, buyout charges the quoted figure. */
{
  const deu = life('deu', 2026, 4000);
  deu.career.market = { nonCompete: { employer: 'Old GmbH', untilYear: 2028, monthlyGross: 4000 } };
  assert.equal(nonCompeteQuote(deu).line,
    'Non-compete with Old GmbH until 2028: you cannot work for them until then. While it runs, Old GmbH pays garden-leave pay of 2,000 EUR a month (50% of the old gross, modelled); a challenge removes both the block and that pay (modelled). Challenging costs 2,000 EUR in fees; buying it out costs 4,000 EUR.');
  const before = deu.money.cash;
  tickWorkplaceRightsMonthly(deu);
  assert.equal(deu.money.cash - before, 2000);

  const usa = life('usa', 2026, 5000);
  usa.career.market = { nonCompete: { employer: 'Old Inc', untilYear: 2028, monthlyGross: 5000 } };
  assert.match(nonCompeteQuote(usa).line, /modelled as unenforceable here/);
  const beforeUsa = usa.money.cash;
  assert.equal(challengeNonCompete(usa).ok, true);
  assert.equal(usa.money.cash - beforeUsa, -2500);
  assert.equal(usa.career.market.nonCompete, null);

  const gbr = life();
  gbr.career.market = { nonCompete: { employer: 'Old Ltd', untilYear: 2028, monthlyGross: 3000 } };
  const q = nonCompeteQuote(gbr);
  assert.equal(q.buyout, 3000);
  const beforeGbr = gbr.money.cash;
  buyOutNonCompete(gbr);
  assert.equal(gbr.money.cash - beforeGbr, -3000);
  assert.equal(gbr.career.market.nonCompete, null);
}

/* Remote work: era gate, sector gate, approval road, and the
   183-day tax-residence edge charged exactly as quoted. */
{
  assert.equal(remoteQuote(life('gbr', 1995)).block,
    'In 1995 remote work barely exists for a job like this; broadband and the tools are not there yet (modelled era gate).');
  assert.match(remoteQuote(life('gbr', 2026, 3000, 'construction')).block, /done in person/);
  const S = life();
  S.career.job.remote = true;
  assert.equal(abroadQuote(S, 7).line,
    'Working from another country for 7 months crosses the modelled 183-day line: tax residence can move, and settling the modelled tax bill costs 3,150 GBP (15% of gross pay for the stint), charged now. You also need the right to work where you land; a tourist stamp is not one (modelled).');
  const before = S.money.cash;
  assert.equal(workFromAbroad(S, 7).ok, true);
  assert.equal(S.money.cash - before, -3150);
  assert.equal(abroadQuote(S, 3).ok, false);
  const T = life();
  T.career.job.remote = true;
  const beforeT = T.money.cash;
  assert.equal(workFromAbroad(T, 3).ok, true);
  assert.equal(T.money.cash - beforeT, 0);
  /* Approval is a real roll on performance; a strong record gets it
     within a few asks across seeds. */
  let approved = 0;
  for (let seed = 1; seed <= 20; seed++) if (requestRemoteWork(life('gbr', 2026, 3000, 'software', seed)).ok) approved++;
  assert.ok(approved >= 10, `remote approvals ${approved}/20`);
}

/* Wage theft: quote sentence, demand pays arrears plus the modelled
   penalty or converts to a frozen court claim; overtime short-pay
   lands in arrears at exactly the deducted figure. */
{
  const sau = life('sau', 2026, 10000);
  sau.career.wageArrears = { amount: 10000, months: 1, employer: 'Acme', country: 'sau' };
  assert.equal(wageClaimQuote(sau).line,
    'Acme owes you 10,000 SAR in unpaid wages on record. Demanding payment asks for 15,000 SAR in all, the arrears plus a modelled 50% late-pay penalty. If they refuse, the 10,000 SAR becomes a court claim with their money held back (modelled).');
  let paid = 0, refused = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const S = life('gbr', 2026, 3000, 'software', seed);
    S.career.wageArrears = { amount: 3000, months: 1, employer: 'Acme', country: 'gbr' };
    const before = S.money.cash;
    demandWages(S);
    if (S.money.cash - before === 3750) paid++;
    else if (S.money.cash === before && S.legal.civilLosses.some(x => x.kind === 'unpaid_wages' && x.amount === 3000)) refused++;
    assert.equal(S.career.wageArrears.amount, 0);
  }
  assert.ok(paid > 0 && refused > 0, `paid ${paid}, refused ${refused}`);
  let shortPaid = 0;
  for (let seed = 1; seed <= 60 && !shortPaid; seed++) {
    const S = life('gbr', 2026, 3000, 'software', seed);
    S.career.job.workMode = 'overtime';
    for (let m = 0; m < 24 && !shortPaid; m++) {
      const before = S.money.cash;
      tickWorkplaceRightsMonthly(S);
      const arrears = S.career.wageArrears?.amount || 0;
      if (arrears > 0) { assert.equal(S.money.cash - before, -arrears); shortPaid++; }
      S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; }
    }
  }
  assert.equal(shortPaid, 1);
}

/* Old-save shapes: junk rights state resets empty, nothing charged;
   the Work tab prints the card with the union button. */
{
  const S = life();
  S.career.rights = 'junk';
  const before = S.money.cash;
  tickWorkplaceRightsMonthly(S);
  assert.equal(S.money.cash, before);
  assert.equal(ensureRightsState(S).union, null);
  const html = renderWorkTabHtml(life());
  assert.ok(html.includes('Workplace rights'));
  assert.ok(html.includes('data-action="join-union"'));
  assert.ok(html.includes('Join the union · 30 GBP a month (modelled)'));
  const sauHtml = renderWorkTabHtml(life('sau', 2026, 10000));
  assert.ok(sauHtml.includes('There are no independent trade unions here'));
  assert.ok(!sauHtml.includes('data-action="join-union"'));
}

console.log('weak27-b workplace rights: all assertions passed');
