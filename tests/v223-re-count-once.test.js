import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as V from '../src/ui/views.js';

/* v223 - Real Estate said the property count more than once: the Deed Box line, the portfolio heading
   and the landlord heading. One count: the portfolio's.
   Fixture only - three owned properties, no external save file, so the suite runs on any checkout. */
const S = createNewLifeState({ seed: 223, country: 'usa', birthYear: 1990, gender: 'm' });
ensureExtendedState(S);
S.year = 2035; S.player.age = 45;
const prop = (id, name, city, shape) => ({ id, name, country: 'usa', city, shape, tier: 'mid', rooms: 3, areaM2: 140, boughtYear: 2030, valueLocal: 250000, monthsLeft: 0, furnishedRooms: {}, upgrades: [] });
S.housing.properties = [prop('p1', 'Katy Family Home', 'Houston', 'house'), prop('p2', 'Lake Cabin', 'Denver', 'cabin'), prop('p3', 'Rental Duplex', 'Austin', 'house')];
S.housing.mode = 'owned';
S.housing.currentHomeId = 'p1';
const T = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const t = T(V.renderRealEstateTabHtml(S, {}));
assert.ok(!/properties held|properties owned/.test(t), 'no prose count');
assert.ok(!/Being a Landlord \(\d+\)/.test(t), 'no count on the landlord heading');
assert.equal((t.match(/\b3 propert/g) || []).length, 0);
assert.match(t, /Owned Real Estate Portfolio \(3\)/, 'the portfolio heading keeps the one count');
console.log('v223 real-estate count once - OK');
