/* Furnish is compact: room cards first and closed, styles only inside the
   room you tap open, search/show picker narrow it, sticky summary on top.
   Nobody swipes through every style of every room to reach the page end. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
ensureExtendedState(S);
S.year = 1996; S.month = 1; S.pacing = 'monthly';
S.player.age = 34; S.age = 34; S.money.cash = 900000;
S.activeScene = null; S.sceneQueue = [];
const villa = { id: 'villa1', name: 'My villa', shape: 'villa', country: 'egy', city: 'Cairo',
  areaM2: 400, bedrooms: 5, bathrooms: 3, rooms: 8, finishing: 'standard',
  nativeValue: 2000000, valueInPlayerMoney: 2000000, valueYear: 1996, conditionPct: 95,
  furnishedRooms: {}, upgrades: [], rentedOut: false, landlord: null };
S.housing.properties = [villa];
S.housing.mode = 'owned'; S.housing.currentHomeId = villa.id; S.housing.currentHomeUnitId = null;

const html = renderRealEstateTabHtml(S, {});
ok(html.includes('Furnish your rooms, one room at a time'), 'plain heading, one room at a time');
ok(html.includes('class="furnish-bar"') && html.includes('rooms done') && html.includes('Your cash'),
  'sticky summary bar: rooms done and your cash');
ok(html.includes('data-filter="furnishQuery"') && html.includes('Find a room or style'), 'search box on top');
ok(html.includes('data-filter="furnishShow"') && html.includes('Empty only') && html.includes('Done only'),
  'show picker: all / empty only / done only');

const rooms = [...html.matchAll(/<details class="furnish-room"( open)?>/g)];
ok(rooms.length >= 5, `${rooms.length} room cards`);
ok(rooms.filter(r => r[1]).length === 1, 'only the first empty room is open, the rest are closed cards');
ok(html.includes('tap to open') && html.includes('styles from'), 'closed room card says empty, cheapest style, tap to open');
ok(html.includes('What you get'), 'style details folded behind "What you get", not all on the page');
ok((html.match(/data-action="furnish-room"/g) || []).length >= rooms.length,
  'furnish buttons still wired per room and style');

/* search narrows to matching rooms/styles and opens them */
const searched = renderRealEstateTabHtml(S, { furnishQuery: 'kitchen' });
const sRooms = [...searched.matchAll(/<details class="furnish-room"( open)?>/g)];
ok(sRooms.length >= 1 && sRooms.length < rooms.length, `search "kitchen" narrows ${rooms.length} rooms to ${sRooms.length}`);
ok(sRooms.every(r => r[1]), 'search results are open so the match is visible');
const none = renderRealEstateTabHtml(S, { furnishQuery: 'zzzznope' });
ok(none.includes('Nothing matches. Clear the search or show all rooms.'), 'no match says so plainly');

/* done rooms: summary counts them, empty-only hides them */
const firstRoomNo = html.match(/Room (\d+),/)?.[1];
villa.furnishedRooms = { [firstRoomNo]: 'budget' };
const after = renderRealEstateTabHtml(S, {});
ok(after.includes(`1 of ${rooms.length}`) && after.includes('✓ Done'), 'summary counts the done room, card says Done');
const emptyOnly = renderRealEstateTabHtml(S, { furnishShow: 'empty' });
ok(!emptyOnly.includes('✓ Done'), 'empty only hides done rooms');
const doneOnly = renderRealEstateTabHtml(S, { furnishShow: 'done' });
ok((doneOnly.match(/<details class="furnish-room"/g) || []).length === 1, 'done only shows the one done room');

console.log('furnish compact rooms: all assertions passed');
