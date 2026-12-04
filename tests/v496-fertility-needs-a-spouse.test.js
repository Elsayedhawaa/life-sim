// The clinic buttons are disabled, with the reason printed, when no spouse qualifies; the engine still refuses on its own.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderMedicalAndSurgeriesSubtabHtml } from '../src/ui/views.js';
import { undergoSurgeryOrFertility } from '../src/systems/completeLifeSystems.js';

const S = createNewLifeState({ country: 'egy', seed: 42 });
ensureExtendedState(S);
S.year = 1997; S.month = 4; S.player.age = 30; S.money.cash = 6000000;
const html = renderMedicalAndSurgeriesSubtabHtml(S);
const ivf = html.match(/<button[^>]*data-action="surgery-ivf" data-kind="ivf"[^>]*>/g) || [];
assert.ok(ivf.length > 0, 'the clinic options are listed');
assert.ok(ivf.every(b => /\bdisabled\b/.test(b)), 'every clinic option is disabled with no qualifying spouse');
assert.ok(/needs a living spouse of the opposite sex/.test(html), 'the reason is printed');
const cash = S.money.cash;
assert.equal(undergoSurgeryOrFertility(S, 'ivf', 'ivf').ok, false, 'the engine refuses too');
assert.equal(S.money.cash, cash, 'a refused cycle charges nothing');
console.log('v496 fertility needs a spouse: all cases pass');
