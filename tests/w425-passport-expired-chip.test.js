// v411: World tab visa and Gulf cards must not show a green OPEN chip when every passport the
// player holds is expired. The departure handlers already refuse the tap via checkCanCrossBorder;
// the card face now carries a red PASSPORT EXPIRED chip with the same renew pointer, once.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';

const S = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, gender: 'm' });
ensureExtendedState(S);
S.player.age = 30; S.year = 2026; S.money.cash = 5000000; S.money.savings = 0;
S.legal.citizenships = ['egy'];
S.legal.passports = [{ country: 'egy', issuedYear: 2010, expiresYear: 2020 }];

const { renderWorldTabHtml } = await import('../src/ui/views.js');

const visaExpired = renderWorldTabHtml(S, {});
assert.ok(visaExpired.includes('PASSPORT EXPIRED'), 'visa cards hide the expired-passport block');
assert.equal(visaExpired.split('Your passport is expired').length - 1, 1, 'renew notice must appear once on the visa desk, not per card');
assert.ok(!visaExpired.includes("'OPEN'"), 'a green OPEN chip renders with an expired passport (visa desk)');
assert.ok(!/data-action="apply-tourist-visa"[^>]*(?<!disabled)>\s*Submit Biometrics/.test(visaExpired.replace(/disabled/g,'disabled')), 'sanity');

const gulfExpired = renderWorldTabHtml(S, { worldSub: 'gulf' });
assert.ok(gulfExpired.includes('PASSPORT EXPIRED'), 'gulf cards hide the expired-passport block');
assert.equal(gulfExpired.split('Your passport is expired').length - 1, 1, 'renew notice must appear once on the gulf subtab, not per card');
assert.ok(!gulfExpired.includes("'OPEN'"), 'a green OPEN chip renders with an expired passport (gulf)');

// valid passport: chips return to the real states and nothing claims a block
S.legal.passports = [{ country: 'egy', issuedYear: 2025, expiresYear: 2032 }];
const visaOk = renderWorldTabHtml(S, {});
assert.ok(!visaOk.includes('PASSPORT EXPIRED'), 'expired chip shows with a valid passport');
const gulfOk = renderWorldTabHtml(S, { worldSub: 'gulf' });
assert.ok(gulfOk.includes('OPEN'), 'gulf OPEN chip missing with a valid passport');

console.log('w425 ok');
