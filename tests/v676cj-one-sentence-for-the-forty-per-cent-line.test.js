/* v676cj - ONE SENTENCE FOR THE 40% LINE. The door refused a tenancy in one sentence and the renewal refused it in another,
   with the pay in two different monies, so a player could not tell the two were the same rule. Both print the same sentence
   now; the renewal adds the way forward as a sentence of its own. */
import assert from 'node:assert/strict';
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');

const RULE = /^(.+) earns ([\d,]+) EGP a month: ([\d,]+) EGP rent is more than 40% of that\./;

/* the door: a candidate whose pay does not carry the rent is refused in the rule's own words */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_275');
  P.normalizeLandlordState(S, prop).tenant = null;
  const rentLocal = Math.round(P.effectiveMonthlyRentLocal(S, prop));
  const msg = P.signTenant(S, prop, { fullName: 'Luke Walker', wageNative: 1461, payLocal: 7725, jobTitle: 'Chef', employer: 'Sky Customer Group', reliability: 80 }).msg;
  assert.equal(msg, P.rentOverLineSentence(S, prop, { name: 'Luke Walker', rentLocal, payLocal: 7725 }), 'the door prints the rule sentence and nothing else: ' + msg);
  assert.match(msg, RULE, msg);
}

/* the renewal: the same sentence, and then what the player can do about it */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_275');
  const over = P.tenancyOverLine(S, prop, P.normalizeLandlordState(S, prop).tenant);
  const msg = P.renewLease(S, prop.id, 'same').msg;
  assert.ok(msg.startsWith(P.rentOverLineSentence(S, prop, { name: 'Luke Walker', rentLocal: over.rentLocal, payLocal: over.payLocal })), 'the renewal prints the same sentence: ' + msg);
  assert.match(msg, /Renew at 3,088 EGP instead\.$/, 'and then the way forward, as its own sentence: ' + msg);
}

/* both paths, same figures, same words: the rule sentence is identical in both messages */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_275');
  const over = P.tenancyOverLine(S, prop, P.normalizeLandlordState(S, prop).tenant);
  const renewMsg = P.renewLease(S, prop.id, 'same').msg;
  const L = P.normalizeLandlordState(S, prop); L.tenant = null;
  const doorMsg = P.signTenant(S, prop, { fullName: 'Luke Walker', wageNative: 1461, payLocal: 7725, jobTitle: 'Chef', employer: 'Sky Customer Group', reliability: 80 }).msg;
  const rule = renewMsg.split(' Renew at ')[0];
  assert.equal(rule, doorMsg, 'one rule, one sentence, whoever is refusing');
  assert.ok(over.sharePct > 40, 'and it is the 40 per cent line being enforced: ' + over.sharePct + '%');
}
console.log('ok v676cj one sentence for the forty per cent line');
