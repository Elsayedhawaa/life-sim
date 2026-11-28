// v2.31: EU Blue Card salary bar + turn-result currency freeze + residency journal names the FROM permit.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { hireIntoJob } from '../src/systems/careerEducationEngine.js';
import { snapshotTurn, buildTurnResult, renderTurnResultCardHtml } from '../src/ui/turnResult.js';

function deuPswState(seed) {
  const S = createNewLifeState({ country: 'deu', seed });
  ensureExtendedState(S);
  S.player.age = 26;
  S.year = 2026; S.month = 3;
  S.legal.residency = { kind: 'post_study_work', country: 'deu', permitName: 'German Chancenkarte (7 pts · 12-Month Job Search)' };
  S.legal.citizenships = ['gbr'];
  return S;
}

// 1. Below the Blue Card bar (ALDI-scale wage): NOT a Blue Card.
const low = deuPswState(1);
hireIntoJob(low, { employer: 'ALDI', title: 'Apprentice / Store Associate', track: 'trades', level: 0 }, { partTimeOnly: false }, { exactGross: 2035 });
assert.equal(low.legal.residency.kind, 'work_visa');
assert.notEqual(low.legal.residency.permitName, 'German EU Blue Card', 'low-wage hire must not be a Blue Card');
assert.ok(/^German Work Visa/.test(low.legal.residency.permitName), 'got: ' + low.legal.residency.permitName);
// journal names the FROM permit, not the raw "post study work" kind
const j = low.journal.map(e => e.text).join('\n');
assert.ok(/Chancenkarte \(7 pts/.test(j), 'journal should name the Chancenkarte as the from-permit');
assert.ok(!/post study work →/.test(j), 'journal must not say "post study work →": ' + j.match(/Residency status:[^\n]*/)?.[0]);

// 2. Above the shortage bar (medicine, 4,000 EUR/mo = 48k/yr >= 41,042): Blue Card.
const high = deuPswState(2);
hireIntoJob(high, { employer: 'Charité Berlin', title: 'House Officer', track: 'medicine', level: 0 }, { partTimeOnly: false }, { exactGross: 4000 });
assert.ok(/EU Blue Card/.test(high.legal.residency.permitName), 'medical hire above the bar should be a Blue Card: ' + high.legal.residency.permitName);

// 3. Above-bar check for a non-shortage track at exactly the standard boundary (45,300/yr -> 3,775/mo).
const border = deuPswState(3);
hireIntoJob(border, { employer: 'Majorel', title: 'Customer Advisor', track: 'bpo', level: 0 }, { partTimeOnly: false }, { exactGross: 3700 });
assert.notEqual(border.legal.residency.permitName, 'German EU Blue Card', 'bpo below standard bar');

// 4. Turn-result card freezes its currency at build time.
const S = createNewLifeState({ country: 'gbr', seed: 4 });
ensureExtendedState(S);
S.player.age = 26; S.year = 2024; S.month = 7;
S.money.cash = 30776;
const before = snapshotTurn(S);
S.money.cash += 3075; // July net pay lands
const r = buildTurnResult(S, before, 'month');
assert.equal(r.country, 'gbr');
S.country = 'deu'; // the move happens after the card was built
const html = renderTurnResultCardHtml(S, { turnResult: r });
assert.ok(/GBP/.test(html), 'card built in the UK must still show GBP after the move');
assert.ok(!/EUR/.test(html.replace(/\(paid in [A-Z]+, shown in EUR\)/g, '')), 'no bare EUR on the pre-move card');

console.log('v2.31 migration fixes pass: Blue Card bar, from-permit journal label, frozen turn-card currency');

// 5. v2.32: existing work-visa holder upgrades to Blue Card on a qualifying hire.
const up = deuPswState(5);
hireIntoJob(up, { employer: 'ALDI', title: 'Store Associate', track: 'trades', level: 0 }, { partTimeOnly: false }, { exactGross: 2035 });
assert.ok(/^German Work Visa/.test(up.legal.residency.permitName));
hireIntoJob(up, { employer: 'Charité Berlin', title: 'House Officer', track: 'medicine', level: 0 }, { partTimeOnly: false }, { exactGross: 4000 });
assert.equal(up.legal.residency.permitName, 'German EU Blue Card', 'qualifying hire should upgrade the permit: ' + up.legal.residency.permitName);
// no upgrade when the new hire is still below the bar
const noUp = deuPswState(6);
hireIntoJob(noUp, { employer: 'ALDI', title: 'Store Associate', track: 'trades', level: 0 }, { partTimeOnly: false }, { exactGross: 2035 });
hireIntoJob(noUp, { employer: 'EDEKA', title: 'Sales Associate', track: 'trades', level: 0 }, { partTimeOnly: false }, { exactGross: 2600 });
assert.ok(/^German Work Visa/.test(noUp.legal.residency.permitName), 'below-bar hop stays a work visa: ' + noUp.legal.residency.permitName);
console.log('v2.32 blue card upgrade pass');
