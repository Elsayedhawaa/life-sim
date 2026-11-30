// v411: World tab visa and Gulf cards must not show a green OPEN chip when every passport the
// player holds is expired. The departure handlers already refuse the tap via checkCanCrossBorder;
// the card face now carries a red PASSPORT EXPIRED chip, a disabled button, and one muted renew
// notice per section. Assertions count rendered chips and disabled controls, so restoring the old
// OPEN precedence fails this file (proven by deliberate sabotage during review prep).
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { CONSULAR_TOURIST_VISAS } from '../src/systems/visaMigrationEngine.js';
import { GULF_ENTRY_CHANNELS } from '../src/data/visasAndMarriage.js';

const S = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, gender: 'm' });
ensureExtendedState(S);
S.player.age = 30; S.year = 2026; S.money.cash = 5000000; S.money.savings = 0;
S.legal.citizenships = ['egy'];
S.legal.passports = [{ country: 'egy', issuedYear: 2010, expiresYear: 2020 }];
S.legal.touristVisas = [];

const { renderWorldTabHtml } = await import('../src/ui/views.js');
const count = (hay, needle) => hay.split(needle).length - 1;

const visaExpired = renderWorldTabHtml(S, {});
const nVisas = CONSULAR_TOURIST_VISAS.length;
assert.equal(count(visaExpired, '>PASSPORT EXPIRED<'), nVisas, `expected one expired chip per visa card (${nVisas})`);
assert.equal(count(visaExpired, '>OPEN<'), 0, 'a green OPEN chip renders with an expired passport (visa desk)');
const visaBtns = visaExpired.match(/<button[^>]*data-action="apply-tourist-visa"[^>]*>/g) || [];
assert.equal(visaBtns.length, nVisas, 'visa buttons missing');
assert.ok(visaBtns.every(b => b.includes('disabled')), 'an apply button is enabled with an expired passport');
assert.equal(count(visaExpired, 'Your passport is expired'), 1, 'renew notice must appear once on the visa desk, not per card');
assert.ok(visaExpired.includes('Passports &amp; Legal Status above'), 'notice must point within this screen');

const gulfExpired = renderWorldTabHtml(S, { worldSub: 'gulf' });
const nCh = GULF_ENTRY_CHANNELS.length;
assert.ok(count(gulfExpired, '>PASSPORT EXPIRED<') >= nCh + 2, `expected expired chips on ${nCh} channels plus premium cards`);
assert.equal(count(gulfExpired, '>OPEN<'), 0, 'a green OPEN chip renders with an expired passport (gulf)');
const gulfBtns = gulfExpired.match(/<button[^>]*data-action="apply-gulf"[^>]*>/g) || [];
assert.equal(gulfBtns.length, nCh, 'gulf apply buttons missing');
assert.ok(gulfBtns.every(b => b.includes('disabled')), 'a gulf apply button is enabled with an expired passport');
assert.equal(count(gulfExpired, 'Your passport is expired'), 1, 'renew notice must appear once on the gulf subtab, not per card');

// stamped foil stays truthful with an expired passport: STAMPED chip kept, blocking still clear
S.legal.touristVisas = [{ id: CONSULAR_TOURIST_VISAS[0].id, regionLabel: CONSULAR_TOURIST_VISAS[0].regionLabel, issuedYear: 2025, expiresYear: 2028 }];
const stamped = renderWorldTabHtml(S, {});
assert.ok(stamped.includes('STAMPED'), 'a valid foil must not be erased by an expired passport');
assert.ok(stamped.includes('visas already stamped'), 'the notice must say stamped travel is paused too');
assert.equal(count(stamped, '>PASSPORT EXPIRED<'), nVisas - 1, 'non-stamped cards keep the expired chip');

// valid passport: chips return to the real states and nothing claims a block
S.legal.touristVisas = [];
S.legal.passports = [{ country: 'egy', issuedYear: 2025, expiresYear: 2032 }];
const visaOk = renderWorldTabHtml(S, {});
assert.equal(count(visaOk, '>PASSPORT EXPIRED<'), 0, 'expired chip shows with a valid passport');
assert.ok(count(visaOk, '>OPEN<') > 0, 'OPEN chip missing with a valid passport');
const gulfOk = renderWorldTabHtml(S, { worldSub: 'gulf' });
assert.ok(count(gulfOk, '>OPEN<') > 0, 'gulf OPEN chip missing with a valid passport');

// partial state: legal present but travel arrays missing (migrated save) must render and read safely
const S2 = createNewLifeState({ seed: 8, country: 'egy', birthYear: 1990, gender: 'm' });
delete S2.legal.passports;
delete S2.legal.citizenships;
assert.doesNotThrow(() => renderWorldTabHtml(S2, {}), 'render threw with missing travel arrays');
const { hasValidPassport } = await import('../src/systems/visaMigrationEngine.js');
assert.equal(hasValidPassport(S2), false, 'missing travel arrays must read as no valid passport');
assert.equal(hasValidPassport({ year: 2026 }), false, 'missing legal state must read as no valid passport');

console.log('w425 ok');
