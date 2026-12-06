/* v676ck - THE THREE MONTHS YOU GIVE THEM ARE THREE MONTHS, AND THE LINE SAYS WHAT RAN OUT.
   The play tester answered "Give them 3 months to find work" for an out-of-work tenant; the Gazette printed the receipt, and a
   month later the diary read "left New Town Georgian Terrace (the renewal went unanswered)" - a reason for a question that had
   been answered - while the same month's page said she had found work inside the grace. Two faults in one branch:
   the work block spent one of the three months before the lease-end block read the count, so the month that used the last one
   ended the tenancy in the same tick, and a tenant who found work inside the grace had her grace cleared and the renewal clock,
   held all along, expired in that same month. */
import assert from 'node:assert/strict';
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');

const tick = (S, prop) => { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } P.tickLandlordMonth(S, prop, P.effectiveMonthlyRentNative(S, prop)); };
const endLines = (S) => (S.journal || []).map(x => String(x.text || x.msg || '')).filter(t => /left New Town/.test(t));
const start = () => {
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_84');
  const scene = P.leaseRenewalScene(S, prop);
  assert.ok(scene, 'the renewal card is offered');
  const give = scene.choices.find(c => /3 months/.test(c.label));
  assert.ok(give, 'the card offers three months: ' + scene.choices.map(c => c.label).join(' | '));
  give.effect(S);
  return { S, prop };
};

/* (a) three months are three months: the tenant stands through all three and the month that follows */
{
  const { S, prop } = start();
  const seen = [];
  for (let i = 0; i < 4; i++) {
    tick(S, prop);
    const L = P.normalizeLandlordState(S, prop);
    seen.push(L.tenant ? Number(L.tenant.graceMonthsLeft) : 'gone');
    assert.ok(L.tenant, 'the tenancy survives month ' + (i + 1) + ' of the grace: ' + JSON.stringify(seen));
  }
  assert.deepEqual(seen, [2, 1, 0, 0], 'three months are spent, and the fourth month is the month to answer in: ' + JSON.stringify(seen));
  /* and the card shows the clock while it runs, with the month it ends */
  const S2 = start();
  tick(S2.S, S2.prop);
  const card = String((await import('../src/ui/propertyLandlord.js')).renderLandlordSectionHtml(S2.S)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(card, /You gave them 3 months to find work: 2 months left, at most until \w+ \d{4}/, 'the card names what was given, counts the grace down and names the month it ends: ' + card.slice(card.indexOf('You gave them'), card.indexOf('You gave them') + 80));
  assert.equal(endLines(S).length, 0, 'nobody has left inside the grace');
}

/* (b) a tenant who finds work inside the grace stays in the home, and no line claims the renewal went unanswered */
{
  let checked = 0;
  for (let k = 1; k <= 40 && checked < 3; k++) {
    const { S, prop } = start();
    S.rngState = k * 7919 + 13;
    let jobMonth = null;
    for (let i = 0; i < 6; i++) {
      tick(S, prop);
      const L = P.normalizeLandlordState(S, prop);
      if (!L.tenant) break;
      if (!L.tenant.jobLost && L.lease.monthsLeft <= 0) { jobMonth = i; break; }
    }
    if (jobMonth === null) continue;
    checked++;
    const L = P.normalizeLandlordState(S, prop);
    assert.ok(L.tenant, 'a tenant who finds work inside the grace is still in the home (seed ' + k + ')');
    assert.equal(endLines(S).length, 0, 'and nothing was written about a renewal going unanswered (seed ' + k + '): ' + endLines(S).join(' | '));
  }
  assert.ok(checked > 0, 'at least one seed put a tenant back to work inside the grace');
}

/* (c) the tenant who was never answered still leaves, and the line still says so */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_84');
  const L = P.normalizeLandlordState(S, prop);
  assert.equal(L.lease.renewalOffered, true, 'the renewal is standing unanswered');
  for (let i = 0; i < 2; i++) tick(S, prop);
  const line = endLines(S).pop() || '';
  assert.ok(line, 'an unanswered renewal still ends the tenancy, and says so');
  assert.match(line, /the renewal went unanswered/, 'and the line says that, not something else: ' + line);
}

/* (d) when the grace runs out, the line says what ran out */
{
  const { S, prop } = start();
  for (let i = 0; i < 6; i++) tick(S, prop);
  const line = endLines(S).pop() || '';
  assert.match(line, /the time you gave them ran out with no new renewal/, 'the end names the time that ran out: ' + line);
  assert.ok(!/went unanswered/.test(line), 'and not a question the player answered: ' + line);
}
console.log('ok v676ck the three months you give them are three months');
