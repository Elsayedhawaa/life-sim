/* v225 - A STAKE PRINTED WITH NO AMOUNT IS A DISPLAY FAULT.
   Every place that changes the player's own stake in the family company and prints a percent now prints the money too,
   taken from the figure the addGrant path already records. And the family card's stake row reads the 'familyStake' line
   from netWorthLines, the same figure the header sums, so the card and the net-worth list cannot drift apart. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, netWorthLines } = await import('../src/core/schema.js');
const F = await import('../src/systems/familyFortune.js');
const { renderFamilyLedgerCardHtml } = await import('../src/ui/views.js');
const { formatMoney } = await import('../src/data/countries.js');

function life(seed = 9) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
  ensureExtendedState(S);
  F.ensureFamilyFortune(S);
  return S;
}
const lastJournal = S => String(S.journal?.[0]?.text || '');

/* 1. The January service-share grant names the amount the addGrant path computes. */
{
  const S = life();
  const f = S.familyFortune;
  S.player.age = 30; S.year = 2025; S.month = 1;
  f.companyLocal = 124977368;
  f.own.player = 0.7; f.own.pool = 5;
  f.work = { stint: false, fullSince: 2022, hiredAbs: 2024 * 12 + 1, askedFull: 1, askedStint: false };
  S.career.employed = true; S.career.job = { ...(S.career.job || {}), employer: f.company.name };
  f.shareYear = 0;
  const granted = F.grantServiceShares(S);
  assert.ok(granted && granted.pct > 0.7, 'a year of work at the company earns shares: ' + JSON.stringify(granted));
  const line = lastJournal(S);
  assert.match(line, /^A year of work earned you [\d.]+% of .+, worth [\d,]+ EGP\. The family gives service shares/, 'the grant line names the amount: ' + line);
  const grant = f.grants.filter(g => g.kind === 'shares').at(-1);
  assert.ok(line.includes(formatMoney(grant.amountLocal, 'egy')), 'the amount is the one the grant path recorded: ' + line + ' / ' + grant.amountLocal);
}

/* 2. Leaving the company: the service that vests once names the amount. */
{
  const S = life();
  const f = S.familyFortune;
  S.player.age = 30; S.year = 2025; S.month = 6;
  f.companyLocal = 124977368;
  f.own.player = 1; f.own.pool = 5;
  f.work = { stint: false, fullSince: 2024 * 12 + 1, hiredAbs: 2024 * 12 + 1, vestedThroughAbs: 2024 * 12 + 6, askedFull: 1, askedStint: false };
  S.career.employed = false;
  F.checkWorkQuit(S, f);
  const line = lastJournal(S);
  assert.match(line, /^You left .+ The service you had completed was vested once: [\d.]+% of the company, worth [\d,]+ EGP\. Service shares stop from here/, 'the vesting line names the amount: ' + line);
  const grant = f.grants.filter(g => g.kind === 'shares').at(-1);
  assert.ok(line.includes(formatMoney(grant.amountLocal, 'egy')), 'the vesting amount is the recorded grant amount: ' + line);
}

/* 3. A sibling who died with no children: the share that passes to you names the amount. */
{
  const S = life();
  const f = S.familyFortune;
  S.year = 2025;
  f.companyLocal = 124977368;
  f.own.player = 40; f.own.pool = 0;
  S.people['sib_x'] = { id: 'sib_x', firstName: 'Tarek', fullName: 'Tarek Test', alive: false, parentIds: [], rel: {} };
  f.own.siblings = { sib_x: 3 };
  const moved = F.redistributeDeadStakes(S, f);
  assert.equal(moved, 3, 'the dead sibling stake moved');
  const line = lastJournal(S);
  assert.match(line, /^Tarek left no children, so their 3% of .+, worth [\d,]+ EGP, passed in equal parts/, 'the passing line names the amount: ' + line);
  assert.ok(line.includes(formatMoney(Math.round(124977368 * 3 / 100), 'egy')), 'the amount is the value of the share that moved: ' + line);
  assert.equal(f.own.player, 43, 'and the stake itself moved to the player');
}

/* 4. The family card prints the stake as a percent AND the amount, read from the net-worth line. */
{
  const S = life();
  const f = S.familyFortune;
  S.year = 2025;
  f.companyLocal = 124977368;
  f.own.player = 0.7558;
  f.shares = { pct: f.own.player, since: S.year };
  const stake = netWorthLines(S).find(l => l.id === 'familyStake');
  assert.ok(stake && stake.value === Math.round(124977368 * 0.7558 / 100), 'the net-worth list carries the stake');
  const html = renderFamilyLedgerCardHtml(S);
  assert.match(html, new RegExp('<td>Your stake in ' + f.company.name + '</td>'), 'the card names the stake row');
  assert.match(html, /0\.76 percent, [\d,]+ EGP/, 'the row reads as a percent and an amount: ' + (html.match(/Your stake in[^<]*<\/td><td class="figs"[^>]*>[^<]*/) || [''])[0]);
  assert.ok(html.includes(formatMoney(stake.value, 'egy')), 'the amount on the card is the net-worth line, exactly');

  /* and it cannot drift: revalue the company and the card follows the net-worth line, not a stored copy */
  f.companyLocal = 200000000;
  const stake2 = netWorthLines(S).find(l => l.id === 'familyStake');
  assert.ok(stake2.value !== stake.value, 'the net-worth line moved with the valuation');
  assert.ok(renderFamilyLedgerCardHtml(S).includes(formatMoney(stake2.value, 'egy')), 'the card prints the new line, not the old figure');
}

console.log('v225 stake test: pass');
