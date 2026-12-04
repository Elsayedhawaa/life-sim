/* v225 (0009) - "YOU NOW OWN N%" NAMES THE MONEY. A funding round, a co-founder, an IPO and a fronted registration each said what share he
   holds and not what it is worth. Each line now carries companyStakeWorth(S, biz), the function the company line of the net-worth list
   reads, so the number in the sentence equals the net-worth line to the unit. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, netWorthLines, companyStakeWorth } = await import('../src/core/schema.js');
const B = await import('../src/systems/businessEngine.js');
const D = await import('../src/systems/businessDecisions.js');
const X = await import('../src/systems/businessExits.js');
const { formatMoney } = await import('../src/data/countries.js');

function life(country = 'egy') {
  const S = createNewLifeState({ seed: 11, country, birthYear: 1975, familyTier: 'wealthy', gender: 'm' });
  ensureExtendedState(S); S.year = 2012; S.month = 6; S.player.age = 37; S.money.cash = 900000000; S.career.employed = false;
  return S;
}
const worthOf = (S, biz) => netWorthLines(S).find(l => l.id === 'company:' + biz.id).value;
const text = (S) => S.journal.slice(0, 6).map(j => j.text).join('\n') + '\n' + JSON.stringify(S.career.businesses.at(-1).decisionLog || []);
const named = (S, biz, pct) => `${pct}%, worth ${formatMoney(Math.round(worthOf(S, biz)), S.country)}`;

/* 1. A funding round and a co-founder. */
{
  const S = life();
  const r = B.createBusiness(S, 'cafe', '', { mode: 'full_time', runBy: 'self' }); Object.assign(S.career.businesses.at(-1), { fundingRounds: {}, lastDecisionUsed: {}, decisionLog: [], decisionEffects: [] });
  assert.ok(r.ok, 'a startup opens: ' + r.msg);
  const biz = S.career.businesses.at(-1);
  const seed = D.DECISION_DEFS.find(d => d.id === 'tech_funding_preseed');
  const res = seed.apply(S, biz);
  assert.ok(res.ok, 'the round closes: ' + (res.msg || ''));
  assert.ok(res.msg.includes(`your share now ${named(S, biz, biz.equityOwned)}`), 'the promise names the stake: ' + res.msg);
  assert.ok(text(S).includes(`You now own ${named(S, biz, biz.equityOwned)}. Legal fees`), 'the round line names the stake: ' + text(S));
  const cof = D.DECISION_DEFS.find(d => d.id === 'tech_add_cofounder');
  const res2 = cof.apply(S, biz);
  assert.ok(res2.ok, 'the co-founder joins: ' + (res2.msg || ''));
  assert.ok(text(S).includes(`You now own ${named(S, biz, biz.equityOwned)}. The agreement cost`), 'the co-founder line names the stake: ' + text(S));
  assert.ok(res2.msg.includes(`You own ${named(S, biz, biz.equityOwned)}.`), 'the co-founder message names the stake: ' + res2.msg);
}

/* 2. The IPO line names what the remaining stake is worth. */
{
  const S = life();
  B.createBusiness(S, 'cafe', '', { mode: 'full_time', runBy: 'self' });
  const biz = S.career.businesses.at(-1);
  biz.foundedYear = 1990; biz.monthlyRev = 900000000; biz.capitalInvested = 900000000;
  const r = X.ipoBusiness(S, biz.id, { force: 'success' });
  assert.ok(r.ok && r.outcome === 'listed', 'the business lists: ' + JSON.stringify(r).slice(0, 200));
  const line = S.journal.find(j => /listed on the stock market/.test(j.text)).text;
  assert.ok(line.includes(`Your stake is ${named(S, biz, Math.round(biz.equityOwned))}.`), 'the IPO line names the stake: ' + line);
}

/* 3. A fronted registration prints the 49% and its amount. */
{
  const S = createNewLifeState({ seed: 11, country: 'gbr', birthYear: 1965, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S); S.year = 1989; S.month = 6; S.player.age = 24; S.money.cash = 500000;
  S.legal.citizenships = []; S.legal.residency = { kind: 'undocumented' };
  S.people.p_wife = { id: 'p_wife', role: 'spouse', alive: true, firstName: 'Maggie', fullName: 'Maggie Test', birthYear: 1963, citizenships: ['gbr'], nationality: 'gbr', rel: { affection: 70, respect: 60, trust: 65 } };
  const r = B.createBusiness(S, 'cafe', '', { mode: 'part_time', runBy: 'self', frontedBy: 'p_wife' });
  assert.ok(r.ok, 'fronted registration goes through: ' + r.msg);
  const biz = S.career.businesses.at(-1);
  const line = S.journal.find(j => /is registered in Maggie Test's name/.test(j.text)).text;
  assert.ok(line.includes(`You hold 49% of it, worth ${formatMoney(Math.round(worthOf(S, biz)), 'gbr')}.`), 'the line prints 49% and its amount, equal to the net-worth line (' + worthOf(S, biz) + '): ' + line);
}
console.log('v225 company stakes test: pass');
