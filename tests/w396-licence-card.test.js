// v392: the licence card prints only recorded facts and counts tests taken.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLicenceCardHtml } from '../src/ui/views.js';
import { obtainOrRenewDrivingLicence } from '../src/systems/completeLifeSystems.js';
const s = createNewLifeState({ country: 'gbr', seed: 5 }); ensureExtendedState(s); s.player.age = 30; s.money.cash = 1e6;
let h = renderLicenceCardHtml(s);
assert.ok(/NOT ISSUED/.test(h) && /No licence yet/.test(h) && /TESTS TAKEN/.test(h));
for (let i = 0; i < 40 && !s.drivingLicence.valid; i++) obtainOrRenewDrivingLicence(s);
assert.ok(s.drivingLicence.valid && s.drivingLicence.testsTaken >= 1);
h = renderLicenceCardHtml(s);
assert.ok(/VALID/.test(h) && h.includes(String(s.drivingLicence.expiresYear)) && !/penalty points|endorsement/i.test(h.replace(/<svg[\s\S]*?<\/svg>/g, "")));
s.player.age = 15; s.drivingLicence = { valid: false }; assert.ok(/from age 1\d/.test(renderLicenceCardHtml(s)));
console.log('w396 ok');
