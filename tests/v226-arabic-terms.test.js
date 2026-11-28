// v2.26: Egypt/Arab-market wording must not leak into non-Arab countries.
import assert from 'node:assert/strict';
import { isArabMarket, instalmentsWord, savingsCircleWord, savingsCircleTierName } from '../src/data/countries.js';

assert.equal(isArabMarket('egy'), true);
assert.equal(isArabMarket('sau'), true);
assert.equal(isArabMarket('uae'), true);
assert.equal(isArabMarket('usa'), false);
assert.equal(isArabMarket('gbr'), false);
assert.equal(isArabMarket('bra'), false);

assert.equal(instalmentsWord('egy'), 'Aqsat');
assert.equal(instalmentsWord('sau'), 'Aqsat');
assert.equal(instalmentsWord('uae'), 'Aqsat');
assert.equal(instalmentsWord('gbr'), 'instalments');
assert.equal(instalmentsWord('usa'), 'instalments');

assert.equal(savingsCircleWord('egy'), "Gam'iya");
assert.equal(savingsCircleWord('sau'), "Jam'iya");
assert.equal(savingsCircleWord('uae'), "Jam'iya");
assert.equal(savingsCircleWord('gbr'), 'Savings Circle');
assert.equal(savingsCircleWord('usa'), 'Savings Circle');

// Egypt keeps the culturally specific tier names; other countries get generic ones.
assert.ok(/Gehaz/.test(savingsCircleTierName('egy', 'wedding')));
assert.ok(!/Gehaz|Gam'iya|Jam'iya/.test(savingsCircleTierName('gbr', 'wedding')));
assert.ok(!/Gam'iya/.test(savingsCircleTierName('gbr', 'property')));
assert.ok(!/Gam'iya/.test(savingsCircleTierName('gbr', 'standard')));

// joinGamiyaCircle refusal message must use the country word, not Gam'iya, abroad.
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { joinGamiyaCircle } from '../src/systems/completeLifeSystems.js';
const s = createNewLifeState({ country: 'gbr', seed: 7 });
ensureExtendedState(s);
s.player.age = 16;
const res = joinGamiyaCircle(s, 'standard', 'early');
assert.equal(res.ok, false);
assert.ok(/Savings Circle/.test(res.msg), 'UK under-age refusal should say Savings Circle, got: ' + res.msg);
assert.ok(!/Gam'iya/.test(res.msg));

console.log('v2.26 arabic-terms pass: Egypt/Arab wording gated by country, no leaks in shared paths');
